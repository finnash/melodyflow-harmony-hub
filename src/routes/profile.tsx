import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Check,
  ChevronRight,
  Flame,
  Headphones,
  Heart,
  LogIn,
  LogOut,
  Music2,
  Pencil,
  Settings,
  UserRoundSearch,
  X,
} from "lucide-react";
import { CADENCE_ACCENTS, CADENCE_THEMES, THEME_ORDER } from "@/design-system/tokens";
import { computeProfileMetrics } from "@/lib/listening-stats";
import { usePrefs } from "@/lib/store";
import { useSocialHub } from "@/hooks/use-social";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Cadence" },
      { name: "description", content: "Your Cadence listening stats, weekly top artist, and live themes." },
      { property: "og:title", content: "Your Cadence profile" },
      { property: "og:description", content: "Monthly hours, daily streak, liked tracks, and themes." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { prefs, update } = usePrefs();
  const [signedInUserId, setSignedInUserId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setSignedInUserId(data.user?.id ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      setSignedInUserId(session?.user?.id ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const hub = useSocialHub(Boolean(signedInUserId));
  const hubProfile = hub.data?.profile;
  const metrics = useMemo(() => computeProfileMetrics(prefs), [prefs]);

  const activeTheme = prefs.theme || "neutral";
  const activeAccent = prefs.accent || "ocean";
  const themeDef = CADENCE_THEMES[activeTheme];
  const accentDef = CADENCE_ACCENTS[activeAccent];

  const displayName = hubProfile?.display_name || prefs.name || "Listener";
  const avatarSrc = hubProfile?.avatar_url || "/assets/cadence/user-avatar.png";
  const acceptedFriends = hub.data?.friendships?.filter((f) => f.state === "accepted").length ?? 0;
  const followingCount = hubProfile
    ? Math.max(acceptedFriends, hubProfile.selected_artists?.length ?? 0)
    : prefs.selectedArtists?.length ?? 0;

  const topArtist = metrics.topWeeklyArtist;
  const hasNumericArtistId = Boolean(topArtist?.artistId && /^\d+$/.test(topArtist.artistId));

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-white select-none">
      <div aria-hidden="true" className="screen-home pointer-events-none fixed inset-0 z-0" />

      <main
        onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 8)}
        className="no-scrollbar relative z-10 mx-auto w-full max-w-[460px] flex-1 space-y-3.5 overflow-y-auto px-4 pt-[max(1.15rem,env(safe-area-inset-top))] pb-[calc(8.75rem+env(safe-area-inset-bottom))]"
      >
        {/* Profile Header Row — Avatar + Name/Tier + Gear Settings CTA (no Cadence header duplicate) */}
        <header
          className={`flex items-center justify-between gap-3 rounded-[16px] py-1 transition-all ${
            isScrolled ? "backdrop-blur-xs" : ""
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <img
              src={avatarSrc}
              alt={displayName}
              className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white/25 shadow-md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h1 className="font-display truncate text-[19px] font-bold leading-tight text-white">
                  {displayName}
                </h1>
                {!hubProfile ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(prefs.name || "");
                      setEditingName(true);
                    }}
                    aria-label="Edit display name"
                    className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-[12px] text-white/65">
                Cadence Plus · {followingCount} following
              </p>
            </div>
          </div>

          <Link
            to="/settings"
            aria-label="Open Settings"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/[0.08] text-white/90 transition-all hover:bg-white/15 active:scale-90"
          >
            <Settings className="h-[18px] w-[18px]" />
          </Link>
        </header>

        {/* 3-Column Metrics Row: This Month | Daily Streak | Liked Tracks */}
        <section aria-label="Listening summary" className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-[16px] border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur-md">
            <Headphones
              className="h-4 w-4"
              style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
            />
            <p className="mt-2 font-display text-[20px] font-bold leading-none text-white tabular-nums">
              {metrics.monthHoursLabel}
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-white/60">This Month</p>
          </div>

          <div className="rounded-[16px] border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur-md">
            <Flame
              className="h-4 w-4"
              style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
            />
            <p className="mt-2 font-display text-[20px] font-bold leading-none text-white tabular-nums">
              {metrics.streakDays}d
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-white/60">Daily Streak</p>
          </div>

          <Link
            to="/library"
            className="rounded-[16px] border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur-md transition-colors hover:bg-white/[0.11] active:scale-[0.98]"
          >
            <Heart
              className="h-4 w-4"
              style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
            />
            <p className="mt-2 font-display text-[20px] font-bold leading-none text-white tabular-nums">
              {metrics.likedCount}
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-white/60">Liked Tracks</p>
          </Link>
        </section>

        {/* Weekly Top Artist Card (#1 heard this week) */}
        <section aria-label="Weekly top artist">
          {topArtist ? (
            <button
              type="button"
              onClick={() => {
                if (hasNumericArtistId && topArtist.artistId) {
                  void navigate({
                    to: "/artist/$artistId",
                    params: { artistId: topArtist.artistId },
                  });
                } else {
                  void navigate({
                    to: "/search",
                    search: { q: topArtist.name, chart: undefined },
                  });
                }
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.07] p-3 text-left backdrop-blur-md transition-colors hover:bg-white/[0.11] active:scale-[0.99]"
            >
              {topArtist.image ? (
                <img
                  src={topArtist.image}
                  alt={topArtist.name}
                  className="h-11 w-11 shrink-0 rounded-[10px] object-cover ring-1 ring-white/12"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/10">
                  <Music2 className="h-5 w-5 text-white/65" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-white/60">Top Artist · #1 this week</p>
                <p className="mt-0.5 truncate text-[14.5px] font-bold leading-tight text-white">
                  {topArtist.name}
                </p>
              </div>

              <span className="shrink-0 text-[12px] font-medium text-white/65 tabular-nums">
                {topArtist.hoursLabel}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-white/50" />
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.07] p-3 backdrop-blur-md">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/10">
                <Music2 className="h-5 w-5 text-white/60" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-white/60">Top Artist · #1 this week</p>
                <p className="mt-0.5 truncate text-[13.5px] font-semibold text-white/85">
                  Play a song to track weekly listens
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Themes Preview Card — Compact 4-column visual selector + link to Color Themes */}
        <section
          aria-label="Themes"
          className="rounded-[16px] border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur-md"
        >
          <Link
            to="/themes"
            className="flex items-center justify-between gap-2 transition-opacity hover:opacity-90"
          >
            <div className="min-w-0">
              <h2 className="font-display text-[15.5px] font-bold leading-tight text-white">
                Themes
              </h2>
              <p className="mt-0.5 truncate text-[11px] text-white/60">
                {themeDef.name} · {accentDef.name} · {prefs.dynamicTheme ? "Dynamic On" : "Dynamic Off"}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-white/55" />
          </Link>

          <div className="mt-3 grid grid-cols-4 gap-2.5">
            {THEME_ORDER.map((id) => {
              const t = CADENCE_THEMES[id];
              const selected = activeTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => update({ theme: id })}
                  aria-pressed={selected}
                  aria-label={`Apply ${t.name} theme`}
                  className="group cursor-pointer text-center transition-transform active:scale-95"
                >
                  <div
                    className={`relative h-[48px] w-full overflow-hidden rounded-[9px] transition-all ${
                      selected
                        ? "ring-2 ring-white/95 shadow-md"
                        : "border border-white/15 opacity-85 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={t.thumbnail}
                      alt={t.name}
                      className="h-full w-full object-cover"
                    />
                    {selected ? (
                      <span className="absolute right-1 bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[#141B2B] shadow">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`mt-1.5 block text-[11px] leading-tight ${
                      selected ? "font-semibold text-white" : "font-medium text-white/60"
                    }`}
                  >
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Compact Account / Social Strip */}
        {signedInUserId ? (
          <section className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <Link
                to="/buds"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.07] px-3.5 py-2 text-[12px] font-semibold text-white/85 hover:bg-white/12"
              >
                <UserRoundSearch className="h-3.5 w-3.5" />
                <span>Buds</span>
              </Link>
              <Link
                to="/inbox"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.07] px-3.5 py-2 text-[12px] font-semibold text-white/85 hover:bg-white/12"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Inbox</span>
              </Link>
            </div>
            <button
              type="button"
              onClick={async () => {
                await queryClient.cancelQueries();
                queryClient.clear();
                await supabase.auth.signOut();
                setSignedInUserId(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-2 text-[12px] font-medium text-white/65 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </section>
        ) : (
          <section className="pt-1">
            <Link
              to="/auth"
              className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-[12.5px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span className="flex items-center gap-2">
                <LogIn className="h-4 w-4 opacity-80" />
                <span>Sign in to sync profile, playlists &amp; Buds</span>
              </span>
              <ChevronRight className="h-4 w-4 text-white/45" />
            </Link>
          </section>
        )}
      </main>

      {/* Edit Display Name Modal */}
      {editingName ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs"
          onClick={() => setEditingName(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-[22px] border-t border-white/15 px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
            style={{ background: "var(--cadence-sheet-bg, rgba(24, 32, 46, 0.97))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                update({ name: draftName.trim() });
                setEditingName(false);
              }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[16px] font-bold text-white">Edit Name</h3>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  aria-label="Close"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Your name..."
                autoFocus
                maxLength={40}
                className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2.5 text-[14px] text-white outline-none focus:border-white/40"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full py-2.5 text-[13px] font-semibold"
                style={{
                  backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                  color: "var(--cadence-accent-chip-text, #182338)",
                }}
              >
                Save Name
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
