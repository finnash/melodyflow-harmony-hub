import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Flame, Headphones, Music2 } from "lucide-react";
import { useSocialHub } from "@/hooks/use-social";
import { ListeningActivity, type ListeningPresence } from "@/components/ListeningActivity";
import { AvatarMark } from "@/components/AvatarMark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { effectivePresence, lastSeenLabel } from "@/lib/presence";
import demoBudAvatar from "@/assets/demo-bud-leo.jpg";
import demoCover from "@/assets/demo-afterglow-cover.jpg";

export const Route = createFileRoute("/_authenticated/profile/$userId")({
  head: () => ({
    meta: [
      { title: "Bud profile — Cadence" },
      { name: "description", content: "A private Cadence bud profile with music identity and live listening." },
      { property: "og:title", content: "Cadence bud profile" },
      { property: "og:description", content: "Private music identity shared between buds." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BudProfile,
});

const demoTrack: ListeningPresence = {
  track_title: "Afterglow",
  track_artist: "Leo Vale",
  track_album: "Night Signals",
  track_image: demoCover,
  track_duration: 238,
  playback_position: 97,
  playback_started_at: null,
  is_playing: true,
};

function BudProfile() {
  const { userId } = Route.useParams();
  const hub = useSocialHub();
  const demo = userId === "demo";
  const person = demo ? { user_id: "demo", username: "leovale", display_name: "Leo Vale", avatar_url: demoBudAvatar, custom_status: "Night drives, clean basslines.", score: 284_920, taste_score: 96 } : hub.data?.people.find((candidate) => candidate.user_id === userId);
  const presence = demo ? null : hub.data?.peoplePresence.find((candidate) => candidate.user_id === userId);
  const friendship = demo ? null : hub.data?.friendships.find((candidate) => candidate.requester_id === userId || candidate.addressee_id === userId);
  const state = demo ? "online" : effectivePresence(presence?.state, presence?.heartbeat_at);
  const track = demo ? demoTrack : presence ?? null;
  const presenceLabel = state === "online" ? (track?.is_playing && track.track_title ? "Online · listening now" : "Online now") : state === "idle" ? "Away" : lastSeenLabel(presence?.last_active_at);

  if (!person) return <main className="grid min-h-screen place-items-center px-6 text-center"><p className="text-[14px] text-muted-foreground">This profile is private or unavailable.</p></main>;

  return <main className="page app-frame relative z-10 pt-[max(1.25rem,env(safe-area-inset-top))]">
    <header className="flex items-center justify-between">
      <Button asChild size="icon" variant="outline" aria-label="Back home"><Link to="/"><ArrowLeft className="size-4" /></Link></Button>
      {demo ? <span className="rounded border border-hairline px-2 py-1 text-[9px] font-bold uppercase text-muted-foreground">Fictional demo</span> : <span className="eyebrow">Bud profile</span>}
    </header>

    <div className="profile-layout"><section className="relative min-w-0">
      
      <div className="relative">
        <div className="flex items-end justify-between">
          <AvatarMark src={person.avatar_url} name={person.display_name} state={state} size="lg" />
          <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[10px] font-bold text-primary">{Number(person.taste_score).toFixed(0)}% taste</span>
        </div>
        <h1 className="profile-name mt-6">{person.display_name}</h1>
        <p className="mt-2 text-[12px] text-muted-foreground">@{person.username ?? "cadence"}</p>
        <div className={cn("mt-4 flex items-center gap-2 text-[12px] font-semibold",state === "online" ? "text-presence-online" : "text-muted-foreground")}><span className="relative flex size-2"><span className={cn("relative size-2 rounded-full",state === "online" ? "bg-presence-online" : state === "idle" ? "bg-primary" : "bg-muted-foreground")} /></span>{presenceLabel}</div>
        {person.custom_status ? <p className="mt-4 border-t border-hairline pt-4 text-[13px] text-foreground/85">“{person.custom_status}”</p> : null}
      </div>
    </section>

    <div className="min-w-0"><section aria-labelledby="listening-heading">
      <div className="mb-3 flex items-center justify-between"><h2 id="listening-heading" className="font-sans text-[17px] font-bold">Playing on Cadence</h2><Headphones className="size-4 text-primary" /></div>
      <ListeningActivity presence={state === "offline" ? null : track} empty />
    </section>

    <section className="mt-8 grid grid-cols-3 border-y border-hairline py-5 text-center">
      <div><p className="text-[16px] font-bold break-all sm:text-[18px] tabular-nums">{person.score.toLocaleString()}</p><p className="mt-1 text-[9px] font-semibold text-muted-foreground">SCORE</p></div>
      <div className="border-x border-hairline"><p className="flex items-center justify-center gap-1 text-[16px] font-bold break-all sm:text-[18px] text-primary"><Flame className="size-4" />{demo ? 42 : friendship?.streak_days ?? 0}</p><p className="mt-1 text-[9px] font-semibold text-muted-foreground">DAY STREAK</p></div>
      <div><p className="text-[16px] font-bold break-all sm:text-[18px] text-presence-online">{Number(person.taste_score).toFixed(0)}%</p><p className="mt-1 text-[9px] font-semibold text-muted-foreground">TASTE</p></div>
    </section>

    </div></div>
  </main>;
}