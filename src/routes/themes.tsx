import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Crown, Sparkles } from "lucide-react";
import {
  CADENCE_ACCENTS,
  CADENCE_THEMES,
  THEME_ORDER,
  type AccentId,
} from "@/design-system/tokens";
import { usePrefs } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/themes")({
  head: () => ({
    meta: [
      { title: "Themes — Cadence" },
      { name: "description", content: "Customize Cadence color themes, accent presets, and dynamic artwork glow." },
    ],
  }),
  component: ThemesPage,
});

const ACCENT_ORDER: AccentId[] = ["ocean", "lavender", "sage", "peach", "silver"];

function ThemesPage() {
  const { prefs, update } = usePrefs();
  const activeTheme = prefs.theme || "neutral";
  const activeAccent = prefs.accent || "ocean";
  const dynamicEnabled = Boolean(prefs.dynamicTheme);
  const themeDef = CADENCE_THEMES[activeTheme];

  return (
    <div className="screen-home min-h-screen">
      <main className="page app-frame relative z-10 px-3.5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {/* Header: < Profile | Themes | activeTheme */}
        <header className="flex items-center justify-between gap-3">
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/15 px-3 py-2 text-[12.5px] font-semibold text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Profile
          </Link>
          <h1 className="font-sans text-[17px] font-bold text-foreground">Themes</h1>
          <span className="rounded-full border border-white/15 bg-black/15 px-3 py-1.5 text-[11.5px] font-semibold text-foreground/90">
            {themeDef.name}
          </span>
        </header>

        {/* 1. Color Themes (2x2 visual landscape selector) */}
        <section className="mt-6 rounded-2xl border border-white/15 bg-black/20 p-4 backdrop-blur-md">
          <p className="text-[12px] font-bold uppercase tracking-wider text-white/75">
            Color Themes
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {THEME_ORDER.map((id) => {
              const t = CADENCE_THEMES[id];
              const selected = activeTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => update({ theme: id })}
                  aria-pressed={selected}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border text-left transition-all active:scale-[0.98]",
                    selected
                      ? "border-[var(--cadence-accent-swatch,#4E8EE9)] ring-2 ring-[var(--cadence-accent-swatch,#4E8EE9)]/40"
                      : "border-white/15 bg-black/20",
                  )}
                >
                  <div className="relative h-24 w-full overflow-hidden">
                    <img
                      src={t.thumbnail}
                      alt={t.name}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute right-2 top-2">
                      {selected ? (
                        <span
                          className="grid size-6 place-items-center rounded-full text-[#111B2A]"
                          style={{ background: "var(--cadence-accent-swatch, #4E8EE9)" }}
                        >
                          <Check className="size-3.5 stroke-[2.5]" />
                        </span>
                      ) : t.isPremium ? (
                        <span className="grid size-6 place-items-center rounded-full bg-black/45 text-white/90">
                          <Crown className="size-3.5" />
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="bg-black/35 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[13.5px] font-bold text-[#F4F6FA]">{t.name}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-white/65">
                        {t.tierLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-white/70">{t.traits}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Accent Color (5 interactive swatches) */}
        <section className="mt-4 rounded-2xl border border-white/15 bg-black/20 p-4 backdrop-blur-md">
          <p className="text-[12px] font-bold uppercase tracking-wider text-white/75">
            Accent Color
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            {ACCENT_ORDER.map((id) => {
              const a = CADENCE_ACCENTS[id];
              const selected = activeAccent === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => update({ accent: id })}
                  aria-label={a.name}
                  aria-pressed={selected}
                  className={cn(
                    "flex flex-1 flex-col items-center gap-1.5 rounded-xl border py-2.5 transition-all",
                    selected ? "border-white/50 bg-white/10" : "border-transparent",
                  )}
                >
                  <span
                    className="grid size-8 place-items-center rounded-full border border-white/25 shadow-sm"
                    style={{ background: a.swatchHex }}
                  >
                    {selected ? <Check className="size-4 text-[#111B2A] stroke-[2.5]" /> : null}
                  </span>
                  <span className="text-[10.5px] font-medium text-white/85">
                    {a.name.split(" ")[1] || a.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Dynamic Theme toggle */}
        <section className="mt-4 rounded-2xl border border-white/15 bg-black/20 p-4 backdrop-blur-md">
          <button
            type="button"
            role="switch"
            aria-checked={dynamicEnabled}
            onClick={() => update({ dynamicTheme: !dynamicEnabled })}
            className="flex w-full items-center justify-between gap-4 text-left"
          >
            <div className="flex items-center gap-3">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10"
                style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
              >
                <Sparkles className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-[14.5px] font-semibold text-[#F4F6FA]">Dynamic Theme</p>
                <p className="mt-0.5 text-[12px] text-white/70">
                  Subtle radial glow tinted from active album art
                </p>
              </div>
            </div>
            <span
              className={cn(
                "relative h-7 w-12 shrink-0 rounded-full border border-white/20 transition-colors",
                dynamicEnabled ? "bg-[var(--cadence-accent-swatch,#4E8EE9)]" : "bg-white/15",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-5.5 rounded-full bg-white shadow transition-transform",
                  dynamicEnabled ? "translate-x-5.5" : "translate-x-0.5",
                )}
              />
            </span>
          </button>
        </section>
      </main>
    </div>
  );
}
