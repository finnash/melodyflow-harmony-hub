import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSocialHub } from "@/hooks/use-social";
import { effectivePresence, lastSeenLabel, type PresenceState } from "@/lib/presence";
import { AvatarMark } from "./AvatarMark";
import { ListeningActivity, type ListeningPresence } from "./ListeningActivity";
import { cn } from "@/lib/utils";

type BudPresence = ListeningPresence & {
  user_id: string;
  state: PresenceState;
  heartbeat_at: string;
  last_active_at: string;
};

export function HomeBudActivity() {
  const [signedIn, setSignedIn] = useState(false);
  const hub = useSocialHub(signedIn);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.user));
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(Boolean(session?.user));
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const buds = useMemo(() => {
    if (!hub.data) return [];
    const acceptedIds = new Set(
      hub.data.friendships
        .filter((friendship) => friendship.state === "accepted")
        .map((friendship) => friendship.requester_id === hub.data.userId ? friendship.addressee_id : friendship.requester_id),
    );
    return hub.data.people
      .filter((person) => acceptedIds.has(person.user_id))
      .map((person) => {
        const presence = hub.data.peoplePresence.find((row) => row.user_id === person.user_id) as BudPresence | undefined;
        const state = effectivePresence(presence?.state, presence?.heartbeat_at);
        return { person, presence, state };
      })
      .sort((a, b) => {
        const rank = (item: typeof a) => item.presence?.is_playing ? 0 : item.state === "online" ? 1 : item.state === "idle" ? 2 : 3;
        return rank(a) - rank(b) || new Date(b.presence?.last_active_at ?? 0).getTime() - new Date(a.presence?.last_active_at ?? 0).getTime();
      });
  }, [hub.data]);

  if (!signedIn || hub.isLoading) return null;

  return (
    <section className="mt-7" aria-labelledby="buds-live-heading">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Together, right now</p>
          <h2 id="buds-live-heading" className="mt-1.5 font-sans text-[20px] font-bold">Buds live now</h2>
        </div>
        <Link to="/buds" className="flex items-center gap-1 text-[12px] font-semibold text-primary">
          All buds <ChevronRight className="size-3.5" />
        </Link>
      </header>

      {!buds.length ? (
        <Link to="/buds" className="mt-3 flex items-center gap-3 rounded-lg border border-hairline bg-surface p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-raised text-primary"><Users className="size-4" /></span>
          <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">Find your first bud</span><span className="mt-1 block text-[11px] text-muted-foreground">Their live music and last seen status will appear here.</span></span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      ) : (
        <div className="mt-3 space-y-3">
          {buds.slice(0, 4).map(({ person, presence, state }) => {
            const label = state === "online" ? "Online now" : state === "idle" ? "Away" : lastSeenLabel(presence?.last_active_at);
            return (
              <article key={person.user_id} className="rounded-lg border border-hairline bg-surface p-3">
                <Link to="/profile/$userId" params={{ userId: person.user_id }} className="flex items-center gap-3">
                  <AvatarMark src={person.avatar_url} name={person.display_name} state={state} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold">{person.display_name}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">@{person.username ?? "cadence"}</span>
                  </span>
                  <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-[10px] font-semibold", state === "online" ? "text-presence-online" : state === "idle" ? "text-primary" : "text-muted-foreground")}>
                    <span className={cn("size-2 rounded-full", state === "online" ? "bg-presence-online shadow-presence-online" : state === "idle" ? "bg-primary" : "bg-muted-foreground")} />
                    {label}
                  </span>
                </Link>
                {presence?.track_title ? <div className="mt-3"><ListeningActivity presence={presence} /></div> : (
                  <p className="mt-3 border-t border-hairline pt-3 text-[11px] text-muted-foreground">Not listening right now</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}