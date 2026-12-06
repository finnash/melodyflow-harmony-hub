// Local, per-device preferences and library. v1 has no accounts, so nothing
// here is shared between users — each install keeps its own taste profile.
import { useCallback, useEffect, useState } from "react";
import type { Track } from "./music";

const KEY = "cadence.v1";

export type AudioMode = "flat" | "warm" | "wide" | "eight-d";
export type ThemeId = "neutral" | "aura" | "noir" | "forest";

export type CustomPlaylist = {
  id: string;
  name: string;
  tracks: Track[];
};

export type Prefs = {
  onboarded: boolean;
  name: string;
  theme?: ThemeId;
  languages: string[];
  tags: string[];
  library: Track[];
  likedName?: string;
  playlists?: CustomPlaylist[];
  history: { id: string; artist: string; tags: string[]; at: number; track: Track }[];
  audio: {
    mode: AudioMode;
    bass: number; // -8..8 dB
    treble: number; // -8..8 dB
    spatialSpeed: number; // seconds per full rotation
    volume: number; // 0..1
    autoSkip: boolean;
    shuffle: boolean;
    repeat: "off" | "one" | "all";
    touchSounds: boolean;
  };
};

export const defaultPrefs: Prefs = {
  onboarded: false,
  name: "",
  theme: "neutral",
  languages: [],
  tags: [],
  library: [],
  likedName: "Liked",
  playlists: [],
  history: [],
  audio: {
    mode: "flat",
    bass: 0,
    treble: 0,
    spatialSpeed: 12,
    volume: 1,
    autoSkip: true,
    shuffle: false,
    repeat: "all",
    touchSounds: true,
  },
};

function read(): Prefs {
  if (typeof window === "undefined") return defaultPrefs;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultPrefs;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      ...defaultPrefs,
      ...parsed,
      audio: { ...defaultPrefs.audio, ...(parsed.audio ?? {}) },
    };
  } catch {
    return defaultPrefs;
  }
}

const listeners = new Set<(p: Prefs) => void>();
let current: Prefs | null = null;

export function getPrefs(): Prefs {
  if (!current) current = read();
  return current;
}

export function setPrefs(update: Partial<Prefs> | ((p: Prefs) => Partial<Prefs>)) {
  const base = getPrefs();
  const patch = typeof update === "function" ? update(base) : update;
  current = { ...base, ...patch, audio: { ...base.audio, ...(patch.audio ?? {}) } };
  if (typeof document !== "undefined") {
    document.documentElement.dataset["theme"] = current.theme || "neutral";
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage full or unavailable — keep in-memory state */
  }
  listeners.forEach((l) => l(current as Prefs));
}

export function usePrefs() {
  const [prefs, setLocal] = useState<Prefs>(defaultPrefs);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const initial = getPrefs();
    document.documentElement.dataset["theme"] = initial.theme || "neutral";
    setLocal(initial);
    setReady(true);
    const listener = (p: Prefs) => setLocal({ ...p });
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const update = useCallback(
    (patch: Partial<Prefs> | ((p: Prefs) => Partial<Prefs>)) => setPrefs(patch),
    [],
  );

  return { prefs, update, ready };
}

export function toggleLibrary(track: Track) {
  const { library } = getPrefs();
  const exists = library.some((t) => t.id === track.id);
  setPrefs({
    library: exists ? library.filter((t) => t.id !== track.id) : [track, ...library].slice(0, 300),
  });
  return !exists;
}

export function recordPlay(track: Track) {
  const { history } = getPrefs();
  setPrefs({
    history: [{ id: track.id, artist: track.artist, tags: [track.language], at: Date.now(), track }]
      .concat(history.filter((h) => h.id !== track.id))
      .slice(0, 200),
  });
}

export function renameLikedLibrary(nextName: string) {
  const trimmed = nextName.trim();
  if (!trimmed) return;
  setPrefs({ likedName: trimmed });
}

export function createCustomPlaylist(name: string, initialTrack?: Track): CustomPlaylist | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const { playlists = [] } = getPrefs();
  const created: CustomPlaylist = {
    id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    tracks: initialTrack ? [initialTrack] : [],
  };
  setPrefs({ playlists: [created, ...playlists] });
  return created;
}

export function renameCustomPlaylist(id: string, nextName: string) {
  const trimmed = nextName.trim();
  if (!trimmed) return;
  const { playlists = [] } = getPrefs();
  setPrefs({
    playlists: playlists.map((pl) => (pl.id === id ? { ...pl, name: trimmed } : pl)),
  });
}

export function toggleTrackInPlaylist(playlistId: string, track: Track) {
  const { playlists = [] } = getPrefs();
  let added = false;
  setPrefs({
    playlists: playlists.map((pl) => {
      if (pl.id !== playlistId) return pl;
      const exists = pl.tracks.some((t) => t.id === track.id);
      added = !exists;
      return {
        ...pl,
        tracks: exists
          ? pl.tracks.filter((t) => t.id !== track.id)
          : [track, ...pl.tracks].slice(0, 300),
      };
    }),
  });
  return added;
}
