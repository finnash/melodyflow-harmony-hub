import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getFeed } from "@/lib/music.functions";
import { madeForYou } from "@/lib/recommend";
import { usePrefs } from "@/lib/store";
import { usePlayer } from "@/lib/player";
import { Shelf } from "@/components/Shelf";
import { TrackRow } from "@/components/TrackRow";
import { Play } from "lucide-react";
import { BudCircles } from "@/components/BudCircles";
import { featuredCustomTrack, DITH_FEATURE_END } from "@/lib/custom-music";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cadence — latest Bollywood & Hollywood music, free" },
      {
        name: "description",
        content:
          "Cadence streams the latest Bollywood and Hollywood releases in full, with 8D sound, shorts and a feed that learns your taste. No ads.",
      },
      { property: "og:title", content: "Cadence — your music, beautifully played" },
      {
        property: "og:description",
        content: "Latest Bollywood and Hollywood tracks, full length, ad free, with 8D audio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const { prefs, ready } = usePrefs();
  const player = usePlayer();
  const feedFn = useServerFn(getFeed);
  const [featured, setFeatured] = useState(() => featuredCustomTrack());
  useEffect(() => {
    const timer = window.setTimeout(() => setFeatured(featuredCustomTrack()), Math.max(0, DITH_FEATURE_END - Date.now()));
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready && !prefs.onboarded) void navigate({ to: "/welcome" });
  }, [ready, prefs.onboarded, navigate]);

  const languages = prefs.languages.length ? prefs.languages : ["hindi", "english"];
  const recentArtists = [...new Set(prefs.history.slice(0, 12).flatMap((item) => item.artist.split(",").map((artist) => artist.trim())).filter(Boolean))].slice(0, 6);
  const savedArtists = [...new Set(prefs.library.slice(0, 12).flatMap((item) => item.artist.split(",").map((artist) => artist.trim())).filter(Boolean))].slice(0, 6);

  const { data, isLoading } = useQuery({
    queryKey: ["feed", languages, prefs.tags, recentArtists, savedArtists],
    queryFn: () => feedFn({ data: { languages, tags: prefs.tags, recentArtists, savedArtists } }),
    enabled: ready,
    staleTime: 1000 * 60 * 10,
  });

  const picks = useMemo(
    () => {
      const ranked = data ? madeForYou(data.sections, prefs) : [];
      return featured ? [featured, ...ranked.filter((t) => t.id !== featured.id)] : ranked;
    },
    [data, prefs, featured],
  );

  const greeting = prefs.name ? `Good to see you, ${prefs.name}` : "Good to see you";

  return (
    <main className="page app-frame relative z-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header className="flex items-end justify-between gap-3">
        <div className="min-w-0"><p className="eyebrow break-words">{greeting}</p>
        <h1 className="mt-2 text-[30px] leading-none">Today</h1></div>
        <BudCircles />
      </header>

      {isLoading ? <Skeletons /> : null}

      {picks.length ? (
        <section className="mt-8 overflow-hidden rounded-2xl border border-hairline bg-surface">
          <div className="flex items-center gap-4 p-4">
            <div className="grid grid-cols-2 gap-0.5 overflow-hidden rounded-lg">
              {picks.slice(0, 4).map((t) => (
                <img key={t.id} src={t.image} alt="" width={80} height={80} className="size-9 object-cover" />
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Made for you</p>
              <p className="mt-1 truncate text-[16px] font-medium">Your daily cadence</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">{picks.length} songs</p>
            </div>
            <button
              type="button"
              onClick={() => player.playQueue(picks, 0)}
              aria-label="Play your daily mix"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
            >
              <Play className="size-4" />
            </button>
          </div>
          <ul className="border-t border-hairline px-4 pb-2">
            {picks.slice(0, 4).map((track, i) => (
              <li key={track.id}>
                <TrackRow track={track} index={i} onPlay={() => player.playQueue(picks, i)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-10">
        {data?.sections.map((section, i) => (
          <div key={section.key} className={i < 2 ? "lg:col-span-2" : ""}><Shelf section={section} size={i === 0 ? "lg" : "md"} /></div>
        ))}
      </div>
    </main>
  );
}

function Skeletons() {
  return (
    <div className="mt-8 space-y-8" aria-hidden>
      {[0, 1].map((row) => (
        <div key={row}>
          <div className="h-5 w-40 rounded bg-surface-raised" />
          <div className="mt-4 flex gap-3.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-[8.5rem] shrink-0">
                <div className="aspect-square rounded-xl bg-surface-raised" />
                <div className="mt-2.5 h-3 w-3/4 rounded bg-surface-raised" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
