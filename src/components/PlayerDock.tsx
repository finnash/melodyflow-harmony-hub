import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  FastForward,
  Heart,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  SlidersHorizontal,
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
  type AudioMode,
} from "@/lib/store";
import { cn } from "@/lib/utils";
import { ShareSongDialog } from "@/components/ShareSongDialog";
import { getLyrics } from "@/lib/music.functions";

import { Button } from "@/components/ui/button";
import { CurrentLyric, PlayerLyrics } from "@/components/PlayerLyrics";
import { WaveProgressBar } from "@/components/WaveProgressBar";

const MODES: { id: AudioMode; label: string; hint: string }[] = [
  { id: "flat", label: "Normal", hint: "Untouched studio mix" },
  { id: "warm", label: "Warm", hint: "Fuller low end" },
  { id: "wide", label: "Wide", hint: "Gentle stereo spread" },
  { id: "eight-d", label: "8D", hint: "Sound orbits your head" },
];

export function PlayerDock() {
  const player = usePlayer();
  const { current, playing, expanded, position, duration } = player;
  const { prefs, update } = usePrefs();
  const [scrub, setScrub] = useState<number | null>(null);
  const [soundOpen, setSoundOpen] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [fullLyricsOpen, setFullLyricsOpen] = useState(false);
  const [playerStyle, setPlayerStyle] = useState<"classic" | "lyrics">("lyrics");
  const [lyrics, setLyrics] = useState("");
  const [timedLyrics, setTimedLyrics] = useState<LyricLine[]>([]);
  const [lyricsMessage, setLyricsMessage] = useState("");
  const fetchLyrics = useServerFn(getLyrics);

  useEffect(() => {
    let cancelled = false;
    setFullLyricsOpen(false);
    setScrub(null);
    setLyrics("");
    setTimedLyrics([]);
    setLyricsMessage("");
    if (!current) return;
    setLyricsMessage("Loading lyrics…");
    void fetchLyrics({ data: { id: current.id, title: current.title, artist: current.artist, album: current.album, duration: current.duration, ...(current.lyricsId ? { lyricsId: current.lyricsId } : {}) } })
      .then((result) => {
        if (cancelled) return;
        setLyrics(result.text);
        setTimedLyrics(result.lrc ? parseLrc(result.lrc) : []);
        setLyricsMessage(result.text ? "" : "Lyrics are not available for this recording.");
      })
      .catch(() => { if (!cancelled) setLyricsMessage("Lyrics could not be loaded right now."); });
    return () => { cancelled = true; };
  }, [current?.id, current?.lyricsId, fetchLyrics]);

  useEffect(() => {
    if (!expanded) return;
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
  const saved = current ? prefs.library.some((t) => t.id === current.id) : false;
  const playlists = prefs.playlists ?? [];
  const inAnyPlaylist = current ? playlists.some((pl) => pl.tracks.some((t) => t.id === current.id)) : false;
  const total = duration || current?.duration || 0;
  const value = scrub ?? position;

  return (
    <>
      {/* mini bar — always anchored cleanly above TabBar */}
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

      {/* full screen — Dual Synchronized Player (Classic | Luminous Lyrics) */}
      {expanded && current ? <div
        className={cn(
          playerStyle === "lyrics" ? "screen-lyric-player" : "screen-player",
          "fixed inset-0 z-50 flex flex-col transition-[background] duration-500",
          expanded ? "translate-y-0" : "pointer-events-none translate-y-full",
        )}
        aria-hidden={!expanded}
      >
        {playerStyle === "lyrics" ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              background:
                "radial-gradient(circle at 78% 26%, rgba(255, 224, 214, 0.32) 0%, rgba(255, 224, 214, 0) 56%), radial-gradient(circle at 18% 82%, rgba(124, 144, 224, 0.24) 0%, rgba(124, 144, 224, 0) 52%)",
            }}
          />
        ) : null}
        <div className="player-scroll relative z-10 mx-auto flex h-full w-full max-w-5xl flex-col overflow-y-auto px-[var(--cadence-pad-x,18px)] pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 md:px-10">
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost"
              type="button"
              onClick={() => { setSoundOpen(false); player.setExpanded(false); }}
              title="Close player"
              aria-label="Close"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-white"
            >
              <ChevronDown className="size-5" />
            </Button>
            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
              <div className="inline-flex items-center rounded-full border border-white/20 bg-black/20 p-0.5 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setPlayerStyle("classic")}
                  className={cn(
                    "cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold transition-all",
                    playerStyle === "classic" ? "bg-white text-slate-900 shadow-xs" : "text-white/75 hover:text-white",
                  )}
                >
                  Classic
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerStyle("lyrics")}
                  className={cn(
                    "cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold transition-all",
                    playerStyle === "lyrics" ? "bg-white text-slate-900 shadow-xs" : "text-white/75 hover:text-white",
                  )}
                >
                  Lyrics
                </button>
              </div>
              <p className="mt-1 truncate text-[12px] font-semibold text-white">{current.title}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button variant="ghost" size="icon" onClick={() => setPlaylistOpen(true)} aria-label={inAnyPlaylist ? "Saved in custom playlist" : "Add to custom playlist"} title={inAnyPlaylist ? "In custom playlist" : "Add to custom playlist"} className={cn("size-10 rounded-full border border-white/12", inAnyPlaylist && "border-primary/60 text-primary")}>{inAnyPlaylist ? <Check className="size-4" /> : <Plus className="size-4" />}</Button>
              <Button variant="ghost" size="icon" onClick={() => toggleLibrary(current)} aria-label={saved ? "Remove song from library" : "Save song to library"} title={saved ? "Remove from library" : "Save to library"} className="size-10 rounded-full border border-white/12"><Heart className={cn("size-4", saved && "fill-primary text-primary")} /></Button>
              <Button variant="ghost"
                type="button"
                onClick={() => setSoundOpen((open) => !open)}
                aria-label="Sound settings"
                aria-expanded={soundOpen}
                className={cn("grid size-10 place-items-center rounded-full border border-white/12", soundOpen && "border-primary/60 text-primary")}
              >
                <SlidersHorizontal className="size-4" />
              </Button>
              <ShareSongDialog track={current} />
            </div>
          </div>

          {soundOpen ? (
            <section className="absolute right-6 top-[4.5rem] z-20 w-[min(22rem,calc(100%-3rem))] rounded-xl border border-hairline bg-surface-raised/95 p-4 shadow-player backdrop-blur-xl md:right-10" aria-label="Sound settings">
              <p className="eyebrow flex items-center gap-1.5"><Sparkles className="size-3.5" aria-hidden /> Sound</p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {MODES.map((mode) => (
                  <Button variant="ghost" key={mode.id} type="button" onClick={() => update({ audio: { ...prefs.audio, mode: mode.id } })} aria-pressed={prefs.audio.mode === mode.id} className={cn("rounded-lg border px-2 py-2 text-[12px] font-medium transition-colors", prefs.audio.mode === mode.id ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline text-muted-foreground")}>{mode.label}</Button>
                ))}
              </div>
              <p className="mt-2.5 text-[12px] text-muted-foreground">{MODES.find((mode) => mode.id === prefs.audio.mode)?.hint}</p>
              {prefs.audio.mode === "eight-d" ? (
                <label className="mt-4 block"><span className="text-[12.5px] text-muted-foreground">Rotation speed · {prefs.audio.spatialSpeed}s</span><input type="range" min={4} max={24} step={1} value={prefs.audio.spatialSpeed} onChange={(event) => update({ audio: { ...prefs.audio, spatialSpeed: Number(event.target.value) } })} className="mt-2 h-1.5 w-full appearance-none rounded-full bg-hairline accent-primary" /></label>
              ) : null}
            </section>
          ) : null}

          <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
          <div
            className="mx-auto aspect-square shrink-0"
            style={{
              width:
                playerStyle === "lyrics"
                  ? "var(--cadence-lyric-artwork-size, 224px)"
                  : "var(--cadence-artwork-size, 272px)",
            }}
          >
            <motion.img
              src={current.image}
              alt={`${current.title} cover art`}
              width={640}
              height={640}
              animate={{ scale: playing ? 1 : 0.95 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "player-cover aspect-square w-full rounded-[20px] object-cover",
                playerStyle === "lyrics"
                  ? "ring-1 ring-white/40 shadow-[0_18px_36px_rgba(44,38,94,0.28)]"
                  : "border border-white/10 shadow-player",
              )}
            />
          </div>

          {/* Synchronized 3-line interactive lyrics window */}
          <div className="mx-auto flex w-full max-w-md flex-1 min-h-0 flex-col justify-center gap-2.5 overflow-hidden px-1 py-1">
            {timedLyrics.length ? (() => {
              const active = activeLyricIndex(timedLyrics, position);
              const visible = timedLyrics.slice(active, Math.min(timedLyrics.length, active + 3));
              return (
                <AnimatePresence mode="popLayout" initial={false}>
                  {visible.map((line, offset) => {
                    const isActive = offset === 0;
                    const isNext = offset === 1;
                    return (
                      <motion.button
                        key={`${current.id}-${active + offset}`}
                        layout
                        type="button"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: isActive ? 1 : isNext ? 0.64 : 0.3, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                        onClick={() => player.seek(line.time)}
                        className={cn(
                          "w-full cursor-pointer text-left transition-colors hover:opacity-100 active:scale-[0.985]",
                          isActive
                            ? "font-display text-[20px] font-bold leading-[1.18] tracking-tight drop-shadow-[0_2px_10px_rgba(32,26,64,0.18)]"
                            : isNext
                              ? "font-display text-[15.5px] font-medium leading-[1.24] text-white"
                              : "font-display text-[14.5px] font-medium leading-[1.24] text-white",
                        )}
                        style={{
                          color: isActive
                            ? playerStyle === "lyrics"
                              ? "var(--cadence-lyric-accent, #FCE0D4)"
                              : "#FFFFFF"
                            : "#FFFFFF",
                        }}
                      >
                        {line.text}
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              );
            })() : (
              <p className="line-clamp-4 whitespace-pre-line font-display text-[16px] leading-relaxed text-white/85">
                {lyrics || lyricsMessage || "Lyrics unavailable for this track."}
              </p>
            )}
          </div>

          <div className="mx-auto w-full max-w-md">
            <h1 className="truncate font-sans text-[17px] font-semibold text-foreground">{current.title}</h1>
            <p className="truncate text-[13px] text-muted-foreground">
              {current.artists?.length
                ? current.artists.map((a, i) => (
                    <span key={a.id}>
                      {i ? ", " : ""}
                      <Link to="/artist/$artistId" params={{ artistId: a.id }} onClick={() => player.setExpanded(false)} className="hover:text-foreground">{a.name}</Link>
                    </span>
                  ))
                : current.artist}
            </p>
          </div>

          <div className="mx-auto w-full max-w-md">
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
            <div className="mt-1 flex justify-between text-[11.5px] tabular-nums text-[#C0CAD8]">
              <span>{formatTime(value)}</span>
              <span>{formatTime(total)}</span>
            </div>

            <div className="player-transport mt-3 flex items-center justify-between">
              <Button variant="ghost"
                type="button"
                aria-label="Shuffle"
                aria-pressed={prefs.audio.shuffle}
                onClick={() => update({ audio: { ...prefs.audio, shuffle: !prefs.audio.shuffle } })}
                className={cn(
                  "grid size-11 place-items-center rounded-full text-muted-foreground",
                  prefs.audio.shuffle && "border-primary/60 text-primary",
                )}
              >
                <Shuffle className="size-4" />
              </Button>
              <Button variant="ghost"
                type="button"
                onClick={player.prev}
                aria-label="Previous"
                className="grid size-14 place-items-center rounded-full border border-white/10 bg-white/10 text-foreground backdrop-blur-md transition-transform hover:bg-white/15 active:scale-95 [&_svg]:size-6"
              >
                <SkipBack className="size-5 fill-current" />
              </Button>
              <Button variant="default"
                type="button"
                onClick={player.toggle}
                aria-label={playing ? "Pause" : "Play"}
                className={cn(
                  "grid place-items-center rounded-full transition-all hover:scale-[1.05] active:scale-92 [&_svg]:size-6",
                  playerStyle === "lyrics"
                    ? "text-white ring-1 ring-white/60 backdrop-blur-md shadow-[0_10px_24px_rgba(52,44,104,0.28)]"
                    : "shadow-lift hover:opacity-95",
                )}
                style={{
                  width: "var(--cadence-play-btn, 54px)",
                  height: "var(--cadence-play-btn, 54px)",
                  background:
                    playerStyle === "lyrics"
                      ? "var(--cadence-lyric-play-bg, linear-gradient(135deg, rgba(196, 204, 248, 0.72) 0%, rgba(246, 214, 224, 0.84) 100%))"
                      : "var(--cadence-play-bg, #E4EDF6)",
                  color: playerStyle === "lyrics" ? "#FFFFFF" : "var(--cadence-play-icon, #16202F)",
                }}
              >
                {playing ? <Pause className="size-6 fill-current" /> : <Play className="ml-0.5 size-6 fill-current" />}
              </Button>
              <Button variant="ghost"
                type="button"
                onClick={player.next}
                aria-label="Next"
                className="grid size-14 place-items-center rounded-full border border-white/10 bg-white/10 text-foreground backdrop-blur-md transition-transform hover:bg-white/15 active:scale-95 [&_svg]:size-6"
              >
                <SkipForward className="size-5 fill-current" />
              </Button>
              <Button variant="ghost"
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
                className={cn(
                  "grid size-11 place-items-center rounded-full text-muted-foreground",
                  prefs.audio.repeat !== "off" && "border-primary/60 text-primary",
                )}
              >
                {prefs.audio.repeat === "one" ? (
                  <Repeat1 className="size-4" />
                ) : (
                  <Repeat className="size-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-md">
            <PlayerLyrics lines={timedLyrics} plain={lyrics} message={lyricsMessage} position={position} onSeek={player.seek} title={current.title} artist={current.artist} open={fullLyricsOpen} onOpenChange={setFullLyricsOpen} playing={playing} onToggle={player.toggle} />
          </div>
          </div>
          {playlistOpen ? (
            <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" onClick={() => setPlaylistOpen(false)}>
              <div className="w-full max-w-sm rounded-2xl border border-hairline bg-popover p-4 shadow-player" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between">
                  <p className="text-[15px] font-semibold">Add to custom playlist</p>
                  <Button variant="ghost" size="icon" type="button" onClick={() => setPlaylistOpen(false)} aria-label="Close playlist modal" className="size-8 rounded-full">
                    <X className="size-4" />
                  </Button>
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
                    className="min-w-0 flex-1 rounded-xl border border-hairline bg-background px-3 py-2 text-[13.5px] outline-none focus:border-primary/70"
                  />
                  <Button type="submit" size="sm" className="rounded-xl px-3">Create</Button>
                </form>
                <ul className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
                  {playlists.length ? playlists.map((pl) => {
                    const has = pl.tracks.some((t) => t.id === current.id);
                    return (
                      <li key={pl.id}>
                        <button
                          type="button"
                          onClick={() => toggleTrackInPlaylist(pl.id, current)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-[13.5px] transition-colors",
                            has ? "border-primary/60 bg-primary/10 text-primary" : "border-hairline hover:bg-white/5",
                          )}
                        >
                          <span className="truncate font-medium">{pl.name}</span>
                          <span className="ml-2 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                            {pl.tracks.length}
                            {has ? <Check className="size-4 text-primary" /> : <Plus className="size-4" />}
                          </span>
                        </button>
                      </li>
                    );
                  }) : (
                    <li className="py-4 text-center text-[12.5px] text-muted-foreground">No custom playlists yet. Create one above.</li>
                  )}
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      </div> : null}
    </>
  );
}
