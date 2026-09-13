import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef } from "react";
import { Heart, Pause, Play, Volume2 } from "lucide-react";
import { getShorts } from "@/lib/music.functions";
import { usePlayer } from "@/lib/player";
import { toggleLibrary, usePrefs } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/shorts")({
  head: () => ({
    meta: [
      { title: "Shorts — discover new songs by scrolling | Cadence" },
      {
        name: "description",
        content:
          "Scroll a vertical feed of brand new songs on Cadence. Each swipe starts a fresh track, save the ones you love.",
      },
      { property: "og:title", content: "Cadence Shorts — swipe to find new music" },
      { property: "og:description", content: "A vertical feed of new songs that plays as you scroll." },
    ],
  }),
  component: ShortsPage,
});

function ShortsPage() {
  const { prefs, ready } = usePrefs();
  const player = usePlayer();
  const shortsFn = useServerFn(getShorts);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const languages = prefs.languages.length ? prefs.languages : ["hindi", "english"];

  const { data } = useQuery({
    queryKey: ["shorts", languages, prefs.tags],
    queryFn: () => shortsFn({ data: { languages, tags: prefs.tags } }),
    enabled: ready,
    staleTime: 1000 * 60 * 15,
  });

  // Play whichever card is centred in the viewport.
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !data?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting && e.intersectionRatio > 0.7);
        if (!visible) return;
        const index = Number((visible.target as HTMLElement).dataset['index'] ?? 0);
        const track = data[index];
        if (track && track.id !== player.current?.id) player.playQueue(data, index);
      },
      { root, threshold: [0.7] },
    );
    root.querySelectorAll("[data-index]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [data, player]);

  return (
    <main className="fixed inset-0 bg-background">
      <div
        ref={containerRef}
        className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto"
        style={{ paddingBottom: 0 }}
      >
        {!data?.length ? (
          <div className="grid h-full place-items-center px-8 text-center">
            <p className="text-[15px] text-muted-foreground">Loading fresh songs…</p>
          </div>
        ) : null}

        {data?.map((track, i) => {
          const saved = prefs.library.some((t) => t.id === track.id);
          const active = player.current?.id === track.id;
          return (
            <section
              key={track.id}
              data-index={i}
              className="relative flex h-full snap-start flex-col justify-end overflow-hidden"
              style={{ height: "100dvh" }}
            >
              <img
                src={track.image}
                alt=""
                className="absolute inset-0 size-full scale-110 object-cover opacity-35 blur-xl"
                aria-hidden
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" aria-hidden />

              <div className="relative flex flex-1 items-center justify-center px-10 pt-[max(3rem,env(safe-area-inset-top))]">
                <img
                  src={track.image}
                  alt={`${track.title} cover art`}
                  width={640}
                  height={640}
                  className={cn(
                    "aspect-square w-full max-w-[16rem] rounded-2xl border border-hairline object-cover shadow-lift transition-transform duration-500",
                    active && player.playing ? "scale-100" : "scale-95",
                  )}
                />
              </div>

              <div className="relative px-6 pb-[calc(10.5rem+env(safe-area-inset-bottom))]">
                <p className="eyebrow flex items-center gap-1.5">
                  <Volume2 className="size-3.5" aria-hidden /> New · {track.year || "2026"}
                </p>
                <h2 className="mt-2 text-[26px] leading-tight">{track.title}</h2>
                <p className="mt-1.5 text-[14px] text-muted-foreground">{track.artist}</p>

                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => (active ? player.toggle() : player.playQueue(data, i))}
                    className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-[14px] font-semibold text-primary-foreground"
                  >
                    {active && player.playing ? (
                      <>
                        <Pause className="size-4" aria-hidden /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="size-4" aria-hidden /> Play
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLibrary(track)}
                    aria-label={saved ? "Remove from library" : "Save to library"}
                    className="grid size-12 place-items-center rounded-full border border-hairline"
                  >
                    <Heart className={cn("size-4", saved && "fill-primary text-primary")} aria-hidden />
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
