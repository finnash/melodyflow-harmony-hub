import { createFileRoute, Link, useNavigate, type SearchSchemaInput } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  Heart,
  ListPlus,
  Music2,
  Play,
  Plus,
  Search as SearchIcon,
  Shuffle,
  X,
} from "lucide-react";
import {
  getAlbumTracks,
  getExploreCharts,
  getPlaylistTracks,
  searchTracks,
  type ExploreChartEntry,
  type ExploreChartId,
} from "@/lib/music.functions";
import type { Track } from "@/lib/music";
import { usePlayer } from "@/lib/player";
import {
  createCustomPlaylist,
  toggleLibrary,
  toggleTrackInPlaylist,
  usePrefs,
} from "@/lib/store";
import { YouTubePlayback } from "@/components/YouTubePlayback";

const VALID_CHARTS: ExploreChartId[] = ["global", "us", "uk", "viral", "japan"];

const exploreChartsOptions = (languages: string[], tags: string[], seedArtists: string[]) =>
  queryOptions({
    queryKey: ["explore-charts", languages, tags, seedArtists],
    queryFn: () => getExploreCharts({ data: { languages, tags, seedArtists } }),
    staleTime: 1000 * 60 * 15,
  });

export const Route = createFileRoute("/search")({
  validateSearch: (search: { q?: unknown; chart?: unknown } & SearchSchemaInput) => {
    const rawChart = typeof search.chart === "string" ? search.chart : undefined;
    const chart: ExploreChartId | undefined = VALID_CHARTS.includes(rawChart as ExploreChartId)
      ? (rawChart as ExploreChartId)
      : rawChart === "india"
        ? "global"
        : undefined;
    return {
      q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
      chart,
    };
  },
  head: () => ({
    meta: [
      { title: "Explore — Cadence" },
      {
        name: "description",
        content: "Explore global charts, regional hits, verified artists, and personalized mood stations on Cadence.",
      },
      { property: "og:title", content: "Explore — Cadence" },
      { property: "og:description", content: "Global charts, regional hits & artists on Cadence." },
    ],
  }),
  component: ExplorePage,
});

const TOP_CHART_STYLES: Record<
  "global" | "us" | "uk" | "viral",
  { gradient: string; eyebrow: string; title: string }
> = {
  global: {
    gradient: "from-[#2751A3] via-[#1C3A75] to-[#122449]",
    eyebrow: "World Chart · Global",
    title: "Top 50 Global",
  },
  us: {
    gradient: "from-[#732853] via-[#4D1B3B] to-[#281228]",
    eyebrow: "Regional Chart · US",
    title: "Top 50 US",
  },
  uk: {
    gradient: "from-[#255F4D] via-[#194338] to-[#102624]",
    eyebrow: "Regional Chart · UK",
    title: "Top 50 UK",
  },
  viral: {
    gradient: "from-[#573090] via-[#3A2266] to-[#20163B]",
    eyebrow: "Trending Fast · Global",
    title: "Viral 50 World",
  },
};

const MOOD_GRADIENTS: Record<string, string> = {
  "late-night-drive": "from-[#1B2235] via-[#131929] to-[#0C101B]",
  "dream-state": "from-[#826397] via-[#513D65] to-[#2E233F]",
  "morning-focus": "from-[#67786D] via-[#414F47] to-[#232D2B]",
  "horizon-mix": "from-[#4E7AB7] via-[#335586] to-[#1E3152]",
};

function DeltaLabel({ delta }: { delta: number | "new" }) {
  if (delta === "new") {
    return (
      <span
        className="mt-0.5 block text-[9.5px] font-bold tracking-tight"
        style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
      >
        NEW
      </span>
    );
  }
  if (delta === 0) {
    return <span className="mt-0.5 block text-[10px] font-medium text-white/40">—</span>;
  }
  if (delta > 0) {
    return <span className="mt-0.5 block text-[9.5px] font-semibold text-emerald-400">↗{delta}</span>;
  }
  return <span className="mt-0.5 block text-[9.5px] font-semibold text-rose-400">↘{Math.abs(delta)}</span>;
}

function ExplorePage() {
  const { q, chart } = Route.useSearch();
  const navigate = useNavigate();
  const player = usePlayer();
  const { prefs, ready } = usePrefs();

  const [term, setTerm] = useState(q);
  const [regionTab, setRegionTab] = useState<ExploreChartId>("global");
  const [page, setPage] = useState(0);
  const [extraTracks, setExtraTracks] = useState<Track[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingCollectionId, setLoadingCollectionId] = useState<string | null>(null);
  const [pickerTrack, setPickerTrack] = useState<Track | null>(null);
  const [quickPlName, setQuickPlName] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const searchFn = useServerFn(searchTracks);
  const albumTracksFn = useServerFn(getAlbumTracks);
  const playlistTracksFn = useServerFn(getPlaylistTracks);

  const languages = prefs.languages.length ? prefs.languages : ["english", "hindi"];
  const seedArtists = useMemo(() => {
    const names = new Set<string>();
    for (const h of prefs.history.slice(0, 6)) {
      const lead = h.track?.artist?.split(",")[0]?.trim();
      if (lead) names.add(lead);
    }
    return [...names].slice(0, 4);
  }, [prefs.history]);

  const { data: explore, isLoading: exploreLoading } = useQuery({
    ...exploreChartsOptions(languages, prefs.tags ?? [], seedArtists),
    enabled: ready || typeof window !== "undefined",
  });

  useEffect(() => {
    if (chart) setRegionTab(chart);
  }, [chart]);

  useEffect(() => {
    if (term.trim() === q) return;
    const id = setTimeout(() => {
      void navigate({
        to: "/search",
        search: { q: term.trim(), chart: undefined },
        replace: true,
      });
    }, 320);
    return () => clearTimeout(id);
  }, [term, q, navigate]);

  useEffect(() => {
    setTerm(q);
    setPage(0);
    setExtraTracks([]);
  }, [q]);

  const {
    data: searchData,
    isFetching: searching,
    isError: searchError,
    refetch: retrySearch,
  } = useQuery({
    queryKey: ["search", q],
    queryFn: () => searchFn({ data: { q, page: 0 } }),
    enabled: q.length > 1,
    staleTime: 1000 * 60 * 5,
  });

  const combinedSearchTracks = searchData ? [...searchData.tracks, ...extraTracks] : extraTracks;
  const likedSet = useMemo(() => new Set((prefs.library ?? []).map((t) => t.id)), [prefs.library]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2100);
  };

  const openQuery = (query: string) => {
    setTerm(query);
    void navigate({ to: "/search", search: { q: query, chart: undefined } });
  };

  const openFullChart = (chartId: ExploreChartId) => {
    setRegionTab(chartId);
    void navigate({ to: "/search", search: { q: "", chart: chartId } });
  };

  const closeFullChart = () => {
    void navigate({ to: "/search", search: { q: "", chart: undefined } });
  };

  const handleLoadMore = async () => {
    if (!q || loadingMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const nextRes = await searchFn({ data: { q, page: nextPage } });
      setPage(nextPage);
      setExtraTracks((prev) => {
        const seen = new Set([...(searchData?.tracks ?? []).map((t) => t.id), ...prev.map((t) => t.id)]);
        return [...prev, ...nextRes.tracks.filter((t) => !seen.has(t.id))];
      });
    } finally {
      setLoadingMore(false);
    }
  };

  const handlePlayCollection = async (id: string, type: "album" | "playlist") => {
    if (loadingCollectionId) return;
    setLoadingCollectionId(id);
    try {
      const tracks =
        type === "album"
          ? await albumTracksFn({ data: { id } })
          : await playlistTracksFn({ data: { id } });
      if (tracks.length) {
        player.playQueue(tracks, 0);
      }
    } finally {
      setLoadingCollectionId(null);
    }
  };

  const handleTrackChevron = (track: Track, queueTracks: Track[], idx: number) => {
    const artistId = track.artistId || track.artists?.[0]?.id;
    if (artistId && /^\d+$/.test(artistId)) {
      void navigate({ to: "/artist/$artistId", params: { artistId } });
      return;
    }
    player.playQueue(queueTracks, idx);
  };

  const activeRegionChart = explore?.charts[regionTab];
  const activeRegionTracks = useMemo(
    () => activeRegionChart?.entries.map((e) => e.track) ?? [],
    [activeRegionChart],
  );
  const fullChartData = chart ? explore?.charts[chart] : undefined;
  const fullChartTracks = useMemo(
    () => fullChartData?.entries.map((e) => e.track) ?? [],
    [fullChartData],
  );

  const renderChartRow = (entry: ExploreChartEntry, queueTracks: Track[], idx: number) => {
    const { track, rank, delta, playsLabel } = entry;
    const isLiked = likedSet.has(track.id);
    const isCurrent = player.current?.id === track.id;

    return (
      <div
        key={`${track.id}-${rank}`}
        className={`flex items-center gap-2.5 rounded-[12px] py-1 pr-0.5 transition-colors ${
          isCurrent ? "bg-white/10" : ""
        }`}
      >
        {/* Rank + Delta */}
        <div className="w-6 shrink-0 text-center leading-tight">
          <span className="block text-[12px] font-bold text-white tabular-nums">
            {String(rank).padStart(2, "0")}
          </span>
          <DeltaLabel delta={delta} />
        </div>

        {/* Cover + Song & Artist (click plays song) */}
        <button
          type="button"
          onClick={() => player.playQueue(queueTracks, idx)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left active:scale-[0.985]"
        >
          <img
            src={track.image}
            alt={track.title}
            loading="lazy"
            className="h-[42px] w-[42px] shrink-0 rounded-[8px] object-cover ring-1 ring-white/10"
          />
          <div className="min-w-0 flex-1">
            <p
              className="truncate text-[13px] font-semibold leading-tight"
              style={{
                color: isCurrent ? "var(--cadence-accent-highlight, #7DA8F7)" : "#FFFFFF",
              }}
            >
              {track.title}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-white/60">
              {track.artist}
              {playsLabel ? ` · ${playsLabel}` : ""}
            </p>
          </div>
        </button>

        {/* Like + Add to Playlist + Chevron Profile/Open */}
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              toggleLibrary(track);
              showToast(isLiked ? `Removed "${track.title}" from Liked Songs` : `Added "${track.title}" to Liked Songs`);
            }}
            aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/65 transition-all hover:bg-white/10 hover:text-white active:scale-90"
          >
            <Heart
              className={`h-[15px] w-[15px] ${isLiked ? "fill-current" : ""}`}
              style={isLiked ? { color: "var(--cadence-accent-highlight, #7DA8F7)" } : undefined}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickPlName("");
              setPickerTrack(track);
            }}
            aria-label={`Add ${track.title} to playlist`}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/65 transition-all hover:bg-white/10 hover:text-white active:scale-90"
          >
            <ListPlus className="h-[15px] w-[15px]" />
          </button>

          <button
            type="button"
            onClick={() => handleTrackChevron(track, queueTracks, idx)}
            aria-label={`View artist or play ${track.title}`}
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white/50 transition-colors hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-white select-none">
      {/* Fixed app-themed background */}
      <div aria-hidden="true" className="screen-home pointer-events-none fixed inset-0 z-0" />

      {/* Top Header — NO Cadence logo/avatar as requested */}
      {chart && !q ? (
        <header
          className={`relative z-20 flex shrink-0 items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2.5 transition-all duration-200 ${
            isScrolled ? "border-b border-white/8 bg-black/22 backdrop-blur-md" : ""
          }`}
        >
          <button
            type="button"
            onClick={closeFullChart}
            aria-label="Back to Explore"
            className="-ml-1.5 flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-1 text-white/95 transition-all hover:bg-white/10 active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="text-[14px] font-semibold">Explore</span>
          </button>

          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-white/75">
            <Globe
              className="h-3.5 w-3.5"
              style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
            />
            <span>{fullChartData ? `${fullChartData.shortTitle} Chart` : "Global Chart"}</span>
          </div>
        </header>
      ) : (
        <header
          className={`relative z-20 shrink-0 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2.5 transition-all duration-200 ${
            isScrolled ? "border-b border-white/8 bg-black/22 backdrop-blur-md" : ""
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-display text-[22px] font-bold leading-none tracking-tight text-white">
                Explore
              </h1>
              <p className="mt-1 truncate text-[11.5px] text-white/65">
                Global charts, regional hits &amp; artists
              </p>
            </div>

            <button
              type="button"
              onClick={() => openFullChart("global")}
              className="mt-0.5 inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11.5px] font-semibold transition-opacity hover:opacity-85 active:scale-95"
              style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>World Top 50</span>
            </button>
          </div>

          {/* Explore Search Bar */}
          <div className="mt-3 flex items-center gap-2.5 rounded-[13px] border border-white/14 bg-white/[0.06] px-3.5 py-2.5 focus-within:border-white/30 focus-within:bg-white/[0.09]">
            <SearchIcon className="h-4 w-4 shrink-0 text-white/55" aria-hidden />
            <input
              ref={inputRef}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search songs, artists, albums, or chart..."
              aria-label="Search music"
              maxLength={80}
              autoComplete="off"
              type="search"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] text-white outline-none placeholder:text-white/45"
            />
            {term ? (
              <button
                type="button"
                onClick={() => {
                  openQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </header>
      )}

      {/* Toast Notification */}
      {toast ? (
        <div
          role="status"
          className="relative z-30 mx-4 mb-2 shrink-0 rounded-[11px] border border-white/15 bg-black/50 px-3 py-1.5 text-center text-[11.5px] font-medium text-white backdrop-blur-md"
        >
          {toast}
        </div>
      ) : null}

      {/* Scrollable Body */}
      <main
        onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 8)}
        className="no-scrollbar relative z-10 flex-1 space-y-4 overflow-y-auto px-4 pt-1 pb-[calc(8.75rem+env(safe-area-inset-bottom))]"
      >
        {q ? (
          /* ===================== SEARCH RESULTS VIEW ===================== */
          <div className="space-y-5 pt-1">
            {searching ? (
              <p role="status" className="py-4 text-[12.5px] text-white/65">
                Searching Cadence library…
              </p>
            ) : null}

            {searchError ? (
              <div role="alert" className="rounded-[14px] border border-white/12 bg-white/[0.06] p-4">
                <p className="text-[12.5px] text-white/75">Search is temporarily unavailable.</p>
                <button
                  type="button"
                  onClick={() => void retrySearch()}
                  className="mt-2.5 cursor-pointer rounded-full bg-white/14 px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-white/22"
                >
                  Try again
                </button>
              </div>
            ) : null}

            {q.length > 1 ? <YouTubePlayback query={q} /> : null}

            {searchData?.artists.length ? (
              <section>
                <p className="mb-2.5 text-[12px] font-semibold tracking-wider text-white/60 uppercase">
                  Artists
                </p>
                <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4">
                  {searchData.artists.map((a) => (
                    <Link
                      key={a.id}
                      to="/artist/$artistId"
                      params={{ artistId: a.id }}
                      className="w-[74px] shrink-0 text-center"
                    >
                      <img
                        src={a.image}
                        alt={a.name}
                        loading="lazy"
                        className="h-[74px] w-[74px] rounded-full object-cover ring-1 ring-white/15"
                      />
                      <p className="mt-1.5 line-clamp-2 text-[11.5px] font-medium leading-tight text-white">
                        {a.name}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {searchData?.originalMissing ? (
              <p className="rounded-[14px] border border-white/12 bg-white/[0.06] px-3.5 py-2.5 text-[12px] text-white/70">
                Original recording not available in catalogue yet. Showing closest covers &amp; versions.
              </p>
            ) : null}

            {searchData?.albums?.length ? (
              <section>
                <p className="mb-2.5 text-[12px] font-semibold tracking-wider text-white/60 uppercase">
                  Albums
                </p>
                <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
                  {searchData.albums.map((alb) => (
                    <button
                      key={alb.id}
                      type="button"
                      onClick={() => void handlePlayCollection(alb.id, "album")}
                      className="group w-28 shrink-0 cursor-pointer text-left"
                    >
                      <div className="relative h-28 w-28 overflow-hidden rounded-[13px] ring-1 ring-white/15">
                        <img
                          src={alb.image}
                          alt={alb.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                        <span className="absolute right-1.5 bottom-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white backdrop-blur-md">
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-[12px] font-semibold leading-tight text-white">
                        {alb.title}
                      </p>
                      <p className="truncate text-[10.5px] text-white/60">{alb.subtitle}</p>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {searchData?.playlists?.length ? (
              <section>
                <p className="mb-2.5 text-[12px] font-semibold tracking-wider text-white/60 uppercase">
                  Playlists
                </p>
                <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
                  {searchData.playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => void handlePlayCollection(pl.id, "playlist")}
                      className="group w-28 shrink-0 cursor-pointer text-left"
                    >
                      <div className="relative h-28 w-28 overflow-hidden rounded-[13px] ring-1 ring-white/15">
                        <img
                          src={pl.image}
                          alt={pl.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                        <span className="absolute right-1.5 bottom-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white backdrop-blur-md">
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-[12px] font-semibold leading-tight text-white">
                        {pl.title}
                      </p>
                      <p className="truncate text-[10.5px] text-white/60">{pl.subtitle}</p>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {combinedSearchTracks.length ? (
              <section>
                <p className="mb-2 text-[12px] font-semibold tracking-wider text-white/60 uppercase">
                  Songs
                </p>
                <div className="space-y-1.5 rounded-[16px] border border-white/10 bg-white/[0.05] p-2.5">
                  {combinedSearchTracks.map((track) => {
                    const isLiked = likedSet.has(track.id);
                    const isCurrent = player.current?.id === track.id;
                    return (
                      <div
                        key={track.id}
                        className={`flex items-center gap-2.5 rounded-[11px] p-1.5 ${
                          isCurrent ? "bg-white/12" : "hover:bg-white/[0.06]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => player.playFromSearch(track, q)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left active:scale-[0.985]"
                        >
                          <img
                            src={track.image}
                            alt={track.title}
                            loading="lazy"
                            className="h-10 w-10 shrink-0 rounded-[8px] object-cover ring-1 ring-white/10"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-[12.5px] font-semibold leading-tight"
                              style={{
                                color: isCurrent
                                  ? "var(--cadence-accent-highlight, #7DA8F7)"
                                  : "#FFFFFF",
                              }}
                            >
                              {track.title}
                            </p>
                            <p className="mt-0.5 truncate text-[10.5px] text-white/60">
                              {track.artist}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            toggleLibrary(track);
                            showToast(
                              isLiked
                                ? `Removed "${track.title}" from Liked Songs`
                                : `Added "${track.title}" to Liked Songs`,
                            );
                          }}
                          aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
                          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/65 hover:bg-white/10"
                        >
                          <Heart
                            className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`}
                            style={
                              isLiked
                                ? { color: "var(--cadence-accent-highlight, #7DA8F7)" }
                                : undefined
                            }
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setQuickPlName("");
                            setPickerTrack(track);
                          }}
                          aria-label={`Add ${track.title} to playlist`}
                          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/65 hover:bg-white/10"
                        >
                          <ListPlus className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {searchData?.hasMore ? (
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={() => void handleLoadMore()}
                      disabled={loadingMore}
                      className="cursor-pointer rounded-full border border-white/15 bg-white/10 px-5 py-2 text-[12px] font-semibold text-white transition-all hover:bg-white/18 disabled:opacity-50"
                    >
                      {loadingMore ? "Loading more songs…" : "Load more songs"}
                    </button>
                  </div>
                ) : null}
              </section>
            ) : null}

            {q.length > 1 &&
            !searching &&
            searchData &&
            !combinedSearchTracks.length &&
            !searchData.artists.length &&
            !searchData.albums?.length &&
            !searchData.playlists?.length ? (
              <p className="py-6 text-center text-[13px] text-white/60">
                No matches for “{q}”. Try an artist, song, or mood keyword.
              </p>
            ) : null}
          </div>
        ) : chart ? (
          /* ===================== FULL CHART SUB-VIEW (IMAGE 5) ===================== */
          <div className="space-y-3.5 pt-0.5">
            {fullChartData ? (
              <>
                {/* Chart Hero Card */}
                <div
                  className={`relative overflow-hidden rounded-[18px] border border-white/15 bg-gradient-to-br ${
                    chart === "us"
                      ? TOP_CHART_STYLES.us.gradient
                      : chart === "uk"
                        ? TOP_CHART_STYLES.uk.gradient
                        : chart === "viral"
                          ? TOP_CHART_STYLES.viral.gradient
                          : TOP_CHART_STYLES.global.gradient
                  } p-4 shadow-lg`}
                >
                  <p className="text-[11px] font-medium text-white/80">
                    {fullChartData.eyebrow} · Updated daily
                  </p>
                  <h2 className="font-display mt-1 text-[21px] font-bold leading-tight text-white">
                    {chart === "viral"
                      ? "Viral 50 — World"
                      : `Top 50 — ${fullChartData.shortTitle}`}
                  </h2>
                  <p className="mt-1.5 text-[12px] leading-snug text-white/75">
                    {fullChartData.description}
                  </p>

                  <div className="mt-4 flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={!fullChartData.entries.length}
                      onClick={() =>
                        player.playQueue(
                          fullChartData.entries.map((e) => e.track),
                          0,
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold transition-all active:scale-95 disabled:opacity-45"
                      style={{
                        backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                        color: "var(--cadence-accent-chip-text, #182338)",
                      }}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Play #1</span>
                    </button>

                    <button
                      type="button"
                      disabled={!fullChartData.entries.length}
                      onClick={() => {
                        const list = fullChartData.entries.map((e) => e.track);
                        for (let i = list.length - 1; i > 0; i--) {
                          const j = Math.floor(Math.random() * (i + 1));
                          [list[i], list[j]] = [list[j]!, list[i]!];
                        }
                        player.playQueue(list, 0);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/14 bg-white/12 px-4 py-2 text-[12px] font-semibold text-white transition-all hover:bg-white/20 active:scale-95 disabled:opacity-45"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Shuffle</span>
                    </button>
                  </div>
                </div>

                {/* Region Pills Row */}
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                  {(["global", "us", "uk", "japan", ...(chart === "viral" ? (["viral"] as const) : [])] as ExploreChartId[]).map(
                    (id) => {
                      const active = chart === id;
                      const label =
                        id === "global"
                          ? "Global"
                          : id === "us"
                            ? "US"
                            : id === "uk"
                              ? "UK"
                              : id === "japan"
                                ? "Japan"
                                : "Viral 50";
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => openFullChart(id)}
                          className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all active:scale-95 ${
                            active ? "" : "bg-white/10 text-white/85 hover:bg-white/16"
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                                  color: "var(--cadence-accent-chip-text, #182338)",
                                }
                              : undefined
                          }
                        >
                          {label}
                        </button>
                      );
                    },
                  )}
                </div>

                {/* Full Ranked List */}
                <div className="space-y-2.5 rounded-[18px] border border-white/10 bg-white/[0.06] p-3.5">
                  {fullChartData.entries.map((entry, idx) =>
                    renderChartRow(entry, fullChartTracks, idx),
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-3 py-4">
                <div className="h-36 animate-pulse rounded-[18px] bg-white/10" />
                <div className="h-64 animate-pulse rounded-[18px] bg-white/6" />
              </div>
            )}
          </div>
        ) : (
          /* ===================== MAIN EXPLORE HOME VIEW (IMAGES 2–4) ===================== */
          <>
            {/* Top Charts 2x2 Grid */}
            <section aria-label="Top Charts" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[15px] font-bold tracking-tight text-white">
                  Top Charts
                </h2>
                <span className="text-[11.5px] font-medium text-white/60">World &amp; Regional</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(["global", "us", "uk", "viral"] as const).map((chartId) => {
                  const style = TOP_CHART_STYLES[chartId];
                  const chartObj = explore?.charts[chartId];
                  const topTrack = chartObj?.entries[0]?.track;
                  const chartTracks = chartObj?.entries.map((e) => e.track) ?? [];

                  return (
                    <div
                      key={chartId}
                      role="button"
                      tabIndex={0}
                      onClick={() => openFullChart(chartId)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openFullChart(chartId);
                        }
                      }}
                      className={`group relative flex h-[122px] cursor-pointer flex-col justify-between overflow-hidden rounded-[16px] border border-white/14 bg-gradient-to-br ${style.gradient} p-3 text-left shadow-md transition-all active:scale-[0.985]`}
                    >
                      {topTrack?.image ? (
                        <img
                          src={topTrack.image}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-18 mix-blend-luminosity"
                        />
                      ) : null}

                      <div className="relative z-10 flex items-start justify-between gap-2">
                        <span className="truncate text-[10.5px] font-medium text-white/80">
                          {style.eyebrow}
                        </span>
                        <button
                          type="button"
                          disabled={!chartTracks.length}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (chartTracks.length) player.playQueue(chartTracks, 0);
                          }}
                          aria-label={`Play ${style.title}`}
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#141A29] shadow-md transition-transform hover:scale-105 active:scale-90 disabled:opacity-50"
                        >
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        </button>
                      </div>

                      <div className="relative z-10 min-w-0">
                        <p className="font-display truncate text-[14.5px] font-bold leading-tight text-white">
                          {style.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-white/75">
                          {topTrack ? `#1 ${topTrack.title}` : "Loading chart…"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Trending Songs Card */}
            <section
              aria-label="Trending Songs"
              className="rounded-[18px] border border-white/10 bg-white/[0.06] p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-[15px] font-bold leading-tight text-white">
                    Trending Songs
                  </h2>
                  <p className="mt-0.5 text-[11px] text-white/60">
                    Tap a song to view profile or play
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openFullChart(regionTab)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 text-[11.5px] font-semibold transition-opacity hover:opacity-80"
                  style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                >
                  <span>Full Chart</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Region Filter Pills */}
              <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto">
                {(
                  [
                    { id: "global", label: "Global" },
                    { id: "us", label: "US" },
                    { id: "uk", label: "UK" },
                    { id: "japan", label: "Japan" },
                  ] as const
                ).map((pill) => {
                  const active = regionTab === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setRegionTab(pill.id)}
                      className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all active:scale-95 ${
                        active ? "" : "bg-white/10 text-white/80 hover:bg-white/16"
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                              color: "var(--cadence-accent-chip-text, #182338)",
                            }
                          : undefined
                      }
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>

              {/* Ranked 01-05 List */}
              <div className="mt-3 space-y-2">
                {exploreLoading && !activeRegionChart ? (
                  <div className="space-y-2.5 py-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="h-11 animate-pulse rounded-[10px] bg-white/8" />
                    ))}
                  </div>
                ) : (
                  (activeRegionChart?.entries ?? []).slice(0, 5).map((entry, idx) =>
                    renderChartRow(entry, activeRegionTracks, idx),
                  )
                )}
              </div>
            </section>

            {/* Artists to Follow */}
            {explore?.artists?.length ? (
              <section aria-label="Artists to Follow" className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[15px] font-bold tracking-tight text-white">
                    Artists to Follow
                  </h2>
                  <span className="text-[11.5px] font-medium text-white/60">Tap for profile</span>
                </div>

                <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4">
                  {explore.artists.map((artist) => (
                    <Link
                      key={artist.id}
                      to="/artist/$artistId"
                      params={{ artistId: artist.id }}
                      className="flex w-[84px] shrink-0 flex-col items-center text-center transition-transform active:scale-95"
                    >
                      <img
                        src={artist.image}
                        alt={artist.name}
                        loading="lazy"
                        className="h-[78px] w-[78px] rounded-full object-cover ring-1 ring-white/16 shadow-md"
                      />
                      <div className="mt-1.5 flex w-full items-center justify-center gap-1">
                        <span className="truncate text-[12px] font-semibold leading-tight text-white">
                          {artist.name}
                        </span>
                        <BadgeCheck
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                        />
                      </div>
                      <span className="mt-0.5 text-[10.5px] text-white/55 tabular-nums">
                        {artist.listeners}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Browse Moods (Stations 2x2 Grid) */}
            <section aria-label="Browse Moods" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[15px] font-bold tracking-tight text-white">
                  Browse Moods
                </h2>
                <span className="text-[11.5px] font-medium text-white/60">Stations</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(explore?.moods ?? []).map((mood) => {
                  const grad = MOOD_GRADIENTS[mood.id] ?? MOOD_GRADIENTS["late-night-drive"]!;
                  const cover = mood.tracks[0]?.image;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      disabled={!mood.tracks.length}
                      onClick={() => {
                        if (mood.tracks.length) {
                          player.playQueue(mood.tracks, 0);
                        }
                      }}
                      className={`relative flex h-[92px] cursor-pointer flex-col justify-end overflow-hidden rounded-[15px] border border-white/12 bg-gradient-to-br ${grad} p-3 text-left shadow-md transition-all hover:border-white/25 active:scale-[0.985] disabled:opacity-50`}
                    >
                      {cover ? (
                        <img
                          src={cover}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22"
                        />
                      ) : null}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                      <div className="relative z-10 min-w-0">
                        <p className="font-display truncate text-[13.5px] font-bold leading-tight text-white">
                          {mood.title}
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] text-white/80 tabular-nums">
                          {mood.subtitle} · {mood.tracks.length} tracks
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Playlist Picker Bottom Sheet (triggered from ListPlus on any song row) */}
      {pickerTrack ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setPickerTrack(null)}
        >
          <div
            className="w-full max-w-[480px] rounded-t-[24px] border-t border-white/15 bg-[#1B2232] px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <div className="min-w-0">
                <h3 className="font-display truncate text-[15.5px] font-bold text-white">
                  Add to Playlist
                </h3>
                <p className="truncate text-[11px] text-white/60">
                  {pickerTrack.title} · {pickerTrack.artist}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerTrack(null)}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="no-scrollbar max-h-56 space-y-1.5 overflow-y-auto">
              {/* Liked Songs row */}
              {(() => {
                const inLiked = likedSet.has(pickerTrack.id);
                return (
                  <button
                    type="button"
                    onClick={() => {
                      toggleLibrary(pickerTrack);
                      showToast(inLiked ? "Removed from Liked Songs" : "Added to Liked Songs");
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] bg-white/[0.06] p-2 text-left hover:bg-white/12"
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px]"
                      style={{
                        backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                        color: "var(--cadence-accent-chip-text, #182338)",
                      }}
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-white">Liked Songs</p>
                      <p className="text-[10.5px] text-white/55">
                        {(prefs.library ?? []).length} songs
                      </p>
                    </div>
                    {inLiked ? (
                      <Check
                        className="h-4 w-4 shrink-0"
                        style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                      />
                    ) : (
                      <Plus className="h-4 w-4 shrink-0 text-white/60" />
                    )}
                  </button>
                );
              })()}

              {/* Custom Playlists */}
              {(prefs.playlists ?? []).map((pl) => {
                const has = pl.tracks.some((t) => t.id === pickerTrack.id);
                const cover = pl.tracks[0]?.image;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      toggleTrackInPlaylist(pl.id, pickerTrack);
                      showToast(has ? `Removed from "${pl.name}"` : `Added to "${pl.name}"`);
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] p-2 text-left hover:bg-white/10"
                  >
                    {cover ? (
                      <img src={cover} alt="" className="h-9 w-9 shrink-0 rounded-[8px] object-cover" />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-white/10">
                        <Music2 className="h-4 w-4 text-white/55" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-white">{pl.name}</p>
                      <p className="text-[10.5px] text-white/55">{pl.tracks.length} songs</p>
                    </div>
                    {has ? (
                      <Check
                        className="h-4 w-4 shrink-0"
                        style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                      />
                    ) : (
                      <Plus className="h-4 w-4 shrink-0 text-white/60" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick create playlist inline */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = quickPlName.trim();
                if (!name) return;
                const created = await createCustomPlaylist(name, pickerTrack);
                if (!created) return;
                setQuickPlName("");
                setPickerTrack(null);
                showToast(`Created "${name}" & added song`);
              }}
              className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3"
            >
              <input
                type="text"
                value={quickPlName}
                onChange={(e) => setQuickPlName(e.target.value)}
                placeholder="New playlist name..."
                className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/25 px-3.5 py-2 text-[12.5px] text-white outline-none placeholder:text-white/45 focus:border-white/35"
              />
              <button
                type="submit"
                disabled={!quickPlName.trim()}
                className="shrink-0 cursor-pointer rounded-full px-4 py-2 text-[12px] font-semibold disabled:opacity-40"
                style={{
                  backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                  color: "var(--cadence-accent-chip-text, #182338)",
                }}
              >
                Create
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
