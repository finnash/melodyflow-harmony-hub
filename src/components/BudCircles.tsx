import { useRef, useState, useCallback, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Music2 } from "lucide-react";
import { useSocialHub } from "@/hooks/use-social";
import { effectivePresence, lastSeenLabel } from "@/lib/presence";
import { cn } from "@/lib/utils";
import demoBudAvatar from "@/assets/demo-bud-leo.jpg";
import demoCover from "@/assets/demo-afterglow-cover.jpg";

/** A bud entry we show as a circle. */
type BudEntry = {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  state: "online" | "idle" | "offline";
  lastActive?: string;
  trackTitle?: string | null;
  trackArtist?: string | null;
  trackImage?: string | null;
  isPlaying: boolean;
  isDemo?: boolean;
};

/** Demo bud always shown when signed-in user has no buds yet. */
const DEMO_BUD: BudEntry = {
  userId: "demo",
  displayName: "Leo",
  avatarUrl: demoBudAvatar,
  state: "online",
  trackTitle: "Afterglow",
  trackArtist: "Leo Vale",
  trackImage: demoCover,
  isPlaying: true,
  isDemo: true,
};

function Avatar({ entry }: { entry: BudEntry }) {
  const dot =
    entry.state === "online"
      ? "bg-presence-online shadow-presence-online"
      : entry.state === "idle"
        ? "bg-primary"
        : "bg-muted-foreground";

  return (
    <span className="relative block size-full">
      <span
        className={cn(
          "grid size-full overflow-hidden rounded-full border",
          entry.state === "online"
            ? "border-presence-online"
            : entry.state === "idle"
              ? "border-primary"
              : "border-hairline",
        )}
      >
        {entry.avatarUrl ? (
          <img src={entry.avatarUrl} alt={entry.displayName} className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center bg-surface-raised">
            <Music2 className="size-1/3 text-primary" />
          </span>
        )}
      </span>
      <span
        className={cn(
          "absolute bottom-0 right-0 size-3 rounded-full border-2 border-background",
          dot,
        )}
      />
    </span>
  );
}

function PopupCard({
  entry,
  onClose,
}: {
  entry: BudEntry;
  onClose: () => void;
}) {
  const statusLine =
    entry.state === "online"
      ? "Online now"
      : entry.state === "idle"
        ? "Away"
        : lastSeenLabel(entry.lastActive);

  return (
    <div
      role="dialog"
      aria-label={`${entry.displayName}'s status`}
      className="bud-popup"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* header */}
      <div className="flex items-center gap-2.5">
        <span className="size-9 shrink-0 overflow-hidden rounded-full border border-hairline">
          {entry.avatarUrl ? (
            <img src={entry.avatarUrl} alt="" className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center bg-surface-raised">
              <Music2 className="size-4 text-primary" />
            </span>
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold leading-tight">{entry.displayName}</p>
          <p
            className={cn(
              "mt-0.5 text-[10px] font-semibold",
              entry.state === "online"
                ? "text-presence-online"
                : entry.state === "idle"
                  ? "text-primary"
                  : "text-muted-foreground",
            )}
          >
            {statusLine}
          </p>
        </div>
        {entry.isDemo && (
          <span className="ml-auto shrink-0 rounded border border-hairline px-1.5 py-0.5 text-[8px] font-bold uppercase text-muted-foreground">
            Demo
          </span>
        )}
      </div>

      {/* now playing */}
      {entry.trackTitle ? (
        <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-primary/25 bg-surface p-2">
          {entry.trackImage ? (
            <img src={entry.trackImage} alt="" className="size-9 shrink-0 rounded-md object-cover" />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold leading-tight">{entry.trackTitle}</p>
            <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{entry.trackArtist}</p>
          </div>
          {entry.isPlaying ? (
            <span className="flex shrink-0 items-end gap-[2px]" aria-label="Playing">
              {[2, 4, 3].map((h, i) => (
                <span
                  key={i}
                  className="w-[2px] animate-listening-bar rounded-full bg-presence-online"
                  style={{ height: `${h * 3}px`, animationDelay: `${i * 120}ms` }}
                />
              ))}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* tap hint */}
      <p className="mt-2 text-center text-[9px] text-muted-foreground">Double-tap to open profile</p>
    </div>
  );
}

function BudCircle({ entry }: { entry: BudEntry }) {
  const [open, setOpen] = useState(false);
  const tapRef = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const navigate = useNavigateRef();

  const handleTap = useCallback(() => {
    // clear auto-close if already showing
    if (closeTimer.current) window.clearTimeout(closeTimer.current);

    if (tapRef.current) {
      // second tap within 400ms — double-tap → open profile
      window.clearTimeout(tapRef.current);
      tapRef.current = null;
      setOpen(false);
      navigate(entry.userId);
      return;
    }

    tapRef.current = window.setTimeout(() => {
      tapRef.current = null;
      setOpen((prev) => !prev);
    }, 220);

    if (!open) {
      // auto-close popup after 5 s
      closeTimer.current = window.setTimeout(() => setOpen(false), 5_000);
    }
  }, [open, entry.userId, navigate]);

  // close on outside pointer
  useEffect(() => {
    if (!open) return;
    const handler = () => setOpen(false);
    window.addEventListener("pointerdown", handler);
    return () => window.removeEventListener("pointerdown", handler);
  }, [open]);

  return (
    <span className="bud-circle-wrap">
      <button
        type="button"
        aria-label={`${entry.displayName}'s status — tap to see, double-tap to open profile`}
        className="bud-circle"
        onClick={handleTap}
      >
        <Avatar entry={entry} />
      </button>
      {open ? <PopupCard entry={entry} onClose={() => setOpen(false)} /> : null}
    </span>
  );
}

/** Tiny hook returning a stable navigate callback without importing useNavigate into every render. */
function useNavigateRef() {
  // We only need push-navigation; use the router's history.
  // Because this is inside a file-route component tree, window.history is fine.
  return useCallback((userId: string) => {
    if (userId === "demo") {
      window.location.href = `/profile/${userId}`;
    } else {
      window.location.href = `/profile/${userId}`;
    }
  }, []);
}

/** Up to 4 bud circles for the Home header. Only shown when signed-in (hub available). */
export function BudCircles() {
  const hub = useSocialHub();

  // Build entries from real accepted buds
  const entries: BudEntry[] = [];

  if (hub.data) {
    const { friendships, people, peoplePresence } = hub.data;
    const accepted = friendships.filter((f) => f.state === "accepted");

    for (const f of accepted) {
      const otherId =
        f.requester_id === hub.data.userId ? f.addressee_id : f.requester_id;
      const person = people.find((p) => p.user_id === otherId);
      const presence = peoplePresence.find((p) => p.user_id === otherId);
      if (!person) continue;

      const state = effectivePresence(presence?.state, presence?.heartbeat_at);
      entries.push({
        userId: otherId,
        displayName: person.display_name,
        avatarUrl: person.avatar_url ?? null,
        state,
        lastActive: presence?.last_active_at,
        trackTitle: presence?.track_title ?? null,
        trackArtist: presence?.track_artist ?? null,
        trackImage: presence?.track_image ?? null,
        isPlaying: presence?.is_playing ?? false,
      });
    }

    // Sort: playing > online > idle > offline
    entries.sort((a, b) => {
      const rank = (e: BudEntry) =>
        e.isPlaying ? 0 : e.state === "online" ? 1 : e.state === "idle" ? 2 : 3;
      return rank(a) - rank(b);
    });
  }

  // Show demo bud when there are no real buds
  const showDemo = hub.data && entries.length === 0;
  const visible = showDemo ? [DEMO_BUD] : entries.slice(0, 4);

  if (!hub.data && !hub.isLoading) return null; // signed-out → nothing
  if (hub.isLoading) {
    return (
      <div className="flex gap-1.5">
        {[0, 1].map((i) => (
          <span key={i} className="size-8 animate-pulse rounded-full bg-surface-raised" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      {visible.map((entry) => (
        <BudCircle key={entry.userId} entry={entry} />
      ))}
    </div>
  );
}
