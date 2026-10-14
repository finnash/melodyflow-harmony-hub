import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  SlidersHorizontal,
} from "lucide-react";
import { formatTime } from "@/lib/music";
import { parseLrc, type LyricLine } from "@/lib/lyrics";
import { usePlayer } from "@/lib/player";
import { toggleLibrary, usePrefs, type AudioMode } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ShareSongDialog } from "@/components/ShareSongDialog";
import { getLyrics } from "@/lib/music.functions";

import { Button } from "@/components/ui/button";
import { CurrentLyric, PlayerLyrics } from "@/components/PlayerLyrics";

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
  const [fullLyricsOpen, setFullLyricsOpen] = useState(false);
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

  if (!current) return null;

  const saved = prefs.library.some((t) => t.id === current.id);
  const total = duration || current.duration || 0;
  const value = scrub ?? position;

  return (
    <>
      {/* mini bar */}
      <div
        className="fixed inset-x-0 z-40 px-3"
        style={{ bottom: "calc(4.25rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex max-w-md items-center gap-3 overflow-hidden rounded-xl border border-hairline bg-surface-raised/95 p-2 shadow-lift backdrop-blur-xl md:max-w-2xl">
          <Button variant="ghost"
            type="button"
            onClick={() => player.setExpanded(true)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            aria-label="Open now playing"
          >
            <img
              src={current.image}
              alt=""
              width={88}
              height={88}
              className="size-11 shrink-0 rounded-lg border border-hairline object-cover"
            />
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-medium">{current.title}</span>
              <span className="mt-0.5 block truncate text-[11.5px] text-muted-foreground">
                {current.artist}
              </span>
            </span>
          </Button>
          <Button variant="ghost"
            type="button"
            onClick={player.toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </Button>
          <Button variant="ghost"
            type="button"
            onClick={player.next}
            aria-label="Next track"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-hairline text-foreground"
          >
            <SkipForward className="size-4" />
          </Button>
        </div>
        <div className="mx-auto mt-1 h-[2px] max-w-md overflow-hidden rounded-full bg-hairline md:max-w-2xl">
          <div
            className="h-full bg-primary/70 transition-[width] duration-300"
            style={{ width: total ? `${(position / total) * 100}%` : "0%" }}
          />
        </div>
      </div>

      {/* full screen */}
      {expanded ? <div
        className={cn(
          "fixed inset-0 z-50 flex flex-col bg-background",
          expanded ? "translate-y-0" : "pointer-events-none translate-y-full",
        )}
        aria-hidden={!expanded}
      >
        <div
          className="absolute inset-0 opacity-25 blur-3xl"
          style={{ backgroundImage: `url(${current.image})`, backgroundSize: "cover" }}
          aria-hidden
        />
        <div className="player-scroll relative mx-auto flex h-full w-full max-w-6xl flex-col overflow-y-auto px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 md:px-10">
          <div className="flex items-center justify-between">
            <Button variant="ghost"
              type="button"
              onClick={() => { setSoundOpen(false); player.setExpanded(false); }}
              title="Close player"
              aria-label="Close"
              className="grid size-10 place-items-center rounded-full border border-hairline"
            >
              <ChevronDown className="size-5" />
            </Button>
            <p className="eyebrow">Now playing</p>
            <div className="flex items-center gap-2">
              <Button variant="ghost"
                type="button"
                onClick={() => setSoundOpen((open) => !open)}
                aria-label="Sound settings"
                aria-expanded={soundOpen}
                className={cn("grid size-10 place-items-center rounded-full border border-hairline", soundOpen && "border-primary/60 text-primary")}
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

          <div className="mt-6 md:grid md:flex-1 md:grid-cols-[minmax(18rem,0.9fr)_minmax(20rem,1.1fr)] md:items-center md:gap-12 lg:gap-20">
          <div className="mx-auto w-full max-w-[25rem] md:max-w-md">
          <img
            src={current.image}
            alt={`${current.title} cover art`}
            width={640}
            height={640}
            className="player-cover aspect-square w-full rounded-lg border border-hairline object-cover shadow-player"
          />

          <CurrentLyric lines={timedLyrics} position={position} />
          <div className="mt-5 flex items-start gap-4 md:mt-6">
            <div className="min-w-0 flex-1">
            <h1 className="break-words font-sans text-[25px] font-bold leading-tight">{current.title}</h1>
            <p className="mt-1.5 text-[14px] text-muted-foreground">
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
            <Button variant="ghost" size="icon" onClick={() => toggleLibrary(current)} aria-label={saved ? "Remove song from library" : "Save song to library"} title={saved ? "Remove from library" : "Save to library"} className="mt-1 size-10 shrink-0 rounded-full border border-hairline"><Heart className={cn("size-5", saved && "fill-primary text-primary")} /></Button>
          </div>

          <div className="mt-6">
            <input
              type="range"
              min={0}
              max={Math.max(total, 1)}
              step={1}
              value={value}
              aria-label="Seek"
              onChange={(e) => setScrub(Number(e.target.value))}
              onKeyUp={(e) => { player.seek(Number(e.currentTarget.value)); setScrub(null); }}
              onBlur={() => { if (scrub !== null) player.seek(scrub); setScrub(null); }}
              style={{ background: `linear-gradient(to right, var(--primary) ${total ? value / total * 100 : 0}%, var(--hairline) ${total ? value / total * 100 : 0}%)` }}
              onPointerUp={() => {
                if (scrub !== null) player.seek(scrub);
                setScrub(null);
              }}
              className="cadence-seek h-2 w-full cursor-pointer appearance-none rounded-full bg-hairline accent-primary"
            />
            <div className="mt-2 flex justify-between text-[11.5px] tabular-nums text-muted-foreground">
              <span>{formatTime(value)}</span>
              <span>{formatTime(total)}</span>
            </div>
          </div>

          <div className="player-transport mt-4 flex items-center justify-between">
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
              className="grid size-12 place-items-center rounded-full [&_svg]:size-6"
            >
              <SkipBack className="size-5" />
            </Button>
            <Button variant="default"
              type="button"
              onClick={player.toggle}
              aria-label={playing ? "Pause" : "Play"}
              className="grid size-[4.5rem] place-items-center rounded-full bg-primary text-primary-foreground shadow-lift hover:bg-primary/90 [&_svg]:size-7"
            >
              {playing ? <Pause className="size-6" /> : <Play className="size-6" />}
            </Button>
            <Button variant="ghost"
              type="button"
              onClick={player.next}
              aria-label="Next"
              className="grid size-12 place-items-center rounded-full [&_svg]:size-6"
            >
              <SkipForward className="size-5" />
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

          <div className="mx-auto mt-8 w-full max-w-[25rem] md:mt-0 md:max-w-none">
            <PlayerLyrics lines={timedLyrics} plain={lyrics} message={lyricsMessage} position={position} onSeek={player.seek} title={current.title} artist={current.artist} open={fullLyricsOpen} onOpenChange={setFullLyricsOpen} playing={playing} onToggle={player.toggle} />
          </div>
          </div>
        </div>
      </div> : null}
    </>
  );
}
