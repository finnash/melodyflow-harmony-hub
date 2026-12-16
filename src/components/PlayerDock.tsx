import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  FastForward,
  Heart,
  ListMusic,
  ListPlus,
  Loader2,
  Moon,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Smartphone,
  User,
  X,
} from "lucide-react";
import { formatTime, type Track } from "@/lib/music";
import { featuredCustomTrack } from "@/lib/custom-music";
import { activeLyricIndex, parseLrc, type LyricLine } from "@/lib/lyrics";
import { usePlayer, type SleepTimerChoice } from "@/lib/player";
import {
  createCustomPlaylist,
  toggleLibrary,
  toggleTrackInPlaylist,
  usePrefs,
} from "@/lib/store";
import { cn } from "@/lib/utils";
import { getLyrics } from "@/lib/music.functions";
import { downloadTrackOffline, removeTrackOffline, useOfflineDownloads } from "@/lib/offline-cache";
import { WaveProgressBar } from "@/components/WaveProgressBar";

const OUTPUT_DEVICES = [
  { id: "this-phone", name: "This Phone", detail: "This device · Spatial Audio" },
  { id: "bluetooth", name: "Bluetooth Audio", detail: "Wireless · Lossless" },
  { id: "living-room", name: "Living Room Speaker", detail: "Cast · Living Room" },
  { id: "car-audio", name: "Car Audio", detail: "Bluetooth · Standby" },
] as const;

export function PlayerDock() {
  const navigate = useNavigate();
  const player = usePlayer();
  const { current, playing, expanded, position, duration, queue, index } = player;
  const { prefs, update } = usePrefs();
  const offline = useOfflineDownloads();
  const [scrub, setScrub] = useState<number | null>(null);
  const [lyricsExpanded, setLyricsExpanded] = useState(false);
  const [activeSheet, setActiveSheet] = useState<"none" | "devices" | "queue" | "options" | "sleep">("none");
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [shareToast, setShareToast] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<string>("this-phone");
  const [lyrics, setLyrics] = useState("");
  const [timedLyrics, setTimedLyrics] = useState<LyricLine[]>([]);
  const [lyricsMessage, setLyricsMessage] = useState("");
  const fetchLyrics = useServerFn(getLyrics);

  const lyricsTouchStartY = useRef<number | null>(null);
  const fullLyricsScrollRef = useRef<HTMLDivElement | null>(null);
  const activeFullLyricRef = useRef<HTMLButtonElement | null>(null);
  const wasLyricsExpandedRef = useRef(false);
  const programmaticScrollUntilRef = useRef(0);
  const [autoFollowLyrics, setAutoFollowLyrics] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLyricsExpanded(false);
    setAutoFollowLyrics(true);
    setActiveSheet("none");
    setPlaylistModalOpen(false);
    setScrub(null);
    setLyrics("");
    setTimedLyrics([]);
    setLyricsMessage("");
    if (!current) return;
    setLyricsMessage("Loading lyrics…");
    void fetchLyrics({
      data: {
        id: current.id,
        title: current.title,
        artist: current.artist,
        album: current.album,
        duration: current.duration,
        ...(current.lyricsId ? { lyricsId: current.lyricsId } : {}),
      },
    })
      .then((result) => {
        if (cancelled) return;
        setLyrics(result.text);
        setTimedLyrics(result.lrc ? parseLrc(result.lrc) : []);
        setLyricsMessage(result.text ? "" : "Lyrics are not available for this recording.");
      })
      .catch(() => {
        if (!cancelled) setLyricsMessage("Lyrics could not be loaded right now.");
      });
    return () => {
      cancelled = true;
    };
  }, [current?.id, current?.lyricsId, fetchLyrics]);

  useEffect(() => {
    if (!expanded) {
      setLyricsExpanded(false);
      setActiveSheet("none");
      setPlaylistModalOpen(false);
      return;
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [expanded]);

  const fallbackTrack: Track = prefs.history[0]?.track ??
    featuredCustomTrack() ?? {
      id: "golden-hour-preview",
      title: "Golden Hour",
      artist: "The Midnight Bloom",
      album: "Afterglow",
      duration: 236,
      image: "/assets/cadence/golden-hour-cover.png",
      url: "",
      language: "english",
      year: "2024",
    };

  const miniTrack = current ?? fallbackTrack;
  const total = duration || current?.duration || 0;
  const value = scrub ?? position;

  const isLiked = current ? prefs.library.some((t) => t.id === current.id) : false;
  const playlists = prefs.playlists ?? [];

  const activeLyricIdx = timedLyrics.length ? activeLyricIndex(timedLyrics, position) : 0;
  const visibleLyrics = timedLyrics.slice(
    activeLyricIdx,
    Math.min(timedLyrics.length, activeLyricIdx + 3),
  );
  const plainLines = lyrics
    ? lyrics
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

  // Re-enable auto-follow whenever the user swipes up into Full Lyrics
  useEffect(() => {
    if (lyricsExpanded) {
      setAutoFollowLyrics(true);
    } else {
      wasLyricsExpandedRef.current = false;
    }
  }, [lyricsExpanded]);

  const plainStep =
    !timedLyrics.length && plainLines.length > 0 && total > 0
      ? Math.floor((position / total) * 60)
      : 0;

  // Automatically jump to the active playing line on swipe-up, then smoothly flow with music progress
  useEffect(() => {
    if (!lyricsExpanded) return;
    const container = fullLyricsScrollRef.current;
    if (!container) return;

    const isInitialOpen = !wasLyricsExpandedRef.current;
    wasLyricsExpandedRef.current = true;

    if (!autoFollowLyrics && !isInitialOpen) return;

    const rafId = window.requestAnimationFrame(() => {
      const box = fullLyricsScrollRef.current;
      if (!box) return;

      let targetTop: number | null = null;
      if (timedLyrics.length && activeFullLyricRef.current) {
        const lineEl = activeFullLyricRef.current;
        const boxRect = box.getBoundingClientRect();
        const lineRect = lineEl.getBoundingClientRect();
        const relativeTop = lineRect.top - boxRect.top + box.scrollTop;
        targetTop = Math.max(0, relativeTop - box.clientHeight * 0.4 + lineEl.offsetHeight / 2);
      } else if (!timedLyrics.length && plainLines.length > 0 && total > 0) {
        const maxScroll = Math.max(0, box.scrollHeight - box.clientHeight);
        const progressRatio = Math.max(0, Math.min(1, position / total));
        targetTop = maxScroll * progressRatio;
      }

      if (targetTop !== null) {
        programmaticScrollUntilRef.current = Date.now() + (isInitialOpen ? 200 : 750);
        box.scrollTo({
          top: targetTop,
          behavior: isInitialOpen ? "auto" : "smooth",
        });
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [lyricsExpanded, activeLyricIdx, autoFollowLyrics, timedLyrics.length, plainLines.length, plainStep, total]);

  const handleShareSong = async () => {
    if (!current) return;
    setActiveSheet("none");
    const shareText = `${current.title} — ${current.artist} on Cadence`;
    const shareUrl = typeof window !== "undefined" ? window.location.origin : "";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: current.title, text: shareText, url: shareUrl });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`.trim());
      }
    } catch {
      // Ignore cancel/clipboard errors and still show confirmation if copied
    }
    setShareToast(true);
    window.setTimeout(() => setShareToast(false), 2000);
  };

  const handleViewArtist = () => {
    if (!current) return;
    setActiveSheet("none");
    setLyricsExpanded(false);
    player.setExpanded(false);
    const artistId = current.artistId ?? current.artists?.[0]?.id;
    if (artistId) {
      void navigate({ to: "/artist/$artistId", params: { artistId } });
    } else {
      void navigate({ to: "/search", search: { q: current.artist.split(",")[0]?.trim() || current.artist } });
    }
  };

  return (
    <>
      {/* Frosted Floating MiniPlayer */}
      <div
        className="fixed inset-x-0 z-40 px-3.5"
        style={{ bottom: "calc(4.25rem + env(safe-area-inset-bottom))" }}
      >
        <div
          className="mx-auto flex w-full items-center gap-3 overflow-hidden rounded-[16px] px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.22)] backdrop-blur-md transition-all duration-300"
          style={{
            background: "var(--cadence-mini-bg, rgba(196, 206, 222, 0.92))",
            border: "1px solid var(--cadence-mini-border, rgba(255, 255, 255, 0.35))",
            color: "var(--cadence-mini-text, #16202F)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              if (!current) {
                player.playQueue([miniTrack], 0);
              }
              player.setExpanded(true);
            }}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
            style={{ color: "var(--cadence-mini-text, #16202F)" }}
            aria-label={`Open Now Playing for ${miniTrack.title}`}
          >
            <img
              src={miniTrack.image}
              alt={miniTrack.title}
              width={76}
              height={76}
              className="h-[38px] w-[38px] shrink-0 rounded-[9px] object-cover shadow-sm"
            />
            <span className="min-w-0 flex-1">
              <span
                className="block truncate text-[13px] font-semibold leading-tight"
                style={{ color: "var(--cadence-mini-text, #16202F)" }}
              >
                {miniTrack.title}
              </span>
              <span
                className="mt-[2px] block truncate text-[11px] leading-tight"
                style={{ color: "var(--cadence-mini-sub, #425169)" }}
              >
                {miniTrack.artist}
              </span>
            </span>
          </button>

          <div
            className="flex shrink-0 items-center gap-1"
            style={{ color: "var(--cadence-mini-text, #16202F)" }}
          >
            <button
              type="button"
              onClick={() => {
                if (!current) {
                  player.playQueue([miniTrack], 0);
                } else {
                  player.toggle();
                }
              }}
              aria-label={playing && current ? "Pause track" : "Play track"}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-all hover:bg-black/10 active:scale-90"
            >
              {playing && current ? (
                <Pause className="h-[17px] w-[17px] fill-current" />
              ) : (
                <Play className="ml-0.5 h-[17px] w-[17px] fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!current) {
                  player.playQueue([miniTrack], 0);
                } else {
                  player.next();
                }
              }}
              aria-label="Next track"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-all hover:bg-black/10 active:scale-90"
            >
              <FastForward className="h-[17px] w-[17px] fill-current" />
            </button>
          </div>
        </div>
      </div>

      {/* Full-Screen Player (Image 1, Image 2, Image 4) */}
      {expanded && current ? (
        <div
          className={cn(
            "screen-player fixed inset-0 z-50 flex flex-col overflow-hidden transition-[background] duration-500 select-none",
            expanded ? "translate-y-0" : "pointer-events-none translate-y-full",
          )}
          aria-hidden={!expanded}
        >
          {/* Full-Screen Lyrics View (Image 4) when swiped up */}
          {lyricsExpanded ? (
            <div
              className="relative z-10 mx-auto flex h-full w-full max-w-[480px] flex-col px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
              onTouchStart={(e) => {
                lyricsTouchStartY.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchEnd={(e) => {
                const startY = lyricsTouchStartY.current;
                const endY = e.changedTouches[0]?.clientY ?? null;
                lyricsTouchStartY.current = null;
                if (startY === null || endY === null) return;
                const deltaY = endY - startY;
                const scrollTop = fullLyricsScrollRef.current?.scrollTop ?? 0;
                if (deltaY > 40 && scrollTop <= 8) {
                  setLyricsExpanded(false);
                }
              }}
            >
              {/* Image 4 Header: ChevronDown + Song/Artist left, themed Play/Pause circle right */}
              <header className="flex shrink-0 items-center justify-between gap-3 pt-1 pb-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setLyricsExpanded(false)}
                    title="Close player"
                    aria-label="Close"
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition-all hover:bg-white/15 active:scale-90"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold leading-tight text-white">
                      {current.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] font-normal leading-tight text-white/65">
                      {current.artist}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={player.toggle}
                  aria-label={playing ? "Pause" : "Play"}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full shadow-md transition-transform hover:scale-105 active:scale-90"
                  style={{
                    backgroundColor: "var(--cadence-accent-swatch, #4E8EE9)",
                    color: "#0F172A",
                  }}
                >
                  {playing ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>
              </header>

              {/* Full-Screen Scrollable Synced Lyrics — larger & centered, flows with playback */}
              <div
                ref={fullLyricsScrollRef}
                onWheel={() => {
                  if (autoFollowLyrics) setAutoFollowLyrics(false);
                }}
                onTouchMove={() => {
                  if (autoFollowLyrics) setAutoFollowLyrics(false);
                }}
                onScroll={() => {
                  if (Date.now() > programmaticScrollUntilRef.current && autoFollowLyrics) {
                    setAutoFollowLyrics(false);
                  }
                }}
                className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-3 py-12 text-center"
              >
                {timedLyrics.length ? (
                  timedLyrics.map((line, i) => {
                    const isActive = i === activeLyricIdx;
                    const isPast = i < activeLyricIdx;
                    return (
                      <button
                        key={`${current.id}-full-${i}`}
                        ref={isActive ? activeFullLyricRef : null}
                        type="button"
                        onClick={() => {
                          setAutoFollowLyrics(true);
                          player.seek(line.time);
                        }}
                        className={cn(
                          "font-display block w-full cursor-pointer text-center text-[25px] font-bold leading-[1.35] transition-all active:scale-[0.99]",
                          isActive
                            ? "scale-[1.03] opacity-100"
                            : isPast
                              ? "text-white/35 hover:text-white/70"
                              : "text-white/70 hover:text-white",
                        )}
                        style={
                          isActive
                            ? { color: "var(--cadence-accent-highlight, #7DA8F7)" }
                            : undefined
                        }
                      >
                        {line.text}
                      </button>
                    );
                  })
                ) : plainLines.length ? (
                  plainLines.map((line, i) => (
                    <p
                      key={`plain-${i}`}
                      className="font-display text-center text-[22px] font-semibold leading-[1.42] text-white/85"
                    >
                      {line}
                    </p>
                  ))
                ) : (
                  <p className="font-display text-center text-[20px] text-white/70">
                    {lyricsMessage || "Lyrics unavailable for this track."}
                  </p>
                )}
              </div>

              {/* Footer indicator + manual re-sync chip if scrolled manually */}
              <div className="flex shrink-0 items-center justify-center pt-2 text-center">
                {!autoFollowLyrics && (timedLyrics.length > 0 || plainLines.length > 0) ? (
                  <button
                    type="button"
                    onClick={() => {
                      wasLyricsExpandedRef.current = false;
                      setAutoFollowLyrics(true);
                    }}
                    className="cursor-pointer rounded-full border border-white/18 bg-white/12 px-3.5 py-1 text-[11.5px] font-semibold text-white transition-all hover:bg-white/20 active:scale-95"
                  >
                    Sync to current lyric
                  </button>
                ) : (
                  <p className="text-[11px] font-medium tracking-wide text-white/45">
                    {timedLyrics.length ? "Lyrics · Synced" : "Lyrics · Auto-scroll"}
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* Standard Player Layout — Unified Invisible Rectangle (px-7, generous top/bottom) */
            <div className="relative z-10 mx-auto flex h-full w-full max-w-[440px] flex-col justify-between px-7 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {/* Red Rectangle: compact header with ChevronDown flush left, Title + Artist center, 3-dot flush right */}
              <header className="flex w-full shrink-0 items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSheet("none");
                    setLyricsExpanded(false);
                    player.setExpanded(false);
                  }}
                  title="Close player"
                  aria-label="Close"
                  className="-ml-2 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/95 transition-all hover:bg-white/10 active:scale-90"
                >
                  <ChevronDown className="h-[21px] w-[21px]" />
                </button>

                <div className="min-w-0 flex-1 px-2 text-center">
                  <p className="truncate text-[14px] font-semibold leading-tight text-white">
                    {current.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11.5px] font-normal leading-tight text-white/75">
                    {current.artist}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSheet((s) => (s === "options" ? "none" : "options"))}
                  aria-label="Song options"
                  className="-mr-2 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/95 transition-all hover:bg-white/10 active:scale-90"
                >
                  <MoreHorizontal className="h-[21px] w-[21px]" />
                </button>
              </header>

              {/* Share toast */}
              {shareToast ? (
                <div
                  role="status"
                  className="mx-auto mt-1 rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-medium text-white backdrop-blur-md"
                >
                  Link copied for {current.title}
                </div>
              ) : null}

              {/* Album Artwork — proportioned to match Image 2 rectangle */}
              <div className="flex w-full shrink-0 items-center justify-center py-2">
                <motion.div
                  animate={{ scale: playing ? 1 : 0.96 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="aspect-square w-[86%] max-w-[310px] max-h-[40dvh] overflow-hidden rounded-[22px] shadow-[0_18px_40px_rgba(0,0,0,0.45)] ring-1 ring-white/20"
                >
                  <img
                    src={current.image}
                    alt={`${current.title} cover art`}
                    width={640}
                    height={640}
                    className="h-full w-full object-cover"
                  />
                </motion.div>
              </div>

              {/* Yellow Rectangle: Larger Lyrics spanning full width from left margin to right margin */}
              <div
                aria-label="Synchronized lyrics"
                onTouchStart={(e) => {
                  lyricsTouchStartY.current = e.touches[0]?.clientY ?? null;
                }}
                onTouchEnd={(e) => {
                  const startY = lyricsTouchStartY.current;
                  const endY = e.changedTouches[0]?.clientY ?? null;
                  lyricsTouchStartY.current = null;
                  if (startY !== null && endY !== null && endY - startY < -36) {
                    setLyricsExpanded(true);
                  }
                }}
                className="flex min-h-0 w-full flex-1 flex-col justify-center overflow-hidden py-1"
              >
                <div className="flex w-full flex-col justify-center gap-2.5 overflow-hidden">
                  {timedLyrics.length ? (
                    <AnimatePresence mode="popLayout" initial={false}>
                      {visibleLyrics.map((line, offset) => {
                        const isActive = offset === 0;
                        const isNext = offset === 1;
                        return (
                          <motion.button
                            key={`${current.id}-${activeLyricIdx + offset}`}
                            layout
                            type="button"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: isActive ? 1 : isNext ? 0.72 : 0.4, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                            onClick={() => player.seek(line.time)}
                            className={cn(
                              "font-display w-full cursor-pointer text-left transition-colors hover:opacity-100 active:scale-[0.985]",
                              isActive
                                ? "text-[24px] font-bold leading-[1.22] tracking-tight text-white"
                                : isNext
                                  ? "text-[17.5px] font-medium leading-[1.28] text-white"
                                  : "text-[16px] font-medium leading-[1.28] text-white",
                            )}
                          >
                            {line.text}
                          </motion.button>
                        );
                      })}
                    </AnimatePresence>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLyricsExpanded(true)}
                      className="font-display line-clamp-3 w-full cursor-pointer text-left text-[18px] font-medium leading-[1.38] text-white/85"
                    >
                      {lyrics || lyricsMessage || "Lyrics unavailable for this track."}
                    </button>
                  )}
                </div>
              </div>

              {/* Waveform Scrubber + Blue Transport Rectangle + Bottom Device/Queue Row */}
              <div className="w-full shrink-0 pt-1">
                <WaveProgressBar
                  value={value}
                  max={total}
                  playing={playing}
                  onChange={(nextVal) => setScrub(nextVal)}
                  onCommit={(nextVal) => {
                    player.seek(nextVal);
                    setScrub(null);
                  }}
                />

                <div className="mt-1 flex w-full justify-between text-[11.5px] font-medium text-white/75 tabular-nums">
                  <span>{formatTime(value)}</span>
                  <span>{formatTime(total)}</span>
                </div>

                {/* Blue Rectangle: Larger Shuffle & Repeat, clean SkipBack/SkipForward (no circles), translucent Play circle */}
                <div className="mt-3 flex w-full items-center justify-between">
                  <button
                    type="button"
                    aria-label="Shuffle"
                    aria-pressed={prefs.audio.shuffle}
                    onClick={() =>
                      update({ audio: { ...prefs.audio, shuffle: !prefs.audio.shuffle } })
                    }
                    className="relative -ml-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-all hover:bg-white/10 active:scale-90"
                    style={{
                      color: prefs.audio.shuffle
                        ? "var(--cadence-accent-highlight, #7DA8F7)"
                        : "rgba(255,255,255,0.9)",
                    }}
                  >
                    <Shuffle className="h-[21px] w-[21px]" />
                    {prefs.audio.shuffle ? (
                      <span
                        className="absolute bottom-1.5 h-1 w-1 rounded-full"
                        style={{ backgroundColor: "var(--cadence-accent-highlight, #7DA8F7)" }}
                      />
                    ) : null}
                  </button>

                  <button
                    type="button"
                    onClick={player.prev}
                    aria-label="Previous"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center text-white transition-transform hover:scale-105 active:scale-90"
                  >
                    <SkipBack className="h-[24px] w-[24px] fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={player.toggle}
                    aria-label={playing ? "Pause" : "Play"}
                    className="flex h-[62px] w-[62px] cursor-pointer items-center justify-center rounded-full bg-white/22 text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] ring-1 ring-white/35 backdrop-blur-md transition-all hover:scale-[1.04] active:scale-92"
                  >
                    {playing ? (
                      <Pause className="h-[26px] w-[26px] fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-[26px] w-[26px] fill-current" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={player.next}
                    aria-label="Next"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center text-white transition-transform hover:scale-105 active:scale-90"
                  >
                    <SkipForward className="h-[24px] w-[24px] fill-current" />
                  </button>

                  <button
                    type="button"
                    aria-label="Repeat"
                    onClick={() =>
                      update({
                        audio: {
                          ...prefs.audio,
                          repeat:
                            prefs.audio.repeat === "all"
                              ? "one"
                              : prefs.audio.repeat === "one"
                                ? "off"
                                : "all",
                        },
                      })
                    }
                    className="relative -mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-all hover:bg-white/10 active:scale-90"
                    style={{
                      color:
                        prefs.audio.repeat !== "off"
                          ? "var(--cadence-accent-highlight, #7DA8F7)"
                          : "rgba(255,255,255,0.9)",
                    }}
                  >
                    {prefs.audio.repeat === "one" ? (
                      <Repeat1 className="h-[21px] w-[21px]" />
                    ) : (
                      <Repeat className="h-[21px] w-[21px]" />
                    )}
                  </button>
                </div>

                {/* Bottom Left (Connect Device) & Bottom Right (Up Next) flush with rectangle edges */}
                <div className="mt-3 flex w-full items-center justify-between pb-1">
                  <button
                    type="button"
                    onClick={() => setActiveSheet((s) => (s === "devices" ? "none" : "devices"))}
                    aria-label="Connect to a device"
                    className="-ml-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/80 transition-all hover:bg-white/10 hover:text-white active:scale-90"
                  >
                    <Smartphone className="h-[20px] w-[20px]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSheet((s) => (s === "queue" ? "none" : "queue"))}
                    aria-label="Up Next queue"
                    className="-mr-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/80 transition-all hover:bg-white/10 hover:text-white active:scale-90"
                  >
                    <ListMusic className="h-[20px] w-[20px]" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Sheets: 3-Dot Song Options (Image 2), Connect Device, Up Next */}
          <AnimatePresence>
            {activeSheet !== "none" ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setActiveSheet("none")}
                className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 backdrop-blur-xs"
              >
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[480px] rounded-t-[24px] border-t border-white/12 px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
                  style={{ background: "var(--cadence-sheet-bg, rgba(24, 32, 46, 0.97))" }}
                >
                  <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />

                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display truncate pr-2 text-[16px] font-bold text-white">
                      {activeSheet === "options"
                        ? current.title
                        : activeSheet === "devices"
                          ? "Connect to a Device"
                          : activeSheet === "sleep"
                            ? "Sleep Timer"
                            : "Up Next"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveSheet("none")}
                      aria-label="Close sheet"
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {activeSheet === "options" ? (
                    <div className="space-y-1 pb-2">
                      <button
                        type="button"
                        onClick={() => {
                          toggleLibrary(current);
                          setActiveSheet("none");
                        }}
                        className="flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] px-2 py-3 text-left text-[14px] font-medium text-white transition-colors hover:bg-white/8"
                      >
                        <Heart
                          className={cn(
                            "h-[18px] w-[18px]",
                            isLiked ? "fill-current" : "text-white/80",
                          )}
                          style={
                            isLiked
                              ? { color: "var(--cadence-accent-highlight, #7DA8F7)" }
                              : undefined
                          }
                        />
                        <span>
                          {isLiked ? "Remove from Liked Songs" : "Save to Liked Songs"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          if (offline.isSaved(current.id)) {
                            await removeTrackOffline(current.id);
                          } else {
                            await downloadTrackOffline(current);
                          }
                          setActiveSheet("none");
                        }}
                        className="flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] px-2 py-3 text-left text-[14px] font-medium text-white transition-colors hover:bg-white/8"
                      >
                        {offline.isDownloading(current.id) ? (
                          <Loader2 className="h-[18px] w-[18px] animate-spin text-white/80" />
                        ) : offline.isSaved(current.id) ? (
                          <CheckCircle2
                            className="h-[18px] w-[18px]"
                            style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                          />
                        ) : (
                          <Download className="h-[18px] w-[18px] text-white/80" />
                        )}
                        <span>
                          {offline.isDownloading(current.id)
                            ? "Saving Offline..."
                            : offline.isSaved(current.id)
                              ? "Saved Offline · Remove"
                              : "Save Offline (Cadence Only)"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveSheet("none");
                          setPlaylistModalOpen(true);
                        }}
                        className="flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] px-2 py-3 text-left text-[14px] font-medium text-white transition-colors hover:bg-white/8"
                      >
                        <ListPlus className="h-[18px] w-[18px] text-white/80" />
                        <span>Add to Playlist</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleViewArtist}
                        className="flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] px-2 py-3 text-left text-[14px] font-medium text-white transition-colors hover:bg-white/8"
                      >
                        <User className="h-[18px] w-[18px] text-white/80" />
                        <span className="truncate">View Artist · {current.artist}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSheet("sleep")}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] px-2 py-3 text-left text-[14px] font-medium text-white transition-colors hover:bg-white/8"
                      >
                        <span className="flex items-center gap-3.5">
                          <Moon
                            className="h-[18px] w-[18px]"
                            style={
                              player.sleepTimer.mode !== "off"
                                ? { color: "var(--cadence-accent-highlight, #7DA8F7)" }
                                : { color: "rgba(255,255,255,0.8)" }
                            }
                          />
                          <span>Sleep Timer</span>
                        </span>
                        <span
                          className="text-[12px] font-semibold tabular-nums"
                          style={{
                            color:
                              player.sleepTimer.mode !== "off"
                                ? "var(--cadence-accent-highlight, #7DA8F7)"
                                : "rgba(255,255,255,0.55)",
                          }}
                        >
                          {player.sleepTimer.mode === "end-of-track"
                            ? "End Track"
                            : player.sleepTimer.mode === "minutes" &&
                                player.sleepTimer.remainingSeconds !== null
                              ? formatTime(player.sleepTimer.remainingSeconds)
                              : "Off"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleShareSong()}
                        className="flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] px-2 py-3 text-left text-[14px] font-medium text-white transition-colors hover:bg-white/8"
                      >
                        <Share2 className="h-[18px] w-[18px] text-white/80" />
                        <span>Share & Send to Friend</span>
                      </button>
                    </div>
                  ) : activeSheet === "sleep" ? (
                    <div className="space-y-2 pb-2">
                      <p className="px-1 pb-1 text-[12px] text-white/60">
                        Soft 10s fade-out before pausing playback automatically.
                      </p>
                      {(
                        [
                          { id: "off", label: "Off" },
                          { id: 15, label: "15 minutes" },
                          { id: 30, label: "30 minutes" },
                          { id: 45, label: "45 minutes" },
                          { id: 60, label: "1 hour" },
                          { id: "end-of-track", label: "End of current track" },
                        ] as { id: SleepTimerChoice; label: string }[]
                      ).map((opt) => {
                        const active =
                          (opt.id === "off" && player.sleepTimer.mode === "off") ||
                          (opt.id === "end-of-track" && player.sleepTimer.mode === "end-of-track") ||
                          (typeof opt.id === "number" &&
                            player.sleepTimer.mode === "minutes" &&
                            player.sleepTimer.minutes === opt.id);
                        return (
                          <button
                            key={String(opt.id)}
                            type="button"
                            onClick={() => {
                              player.setSleepTimer(opt.id);
                              setActiveSheet("none");
                            }}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-between rounded-[14px] px-3.5 py-3 text-left transition-all",
                              active ? "bg-white/10" : "hover:bg-white/5",
                            )}
                          >
                            <span
                              className="text-[13.5px] font-semibold"
                              style={{
                                color: active
                                  ? "var(--cadence-accent-highlight, #7DA8F7)"
                                  : "#FFFFFF",
                              }}
                            >
                              {opt.label}
                            </span>
                            {active ? (
                              <Check
                                className="h-4 w-4 shrink-0"
                                style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : activeSheet === "devices" ? (
                    <div className="space-y-2 pb-2">
                      {OUTPUT_DEVICES.map((device) => {
                        const isSelected = selectedDevice === device.id;
                        return (
                          <button
                            key={device.id}
                            type="button"
                            onClick={() => setSelectedDevice(device.id)}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-between rounded-[14px] px-3.5 py-3 text-left transition-all",
                              isSelected ? "bg-white/10" : "hover:bg-white/5",
                            )}
                          >
                            <div>
                              <p
                                className="text-[13.5px] font-semibold"
                                style={{
                                  color: isSelected
                                    ? "var(--cadence-accent-highlight, #7DA8F7)"
                                    : "#FFFFFF",
                                }}
                              >
                                {device.name}
                              </p>
                              <p className="mt-0.5 text-[11.5px] text-white/60">{device.detail}</p>
                            </div>
                            {isSelected ? (
                              <Check
                                className="h-4 w-4 shrink-0"
                                style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="no-scrollbar max-h-[52dvh] space-y-1.5 overflow-y-auto pb-2">
                      {(queue.length ? queue : [current]).map((track, qIdx) => {
                        const isCurrent = track.id === current.id && qIdx === index;
                        return (
                          <button
                            key={`${track.id}-${qIdx}`}
                            type="button"
                            onClick={() => {
                              player.playQueue(queue.length ? queue : [current], qIdx);
                              setActiveSheet("none");
                            }}
                            className={cn(
                              "flex w-full cursor-pointer items-center gap-3 rounded-[14px] px-2.5 py-2 text-left transition-all",
                              isCurrent ? "bg-white/12" : "hover:bg-white/6",
                            )}
                          >
                            <img
                              src={track.image}
                              alt={track.title}
                              className="h-10 w-10 shrink-0 rounded-[8px] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className="truncate text-[13px] font-semibold"
                                style={{
                                  color: isCurrent
                                    ? "var(--cadence-accent-highlight, #7DA8F7)"
                                    : "#FFFFFF",
                                }}
                              >
                                {track.title}
                              </p>
                              <p className="truncate text-[11px] text-white/65">{track.artist}</p>
                            </div>
                            <span className="shrink-0 text-[11px] text-white/60 tabular-nums">
                              {formatTime(track.duration)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Add to Playlist Modal */}
          {playlistModalOpen ? (
            <div
              className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
              onClick={() => setPlaylistModalOpen(false)}
            >
              <div
                className="w-full max-w-sm rounded-2xl border border-white/15 p-4 shadow-2xl"
                style={{ background: "var(--cadence-sheet-bg, rgba(24, 32, 46, 0.97))" }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <p className="text-[15px] font-semibold text-white">Add to Playlist</p>
                  <button
                    type="button"
                    onClick={() => setPlaylistModalOpen(false)}
                    aria-label="Close playlist modal"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newPlaylistName.trim()) return;
                    const created = await createCustomPlaylist(newPlaylistName, current);
                    if (!created) return;
                    setNewPlaylistName("");
                  }}
                >
                  <input
                    type="text"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="New playlist name…"
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-[13.5px] text-white outline-none focus:border-white/40"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded-xl px-3.5 py-2 text-[13px] font-semibold text-slate-900"
                    style={{ backgroundColor: "var(--cadence-accent-swatch, #4E8EE9)" }}
                  >
                    Create
                  </button>
                </form>
                <ul className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
                  {playlists.length ? (
                    playlists.map((pl) => {
                      const has = pl.tracks.some((t) => t.id === current.id);
                      return (
                        <li key={pl.id}>
                          <button
                            type="button"
                            onClick={() => toggleTrackInPlaylist(pl.id, current)}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left text-[13.5px] transition-colors",
                              has
                                ? "border-white/30 bg-white/10 text-white"
                                : "border-white/10 text-white/85 hover:bg-white/5",
                            )}
                          >
                            <span className="truncate font-medium">{pl.name}</span>
                            <span className="ml-2 flex items-center gap-1.5 text-[11.5px] text-white/60">
                              {pl.tracks.length}
                              {has ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                            </span>
                          </button>
                        </li>
                      );
                    })
                  ) : (
                    <li className="py-4 text-center text-[12.5px] text-white/60">
                      No custom playlists yet. Create one above.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
