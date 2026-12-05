import { createFileRoute, Link, useNavigate, type SearchSchemaInput } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Search as SearchIcon, X } from "lucide-react";
import { searchTracks } from "@/lib/music.functions";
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
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: discovery, refetch, isFetching: refreshing } = useSuspenseQuery(discoveryOptions);
  const player = usePlayer();
  const search = useServerFn(searchTracks);

  useEffect(() => {
    if (term.trim() === q) return;
    const id = setTimeout(() => { void navigate({ to: "/search", search: { q: term.trim(), chart: undefined }, replace: true }); }, 320);
    return () => clearTimeout(id);
  }, [term, q, navigate]);

  useEffect(() => { setTerm(q); }, [q]);

  const openQuery = (query: string) => { setTerm(query); void navigate({ to: "/search", search: { q: query, chart: undefined } }); };

  const { data, isFetching, isError, refetch: retrySearch } = useQuery({
    queryKey: ["search", q],
    queryFn: () => search({ data: { q } }),
    enabled: q.length > 1,
    staleTime: 1000 * 60 * 5,
  });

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

      {q && data?.tracks.length ? (
        <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] divide-y divide-hairline md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-x-8 md:divide-y-0">
          {data.tracks.map((track, i) => (
            <li key={track.id}>
              <TrackRow track={track} onPlay={() => player.playQueue(data.tracks, i)} />
            </li>
          ))}
        </ul>
      ) : null}

      {q.length > 1 && !isFetching && data && !data.tracks.length && !data.artists.length ? (
        <p className="mt-8 text-[14px] text-muted-foreground">
          Nothing for “{q}”. Try an artist name.
        </p>
      ) : null}
    </main>
  );
}
