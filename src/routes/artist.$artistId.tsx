import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useInfiniteQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { ArrowLeft, BadgeCheck, Play, Shuffle } from "lucide-react";
import { getArtist, getArtistSongs } from "@/lib/music.functions";
import type { ArtistAlbum, Track } from "@/lib/music";
import { TrackRow } from "@/components/TrackRow";
import { usePlayer } from "@/lib/player";

const artistQuery = (id: string) =>
  queryOptions({
    queryKey: ["artist", id],
    queryFn: () => getArtist({ data: { id } }),
    staleTime: 1000 * 60 * 10,
  });

export const Route = createFileRoute("/artist/$artistId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(artistQuery(params.artistId)),
  head: ({ loaderData }) => {
    const name = loaderData?.name ?? "Artist";
    const desc = loaderData
      ? `Play every ${loaderData.name} song on Cadence — popular tracks, latest releases and albums.`
      : "Artist songs on Cadence.";
    return {
      meta: [
        { title: `${name} — songs on Cadence` },
        { name: "description", content: desc },
        { property: "og:title", content: `${name} on Cadence` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData?.image?.startsWith("https://")
          ? [
              { property: "og:image", content: loaderData.image },
              { name: "twitter:image", content: loaderData.image },
            ]
          : []),
      ],
    };
  },
  pendingComponent: ArtistSkeleton,
  errorComponent: () => <ArtistMissing />,
  component: ArtistPageView,
});

function compact(n: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function ArtistPageView() {
  const { artistId } = Route.useParams();
  const { data: artist } = useSuspenseQuery(artistQuery(artistId));
  const player = usePlayer();
  const sentinel = useRef<HTMLDivElement>(null);

  const songs = useInfiniteQuery({
    queryKey: ["artist-songs", artistId],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getArtistSongs({ data: { id: artistId, page: pageParam } }),
    getNextPageParam: (last, all) => (last.hasMore && all.length < 25 ? all.length : undefined),
    staleTime: 1000 * 60 * 10,
  });

  const allSongs = useMemo(() => {
    const seen = new Set<string>();
    const out: Track[] = [];
    for (const t of songs.data?.pages.flatMap((p) => p.tracks) ?? []) {
      if (!seen.has(t.id)) (seen.add(t.id), out.push(t));
    }
    return out;
  }, [songs.data]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && songs.hasNextPage && !songs.isFetchingNextPage) void songs.fetchNextPage();
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [songs]);

  if (!artist) return <ArtistMissing />;

  const playable = artist.topSongs.length ? artist.topSongs : allSongs;
  const shuffled = () => {
    const pool = [...new Map([...playable, ...allSongs].map((t) => [t.id, t])).values()];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j]!, pool[i]!];
    }
    player.playQueue(pool, 0);
  };
  const playAlbum = (album: ArtistAlbum) => {
    const list = [...playable, ...allSongs].filter((t) => t.album === album.title);
    if (list.length) player.playQueue(list, 0);
  };

  return (
    <main className="page app-frame relative z-10 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[26rem] overflow-hidden" aria-hidden>
        <img src={artist.image} alt="" className="size-full scale-125 object-cover opacity-35 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/70 to-background" />
      </div>

      <Link
        to="/search"
        aria-label="Back to search"
        className="grid size-10 place-items-center rounded-full border border-hairline bg-surface/60 backdrop-blur"
      >
        <ArrowLeft className="size-4" />
      </Link>

      <div className="lg:grid lg:grid-cols-[20rem_1fr] lg:gap-12">
        <header className="mt-6 flex flex-col items-center text-center lg:sticky lg:top-8 lg:self-start">
          <img
            src={artist.image}
            alt={artist.name}
            width={500}
            height={500}
            className="size-44 rounded-full border border-hairline object-cover shadow-lift md:size-52"
          />
          <h1 className="mt-5 flex items-center gap-2 text-[34px] leading-none">
            {artist.name}
            {artist.verified ? <BadgeCheck className="size-5 text-primary" aria-label="Verified artist" /> : null}
          </h1>
          <p className="mt-2 text-[13px] capitalize text-muted-foreground">
            {[artist.role, artist.language, artist.followers ? `${compact(artist.followers)} followers` : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              disabled={!playable.length}
              onClick={() => player.playQueue(playable, 0)}
              className="flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-[14px] font-semibold text-primary-foreground disabled:opacity-50"
            >
              <Play className="size-4" /> Play
            </button>
            <button
              type="button"
              disabled={!playable.length}
              onClick={shuffled}
              className="flex h-11 items-center gap-2 rounded-full border border-hairline bg-surface/60 px-5 text-[14px] font-medium disabled:opacity-50"
            >
              <Shuffle className="size-4" /> Shuffle
            </button>
          </div>
        </header>

        <div className="min-w-0">
          {artist.topSongs.length ? (
            <section className="mt-9">
              <h2 className="text-[22px] leading-none">Popular</h2>
              <ul className="mt-3 divide-y divide-hairline">
                {artist.topSongs.slice(0, 10).map((t, i) => (
                  <li key={t.id}>
                    <TrackRow track={t} index={i} onPlay={() => player.playQueue(artist.topSongs, i)} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <AlbumRow title="Latest releases" items={artist.latest} onPick={playAlbum} />
          <AlbumRow title="Albums" items={artist.albums} onPick={playAlbum} />

          {artist.similar.length ? (
            <section className="mt-9">
              <h2 className="text-[22px] leading-none">Fans also like</h2>
              <div className="no-scrollbar -mx-5 mt-4 flex gap-4 overflow-x-auto px-5 lg:mx-0 lg:px-0">
                {artist.similar.map((a) => (
                  <Link
                    key={a.id}
                    to="/artist/$artistId"
                    params={{ artistId: a.id }}
                    className="w-24 shrink-0 text-center"
                  >
                    <img src={a.image} alt="" loading="lazy" width={96} height={96} className="size-24 rounded-full border border-hairline object-cover" />
                    <p className="mt-2 truncate text-[13px]">{a.name}</p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-9">
            <h2 className="text-[22px] leading-none">All songs</h2>
            <p className="mt-1.5 text-[12.5px] text-muted-foreground">
              {allSongs.length ? `${allSongs.length}${songs.hasNextPage ? "+" : ""} songs, newest first` : "Loading songs"}
            </p>
            <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] divide-y divide-hairline md:grid-cols-[repeat(2,minmax(0,1fr))] md:gap-x-8 md:divide-y-0">
              {allSongs.map((t, i) => (
                <li key={t.id}>
                  <TrackRow track={t} onPlay={() => player.playQueue(allSongs, i)} />
                </li>
              ))}
            </ul>
            {songs.isFetching ? <RowSkeletons /> : null}
            <div ref={sentinel} className="h-px" />
          </section>
        </div>
      </div>
    </main>
  );
}

function AlbumRow({ title, items, onPick }: { title: string; items: ArtistAlbum[]; onPick: (a: ArtistAlbum) => void }) {
  if (!items.length) return null;
  return (
    <section className="mt-9">
      <h2 className="text-[22px] leading-none">{title}</h2>
      <div className="no-scrollbar -mx-5 mt-4 flex gap-3.5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
        {items.map((a) => (
          <button key={a.id} type="button" onClick={() => onPick(a)} className="w-[8.5rem] shrink-0 text-left">
            <img src={a.image} alt="" loading="lazy" width={136} height={136} className="aspect-square w-full rounded-xl border border-hairline object-cover" />
            <p className="mt-2 truncate text-[13.5px] font-medium">{a.title}</p>
            <p className="text-[12px] text-muted-foreground">{a.year}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

function RowSkeletons() {
  return (
    <div className="mt-2 space-y-3" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="size-13 rounded-lg bg-surface-raised" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/3 rounded bg-surface-raised" />
            <div className="h-3 w-1/3 rounded bg-surface-raised" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ArtistSkeleton() {
  return (
    <main className="page app-frame relative z-10 pt-[max(1rem,env(safe-area-inset-top))]" aria-busy>
      <div className="mt-16 flex flex-col items-center">
        <div className="size-44 rounded-full bg-surface-raised" />
        <div className="mt-5 h-7 w-48 rounded bg-surface-raised" />
        <div className="mt-3 h-3 w-32 rounded bg-surface-raised" />
      </div>
      <div className="mt-10"><RowSkeletons /></div>
    </main>
  );
}

function ArtistMissing() {
  return (
    <main className="page app-frame relative z-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="mt-16 rounded-2xl border border-hairline bg-surface p-8 text-center">
        <p className="text-[16px]">This artist isn't in Cadence yet</p>
        <Link to="/search" className="mt-4 inline-block text-[13.5px] text-primary">Back to search</Link>
      </div>
    </main>
  );
}
