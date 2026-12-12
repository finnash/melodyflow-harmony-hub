import { createFileRoute, Link, useNavigate, type SearchSchemaInput } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Search as SearchIcon, Play, X } from "lucide-react";
import { getAlbumTracks, getPlaylistTracks, searchTracks } from "@/lib/music.functions";
import type { Track } from "@/lib/music";
import { TrackRow } from "@/components/TrackRow";
import { usePlayer } from "@/lib/player";
import { Button } from "@/components/ui/button";
import { SearchDiscovery } from "@/components/SearchDiscovery";
import { getDiscovery } from "@/lib/discovery.functions";
import { DISCOVERY_REFRESH_MS } from "@/lib/discovery";
import { YouTubePlayback } from "@/components/YouTubePlayback";

const discoveryOptions = queryOptions({ queryKey: ["search-discovery"], queryFn: () => getDiscovery(), staleTime: DISCOVERY_REFRESH_MS, refetchInterval: DISCOVERY_REFRESH_MS });

export const Route = createFileRoute("/search")({
  validateSearch: (search: { q?: unknown; chart?: unknown } & SearchSchemaInput) => ({ q: typeof search.q === "string" ? search.q.slice(0, 80) : "", chart: search.chart === "global" || search.chart === "india" ? search.chart : undefined }),
  loader: ({ context }) => context.queryClient.ensureQueryData(discoveryOptions),
  errorComponent: () => <main className="page app-frame pt-8"><h1>Search</h1><p className="mt-4 text-muted-foreground">Discovery could not be loaded. Please try again.</p><Button className="mt-4" onClick={() => window.location.reload()}>Retry</Button></main>,
  notFoundComponent: () => <main className="page app-frame pt-8">Search is unavailable.</main>,
  head: () => ({
    meta: [
      { title: "Search — Cadence" },
      {
        name: "description",
        content: "Discover platform-ranked Global and India charts, browse moods and languages, and search the Cadence music catalogue.",
      },
      { property: "og:title", content: "Search music on Cadence" },
      { property: "og:description", content: "Explore Global and India charts, fresh music, artists and moods on Cadence." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q, chart } = Route.useSearch();
  const navigate = useNavigate();
  const [term, setTerm] = useState(q);
  const [page, setPage] = useState(0);
  const [extraTracks, setExtraTracks] = useState<Track[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingCollectionId, setLoadingCollectionId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: discovery, refetch, isFetching: refreshing } = useSuspenseQuery(discoveryOptions);
  const player = usePlayer();
  const search = useServerFn(searchTracks);
  const albumTracksFn = useServerFn(getAlbumTracks);
  const playlistTracksFn = useServerFn(getPlaylistTracks);

  useEffect(() => {
    if (term.trim() === q) return;
    const id = setTimeout(() => { void navigate({ to: "/search", search: { q: term.trim(), chart: undefined }, replace: true }); }, 320);
    return () => clearTimeout(id);
  }, [term, q, navigate]);

  useEffect(() => {
    setTerm(q);
    setPage(0);
    setExtraTracks([]);
  }, [q]);

  const openQuery = (query: string) => { setTerm(query); void navigate({ to: "/search", search: { q: query, chart: undefined } }); };

  const { data, isFetching, isError, refetch: retrySearch } = useQuery({
    queryKey: ["search", q],
    queryFn: () => search({ data: { q, page: 0 } }),
    enabled: q.length > 1,
    staleTime: 1000 * 60 * 5,
  });

  const combinedTracks = data ? [...data.tracks, ...extraTracks] : extraTracks;

  const handleLoadMore = async () => {
    if (!q || loadingMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const nextRes = await search({ data: { q, page: nextPage } });
      setPage(nextPage);
      setExtraTracks((prev) => {
        const seen = new Set([...(data?.tracks ?? []).map((t) => t.id), ...prev.map((t) => t.id)]);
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
        player.setExpanded(true);
      }
    } finally {
      setLoadingCollectionId(null);
    }
  };

  return (
    <main className="page app-frame relative z-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header><p className="eyebrow">The discovery desk</p><h1 className="mt-2 font-sans text-[30px] font-bold leading-none">Search</h1></header>

      <div className="sticky top-0 z-20 mt-6 flex min-h-14 items-center gap-3 rounded-lg border border-input bg-surface-raised px-4 shadow-lift focus-within:border-primary focus-within:ring-2 focus-within:ring-ring">
        <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          ref={inputRef}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Songs, artists, albums"
          aria-label="Search music"
          maxLength={80}
          autoComplete="off"
          type="search"
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
        {term ? (
          <Button variant="ghost" size="icon" type="button" onClick={() => { openQuery(""); inputRef.current?.focus(); }} aria-label="Clear search" title="Clear search" className="size-9 shrink-0 rounded-full">
            <X className="size-4 text-muted-foreground" />
          </Button>
        ) : null}
      </div>

      {!q ? <SearchDiscovery data={discovery} chartId={chart} onChart={(id) => { void navigate({ to: "/search", search: { q: "", chart: id === "global" || id === "india" ? id : undefined } }); }} onSearch={openQuery} onRefresh={() => { void refetch(); }} refreshing={refreshing} /> : null}

      {q && isFetching ? <p role="status" className="mt-8 text-[13px] text-muted-foreground">Searching…</p> : null}
      {q && isError ? <div role="alert" className="mt-8"><p className="text-[13px] text-muted-foreground">Search is temporarily unavailable.</p><Button variant="outline" className="mt-3" onClick={() => { void retrySearch(); }}>Try again</Button></div> : null}

      {q.length > 1 ? <YouTubePlayback query={q} /> : null}

      {q && data?.artists.length ? (
        <section className="mt-6">
          <p className="eyebrow">Artists</p>
          <div className="no-scrollbar -mx-5 mt-3 flex gap-4 overflow-x-auto px-5 md:mx-0 md:px-0">
            {data.artists.map((a) => (
              <Link key={a.id} to="/artist/$artistId" params={{ artistId: a.id }} className="w-20 shrink-0 text-center">
                <img src={a.image} alt="" loading="lazy" width={80} height={80} className="size-20 rounded-full border border-hairline object-cover" />
                <p className="mt-2 line-clamp-2 text-[12.5px] leading-tight">{a.name}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {q && data?.originalMissing ? (
        <p className="mt-6 rounded-xl border border-hairline bg-surface px-4 py-3 text-[13px] text-muted-foreground">
          Original not available in Cadence yet. These are covers and versions by other artists.
        </p>
      ) : null}

      {q && data?.albums?.length ? (
        <section className="mt-6">
          <p className="eyebrow">Albums</p>
          <div className="no-scrollbar -mx-5 mt-3 flex gap-3.5 overflow-x-auto px-5 md:mx-0 md:px-0">
            {data.albums.map((alb) => (
              <button
                key={alb.id}
                type="button"
                onClick={() => void handlePlayCollection(alb.id, "album")}
                className="group w-28 shrink-0 text-left"
              >
                <div className="relative size-28 overflow-hidden rounded-xl border border-hairline">
                  <img src={alb.image} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" />
                  <span className="absolute right-1.5 bottom-1.5 grid size-7 place-items-center rounded-full bg-black/65 text-white backdrop-blur-md">
                    <Play className="ml-0.5 size-3.5 fill-current" />
                  </span>
                </div>
                <p className="mt-1.5 truncate text-[12.5px] font-medium leading-tight">{alb.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">{alb.subtitle}</p>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {q && data?.playlists?.length ? (
        <section className="mt-6">
          <p className="eyebrow">Playlists</p>
          <div className="no-scrollbar -mx-5 mt-3 flex gap-3.5 overflow-x-auto px-5 md:mx-0 md:px-0">
            {data.playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => void handlePlayCollection(pl.id, "playlist")}
                className="group w-28 shrink-0 text-left"
              >
                <div className="relative size-28 overflow-hidden rounded-xl border border-hairline">
                  <img src={pl.image} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" />
                  <span className="absolute right-1.5 bottom-1.5 grid size-7 place-items-center rounded-full bg-black/65 text-white backdrop-blur-md">
                    <Play className="ml-0.5 size-3.5 fill-current" />
                  </span>
                </div>
                <p className="mt-1.5 truncate text-[12.5px] font-medium leading-tight">{pl.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">{pl.subtitle}</p>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {q && combinedTracks.length ? (
        <section className="mt-6">
          <p className="eyebrow">Songs</p>
          <ul className="mt-2 grid grid-cols-[minmax(0,1fr)] divide-y divide-hairline md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-x-8 md:divide-y-0">
            {combinedTracks.map((track, i) => (
              <li key={track.id}>
                <TrackRow track={track} onPlay={() => player.playQueue(combinedTracks, i)} />
              </li>
            ))}
          </ul>
          {data?.hasMore ? (
            <div className="mt-5 flex justify-center">
              <Button variant="outline" onClick={() => void handleLoadMore()} disabled={loadingMore} className="rounded-full px-6">
                {loadingMore ? "Loading more songs…" : "Load more songs"}
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {q.length > 1 && !isFetching && data && !combinedTracks.length && !data.artists.length && !data.albums?.length && !data.playlists?.length ? (
        <p className="mt-8 text-[14px] text-muted-foreground">
          Nothing for “{q}”. Try an artist name.
        </p>
      ) : null}
    </main>
  );
}
