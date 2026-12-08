import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, FastForward, Heart, ListMusic, MoreHorizontal, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CurrentLyric, PlayerLyrics } from "@/components/PlayerLyrics";
import { ShareSongDialog } from "@/components/ShareSongDialog";
import { formatTime, type Track } from "@/lib/music";
import { featuredCustomTrack } from "@/lib/custom-music";
import { parseLrc, type LyricLine } from "@/lib/lyrics";
import { usePlayer } from "@/lib/player";
import { toggleLibrary, usePrefs } from "@/lib/store";
import { cn } from "@/lib/utils";
import { getLyrics } from "@/lib/music.functions";

export function PlayerDock() {
  const player = usePlayer();
  const { current, playing, expanded, position, duration, queue, index } = player;
  const { prefs, update } = usePrefs();
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [sheet, setSheet] = useState<"none" | "devices" | "queue" | "options">("none");
  const [lyrics, setLyrics] = useState("");
  const [lines, setLines] = useState<LyricLine[]>([]);
  const [message, setMessage] = useState("");
  const fetchLyrics = useServerFn(getLyrics);

  useEffect(() => {
    let cancelled = false;
    setLyricsOpen(false);
    setSheet("none");
    setLyrics("");
    setLines([]);
    setMessage(current ? "Loading lyrics…" : "");
    if (!current) return;
    void fetchLyrics({ data: { id: current.id, title: current.title, artist: current.artist, album: current.album, duration: current.duration, ...(current.lyricsId ? { lyricsId: current.lyricsId } : {}) } })
      .then((result) => {
        if (cancelled) return;
        setLyrics(result.text);
        setLines(result.lrc ? parseLrc(result.lrc) : []);
        setMessage(result.text ? "" : "Lyrics are not available for this recording.");
      })
      .catch(() => { if (!cancelled) setMessage("Lyrics could not be loaded right now."); });
    return () => { cancelled = true; };
  }, [current?.id, current?.lyricsId, fetchLyrics]);

  const fallback: Track = prefs.history[0]?.track ?? featuredCustomTrack() ?? {
    id: "golden-hour-preview", title: "Golden Hour", artist: "The Midnight Bloom", album: "Afterglow", duration: 236,
    image: "/assets/cadence/golden-hour-cover.png", url: "", language: "english", year: "2024",
  };
  const mini = current ?? fallback;
  const total = duration || current?.duration || 0;
  const saved = current ? prefs.library.some((track) => track.id === current.id) : false;
  const startOrToggle = () => { if (current) player.toggle(); else player.playQueue([mini], 0); };

  return <>
    <div className="cadence-mini-position fixed inset-x-0 z-40 px-3.5">
      <div className="cadence-mini mx-auto flex w-full max-w-5xl items-center gap-3 overflow-hidden rounded-2xl px-3 py-2.5 backdrop-blur-md">
        <Button variant="ghost" onClick={() => { if (!current) player.playQueue([mini], 0); player.setExpanded(true); }} aria-label={`Open Now Playing for ${mini.title}`} className="h-auto min-w-0 flex-1 justify-start gap-3 p-0 text-left hover:bg-transparent hover:text-inherit">
          <img src={mini.image} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{mini.title}</span><span className="cadence-mini-sub mt-0.5 block truncate text-xs">{mini.artist}</span></span>
        </Button>
        <Button variant="ghost" size="icon" onClick={startOrToggle} aria-label={playing && current ? "Pause track" : "Play track"} className="size-11 shrink-0 rounded-full hover:text-inherit">{playing && current ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}</Button>
        <Button variant="ghost" size="icon" onClick={() => current ? player.next() : player.playQueue([mini], 0)} aria-label="Next track" className="size-11 shrink-0 rounded-full hover:text-inherit"><FastForward className="size-5 fill-current" /></Button>
      </div>
    </div>
    <Dialog.Root open={expanded && !!current} onOpenChange={(open) => { player.setExpanded(open); if (!open) { setLyricsOpen(false); setSheet("none"); } }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-background" />
        {current ? <Dialog.Content aria-describedby={undefined} className="screen-player fixed inset-0 z-50 overflow-y-auto overscroll-contain text-foreground outline-none">
          <div className="player-layout mx-auto w-full max-w-5xl">
            <header className="player-header flex items-center justify-between gap-3">
              <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close player" className="size-11 rounded-full"><ChevronDown className="size-6" /></Button></Dialog.Close>
              <div className="min-w-0 flex-1 text-center"><p className="text-[11px] font-medium uppercase text-foreground/60">Playing from album</p><Dialog.Title className="mt-1 truncate text-sm font-semibold">{current.album || "Cadence"}</Dialog.Title></div>
              <Button variant="ghost" size="icon" aria-label="More track options" onClick={() => setSheet("options")} className="size-11 rounded-full"><MoreHorizontal className="size-6" /></Button>
            </header>
            <div className="player-artwork-area flex min-w-0 items-center justify-center">
              <img src={current.image} alt={`${current.title} cover art`} width={640} height={640} className={cn("player-artwork aspect-square rounded-[20px] object-cover shadow-player transition-transform duration-500", !playing && "scale-[0.97]")} />
            </div>
            <div className="player-details min-w-0">
              <CurrentLyric lines={lines} position={position} />
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1"><h2 className="truncate text-[24px] font-bold leading-snug">{current.title}</h2><p className="mt-1 truncate text-sm text-foreground/65">{current.artists?.length ? current.artists.map((artist, i) => <span key={artist.id}>{i ? ", " : ""}<Link to="/artist/$artistId" params={{ artistId: artist.id }} onClick={() => player.setExpanded(false)} className="hover:text-foreground">{artist.name}</Link></span>) : current.artist}</p></div>
                <Button variant="ghost" size="icon" aria-label={saved ? "Remove from library" : "Save to library"} aria-pressed={saved} onClick={() => toggleLibrary(current)} className={cn("size-11 rounded-full", saved && "text-primary")}><Heart className={cn("size-6", saved && "fill-current")} /></Button>
              </div>
              <div className="mt-4">
                <input type="range" min={0} max={total || 1} step={0.1} value={Math.min(position, total || 1)} onChange={(event) => player.seek(Number(event.target.value))} aria-label="Seek track progress" className="player-progress w-full cursor-pointer" />
                <div className="mt-1 flex justify-between text-xs text-foreground/60 tabular-nums"><span>{formatTime(position)}</span><span>{formatTime(total)}</span></div>
              </div>
              <div className="player-transport mt-4 flex items-center justify-between">
                <Button variant="ghost" size="icon" aria-label="Shuffle" aria-pressed={prefs.audio.shuffle} onClick={() => update({ audio: { ...prefs.audio, shuffle: !prefs.audio.shuffle } })} className={cn("size-11 rounded-full", prefs.audio.shuffle ? "text-primary" : "text-foreground/75")}><Shuffle className="size-5" /></Button>
                <Button variant="ghost" size="icon" aria-label="Previous" onClick={player.prev} className="size-12 rounded-full"><SkipBack className="size-6 fill-current" /></Button>
                <Button variant="player" size="icon" onClick={player.toggle} aria-label={playing ? "Pause" : "Play"} className="size-16 rounded-full shadow-player">{playing ? <Pause className="size-7 fill-current" /> : <Play className="size-7 fill-current" />}</Button>
                <Button variant="ghost" size="icon" aria-label="Next" onClick={player.next} className="size-12 rounded-full"><SkipForward className="size-6 fill-current" /></Button>
                <Button variant="ghost" size="icon" aria-label={`Repeat: ${prefs.audio.repeat}`} onClick={() => update({ audio: { ...prefs.audio, repeat: prefs.audio.repeat === "off" ? "all" : prefs.audio.repeat === "all" ? "one" : "off" } })} className={cn("size-11 rounded-full", prefs.audio.repeat !== "off" ? "text-primary" : "text-foreground/75")}>{prefs.audio.repeat === "one" ? <Repeat1 className="size-5" /> : <Repeat className="size-5" />}</Button>
              </div>
              <div className="my-3 flex justify-between"><Button variant="ghost" size="icon" aria-label="Audio output" onClick={() => setSheet("devices")} className="size-11 rounded-full text-foreground/65"><Smartphone className="size-5" /></Button><Button variant="ghost" size="icon" aria-label="Up Next queue" onClick={() => setSheet("queue")} className="size-11 rounded-full text-foreground/65"><ListMusic className="size-5" /></Button></div>
              <PlayerLyrics lines={lines} plain={lyrics} message={message} position={position} onSeek={player.seek} title={current.title} artist={current.artist} open={lyricsOpen} onOpenChange={setLyricsOpen} playing={playing} onToggle={player.toggle} />
            </div>
          </div>
          <Dialog.Root open={sheet !== "none"} onOpenChange={(open) => { if (!open) setSheet("none"); }}>
            <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[70] bg-background/70 backdrop-blur-sm" /><Dialog.Content aria-describedby={undefined} className="cadence-sheet fixed inset-x-0 bottom-0 z-[71] mx-auto max-w-lg rounded-t-3xl border border-hairline p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-foreground outline-none">
              <header className="mb-4 flex items-center justify-between"><Dialog.Title className="text-lg font-bold">{sheet === "queue" ? "Up Next" : sheet === "devices" ? "Audio output" : "Track options"}</Dialog.Title><Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close sheet" className="size-11 rounded-full"><X /></Button></Dialog.Close></header>
              {sheet === "queue" ? <div className="no-scrollbar max-h-[50dvh] space-y-1 overflow-y-auto">{(queue.length ? queue : [current]).map((track, i) => <Button key={`${track.id}-${i}`} variant="ghost" onClick={() => { player.playQueue(queue.length ? queue : [current], i); setSheet("none"); }} className={cn("h-auto w-full justify-start gap-3 rounded-xl p-2 text-left", i === index && "bg-foreground/10 text-primary")}><img src={track.image} alt="" className="size-12 shrink-0 rounded-lg object-cover" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{track.title}</span><span className="block truncate text-xs text-foreground/60">{track.artist}</span></span><span className="text-xs tabular-nums">{formatTime(track.duration)}</span></Button>)}</div> : sheet === "devices" ? <div className="flex items-center gap-3 py-4"><Smartphone className="size-6 text-primary" /><div><p className="text-sm font-semibold">This device</p><p className="mt-1 text-xs text-muted-foreground">System audio output</p></div></div> : <div className="flex items-center justify-between gap-3"><Button variant="glass" onClick={() => toggleLibrary(current)}><Heart className={saved ? "fill-current" : ""} />{saved ? "Saved" : "Save song"}</Button><ShareSongDialog track={current} /></div>}
            </Dialog.Content></Dialog.Portal>
          </Dialog.Root>
        </Dialog.Content> : null}
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
