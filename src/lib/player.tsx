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
import { getPrefs, recordCompletion, recordListeningSeconds, recordPlay, recordSkip, usePrefs, type AudioMode, type Prefs } from "./store";
import { applyQualityToUrl } from "./audio-quality";
import { getOfflineAudioUrl, isTrackSavedOffline } from "./offline-cache";
import { isNativeAndroid, listenToNativeMedia, updateNativeMedia } from "./native-media";
import { announceCataloguePlayback } from "./youtube";

export type SleepTimerChoice = "off" | "end-of-track" | 15 | 30 | 45 | 60;

export type SleepTimerState = {
  mode: "off" | "minutes" | "end-of-track";
  minutes: number | null;
  endsAtMs: number | null;
  remainingSeconds: number | null;
};

type PlayerState = {
  queue: Track[];
  index: number;
  current: Track | null;
  playing: boolean;
  position: number;
  duration: number;
  loading: boolean;
  expanded: boolean;
  sleepTimer: SleepTimerState;
};

type PlayerApi = PlayerState & {
  playQueue: (tracks: Track[], startIndex?: number, startAt?: number, sourcePlaylistId?: string) => void;
  playFromSearch: (track: Track, queryHint?: string) => void;
  diceShuffle: () => { title: string; source?: string } | null;
  setSleepTimer: (choice: SleepTimerChoice) => void;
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
// with no EQ trim and Normalize Volume off stays on the bare audio elements.
function needsGraph(p: Prefs) {
  const preset = MODE_PRESETS[p.audio.mode];
  return (
    Boolean(p.normalizeVolume ?? true) ||
    preset.depth !== 0 ||
    preset.bass !== 0 ||
    preset.treble !== 0 ||
    p.audio.bass !== 0 ||
    p.audio.treble !== 0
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
  const deckARef = useRef<HTMLAudioElement | null>(null);
  const deckBRef = useRef<HTMLAudioElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const standbyRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackRef = useRef<Track | null>(null);
  const queueRef = useRef<Track[]>([]);
  const indexRef = useRef<number>(0);
  const activePlaylistIdRef = useRef<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const standbyObjectUrlRef = useRef<string | null>(null);
  const preloadedTrackIdRef = useRef<string | null>(null);
  const crossfadeForTrackIdRef = useRef<string | null>(null);
  const crossfadeTimerRef = useRef<number | null>(null);
  const loadSeqRef = useRef(0);
  const completionRecordedRef = useRef<string | null>(null);
  const radioFetchingRef = useRef(false);
  const radioSeedRef = useRef<string | null>(null);
  const searchQueryHintRef = useRef<string>("");
  const sleepModeRef = useRef<SleepTimerState["mode"]>("off");
  const sleepEndsAtRef = useRef<number | null>(null);
  const graphRef = useRef<{
    ctx: AudioContext;
    compressor: DynamicsCompressorNode;
    makeupGain: GainNode;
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
    sleepTimer: { mode: "off", minutes: null, endsAtMs: null, remainingSeconds: null },
  });

  const cancelCrossfadeAndClearStandby = useCallback(() => {
    if (crossfadeTimerRef.current !== null) {
      window.clearInterval(crossfadeTimerRef.current);
      crossfadeTimerRef.current = null;
    }
    const sb = standbyRef.current;
    if (sb) {
      sb.pause();
      sb.removeAttribute("src");
      sb.load();
      sb.volume = getPrefs().audio.volume;
    }
    if (standbyObjectUrlRef.current) {
      URL.revokeObjectURL(standbyObjectUrlRef.current);
      standbyObjectUrlRef.current = null;
    }
    preloadedTrackIdRef.current = null;
    crossfadeForTrackIdRef.current = null;
  }, []);

  const preloadStandby = useCallback((nextTrack: Track) => {
    const sb = standbyRef.current;
    if (!sb || preloadedTrackIdRef.current === nextTrack.id) return;
    preloadedTrackIdRef.current = nextTrack.id;
    const quality = getPrefs().quality ?? "high";

    if (isTrackSavedOffline(nextTrack.id)) {
      void getOfflineAudioUrl(nextTrack.id).then((blobUrl) => {
        if (!sb || preloadedTrackIdRef.current !== nextTrack.id) {
          if (blobUrl) URL.revokeObjectURL(blobUrl);
          return;
        }
        if (standbyObjectUrlRef.current) {
          URL.revokeObjectURL(standbyObjectUrlRef.current);
          standbyObjectUrlRef.current = null;
        }
        if (blobUrl) {
          standbyObjectUrlRef.current = blobUrl;
          sb.src = blobUrl;
        } else {
          sb.src = applyQualityToUrl(nextTrack.url, quality);
        }
        sb.load();
      });
    } else {
      if (standbyObjectUrlRef.current) {
        URL.revokeObjectURL(standbyObjectUrlRef.current);
        standbyObjectUrlRef.current = null;
      }
      sb.src = applyQualityToUrl(nextTrack.url, quality);
      sb.load();
    }
  }, []);

  // --- dual elements -------------------------------------------------------
  useEffect(() => {
    const deckA = new Audio();
    const deckB = new Audio();
    for (const el of [deckA, deckB]) {
      el.preload = "auto";
      el.crossOrigin = "anonymous";
    }
    deckARef.current = deckA;
    deckBRef.current = deckB;
    audioRef.current = deckA;
    standbyRef.current = deckB;
    (window as unknown as { __cadenceAudio?: HTMLAudioElement }).__cadenceAudio = deckA;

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

    const getUpcoming = () => {
      const p = getPrefs();
      if (!p.audio.autoSkip || p.audio.repeat === "one") return null;
      const q = queueRef.current;
      if (!q.length) return null;
      let nextIdx = indexRef.current + 1;
      if (nextIdx >= q.length) {
        if (p.audio.repeat === "off") return null;
        nextIdx = 0;
      }
      const nextTrack = q[nextIdx];
      return nextTrack ? { nextTrack, nextIdx } : null;
    };

    const publishMediaMeta = (el: HTMLAudioElement, track: Track, playing: boolean) => {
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
        navigator.mediaSession.playbackState = playing ? "playing" : "paused";
        updateMediaSessionPosition(el, track.duration);
      }
    };

    const performGaplessOrCrossfadeSwitch = (
      upcomingTrack: Track,
      upcomingIdx: number,
      fadeSeconds: number,
    ) => {
      const outgoing = audioRef.current;
      const incoming = standbyRef.current;
      if (!outgoing || !incoming) return;
      if (preloadedTrackIdRef.current !== upcomingTrack.id) {
        preloadStandby(upcomingTrack);
      }
      if (crossfadeTimerRef.current !== null) {
        window.clearInterval(crossfadeTimerRef.current);
        crossfadeTimerRef.current = null;
      }

      const targetVol = getPrefs().audio.volume;
      incoming.volume = fadeSeconds > 0 ? 0 : targetVol;
      incoming.currentTime = 0;

      // Swap active & standby roles immediately
      const prevObjUrl = objectUrlRef.current;
      objectUrlRef.current = standbyObjectUrlRef.current;
      standbyObjectUrlRef.current = null;
      preloadedTrackIdRef.current = null;

      audioRef.current = incoming;
      standbyRef.current = outgoing;
      (window as unknown as { __cadenceAudio?: HTMLAudioElement }).__cadenceAudio = incoming;

      flushListening();
      pendingListenSec = 0;
      lastSecond = -1;
      lastListenClockMs = Date.now();
      lastTrackedTrack = upcomingTrack;
      currentTrackRef.current = upcomingTrack;
      indexRef.current = upcomingIdx;
      if (completionRecordedRef.current !== upcomingTrack.id) {
        completionRecordedRef.current = null;
      }

      recordPlay(upcomingTrack);
      publishMediaMeta(incoming, upcomingTrack, true);
      setState((s) => ({
        ...s,
        current: upcomingTrack,
        index: upcomingIdx,
        position: 0,
        duration: upcomingTrack.duration,
        playing: true,
        loading: false,
      }));

      void incoming.play().catch(() => {});

      if (fadeSeconds <= 0) {
        outgoing.pause();
        outgoing.removeAttribute("src");
        outgoing.load();
        outgoing.volume = targetVol;
        if (prevObjUrl) URL.revokeObjectURL(prevObjUrl);
        return;
      }

      const totalMs = fadeSeconds * 1000;
      const startedAt = Date.now();
      crossfadeTimerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const t = Math.min(1, elapsed / totalMs);
        incoming.volume = Math.min(1, targetVol * t);
        outgoing.volume = Math.max(0, targetVol * (1 - t));
        if (t >= 1) {
          if (crossfadeTimerRef.current !== null) {
            window.clearInterval(crossfadeTimerRef.current);
            crossfadeTimerRef.current = null;
          }
          outgoing.pause();
          outgoing.removeAttribute("src");
          outgoing.load();
          outgoing.volume = getPrefs().audio.volume;
          if (prevObjUrl) URL.revokeObjectURL(prevObjUrl);
        }
      }, 50);
    };

    const bindDeck = (el: HTMLAudioElement) => {
      const onTime = () => {
        if (el !== audioRef.current) return;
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

        const dur =
          Number.isFinite(el.duration) && el.duration > 0 ? el.duration : (activeTrack?.duration ?? 0);
        const remaining = dur > 0 ? dur - el.currentTime : 0;

        // Preload upcoming track for Gapless or Crossfade (suppressed if ending after current track)
        if (activeTrack && dur > 8 && !el.paused && sleepModeRef.current !== "end-of-track") {
          const p = getPrefs();
          const fadeSec = p.crossfade ?? 3;
          const gapless = p.gapless ?? true;
          const upcoming = getUpcoming();
          if (upcoming && (gapless || fadeSec > 0) && remaining <= Math.max(12, fadeSec + 4)) {
            preloadStandby(upcoming.nextTrack);
          }
          if (
            upcoming &&
            fadeSec > 0 &&
            dur > fadeSec + 3 &&
            remaining > 0.2 &&
            remaining <= fadeSec &&
            crossfadeForTrackIdRef.current !== activeTrack.id
          ) {
            crossfadeForTrackIdRef.current = activeTrack.id;
            performGaplessOrCrossfadeSwitch(upcoming.nextTrack, upcoming.nextIdx, fadeSec);
            return;
          }
        }

        const second = Math.floor(el.currentTime);
        if (second === lastSecond) return;
        lastSecond = second;
        setState((s) => ({ ...s, position: el.currentTime }));
        updateMediaSessionPosition(el);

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
        if (el !== audioRef.current) return;
        setState((s) => ({ ...s, duration: el.duration || 0 }));
        updateMediaSessionPosition(el);
      };
      const onPlay = () => {
        if (el !== audioRef.current) return;
        lastListenClockMs = Date.now();
        lastTrackedTrack = currentTrackRef.current;
        setState((s) => ({ ...s, playing: true, loading: false }));
        if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
        updateMediaSessionPosition(el);
      };
      const onPause = () => {
        if (el !== audioRef.current) return;
        flushListening();
        lastListenClockMs = 0;
        setState((s) => ({ ...s, playing: false }));
        if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
        updateMediaSessionPosition(el);
        const g = graphRef.current;
        if (g && g.ctx.state === "running") void g.ctx.suspend();
      };
      const onWaiting = () => {
        if (el !== audioRef.current) return;
        setState((s) => ({ ...s, loading: true }));
      };
      const onPlaying = () => {
        if (el !== audioRef.current) return;
        setState((s) => ({ ...s, loading: false }));
      };
      const onEnded = () => {
        if (el !== audioRef.current) return;
        const p = getPrefs();
        if (sleepModeRef.current === "end-of-track") {
          sleepModeRef.current = "off";
          sleepEndsAtRef.current = null;
          el.volume = p.audio.volume;
          setState((s) => ({
            ...s,
            playing: false,
            sleepTimer: { mode: "off", minutes: null, endsAtMs: null, remainingSeconds: null },
          }));
          return;
        }
        if (p.audio.repeat === "one") {
          el.currentTime = 0;
          void el.play();
          return;
        }
        const upcoming = getUpcoming();
        if (
          upcoming &&
          (p.gapless ?? true) &&
          preloadedTrackIdRef.current === upcoming.nextTrack.id
        ) {
          performGaplessOrCrossfadeSwitch(upcoming.nextTrack, upcoming.nextIdx, 0);
          return;
        }
        if (p.audio.autoSkip && upcoming) {
          goToRef.current(upcoming.nextIdx);
        } else {
          setState((s) => ({ ...s, playing: false }));
        }
      };

      el.addEventListener("timeupdate", onTime);
      el.addEventListener("loadedmetadata", onMeta);
      el.addEventListener("play", onPlay);
      el.addEventListener("pause", onPause);
      el.addEventListener("waiting", onWaiting);
      el.addEventListener("playing", onPlaying);
      el.addEventListener("ended", onEnded);

      return () => {
        el.removeEventListener("timeupdate", onTime);
        el.removeEventListener("loadedmetadata", onMeta);
        el.removeEventListener("play", onPlay);
        el.removeEventListener("pause", onPause);
        el.removeEventListener("waiting", onWaiting);
        el.removeEventListener("playing", onPlaying);
        el.removeEventListener("ended", onEnded);
      };
    };

    const unbindA = bindDeck(deckA);
    const unbindB = bindDeck(deckB);

    return () => {
      flushListening();
      if (crossfadeTimerRef.current !== null) {
        window.clearInterval(crossfadeTimerRef.current);
      }
      unbindA();
      unbindB();
      for (const el of [deckA, deckB]) {
        el.pause();
        el.removeAttribute("src");
        el.load();
      }
      const graph = graphRef.current;
      graphRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      if (standbyObjectUrlRef.current) {
        URL.revokeObjectURL(standbyObjectUrlRef.current);
        standbyObjectUrlRef.current = null;
      }
      if (graph) {
        try {
          graph.lfo.stop();
        } catch {
          /* already stopped */
        }
        void graph.ctx.close();
      }
      deckARef.current = null;
      deckBRef.current = null;
      audioRef.current = null;
      standbyRef.current = null;
    };
  }, [preloadStandby]);

  const goToRef = useRef<(idx: number) => void>(() => {});

  // --- effects graph (built lazily, only when EQ/8D/NormalizeVolume needs it) ---
  const ensureGraph = useCallback(() => {
    const deckA = deckARef.current;
    const deckB = deckBRef.current;
    if (!deckA || !deckB) return null;
    if (graphRef.current) return graphRef.current;
    try {
      const ctx = new AudioContext();
      const sourceA = ctx.createMediaElementSource(deckA);
      const sourceB = ctx.createMediaElementSource(deckB);
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.25;
      const makeupGain = ctx.createGain();
      makeupGain.gain.value = 1.12;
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

      sourceA.connect(compressor);
      sourceB.connect(compressor);
      compressor.connect(makeupGain).connect(bass).connect(treble).connect(panner).connect(ctx.destination);
      graphRef.current = { ctx, compressor, makeupGain, bass, treble, panner, lfo, depth, lfoRunning: false };
    } catch {
      graphRef.current = null;
    }
    return graphRef.current;
  }, []);

  // apply audio settings & loudness normalization whenever prefs change
  useEffect(() => {
    const el = audioRef.current;
    const isSleepFading =
      sleepModeRef.current === "minutes" &&
      sleepEndsAtRef.current !== null &&
      sleepEndsAtRef.current - Date.now() <= 10_000;
    if (el && crossfadeTimerRef.current === null && !isSleepFading) {
      el.volume = prefs.audio.volume;
    }
    const wanted = needsGraph(prefs);
    const g = wanted ? ensureGraph() : graphRef.current;
    if (!g) return;

    const normOn = prefs.normalizeVolume ?? true;
    g.compressor.ratio.value = normOn ? 3.5 : 1;
    g.compressor.threshold.value = normOn ? -18 : 0;
    g.makeupGain.gain.value = normOn ? 1.12 : 1;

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
  }, [prefs, ensureGraph]);

  const resumeGraph = useCallback(() => {
    const g = needsGraph(getPrefs()) ? ensureGraph() : graphRef.current;
    if (g && g.ctx.state === "suspended") void g.ctx.resume();
  }, [ensureGraph]);

  // --- playback ------------------------------------------------------------
  const load = useCallback(
    (track: Track, autoplay: boolean, startAt = 0) => {
      cancelCrossfadeAndClearStandby();
      const el = audioRef.current;
      if (!el) return;
      el.volume = getPrefs().audio.volume;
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

      const streamSrc = applyQualityToUrl(track.url, getPrefs().quality ?? "high");
      if (isTrackSavedOffline(track.id)) {
        void getOfflineAudioUrl(track.id).then((blobUrl) => {
          if (blobUrl) {
            startSource(blobUrl, true);
          } else {
            startSource(streamSrc, false);
          }
        });
      } else {
        startSource(streamSrc, false);
      }
    },
    [cancelCrossfadeAndClearStandby, resumeGraph],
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
        indexRef.current = i;
        const track = s.queue[i];
        if (track) load(track, true);
        return { ...s, index: i };
      });
    },
    [load],
  );

  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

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
      indexRef.current = Math.max(0, index);
      setState((s) => ({ ...s, queue: ordered, index: Math.max(0, index) }));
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
      indexRef.current = 0;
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

  // auto-advance fallback handled inside bindDeck -> onEnded
  useEffect(() => {
    indexRef.current = state.index;
  }, [state.index]);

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

  const setSleepTimer = useCallback((choice: SleepTimerChoice) => {
    const baseVol = getPrefs().audio.volume;
    if (choice === "off") {
      sleepModeRef.current = "off";
      sleepEndsAtRef.current = null;
      if (audioRef.current) audioRef.current.volume = baseVol;
      setState((s) => ({
        ...s,
        sleepTimer: { mode: "off", minutes: null, endsAtMs: null, remainingSeconds: null },
      }));
      return;
    }
    if (choice === "end-of-track") {
      sleepModeRef.current = "end-of-track";
      sleepEndsAtRef.current = null;
      if (audioRef.current) audioRef.current.volume = baseVol;
      setState((s) => ({
        ...s,
        sleepTimer: { mode: "end-of-track", minutes: null, endsAtMs: null, remainingSeconds: null },
      }));
      return;
    }
    const endsAt = Date.now() + choice * 60_000;
    sleepModeRef.current = "minutes";
    sleepEndsAtRef.current = endsAt;
    if (audioRef.current) audioRef.current.volume = baseVol;
    setState((s) => ({
      ...s,
      sleepTimer: {
        mode: "minutes",
        minutes: choice,
        endsAtMs: endsAt,
        remainingSeconds: choice * 60,
      },
    }));
  }, []);

  // Sleep Timer ticker + smooth 10-second fade-out before pausing
  useEffect(() => {
    if (state.sleepTimer.mode !== "minutes" || !state.sleepTimer.endsAtMs) return;
    const endsAt = state.sleepTimer.endsAtMs;
    const timer = window.setInterval(() => {
      const remainingMs = endsAt - Date.now();
      const baseVol = getPrefs().audio.volume;
      const el = audioRef.current;

      if (remainingMs <= 0) {
        window.clearInterval(timer);
        cancelCrossfadeAndClearStandby();
        sleepModeRef.current = "off";
        sleepEndsAtRef.current = null;
        if (el) {
          el.pause();
          el.volume = baseVol;
        }
        setState((s) => ({
          ...s,
          playing: false,
          sleepTimer: { mode: "off", minutes: null, endsAtMs: null, remainingSeconds: null },
        }));
        return;
      }

      if (el && remainingMs <= 10_000 && crossfadeTimerRef.current === null) {
        el.volume = Math.max(0, baseVol * (remainingMs / 10_000));
      }

      const nextRemSec = Math.ceil(remainingMs / 1000);
      setState((s) => {
        if (s.sleepTimer.remainingSeconds === nextRemSec) return s;
        return {
          ...s,
          sleepTimer: { ...s.sleepTimer, remainingSeconds: nextRemSec },
        };
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [state.sleepTimer.mode, state.sleepTimer.endsAtMs, cancelCrossfadeAndClearStandby]);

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
      setSleepTimer,
      toggle,
      pause,
      next,
      prev,
      seek,
      setExpanded: (open: boolean) => setState((s) => ({ ...s, expanded: open })),
    }),
    [state, playQueue, playFromSearch, diceShuffle, setSleepTimer, toggle, pause, next, prev, seek],
  );

  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
