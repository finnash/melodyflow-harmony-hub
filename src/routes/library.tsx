import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Heart, History, Play } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { usePlayer } from "@/lib/player";
import { usePrefs } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Your library — Cadence" },
      {
        name: "description",
        content: "Your saved songs and listening history, kept on your device and ready to play offline of accounts.",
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
  const [tab, setTab] = useState<"saved" | "recent">("saved");

  const recent = useMemo(() => {
    const byId = new Map(prefs.library.map((t) => [t.id, t]));
    return prefs.history.map((h) => byId.get(h.id)).filter((t): t is NonNullable<typeof t> => !!t);
  }, [prefs.history, prefs.library]);

  const list = tab === "saved" ? prefs.library : recent;

  return (
    <main className="page mx-auto max-w-md pt-[max(1.5rem,env(safe-area-inset-top))]">
      <h1 className="text-[30px] leading-none">Library</h1>

      <div className="mt-5 flex gap-2">
        {(
          [
            { id: "saved", label: "Saved", Icon: Heart },
            { id: "recent", label: "Recent", Icon: History },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-[13.5px] font-medium",
              tab === id ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline text-muted-foreground",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            {label}
          </button>
        ))}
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
          <ul className="mt-4 divide-y divide-hairline">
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
