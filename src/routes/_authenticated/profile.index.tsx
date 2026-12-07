import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronRight, Palette, Settings, UserRoundSearch, LogOut, Pencil, Star } from "lucide-react";
import { CADENCE_ACCENTS, CADENCE_THEMES, THEME_ORDER } from "@/design-system/tokens";
import { usePrefs } from "@/lib/store";
import { ensureMyProfile } from "@/lib/social.functions";
import { useSocialHub } from "@/hooks/use-social";
import { AvatarMark } from "@/components/AvatarMark";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ListeningActivity } from "@/components/ListeningActivity";
import { effectivePresence, lastSeenLabel } from "@/lib/presence";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/profile/")({
  head: () => ({
    meta: [
      { title: "Your profile — Cadence" },
      { name: "description", content: "Your Cadence music identity, live listening, score, taste and buds." },
      { property: "og:title", content: "Your Cadence profile" },
      { property: "og:description", content: "Your music identity, live listening and social score." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function badge(score: number) {
  if (score >= 1_000_000) return { label: "Headliner", color: "text-primary border-primary/40 bg-primary/10" };
  if (score >= 100_000) return { label: "Curator", color: "text-presence-online border-presence-online/40 bg-presence-online/10" };
  if (score >= 10_000) return { label: "Selector", color: "text-primary border-primary/40 bg-primary/10" };
  return { label: "First Listen", color: "text-muted-foreground border-hairline bg-surface-raised" };
}

function StatCell({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 py-4">
      <p className={cn("text-[18px] font-bold tabular-nums leading-tight break-all sm:text-[22px]", accent && "text-primary")}>
        {value}
      </p>
      <p className="text-[9px] font-bold uppercase text-muted-foreground">{label}</p>
    </div>
  );
}

function ProfilePage() {
  const ensure = useServerFn(ensureMyProfile);
  const hub = useSocialHub();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { prefs } = usePrefs();
  const activeTheme = CADENCE_THEMES[prefs.theme || "neutral"];
  const activeAccent = CADENCE_ACCENTS[prefs.accent || "ocean"];

  useEffect(() => {
    if (!hub.isLoading && !hub.data?.profile)
      void ensure({ data: {} }).then(() => queryClient.invalidateQueries({ queryKey: ["social-hub"] }));
  }, [hub.isLoading, hub.data?.profile, ensure, queryClient]);

  if (hub.isLoading || !hub.data?.profile)
    return (
      <main className="grid min-h-screen place-items-center">
        <p className="text-[14px] text-muted-foreground">Loading your profile…</p>
      </main>
    );

  const { profile, dailySong, listening } = hub.data;
  const presenceState = effectivePresence(hub.data.presence?.state, hub.data.presence?.heartbeat_at);
  const minutes = Math.floor(listening.reduce((sum, row) => sum + row.listened_seconds, 0) / 60);
  const { label: badgeLabel, color: badgeColor } = badge(profile.score);

  return <main className="page app-frame relative z-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
    <header className="flex items-center justify-between"><p className="eyebrow">Music identity</p><div className="flex gap-2"><Button size="icon" variant="outline" aria-label="Edit profile" onClick={() => void navigate({to:"/onboarding"})}><Pencil className="size-4" /></Button><Button asChild size="icon" variant="outline" aria-label="Settings"><Link to="/settings"><Settings className="size-4" /></Link></Button></div></header>
    <div className="profile-layout">
      <section className="min-w-0">
        <AvatarMark src={profile.avatar_url} name={profile.display_name} state={presenceState} size="lg" />
        <h1 className="profile-name mt-6">{profile.display_name}</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">@{profile.username ?? "username not claimed"}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3"><span className={cn("rounded-full border px-3 py-1.5 text-[11px] font-bold",badgeColor)}>{badgeLabel}</span><span className={cn("text-[12px] font-semibold",presenceState === "online" ? "text-presence-online" : "text-muted-foreground")}>{presenceState === "online" ? "Online now" : presenceState === "idle" ? "Away" : lastSeenLabel(hub.data.presence?.last_active_at)}</span></div>
        {profile.custom_status ? <p className="mt-6 text-[15px] leading-relaxed text-foreground/80">{profile.custom_status}</p> : null}
        {!profile.onboarding_complete || !profile.username ? <Button className="mt-5" onClick={() => void navigate({to:"/onboarding"})}>Finish your profile</Button> : null}
        <section className="mt-8 grid grid-cols-3 divide-x divide-hairline border-y border-hairline"><StatCell value={profile.score.toLocaleString()} label="Score" /><StatCell value={`${Number(profile.taste_score).toFixed(0)}%`} label="Taste" accent /><StatCell value={String(minutes)} label="Minutes" /></section>
        <div className="mt-6 flex flex-wrap gap-3"><Button asChild variant="outline"><Link to="/buds"><UserRoundSearch className="size-4" />Buds</Link></Button><Button asChild variant="outline"><Link to="/inbox"><Bell className="size-4" />Song inbox</Link></Button></div>
        <Link
          to="/themes"
          className="mt-6 block rounded-2xl border border-white/15 bg-black/20 p-4 backdrop-blur-md transition-colors hover:bg-black/30"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Palette className="size-4 text-primary" aria-hidden />
              <div>
                <p className="text-[14.5px] font-semibold">Themes</p>
                <p className="text-[12px] text-muted-foreground">
                  {activeTheme.name} · {activeAccent.name}{prefs.dynamicTheme ? " · Dynamic" : ""}
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {THEME_ORDER.map((id) => (
              <div key={id} className={cn("overflow-hidden rounded-lg border", (prefs.theme || "neutral") === id ? "border-primary" : "border-white/10")}>
                <img src={CADENCE_THEMES[id].thumbnail} alt={CADENCE_THEMES[id].name} className="h-10 w-full object-cover" />
              </div>
            ))}
          </div>
        </Link>
      </section>
      <div className="min-w-0">
        <h2 className="mb-4 font-sans text-[20px] font-bold">On your speakers</h2>
        <ListeningActivity presence={presenceState === "offline" ? null : hub.data.presence} empty />
        {dailySong ? <section className="mt-8"><div className="mb-4 flex items-center gap-2"><Star className="size-4 text-primary" /><h2 className="font-sans text-[20px] font-bold">Song of the day</h2></div><div className="flex items-center gap-4 border-y border-hairline py-4"><img src={dailySong.track_image} alt="" className="size-20 shrink-0 rounded-lg object-cover" /><div className="min-w-0"><p className="text-[16px] font-bold">{dailySong.track_title}</p><p className="mt-2 text-[12px] text-muted-foreground">{dailySong.track_artist}</p></div></div></section> : null}
        {profile.selected_artists.length ? <section className="mt-8"><h2 className="font-sans text-[20px] font-bold">In your rotation</h2><p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">{profile.selected_artists.join(" · ")}</p></section> : null}
      </div>
    </div>
    <Button variant="ghost" className="mt-10 gap-2 text-muted-foreground" onClick={async () => { await queryClient.cancelQueries(); queryClient.clear(); await supabase.auth.signOut(); void navigate({to:"/auth",replace:true}); }}><LogOut className="size-4" />Sign out</Button>
  </main>;
}
