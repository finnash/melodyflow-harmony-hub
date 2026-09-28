import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Music2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSocialHub } from "@/hooks/use-social";
import { effectivePresence, lastSeenLabel, type PresenceState } from "@/lib/presence";
import { AvatarMark } from "./AvatarMark";
import { ListeningActivity, type ListeningPresence } from "./ListeningActivity";
import { cn } from "@/lib/utils";
import demoBudAvatar from "@/assets/demo-bud-leo.jpg";
import demoCover from "@/assets/demo-afterglow-cover.jpg";

type BudPresence = ListeningPresence & {
  user_id: string;
  state: PresenceState;
  heartbeat_at: string;
  last_active_at: string;
};

const demoPresence: BudPresence = {
  user_id: "demo",
  state: "online",
  heartbeat_at: new Date().toISOString(),
  last_active_at: new Date().toISOString(),
  track_title: "Afterglow",
  track_artist: "Leo Vale",
  track_album: "Night Signals",
  track_image: demoCover,
  track_duration: 238,
  playback_position: 97,
  playback_started_at: null,
  is_playing: true,
};

const demoPerson = {
  user_id: "demo",
  username: "leovale",
  display_name: "Leo Vale",
  avatar_url: demoBudAvatar,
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

  const visibleBuds = buds.length ? buds : [{ person: demoPerson, presence: demoPresence, state: "online" as const }];
  const featured = visibleBuds[0];
  const isDemo = !buds.length;

  return (
    <section className="mt-7" aria-labelledby="buds-live-heading">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Your circle</p>
          <h2 id="buds-live-heading" className="mt-1 font-sans text-[20px] font-bold">Buds live now</h2>
        </div>
        <span className="rounded-full border border-presence-online/30 bg-presence-online/10 px-2.5 py-1 text-[10px] font-bold uppercase text-presence-online">{buds.length || 1} active</span>
      </header>

      <div className="no-scrollbar mt-4 flex gap-4 overflow-x-auto pb-2">
        {visibleBuds.slice(0, 5).map(({ person, state }, index) => (
          <Link key={person.user_id} to="/profile/$userId" params={{ userId: person.user_id }} className={cn("flex w-16 shrink-0 flex-col items-center gap-2", index > 0 && "opacity-70")}>
            <span className={cn("relative rounded-full p-0.5", state === "online" ? "bg-presence-online" : "bg-surface-raised")}>
              {state === "online" ? <span className="absolute inset-0 animate-ping rounded-full border border-presence-online opacity-20" /> : null}
              <img src={person.avatar_url ?? ""} alt="" loading="lazy" width={64} height={64} className="relative size-16 rounded-full border-2 border-background bg-surface-raised object-cover" />
              <span className={cn("absolute bottom-1 right-0 size-3.5 rounded-full border-2 border-background", state === "online" ? "bg-presence-online" : state === "idle" ? "bg-primary" : "bg-muted-foreground")} />
            </span>
            <span className="max-w-16 truncate text-[11px] font-semibold">{person.display_name.split(" ")[0]}</span>
          </Link>
        ))}
        <Link to="/buds" className="flex w-16 shrink-0 flex-col items-center gap-2">
          <span className="grid size-[4.25rem] place-items-center rounded-full border border-hairline bg-surface text-primary"><ChevronRight className="size-5" /></span>
          <span className="text-[11px] text-muted-foreground">All buds</span>
        </Link>
      </div>

      {featured ? <article className="relative mt-3 overflow-hidden rounded-2xl border border-hairline bg-surface shadow-lift">
        {featured.presence?.track_image ? <img src={featured.presence.track_image} alt="" className="absolute inset-0 size-full scale-125 object-cover opacity-10 blur-2xl" /> : null}
        <div className="relative p-4">
          <Link to="/profile/$userId" params={{ userId: featured.person.user_id }} className="flex items-center gap-3">
            <AvatarMark src={featured.person.avatar_url} name={featured.person.display_name} state={featured.state} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2"><strong className="truncate text-[14px]">{featured.person.display_name}</strong>{isDemo ? <span className="rounded border border-hairline px-1.5 py-0.5 text-[8px] font-bold uppercase text-muted-foreground">Demo</span> : null}</span>
              <span className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold text-presence-online"><span className="size-1.5 rounded-full bg-presence-online shadow-presence-online" />Listening now</span>
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
          {featured.presence?.track_title ? <div className="mt-4"><ListeningActivity presence={featured.presence} compact /></div> : <div className="mt-4 flex items-center gap-2 border-t border-hairline pt-3 text-[11px] text-muted-foreground"><Music2 className="size-3.5" />Not listening right now</div>}
        </div>
      </article> : null}

      {!buds.length ? <Link to="/buds" className="mt-3 block text-center text-[11px] font-semibold text-primary">Add a bud to replace this demo</Link> : null}
    </section>
  );
}