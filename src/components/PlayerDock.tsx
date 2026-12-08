import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  FastForward,
  Heart,
  ListMusic,
  ListPlus,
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
import { usePlayer } from "@/lib/player";
import {
  createCustomPlaylist,
  toggleLibrary,
  toggleTrackInPlaylist,
  usePrefs,
} from "@/lib/store";
import { cn } from "@/lib/utils";
import { getLyrics } from "@/lib/music.functions";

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
  const [scrub, setScrub] = useState<number | null>(null);
  const [lyricsExpanded, setLyricsExpanded] = useState(false);
  const [activeSheet, setActiveSheet] = useState<"none" | "devices" | "queue" | "options">("none");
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

  useEffect(() => {
    let cancelled = false;
    setLyricsExpanded(false);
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
  const progressPct = total > 0 ? Math.min(100, Math.max(0, (value / total) * 100)) : 0;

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

              {/* Full-Screen Scrollable Synced Lyrics */}
              <div
                ref={fullLyricsScrollRef}
                className="no-scrollbar flex-1 space-y-5 overflow-y-auto py-3 pr-1"
              >
                {timedLyrics.length ? (
                  timedLyrics.map((line, i) => {
                    const isActive = i === activeLyricIdx;
                    const isPast = i < activeLyricIdx;
                    return (
                      <button
                        key={`${current.id}-full-${i}`}
                        type="button"
                        onClick={() => player.seek(line.time)}
                        className={cn(
                          "font-display block w-full cursor-pointer text-left text-[22px] font-bold leading-[1.32] transition-all active:scale-[0.99]",
                          isActive
                            ? "scale-[1.01] opacity-100"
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
                      className="font-display text-[20px] font-semibold leading-[1.4] text-white/85"
                    >
                      {line}
                    </p>
                  ))
                ) : (
                  <p className="font-display text-[18px] text-white/70">
                    {lyricsMessage || "Lyrics unavailable for this track."}
                  </p>
                )}
              </div>

              {/* Footer indicator */}
              <div className="shrink-0 pt-2 text-center">
                <p className="text-[11px] font-medium tracking-wide text-white/45">
                  {timedLyrics.length ? "Lyrics · Synced" : "Lyrics"}
                </p>
              </div>
            </div>
          ) : (
            /* Standard Player Layout (Image 1) */
            <div className="relative z-10 mx-auto flex h-full w-full max-w-[480px] flex-col justify-between px-5 pt-[max(0.85rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
              {/* Top Header: ChevronDown left, Song Title + Artist center, 3-dot Menu right */}
              <header className="flex shrink-0 items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSheet("none");
                    setLyricsExpanded(false);
                    player.setExpanded(false);
                  }}
                  title="Close player"
                  aria-label="Close"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/95 transition-all hover:bg-white/10 active:scale-90"
                >
                  <ChevronDown className="h-5 w-5" />
                </button>

                <div className="min-w-0 flex-1 px-2 text-center">
                  <p className="truncate text-[14.5px] font-semibold leading-tight text-white">
                    {current.title}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] font-normal leading-tight text-white/75">
                    {current.artist}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSheet((s) => (s === "options" ? "none" : "options"))}
                  aria-label="Song options"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/95 transition-all hover:bg-white/10 active:scale-90"
                >
                  <MoreHorizontal className="h-5 w-5" />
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

              {/* Album Artwork — slightly reduced & balanced */}
              <div className="flex shrink-0 items-center justify-center py-2">
                <motion.div
                  animate={{ scale: playing ? 1 : 0.96 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="aspect-square w-[min(66vw,264px)] max-h-[33dvh] overflow-hidden rounded-[22px] shadow-[0_18px_38px_rgba(0,0,0,0.42)] ring-1 ring-white/20"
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

              {/* Synchronized Lyrics — aligned to poster width/margins; Swipe Up for Full Screen */}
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
                className="mx-auto flex min-h-0 w-[min(66vw,264px)] flex-1 flex-col justify-center overflow-hidden py-1"
              >
                <div className="flex flex-col justify-center gap-2 overflow-hidden">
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
                            animate={{ opacity: isActive ? 1 : isNext ? 0.7 : 0.38, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                            onClick={() => player.seek(line.time)}
                            className={cn(
                              "font-display w-full cursor-pointer text-left transition-colors hover:opacity-100 active:scale-[0.985]",
                              isActive
                                ? "text-[19.5px] font-bold leading-[1.22] tracking-tight text-white"
                                : isNext
                                  ? "text-[15px] font-medium leading-[1.28] text-white"
                                  : "text-[14px] font-medium leading-[1.28] text-white",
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
                      className="font-display line-clamp-3 cursor-pointer text-left text-[15.5px] font-medium leading-[1.35] text-white/80"
                    >
                      {lyrics || lyricsMessage || "Lyrics unavailable for this track."}
                    </button>
                  )}
                </div>
              </div>

              {/* Scrubber + Transport + Bottom Device / Queue Row */}
              <div className="shrink-0 pt-1">
                <div className="relative flex h-5 items-center">
                  <div className="h-[3.5px] w-full overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-white transition-[width] duration-150"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={total || 100}
                    value={value}
                    onChange={(e) => setScrub(Number(e.target.value))}
                    onMouseUp={() => {
                      if (scrub !== null) {
                        player.seek(scrub);
                        setScrub(null);
                      }
                    }}
                    onTouchEnd={() => {
                      if (scrub !== null) {
                        player.seek(scrub);
                        setScrub(null);
                      }
                    }}
                    aria-label="Seek track progress"
                    className="cadence-scrubber absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md"
                    style={{ left: `${progressPct}%` }}
                  />
                </div>

                <div className="mt-0.5 flex justify-between text-[11px] font-medium text-white/70 tabular-nums">
                  <span>{formatTime(value)}</span>
                  <span>{formatTime(total)}</span>
                </div>

                {/* Transport Controls */}
                <div className="mt-2.5 flex items-center justify-between px-2">
                  <button
                    type="button"
                    aria-label="Shuffle"
                    aria-pressed={prefs.audio.shuffle}
                    onClick={() =>
                      update({ audio: { ...prefs.audio, shuffle: !prefs.audio.shuffle } })
                    }
                    className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-all hover:bg-white/10 active:scale-90"
                    style={{
                      color: prefs.audio.shuffle
                        ? "var(--cadence-accent-highlight, #7DA8F7)"
                        : "rgba(255,255,255,0.85)",
                    }}
                  >
                    <Shuffle className="h-[18px] w-[18px]" />
                    {prefs.audio.shuffle ? (
                      <span
                        className="absolute bottom-1 h-1 w-1 rounded-full"
                        style={{ backgroundColor: "var(--cadence-accent-highlight, #7DA8F7)" }}
                      />
                    ) : null}
                  </button>

                  <button
                    type="button"
                    onClick={player.prev}
                    aria-label="Previous"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-white transition-all hover:bg-white/10 active:scale-90"
                  >
                    <SkipBack className="h-[22px] w-[22px] fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={player.toggle}
                    aria-label={playing ? "Pause" : "Play"}
                    className="flex h-[56px] w-[56px] cursor-pointer items-center justify-center rounded-full bg-white/25 text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] ring-1 ring-white/35 backdrop-blur-md transition-all hover:scale-[1.04] active:scale-92"
                  >
                    {playing ? (
                      <Pause className="h-6 w-6 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-6 w-6 fill-current" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={player.next}
                    aria-label="Next"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-white transition-all hover:bg-white/10 active:scale-90"
                  >
                    <SkipForward className="h-[22px] w-[22px] fill-current" />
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
                    className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-all hover:bg-white/10 active:scale-90"
                    style={{
                      color:
                        prefs.audio.repeat !== "off"
                          ? "var(--cadence-accent-highlight, #7DA8F7)"
                          : "rgba(255,255,255,0.85)",
                    }}
                  >
                    {prefs.audio.repeat === "one" ? (
                      <Repeat1 className="h-[18px] w-[18px]" />
                    ) : (
                      <Repeat className="h-[18px] w-[18px]" />
                    )}
                  </button>
                </div>

                {/* Bottom Left (Connect Device) & Bottom Right (Up Next) */}
                <div className="mt-2.5 flex items-center justify-between px-1 pb-1">
                  <button
                    type="button"
                    onClick={() => setActiveSheet((s) => (s === "devices" ? "none" : "devices"))}
                    aria-label="Connect to a device"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/75 transition-all hover:bg-white/10 hover:text-white active:scale-90"
                  >
                    <Smartphone className="h-[18px] w-[18px]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSheet((s) => (s === "queue" ? "none" : "queue"))}
                    aria-label="Up Next queue"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/75 transition-all hover:bg-white/10 hover:text-white active:scale-90"
                  >
                    <ListMusic className="h-[18px] w-[18px]" />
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
                        onClick={() => void handleShareSong()}
                        className="flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] px-2 py-3 text-left text-[14px] font-medium text-white transition-colors hover:bg-white/8"
                      >
                        <Share2 className="h-[18px] w-[18px] text-white/80" />
                        <span>Share & Send to Friend</span>
                      </button>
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
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newPlaylistName.trim()) return;
                    createCustomPlaylist(newPlaylistName, current);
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
