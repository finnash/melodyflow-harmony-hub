import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { formatTime, LANGUAGES, TAGS } from "@/lib/music";
import { clearAllOfflineTracks } from "@/lib/offline-cache";
import { usePlayer, type SleepTimerChoice } from "@/lib/player";
import {
  defaultPrefs,
  usePrefs,
  type AudioMode,
  type CrossfadeSeconds,
  type StreamingQuality,
} from "@/lib/store";

const CROSSFADES: CrossfadeSeconds[] = [0, 3, 6, 12];
const SLEEP_CHOICES: { id: SleepTimerChoice; label: string }[] = [
  { id: "off", label: "Off" },
  { id: 15, label: "15m" },
  { id: 30, label: "30m" },
  { id: 45, label: "45m" },
  { id: 60, label: "60m" },
  { id: "end-of-track", label: "End Track" },
];
const QUALITIES: { id: StreamingQuality; label: string }[] = [
  { id: "standard", label: "Standard (96k)" },
  { id: "high", label: "High (160k)" },
  { id: "lossless", label: "320k Max" },
];

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Cadence" },
      {
        name: "description",
        content:
          "Playback crossfade, gapless playback, streaming quality, spatial audio, privacy alerts, sound EQ, and languages.",
      },
      { property: "og:title", content: "Cadence Settings" },
      { property: "og:description", content: "Playback, Audio Quality, Privacy & Alerts." },
    ],
  }),
  component: SettingsPage,
});

const MODES: { id: AudioMode; label: string }[] = [
  { id: "flat", label: "Normal" },
  { id: "warm", label: "Warm" },
  { id: "wide", label: "Wide" },
  { id: "eight-d", label: "8D" },
];

function SettingsPage() {
  const { prefs, update } = usePrefs();
  const player = usePlayer();
  const audio = prefs.audio;
  const crossfade = prefs.crossfade ?? 3;
  const quality = prefs.quality ?? "lossless";
  const sleep = player.sleepTimer;
  const sleepLabel =
    sleep.mode === "end-of-track"
      ? "End of track"
      : sleep.mode === "minutes" && sleep.remainingSeconds !== null
        ? formatTime(sleep.remainingSeconds)
        : "Off";

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-white select-none">
      <div aria-hidden="true" className="screen-home pointer-events-none fixed inset-0 z-0" />

      {/* Header matching Reference Image 3: < Profile | Settings */}
      <header className="relative z-20 mx-auto flex w-full max-w-[460px] shrink-0 items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <Link
          to="/profile"
          className="-ml-1.5 inline-flex items-center gap-1 rounded-full px-1.5 py-1 text-[13.5px] font-medium text-white/90 transition-colors hover:bg-white/10"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Profile</span>
        </Link>
        <h1 className="font-display text-[17px] font-bold text-white">Settings</h1>
        <span className="w-16" aria-hidden="true" />
      </header>

      <main className="no-scrollbar relative z-10 mx-auto w-full max-w-[460px] flex-1 space-y-3.5 overflow-y-auto px-4 pt-1 pb-[calc(8.75rem+env(safe-area-inset-bottom))]">
        {/* Card 1: Playback (Reference Image 3) */}
        <section className="rounded-[18px] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md">
          <h2 className="font-display text-[15.5px] font-bold text-white">Playback</h2>

          <div className="mt-3">
            <div className="flex items-center justify-between">
              <p className="text-[13.5px] font-semibold text-white">Crossfade</p>
              <span className="text-[12px] text-white/60 tabular-nums">
                {crossfade === 0 ? "Off" : `${crossfade}s`}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-1 rounded-[13px] bg-black/22 p-1">
              {CROSSFADES.map((sec) => {
                const active = crossfade === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => update({ crossfade: sec })}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-[10px] py-2 text-[12px] font-semibold transition-all active:scale-95 ${
                      active ? "shadow-sm" : "text-white/70 hover:text-white"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                            color: "var(--cadence-accent-chip-text, #182338)",
                          }
                        : undefined
                    }
                  >
                    {sec === 0 ? "Off" : `${sec}s`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5">
            <SwitchRow
              label="Gapless Playback"
              hint="Transition smoothly between album tracks."
              value={prefs.gapless ?? true}
              onChange={(v) => update({ gapless: v })}
            />
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5">
            <SwitchRow
              label="Normalize Volume"
              hint="Keep consistent loudness across songs."
              value={prefs.normalizeVolume ?? true}
              onChange={(v) => update({ normalizeVolume: v })}
            />
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13.5px] font-semibold text-white">Sleep Timer</p>
                <p className="mt-0.5 text-[11.5px] text-white/60">
                  Soft 10s fade-out before pausing playback.
                </p>
              </div>
              <span
                className="shrink-0 text-[12px] font-semibold tabular-nums"
                style={{
                  color:
                    sleep.mode !== "off"
                      ? "var(--cadence-accent-highlight, #7DA8F7)"
                      : "rgba(255,255,255,0.6)",
                }}
              >
                {sleepLabel}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-[13px] bg-black/22 p-1.5">
              {SLEEP_CHOICES.map((opt) => {
                const active =
                  (opt.id === "off" && sleep.mode === "off") ||
                  (opt.id === "end-of-track" && sleep.mode === "end-of-track") ||
                  (typeof opt.id === "number" &&
                    sleep.mode === "minutes" &&
                    sleep.minutes === opt.id);
                return (
                  <button
                    key={String(opt.id)}
                    type="button"
                    onClick={() => player.setSleepTimer(opt.id)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-[9px] py-2 text-[12px] font-semibold transition-all active:scale-95 ${
                      active ? "shadow-sm" : "text-white/70 hover:text-white"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                            color: "var(--cadence-accent-chip-text, #182338)",
                          }
                        : undefined
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Card 2: Audio Quality (Reference Image 3 & 4) */}
        <section className="rounded-[18px] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md">
          <h2 className="font-display text-[15.5px] font-bold text-white">Audio Quality</h2>

          <div className="mt-2.5">
            <p className="text-[12.5px] font-medium text-white/75">Streaming Fidelity</p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-[13px] bg-black/22 p-1">
              {QUALITIES.map((q) => {
                const active = quality === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => update({ quality: q.id })}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-[10px] py-2 text-[12px] font-semibold transition-all active:scale-95 ${
                      active ? "shadow-sm" : "text-white/70 hover:text-white"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                            color: "var(--cadence-accent-chip-text, #182338)",
                          }
                        : undefined
                    }
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5">
            <SwitchRow
              label="Spatial Audio"
              hint="Expanded stereo soundstage on headphones."
              value={prefs.spatialAudio ?? false}
              onChange={(v) =>
                update({
                  spatialAudio: v,
                  audio: { ...audio, mode: v && audio.mode === "flat" ? "wide" : !v && audio.mode === "wide" ? "flat" : audio.mode },
                })
              }
            />
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5">
            <SwitchRow
              label="Download on Wi-Fi Only"
              hint="Prevent cellular data usage for albums."
              value={prefs.wifiOnly ?? true}
              onChange={(v) => update({ wifiOnly: v })}
            />
          </div>
        </section>

        {/* Card 3: Privacy & Alerts (Reference Image 4) */}
        <section className="rounded-[18px] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md">
          <h2 className="font-display text-[15.5px] font-bold text-white">Privacy &amp; Alerts</h2>

          <div className="mt-3">
            <SwitchRow
              label="New Release Alerts"
              hint="Notify when followed artists drop music."
              value={prefs.releaseAlerts ?? true}
              onChange={(v) => update({ releaseAlerts: v })}
            />
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5">
            <SwitchRow
              label="Private Session"
              hint="Pause listening activity & recommendations."
              value={prefs.privateSession ?? false}
              onChange={(v) => update({ privateSession: v })}
            />
          </div>
        </section>

        {/* Card 4: Queue & Sound Controls */}
        <section className="rounded-[18px] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md">
          <h2 className="font-display text-[15.5px] font-bold text-white">Sound &amp; Queue</h2>

          <div className="mt-3 grid grid-cols-4 gap-1 rounded-[13px] bg-black/22 p-1">
            {MODES.map((mode) => {
              const active = audio.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => update({ audio: { ...audio, mode: mode.id } })}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-[10px] py-2 text-[12px] font-semibold transition-all ${
                    active ? "shadow-sm" : "text-white/70 hover:text-white"
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                          color: "var(--cadence-accent-chip-text, #182338)",
                        }
                      : undefined
                  }
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 space-y-3">
            <SliderRow
              label="Bass"
              value={audio.bass}
              min={-8}
              max={8}
              suffix=" dB"
              onChange={(v) => update({ audio: { ...audio, bass: v } })}
            />
            <SliderRow
              label="Treble"
              value={audio.treble}
              min={-8}
              max={8}
              suffix=" dB"
              onChange={(v) => update({ audio: { ...audio, treble: v } })}
            />
            <SliderRow
              label="8D Rotation"
              value={audio.spatialSpeed}
              min={4}
              max={24}
              suffix="s"
              onChange={(v) => update({ audio: { ...audio, spatialSpeed: v } })}
            />
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5">
            <SwitchRow
              label="Auto-skip to Next Song"
              hint="Keep queue moving when a track finishes."
              value={audio.autoSkip}
              onChange={(v) => update({ audio: { ...audio, autoSkip: v } })}
            />
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5">
            <SwitchRow
              label="Shuffle New Queues"
              hint="Randomize order when starting a playlist or mix."
              value={audio.shuffle}
              onChange={(v) => update({ audio: { ...audio, shuffle: v } })}
            />
          </div>
        </section>

        {/* Card 5: Taste Preferences (Languages & Moods) */}
        <section className="rounded-[18px] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md">
          <h2 className="font-display text-[15.5px] font-bold text-white">Languages &amp; Moods</h2>

          <div className="mt-3 flex flex-wrap gap-2">
            {LANGUAGES.map((lang) => {
              const on = prefs.languages.includes(lang.id);
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() =>
                    update({
                      languages: on
                        ? prefs.languages.filter((l) => l !== lang.id)
                        : [...prefs.languages, lang.id],
                    })
                  }
                  aria-pressed={on}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all ${
                    on ? "" : "bg-white/10 text-white/75 hover:bg-white/16"
                  }`}
                  style={
                    on
                      ? {
                          backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                          color: "var(--cadence-accent-chip-text, #182338)",
                        }
                      : undefined
                  }
                >
                  {lang.label}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3">
            {TAGS.map((tag) => {
              const on = prefs.tags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() =>
                    update({
                      tags: on ? prefs.tags.filter((t) => t !== tag.id) : [...prefs.tags, tag.id],
                    })
                  }
                  aria-pressed={on}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all ${
                    on ? "" : "bg-white/10 text-white/75 hover:bg-white/16"
                  }`}
                  style={
                    on
                      ? {
                          backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                          color: "var(--cadence-accent-chip-text, #182338)",
                        }
                      : undefined
                  }
                >
                  {tag.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Card 6: Data Reset */}
        <section className="rounded-[18px] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-md space-y-2.5">
          <h2 className="font-display text-[15.5px] font-bold text-white">Data</h2>
          <button
            type="button"
            onClick={() => update({ history: [], listeningStats: { daily: {} } })}
            className="w-full cursor-pointer rounded-[12px] border border-white/12 bg-white/[0.06] py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-white/12"
          >
            Clear Listening History &amp; Stats
          </button>
          <button
            type="button"
            onClick={() => {
              void clearAllOfflineTracks();
              update({ ...defaultPrefs });
            }}
            className="w-full cursor-pointer rounded-[12px] border border-rose-400/35 bg-rose-500/12 py-2.5 text-[13px] font-semibold text-rose-200 transition-colors hover:bg-rose-500/20"
          >
            Reset Everything
          </button>
        </section>
      </main>
    </div>
  );
}

function SwitchRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
    >
      <div className="min-w-0">
        <span className="block text-[13.5px] font-semibold leading-tight text-white">{label}</span>
        <span className="mt-1 block text-[11.5px] leading-snug text-white/60">{hint}</span>
      </div>
      <span
        className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
        style={{
          backgroundColor: value
            ? "var(--cadence-accent-swatch, #4E8EE9)"
            : "rgba(255, 255, 255, 0.22)",
        }}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            value ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-[12.5px] font-medium text-white">
        <span>{label}</span>
        <span className="tabular-nums text-white/65">
          {value}
          {suffix}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/18 accent-[var(--cadence-accent-swatch,#4E8EE9)]"
      />
    </label>
  );
}
