import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Search as SearchIcon, X } from "lucide-react";
import { searchTracks } from "@/lib/music.functions";
import { TAGS } from "@/lib/music";
import { TrackRow } from "@/components/TrackRow";
import { usePlayer } from "@/lib/player";
import { usePrefs } from "@/lib/store";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search — Cadence" },
      {
        name: "description",
        content: "Search millions of songs, artists and albums and play any track instantly on Cadence.",
      },
      { property: "og:title", content: "Search music on Cadence" },
      { property: "og:description", content: "Find any song or artist and play it in full, instantly." },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const player = usePlayer();
  const { prefs } = usePrefs();
  const search = useServerFn(searchTracks);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(term.trim()), 320);
    return () => clearTimeout(id);
  }, [term]);

  const { data, isFetching } = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => search({ data: { q: debounced } }),
    enabled: debounced.length > 1,
    staleTime: 1000 * 60 * 5,
  });

  const suggestions = TAGS.slice(0, 8);

  return (
    <main className="page app-frame relative z-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="text-[30px] leading-none">Search</h1>

      <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-hairline bg-surface px-4 py-3.5 focus-within:border-primary/60">
        <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Songs, artists, albums"
          aria-label="Search music"
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
        {term ? (
          <button type="button" onClick={() => setTerm("")} aria-label="Clear search">
            <X className="size-4 text-muted-foreground" />
          </button>
        ) : null}
      </div>

      {!debounced ? (
        <section className="mt-8">
          <p className="eyebrow">Try a mood</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setTerm(`${tag.query} ${prefs.languages[0] ?? ""}`.trim())}
                className="rounded-full border border-hairline px-4 py-2.5 text-[13.5px] font-medium text-muted-foreground"
              >
                {tag.label}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {isFetching ? <p className="mt-8 text-[13px] text-muted-foreground">Searching…</p> : null}

      {data?.length ? (
        <ul className="mt-6 grid divide-y divide-hairline md:grid-cols-2 md:gap-x-8 md:divide-y-0">
          {data.map((track, i) => (
            <li key={track.id}>
              <TrackRow track={track} onPlay={() => player.playQueue(data, i)} />
            </li>
          ))}
        </ul>
      ) : null}

      {debounced.length > 1 && !isFetching && data && !data.length ? (
        <p className="mt-8 text-[14px] text-muted-foreground">
          Nothing for “{debounced}”. Try an artist name.
        </p>
      ) : null}
    </main>
  );
}
