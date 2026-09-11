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
import type { Track } from "./music";
import { getPrefs, recordPlay, usePrefs, type AudioMode } from "./store";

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
  playQueue: (tracks: Track[], startIndex?: number) => void;
  toggle: () => void;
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

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { prefs } = usePrefs();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const graphRef = useRef<{
    ctx: AudioContext;
    bass: BiquadFilterNode;
    treble: BiquadFilterNode;
    panner: StereoPannerNode;
    lfo: OscillatorNode;
    depth: GainNode;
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

    const onTime = () => setState((s) => ({ ...s, position: el.currentTime }));
    const onMeta = () => setState((s) => ({ ...s, duration: el.duration || 0 }));
    const onPlay = () => setState((s) => ({ ...s, playing: true, loading: false }));
    const onPause = () => setState((s) => ({ ...s, playing: false }));
    const onWaiting = () => setState((s) => ({ ...s, loading: true }));
    const onPlaying = () => setState((s) => ({ ...s, loading: false }));

    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("waiting", onWaiting);
    el.addEventListener("playing", onPlaying);

    return () => {
      el.pause();
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("waiting", onWaiting);
      el.removeEventListener("playing", onPlaying);
    };
  }, []);

  // --- effects graph (built on first play, needs a user gesture) -----------
  const ensureGraph = useCallback(() => {
    const el = audioRef.current;
    if (!el || graphRef.current) return graphRef.current;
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
      lfo.start();
      source.connect(bass).connect(treble).connect(panner).connect(ctx.destination);
      graphRef.current = { ctx, bass, treble, panner, lfo, depth };
    } catch {
      graphRef.current = null;
    }
    return graphRef.current;
  }, []);

  // apply audio settings whenever they change
  useEffect(() => {
    const g = graphRef.current;
    const el = audioRef.current;
    if (el) el.volume = prefs.audio.volume;
    if (!g) return;
    const preset = MODE_PRESETS[prefs.audio.mode];
    g.bass.gain.value = preset.bass + prefs.audio.bass;
    g.treble.gain.value = preset.treble + prefs.audio.treble;
    g.depth.gain.value = preset.depth;
    g.lfo.frequency.value = 1 / Math.max(2, prefs.audio.spatialSpeed);
    if (preset.depth === 0) g.panner.pan.value = 0;
  }, [prefs.audio]);

  // --- playback ------------------------------------------------------------
  const load = useCallback(
    (track: Track, autoplay: boolean) => {
      const el = audioRef.current;
      if (!el) return;
      el.src = track.url;
      el.load();
      setState((s) => ({ ...s, current: track, position: 0, duration: track.duration, loading: true }));
      recordPlay(track);
      if (autoplay) {
        ensureGraph();
        void graphRef.current?.ctx.resume();
        void el.play().catch(() => setState((s) => ({ ...s, playing: false, loading: false })));
      }
      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: track.album,
          artwork: [{ src: track.image, sizes: "500x500", type: "image/jpeg" }],
        });
      }
    },
    [ensureGraph],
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
    (tracks: Track[], startIndex = 0) => {
      const playable = tracks.filter((t) => t.url);
      if (!playable.length) return;
      const audio = getPrefs().audio;
      const first = playable[startIndex] ?? playable[0]!;
      const ordered = audio.shuffle
        ? [first, ...playable.filter((t) => t.id !== first.id).sort(() => Math.random() - 0.5)]
        : playable;
      const index = ordered.findIndex((t) => t.id === first.id);
      setState((s) => ({ ...s, queue: ordered, index }));
      load(first, true);
    },
    [load],
  );

  const next = useCallback(() => goTo(state.index + 1), [goTo, state.index]);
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
      ensureGraph();
      void graphRef.current?.ctx.resume();
      void el.play();
    } else {
      el.pause();
    }
  }, [ensureGraph, state.current]);

  const seek = useCallback((seconds: number) => {
    const el = audioRef.current;
    if (el) el.currentTime = seconds;
  }, []);

  // lock-screen / notification controls
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("play", () => toggle());
    navigator.mediaSession.setActionHandler("pause", () => toggle());
    navigator.mediaSession.setActionHandler("nexttrack", () => next());
    navigator.mediaSession.setActionHandler("previoustrack", () => prev());
  }, [next, prev, toggle]);

  const api = useMemo<PlayerApi>(
    () => ({
      ...state,
      playQueue,
      toggle,
      next,
      prev,
      seek,
      setExpanded: (open: boolean) => setState((s) => ({ ...s, expanded: open })),
    }),
    [state, playQueue, toggle, next, prev, seek],
  );

  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
