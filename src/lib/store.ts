// Local, per-device preferences and library. v1 has no accounts, so nothing
// here is shared between users — each install keeps its own taste profile.
import { useCallback, useEffect, useState } from "react";
import type { Track } from "./music";

const KEY = "cadence.v1";

export type AudioMode = "flat" | "warm" | "wide" | "eight-d";

export type Prefs = {
  onboarded: boolean;
  name: string;
  languages: string[];
  tags: string[];
  library: Track[];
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
  languages: [],
  tags: [],
  library: [],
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
    setLocal(getPrefs());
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
