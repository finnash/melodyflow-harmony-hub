import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ArtistPage, ArtistSummary, Section, Track } from "./music";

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

    const hero = dedupe(
      shuffle(trendingLists.flat().concat(newLists.flat())).slice(0, 6),
    );

    return { sections, hero };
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
    const tracks = dedupe(lists.flat()).slice(0, 100);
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
  const titleHits = top.filter((t) => words.some((w) => t.title.toLowerCase().includes(w)));
  if (titleHits.length < 3) return false;
  return titleHits.every((t) => COVER_HINT.test(`${t.title} ${t.album}`) || !words.some((w) => t.artist.toLowerCase().includes(w)))
    && !top.some((t) => words.filter((w) => `${t.title} ${t.artist}`.toLowerCase().includes(w)).length === words.length && !COVER_HINT.test(t.title));
}

export const getArtist = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().regex(/^\d{1,12}$/) }).parse(data))
  .handler(async ({ data }): Promise<ArtistPage | null> => {
    const { artistDetails } = await import("./saavn.server");
    return artistDetails(data.id).catch(() => null);
  });

export const getArtistSongs = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().regex(/^\d{1,12}$/), page: z.number().int().min(0).max(50) }).parse(data))
  .handler(async ({ data }) => {
    const { artistSongs } = await import("./saavn.server");
    return artistSongs(data.id, data.page).catch(() => ({ tracks: [] as Track[], hasMore: false }));
  });

/** Vertical shorts feed — fresh songs, shuffled per session. */
export const getShorts = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => langSchema.parse(data))
  .handler(async ({ data }): Promise<Track[]> => {
    const { trending, search } = await import("./saavn.server");
    const { TAGS } = await import("./music");
    const languages = data.languages.slice(0, 3);
    const tags = (data.tags ?? []).slice(0, 3);

    const lists = await Promise.all([
      ...languages.map((l) => trending(l).catch(() => [] as Track[])),
      ...languages.map((l) => search(`latest ${l} hits`, 25).catch(() => [] as Track[])),
      ...tags.map((t) => {
        const tag = TAGS.find((x) => x.id === t);
        return search(`${tag?.query ?? t}`, 20).catch(() => [] as Track[]);
      }),
    ]);

    return shuffle(dedupe(lists.flat())).slice(0, 40);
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
    return songsByIds(data.ids);
  });

export const getLyrics = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().min(1).max(200), lyricsId: z.string().max(200).optional(), title: z.string().max(300), artist: z.string().max(300), album: z.string().max(300).optional(), duration: z.number().min(0).max(86400).optional() }).parse(data))
  .handler(async ({ data }) => {
    const { lyrics } = await import("./saavn.server");
    return lyrics(data.id, data.lyricsId, {
      title: data.title,
      artist: data.artist,
      ...(data.album ? { album: data.album } : {}),
      ...(data.duration !== undefined ? { duration: data.duration } : {}),
    });
  });
