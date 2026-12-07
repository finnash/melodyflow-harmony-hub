import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { LANGUAGES, TAGS } from "@/lib/music";
import {
  defaultPrefs,
  usePrefs,
  type AudioMode,
  type CrossfadeSeconds,
  type StreamingQuality,
} from "@/lib/store";
import { cn } from "@/lib/utils";
import icon from "@/assets/cadence-logo-v2.png";

const CROSSFADES: CrossfadeSeconds[] = [0, 3, 6, 12];
const QUALITIES: { id: StreamingQuality; label: string }[] = [
  { id: "standard", label: "Standard" },
  { id: "high", label: "High" },
  { id: "lossless", label: "Lossless" },
];

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — sound and taste | Cadence" },
      {
        name: "description",
        content:
          "Tune bass, treble, 8D rotation, auto-skip and shuffle, and update the languages and moods that shape your Cadence feed.",
      },
      { property: "og:title", content: "Cadence settings" },
      { property: "og:description", content: "Control your sound profile, languages and moods." },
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
  const audio = prefs.audio;

  return (
    <div className="screen-home min-h-screen">
      <main className="page app-frame relative z-10 px-3.5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <header className="flex items-center justify-between gap-3">
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/15 px-3 py-2 text-[12.5px] font-semibold text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Profile
          </Link>
          <h1 className="font-sans text-[17px] font-bold text-foreground">Settings</h1>
          <span className="w-16" aria-hidden />
        </header>

        <section className="mt-5 flex items-center gap-4 rounded-2xl border border-white/15 bg-black/20 p-4 backdrop-blur-md">
          <img src={icon} alt="" width={96} height={96} className="size-12 rounded-xl" />
          <div className="min-w-0">
            <p className="text-[15.5px] font-medium">{prefs.name || "Listener"}</p>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              Cadence account · device playback & audio preferences
            </p>
          </div>
        </section>

        <Group title="Playback">
          <div className="mb-4">
            <p className="text-[13px] font-medium text-foreground">Crossfade</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {CROSSFADES.map((sec) => {
                const active = (prefs.crossfade ?? 3) === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => update({ crossfade: sec })}
                    aria-pressed={active}
                    className={cn(
                      "rounded-lg border px-2 py-2 text-[12.5px] font-medium",
                      active ? "border-primary/70 bg-primary/15 text-primary" : "border-hairline text-muted-foreground",
                    )}
                  >
                    {sec === 0 ? "Off" : `${sec}s`}
                  </button>
                );
              })}
            </div>
          </div>
          <Toggle
            label="Gapless playback"
            hint="Seamless transitions between album tracks"
            value={prefs.gapless ?? true}
            onChange={(v) => update({ gapless: v })}
          />
          <Toggle
            label="Normalize volume"
            hint="Keep loudness consistent across tracks"
            value={prefs.normalizeVolume ?? true}
            onChange={(v) => update({ normalizeVolume: v })}
          />
          <Toggle
            label="Auto-skip to next song"
            hint="Keeps the queue moving when a track ends"
            value={audio.autoSkip}
            onChange={(v) => update({ audio: { ...audio, autoSkip: v } })}
          />
          <Toggle
            label="Touch sounds"
            hint="A soft click on buttons and actions"
            value={audio.touchSounds}
            onChange={(v) => update({ audio: { ...audio, touchSounds: v } })}
          />
          <Toggle
            label="Shuffle new queues"
            hint="Randomises the order when you start a mix"
            value={audio.shuffle}
            onChange={(v) => update({ audio: { ...audio, shuffle: v } })}
          />
        </Group>

        <Group title="Audio Quality">
          <div className="mb-4">
            <p className="text-[13px] font-medium text-foreground">Streaming fidelity</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {QUALITIES.map((q) => {
                const active = (prefs.quality ?? "high") === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => update({ quality: q.id })}
                    aria-pressed={active}
                    className={cn(
                      "rounded-lg border px-2 py-2 text-[12.5px] font-medium",
                      active ? "border-primary/70 bg-primary/15 text-primary" : "border-hairline text-muted-foreground",
                    )}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>
          </div>
          <Toggle
            label="Spatial Audio"
            hint="Enhanced stereo width on supported tracks"
            value={prefs.spatialAudio ?? false}
            onChange={(v) => update({ spatialAudio: v })}
          />
          <Toggle
            label="Download on Wi-Fi only"
            hint="Avoid mobile data usage for offline caches"
            value={prefs.wifiOnly ?? true}
            onChange={(v) => update({ wifiOnly: v })}
          />
        </Group>

        <Group title="Privacy & Alerts">
          <Toggle
            label="New release alerts"
            hint="Notify when artists you follow drop new music"
            value={prefs.releaseAlerts ?? true}
            onChange={(v) => update({ releaseAlerts: v })}
          />
          <Toggle
            label="Private session"
            hint="Pause listening activity sharing temporarily"
            value={prefs.privateSession ?? false}
            onChange={(v) => update({ privateSession: v })}
          />
        </Group>

      <Group title="Sound">
        <div className="grid grid-cols-4 gap-2">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => update({ audio: { ...audio, mode: mode.id } })}
              aria-pressed={audio.mode === mode.id}
              className={cn(
                "rounded-lg border px-2 py-2.5 text-[12.5px] font-medium",
                audio.mode === mode.id
                  ? "border-primary/70 bg-primary/10 text-primary"
                  : "border-hairline text-muted-foreground",
              )}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <Slider
          label="Bass"
          value={audio.bass}
          min={-8}
          max={8}
          suffix=" dB"
          onChange={(v) => update({ audio: { ...audio, bass: v } })}
        />
        <Slider
          label="Treble"
          value={audio.treble}
          min={-8}
          max={8}
          suffix=" dB"
          onChange={(v) => update({ audio: { ...audio, treble: v } })}
        />
        <Slider
          label="8D rotation"
          value={audio.spatialSpeed}
          min={4}
          max={24}
          suffix="s"
          onChange={(v) => update({ audio: { ...audio, spatialSpeed: v } })}
        />
        <Slider
          label="Volume"
          value={Math.round(audio.volume * 100)}
          min={0}
          max={100}
          suffix="%"
          onChange={(v) => update({ audio: { ...audio, volume: v / 100 } })}
        />
      </Group>

      <Group title="Playback">
        <Toggle
          label="Auto-skip to next song"
          hint="Keeps the queue moving when a track ends"
          value={audio.autoSkip}
          onChange={(v) => update({ audio: { ...audio, autoSkip: v } })}
        />
        <Toggle
          label="Touch sounds"
          hint="A soft click on buttons and actions"
          value={audio.touchSounds}
          onChange={(v) => update({ audio: { ...audio, touchSounds: v } })}
        />
        <Toggle
          label="Shuffle new queues"
          hint="Randomises the order when you start a mix"
          value={audio.shuffle}
          onChange={(v) => update({ audio: { ...audio, shuffle: v } })}
        />
      </Group>

      <Group title="Languages">
        <div className="flex flex-wrap gap-2">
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
                className={cn(
                  "rounded-full border px-4 py-2.5 text-[13px] font-medium",
                  on ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline text-muted-foreground",
                )}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Moods">
        <div className="flex flex-wrap gap-2">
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
                className={cn(
                  "rounded-full border px-4 py-2.5 text-[13px] font-medium",
                  on ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline text-muted-foreground",
                )}
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Data">
        <button
          type="button"
          onClick={() => update({ history: [] })}
          className="w-full rounded-xl border border-hairline py-3.5 text-[14px] font-medium"
        >
          Clear listening history
        </button>
        <button
          type="button"
          onClick={() => update({ ...defaultPrefs })}
          className="w-full rounded-xl border border-destructive/40 py-3.5 text-[14px] font-medium text-destructive"
        >
          Reset everything
        </button>
      </Group>
    </main>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="eyebrow">{title}</h2>
      <div className="mt-3 space-y-4 rounded-2xl border border-hairline bg-surface p-4">
        {children}
      </div>
    </section>
  );
}

function Slider({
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
      <span className="flex items-baseline justify-between text-[13.5px]">
        <span>{label}</span>
        <span className="tabular-nums text-muted-foreground">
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
        className="mt-2 h-1.5 w-full appearance-none rounded-full bg-hairline accent-primary"
      />
    </label>
  );
}

function Toggle({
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
      className="flex w-full items-center justify-between gap-4 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[14px]">{label}</span>
        <span className="mt-0.5 block text-[12px] text-muted-foreground">{hint}</span>
      </span>
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          value ? "bg-primary" : "bg-surface-raised",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-background transition-all",
            value ? "left-[1.375rem]" : "left-0.5",
          )}
        />
      </span>
    </button>
  );
}
