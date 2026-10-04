import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Forward, Link2, ShieldCheck } from "lucide-react";
import { songLink } from "@/lib/share-link.functions";
import type { Track } from "@/lib/music";
import { sendSong } from "@/lib/social.functions";
import { useSocialHub } from "@/hooks/use-social";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AvatarMark } from "./AvatarMark";

export function ShareSongDialog({ track, trigger }: { track: Track; trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [mode, setMode] = useState<"share" | "approval">("share");
  const [message, setMessage] = useState("");
  const hub = useSocialHub(open && signedIn);
  const send = useServerFn(sendSong);

  useEffect(() => {
    if (!open) return;
    void supabase.auth.getUser().then(({ data }) => {
      setSignedIn(Boolean(data.user));
      setAuthChecked(true);
    });
  }, [open]);

  const buds = (hub.data?.friendships ?? [])
    .filter((friendship) => friendship.state === "accepted")
    .map((friendship) => {
      const id = friendship.requester_id === hub.data?.userId ? friendship.addressee_id : friendship.requester_id;
      return hub.data?.people.find((person) => person.user_id === id);
    })
    .filter((person): person is NonNullable<typeof person> => Boolean(person));

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setMessage(""); }}>
      <DialogTrigger asChild>{trigger ?? <Button size="icon" variant="ghost" aria-label="Share song"><Forward className="size-4" /></Button>}</DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] max-w-sm border-hairline bg-background p-5">
        <DialogHeader><DialogTitle className="font-sans text-[20px] font-bold">Send this song</DialogTitle></DialogHeader>
        <div className="flex items-center gap-3 border-y border-hairline py-3"><img src={track.image} alt="" className="size-14 rounded-lg object-cover" /><div className="min-w-0"><p className="truncate text-[14px] font-semibold">{track.title}</p><p className="mt-1 truncate text-[11px] text-muted-foreground">{track.artist}</p></div></div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl border border-hairline bg-surface/70 p-2 pl-3">
            <Link2 className="size-4 shrink-0 text-primary" />
            <p className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">{songLink(track.id)}</p>
            <Button size="sm" variant="outline" className="shrink-0" onClick={async () => {
              const url = songLink(track.id);
              try {
                await navigator.clipboard.writeText(url);
                setMessage("Song link copied");
              } catch {
                const area = document.createElement("textarea");
                area.value = url;
                area.style.position = "fixed";
                area.style.opacity = "0";
                document.body.appendChild(area);
                area.focus();
                area.select();
                const copied = document.execCommand("copy");
                area.remove();
                setMessage(copied ? "Song link copied" : "Long-press the link to copy it");
              }
            }}>Copy</Button>
          </div>
          {typeof navigator.share === "function" ? <Button variant="outline" className="w-full gap-2" onClick={async () => { try { await navigator.share({ title: track.title, url: songLink(track.id) }); } catch { /* share cancelled */ } }}><Forward className="size-4" />Share to another app</Button> : null}
        </div>
        {authChecked && !signedIn ? <div className="py-5 text-center"><p className="text-[13px] text-muted-foreground">Sign in to send songs and approval requests to buds.</p><Button asChild className="mt-4 w-full"><Link to="/auth">Sign in to share</Link></Button></div> : null}
        {signedIn ? <><div className="grid grid-cols-2 gap-2"><Button variant={mode === "share" ? "default" : "outline"} onClick={() => setMode("share")}>Quick share</Button><Button variant={mode === "approval" ? "default" : "outline"} onClick={() => setMode("approval")} className="gap-1.5"><ShieldCheck className="size-4" />Get verdict</Button></div>{mode === "approval" ? <p className="text-[11px] text-muted-foreground">Your bud has three days to listen, accept, or deny.</p> : null}<div className="max-h-64 space-y-1 overflow-y-auto">{buds.map((person) => <Button key={person.user_id} variant="ghost" onClick={async () => { setMessage(""); try { await send({ data: { userId: person.user_id, kind: mode, track } }); setMessage(`Sent to ${person.display_name}`); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not send"); } }} className="h-auto w-full justify-start gap-3 border-b border-hairline px-0 py-3"><AvatarMark src={person.avatar_url} name={person.display_name} size="sm" /><span className="min-w-0 flex-1 text-left"><span className="block truncate text-[13px]">{person.display_name}</span><span className="text-[11px] font-normal text-muted-foreground">@{person.username}</span></span><Forward className="size-4 text-primary" /></Button>)}{hub.isLoading ? <p className="py-8 text-center text-[12px] text-muted-foreground">Loading buds…</p> : null}{!hub.isLoading && !buds.length ? <p className="py-8 text-center text-[12px] text-muted-foreground">Add a bud before sharing songs.</p> : null}</div>{message ? <p className="text-[12px] text-primary">{message}</p> : null}</> : null}
      </DialogContent>
    </Dialog>
  );
}