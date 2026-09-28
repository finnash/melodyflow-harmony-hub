import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Flame, Headphones, Music2 } from "lucide-react";
import { useSocialHub } from "@/hooks/use-social";
import { ListeningActivity, type ListeningPresence } from "@/components/ListeningActivity";
import { AvatarMark } from "@/components/AvatarMark";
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
  const presenceLabel = state === "online" ? "Online · listening now" : state === "idle" ? "Away" : lastSeenLabel(presence?.last_active_at);

  if (!person) return <main className="grid min-h-screen place-items-center px-6 text-center"><p className="text-[14px] text-muted-foreground">This profile is private or unavailable.</p></main>;

  return <main className="page mx-auto max-w-md pt-[max(1.25rem,env(safe-area-inset-top))]">
    <header className="flex items-center justify-between">
      <Link to="/" aria-label="Back home" className="grid size-10 place-items-center rounded-full border border-hairline"><ArrowLeft className="size-4" /></Link>
      {demo ? <span className="rounded border border-hairline px-2 py-1 text-[9px] font-bold uppercase text-muted-foreground">Fictional demo</span> : <span className="eyebrow">Bud profile</span>}
    </header>

    <section className="relative mt-6 overflow-hidden rounded-2xl border border-hairline bg-surface p-5 shadow-lift">
      {track?.track_image ? <img src={track.track_image} alt="" className="absolute inset-0 size-full scale-125 object-cover opacity-10 blur-3xl" /> : null}
      <div className="relative">
        <div className="flex items-end justify-between">
          <AvatarMark src={person.avatar_url} name={person.display_name} state={state} size="lg" />
          <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[10px] font-bold text-primary">{Number(person.taste_score).toFixed(0)}% taste</span>
        </div>
        <h1 className="mt-5 font-sans text-[30px] font-bold leading-none">{person.display_name}</h1>
        <p className="mt-2 text-[12px] text-muted-foreground">@{person.username ?? "cadence"}</p>
        <div className="mt-4 flex items-center gap-2 text-[11px] font-semibold text-presence-online"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-presence-online opacity-50" /><span className="relative size-2 rounded-full bg-presence-online" /></span>{presenceLabel}</div>
        {person.custom_status ? <p className="mt-4 border-t border-hairline pt-4 text-[13px] text-foreground/85">“{person.custom_status}”</p> : null}
      </div>
    </section>

    <section className="mt-7" aria-labelledby="listening-heading">
      <div className="mb-3 flex items-center justify-between"><h2 id="listening-heading" className="font-sans text-[17px] font-bold">Playing on Cadence</h2><Headphones className="size-4 text-primary" /></div>
      <ListeningActivity presence={track} empty />
    </section>

    <section className="mt-8 grid grid-cols-3 border-y border-hairline py-5 text-center">
      <div><p className="text-[18px] font-bold tabular-nums">{person.score.toLocaleString()}</p><p className="mt-1 text-[9px] font-semibold text-muted-foreground">SCORE</p></div>
      <div className="border-x border-hairline"><p className="flex items-center justify-center gap-1 text-[18px] font-bold text-primary"><Flame className="size-4" />{demo ? 42 : friendship?.streak_days ?? 0}</p><p className="mt-1 text-[9px] font-semibold text-muted-foreground">DAY STREAK</p></div>
      <div><p className="text-[18px] font-bold text-presence-online">{Number(person.taste_score).toFixed(0)}%</p><p className="mt-1 text-[9px] font-semibold text-muted-foreground">TASTE</p></div>
    </section>

    <section className="mt-8">
      <p className="eyebrow">Song of the day</p>
      <div className="mt-3 flex items-center gap-3 border-y border-hairline py-3">
        {track?.track_image ? <img src={track.track_image} alt="" className="size-14 rounded-lg object-cover" /> : <span className="grid size-14 place-items-center rounded-lg bg-surface"><Music2 className="size-5 text-primary" /></span>}
        <div className="min-w-0"><p className="truncate text-[14px] font-semibold">{track?.track_title ?? "No pick yet"}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{track?.track_artist ?? "Check back later"}</p></div>
      </div>
    </section>
  </main>;
}