import { Heart, Play } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { Track } from "@/lib/music";
import { formatTime } from "@/lib/music";
import { toggleLibrary, usePrefs } from "@/lib/store";
import { usePlayer } from "@/lib/player";
import { cn } from "@/lib/utils";
import { ShareSongDialog } from "@/components/ShareSongDialog";
import { Button } from "@/components/ui/button";

export function TrackRow({
  track,
  onPlay,
  index,
}: {
  track: Track;
  onPlay: () => void;
  index?: number;
}) {
  const { prefs } = usePrefs();
  const { current, playing } = usePlayer();
  const saved = prefs.library.some((t) => t.id === track.id);
  const active = current?.id === track.id;

  return (
    <div className="flex min-w-0 items-center gap-3 py-2">
      <Button variant="ghost"
        type="button"
        onClick={onPlay}
        className="group relative size-13 shrink-0 overflow-hidden rounded-lg border border-hairline bg-surface p-0"
        aria-label={`Play ${track.title}`}
      >
        <img
          src={track.image}
          alt=""
          loading="lazy"
          width={112}
          height={112}
          className="size-full object-cover"
        />
        <span
          className={cn(
            "absolute inset-0 grid place-items-center bg-background/55 opacity-0 transition-opacity",
            active && "opacity-100",
          )}
        >
          {active && playing ? (
            <span className="flex items-end gap-[2px]" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-[2px] animate-pulse rounded-full bg-primary"
                  style={{ height: `${8 + i * 4}px`, animationDelay: `${i * 140}ms` }}
                />
              ))}
            </span>
          ) : (
            <Play className="size-4 text-primary" aria-hidden />
          )}
        </span>
      </Button>
      <div className="min-w-0 flex-1">
      <Button variant="ghost" type="button" onClick={onPlay} className="block h-auto w-full min-w-0 overflow-hidden rounded-none p-0 text-left hover:bg-transparent">
        <p
          className={cn(
            "truncate text-[15px] leading-tight font-medium",
            active ? "text-primary" : "text-foreground",
          )}
        >
          {typeof index === "number" ? (
            <span className="mr-2 tabular-nums text-muted-foreground">{index + 1}</span>
          ) : null}
          {track.title}
        </p>
      </Button>
        <p className="mt-1 truncate text-[13px] text-muted-foreground">
          {track.artists?.length
            ? track.artists.map((a, i) => (
                <span key={a.id}>
                  {i ? ", " : ""}
                  <Link to="/artist/$artistId" params={{ artistId: a.id }} className="hover:text-foreground hover:underline">
                    {a.name}
                  </Link>
                </span>
              ))
            : track.artist}
          {track.duration ? ` · ${formatTime(track.duration)}` : ""}
        </p>
      </div>

      <ShareSongDialog track={track} />

      <Button variant="ghost"
        type="button"
        onClick={() => toggleLibrary(track)}
        aria-label={saved ? "Remove from library" : "Save to library"}
        className="grid size-9 shrink-0 place-items-center rounded-full border border-hairline text-muted-foreground transition-colors active:bg-surface-raised"
      >
        <Heart className={cn("size-4", saved && "fill-primary text-primary")} aria-hidden />
      </Button>
    </div>
  );
}
