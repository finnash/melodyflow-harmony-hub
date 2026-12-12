// Multi-signal on-device personalization & diversity ranking engine.
import type { Section, Track } from "./music";
import type { Prefs } from "./store";

export type TasteProfile = {
  artistScores: Map<string, number>;
  languageWeights: Map<string, number>;
  eraWeights: Map<number, number>;
  skippedTrackIds: Set<string>;
  likedIds: Set<string>;
  playlistTrackIds: Set<string>;
  seedTrackIds: string[];
  topArtists: string[];
  tasteSeed: string;
};

function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function splitArtists(artistStr: string): string[] {
  return artistStr
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean);
}

function decadeOf(yearStr: string): number | null {
  const y = Number(yearStr);
  if (!Number.isFinite(y) || y < 1940 || y > 2035) return null;
  return Math.floor(y / 10) * 10;
}

/**
 * Connects all listener signals (history recency, completions, early skips,
 * liked songs, custom playlists, onboarding languages & mood tags) into a
 * single per-profile interest vector.
 */
export function buildTasteProfile(prefs: Prefs): TasteProfile {
  const artistScores = new Map<string, number>();
  const languageWeights = new Map<string, number>();
  const eraWeights = new Map<number, number>();
  const skippedTrackIds = new Set<string>();
  const likedIds = new Set(prefs.library.map((t) => t.id));
  const playlistTrackIds = new Set<string>();

  for (const lang of prefs.languages) {
    languageWeights.set(lang.toLowerCase(), 5.0);
  }

  // History plays with exponential-like recency decay
  prefs.history.forEach((h, i) => {
    const recency = 1.0 - i / Math.max(prefs.history.length, 1);
    const weight = 0.8 + recency * 1.4;
    for (const a of splitArtists(h.artist)) {
      artistScores.set(a, (artistScores.get(a) ?? 0) + weight);
    }
    if (h.track?.language) {
      const l = h.track.language.toLowerCase();
      languageWeights.set(l, (languageWeights.get(l) ?? 0) + 0.6 * recency);
    }
    const dec = h.track?.year ? decadeOf(h.track.year) : null;
    if (dec) eraWeights.set(dec, (eraWeights.get(dec) ?? 0) + 0.5 * recency);
  });

  // Liked library songs: high explicit intent
  for (const t of prefs.library) {
    for (const a of splitArtists(t.artist)) {
      artistScores.set(a, (artistScores.get(a) ?? 0) + 3.5);
    }
    if (t.language) {
      const l = t.language.toLowerCase();
      languageWeights.set(l, (languageWeights.get(l) ?? 0) + 1.5);
    }
    const dec = decadeOf(t.year);
    if (dec) eraWeights.set(dec, (eraWeights.get(dec) ?? 0) + 1.2);
  }

  // Custom playlists: strong curated taste indicator
  for (const pl of prefs.playlists ?? []) {
    for (const t of pl.tracks) {
      playlistTrackIds.add(t.id);
      for (const a of splitArtists(t.artist)) {
        artistScores.set(a, (artistScores.get(a) ?? 0) + 2.5);
      }
      const dec = decadeOf(t.year);
      if (dec) eraWeights.set(dec, (eraWeights.get(dec) ?? 0) + 0.8);
    }
  }

  // Completions (+3.0 positive) vs Early Skips (-6.0 track, -2.0 artist)
  const engagements = prefs.engagements ?? {};
  const completedCandidates: { id: string; score: number }[] = [];
  const now = Date.now();
  for (const [id, eng] of Object.entries(engagements)) {
    const ageDays = Math.max(0, (now - eng.at) / 86_400_000);
    const decay = Math.exp(-ageDays / 14);
    const netDelta = (eng.completions * 3.0 - eng.skips * 2.0) * decay;
    for (const a of splitArtists(eng.artist)) {
      artistScores.set(a, (artistScores.get(a) ?? 0) + netDelta);
    }
    if (eng.skips > eng.completions && ageDays < 7) {
      skippedTrackIds.add(id);
    }
    if (eng.completions > 0) {
      if (eng.language) {
        const l = eng.language.toLowerCase();
        languageWeights.set(l, (languageWeights.get(l) ?? 0) + eng.completions * 1.4 * decay);
      }
      const dec = decadeOf(eng.year);
      if (dec) eraWeights.set(dec, (eraWeights.get(dec) ?? 0) + eng.completions * 1.2 * decay);
      completedCandidates.push({ id, score: eng.completions * 3 * decay });
    }
  }

  // Build personalized seed tracks & top artists for deep CDN expansion
  const seedSet = new Set<string>();
  completedCandidates.sort((a, b) => b.score - a.score);
  for (const c of completedCandidates) {
    if (!skippedTrackIds.has(c.id)) seedSet.add(c.id);
    if (seedSet.size >= 4) break;
  }
  for (const t of prefs.library) {
    if (!skippedTrackIds.has(t.id)) seedSet.add(t.id);
    if (seedSet.size >= 6) break;
  }
  for (const h of prefs.history) {
    if (!skippedTrackIds.has(h.id)) seedSet.add(h.id);
    if (seedSet.size >= 6) break;
  }

  const topArtists = [...artistScores.entries()]
    .filter(([, score]) => score > 0.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name]) => name);

  // Rotate taste seed every 4 hours so Home/suggestions evolve smoothly through the day
  const fourHourWindow = Math.floor(now / 14_400_000);
  const tasteSeed = [
    prefs.name,
    ...prefs.languages,
    ...prefs.tags,
    ...topArtists.slice(0, 4),
    fourHourWindow,
  ].join("|");

  return {
    artistScores,
    languageWeights,
    eraWeights,
    skippedTrackIds,
    likedIds,
    playlistTrackIds,
    seedTrackIds: [...seedSet],
    topArtists,
    tasteSeed,
  };
}

export function scoreTrack(
  track: Track,
  prefs: Prefs,
  profile: TasteProfile,
  sourceKeys: string[] = [],
): number {
  let score = 0;

  // Language affinity
  const langKey = track.language?.toLowerCase() ?? "";
  if (langKey) {
    score += profile.languageWeights.get(langKey) ?? 0;
  }

  // Freshness & user era alignment
  const year = Number(track.year);
  if (Number.isFinite(year) && year > 1940) {
    const recencyBoost = Math.max(0, 3.2 - (2026 - year) * 0.25);
    const dec = Math.floor(year / 10) * 10;
    const eraAffinity = Math.min(4.5, profile.eraWeights.get(dec) ?? 0);
    score += recencyBoost + eraAffinity;
  }

  // Artist affinity (positive from completions/likes, negative from early skips)
  for (const a of splitArtists(track.artist)) {
    score += (profile.artistScores.get(a) ?? 0) * 2.1;
  }

  // Tag / discovery source boost (includes reco.getreco graph matches)
  for (const tag of prefs.tags) {
    if (sourceKeys.includes(`tag-${tag}`)) score += 5.5;
  }
  if (sourceKeys.some((k) => k.startsWith("reco-"))) score += 4.5;
  if (sourceKeys.some((k) => k.startsWith("playlist-"))) score += 2.5;
  if (sourceKeys.some((k) => k.startsWith("album-"))) score += 2.2;

  // Library / playlist positive boost
  if (profile.likedIds.has(track.id)) score += 2.0;
  if (profile.playlistTrackIds.has(track.id)) score += 1.5;

  // Early-skip penalty + recent playback cooldown to eliminate repetition
  if (profile.skippedTrackIds.has(track.id)) score -= 14;
  const historyIndex = prefs.history.findIndex((item) => item.id === track.id);
  if (historyIndex >= 0) score -= Math.max(4, 12 - historyIndex * 0.35);

  // Per-profile tie-breaker for stable 4-hour exploration variety
  score += (stableHash(`${profile.tasteSeed}:${track.id}`) % 1600) / 1000;
  return score;
}

/**
 * Diversifies a ranked list using lead-artist and album caps (MMR-style),
 * preventing one artist or movie album from repeating back-to-back.
 */
export function diversifyTracks(
  ranked: Track[],
  options: { maxPerArtist?: number; maxPerAlbum?: number; limit?: number } = {},
): Track[] {
  const maxPerArtist = options.maxPerArtist ?? 2;
  const maxPerAlbum = options.maxPerAlbum ?? 2;
  const limit = options.limit ?? 30;

  const selected: Track[] = [];
  const selectedIds = new Set<string>();
  const artistCounts = new Map<string, number>();
  const albumCounts = new Map<string, number>();

  for (const track of ranked) {
    if (selectedIds.has(track.id)) continue;
    const leadArtist = splitArtists(track.artist)[0] ?? track.artist.toLowerCase();
    const albumKey = (track.album || track.title).toLowerCase().trim();

    if ((artistCounts.get(leadArtist) ?? 0) >= maxPerArtist) continue;
    if (albumKey && (albumCounts.get(albumKey) ?? 0) >= maxPerAlbum) continue;

    selected.push(track);
    selectedIds.add(track.id);
    artistCounts.set(leadArtist, (artistCounts.get(leadArtist) ?? 0) + 1);
    if (albumKey) albumCounts.set(albumKey, (albumCounts.get(albumKey) ?? 0) + 1);
    if (selected.length >= limit) return selected;
  }

  // Second pass if strict caps left room
  for (const track of ranked) {
    if (selected.length >= limit) break;
    if (!selectedIds.has(track.id)) {
      selected.push(track);
      selectedIds.add(track.id);
    }
  }
  return selected;
}

export function rank(tracks: Track[], prefs: Prefs): Track[] {
  const profile = buildTasteProfile(prefs);
  return [...tracks]
    .map((t) => ({ t, s: scoreTrack(t, prefs, profile) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.t);
}

/**
 * "Made for you" — 80% highest-interest tracks + 20% exploration tracks
 * pulled across the expanded CDN candidate pool with strict artist/album diversity.
 */
export function madeForYou(sections: Section[], prefs: Prefs): Track[] {
  const pool = new Map<string, { track: Track; sourceKeys: string[] }>();
  for (const s of sections) {
    for (const t of s.tracks) {
      const candidate = pool.get(t.id);
      if (candidate) candidate.sourceKeys.push(s.key);
      else pool.set(t.id, { track: t, sourceKeys: [s.key] });
    }
  }

  const profile = buildTasteProfile(prefs);
  const scored = [...pool.values()]
    .map((entry) => ({
      track: entry.track,
      score: scoreTrack(entry.track, prefs, profile, entry.sourceKeys),
    }))
    .sort((a, b) => b.score - a.score);

  const exploit = diversifyTracks(
    scored.slice(0, Math.ceil(scored.length * 0.7)).map((x) => x.track),
    { maxPerArtist: 2, maxPerAlbum: 2, limit: 20 },
  );
  const exploitIds = new Set(exploit.map((t) => t.id));
  const explore = diversifyTracks(
    scored
      .filter((x) => !exploitIds.has(x.track.id) && !profile.skippedTrackIds.has(x.track.id))
      .map((x) => x.track),
    { maxPerArtist: 1, maxPerAlbum: 1, limit: 6 },
  );

  // Interleave 1 exploration pick every 4 exploit picks
  const mixed: Track[] = [];
  let eIdx = 0;
  for (let i = 0; i < exploit.length; i++) {
    mixed.push(exploit[i]!);
    if ((i + 1) % 4 === 0 && eIdx < explore.length) {
      mixed.push(explore[eIdx++]!);
    }
  }
  while (eIdx < explore.length && mixed.length < 24) {
    mixed.push(explore[eIdx++]!);
  }
  return mixed.slice(0, 24);
}
