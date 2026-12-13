import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronLeft, Crown } from "lucide-react";
import {
  CADENCE_ACCENTS,
  CADENCE_THEMES,
  THEME_ORDER,
  type AccentId,
} from "@/design-system/tokens";
import { usePrefs } from "@/lib/store";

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
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-white select-none">
      <div aria-hidden="true" className="screen-home pointer-events-none fixed inset-0 z-0" />

      {/* Top Navigation */}
      <header className="relative z-20 mx-auto flex w-full max-w-[460px] shrink-0 items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <Link
          to="/profile"
          className="-ml-1.5 inline-flex items-center gap-1 rounded-full px-1.5 py-1 text-[13.5px] font-medium text-white/90 transition-colors hover:bg-white/10"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Profile</span>
        </Link>
        <h1 className="font-display text-[17px] font-bold text-white">Themes</h1>
        <span className="w-16 text-right text-[11.5px] font-medium text-white/65">
          {themeDef.name}
        </span>
      </header>

      {/* Main Content */}
      <main className="no-scrollbar relative z-10 mx-auto w-full max-w-[460px] flex-1 overflow-y-auto px-4 pt-1 pb-[calc(8.75rem+env(safe-area-inset-bottom))]">
        {/* Cohesive Color Themes Card matching Reference Image 2 */}
        <section className="rounded-[18px] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md">
          <div>
            <h2 className="font-display text-[16px] font-bold leading-tight text-white">
              Color Themes
            </h2>
            <p className="mt-1 text-[11.5px] leading-snug text-white/60">
              Apply Neutral or any of the three premium themes live.
            </p>
          </div>

          {/* 2x2 Visual Landscape Grid */}
          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            {THEME_ORDER.map((id) => {
              const t = CADENCE_THEMES[id];
              const selected = activeTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => update({ theme: id })}
                  aria-pressed={selected}
                  className={`group cursor-pointer rounded-[14px] border p-2 text-left transition-all active:scale-[0.98] ${
                    selected
                      ? "border-white/85 bg-white/[0.09] shadow-md"
                      : "border-white/10 bg-white/[0.04] hover:bg-white/[0.07]"
                  }`}
                >
                  <div className="relative h-[74px] w-full overflow-hidden rounded-[10px]">
                    <img
                      src={t.thumbnail}
                      alt={t.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {selected ? (
                      <span className="absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#141B2B] shadow">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    ) : t.isPremium ? (
                      <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-[#F6C87B] backdrop-blur-xs">
                        <Crown className="h-3 w-3" />
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 truncate px-0.5 text-[12px] leading-tight">
                    <span className="font-bold text-white">{t.name}</span>{" "}
                    <span className="font-normal text-white/55">({t.tierLabel})</span>
                  </p>
                </button>
              );
            })}
          </div>

          {/* Accent Color */}
          <div className="mt-4 pt-1">
            <p className="text-[13.5px] font-semibold text-white">Accent Color</p>
            <div className="mt-2.5 grid grid-cols-5 gap-2">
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
                    className={`flex h-[34px] cursor-pointer items-center justify-center rounded-[10px] transition-all active:scale-95 ${
                      selected
                        ? "ring-2 ring-white/95 shadow-sm"
                        : "opacity-90 hover:opacity-100"
                    }`}
                    style={{ background: a.swatchHex }}
                  >
                    {selected ? (
                      <Check
                        className={`h-4 w-4 stroke-[2.5] ${
                          id === "silver" || id === "peach" || id === "sage"
                            ? "text-[#141B2B]"
                            : "text-white"
                        }`}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Theme Toggle */}
          <div className="mt-4 border-t border-white/10 pt-3.5">
            <button
              type="button"
              role="switch"
              aria-checked={dynamicEnabled}
              onClick={() => update({ dynamicTheme: !dynamicEnabled })}
              className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-white">Dynamic Theme</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-white/60">
                  Blend subtle colors from the active song cover.
                </p>
              </div>
              <span
                className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
                style={{
                  backgroundColor: dynamicEnabled
                    ? "var(--cadence-accent-swatch, #4E8EE9)"
                    : "rgba(255, 255, 255, 0.22)",
                }}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    dynamicEnabled ? "translate-x-[22px]" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
