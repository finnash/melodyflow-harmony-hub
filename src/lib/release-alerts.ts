import type { Track } from "./music";
import type { Prefs } from "./store";

const SEEN_RELEASES_KEY = "cadence.seen_releases.v1";

function getSeenReleaseIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_RELEASES_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === "string")) : new Set();
  } catch {
    return new Set();
  }
}

export function dismissReleaseAlert(trackId: string) {
  if (typeof window === "undefined" || !trackId) return;
  try {
    const seen = getSeenReleaseIds();
    seen.add(trackId);
    const trimmed = [...seen].slice(-120);
    window.localStorage.setItem(SEEN_RELEASES_KEY, JSON.stringify(trimmed));
  } catch {
    /* ignore */
  }
}

/**
 * Matches recent catalogue drops against the listener's followed/liked/top-listened artists.
 * Returns null immediately when New Release Alerts is turned off in Settings.
 */
export function findUnseenNewReleaseAlert(
  newReleases: Track[],
  prefs: Prefs,
): Track | null {
  if (!(prefs.releaseAlerts ?? true) || !newReleases.length) return null;

  const followedArtists = new Set<string>();
  for (const name of prefs.selectedArtists ?? []) {
    if (name.trim()) followedArtists.add(name.trim().toLowerCase());
  }
  for (const track of prefs.library ?? []) {
    const lead = track.artists?.[0]?.name || track.artist.split(",")[0]?.trim();
    if (lead) followedArtists.add(lead.toLowerCase());
  }
  for (const bucket of Object.values(prefs.listeningStats?.daily ?? {})) {
    for (const artist of Object.values(bucket.artists ?? {})) {
      if (artist?.name && artist.seconds >= 60) {
        followedArtists.add(artist.name.toLowerCase());
      }
    }
  }
  if (!followedArtists.size) return null;

  const seen = getSeenReleaseIds();
  const minYear = new Date().getFullYear() - 1;

  for (const track of newReleases) {
    if (!track.url || seen.has(track.id)) continue;
    const yr = Number(track.year);
    if (yr && yr < minYear) continue;
    const lead = (track.artists?.[0]?.name || track.artist.split(",")[0]?.trim() || "").toLowerCase();
    if (lead && followedArtists.has(lead)) {
      return track;
    }
  }
  return null;
}
