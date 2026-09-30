import type { Section, Track } from "@/lib/music";
import { usePlayer } from "@/lib/player";
import { cn } from "@/lib/utils";

export function Shelf({ section, size = "md" }: { section: Section; size?: "md" | "lg" }) {
  const { playQueue, current } = usePlayer();
  if (!section.tracks.length) return null;

  return (
    <section className="mt-9">
      <header className="mb-3.5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[22px] leading-none">{section.title}</h2>
          {section.subtitle ? (
            <p className="mt-1.5 text-[12.5px] text-muted-foreground">{section.subtitle}</p>
          ) : null}
        </div>
      </header>

      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-5">
        {section.tracks.map((track, i) => (
          <Card
            key={track.id}
            track={track}
            size={size}
            active={current?.id === track.id}
            onPlay={() => playQueue(section.tracks, i)}
          />
        ))}
      </div>
    </section>
  );
}

function Card({
  track,
  size,
  active,
  onPlay,
}: {
  track: Track;
  size: "md" | "lg";
  active: boolean;
  onPlay: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className={cn("shrink-0 snap-start text-left md:w-full", size === "lg" ? "w-44" : "w-[8.5rem]")}
    >
      <div
        className={cn(
          "overflow-hidden rounded-xl border bg-surface",
          active ? "border-primary/60" : "border-hairline",
        )}
      >
        <img
          src={track.image}
          alt={`${track.title} cover art`}
          loading="lazy"
          width={352}
          height={352}
          className="aspect-square size-full object-cover"
        />
      </div>
      <p
        className={cn(
          "mt-2.5 truncate text-[13.5px] font-medium",
          active ? "text-primary" : "text-foreground",
        )}
      >
        {track.title}
      </p>
      <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{track.artist}</p>
    </button>
  );
}
