import { useEffect, useRef, useState } from "react";
import { ExternalLink, Link as LinkIcon, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayer } from "@/lib/player";
import { loadYouTubeAPI, youtubeVideoId, type YouTubePlayerInstance } from "@/lib/youtube";

export function YouTubePlayback({ query }: { query: string }) {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");
  const [videoId, setVideoId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const host = useRef<HTMLDivElement>(null);
  const { pause } = usePlayer();
  const directId = youtubeVideoId(query);

  useEffect(() => {
    const stop = () => { setVideoId(null); setMessage(""); };
    window.addEventListener("cadence:catalogue-play", stop);
    return () => window.removeEventListener("cadence:catalogue-play", stop);
  }, []);

  useEffect(() => {
    if (!videoId || !host.current) return;
    let cancelled = false;
    let instance: YouTubePlayerInstance | undefined;
    const mount = document.createElement("div");
    host.current.replaceChildren(mount);
    setError("");
    setMessage("Connecting to YouTube…");
    void loadYouTubeAPI().then((api) => {
      if (cancelled) return;
      instance = new api.Player(mount, {
        videoId, width: "100%", height: "100%",
        playerVars: { origin: window.location.origin, playsinline: 1, autoplay: 0 },
        events: {
          onReady: ({ target }) => { if (cancelled) return; pause(); setMessage(""); target.playVideo(); },
          onStateChange: ({ data }) => { if (cancelled) return; if (data === 1) { pause(); setMessage(""); } },
          onError: () => { if (!cancelled) { setMessage(""); setError("This video cannot play here. It may be restricted or unavailable."); } },
          onAutoplayBlocked: () => { if (!cancelled) setMessage("Tap Play in the YouTube player."); },
        },
      });
    }).catch(() => { if (!cancelled) { setMessage(""); setError("YouTube could not connect. Try again or open the video on YouTube."); } });
    return () => { cancelled = true; instance?.destroy(); };
  }, [videoId, pause]);

  function playLink() {
    const id = youtubeVideoId(link);
    if (!id) { setError("Enter a valid YouTube or YouTube Music song link."); return; }
    pause(); setError(""); setVideoId(id);
  }

  return (
    <section className="mt-6 border-t border-hairline pt-5" aria-label="YouTube playback">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] font-medium">YouTube</p>
        <Button variant="outline" size="sm" onClick={() => { setOpen(true); if (directId) { pause(); setVideoId(directId); } }}><LinkIcon />{directId ? "Play this video" : "Open a song link"}</Button>
      </div>
      {open ? <div className="mt-4 space-y-3">
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); playLink(); }}>
          <input type="url" aria-label="YouTube song link" placeholder="YouTube or YouTube Music link" value={link} onChange={(event) => setLink(event.target.value)} className="h-10 min-w-0 flex-1 rounded-md border border-input bg-surface px-3 text-[13px] outline-none focus:border-primary" />
          <Button type="submit" size="icon" className="size-10" aria-label="Play YouTube link" title="Play YouTube link"><Play /></Button>
        </form>
        {!directId ? <Button asChild variant="link" size="sm" className="px-0"><a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer">Find “{query.length > 35 ? `${query.slice(0, 35)}…` : query}” on YouTube<ExternalLink /></a></Button> : null}
      </div> : null}
      {videoId ? <div className="mt-4">
        <div className="mb-3 flex items-center justify-between"><p className="eyebrow">YouTube video</p><Button size="icon" variant="ghost" aria-label="Close YouTube player" title="Close YouTube player" onClick={() => setVideoId(null)}><X /></Button></div>
        <div ref={host} className="aspect-video min-h-[200px] w-full overflow-hidden rounded-lg border border-hairline bg-surface-raised" />
        <Button asChild variant="link" size="sm" className="mt-2 px-0"><a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener noreferrer">Open on YouTube<ExternalLink /></a></Button>
      </div> : null}
      {message ? <p role="status" className="mt-3 text-[13px] text-muted-foreground">{message}</p> : null}
      {error ? <p role="alert" className="mt-3 text-[13px] text-muted-foreground">{error}</p> : null}
    </section>
  );
}