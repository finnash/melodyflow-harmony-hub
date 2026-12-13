// Local, per-device preferences and library. v1 has no accounts, so nothing
// here is shared between users — each install keeps its own taste profile.
import { useCallback, useEffect, useState } from "react";
import type { Track } from "./music";
import { supabase } from "@/integrations/supabase/client";
import { canCreatePlaylist, toggleLikedTrack } from "./account-rules";
import type { AccentId, ThemeId } from "@/design-system/tokens";
import { resolveCadenceTheme } from "@/design-system/themeEngine";

const KEY = "cadence.v1";

export type AudioMode = "flat" | "warm" | "wide" | "eight-d";
export type { ThemeId, AccentId };
export type StreamingQuality = "standard" | "high" | "lossless";
export type CrossfadeSeconds = 0 | 3 | 6 | 12;

export type CustomPlaylist = {
  id: string;
  name: string;
  tracks: Track[];
};

export type OfflineSavedTrack = Track & {
  sizeBytes?: number;
  savedAt?: number;
};

export type TrackEngagement = {
  completions: number;
  skips: number;
  at: number;
  artist: string;
  language: string;
  year: string;
};

export type DailyArtistListen = {
  name: string;
  seconds: number;
  image?: string;
  artistId?: string;
};

export type DailyListenBucket = {
  seconds: number;
  artists: Record<string, DailyArtistListen>;
};

export type ListeningStats = {
  /** Keyed by local calendar date YYYY-MM-DD */
  daily: Record<string, DailyListenBucket>;
};

export type Prefs = {
  onboarded: boolean;
  name: string;
  theme?: ThemeId;
  accent?: AccentId;
  dynamicTheme?: boolean;
  crossfade?: CrossfadeSeconds;
  gapless?: boolean;
  normalizeVolume?: boolean;
  quality?: StreamingQuality;
  spatialAudio?: boolean;
  wifiOnly?: boolean;
  releaseAlerts?: boolean;
  privateSession?: boolean;
  selectedArtists?: string[];
  languages: string[];
  tags: string[];
  library: Track[];
  likedName?: string;
  playlists?: CustomPlaylist[];
  savedOffline?: OfflineSavedTrack[];
  engagements?: Record<string, TrackEngagement>;
  listeningStats?: ListeningStats;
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
  accent: "ocean",
  dynamicTheme: false,
  crossfade: 3,
  gapless: true,
  normalizeVolume: true,
  quality: "high",
  spatialAudio: false,
  wifiOnly: true,
  releaseAlerts: true,
  privateSession: false,
  languages: [],
  tags: [],
  library: [],
  likedName: "Liked",
  playlists: [],
  savedOffline: [],
  engagements: {},
  listeningStats: { daily: {} },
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
let activeArtworkTintHex = "#4E8EE9";

export function setDynamicArtworkTint(tintHex: string) {
  activeArtworkTintHex = tintHex || "#4E8EE9";
  applyThemeTokens(getPrefs(), activeArtworkTintHex);
}

export function getPrefs(): Prefs {
  if (!current) current = read();
  return current;
}

export function applyThemeTokens(p: Prefs, artworkTintHex = activeArtworkTintHex) {
  if (typeof document === "undefined") return;
  const resolved = resolveCadenceTheme(
    p.theme || "neutral",
    p.accent || "ocean",
    Boolean(p.dynamicTheme),
    artworkTintHex,
  );
  const root = document.documentElement;
  root.dataset["theme"] = resolved.theme.id;
  const s = root.style;
  s.setProperty("--cadence-home-bg", resolved.theme.homeBackground);
  s.setProperty("--cadence-player-bg", resolved.theme.playerBackground);
  s.setProperty("--cadence-lyric-bg", resolved.theme.lyricPlayerBackground);
  s.setProperty("--cadence-lyric-accent", resolved.theme.lyricAccentText);
  s.setProperty("--cadence-lyric-play-bg", resolved.theme.lyricPlayButtonBackground);
  s.setProperty("--cadence-artist-bg", resolved.theme.artistBackground);
  s.setProperty("--cadence-mini-bg", resolved.theme.miniPlayerBackground);
  s.setProperty("--cadence-mini-border", resolved.theme.miniPlayerBorder);
  s.setProperty("--cadence-mini-text", resolved.theme.miniPlayerTextPrimary);
  s.setProperty("--cadence-mini-sub", resolved.theme.miniPlayerTextSecondary);
  s.setProperty("--cadence-tab-bg", resolved.theme.tabBarBackground);
  s.setProperty("--cadence-tab-border", resolved.theme.tabBarBorder);
  s.setProperty("--cadence-tab-active", resolved.theme.tabBarActiveColor);
  s.setProperty("--cadence-tab-inactive", resolved.theme.tabBarInactiveColor);
  s.setProperty("--cadence-play-bg", resolved.theme.playButtonBackground);
  s.setProperty("--cadence-play-icon", resolved.theme.playButtonIcon);
  s.setProperty("--cadence-follow-bg", resolved.theme.followButtonBackground);
  s.setProperty("--cadence-follow-text", resolved.theme.followButtonText);
  s.setProperty("--cadence-scrubber-track", resolved.theme.scrubberTrackColor);
  s.setProperty("--cadence-scrubber-fill", resolved.scrubberFill);
  s.setProperty("--cadence-accent-swatch", resolved.accent.swatchHex);
  s.setProperty("--cadence-accent-chip-bg", resolved.activeChipBg);
  s.setProperty("--cadence-accent-chip-text", resolved.activeChipText);
  s.setProperty("--cadence-accent-highlight", resolved.accent.highlightHex);
  s.setProperty("--cadence-sheet-bg", resolved.theme.sheetBackground);
  s.setProperty("--cadence-sheet-border", resolved.theme.sheetBorder);
  s.setProperty("--cadence-dynamic-glow", resolved.dynamicGlowOverlay);
  s.setProperty("--cadence-dynamic-header", resolved.dynamicHeaderTint);
  s.setProperty("--primary", resolved.accent.swatchHex);
}

export function setPrefs(update: Partial<Prefs> | ((p: Prefs) => Partial<Prefs>)) {
  const base = getPrefs();
  const patch = typeof update === "function" ? update(base) : update;
  current = { ...base, ...patch, audio: { ...base.audio, ...(patch.audio ?? {}) } };
  applyThemeTokens(current);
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
    applyThemeTokens(initial);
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
    library: toggleLikedTrack(library, track),
  });
  return !exists;
}

export function recordPlay(track: Track) {
  const prefs = getPrefs();
  if (prefs.privateSession) return;
  const now = new Date();
  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const daily = { ...(prefs.listeningStats?.daily ?? {}) };
  const bucket = daily[dayKey] ?? { seconds: 0, artists: {} };
  const leadName = track.artists?.[0]?.name || track.artist.split(",")[0]?.trim() || track.artist;
  const leadId = track.artistId || track.artists?.[0]?.id;
  const leadKey = leadName.toLowerCase();
  const prevArtist = bucket.artists[leadKey];
  const resolvedArtistId = prevArtist?.artistId ?? leadId;
  const artistEntry: DailyArtistListen = {
    name: leadName,
    seconds: prevArtist?.seconds ?? 0,
    image: prevArtist?.image ?? track.image,
    ...(resolvedArtistId ? { artistId: resolvedArtistId } : {}),
  };

  daily[dayKey] = {
    seconds: bucket.seconds,
    artists: {
      ...bucket.artists,
      [leadKey]: artistEntry,
    },
  };

  setPrefs({
    listeningStats: { daily },
    history: [{ id: track.id, artist: track.artist, tags: [track.language], at: Date.now(), track }]
      .concat(prefs.history.filter((h) => h.id !== track.id))
      .slice(0, 200),
  });
}

export function recordListeningSeconds(track: Track, deltaSeconds: number) {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
  const prefs = getPrefs();
  if (prefs.privateSession) return;

  const now = new Date();
  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const daily = { ...(prefs.listeningStats?.daily ?? {}) };
  const bucket = daily[dayKey] ?? { seconds: 0, artists: {} };
  const leadName = track.artists?.[0]?.name || track.artist.split(",")[0]?.trim() || track.artist;
  const leadId = track.artistId || track.artists?.[0]?.id;
  const leadKey = leadName.toLowerCase();
  const prevArtist = bucket.artists[leadKey];
  const resolvedArtistId = prevArtist?.artistId ?? leadId;
  const artistEntry: DailyArtistListen = {
    name: leadName,
    seconds: (prevArtist?.seconds ?? 0) + deltaSeconds,
    image: prevArtist?.image ?? track.image,
    ...(resolvedArtistId ? { artistId: resolvedArtistId } : {}),
  };

  daily[dayKey] = {
    seconds: bucket.seconds + deltaSeconds,
    artists: {
      ...bucket.artists,
      [leadKey]: artistEntry,
    },
  };

  // Prune buckets older than 65 days
  const keys = Object.keys(daily).sort();
  if (keys.length > 65) {
    for (const oldKey of keys.slice(0, keys.length - 65)) {
      delete daily[oldKey];
    }
  }

  setPrefs({ listeningStats: { daily } });
}

function updateEngagement(track: Track, delta: { complete?: boolean; skip?: boolean }) {
  const currentPrefs = getPrefs();
  if (currentPrefs.privateSession) return;
  const engagements = { ...(currentPrefs.engagements ?? {}) };
  const prev = engagements[track.id];
  engagements[track.id] = {
    completions: (prev?.completions ?? 0) + (delta.complete ? 1 : 0),
    skips: (prev?.skips ?? 0) + (delta.skip ? 1 : 0),
    at: Date.now(),
    artist: track.artist,
    language: track.language,
    year: track.year,
  };
  const entries = Object.entries(engagements);
  if (entries.length > 250) {
    entries.sort((a, b) => b[1].at - a[1].at);
    setPrefs({ engagements: Object.fromEntries(entries.slice(0, 250)) });
  } else {
    setPrefs({ engagements });
  }
}

export function recordCompletion(track: Track) {
  updateEngagement(track, { complete: true });
}

export function recordSkip(track: Track) {
  updateEngagement(track, { skip: true });
}

export function renameLikedLibrary(nextName: string) {
  const trimmed = nextName.trim();
  if (!trimmed) return;
  setPrefs({ likedName: trimmed });
}

export async function createCustomPlaylist(name: string, initialTrack?: Track): Promise<CustomPlaylist | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !canCreatePlaylist(data.user?.id)) {
    window.dispatchEvent(new Event("cadence:playlist-signin"));
    return null;
  }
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

export function deleteCustomPlaylist(id: string) {
  const { playlists = [] } = getPrefs();
  setPrefs({
    playlists: playlists.filter((pl) => pl.id !== id),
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

export function addOfflineTrackPref(track: Track, sizeBytes: number) {
  const { savedOffline = [] } = getPrefs();
  const entry: OfflineSavedTrack = {
    ...track,
    sizeBytes,
    savedAt: Date.now(),
  };
  setPrefs({
    savedOffline: [entry, ...savedOffline.filter((t) => t.id !== track.id)].slice(0, 200),
  });
}

export function removeOfflineTrackPref(trackId: string) {
  const { savedOffline = [] } = getPrefs();
  setPrefs({
    savedOffline: savedOffline.filter((t) => t.id !== trackId),
  });
}
