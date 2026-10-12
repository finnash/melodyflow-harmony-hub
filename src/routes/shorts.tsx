import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Heart, ListMusic, Pause, Play } from "lucide-react";
import { getShorts } from "@/lib/music.functions";
import type { Track } from "@/lib/music";
import { usePlayer } from "@/lib/player";
import { toggleLibrary, usePrefs } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/shorts")({
  head: () => ({
    meta: [
      { title: "Shorts — discover new songs by scrolling | Cadence" },
      {
        name: "description",
        content: "Swipe through the hooks of new songs picked for your taste. Tap any one to play the full track.",
      },
      { property: "og:title", content: "Cadence Shorts — swipe to find new music" },
      { property: "og:description", content: "The best part of every new song, one swipe at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShortsPage,
});

const HOOK_SECONDS = 30;
const SEEN_KEY = "cadence.shorts-seen";
const WINDOW = 2; // cards rendered either side of the visible one

/** Most choruses land around a third of the way in. */
export function hookStart(duration: number) {
  if (!duration || duration < 75) return 0;
  return Math.round(Math.min(Math.max(duration * 0.33, 30), duration - HOOK_SECONDS - 5));
}

function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function ShortsPage() {
  const { prefs, ready } = usePrefs();
  const player = usePlayer();
  const shortsFn = useServerFn(getShorts);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visible, setVisible] = useState(0);
  const [fullId, setFullId] = useState<string | null>(null);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const seenRef = useRef<string[]>([]);
  const languages = prefs.languages.length ? prefs.languages : ["hindi", "english"];

  const recentArtists = useMemo(
    () => [...new Set(prefs.history.slice(0, 20).map((h) => h.artist.split(",")[0]!.trim()).filter(Boolean))].slice(0, 8),
    [prefs.history],
  );
  const savedArtists = useMemo(
    () => [...new Set(prefs.library.slice(0, 20).map((t) => t.artist.split(",")[0]!.trim()).filter(Boolean))].slice(0, 8),
    [prefs.library],
  );

  useEffect(() => {
    seenRef.current = readSeen();
  }, []);

  const feed = useInfiniteQuery({
    queryKey: ["shorts", seed, languages, prefs.tags],
    initialPageParam: 0,
    enabled: ready,
    staleTime: Infinity,
    queryFn: ({ pageParam }) =>
      shortsFn({
        data: {
          languages,
          tags: prefs.tags,
          recentArtists,
          savedArtists,
          page: pageParam,
          seed,
          exclude: [...new Set([...seenRef.current, ...prefs.history.slice(0, 80).map((h) => h.id)])].slice(-400),
        },
      }),
    getNextPageParam: (_last, all) => (all.length < 200 ? all.length : undefined),
  });

  const tracks = useMemo(() => {
    const seen = new Set<string>();
    const out: Track[] = [];
    for (const t of feed.data?.pages.flat() ?? []) if (!seen.has(t.id)) (seen.add(t.id), out.push(t));
    return out;
  }, [feed.data]);

  // Prefetch well before the end so the feed never runs out.
  useEffect(() => {
    if (tracks.length && visible >= tracks.length - 6 && feed.hasNextPage && !feed.isFetchingNextPage) {
      void feed.fetchNextPage();
    }
  }, [visible, tracks.length, feed]);

  const markSeen = useCallback((id: string) => {
    const list = seenRef.current.filter((x) => x !== id).concat(id).slice(-400);
    seenRef.current = list;
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(list));
    } catch {
      /* storage full or blocked */
    }
  }, []);

  const playHook = useCallback(
    (index: number) => {
      const track = tracks[index];
      if (!track) return;
      setFullId(null);
      markSeen(track.id);
      player.playQueue([track], 0, hookStart(track.duration));
    },
    [tracks, player.playQueue, markSeen],
  );

  // Play only after the swipe settles, so fast flicks never reach audio.
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const onScroll = () => {
      if (settleTimer.current) clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(() => {
        const index = Math.round(root.scrollTop / root.clientHeight);
        setVisible(index);
        const t = tracks[index];
        if (t && t.id !== player.current?.id) playHook(index);
      }, 160);
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      if (settleTimer.current) clearTimeout(settleTimer.current);
    };
  }, [tracks, playHook, player.current?.id]);

  // Kick off the first hook once the feed arrives.
  const started = useRef(false);
  useEffect(() => {
    if (!started.current && tracks.length) {
      started.current = true;
      playHook(0);
    }
  }, [tracks.length, playHook]);

  const current = tracks[visible];
  const start = current ? hookStart(current.duration) : 0;
  const inHook = current && player.current?.id === current.id && fullId !== current.id;
  const hookElapsed = inHook ? Math.max(0, player.position - start) : 0;

  // End of the hook: glide to the next short.
  useEffect(() => {
    if (!inHook || hookElapsed < HOOK_SECONDS) return;
    const root = containerRef.current;
    if (root) root.scrollTo({ top: (visible + 1) * root.clientHeight, behavior: "smooth" });
  }, [inHook, hookElapsed, visible]);

  const playFull = (track: Track) => {
    setFullId(track.id);
    if (player.current?.id === track.id) {
      player.seek(0);
      if (!player.playing) player.toggle();
    } else player.playQueue([track], 0);
  };

  return (
    <main className="fixed inset-0 bg-background">
      <div
        ref={containerRef}
        className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
      >
        {!tracks.length ? (
          <div className="grid h-full place-items-center px-8 text-center">
            <p className="text-[15px] text-muted-foreground">Finding new songs for you</p>
          </div>
        ) : null}

        {tracks.map((track, i) =>
          Math.abs(i - visible) > WINDOW ? (
            <div key={track.id} className="snap-start [scroll-snap-stop:always]" style={{ height: "100dvh" }} />
          ) : (
            <ShortCard
              key={track.id}
              track={track}
              active={player.current?.id === track.id}
              playing={player.current?.id === track.id && player.playing}
              full={fullId === track.id}
              hookProgress={i === visible ? Math.min(1, hookElapsed / HOOK_SECONDS) : 0}
              saved={prefs.library.some((t) => t.id === track.id)}
              onToggle={() => (player.current?.id === track.id ? player.toggle() : playHook(i))}
              onFull={() => playFull(track)}
            />
          ),
        )}
        {feed.isFetchingNextPage ? (
          <div className="grid snap-start place-items-center" style={{ height: "100dvh" }}>
            <p className="text-[14px] text-muted-foreground">Loading more</p>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function ShortCard({
  track,
  active,
  playing,
  full,
  hookProgress,
  saved,
  onToggle,
  onFull,
}: {
  track: Track;
  active: boolean;
  playing: boolean;
  full: boolean;
  hookProgress: number;
  saved: boolean;
  onToggle: () => void;
  onFull: () => void;
}) {
  const lead = track.artists?.[0];
  return (
    <section
      className="shorts-card relative flex snap-start flex-col justify-end overflow-hidden [scroll-snap-stop:always]"
      style={{ height: "100dvh" }}
    >
      {/* Static blurred artwork: one composited layer, no per-frame work. */}
      <img
        src={track.image}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-40 blur-2xl"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/20" aria-hidden />

      <button
        type="button"
        onClick={onToggle}
        aria-label={playing ? "Pause" : "Play"}
        className="relative flex flex-1 items-center justify-center px-10 pt-[max(3rem,env(safe-area-inset-top))]"
      >
        <img
          src={track.image}
          alt={`${track.title} cover art`}
          width={640}
          height={640}
          decoding="async"
          className={cn(
            "aspect-square w-full max-w-[18rem] rounded-2xl border border-hairline object-cover shadow-lift transition-transform duration-500 will-change-transform",
            playing ? "scale-100" : "scale-95",
          )}
        />
        {active && !playing ? (
          <span className="absolute grid size-16 place-items-center rounded-full bg-background/60 backdrop-blur">
            <Play className="size-6 text-foreground" />
          </span>
        ) : null}
      </button>

      <div className="relative px-6 pb-[calc(10.5rem+env(safe-area-inset-bottom))]">
        <p className="eyebrow">{full ? "Full song" : "Hook preview"} · {track.year || "New"}</p>
        <h2 className="mt-2 truncate text-[26px] leading-tight">{track.title}</h2>
        {lead ? (
          <Link
            to="/artist/$artistId"
            params={{ artistId: lead.id }}
            className="mt-1.5 block truncate text-[14px] text-muted-foreground"
          >
            {track.artist}
          </Link>
        ) : (
          <p className="mt-1.5 truncate text-[14px] text-muted-foreground">{track.artist}</p>
        )}

        {!full ? (
          <div className="mt-4 h-[3px] overflow-hidden rounded-full bg-foreground/15">
            <div
              className="h-full origin-left rounded-full bg-primary transition-transform duration-1000 ease-linear"
              style={{ transform: `scaleX(${hookProgress})` }}
            />
          </div>
        ) : null}

        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={onFull}
            disabled={full}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-[14px] font-semibold text-primary-foreground disabled:opacity-70"
          >
            <ListMusic className="size-4" aria-hidden /> {full ? "Playing full song" : "Play full song"}
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-label={playing ? "Pause" : "Play"}
            className="grid size-12 place-items-center rounded-full border border-hairline"
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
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
}
