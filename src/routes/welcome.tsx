import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { LANGUAGES, TAGS } from "@/lib/music";
import { usePrefs } from "@/lib/store";
import { cn } from "@/lib/utils";
import icon from "@/assets/cadence-icon.png";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "Welcome to Cadence — set up your sound" },
      {
        name: "description",
        content:
          "Pick your languages and moods and Cadence builds a personal music feed of the latest Bollywood and Hollywood releases.",
      },
      { property: "og:title", content: "Welcome to Cadence" },
      {
        property: "og:description",
        content: "Pick your languages and moods and start listening in seconds.",
      },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  const navigate = useNavigate();
  const { prefs, update } = usePrefs();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [languages, setLanguages] = useState<string[]>(["hindi", "english"]);
  const [tags, setTags] = useState<string[]>([]);

  const finish = () => {
    update({
      onboarded: true,
      name: name.trim(),
      languages: languages.length ? languages : ["hindi", "english"],
      tags,
    });
    void navigate({ to: "/" });
  };

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-6xl grid-rows-[auto_auto_1fr_auto] px-6 pb-10 pt-[max(2.5rem,env(safe-area-inset-top))] md:px-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(24rem,1.1fr)] lg:grid-rows-[auto_1fr_auto] lg:gap-x-20 lg:pb-14 lg:pt-12">
      <div className="flex items-center gap-2.5">
        <img src={icon} alt="" width={64} height={64} className="size-8 rounded-lg" />
        <span className="text-[15px] font-semibold tracking-tight">Cadence</span>
      </div>

      <div className="mt-8 flex gap-1.5 lg:col-start-2 lg:row-start-1 lg:mt-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn("h-[3px] flex-1 rounded-full", i <= step ? "bg-primary" : "bg-hairline")}
          />
        ))}
      </div>

      {step === 0 ? (
        <section className="mt-12 max-w-lg lg:col-start-1 lg:row-span-2 lg:row-start-2 lg:mt-24">
          <h1 className="text-[34px] leading-[1.1]">
            Every song,
            <br />
            none of the noise.
          </h1>
          <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">
            The latest Bollywood and Hollywood releases, full length, no ads, no interruptions. Tell
            us two things and your feed is ready.
          </p>
          <label className="mt-8 block lg:max-w-md">
            <span className="eyebrow">What should we call you?</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Optional"
              className="mt-2.5 w-full rounded-xl border border-hairline bg-surface px-4 py-3.5 text-[15px] outline-none placeholder:text-muted-foreground focus:border-primary/60"
            />
          </label>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="mt-10 max-w-xl lg:col-start-2 lg:row-start-2 lg:mt-24">
          <h1 className="text-[30px] leading-tight">Which music do you speak?</h1>
          <p className="mt-2.5 text-[14px] text-muted-foreground">Choose one or more.</p>
          <div className="mt-6 grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-2">
            {LANGUAGES.map((lang) => {
              const on = languages.includes(lang.id);
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() =>
                    setLanguages((prev) =>
                      on ? prev.filter((l) => l !== lang.id) : [...prev, lang.id],
                    )
                  }
                  aria-pressed={on}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-4 py-3.5 text-[14.5px] font-medium transition-colors",
                    on ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline",
                  )}
                >
                  {lang.label}
                  {on ? <Check className="size-4" aria-hidden /> : null}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="mt-10 max-w-xl lg:col-start-2 lg:row-start-2 lg:mt-24">
          <h1 className="text-[30px] leading-tight">What are you in the mood for?</h1>
          <p className="mt-2.5 text-[14px] text-muted-foreground">
            These tags train what Cadence plays next.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {TAGS.map((tag) => {
              const on = tags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() =>
                    setTags((prev) => (on ? prev.filter((t) => t !== tag.id) : [...prev, tag.id]))
                  }
                  aria-pressed={on}
                  className={cn(
                    "rounded-full border px-4 py-2.5 text-[13.5px] font-medium transition-colors",
                    on ? "border-primary/70 bg-primary/10 text-primary" : "border-hairline",
                  )}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="mt-auto pt-12 lg:col-start-2 lg:row-start-3">
        <button
          type="button"
          disabled={step === 1 && languages.length === 0}
          onClick={() => (step === 2 ? finish() : setStep(step + 1))}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 text-[15px] font-semibold text-primary-foreground disabled:opacity-40"
        >
          {step === 2 ? "Start listening" : "Continue"}
          <ArrowRight className="size-4" aria-hidden />
        </button>
        {step === 2 ? (
          <button
            type="button"
            onClick={finish}
            className="mt-3 w-full py-2 text-[13px] text-muted-foreground"
          >
            Skip for now
          </button>
        ) : null}
        {prefs.onboarded ? null : null}
      </div>
    </main>
  );
}
