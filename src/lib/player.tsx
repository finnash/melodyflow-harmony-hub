import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Track } from "./music";
import { getRadio } from "./music.functions";
import { buildTasteProfile } from "./recommend";
import { getPrefs, recordCompletion, recordListeningSeconds, recordPlay, recordSkip, usePrefs, type AudioMode } from "./store";
import { getOfflineAudioUrl, isTrackSavedOffline } from "./offline-cache";
import { isNativeAndroid, listenToNativeMedia, updateNativeMedia } from "./native-media";
import { announceCataloguePlayback } from "./youtube";

type PlayerState = {
  queue: Track[];
  index: number;
  current: Track | null;
  playing: boolean;
  position: number;
  duration: number;
  loading: boolean;
  expanded: boolean;
};

type PlayerApi = PlayerState & {
  playQueue: (tracks: Track[], startIndex?: number, startAt?: number, sourcePlaylistId?: string) => void;
  playFromSearch: (track: Track, queryHint?: string) => void;
  diceShuffle: () => { title: string; source?: string } | null;
  toggle: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setExpanded: (open: boolean) => void;
};

const PlayerContext = createContext<PlayerApi | null>(null);

const MODE_PRESETS: Record<AudioMode, { bass: number; treble: number; depth: number }> = {
  flat: { bass: 0, treble: 0, depth: 0 },
  warm: { bass: 4, treble: -1, depth: 0 },
  wide: { bass: 1.5, treble: 1, depth: 0.35 },
  "eight-d": { bass: 3, treble: 1.5, depth: 0.95 },
};

// Battery law: Web Audio is only worth its cost when a setting actually changes the
// sound. Routing audio through an AudioContext blocks Android's hardware audio
// offload path, which measurably heats the device on long listens, so Normal mode
// with no EQ trim stays on the bare audio element.
function needsGraph(audio: ReturnType<typeof getPrefs>["audio"]) {
  const preset = MODE_PRESETS[audio.mode];
  return (
    preset.depth !== 0 ||
    preset.bass !== 0 ||
    preset.treble !== 0 ||
    audio.bass !== 0 ||
    audio.treble !== 0
  );
}

function updateMediaSessionPosition(el: HTMLAudioElement, fallbackDuration = 0) {
  if (!("mediaSession" in navigator) || !("setPositionState" in navigator.mediaSession)) return;
  const duration = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : fallbackDuration;
  if (!duration) return;
  const position = Math.max(0, Math.min(el.currentTime, duration));
  try {
    navigator.mediaSession.setPositionState({
      duration,
      playbackRate: el.playbackRate || 1,
      position,
    });
  } catch {
    /* Some browsers reject position state while media is still loading. */
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { prefs } = usePrefs();
  const radioFn = useServerFn(getRadio);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackRef = useRef<Track | null>(null);
  const queueRef = useRef<Track[]>([]);
  const activePlaylistIdRef = useRef<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const loadSeqRef = useRef(0);
  const completionRecordedRef = useRef<string | null>(null);
  const radioFetchingRef = useRef(false);
  const radioSeedRef = useRef<string | null>(null);
  const searchQueryHintRef = useRef<string>("");
  const graphRef = useRef<{
    ctx: AudioContext;
    bass: BiquadFilterNode;
    treble: BiquadFilterNode;
    panner: StereoPannerNode;
    lfo: OscillatorNode;
    depth: GainNode;
    lfoRunning: boolean;
  } | null>(null);

  const [state, setState] = useState<PlayerState>({
    queue: [],
    index: 0,
    current: null,
    playing: false,
    position: 0,
    duration: 0,
    loading: false,
    expanded: false,
  });

  // --- element -------------------------------------------------------------
  useEffect(() => {
    const el = new Audio();
    el.preload = "auto";
    el.crossOrigin = "anonymous";
    audioRef.current = el;
    (window as unknown as { __cadenceAudio?: HTMLAudioElement }).__cadenceAudio = el;

    // Throttled to whole seconds: the progress UI has no finer resolution, and
    // re-rendering the tree four times a second was burning battery.
    let lastSecond = -1;
    let lastListenClockMs = 0;
    let pendingListenSec = 0;
    let lastTrackedTrack: Track | null = null;

    const flushListening = () => {
      if (lastTrackedTrack && pendingListenSec >= 1) {
        const whole = Math.floor(pendingListenSec);
        if (whole >= 1) {
          recordListeningSeconds(lastTrackedTrack, whole);
          pendingListenSec -= whole;
        }
      }
    };

    const onTime = () => {
      const activeTrack = currentTrackRef.current;
      if (activeTrack && !el.paused) {
        if (lastTrackedTrack && lastTrackedTrack.id !== activeTrack.id) {
          flushListening();
          pendingListenSec = 0;
        }
        lastTrackedTrack = activeTrack;
        const nowMs = Date.now();
        if (lastListenClockMs > 0) {
          const dt = Math.min(5, (nowMs - lastListenClockMs) / 1000);
          if (dt > 0.2) pendingListenSec += dt;
        }
        lastListenClockMs = nowMs;
        if (pendingListenSec >= 5) {
          flushListening();
        }
      }

      const second = Math.floor(el.currentTime);
      if (second === lastSecond) return;
      lastSecond = second;
      setState((s) => ({ ...s, position: el.currentTime }));
      updateMediaSessionPosition(el);

      const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : (activeTrack?.duration ?? 0);
      if (
        activeTrack &&
        completionRecordedRef.current !== activeTrack.id &&
        ((dur > 0 && el.currentTime / dur >= 0.75) || el.currentTime >= 90)
      ) {
        completionRecordedRef.current = activeTrack.id;
        recordCompletion(activeTrack);
      }
    };
    const onMeta = () => {
      setState((s) => ({ ...s, duration: el.duration || 0 }));
      updateMediaSessionPosition(el);
    };
    const onPlay = () => {
      lastListenClockMs = Date.now();
      lastTrackedTrack = currentTrackRef.current;
      setState((s) => ({ ...s, playing: true, loading: false }));
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
      updateMediaSessionPosition(el);
    };
    const onPause = () => {
      flushListening();
      lastListenClockMs = 0;
      setState((s) => ({ ...s, playing: false }));
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
      updateMediaSessionPosition(el);
      const g = graphRef.current;
      if (g && g.ctx.state === "running") void g.ctx.suspend();
    };
    const onWaiting = () => setState((s) => ({ ...s, loading: true }));
    const onPlaying = () => setState((s) => ({ ...s, loading: false }));

    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("waiting", onWaiting);
    el.addEventListener("playing", onPlaying);

    return () => {
      flushListening();
      el.pause();
      el.removeAttribute("src");
      el.load();
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("waiting", onWaiting);
      el.removeEventListener("playing", onPlaying);
      const graph = graphRef.current;
      graphRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      if (graph) {
        try {
          graph.lfo.stop();
        } catch {
          /* already stopped */
        }
        void graph.ctx.close();
      }
      audioRef.current = null;
    };
  }, []);

  // --- effects graph (built lazily, only when a setting needs it) ----------
  const ensureGraph = useCallback(() => {
    const el = audioRef.current;
    if (!el) return null;
    if (graphRef.current) return graphRef.current;
    try {
      const ctx = new AudioContext();
      const source = ctx.createMediaElementSource(el);
      const bass = ctx.createBiquadFilter();
      bass.type = "lowshelf";
      bass.frequency.value = 220;
      const treble = ctx.createBiquadFilter();
      treble.type = "highshelf";
      treble.frequency.value = 4200;
      const panner = ctx.createStereoPanner();
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      const depth = ctx.createGain();
      depth.gain.value = 0;
      lfo.connect(depth).connect(panner.pan);
      source.connect(bass).connect(treble).connect(panner).connect(ctx.destination);
      graphRef.current = { ctx, bass, treble, panner, lfo, depth, lfoRunning: false };
    } catch {
      graphRef.current = null;
    }
    return graphRef.current;
  }, []);

  // apply audio settings whenever they change
  useEffect(() => {
    const el = audioRef.current;
    if (el) el.volume = prefs.audio.volume;
    const wanted = needsGraph(prefs.audio);
    const g = wanted ? ensureGraph() : graphRef.current;
    if (!g) return;

    const preset = MODE_PRESETS[prefs.audio.mode];
    g.bass.gain.value = preset.bass + prefs.audio.bass;
    g.treble.gain.value = preset.treble + prefs.audio.treble;
    g.depth.gain.value = preset.depth;
    g.lfo.frequency.value = 1 / Math.max(2, prefs.audio.spatialSpeed);

    if (preset.depth === 0) {
      g.panner.pan.value = 0;
      if (g.lfoRunning) {
        try {
          g.lfo.stop();
        } catch {
          /* already stopped */
        }
        g.lfoRunning = false;
      }
    } else if (!g.lfoRunning) {
      try {
        g.lfo.start();
        g.lfoRunning = true;
      } catch {
        /* an oscillator can only start once; recreate on next mode switch */
      }
    }
  }, [prefs.audio, ensureGraph]);

  const resumeGraph = useCallback(() => {
    const g = needsGraph(getPrefs().audio) ? ensureGraph() : graphRef.current;
    if (g && g.ctx.state === "suspended") void g.ctx.resume();
  }, [ensureGraph]);

  // --- playback ------------------------------------------------------------
  const load = useCallback(
    (track: Track, autoplay: boolean, startAt = 0) => {
      const el = audioRef.current;
      if (!el) return;
      const seq = ++loadSeqRef.current;
      currentTrackRef.current = track;
      if (completionRecordedRef.current !== track.id) completionRecordedRef.current = null;
      announceCataloguePlayback();
      setState((s) => ({
        ...s,
        current: track,
        position: startAt,
        duration: track.duration,
        loading: true,
      }));
      recordPlay(track);

      if ("mediaSession" in navigator) {
        const artwork = ["96x96", "192x192", "256x256", "384x384", "512x512"].map((sizes) => ({
          src: track.image,
          sizes,
          type: "image/jpeg",
        }));
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: track.album || "Cadence",
          artwork,
        });
        navigator.mediaSession.playbackState = autoplay ? "playing" : "paused";
        updateMediaSessionPosition(el, track.duration);
      }

      const startSource = (src: string, isBlob: boolean) => {
        if (loadSeqRef.current !== seq) {
          if (isBlob) URL.revokeObjectURL(src);
          return;
        }
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = null;
        }
        if (isBlob) {
          objectUrlRef.current = src;
          el.src = src;
          el.load();
          if (startAt > 0) {
            const seekStart = () => {
              el.currentTime = startAt;
              el.removeEventListener("loadedmetadata", seekStart);
            };
            el.addEventListener("loadedmetadata", seekStart);
          }
        } else {
          el.src = startAt > 0 ? `${src}#t=${Math.floor(startAt)}` : src;
          el.load();
        }
        if (autoplay) {
          resumeGraph();
          void el.play().catch(() => setState((s) => ({ ...s, playing: false, loading: false })));
        }
      };

      if (isTrackSavedOffline(track.id)) {
        void getOfflineAudioUrl(track.id).then((blobUrl) => {
          if (blobUrl) {
            startSource(blobUrl, true);
          } else {
            startSource(track.url, false);
          }
        });
      } else {
        startSource(track.url, false);
      }
    },
    [resumeGraph],
  );

  const goTo = useCallback(
    (nextIndex: number) => {
      setState((s) => {
        if (!s.queue.length) return s;
        const audio = getPrefs().audio;
        let i = nextIndex;
        if (i >= s.queue.length) {
          if (audio.repeat === "off") return { ...s, playing: false };
          i = 0;
        }
        if (i < 0) i = 0;
        const track = s.queue[i];
        if (track) load(track, true);
        return { ...s, index: i };
      });
    },
    [load],
  );

  const playQueue = useCallback(
    (tracks: Track[], startIndex = 0, startAt = 0, sourcePlaylistId?: string) => {
      const playable = tracks.filter((t) => t.url);
      if (!playable.length) return;
      searchQueryHintRef.current = "";
      activePlaylistIdRef.current = sourcePlaylistId ?? null;
      const audio = getPrefs().audio;
      const first = playable[startIndex] ?? playable[0];
      if (!first) return;
      const ordered = audio.shuffle
        ? [first, ...playable.filter((t) => t.id !== first.id).sort(() => Math.random() - 0.5)]
        : playable;
      const index = ordered.findIndex((t) => t.id === first.id);
      queueRef.current = ordered;
      setState((s) => ({ ...s, queue: ordered, index }));
      load(first, true, startAt);
    },
    [load],
  );

  /** Play a single searched song and let the Vibe/Interest Radio populate Up Next (never keyword duplicates). */
  const playFromSearch = useCallback(
    (track: Track, queryHint = "") => {
      if (!track.url) return;
      searchQueryHintRef.current = queryHint.trim();
      activePlaylistIdRef.current = null;
      radioSeedRef.current = null;
      queueRef.current = [track];
      setState((s) => ({ ...s, queue: [track], index: 0 }));
      load(track, true, 0);
    },
    [load],
  );

  /** Dice action from notification/lockscreen: supports active custom playlist, all custom playlists, and liked songs. */
  const diceShuffle = useCallback((): { title: string; source?: string } | null => {
    const p = getPrefs();
    const playlists = (p.playlists ?? []).filter((pl) => pl.tracks.some((t) => Boolean(t.url)));
    const library = (p.library ?? []).filter((t) => Boolean(t.url));
    const cur = currentTrackRef.current;

    // Prefer the active custom playlist if user started playback from it or if current queue belongs to it
    let targetPlaylist = activePlaylistIdRef.current
      ? playlists.find((pl) => pl.id === activePlaylistIdRef.current)
      : undefined;

    if (!targetPlaylist && cur && playlists.length) {
      const qIds = new Set(queueRef.current.map((t) => t.id));
      let bestScore = 0;
      for (const pl of playlists) {
        if (!pl.tracks.some((t) => t.id === cur.id)) continue;
        const overlap = pl.tracks.filter((t) => qIds.has(t.id)).length;
        if (overlap > bestScore) {
          bestScore = overlap;
          targetPlaylist = pl;
        }
      }
    }

    if (targetPlaylist) {
      const plTracks = targetPlaylist.tracks.filter((t) => Boolean(t.url));
      const candidates =
        plTracks.length > 1 && cur ? plTracks.filter((t) => t.id !== cur.id) : plTracks;
      const pick = (candidates.length ? candidates : plTracks)[
        Math.floor(Math.random() * (candidates.length || plTracks.length))
      ];
      if (!pick) return null;
      const shuffled = [
        pick,
        ...plTracks.filter((t) => t.id !== pick.id).sort(() => Math.random() - 0.5),
      ];
      playQueue(shuffled, 0, 0, targetPlaylist.id);
      return { title: pick.title, source: targetPlaylist.name };
    }

    // Fallback: combine liked library, all custom playlists, and offline saved songs
    const seen = new Set<string>();
    const combined: Track[] = [];
    for (const t of [...library, ...playlists.flatMap((pl) => pl.tracks), ...(p.savedOffline ?? [])]) {
      if (t?.url && !seen.has(t.id)) {
        seen.add(t.id);
        combined.push(t);
      }
    }
    if (!combined.length) return null;

    const candidates =
      combined.length > 1 && cur ? combined.filter((t) => t.id !== cur.id) : combined;
    const pool = candidates.length ? candidates : combined;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick) return null;
    const shuffled = [
      pick,
      ...combined.filter((t) => t.id !== pick.id).sort(() => Math.random() - 0.5),
    ];
    playQueue(shuffled, 0, 0);
    return { title: pick.title };
  }, [playQueue]);

  // Auto-extend queue seamlessly via Next Recommendation Engine near end of queue
  useEffect(() => {
    const cur = state.current;
    if (!cur || state.queue.length === 0) return;
    if (state.index < state.queue.length - 2) return;
    const p = getPrefs();
    if (p.audio.repeat === "one") return;
    if (radioFetchingRef.current || radioSeedRef.current === cur.id) return;

    radioFetchingRef.current = true;
    radioSeedRef.current = cur.id;
    const profile = buildTasteProfile(p);
    const excludeIds = [
      ...new Set([
        ...state.queue.map((t) => t.id),
        ...p.history.slice(0, 30).map((h) => h.id),
        ...profile.skippedTrackIds,
      ]),
    ].slice(0, 110);

    void radioFn({
      data: {
        trackId: cur.id,
        trackTitle: cur.title,
        ...(cur.album ? { trackAlbum: cur.album } : {}),
        ...(cur.duration ? { trackDuration: cur.duration } : {}),
        artist: cur.artist,
        ...(cur.artistId ? { artistId: cur.artistId } : {}),
        ...(cur.language ? { language: cur.language } : {}),
        ...(searchQueryHintRef.current ? { queryHint: searchQueryHintRef.current } : {}),
        excludeIds,
        seedArtists: profile.topArtists.slice(0, 5),
        userTags: p.tags.slice(0, 8),
      },
    })
      .then((more) => {
        if (!more?.length) return;
        setState((s) => {
          const existing = new Set(s.queue.map((t) => t.id));
          const fresh = more.filter((t) => t.url && !existing.has(t.id));
          if (!fresh.length) return s;
          return { ...s, queue: [...s.queue, ...fresh] };
        });
      })
      .catch(() => {
        radioSeedRef.current = null;
      })
      .finally(() => {
        radioFetchingRef.current = false;
      });
  }, [state.current, state.index, state.queue, radioFn]);

  const next = useCallback(() => {
    const el = audioRef.current;
    const cur = currentTrackRef.current;
    if (el && cur) {
      const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : cur.duration;
      if (el.currentTime < 25 && (dur <= 0 || el.currentTime / dur < 0.25)) {
        recordSkip(cur);
      }
    }
    goTo(state.index + 1);
  }, [goTo, state.index]);
  const prev = useCallback(() => {
    const el = audioRef.current;
    if (el && el.currentTime > 4) {
      el.currentTime = 0;
      return;
    }
    goTo(state.index - 1);
  }, [goTo, state.index]);

  // auto-advance
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onEnded = () => {
      const audio = getPrefs().audio;
      if (audio.repeat === "one") {
        el.currentTime = 0;
        void el.play();
        return;
      }
      if (audio.autoSkip) next();
      else setState((s) => ({ ...s, playing: false }));
    };
    el.addEventListener("ended", onEnded);
    return () => el.removeEventListener("ended", onEnded);
  }, [next]);

  const toggle = useCallback(() => {
    const el = audioRef.current;
    if (!el || !state.current) return;
    if (el.paused) {
      announceCataloguePlayback();
      resumeGraph();
      void el.play();
    } else {
      el.pause();
    }
  }, [resumeGraph, state.current]);

  const pause = useCallback(() => { audioRef.current?.pause(); }, []);

  const seek = useCallback((seconds: number) => {
    const el = audioRef.current;
    if (!el) return;
    const nextPosition = Math.max(0, Math.min(seconds, Number.isFinite(el.duration) ? el.duration : seconds));
    el.currentTime = nextPosition;
    setState((currentState) => ({ ...currentState, position: nextPosition }));
    updateMediaSessionPosition(el);
  }, []);

  // lock-screen / notification controls
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("play", () => toggle());
    navigator.mediaSession.setActionHandler("pause", () => toggle());
    navigator.mediaSession.setActionHandler("nexttrack", () => next());
    navigator.mediaSession.setActionHandler("previoustrack", () => prev());
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (typeof details.seekTime === "number") seek(details.seekTime);
    });
    return () => {
      navigator.mediaSession.setActionHandler("play", null);
      navigator.mediaSession.setActionHandler("pause", null);
      navigator.mediaSession.setActionHandler("nexttrack", null);
      navigator.mediaSession.setActionHandler("previoustrack", null);
      navigator.mediaSession.setActionHandler("seekto", null);
    };
  }, [next, prev, seek, toggle]);

  // Android owns the notification and lock-screen identity; the web player remains
  // the single audio source so effects and queue state never run twice.
  useEffect(() => {
    if (!state.current || !isNativeAndroid()) return;
    void updateNativeMedia({ title: state.current.title, artist: state.current.artist, artwork: state.current.image, playing: state.playing });
  }, [state.current, state.playing]);

  useEffect(() => {
    queueRef.current = state.queue;
  }, [state.queue]);

  useEffect(() => {
    const w = window as unknown as {
      __cadencePlayQueue?: typeof playQueue;
      __cadenceDiceShuffle?: typeof diceShuffle;
    };
    w.__cadencePlayQueue = playQueue;
    w.__cadenceDiceShuffle = diceShuffle;
    return () => {
      delete w.__cadencePlayQueue;
      delete w.__cadenceDiceShuffle;
    };
  }, [playQueue, diceShuffle]);

  useEffect(() => {
    let disposed = false;
    let handle: Awaited<ReturnType<typeof listenToNativeMedia>> = null;
    void listenToNativeMedia((action) => {
      if (action === "toggle") toggle();
      if (action === "next") next();
      if (action === "previous") prev();
      if (action === "shuffle") diceShuffle();
    }).then((listenerHandle) => {
      if (disposed) void listenerHandle?.remove();
      else handle = listenerHandle;
    });
    return () => {
      disposed = true;
      void handle?.remove();
    };
  }, [next, prev, toggle, diceShuffle]);

  const api = useMemo<PlayerApi>(
    () => ({
      ...state,
      playQueue,
      playFromSearch,
      diceShuffle,
      toggle,
      pause,
      next,
      prev,
      seek,
      setExpanded: (open: boolean) => setState((s) => ({ ...s, expanded: open })),
    }),
    [state, playQueue, playFromSearch, diceShuffle, toggle, pause, next, prev, seek],
  );

  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
