import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Music2 } from "lucide-react";
import { useSocialHub } from "@/hooks/use-social";
import { supabase } from "@/integrations/supabase/client";
import { effectivePresence, lastSeenLabel } from "@/lib/presence";
import { homeBudIds } from "@/lib/home-buds";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { ListeningActivity, type ListeningPresence } from "@/components/ListeningActivity";
import { AvatarMark } from "@/components/AvatarMark";
import { cn } from "@/lib/utils";
import demoAvatar from "@/assets/demo-bud-leo.jpg";
import demoCover from "@/assets/demo-afterglow-cover.jpg";

type Entry = { id: string; name: string; username: string | null; avatar: string | null; state: "online" | "idle" | "offline"; lastActive: string | undefined; track: ListeningPresence | null; demo: boolean };
const demo: Entry = { id: "demo", name: "Leo Vale", username: "leovale", avatar: demoAvatar, state: "online", lastActive: undefined, demo: true, track: { track_title: "Afterglow", track_artist: "Leo Vale", track_image: demoCover, track_duration: 238, playback_position: 97, is_playing: true } };

function Circle({ entry }: { entry: Entry }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const lastTap = useRef(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearClose = () => { if (closeTimer.current) clearTimeout(closeTimer.current); };
  useEffect(() => () => clearClose(), []);
  const status = entry.state === "online" ? "Online now" : entry.state === "idle" ? "Away" : lastSeenLabel(entry.lastActive);
  const playing = entry.state !== "offline" && entry.track?.is_playing;
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverAnchor asChild>
      <div className="relative" onMouseEnter={() => { clearClose(); setOpen(true); }} onMouseLeave={() => { closeTimer.current = setTimeout(() => setOpen(false), 240); }}>
        <Button variant="ghost" className="home-bud-circle" aria-label={`${entry.name} status${entry.demo ? ' (fictional demo)' : ''}`} aria-expanded={open} onFocus={() => setOpen(true)} onClick={() => {
          const now = Date.now();
          if (lastTap.current && now - lastTap.current < 400) { lastTap.current = 0; setOpen(false); void navigate({ to: "/profile/$userId", params: {userId: entry.id} }); }
          else { lastTap.current = now; setOpen(true); }
        }}>
          <AvatarMark src={entry.avatar} name={entry.name} state={entry.state} size="sm" />
        </Button>
        {playing ? <span className="home-bud-cloud" aria-label={`${entry.track?.track_title} playing`}><Music2 className="size-2.5" /></span> : null}
      </div>
    </PopoverAnchor>
    <PopoverContent align="end" sideOffset={12} collisionPadding={16} className="w-[min(320px,calc(100vw-32px))] rounded-lg border-hairline bg-popover/95 p-4 shadow-player backdrop-blur-xl" onOpenAutoFocus={e => e.preventDefault()} onCloseAutoFocus={e => e.preventDefault()} onMouseEnter={clearClose} onMouseLeave={() => setOpen(false)}>
      <div className="flex items-center gap-3"><AvatarMark src={entry.avatar} name={entry.name} state={entry.state} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-[15px] font-bold">{entry.name}</p><p className="mt-0.5 text-[11px] text-muted-foreground">@{entry.username ?? "listener"}</p></div><Button asChild variant="ghost" size="icon" aria-label={`Open ${entry.name} profile`}><Link to="/profile/$userId" params={{userId:entry.id}}><ArrowUpRight className="size-4" /></Link></Button></div>
      <p className={cn("mt-4 text-[12px] font-semibold", entry.state === "online" ? "text-presence-online" : entry.state === "idle" ? "text-primary" : "text-muted-foreground")}>{status}</p>
      {entry.lastActive ? <p className="mt-1 text-[10px] text-muted-foreground">Last active <time dateTime={entry.lastActive}>{new Date(entry.lastActive).toLocaleString(undefined, {month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</time></p> : null}
      {entry.demo ? <p className="mt-1 text-[10px] text-muted-foreground">Fictional demo · sample listening activity</p> : null}
      {entry.state !== "offline" && entry.track?.track_title ? <div className="mt-3"><ListeningActivity presence={entry.track} compact /></div> : null}
    </PopoverContent>
  </Popover>;
}

export function BudCircles() {
  const session = useQuery({queryKey:["home-session"], queryFn: async () => { const {data} = await supabase.auth.getUser(); return data.user?.id ?? null; }, retry:false});
  const hub = useSocialHub(Boolean(session.data));
  const [clock, setClock] = useState(0);
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  void clock;
  const entries: Entry[] = [];
  if (session.data && hub.data) for (const id of homeBudIds(hub.data.userId, hub.data.friendships)) {
    const person = hub.data.people.find(p => p.user_id === id);
    if (!person) continue;
    const presence = hub.data.peoplePresence.find(p => p.user_id === id);
    entries.push({id, name:person.display_name,username:person.username,avatar:person.avatar_url,state:effectivePresence(presence?.state,presence?.heartbeat_at),lastActive:presence?.last_active_at,track:presence ?? null,demo:false});
  }
  const visible = entries.length ? entries : [demo];
  return <div className="home-bud-group" aria-label="Buds status"><div className="flex items-center gap-1">{visible.map(entry => <Circle key={entry.id} entry={entry} />)}</div>{!entries.length ? <span className="text-[9px] text-muted-foreground">Demo</span> : null}</div>;
}
