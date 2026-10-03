import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Copy, Eye, Pause, Play, SkipBack } from "lucide-react";
import { getSharedSong, recordSongLinkView, songLink } from "@/lib/share-link.functions";
import { usePlayer } from "@/lib/player";

export const Route = createFileRoute("/s/$trackId")({
  loader: async ({ params }) => {
    const result = await getSharedSong({ data: { id: params.trackId } });
    if (!result.track) throw notFound();
    return result;
  },
  head: ({ params, loaderData }) => {
    if (!loaderData?.track) return { meta: [{ title: "Song not found — Cadence" }, { name: "robots", content: "noindex" }] };
    const t = loaderData.track;
    const url = songLink(params.trackId);
    const title = `${t.title} — ${t.artist}`;
    const description = `Listen to ${t.title} by ${t.artist} on Cadence. Full length, ad free.`;
    return {
      meta: [
        { title: `${title} | Cadence` },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "music.song" },
        { property: "og:url", content: url },
        { property: "og:site_name", content: "Cadence" },
        { property: "og:image", content: t.image },
        { property: "og:image:width", content: "500" },
        { property: "og:image:height", content: "500" },
        // Discord plays og:video inline in messages and DMs; the stream is an MP4 (AAC) file.
        { property: "og:video", content: t.url },
        { property: "og:video:secure_url", content: t.url },
        { property: "og:video:type", content: "video/mp4" },
        { property: "og:video:width", content: "500" },
        { property: "og:video:height", content: "500" },
        { property: "og:audio", content: t.url },
        { property: "og:audio:type", content: "audio/mp4" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: t.image },
        { name: "theme-color", content: "#191713" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  notFoundComponent: SongNotFound,
  component: SharedSongPage,
});

function SongNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
      <div><h1 className="text-[26px] font-bold">This song link has faded</h1><p className="mt-2 text-[14px] text-muted-foreground">The song couldn't be found.</p><Link to="/" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-[14px] font-semibold text-primary-foreground">Open Cadence</Link></div>
    </main>
  );
}

function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) s = 0;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

function SharedSongPage() {
  const { track, views: initialViews } = Route.useLoaderData();
  const { trackId } = Route.useParams();
  const player = usePlayer();
  const record = useServerFn(recordSongLinkView);
  const [views, setViews] = useState(initialViews);
  const [blocked, setBlocked] = useState(false);
  const [copied, setCopied] = useState(false);
  const started = useRef<string | null>(null);
  const isThis = player.current?.id === track!.id;

  useEffect(() => {
    if (started.current === trackId) return;
    started.current = trackId;
    void record({ data: { id: trackId } }).then(setViews).catch(() => {});
    player.playQueue([track!]);
    const timer = window.setTimeout(() => setBlocked(true), 1200);
    return () => window.clearTimeout(timer);
  }, [trackId]);

  useEffect(() => { if (player.playing && isThis) setBlocked(false); }, [player.playing, isThis]);

  const t = track!;
  const duration = isThis && player.duration ? player.duration : t.duration;
  const position = isThis ? player.position : 0;
  const pct = duration ? Math.min(100, (position / duration) * 100) : 0;
  const start = () => { if (isThis) player.toggle(); else player.playQueue([t]); };

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <img src={t.image} alt="" aria-hidden className="ambient-art pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-50 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/30 via-background/60 to-background" />

      <div className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-20 flex items-center gap-2 rounded-full border border-hairline bg-surface/70 px-3.5 py-2 text-[12px] font-semibold shadow-player backdrop-blur-2xl">
        <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60" /><span className="relative inline-flex size-2 rounded-full bg-primary" /></span>
        <Eye className="size-3.5 text-muted-foreground" />
        <span className="tabular-nums">{views.toLocaleString()}</span>
        <span className="text-muted-foreground">{views === 1 ? "view" : "views"}</span>
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-20">
        <Link to="/" className="mb-6 text-[13px] font-semibold tracking-[0.2em] text-primary uppercase">Cadence</Link>
        <section className="rounded-3xl border border-hairline bg-surface/60 p-5 shadow-player backdrop-blur-2xl">
          <div className="relative overflow-hidden rounded-2xl">
            <img src={t.image} alt={`${t.title} cover`} className="aspect-square w-full object-cover" />
            {blocked && !(isThis && player.playing) ? (
              <button onClick={start} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/50 backdrop-blur-sm">
                <span className="flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-player"><Play className="ml-1 size-9 fill-current" /></span>
                <span className="text-[13px] font-semibold">Tap to listen</span>
              </button>
            ) : null}
          </div>
          <h1 className="mt-5 text-[26px] font-bold leading-tight">{t.title}</h1>
          <p className="mt-1 text-[14px] text-muted-foreground">{t.artist}{t.album ? ` · ${t.album}` : ""}</p>

          <div className="mt-5">
            <input type="range" min={0} max={duration || 1} step={1} value={position} onChange={(e) => isThis && player.seek(Number(e.target.value))} aria-label="Seek" className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-primary" style={{ background: `linear-gradient(to right, var(--primary) ${pct}%, color-mix(in oklab, var(--foreground) 15%, transparent) ${pct}%)` }} />
            <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-muted-foreground"><span>{fmt(position)}</span><span>{fmt(duration)}</span></div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-6">
            <button aria-label="Restart" onClick={() => isThis && player.seek(0)} className="rounded-full p-3 text-muted-foreground hover:text-foreground"><SkipBack className="size-5" /></button>
            <button aria-label={isThis && player.playing ? "Pause" : "Play"} onClick={start} className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-player active:scale-95">
              {isThis && player.playing ? <Pause className="size-7 fill-current" /> : <Play className="ml-1 size-7 fill-current" />}
            </button>
            <button aria-label="Copy link" onClick={async () => { await navigator.clipboard.writeText(songLink(trackId)); setCopied(true); setTimeout(() => setCopied(false), 1600); }} className="rounded-full p-3 text-muted-foreground hover:text-foreground"><Copy className="size-5" /></button>
          </div>
          {copied ? <p className="mt-2 text-center text-[12px] text-primary">Link copied</p> : null}
        </section>
        <Link to="/" className="mt-5 rounded-2xl border border-hairline bg-surface/50 py-3.5 text-center text-[14px] font-semibold backdrop-blur-xl">Discover more on Cadence</Link>
      </div>
    </main>
  );
}
