import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Heart, History, ListMusic, Play, Plus } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { usePlayer } from "@/lib/player";
import {
  createCustomPlaylist,
  renameCustomPlaylist,
  usePrefs,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Your library — Cadence" },
      {
        name: "description",
        content: "Your saved songs and listening history on Cadence, kept on your device and one tap from playing.",
      },
      { property: "og:title", content: "Your library on Cadence" },
      { property: "og:description", content: "Saved songs and recent plays, one tap from playing." },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const { prefs } = usePrefs();
  const player = usePlayer();
  const [tab, setTab] = useState<string>("saved");
  const holdTimerRef = useRef<number | null>(null);
  const didHoldRef = useRef(false);

  const recent = useMemo(
    () => prefs.history.map((h) => h.track).filter(Boolean),
    [prefs.history],
  );
  const playlists = prefs.playlists ?? [];
  const likedLabel = prefs.likedName || "Liked";
  const activePlaylist = playlists.find((pl) => pl.id === tab);

  const list =
    tab === "saved" ? prefs.library : tab === "recent" ? recent : (activePlaylist?.tracks ?? []);

  const handleCreatePlaylist = () => {
    const name = window.prompt("Enter custom playlist name:");
    if (!name || !name.trim()) return;
    const created = createCustomPlaylist(name);
    if (created) setTab(created.id);
  };

  const startHoldRename = (id: string, currentName: string) => {
    didHoldRef.current = false;
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      didHoldRef.current = true;
      const next = window.prompt("Rename playlist:", currentName);
      if (next && next.trim()) renameCustomPlaylist(id, next);
    }, 500);
  };

  const cancelHoldRename = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  return (
    <main className="page app-frame relative z-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="text-[30px] leading-none">Library</h1>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("saved")}
          aria-pressed={tab === "saved"}
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-[13.5px] font-medium",
            tab === "saved" ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline text-muted-foreground",
          )}
        >
          <Heart className="size-3.5" aria-hidden />
          {likedLabel}
        </button>
        <button
          type="button"
          onClick={() => setTab("recent")}
          aria-pressed={tab === "recent"}
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-[13.5px] font-medium",
            tab === "recent" ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline text-muted-foreground",
          )}
        >
          <History className="size-3.5" aria-hidden />
          Recent
        </button>
        {playlists.map((pl) => (
          <button
            key={pl.id}
            type="button"
            onPointerDown={() => startHoldRename(pl.id, pl.name)}
            onPointerUp={cancelHoldRename}
            onPointerLeave={cancelHoldRename}
            onPointerCancel={cancelHoldRename}
            onContextMenu={(e) => {
              e.preventDefault();
              const next = window.prompt("Rename playlist:", pl.name);
              if (next && next.trim()) renameCustomPlaylist(pl.id, next);
            }}
            onClick={() => {
              if (didHoldRef.current) {
                didHoldRef.current = false;
                return;
              }
              setTab(pl.id);
            }}
            aria-pressed={tab === pl.id}
            className={cn(
              "flex select-none items-center gap-1.5 rounded-full border px-4 py-2.5 text-[13.5px] font-medium",
              tab === pl.id ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline text-muted-foreground",
            )}
          >
            <ListMusic className="size-3.5" aria-hidden />
            {pl.name}
          </button>
        ))}
        <button
          type="button"
          onClick={handleCreatePlaylist}
          className="flex items-center gap-1.5 rounded-full border border-dashed border-primary/50 px-4 py-2.5 text-[13.5px] font-medium text-primary hover:bg-primary/10"
        >
          <Plus className="size-3.5" aria-hidden />
          New playlist
        </button>
      </div>

      {list.length ? (
        <>
          <button
            type="button"
            onClick={() => player.playQueue(list, 0)}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-[14.5px] font-semibold text-primary-foreground"
          >
            <Play className="size-4" aria-hidden /> Play all
          </button>
          <ul className="mt-4 grid divide-y divide-hairline md:grid-cols-2 md:gap-x-8 md:divide-y-0">
            {list.map((track, i) => (
              <li key={track.id}>
                <TrackRow track={track} onPlay={() => player.playQueue(list, i)} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="mt-16 rounded-2xl border border-hairline bg-surface p-8 text-center">
          <p className="text-[16px]">
            {tab === "saved" ? "No saved songs yet" : "Nothing played yet"}
          </p>
          <p className="mt-2 text-[13.5px] text-muted-foreground">
            {tab === "saved"
              ? "Tap the heart on any track and it lands here."
              : "Songs you play show up here automatically."}
          </p>
        </div>
      )}
    </main>
  );
}
