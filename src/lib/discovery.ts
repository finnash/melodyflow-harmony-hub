import type { Track } from "./music";

export const DISCOVERY_REFRESH_MS = 60 * 60 * 1000;
export type ChartEntry = { rank: number; title: string; artist: string; image: string; track?: Track };
export type DiscoveryChart = { id: "global" | "india"; title: string; source: string; scope: string; fetchedAt: string; entries: ChartEntry[] };
export type BrowseCollection = { id: string; title: string; query: string; tone: string; image: string };
export type Discovery = { charts: DiscoveryChart[]; collections: BrowseCollection[] };

export function rankCatalogue(tracks: Track[]): ChartEntry[] {
  const seen = new Set<string>();
  return tracks.flatMap((track, index) => {
    if (seen.has(track.id)) return [];
    seen.add(track.id);
    return [{ rank: index + 1, title: track.title, artist: track.artist, image: track.image, track }];
  });
}

export const BROWSE_COLLECTIONS = [
  { id: "fresh", title: "New releases", query: "new songs 2026", tone: "discovery-rose", language: "hindi" },
  { id: "english", title: "Global pop", query: "english pop hits", tone: "discovery-teal", language: "english" },
  { id: "hindi", title: "Hindi", query: "hindi hits", tone: "discovery-red", language: "hindi" },
  { id: "punjabi", title: "Punjabi", query: "punjabi hits", tone: "discovery-green", language: "punjabi" },
  { id: "tamil", title: "Tamil", query: "tamil hits", tone: "discovery-rose", language: "tamil" },
  { id: "telugu", title: "Telugu", query: "telugu hits", tone: "discovery-teal", language: "telugu" },
  { id: "romance", title: "Romance", query: "romantic hits", tone: "discovery-red", language: "hindi" },
  { id: "chill", title: "Slow evenings", query: "chill acoustic", tone: "discovery-green", language: "english" },
  { id: "workout", title: "Workout", query: "workout pump", tone: "discovery-teal", language: "punjabi" },
  { id: "indie", title: "Indie finds", query: "indie acoustic", tone: "discovery-rose", language: "english" },
  { id: "retro", title: "Classics", query: "retro classics hindi", tone: "discovery-green", language: "hindi" },
  { id: "marathi", title: "Marathi", query: "marathi hits", tone: "discovery-red", language: "marathi" },
] as const;