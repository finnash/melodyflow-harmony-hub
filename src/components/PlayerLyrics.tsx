import { useEffect, useMemo, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, ChevronDown, Mic2, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { activeLyricIndex, type LyricLine } from "@/lib/lyrics";
import { cn } from "@/lib/utils";

type LyricsProps = {
  lines: LyricLine[];
  plain: string;
  message: string;
  position: number;
  onSeek: (seconds: number) => void;
};

export function CurrentLyric({ lines, position }: Pick<LyricsProps, "lines" | "position">) {
  const active = activeLyricIndex(lines, position);
  const line = lines[active];
  if (!lines.length) return null;
  return (
    <div className="player-current-lyric" aria-label="Current lyric">
      <Mic2 className="size-3.5 shrink-0 text-primary" aria-hidden />
      <p key={active} className="player-line-enter line-clamp-2 text-[13px] font-semibold leading-5 text-foreground/90">
        {line?.text ?? "♪"}
      </p>
    </div>
  );
}

export function PlayerLyrics(props: LyricsProps & { title: string; artist: string; open: boolean; onOpenChange: (open: boolean) => void; playing: boolean; onToggle: () => void; compactPill?: boolean }) {
  const { lines, plain, message, position, title, artist, open, onOpenChange, compactPill } = props;
  const active = activeLyricIndex(lines, position);
  const start = Math.max(0, active - 1);
  const preview = lines.slice(start, start + 3);
  const available = lines.length > 0 || !!plain;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {compactPill ? (
        <Dialog.Trigger asChild>
          <button
            type="button"
            disabled={!available}
            aria-label="Open full lyrics"
            className="flex h-11 w-full cursor-pointer items-center justify-between rounded-[18px] border border-white/15 bg-white/10 px-4 text-left backdrop-blur-md transition-all hover:bg-white/15 active:scale-[0.985] disabled:opacity-50"
          >
            <span className="flex items-center gap-2 text-[13px] font-semibold text-white">
              <Mic2 className="size-4" style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }} />
              Lyrics
            </span>
            <span className="grid size-7 place-items-center rounded-full bg-white/10 text-white/90">
              <ArrowUpRight className="size-3.5" />
            </span>
          </button>
        </Dialog.Trigger>
      ) : (
      <section className="player-lyrics-preview" aria-label="Lyrics preview">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-primary"><Mic2 className="size-4" /><h2 className="font-sans text-[15px] font-bold">Lyrics</h2></div>
          <Dialog.Trigger asChild>
            <Button variant="ghost" size="icon" disabled={!available} aria-label="Open full lyrics" title="Open full lyrics" className="size-9 rounded-full border border-hairline text-foreground"><ArrowUpRight /></Button>
          </Dialog.Trigger>
        </div>
        <div className="player-preview-lines mt-5">
          {preview.length ? preview.map((line, index) => (
            <Button key={`${line.time}-${start + index}`} variant="ghost" onClick={() => props.onSeek(line.time)} aria-current={start + index === active ? "true" : undefined} className={cn("player-preview-line h-auto w-full justify-start whitespace-normal rounded-none px-0 py-2 text-left text-[21px] font-bold leading-[1.45] hover:bg-transparent", start + index === active ? "text-foreground" : "text-muted-foreground/70")}>
              {line.text}
            </Button>
          )) : <p className="line-clamp-4 whitespace-pre-line text-[18px] font-semibold leading-8 text-foreground/90">{plain || message}</p>}
        </div>
        {available ? <Dialog.Trigger asChild><Button variant="secondary" className="mt-5 rounded-full px-5 text-xs font-semibold">Full lyrics <ArrowUpRight /></Button></Dialog.Trigger> : null}
      </section>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-background/90 backdrop-blur-xl" />
        <Dialog.Content aria-describedby={undefined} className="player-full-lyrics fixed inset-0 z-[61] flex flex-col bg-background outline-none">
          <header className="mx-auto flex w-full max-w-3xl shrink-0 items-center gap-4 px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] md:px-8">
            <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close full lyrics" title="Back to player" className="size-11 shrink-0 rounded-full border border-hairline"><ChevronDown className="size-5" /></Button></Dialog.Close>
            <div className="min-w-0"><Dialog.Title className="truncate font-sans text-[16px] font-bold">{title}</Dialog.Title><p className="mt-1 truncate text-[12px] text-muted-foreground">{artist}</p></div>
            <Button variant="default" size="icon" onClick={props.onToggle} aria-label={props.playing ? "Pause song" : "Play song"} title={props.playing ? "Pause" : "Play"} className="ml-auto size-11 shrink-0 rounded-full">{props.playing ? <Pause /> : <Play />}</Button>
          </header>
          <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col"><KineticLyrics {...props} /></div>
          <div className="shrink-0 border-t border-hairline px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-center text-[11px] font-medium text-muted-foreground">{lines.length ? "Lyrics · Synced" : "Lyrics"}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function KineticLyrics({ lines, plain, message, position, onSeek }: LyricsProps) {
  const active = useMemo(() => activeLyricIndex(lines, position), [lines, position]);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrollerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const line = lineRefs.current[Math.max(0, active)];
    if (!scroller || !line) return;
    const center = line.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop + line.getBoundingClientRect().height / 2;
    scroller.scrollTo({ top: Math.max(0, center - scroller.clientHeight / 2), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [active, lines]);

  if (!lines.length) return <section className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-6 py-8"><p className="whitespace-pre-line text-[24px] font-bold leading-[1.6]">{plain || message}</p></section>;
  return (
    <section ref={scrollerRef} className="player-lyric-scroller no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 md:px-8" aria-label="Time-synced lyrics">
      <div className="h-[40%]" aria-hidden />
      {lines.map((line, index) => <Button key={`${line.time}-${index}`} ref={(node) => { lineRefs.current[index] = node; }} variant="ghost" onClick={() => onSeek(line.time)} aria-current={index === active ? "true" : undefined} className={cn("h-auto w-full justify-start whitespace-normal rounded-none px-0 py-4 text-left font-sans text-[28px] font-bold leading-[1.45] transition-[color,opacity] duration-300 hover:bg-transparent md:text-[36px]", index === active ? "text-primary opacity-100" : Math.abs(index - active) <= 1 ? "text-foreground opacity-65" : "text-foreground opacity-35 hover:opacity-80")}>{line.text}</Button>)}
      <div className="h-[40%]" aria-hidden />
    </section>
  );
}