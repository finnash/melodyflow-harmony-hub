// Taste ranking runs on-device over the playable catalogue already fetched.
import type { Section, Track } from "./music";
import type { Prefs } from "./store";

function artistWeights(prefs: Prefs) {
  const weights = new Map<string, number>();
  prefs.history.forEach((h, i) => {
    const recency = 1 - i / Math.max(prefs.history.length, 1);
    h.artist
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean)
      .forEach((a) => weights.set(a, (weights.get(a) ?? 0) + 1 + recency));
  });
  prefs.library.forEach((t) =>
    t.artist
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .forEach((a) => weights.set(a, (weights.get(a) ?? 0) + 1.5)),
  );
  return weights;
}

function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function scoreTrack(
  track: Track,
  prefs: Prefs,
  weights: Map<string, number>,
  sourceKeys: string[] = [],
) {
  let score = 0;
  if (prefs.languages.includes(track.language)) score += 5;
  const year = Number(track.year);
  if (Number.isFinite(year)) score += Math.max(0, 3.5 - (2026 - year) * 0.35);
  track.artist
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .forEach((a) => (score += (weights.get(a) ?? 0) * 2.4));
  prefs.tags.forEach((tag) => {
    if (sourceKeys.includes(`tag-${tag}`)) score += 6;
  });
  const historyIndex = prefs.history.findIndex((item) => item.id === track.id);
  if (historyIndex >= 0) score -= Math.max(3, 10 - historyIndex * 0.45);
  if (prefs.library.some((item) => item.id === track.id)) score += 2;

  // Break otherwise-static catalogue ties differently for every taste profile,
  // while keeping the mix stable for the current day.
  const day = Math.floor(Date.now() / 86_400_000);
  const tasteSeed = [prefs.name, ...prefs.languages, ...prefs.tags, ...prefs.history.slice(0, 8).map((item) => item.id), day].join("|");
  score += (stableHash(`${tasteSeed}:${track.id}`) % 1000) / 1000;
  return score;
}

export function rank(tracks: Track[], prefs: Prefs) {
  const weights = artistWeights(prefs);
  return [...tracks]
    .map((t) => ({ t, s: scoreTrack(t, prefs, weights) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.t);
}

/** "Made for you" — best of everything the feed returned, taste-ordered. */
export function madeForYou(sections: Section[], prefs: Prefs): Track[] {
  const pool = new Map<string, { track: Track; sourceKeys: string[] }>();
  sections.forEach((s) =>
    s.tracks.forEach((t) => {
      const candidate = pool.get(t.id);
      if (candidate) candidate.sourceKeys.push(s.key);
      else pool.set(t.id, { track: t, sourceKeys: [s.key] });
    }),
  );

  const weights = artistWeights(prefs);
  const ranked = [...pool.values()].sort(
    (a, b) => scoreTrack(b.track, prefs, weights, b.sourceKeys) - scoreTrack(a.track, prefs, weights, a.sourceKeys),
  );
  const selected: Track[] = [];
  const artistCounts = new Map<string, number>();

  // Prevent one familiar artist from swallowing the whole mix. A second pass
  // fills any remaining spaces when the catalogue is unusually narrow.
  for (const candidate of ranked) {
    const leadArtist = candidate.track.artist.split(",")[0]?.trim().toLowerCase() ?? candidate.track.artist;
    if ((artistCounts.get(leadArtist) ?? 0) >= 2) continue;
    selected.push(candidate.track);
    artistCounts.set(leadArtist, (artistCounts.get(leadArtist) ?? 0) + 1);
    if (selected.length === 24) break;
  }
  if (selected.length < 24) {
    ranked.forEach(({ track }) => {
      if (selected.length < 24 && !selected.some((item) => item.id === track.id)) selected.push(track);
    });
  }
  return selected;
}
