import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ArtistPage, ArtistSummary, Section, Track } from "./music";
import { DITH_TRACK, DITH_ARTIST, featuredCustomTrack, searchCustomTracks } from "./custom-music";

const langSchema = z.object({
  languages: z.array(z.string()).min(1).max(6),
  tags: z.array(z.string()).max(12).optional(),
  recentArtists: z.array(z.string().max(80)).max(8).optional(),
  savedArtists: z.array(z.string().max(80)).max(8).optional(),
});

// Seeded per 6-hour window so a mix stays stable while you browse, but still
// refreshes through the day.
function shuffle<T>(list: T[], seed = Math.floor(Date.now() / 21_600_000)) {
  const out = [...list];
  let s = seed % 2147483647;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

function dedupe(tracks: Track[]) {
  const seen = new Set<string>();
  return tracks.filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
}

/** Home feed: trending per chosen language + a mix per chosen tag. */
export const getFeed = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => langSchema.parse(data))
  .handler(async ({ data }): Promise<{ sections: Section[]; hero: Track[] }> => {
    const { trending, search } = await import("./saavn.server");
    const { LANGUAGES, TAGS } = await import("./music");

    const languages = data.languages.slice(0, 4);
    const tags = (data.tags ?? []).slice(0, 4);

    const tasteArtists = [...new Set([...(data.recentArtists ?? []), ...(data.savedArtists ?? [])])].slice(0, 4);
    const [trendingLists, newLists, artistLists, tagLists] = await Promise.all([
      Promise.all(languages.map((l) => trending(l).catch(() => []))),
      Promise.all(
        languages.map((l) =>
          search(`new ${l} songs 2026`, 20).catch(() => [] as Track[]),
        ),
      ),
      Promise.all(tasteArtists.map((artist) => search(artist, 20).catch(() => [] as Track[]))),
      Promise.all(
        tags.map((t) => {
          const tag = TAGS.find((x) => x.id === t);
          const primary = languages[0] ?? "hindi";
          return search(`${tag?.query ?? t} ${primary}`, 20).catch(() => [] as Track[]);
        }),
      ),
    ]);

    const sections: Section[] = [];

    languages.forEach((lang, i) => {
      const label = LANGUAGES.find((l) => l.id === lang)?.label ?? lang;
      const list = dedupe(trendingLists[i] ?? []);
      if (list.length) {
        sections.push({
          key: `trending-${lang}`,
          title: `Trending in ${label}`,
          subtitle: "Most played right now",
          tracks: list.slice(0, 20),
        });
      }
    });

    languages.forEach((lang, i) => {
      const label = LANGUAGES.find((l) => l.id === lang)?.label ?? lang;
      const list = dedupe(newLists[i] ?? []);
      if (list.length) {
        sections.push({
          key: `new-${lang}`,
          title: `Fresh ${label}`,
          subtitle: "Latest releases",
          tracks: list.slice(0, 20),
        });
      }
    });

    tags.forEach((tag, i) => {
      const label = TAGS.find((x) => x.id === tag)?.label ?? tag;
      const list = dedupe(tagLists[i] ?? []);
      if (list.length) {
        sections.push({
          key: `tag-${tag}`,
          title: `${label} mix`,
          subtitle: "Picked from your taste",
          tracks: list.slice(0, 20),
        });
      }
    });

    tasteArtists.forEach((artist, i) => {
      const list = dedupe(artistLists[i] ?? []);
      if (list.length) sections.unshift({ key: `artist-${artist.toLowerCase()}`, title: `More like ${artist}`, subtitle: "Based on your recent listening", tracks: list.slice(0, 20) });
    });

    sections.push({ key: "community-releases", title: "Community releases", tracks: [DITH_TRACK] });
    const featured = featuredCustomTrack();
    const hero = dedupe(
      shuffle(trendingLists.flat().concat(newLists.flat())).slice(0, 6),
    );

    return { sections, hero: featured ? [featured, ...hero.filter((t) => t.id !== featured.id)] : hero };
  });

export const searchTracks = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ q: z.string().min(1).max(80) }).parse(data))
  .handler(async ({ data }): Promise<{ tracks: Track[]; artists: ArtistSummary[]; originalMissing: boolean }> => {
    const { search, searchArtists } = await import("./saavn.server");
    const simplified = data.q.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    const intents = [...new Set([
      data.q,
      simplified,
      `${simplified} song`,
      `${simplified} official`,
      `${simplified} album`,
    ])].filter(Boolean).slice(0, 5);
    const [artists, ...lists] = await Promise.all([
      searchArtists(simplified).catch(() => [] as ArtistSummary[]),
      ...intents.map((query) => search(query, 50).catch(() => [] as Track[])),
    ]);
    const custom = searchCustomTracks(simplified);
    if (custom.length) artists.unshift({ id: DITH_ARTIST.id, name: DITH_ARTIST.name, image: DITH_ARTIST.image });
    const tracks = dedupe([...custom, ...lists.flat()]).slice(0, 100);
    return { tracks, artists, originalMissing: onlyCovers(simplified, tracks) };
  });

const COVER_HINT = /cover|remix|karaoke|instrumental|tribute|originally|piano|violin|guitar|lofi|slowed|version/i;

/**
 * True when the title matched but every hit looks like a cover or re-upload,
 * meaning the original recording is most likely not licensed to the catalogue.
 */
export function onlyCovers(q: string, tracks: Track[]) {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  if (words.length < 2 || !tracks.length) return false;
  const top = tracks.slice(0, 12);
  const titleHit = top.some((t) => words.some((w) => t.title.toLowerCase().includes(w)));
  const original = top.some(
    (t) => !COVER_HINT.test(t.title) && words.every((w) => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(w)),
  );
  return titleHit && !original;
}

export const getArtist = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().regex(/^(?:\d{1,12}|dith)$/) }).parse(data))
  .handler(async ({ data }): Promise<ArtistPage | null> => {
    if (data.id === "dith") return DITH_ARTIST;
    const { artistDetails } = await import("./saavn.server");
    return artistDetails(data.id).catch(() => null);
  });

export const getArtistSongs = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().regex(/^(?:\d{1,12}|dith)$/), page: z.number().int().min(0).max(50) }).parse(data))
  .handler(async ({ data }) => {
    if (data.id === "dith") return { tracks: data.page === 0 ? [DITH_TRACK] : [], hasMore: false };
    const { artistSongs } = await import("./saavn.server");
    return artistSongs(data.id, data.page).catch(() => ({ tracks: [] as Track[], hasMore: false }));
  });

const shortsSchema = langSchema.extend({
  page: z.number().int().min(0).max(200).default(0),
  seed: z.number().int().min(0).max(2_147_483_646).default(1),
  exclude: z.array(z.string().max(40)).max(400).optional(),
});

const SHORTS_JUNK = /nursery|rhyme|kids|baby shark|lullaby|karaoke|instrumental|cover|tribute|mashup|jukebox|non ?stop|ringtone|slowed|reverb|lofi|8d|meditation|white noise|originally/i;

// Well-known current artists per language. Searching by artist returns real
// label releases instead of the keyword-stuffed uploads that generic queries hit.
const SHORT_ARTISTS: Record<string, string[]> = {
  hindi: ["Arijit Singh", "Shreya Ghoshal", "Pritam", "Vishal Mishra", "Jubin Nautiyal", "Sachin-Jigar", "Badshah", "Neha Kakkar", "Atif Aslam", "Anirudh Ravichander", "Tanishk Bagchi", "Darshan Raval", "King", "Seedhe Maut", "Armaan Malik", "Mitraz"],
  english: ["The Weeknd", "Dua Lipa", "Sabrina Carpenter", "Billie Eilish", "Bruno Mars", "Charlie Puth", "Imagine Dragons", "Post Malone", "Calvin Harris", "Shawn Mendes", "Benson Boone", "Coldplay", "SZA", "Doja Cat", "Teddy Swims", "Tate McRae"],
  punjabi: ["Diljit Dosanjh", "Karan Aujla", "AP Dhillon", "Shubh", "Sidhu Moose Wala", "Guru Randhawa", "Jassa Dhillon", "Arjan Dhillon"],
  tamil: ["Anirudh Ravichander", "Sid Sriram", "A.R. Rahman", "Yuvan Shankar Raja", "G.V. Prakash Kumar", "Santhosh Narayanan"],
  telugu: ["Thaman S", "Devi Sri Prasad", "Sid Sriram", "Anurag Kulkarni", "Mangli"],
  marathi: ["Ajay-Atul", "Shreya Ghoshal", "Avadhoot Gupte", "Adarsh Shinde"],
};

const SHORT_INTENTS = [
  (l: string) => `latest ${l} hits`,
  (l: string) => `${l} chartbusters`,
  (l: string) => `${l} viral hits`,
];

/**
 * Endless shorts feed. Each page rotates through different search intents
 * (fresh, viral, taste artists, moods) so scrolling keeps reaching new songs,
 * and everything the listener has already seen is excluded.
 */
export const getShorts = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => shortsSchema.parse(data))
  .handler(async ({ data }): Promise<Track[]> => {
    const { trending, search } = await import("./saavn.server");
    const { TAGS } = await import("./music");
    const languages = data.languages.slice(0, 4);
    const tags = data.tags ?? [];
    const artists = [...new Set([...(data.recentArtists ?? []), ...(data.savedArtists ?? [])])];
    const pick = <T,>(list: readonly T[], k: number) => list.length ? list[(data.seed + data.page * 7 + k * 13) % list.length] : undefined;

    const queries: string[] = [];
    queries.push(pick(SHORT_INTENTS, data.page)!(pick(languages, 0) ?? "hindi"));
    // three artist pulls per page, rotating through every chosen language
    for (let k = 0; k < 3; k++) {
      const lang = pick(languages, k) ?? "hindi";
      const pool = SHORT_ARTISTS[lang] ?? SHORT_ARTISTS["hindi"]!;
      queries.push(pick(pool, k + data.page * 3)!);
    }
    // the listener's own artists, twice as often as the editorial pool
    for (let k = 0; k < 2; k++) {
      const artist = pick(artists, data.page * 2 + k);
      if (artist) queries.push(artist);
    }
    const tagId = pick(tags, data.page);
    const tag = TAGS.find((t) => t.id === tagId);
    if (tag) queries.push(`${tag.query} ${pick(languages, 1) ?? ""} new`.trim());

    const lists = await Promise.all([
      ...(data.page === 0 ? languages.map((l) => trending(l).catch(() => [] as Track[])) : []),
      ...queries.map((q) => search(q, 30).catch(() => [] as Track[])),
    ]);

    const seen = new Set(data.exclude ?? []);
    const year = new Date().getFullYear();
    const fresh = dedupe(lists.flat()).filter(
      (t) => !seen.has(t.id) && t.duration >= 90 && t.duration <= 480 && !SHORTS_JUNK.test(`${t.title} ${t.album} ${t.artist}`) && (!t.year || Number(t.year) >= year - 3),
    );
    // keep one artist from dominating a page
    const perArtist = new Map<string, number>();
    const varied = shuffle(fresh, data.seed + data.page).filter((t) => {
      const lead = t.artist.split(",")[0]!.trim().toLowerCase();
      const n = perArtist.get(lead) ?? 0;
      perArtist.set(lead, n + 1);
      return n < 2;
    });
    return varied.slice(0, 20);
  });

/** Radio: build a queue that continues from a seed track. */
export const getRadio = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ artist: z.string().min(1).max(80), language: z.string().max(24).optional() }).parse(data),
  )
  .handler(async ({ data }): Promise<Track[]> => {
    const { search } = await import("./saavn.server");
    const results = await search(`${data.artist} ${data.language ?? ""}`.trim(), 30);
    return shuffle(results);
  });

export const getTracksByIds = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ ids: z.array(z.string()).max(60) }).parse(data))
  .handler(async ({ data }): Promise<Track[]> => {
    const { songsByIds } = await import("./saavn.server");
    const custom = data.ids.includes(DITH_TRACK.id) ? [DITH_TRACK] : [];
    const catalogueIds = data.ids.filter((id) => id !== DITH_TRACK.id);
    return [...custom, ...await songsByIds(catalogueIds)];
  });

export const getLyrics = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().min(1).max(200), lyricsId: z.string().max(200).optional(), title: z.string().max(300), artist: z.string().max(300), album: z.string().max(300).optional(), duration: z.number().min(0).max(86400).optional() }).parse(data))
  .handler(async ({ data }) => {
    if (data.id === DITH_TRACK.id) {
      const { DITH_LYRICS } = await import("./dith-lyrics");
      return DITH_LYRICS;
    }
    const { lyrics } = await import("./saavn.server");
    return lyrics(data.id, data.lyricsId, {
      title: data.title,
      artist: data.artist,
      ...(data.album ? { album: data.album } : {}),
      ...(data.duration !== undefined ? { duration: data.duration } : {}),
    });
  });
