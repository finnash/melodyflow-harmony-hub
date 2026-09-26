import { Link } from "@tanstack/react-router";
import { AvatarMark } from "./AvatarMark";
import { ListeningActivity, type ListeningPresence } from "./ListeningActivity";
import { cn } from "@/lib/utils";

export type PreviewPerson = { user_id: string; username: string | null; display_name: string; avatar_url?: string | null; custom_status: string; score: number; taste_score: number };

export function ProfilePreview({ person, state = "offline", lastSeen, track, streak = 0 }: { person: PreviewPerson; state?: "online" | "idle" | "offline"; lastSeen?: string; track?: ListeningPresence | null; streak?: number }) {
  const presenceLabel = state === "online" ? "Online now" : state === "idle" ? "Away" : lastSeen ?? "Offline";
  return <article className="rounded-lg border border-hairline bg-surface p-4">
    <div className="flex items-center gap-3"><AvatarMark src={person.avatar_url} name={person.display_name} state={state} /><div className="min-w-0 flex-1"><div className="flex items-baseline gap-2"><p className="truncate font-sans text-[15px] font-semibold">{person.display_name}</p>{streak > 0 ? <span className="text-[11px] text-primary">{streak} day streak</span> : null}</div><p className="mt-0.5 text-[12px] text-muted-foreground">@{person.username ?? "claiming"}</p><span className={cn("mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-semibold", state === "online" ? "border-presence-online/40 bg-presence-online/10 text-presence-online" : "border-hairline text-muted-foreground")}><span className={cn("size-1.5 rounded-full", state === "online" ? "bg-presence-online" : state === "idle" ? "bg-primary" : "bg-muted-foreground")} />{presenceLabel}</span></div></div>
    {person.custom_status ? <p className="mt-3 text-[13px] text-muted-foreground">{person.custom_status}</p> : null}
    {track?.track_title ? <div className="mt-4"><ListeningActivity presence={track} /></div> : null}
    <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3 text-[11px]"><span>Score <strong className="font-semibold text-foreground">{person.score.toLocaleString()}</strong></span><span>Taste <strong className="font-semibold text-primary">{Number(person.taste_score).toFixed(0)}%</strong></span><Link to="/profile/$userId" params={{ userId: person.user_id }} className="font-semibold text-primary">Full profile</Link></div>
  </article>;
}