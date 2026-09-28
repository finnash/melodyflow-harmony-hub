import { useEffect, useMemo, useState } from "react";
import { Music2, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export type ListeningPresence = {
  track_title: string | null;
  track_artist: string | null;
  track_album?: string | null;
  track_image: string | null;
  track_duration?: number | null;
  playback_started_at?: string | null;
  playback_position?: number;
  is_playing: boolean;
};

function formatTime(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function ListeningActivity({ presence, empty = false, compact = false }: { presence?: ListeningPresence | null; empty?: boolean; compact?: boolean }) {
  const [clock, setClock] = useState(() => Date.now());
  const playing = Boolean(presence?.is_playing && presence.track_title);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [playing]);

  const position = useMemo(() => {
    if (!presence) return 0;
    if (!presence.is_playing || !presence.playback_started_at) return presence.playback_position ?? 0;
    const elapsed = Math.max(0, (clock - new Date(presence.playback_started_at).getTime()) / 1_000);
    return Math.min(presence.track_duration ?? Number.POSITIVE_INFINITY, elapsed);
  }, [clock, presence]);

  if (!presence?.track_title) {
    if (!empty) return null;
    return <section className="rounded-lg border border-hairline bg-surface p-4"><div className="flex items-center gap-2 text-muted-foreground"><Music2 className="size-4" /><p className="text-[11px] font-bold uppercase">No listening activity</p></div><p className="mt-2 text-[12px] text-muted-foreground">Play a song and it will appear here for your buds.</p></section>;
  }

  const duration = Math.max(0, presence.track_duration ?? 0);
  if (compact) return <section className="rounded-xl border border-hairline bg-background/55 p-3 backdrop-blur-md">
    <div className="flex items-center gap-3">
      {presence.track_image ? <img src={presence.track_image} alt="" className="size-16 shrink-0 rounded-lg object-cover shadow-lift" /> : <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-surface-raised"><Music2 className="size-5 text-primary" /></span>}
      <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-bold">{presence.track_title}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{presence.track_artist || "Unknown artist"}</p>{duration > 0 ? <><div className="mt-3 h-1 overflow-hidden rounded-full bg-hairline"><div className="h-full rounded-full bg-primary transition-[width] duration-1000" style={{ width: `${Math.min(100, (position / duration) * 100)}%` }} /></div><div className="mt-1.5 flex justify-between text-[9px] tabular-nums text-muted-foreground"><span>{formatTime(position)}</span><span>{formatTime(duration)}</span></div></> : null}</div>
      <span className="flex h-6 items-end gap-[2px]" aria-hidden>{[2,4,3,5].map((height,index)=><span key={index} className={cn("w-[2px] rounded-full bg-presence-online", playing && "animate-listening-bar")} style={{height:`${height * 3}px`,animationDelay:`${index * 100}ms`}} />)}</span>
    </div>
  </section>;

  return <section className="overflow-hidden rounded-lg border border-primary/35 bg-surface shadow-lift">
    <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
      <div className="flex items-center gap-2"><span className="relative flex size-2"><span className={cn("absolute inline-flex size-full rounded-full bg-presence-online opacity-70", playing && "animate-ping")} /><span className="relative inline-flex size-2 rounded-full bg-presence-online" /></span><p className="text-[11px] font-bold uppercase text-presence-online">Listening to Cadence</p></div>
      <div className="flex items-end gap-[2px]" aria-hidden>{[0, 1, 2, 3].map((bar) => <span key={bar} className={cn("w-[2px] rounded-full bg-primary", playing && "animate-pulse", bar % 2 ? "h-4" : "h-2.5")} />)}</div>
    </div>
    <div className="flex gap-3 p-4">
      {presence.track_image ? <img src={presence.track_image} alt="" className="size-16 shrink-0 rounded-md object-cover" /> : <span className="grid size-16 shrink-0 place-items-center rounded-md bg-surface-raised"><Music2 className="size-6 text-primary" /></span>}
      <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-bold">{presence.track_title}</p><p className="mt-1 truncate text-[12px] text-muted-foreground">by {presence.track_artist || "Unknown artist"}</p>{presence.track_album ? <p className="mt-0.5 truncate text-[11px] text-muted-foreground">on {presence.track_album}</p> : null}<div className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">{playing ? <Play className="size-3 fill-current" /> : <Pause className="size-3 fill-current" />}{playing ? "Playing now" : "Paused"}</div></div>
    </div>
    {duration > 0 ? <div className="px-4 pb-4"><progress value={Math.min(position, duration)} max={duration} aria-label={`${formatTime(position)} of ${formatTime(duration)}`} className="h-1 w-full accent-primary" /><div className="mt-1 flex justify-between text-[10px] tabular-nums text-muted-foreground"><span>{formatTime(position)}</span><span>{formatTime(duration)}</span></div></div> : null}
  </section>;
}