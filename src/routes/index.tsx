import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Play, Search } from "lucide-react";
import { getFeed } from "@/lib/music.functions";
import { madeForYou } from "@/lib/recommend";
import { usePrefs } from "@/lib/store";
import { usePlayer } from "@/lib/player";
import { Shelf } from "@/components/Shelf";
import { TrackRow } from "@/components/TrackRow";
import { BudCircles } from "@/components/BudCircles";
import { CadenceMark } from "@/components/CadenceMark";
import { featuredCustomTrack, DITH_FEATURE_END } from "@/lib/custom-music";
import { cn } from "@/lib/utils";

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

const HOME_FILTERS = ["For You", "Browse", "Playlists", "Radio"] as const;
type HomeFilter = (typeof HOME_FILTERS)[number];

function Home() {
  const navigate = useNavigate();
  const { prefs, ready } = usePrefs();
  const player = usePlayer();
  const feedFn = useServerFn(getFeed);
  const [filter, setFilter] = useState<HomeFilter>("For You");
  const [featured, setFeatured] = useState(() => featuredCustomTrack());

  useEffect(() => {
    const timer = window.setTimeout(
      () => setFeatured(featuredCustomTrack()),
      Math.max(0, DITH_FEATURE_END - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready && !prefs.onboarded) void navigate({ to: "/welcome" });
  }, [ready, prefs.onboarded, navigate]);

  const languages = prefs.languages.length ? prefs.languages : ["hindi", "english"];
  const recentArtists = [
    ...new Set(
      prefs.history
        .slice(0, 12)
        .flatMap((item) => item.artist.split(",").map((artist) => artist.trim()))
        .filter(Boolean),
    ),
  ].slice(0, 6);
  const savedArtists = [
    ...new Set(
      prefs.library
        .slice(0, 12)
        .flatMap((item) => item.artist.split(",").map((artist) => artist.trim()))
        .filter(Boolean),
    ),
  ].slice(0, 6);

  const { data, isLoading } = useQuery({
    queryKey: ["feed", languages, prefs.tags, recentArtists, savedArtists],
    queryFn: () => feedFn({ data: { languages, tags: prefs.tags, recentArtists, savedArtists } }),
    enabled: ready,
    staleTime: 1000 * 60 * 10,
  });

  const picks = useMemo(() => {
    const ranked = data ? madeForYou(data.sections, prefs) : [];
    return featured ? [featured, ...ranked.filter((t) => t.id !== featured.id)] : ranked;
  }, [data, prefs, featured]);

  const recentTracks = useMemo(
    () => prefs.history.slice(0, 12).map((h) => h.track).filter(Boolean),
    [prefs.history],
  );

  const featuredCards = useMemo(() => {
    const firstSection = data?.sections[0]?.tracks ?? [];
    const merged = [...picks.slice(0, 4), ...firstSection].filter(
      (t, i, arr) => arr.findIndex((x) => x.id === t.id) === i,
    );
    return merged.slice(0, 8);
  }, [data, picks]);

  const visibleSections = useMemo(() => {
    const sections = data?.sections ?? [];
    if (filter === "Browse") return sections.slice(1);
    if (filter === "Playlists") return sections.slice(2);
    if (filter === "Radio") return [...sections].reverse();
    return sections;
  }, [data?.sections, filter]);

  return (
    <div className="screen-home min-h-screen">
      <main className="page app-frame relative z-10 px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {/* Top bar: Waveform C logo + wordmark left; Search + Profile/Buds right */}
        <header className="flex items-center justify-between gap-3">
          <CadenceMark />
          <div className="flex items-center gap-2">
            <Link
              to="/search"
              aria-label="Search"
              className="grid size-11 place-items-center rounded-full border border-white/15 bg-black/15 text-foreground transition-colors hover:bg-black/25"
            >
              <Search className="size-5" aria-hidden />
            </Link>
            <BudCircles />
          </div>
        </header>

        {/* Filter chips */}
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
          {HOME_FILTERS.map((item) => {
            const active = filter === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                aria-pressed={active}
                className={cn(
                  "min-h-9 shrink-0 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-white/15 bg-black/15 text-foreground/85 hover:bg-black/25",
                )}
              >
                {item}
              </button>
            );
          })}
        </div>

        {isLoading ? <Skeletons /> : null}

        {/* Featured artwork carousel */}
        {featuredCards.length ? (
          <section className="mt-5" aria-label="Featured">
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-1">
              {featuredCards.map((track, idx) => (
                <div
                  key={track.id}
                  className="group relative h-[14.25rem] w-[17.5rem] shrink-0 snap-start overflow-hidden rounded-[20px] border border-white/10 bg-[#202B3A] shadow-lift"
                >
                  <img
                    src={track.image}
                    alt={track.title}
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111B2A]/95 via-[#111B2A]/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-bold text-[#F4F6FA]">{track.title}</p>
                      <p className="mt-0.5 truncate text-[12.5px] text-[#C0CAD8]">{track.artist}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => player.playQueue(featuredCards, idx)}
                      aria-label={`Play ${track.title}`}
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--control-pale)] text-[#111B2A] shadow-md transition-transform active:scale-95"
                    >
                      <Play className="size-4 fill-current" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Recently Played horizontal row */}
        {recentTracks.length ? (
          <section className="mt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[17px] font-semibold text-foreground">Recently Played</h2>
              <Link
                to="/library"
                className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-[#C0CAD8] hover:text-foreground"
              >
                See All <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1">
              {recentTracks.map((track, idx) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => player.playQueue(recentTracks, idx)}
                  className="w-[5.75rem] shrink-0 text-left"
                >
                  <img
                    src={track.image}
                    alt={track.title}
                    width={184}
                    height={184}
                    className="size-[5.75rem] rounded-2xl border border-white/10 object-cover"
                  />
                  <p className="mt-2 truncate text-[12.5px] font-medium text-foreground">{track.title}</p>
                  <p className="truncate text-[11px] text-[#C0CAD8]">{track.artist}</p>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Made For You */}
        {picks.length ? (
          <section className="mt-6 overflow-hidden rounded-[20px] border border-[#526176]/50 bg-[#202B3A]/90">
            <div className="flex items-center justify-between gap-4 p-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="grid shrink-0 grid-cols-2 gap-0.5 overflow-hidden rounded-xl">
                  {picks.slice(0, 4).map((t) => (
                    <img key={t.id} src={t.image} alt="" width={80} height={80} className="size-8 object-cover" />
                  ))}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-soft)]">
                    Made For You
                  </p>
                  <p className="mt-0.5 truncate text-[16px] font-semibold text-foreground">Your daily cadence</p>
                  <p className="text-[12px] text-muted-foreground">{picks.length} songs</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => player.playQueue(picks, 0)}
                aria-label="Play your daily mix"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
              >
                <Play className="size-4 fill-current" />
              </button>
            </div>
            <ul className="border-t border-white/10 px-4 pb-2">
              {picks.slice(0, 4).map((track, i) => (
                <li key={track.id}>
                  <TrackRow track={track} index={i} onPlay={() => player.playQueue(picks, i)} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="lg:grid lg:grid-cols-2 lg:gap-x-10">
          {visibleSections.map((section, i) => (
            <div key={section.key} className={i < 2 ? "lg:col-span-2" : ""}>
              <Shelf section={section} size={i === 0 ? "lg" : "md"} />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

function Skeletons() {
  return (
    <div className="mt-6 space-y-6" aria-hidden>
      <div className="h-[14.25rem] w-[17.5rem] rounded-[20px] bg-white/10" />
      <div className="flex gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-[5.75rem] shrink-0">
            <div className="size-[5.75rem] rounded-2xl bg-white/10" />
            <div className="mt-2 h-3 w-3/4 rounded bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
