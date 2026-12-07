import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  ChevronDown,
  FastForward,
  ListMusic,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Smartphone,
  X,
} from "lucide-react";
import { formatTime, type Track } from "@/lib/music";
import { featuredCustomTrack } from "@/lib/custom-music";
import { activeLyricIndex, parseLrc, type LyricLine } from "@/lib/lyrics";
import { usePlayer } from "@/lib/player";
import { usePrefs } from "@/lib/store";
import { cn } from "@/lib/utils";
import { getLyrics } from "@/lib/music.functions";

const OUTPUT_DEVICES = [
  { id: "this-phone", name: "This Phone", detail: "This device · Spatial Audio" },
  { id: "bluetooth", name: "Bluetooth Audio", detail: "Wireless · Lossless" },
  { id: "living-room", name: "Living Room Speaker", detail: "Cast · Living Room" },
  { id: "car-audio", name: "Car Audio", detail: "Bluetooth · Standby" },
] as const;

export function PlayerDock() {
  const player = usePlayer();
  const { current, playing, expanded, position, duration, queue, index } = player;
  const { prefs, update } = usePrefs();
  const [scrub, setScrub] = useState<number | null>(null);
  const [lyricsExpanded, setLyricsExpanded] = useState(false);
  const [activeSheet, setActiveSheet] = useState<"none" | "devices" | "queue">("none");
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

  const activeLyricIdx = timedLyrics.length ? activeLyricIndex(timedLyrics, position) : 0;
  const visibleLyrics = timedLyrics.slice(activeLyricIdx, Math.min(timedLyrics.length, activeLyricIdx + 3));
  const plainLines = lyrics
    ? lyrics
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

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

      {/* Full-Screen Lyrics Player (Image 1-3 Reference) */}
      {expanded && current ? (
        <div
          className={cn(
            "screen-player fixed inset-0 z-50 flex flex-col overflow-hidden transition-[background] duration-500 select-none",
            expanded ? "translate-y-0" : "pointer-events-none translate-y-full",
          )}
          aria-hidden={!expanded}
        >
          <div className="relative z-10 mx-auto flex h-full w-full max-w-[480px] flex-col justify-between px-[max(1.25rem,var(--cadence-pad-x,20px))] pt-[max(0.85rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
            {/* Top Header: ChevronDown left, Title + Artist center, MoreHorizontal right */}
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
                <p className="truncate text-[14px] font-semibold leading-tight text-white">
                  {current.title}
                </p>
                <p className="mt-0.5 truncate text-[12px] font-normal leading-tight text-white/75">
                  {current.artist}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveSheet((s) => (s === "queue" ? "none" : "queue"))}
                aria-label="More options"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/95 transition-all hover:bg-white/10 active:scale-90"
              >
                <MoreHorizontal className="h-5 w-5" />
              </button>
            </header>

            {/* Album Artwork (shrinks/collapses smoothly when swiped up into Full Lyrics) */}
            <AnimatePresence initial={false}>
              {!lyricsExpanded ? (
                <motion.div
                  key="artwork-block"
                  initial={{ opacity: 0, scale: 0.92, height: 0 }}
                  animate={{ opacity: 1, scale: 1, height: "auto" }}
                  exit={{ opacity: 0, scale: 0.92, height: 0 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="flex shrink-0 items-center justify-center overflow-hidden py-2"
                >
                  <motion.div
                    animate={{ scale: playing ? 1 : 0.96 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="aspect-square w-[min(74vw,300px)] max-h-[37dvh] overflow-hidden rounded-[22px] shadow-[0_18px_40px_rgba(0,0,0,0.45)] ring-1 ring-white/20"
                  >
                    <img
                      src={current.image}
                      alt={`${current.title} cover art`}
                      width={640}
                      height={640}
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* Interactive Lyrics Area: Swipe Up for Full Lyrics, Swipe Down to Collapse */}
            <div
              aria-label="Synchronized lyrics"
              onTouchStart={(e) => {
                lyricsTouchStartY.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchEnd={(e) => {
                const startY = lyricsTouchStartY.current;
                const endY = e.changedTouches[0]?.clientY ?? null;
                lyricsTouchStartY.current = null;
                if (startY === null || endY === null) return;
                const deltaY = endY - startY;
                if (!lyricsExpanded && deltaY < -36) {
                  setLyricsExpanded(true);
                } else if (lyricsExpanded && deltaY > 36) {
                  const scrollTop = fullLyricsScrollRef.current?.scrollTop ?? 0;
                  if (scrollTop <= 8) {
                    setLyricsExpanded(false);
                  }
                }
              }}
              className={cn(
                "relative flex min-h-0 flex-1 flex-col px-1",
                lyricsExpanded ? "pt-2 pb-2" : "justify-center py-2",
              )}
            >
              {lyricsExpanded ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <button
                    type="button"
                    onClick={() => setLyricsExpanded(false)}
                    className="mx-auto mb-2 flex shrink-0 cursor-pointer flex-col items-center gap-1 py-1 text-white/60 hover:text-white"
                    aria-label="Collapse full lyrics"
                  >
                    <span className="h-1 w-9 rounded-full bg-white/30" />
                  </button>
                  <div
                    ref={fullLyricsScrollRef}
                    className="no-scrollbar flex-1 space-y-3 overflow-y-auto pr-1 pb-4"
                  >
                    {timedLyrics.length ? (
                      timedLyrics.map((line, i) => {
                        const isActive = i === activeLyricIdx;
                        return (
                          <button
                            key={`${current.id}-full-${i}`}
                            type="button"
                            onClick={() => player.seek(line.time)}
                            className={cn(
                              "font-display block w-full cursor-pointer text-left leading-[1.3] transition-all active:scale-[0.99]",
                              isActive
                                ? "text-[22px] font-bold text-white"
                                : "text-[17px] font-medium text-white/55 hover:text-white/85",
                            )}
                          >
                            {line.text}
                          </button>
                        );
                      })
                    ) : plainLines.length ? (
                      plainLines.map((line, i) => (
                        <p
                          key={`plain-${i}`}
                          className="font-display text-[17px] font-medium leading-[1.45] text-white/85"
                        >
                          {line}
                        </p>
                      ))
                    ) : (
                      <p className="font-display text-[17px] text-white/70">
                        {lyricsMessage || "Lyrics unavailable for this track."}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col justify-center gap-2.5 overflow-hidden">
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
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: isActive ? 1 : isNext ? 0.68 : 0.36, y: 0 }}
                            exit={{ opacity: 0, y: -12 }}
                            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                            onClick={() => player.seek(line.time)}
                            className={cn(
                              "font-display w-full cursor-pointer text-left transition-colors hover:opacity-100 active:scale-[0.985]",
                              isActive
                                ? "text-[22px] font-bold leading-[1.2] tracking-tight text-white"
                                : isNext
                                  ? "text-[16.5px] font-medium leading-[1.28] text-white"
                                  : "text-[15.5px] font-medium leading-[1.28] text-white",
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
                      className="font-display line-clamp-3 cursor-pointer text-left text-[17px] font-medium leading-[1.4] text-white/80"
                    >
                      {lyrics || lyricsMessage || "Lyrics unavailable for this track."}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Scrubber + Transport + Bottom Device / Queue Row */}
            <div className="shrink-0 pt-1">
              {/* Crisp White Scrubber */}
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
              <div className="mt-3 flex items-center justify-between px-2">
                <button
                  type="button"
                  aria-label="Shuffle"
                  aria-pressed={prefs.audio.shuffle}
                  onClick={() => update({ audio: { ...prefs.audio, shuffle: !prefs.audio.shuffle } })}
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
                  className="flex h-[58px] w-[58px] cursor-pointer items-center justify-center rounded-full bg-white/25 text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] ring-1 ring-white/35 backdrop-blur-md transition-all hover:scale-[1.04] active:scale-92"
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
              <div className="mt-3 flex items-center justify-between px-1 pb-1">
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

          {/* Connect to a Device & Up Next Bottom Sheets (Image 2 & Image 3) */}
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
                    <h3 className="font-display text-[16px] font-bold text-white">
                      {activeSheet === "devices" ? "Connect to a Device" : "Up Next"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveSheet("none")}
                      aria-label="Close sheet"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {activeSheet === "devices" ? (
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
        </div>
      ) : null}
    </>
  );
}
