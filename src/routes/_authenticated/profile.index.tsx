import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Settings, UserRoundSearch, LogOut, Pencil, Music2, Flame, Star } from "lucide-react";
import { ensureMyProfile } from "@/lib/social.functions";
import { useSocialHub } from "@/hooks/use-social";
import { AvatarMark } from "@/components/AvatarMark";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ListeningActivity } from "@/components/ListeningActivity";
import { effectivePresence } from "@/lib/presence";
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
      <p className={cn("text-[22px] font-bold tabular-nums leading-none", accent && "text-primary")}>
        {value}
      </p>
      <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{label}</p>
    </div>
  );
}

function ProfilePage() {
  const ensure = useServerFn(ensureMyProfile);
  const hub = useSocialHub();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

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

  return (
    <main className="page app-frame relative z-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
      {/* Header */}
      <header className="flex items-center justify-between">
        <p className="eyebrow">Music identity</p>
        <div className="flex gap-2">
          <Button
            size="icon"
            variant="outline"
            aria-label="Edit profile"
            onClick={() => void navigate({ to: "/onboarding" })}
          >
            <Pencil className="size-4" />
          </Button>
          <Link
            to="/settings"
            aria-label="Settings"
            className="grid size-10 place-items-center rounded-full border border-hairline"
          >
            <Settings className="size-4" />
          </Link>
        </div>
      </header>

      {/* Identity card */}
      <section className="relative mt-6 overflow-hidden rounded-2xl border border-hairline bg-surface p-5 shadow-lift">
        {/* ambient backdrop from avatar colour would go here; we use a brass radial glow */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklab,var(--primary)_9%,transparent),transparent_60%)]" />

        <div className="relative">
          <div className="flex items-end justify-between">
            <AvatarMark
              src={(profile as { avatar_url?: string | null }).avatar_url}
              name={profile.display_name}
              state={presenceState}
              size="lg"
            />
            <span
              className={cn(
                "rounded-full border px-3 py-1.5 text-[11px] font-bold",
                badgeColor,
              )}
            >
              {badgeLabel}
            </span>
          </div>

          <h1 className="mt-5 font-sans text-[32px] font-extrabold leading-none tracking-tight">
            {profile.display_name}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            @{profile.username ?? "username not claimed"}
          </p>

          {profile.custom_status ? (
            <p className="mt-4 border-t border-hairline pt-4 text-[13px] leading-relaxed text-foreground/80">
              "{profile.custom_status}"
            </p>
          ) : null}

          {!profile.onboarding_complete || !profile.username ? (
            <Button className="mt-5" onClick={() => void navigate({ to: "/onboarding" })}>
              Finish your profile
            </Button>
          ) : null}
        </div>
      </section>

      {/* Now playing */}
      <section className="mt-6">
        <ListeningActivity presence={hub.data.presence} empty />
      </section>

      {/* Stats row */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-hairline bg-surface">
        <div className="grid grid-cols-3 divide-x divide-hairline">
          <StatCell value={profile.score.toLocaleString()} label="Score" />
          <StatCell value={`${Number(profile.taste_score).toFixed(0)}%`} label="Taste" accent />
          <StatCell value={String(minutes)} label="Minutes" />
        </div>
      </section>

      {/* Quick links */}
      <section className="mt-5 grid grid-cols-2 gap-3">
        <Link
          to="/buds"
          className="flex items-center gap-3 rounded-xl border border-hairline bg-surface p-4 transition-colors hover:bg-surface-raised active:scale-[0.98]"
        >
          <span className="grid size-9 place-items-center rounded-full bg-primary/10">
            <UserRoundSearch className="size-4 text-primary" />
          </span>
          <div>
            <p className="text-[14px] font-semibold">Buds</p>
            <p className="text-[11px] text-muted-foreground">Find & connect</p>
          </div>
        </Link>
        <Link
          to="/inbox"
          className="flex items-center gap-3 rounded-xl border border-hairline bg-surface p-4 transition-colors hover:bg-surface-raised active:scale-[0.98]"
        >
          <span className="grid size-9 place-items-center rounded-full bg-primary/10">
            <Bell className="size-4 text-primary" />
          </span>
          <div>
            <p className="text-[14px] font-semibold">Inbox</p>
            <p className="text-[11px] text-muted-foreground">Song messages</p>
          </div>
        </Link>
      </section>

      {/* Song of the day */}
      {dailySong ? (
        <section className="mt-8">
          <div className="mb-3 flex items-center gap-2">
            <Star className="size-4 text-primary" />
            <h2 className="font-sans text-[17px] font-bold">Song of the day</h2>
          </div>
          <div className="flex items-center gap-3 overflow-hidden rounded-xl border border-hairline bg-surface p-3">
            <img
              src={dailySong.track_image}
              alt=""
              className="size-14 shrink-0 rounded-lg object-cover shadow-lift"
            />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold">{dailySong.track_title}</p>
              <p className="mt-1 truncate text-[12px] text-muted-foreground">{dailySong.track_artist}</p>
            </div>
            <Music2 className="ml-auto shrink-0 size-5 text-primary/40" />
          </div>
        </section>
      ) : null}

      {/* Sign out */}
      <Button
        variant="outline"
        className="mt-10 w-full gap-2"
        onClick={async () => {
          await queryClient.cancelQueries();
          queryClient.clear();
          await supabase.auth.signOut();
          void navigate({ to: "/auth", replace: true });
        }}
      >
        <LogOut className="size-4" />
        Sign out
      </Button>
    </main>
  );
}
