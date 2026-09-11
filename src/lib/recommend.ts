// Taste ranking. Deliberately simple and instant: it runs on the device over
// the catalogue pages we already fetched, so there is no extra network cost.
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

export function scoreTrack(track: Track, prefs: Prefs, weights: Map<string, number>) {
  let score = 0;
  if (prefs.languages.includes(track.language)) score += 3;
  const year = Number(track.year);
  if (Number.isFinite(year)) score += Math.max(0, 3 - (2026 - year) * 0.4);
  track.artist
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .forEach((a) => (score += (weights.get(a) ?? 0) * 1.2));
  if (prefs.history.some((h) => h.id === track.id)) score -= 2.5;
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
  const seen = new Set<string>();
  const pool: Track[] = [];
  sections.forEach((s) =>
    s.tracks.forEach((t) => {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        pool.push(t);
      }
    }),
  );
  return rank(pool, prefs).slice(0, 24);
}
