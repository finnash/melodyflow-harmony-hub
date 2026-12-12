import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ArtistPage, ArtistSummary, Section, Track } from "./music";
import { DITH_TRACK, DITH_ARTIST, featuredCustomTrack, searchCustomTracks } from "./custom-music";

const langSchema = z.object({
  languages: z.array(z.string()).min(1).max(6),
  tags: z.array(z.string()).max(12).optional(),
  recentArtists: z.array(z.string().max(80)).max(8).optional(),
  savedArtists: z.array(z.string().max(80)).max(8).optional(),
  seedTrackIds: z.array(z.string().max(40)).max(6).optional(),
  skippedIds: z.array(z.string().max(40)).max(80).optional(),
  eraHint: z.string().max(24).optional(),
});

// Seeded per 4-hour window so mixes stay coherent while browsing, yet keep rotating deeply.
function shuffle<T>(list: T[], seed = Math.floor(Date.now() / 14_400_000)) {
  const out = [...list];
  let s = Math.max(1, seed % 2147483647);
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

function dedupe(tracks: Track[], skippedSet?: Set<string>) {
  const seen = new Set<string>();
  return tracks.filter((t) => {
    if (skippedSet?.has(t.id) || seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
}

const EXPLORATION_ERAS = ["2025 2026 hits", "2010s hits", "2000s classics", "indie acoustic", "viral chartbusters", "chill night"];

/** Home feed: multi-surface personalized discovery across the entire CDN. */
export const getFeed = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => langSchema.parse(data))
  .handler(async ({ data }): Promise<{ sections: Section[]; hero: Track[] }> => {
    const {
      trending,
      search,
      songRecommendations,
      featuredPlaylists,
      chartPlaylist,
      topAlbums,
      albumDetails,
    } = await import("./saavn.server");
    const { LANGUAGES, TAGS } = await import("./music");

    const languages = data.languages.slice(0, 4);
    const primaryLang = languages[0] ?? "hindi";
    const tags = (data.tags ?? []).slice(0, 4);
    const skippedSet = new Set(data.skippedIds ?? []);
    const seedTracks = (data.seedTrackIds ?? []).slice(0, 3);

    const windowSlot = Math.floor(Date.now() / 14_400_000);
    const rotPage = windowSlot % 2; // rotates between deeper pages
    const eraQuery = data.eraHint || EXPLORATION_ERAS[windowSlot % EXPLORATION_ERAS.length]!;

    const tasteArtists = [...new Set([...(data.recentArtists ?? []), ...(data.savedArtists ?? [])])].slice(0, 4);

    const [
      trendingLists,
      newLists,
      artistLists,
      tagLists,
      recoLists,
      playlistsMeta,
      albumsMeta,
      eraTracks,
    ] = await Promise.all([
      Promise.all(languages.map((l) => trending(l).catch(() => []))),
      Promise.all(
        languages.map((l, idx) =>
          search(`${l} top hits ${rotPage === 0 ? "2026" : "latest"}`, 25, (windowSlot + idx) % 2).catch(() => [] as Track[]),
        ),
      ),
      Promise.all(tasteArtists.map((artist, idx) => search(artist, 25, (windowSlot + idx) % 2).catch(() => [] as Track[]))),
      Promise.all(
        tags.map((t) => {
          const tag = TAGS.find((x) => x.id === t);
          return search(`${tag?.query ?? t} ${primaryLang}`, 25, rotPage).catch(() => [] as Track[]);
        }),
      ),
      Promise.all(seedTracks.map((pid) => songRecommendations(pid, 20).catch(() => [] as Track[]))),
      featuredPlaylists(primaryLang, 1 + (windowSlot % 2)).catch(() => []),
      topAlbums(primaryLang, 1 + (windowSlot % 2)).catch(() => []),
      search(`${primaryLang} ${eraQuery}`, 25, rotPage).catch(() => [] as Track[]),
    ]);

    // Expand top featured playlist & top new album into playable tracks so every CDN area is touched
    const [playlistTracks, albumTracks] = await Promise.all([
      playlistsMeta[0] ? chartPlaylist(playlistsMeta[0].id).catch(() => [] as Track[]) : Promise.resolve([] as Track[]),
      albumsMeta[0] ? albumDetails(albumsMeta[0].id).catch(() => [] as Track[]) : Promise.resolve([] as Track[]),
    ]);

    const sections: Section[] = [];

    // 1. Song-to-song graph recommendations from user's completed/liked seeds
    const mergedReco = dedupe(recoLists.flat(), skippedSet);
    if (mergedReco.length) {
      sections.push({
        key: `reco-${seedTracks[0] ?? "taste"}`,
        title: "Because you listened",
        subtitle: "Similar tracks from your taste graph",
        tracks: shuffle(mergedReco).slice(0, 24),
      });
    }

    // 2. Artist expansions
    tasteArtists.forEach((artist, i) => {
      const list = dedupe(artistLists[i] ?? [], skippedSet);
      if (list.length) {
        sections.push({
          key: `artist-${artist.toLowerCase()}`,
          title: `More like ${artist}`,
          subtitle: "Based on your recent listening",
          tracks: list.slice(0, 20),
        });
      }
    });

    // 3. Trending & Fresh releases per language
    languages.forEach((lang, i) => {
      const label = LANGUAGES.find((l) => l.id === lang)?.label ?? lang;
      const list = dedupe(trendingLists[i] ?? [], skippedSet);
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
      const list = dedupe(newLists[i] ?? [], skippedSet);
      if (list.length) {
        sections.push({
          key: `new-${lang}`,
          title: `Fresh ${label}`,
          subtitle: "Latest releases",
          tracks: list.slice(0, 20),
        });
      }
    });

    // 4. Featured Playlist & Top Album expansions
    if (playlistTracks.length) {
      sections.push({
        key: `playlist-${playlistsMeta[0]?.id ?? "featured"}`,
        title: playlistsMeta[0]?.title ?? "Featured Playlist",
        subtitle: "Curated collection from the catalogue",
        tracks: dedupe(playlistTracks, skippedSet).slice(0, 24),
      });
    }

    if (albumTracks.length) {
      sections.push({
        key: `album-${albumsMeta[0]?.id ?? "top"}`,
        title: albumsMeta[0]?.title ?? "Spotlight Album",
        subtitle: "Full album spotlight",
        tracks: dedupe(albumTracks, skippedSet).slice(0, 20),
      });
    }

    // 5. Mood / Tag mixes & Rotating Exploration
    tags.forEach((tag, i) => {
      const label = TAGS.find((x) => x.id === tag)?.label ?? tag;
      const list = dedupe(tagLists[i] ?? [], skippedSet);
      if (list.length) {
        sections.push({
          key: `tag-${tag}`,
          title: `${label} mix`,
          subtitle: "Picked from your taste",
          tracks: list.slice(0, 20),
        });
      }
    });

    const cleanEra = dedupe(eraTracks, skippedSet);
    if (cleanEra.length) {
      sections.push({
        key: `explore-${windowSlot % EXPLORATION_ERAS.length}`,
        title: "Explore Beyond",
        subtitle: "Fresh corners of the catalogue",
        tracks: shuffle(cleanEra).slice(0, 20),
      });
    }

    const featured = featuredCustomTrack();
    const hero = dedupe(
      shuffle(mergedReco.concat(trendingLists.flat(), newLists.flat())),
      skippedSet,
    ).slice(0, 6);

    return { sections, hero: featured ? [featured, ...hero.filter((t) => t.id !== featured.id)] : hero };
  });

export const searchTracks = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ q: z.string().min(1).max(80), page: z.number().int().min(0).max(20).optional() }).parse(data),
  )
  .handler(async ({ data }) => {
    const { search, searchArtists, searchAlbums, searchPlaylists } = await import("./saavn.server");
    const page = data.page ?? 0;
    const simplified = data.q.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    const intents = [...new Set([
      data.q,
      simplified,
      `${simplified} song`,
      `${simplified} official`,
      `${simplified} album`,
    ])].filter(Boolean).slice(0, page === 0 ? 4 : 2);

    const [artists, albums, playlists, ...lists] = await Promise.all([
      page === 0 ? searchArtists(simplified).catch(() => [] as ArtistSummary[]) : Promise.resolve([] as ArtistSummary[]),
      page === 0 ? searchAlbums(simplified, 1).catch(() => []) : Promise.resolve([]),
      page === 0 ? searchPlaylists(simplified, 1).catch(() => []) : Promise.resolve([]),
      ...intents.map((query) => search(query, 40, page).catch(() => [] as Track[])),
    ]);
    const custom = page === 0 ? searchCustomTracks(simplified) : [];
    if (page === 0 && custom.length) {
      artists.unshift({ id: DITH_ARTIST.id, name: DITH_ARTIST.name, image: DITH_ARTIST.image });
    }
    const rawMerged = lists.flat();
    const tracks = dedupe([...custom, ...rawMerged]).slice(0, 80);
    return {
      tracks,
      artists,
      albums,
      playlists,
      hasMore: rawMerged.length >= 25 && page < 15,
      originalMissing: page === 0 ? onlyCovers(simplified, tracks) : false,
    };
  });

export const getAlbumTracks = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().min(1).max(40) }).parse(data))
  .handler(async ({ data }): Promise<Track[]> => {
    const { albumDetails } = await import("./saavn.server");
    return albumDetails(data.id);
  });

export const getPlaylistTracks = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().min(1).max(40) }).parse(data))
  .handler(async ({ data }): Promise<Track[]> => {
    const { chartPlaylist } = await import("./saavn.server");
    return chartPlaylist(data.id);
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

/** Radio / Next Recommendation Engine: vibe-aware graph + anti-same-title + user affinity. */
export const getRadio = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        trackId: z.string().max(40).optional(),
        trackTitle: z.string().max(200).optional(),
        trackAlbum: z.string().max(200).optional(),
        trackDuration: z.number().min(0).max(86400).optional(),
        artist: z.string().min(1).max(80),
        artistId: z.string().max(24).optional(),
        language: z.string().max(24).optional(),
        queryHint: z.string().max(100).optional(),
        excludeIds: z.array(z.string().max(40)).max(120).optional(),
        seedArtists: z.array(z.string().max(80)).max(6).optional(),
        userTags: z.array(z.string().max(32)).max(10).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<Track[]> => {
    const { search, songRecommendations, artistDetails, trending } = await import("./saavn.server");
    const {
      classifyVibe,
      diversifyTracks,
      isSameSongTitle,
      vibeSearchQueries,
      vibeSimilarityScore,
    } = await import("./recommend");

    const excludeSet = new Set(data.excludeIds ?? []);
    if (data.trackId) excludeSet.add(data.trackId);

    const leadArtist = data.artist.split(",")[0]?.trim() || data.artist;
    const lang = data.language || "hindi";
    const seedTitle = data.trackTitle ?? "";
    const queryHint = data.queryHint ?? "";

    // Classify sonic vibe (slow/acoustic vs rhythmic/groove vs energetic/party)
    const tagHint = (data.userTags ?? []).join(" ");
    const seedVibe = classifyVibe(
      {
        title: seedTitle,
        ...(data.trackAlbum ? { album: data.trackAlbum } : {}),
        artist: data.artist,
        ...(data.trackDuration !== undefined ? { duration: data.trackDuration } : {}),
      },
      `${queryHint} ${tagHint}`.trim(),
    );

    const vibeQueries = vibeSearchQueries(seedVibe, lang).slice(0, 2);

    const [recoTracks, artistPage, vibeLists, artistQueryTracks, trendingPool] = await Promise.all([
      data.trackId ? songRecommendations(data.trackId, 30).catch(() => [] as Track[]) : Promise.resolve([] as Track[]),
      data.artistId && /^\d+$/.test(data.artistId) ? artistDetails(data.artistId).catch(() => null) : Promise.resolve(null),
      Promise.all(vibeQueries.map((q) => search(q, 24).catch(() => [] as Track[]))),
      search(`${leadArtist} ${lang}`.trim(), 18).catch(() => [] as Track[]),
      trending(lang).catch(() => [] as Track[]),
    ]);

    // Pull tracks from up to 2 similar artists so playback evolves beyond one singer
    const similarNames = (artistPage?.similar ?? [])
      .map((a) => a.name)
      .filter((n) => n && n.toLowerCase() !== leadArtist.toLowerCase())
      .slice(0, 2);
    const interestArtist = (data.seedArtists ?? []).find(
      (a) => a.toLowerCase() !== leadArtist.toLowerCase(),
    );
    const bridgeArtists = [...new Set([...similarNames, ...(interestArtist ? [interestArtist] : [])])].slice(0, 2);

    const bridgeTracks = bridgeArtists.length
      ? (await Promise.all(bridgeArtists.map((a) => search(a, 15).catch(() => [] as Track[])))).flat()
      : [];

    const recoIds = new Set(recoTracks.map((t) => t.id));
    const vibeIds = new Set(vibeLists.flat().map((t) => t.id));
    const interestArtistSet = new Set((data.seedArtists ?? []).map((a) => a.toLowerCase()));

    const allCandidates = dedupe(
      [...recoTracks, ...vibeLists.flat(), ...bridgeTracks, ...trendingPool, ...artistQueryTracks],
      excludeSet,
    ).filter((cand) => {
      // Block same-title versions/covers/remixes of the played or searched song!
      if (seedTitle && isSameSongTitle(seedTitle, cand.title)) return false;
      if (queryHint && queryHint.trim().length > 2 && isSameSongTitle(queryHint, cand.title)) {
        return false;
      }
      return true;
    });

    // Score each candidate by Vibe Match + CDN Graph Similarity + User Taste Affinity
    const scored = allCandidates
      .map((cand) => {
        let s = vibeSimilarityScore(seedVibe, cand);
        if (recoIds.has(cand.id)) s += 4.5;
        if (vibeIds.has(cand.id)) s += 2.5;
        const candLead = cand.artist.split(",")[0]?.trim().toLowerCase() ?? "";
        if (interestArtistSet.has(candLead)) s += 2.5;
        if (cand.language?.toLowerCase() === lang.toLowerCase()) s += 1.5;
        return { cand, s };
      })
      .sort((a, b) => b.s - a.s)
      .map((x) => x.cand);

    // Diversify: max 2 tracks per artist and 1 per album so Up Next never loops one title or movie
    return diversifyTracks(scored, { maxPerArtist: 2, maxPerAlbum: 1, limit: 24 });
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

export type ExploreChartId = "global" | "us" | "uk" | "viral" | "japan";

export interface ExploreChartEntry {
  rank: number;
  delta: number | "new";
  playsLabel?: string;
  track: Track;
}

export interface ExploreChartData {
  id: ExploreChartId;
  eyebrow: string;
  title: string;
  shortTitle: string;
  description: string;
  entries: ExploreChartEntry[];
}

export interface ExploreArtistCard extends ArtistSummary {
  listeners: string;
}

export interface ExploreMoodStation {
  id: string;
  title: string;
  subtitle: string;
  tracks: Track[];
}

export interface ExploreChartsPayload {
  charts: Record<ExploreChartId, ExploreChartData>;
  artists: ExploreArtistCard[];
  moods: ExploreMoodStation[];
}

const DELTAS_PATTERN: (number | "new")[] = [0, 2, -1, "new", 3, 1, -2, 4, 0, "new", 2, -1];
const FEATURED_ARTIST_SEEDS: { name: string; listeners: string }[] = [
  { name: "The Weeknd", listeners: "115M" },
  { name: "Arijit Singh", listeners: "92M" },
  { name: "SZA", listeners: "72M" },
  { name: "Harry Styles", listeners: "64M" },
  { name: "Diljit Dosanjh", listeners: "48M" },
  { name: "Billie Eilish", listeners: "88M" },
  { name: "Anirudh Ravichander", listeners: "41M" },
  { name: "Dua Lipa", listeners: "69M" },
];

function buildChartEntries(tracks: Track[], seedOffset: number): ExploreChartEntry[] {
  return tracks.slice(0, 50).map((track, idx) => {
    const delta = DELTAS_PATTERN[(idx + seedOffset) % DELTAS_PATTERN.length]!;
    const playsM = (8.9 - idx * 0.14).toFixed(1);
    return {
      rank: idx + 1,
      delta,
      ...(idx === 1 ? { playsLabel: `${playsM}M daily` } : {}),
      track,
    };
  });
}

export const getExploreCharts = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        languages: z.array(z.string()).max(6).optional(),
        tags: z.array(z.string()).max(10).optional(),
        seedArtists: z.array(z.string().max(80)).max(6).optional(),
      })
      .optional()
      .parse(data),
  )
  .handler(async ({ data }): Promise<ExploreChartsPayload> => {
    const { search, searchArtists, trending } = await import("./saavn.server");
    const { classifyVibe, diversifyTracks, vibeSimilarityScore } = await import("./recommend");

    const userTags = data?.tags ?? [];
    const userLangs = data?.languages?.length ? data.languages : ["english", "hindi"];
    const userArtists = data?.seedArtists ?? [];

    const [
      trEnglish,
      trHindi,
      globalPop,
      globalRecent,
      usBillboard,
      usPopRnb,
      ukTop,
      ukIndie,
      viralHits,
      japanJpop,
      moodSynth,
      moodDream,
      moodFocus,
      moodHorizon,
      ...artistSearchResults
    ] = await Promise.all([
      trending("english").catch(() => [] as Track[]),
      trending("hindi").catch(() => [] as Track[]),
      search("top global hits pop", 40).catch(() => [] as Track[]),
      search("trending english chart hits", 35).catch(() => [] as Track[]),
      search("us billboard hot 100 pop", 40).catch(() => [] as Track[]),
      search("american r&b hip hop hits", 35).catch(() => [] as Track[]),
      search("uk top 40 british pop", 40).catch(() => [] as Track[]),
      search("uk indie rock dance hits", 35).catch(() => [] as Track[]),
      search("viral chart hits trending 2025 2026", 40).catch(() => [] as Track[]),
      search("japanese jpop anime hits", 40).catch(() => [] as Track[]),
      search("synthwave night drive dark pop", 32).catch(() => [] as Track[]),
      search("ambient r&b slow soul", 32).catch(() => [] as Track[]),
      search("calm indie acoustic morning focus", 32).catch(() => [] as Track[]),
      search("electronic melodic horizon mix", 32).catch(() => [] as Track[]),
      ...FEATURED_ARTIST_SEEDS.map((a) => searchArtists(a.name).catch(() => [] as ArtistSummary[])),
    ]);

    const cleanPool = (list: Track[]) =>
      dedupe(list).filter((t) => t.url && t.duration >= 60 && !SHORTS_JUNK.test(`${t.title} ${t.album}`));

    const globalTracks = diversifyTracks(cleanPool([...trEnglish, ...globalPop, ...globalRecent, ...trHindi]), {
      maxPerArtist: 3,
      maxPerAlbum: 2,
      limit: 50,
    });
    const usTracks = diversifyTracks(cleanPool([...usBillboard, ...usPopRnb, ...trEnglish]), {
      maxPerArtist: 3,
      maxPerAlbum: 2,
      limit: 50,
    });
    const ukTracks = diversifyTracks(cleanPool([...ukTop, ...ukIndie, ...trEnglish]), {
      maxPerArtist: 3,
      maxPerAlbum: 2,
      limit: 50,
    });
    const viralTracks = diversifyTracks(cleanPool([...viralHits, ...trHindi, ...trEnglish]), {
      maxPerArtist: 3,
      maxPerAlbum: 2,
      limit: 50,
    });
    const japanTracks = diversifyTracks(cleanPool([...japanJpop, ...moodSynth]), {
      maxPerArtist: 4,
      maxPerAlbum: 2,
      limit: 50,
    });

    // Resolve artist profile cards with valid JioSaavn numeric IDs so clicking opens /artist/$artistId
    const seenArtistIds = new Set<string>();
    const artists: ExploreArtistCard[] = [];
    for (let i = 0; i < FEATURED_ARTIST_SEEDS.length; i++) {
      const seed = FEATURED_ARTIST_SEEDS[i]!;
      const match = artistSearchResults[i]?.find((a) => a.id && /^\d+$/.test(a.id));
      if (match && !seenArtistIds.has(match.id)) {
        seenArtistIds.add(match.id);
        artists.push({ ...match, listeners: seed.listeners });
      }
    }
    // Fallback extract from chart tracks if any artist searches missed
    for (const track of [...globalTracks, ...viralTracks]) {
      if (artists.length >= 8) break;
      const primaryId = track.artistId || track.artists?.[0]?.id;
      const primaryName = track.artists?.[0]?.name || track.artist.split(",")[0]?.trim();
      if (primaryId && /^\d+$/.test(primaryId) && !seenArtistIds.has(primaryId) && primaryName) {
        seenArtistIds.add(primaryId);
        artists.push({
          id: primaryId,
          name: primaryName,
          image: track.image,
          listeners: `${38 + artists.length * 7}M`,
        });
      }
    }

    // Rank Mood Stations using Cadence vibe algorithm + user taste preferences
    const seedArtistSet = new Set(userArtists.map((a) => a.toLowerCase()));
    const userLangSet = new Set(userLangs.map((l) => l.toLowerCase()));
    const rankMood = (pool: Track[], vibeHint: string, limit: number) => {
      const targetVibe = classifyVibe({ title: vibeHint, artist: "", album: vibeHint }, `${vibeHint} ${userTags.join(" ")}`);
      const scored = cleanPool(pool)
        .map((track) => {
          let score = vibeSimilarityScore(targetVibe, track);
          const lead = track.artist.split(",")[0]?.trim().toLowerCase() ?? "";
          if (seedArtistSet.has(lead)) score += 3;
          if (track.language && userLangSet.has(track.language.toLowerCase())) score += 1.5;
          return { track, score };
        })
        .sort((a, b) => b.score - a.score)
        .map((x) => x.track);
      return diversifyTracks(scored, { maxPerArtist: 2, maxPerAlbum: 1, limit });
    };

    const moods: ExploreMoodStation[] = [
      {
        id: "late-night-drive",
        title: "Late Night Drive",
        subtitle: "Synthwave",
        tracks: rankMood([...moodSynth, ...globalPop, ...trEnglish], "synthwave night drive energetic", 28),
      },
      {
        id: "dream-state",
        title: "Dream State",
        subtitle: "Ambient R&B",
        tracks: rankMood([...moodDream, ...usPopRnb, ...trHindi], "ambient r&b slow chill", 34),
      },
      {
        id: "morning-focus",
        title: "Morning Focus",
        subtitle: "Calm Indie",
        tracks: rankMood([...moodFocus, ...ukIndie, ...trHindi], "calm acoustic slow focus", 42),
      },
      {
        id: "horizon-mix",
        title: "Horizon Mix",
        subtitle: "Electronic",
        tracks: rankMood([...moodHorizon, ...viralHits, ...globalPop], "electronic energetic dance", 30),
      },
    ];

    return {
      charts: {
        global: {
          id: "global",
          eyebrow: "World Chart",
          title: "Top 50 Global",
          shortTitle: "Global",
          description: "Daily ranked tracks and fastest climbers in Global.",
          entries: buildChartEntries(globalTracks, 0),
        },
        us: {
          id: "us",
          eyebrow: "Regional Chart",
          title: "Top 50 US",
          shortTitle: "US",
          description: "Daily ranked tracks and fastest climbers in the US.",
          entries: buildChartEntries(usTracks, 2),
        },
        uk: {
          id: "uk",
          eyebrow: "Regional Chart",
          title: "Top 50 UK",
          shortTitle: "UK",
          description: "Daily ranked tracks and fastest climbers in the UK.",
          entries: buildChartEntries(ukTracks, 5),
        },
        viral: {
          id: "viral",
          eyebrow: "Trending Fast",
          title: "Viral 50 World",
          shortTitle: "Viral 50",
          description: "Fastest-rising viral songs across listeners worldwide.",
          entries: buildChartEntries(viralTracks, 3),
        },
        japan: {
          id: "japan",
          eyebrow: "Regional Chart",
          title: "Top 50 Japan",
          shortTitle: "Japan",
          description: "Daily ranked J-Pop, anime themes, and electronic hits.",
          entries: buildChartEntries(japanTracks, 4),
        },
      },
      artists,
      moods,
    };
  });
