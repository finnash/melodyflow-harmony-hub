import { Link } from "@tanstack/react-router";
import { Apple, ArrowDown, Download, Music2, Play, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import icon from "@/assets/cadence-icon.png";
import homeScreen from "@/assets/landing/cadence-home.png.asset.json";
import searchScreen from "@/assets/landing/cadence-search.png.asset.json";
import shortsScreen from "@/assets/landing/cadence-shorts.png.asset.json";
import libraryScreen from "@/assets/landing/cadence-library.png.asset.json";
import playerScreen from "@/assets/landing/cadence-player.png.asset.json";

const SCREENS = [
  { name: "Home", detail: "Your listening, reshaped every day.", image: homeScreen.url },
  { name: "Search", detail: "Find the exact recording, not a close guess.", image: searchScreen.url },
  { name: "Shorts", detail: "Move through new music one track at a time.", image: shortsScreen.url },
  { name: "Player", detail: "Full controls, sound modes and synced lyrics.", image: playerScreen.url },
  { name: "Library", detail: "The songs you keep, always within reach.", image: libraryScreen.url },
] as const;

export function DownloadLanding() {
  return (
    <main className="landing-shell min-h-screen overflow-hidden bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-5">
        <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between rounded-2xl border border-hairline bg-surface/70 px-3 shadow-player backdrop-blur-2xl sm:px-5" aria-label="Landing navigation">
          <a href="#top" className="flex items-center gap-2.5" aria-label="Cadence home">
            <img src={icon} alt="" width={36} height={36} className="size-8 rounded-lg" />
            <span className="font-landing-heading text-[16px] font-semibold">Cadence</span>
          </a>
          <div className="flex items-center gap-1 sm:gap-3">
            <a href="#inside" className="hidden px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:block">Inside the app</a>
            <Button asChild size="sm" className="rounded-xl px-4">
              <a href="#download">Get Cadence</a>
            </Button>
          </div>
        </nav>
      </header>

      <section id="top" className="landing-hero relative min-h-[52rem] px-5 pb-16 pt-28 sm:px-8 lg:min-h-[58rem] lg:pt-32">
        <div className="landing-spotlight" aria-hidden />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-4">
          <div className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
            <p className="font-landing-body text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Listen without the noise</p>
            <h1 className="mt-5 font-landing-heading text-[clamp(3.25rem,8vw,6.5rem)] font-semibold leading-[0.9]">
              Music that<br />moves with you.
            </h1>
            <p className="mx-auto mt-6 max-w-md font-landing-body text-[16px] leading-7 text-muted-foreground lg:mx-0">
              New releases, deep cuts and the songs you already know—played in full, shaped around your taste.
            </p>
            <div id="download" className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Button disabled size="lg" className="h-16 justify-start rounded-xl px-5 disabled:opacity-100">
                <span className="grid size-9 place-items-center rounded-lg bg-primary-foreground/10"><Play className="size-5 fill-current" /></span>
                <span className="text-left">
                  <span className="block text-[10px] font-medium uppercase tracking-[0.12em] opacity-70">Android APK</span>
                  <span className="block text-[15px] font-semibold">Added after V1 compile</span>
                </span>
              </Button>
              <Button disabled variant="outline" size="lg" className="h-16 justify-start rounded-xl border-hairline bg-surface/55 px-5 disabled:opacity-100">
                <Apple className="size-7" />
                <span className="text-left">
                  <span className="block text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Download on iOS</span>
                  <span className="block text-[15px] font-semibold">Coming soon</span>
                </span>
              </Button>
            </div>
            <p className="mt-4 flex items-center justify-center gap-2 font-landing-body text-[12px] text-muted-foreground lg:justify-start">
              <ShieldCheck className="size-4 text-primary" /> The signed Android build will live here.
            </p>
          </div>

          <div className="landing-stage" aria-label="Cadence app preview">
            <div className="landing-phone landing-phone--rear" aria-hidden>
              <img src={searchScreen.url} alt="" width={390} height={844} />
            </div>
            <div className="landing-phone landing-phone--main">
              <span className="landing-phone__speaker" aria-hidden />
              <div className="landing-demo-reel">
                {[playerScreen, shortsScreen, homeScreen].map((screen, index) => (
                  <img key={screen.asset_id} src={screen.url} alt={index === 0 ? "Cadence player with playback controls and lyrics" : ""} width={390} height={844} />
                ))}
              </div>
            </div>
            <div className="landing-status-pill">
              <span className="landing-equalizer" aria-hidden><i /><i /><i /></span>
              <span><strong>Now playing</strong><small>Boom Shaka · KR$NA</small></span>
            </div>
          </div>
        </div>
        <a href="#inside" aria-label="See inside Cadence" className="absolute bottom-8 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full border border-hairline text-muted-foreground transition-colors hover:text-primary">
          <ArrowDown className="size-4" />
        </a>
      </section>

      <section id="inside" className="border-y border-hairline bg-surface/35 px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="font-landing-body text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">The actual app</p>
            <h2 className="mt-4 font-landing-heading text-[clamp(2.4rem,6vw,4.8rem)] font-semibold leading-[0.96]">No renders. No promises.<br />This is Cadence.</h2>
          </div>
          <div className="no-scrollbar -mx-5 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
            {SCREENS.map((screen, index) => (
              <article key={screen.name} className={`landing-screen-card ${index === 3 ? "lg:-translate-y-8" : index === 1 ? "lg:translate-y-8" : ""}`}>
                <div className="landing-screen-card__frame">
                  <img src={screen.image} alt={`${screen.name} screen in Cadence`} width={390} height={844} loading="lazy" />
                </div>
                <p className="mt-4 font-landing-heading text-[17px] font-semibold">{screen.name}</p>
                <p className="mt-1 font-landing-body text-[12px] leading-5 text-muted-foreground">{screen.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto grid max-w-5xl gap-10 border-y border-hairline py-12 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <Music2 className="size-6 text-primary" />
            <h2 className="mt-5 max-w-2xl font-landing-heading text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[0.98]">Built for listening.<br />Not for interrupting.</h2>
            <p className="mt-5 max-w-xl font-landing-body text-[15px] leading-7 text-muted-foreground">Your library and listening controls stay direct. Your private activity stays between accepted buds.</p>
          </div>
          <div className="flex flex-col gap-3 md:min-w-52">
            <Button disabled size="lg" className="h-12 rounded-xl"><Download className="size-4" /> APK after V1</Button>
            <Link to="/privacy" className="flex items-center justify-between border-b border-hairline py-3 font-landing-body text-[13px] text-muted-foreground hover:text-foreground">Privacy <span>↗</span></Link>
            <Link to="/terms" className="flex items-center justify-between border-b border-hairline py-3 font-landing-body text-[13px] text-muted-foreground hover:text-foreground">Terms <span>↗</span></Link>
          </div>
        </div>
      </section>

      <footer className="px-5 pb-10 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 border-t border-hairline pt-6 font-landing-body text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2"><img src={icon} alt="" width={24} height={24} className="size-6 rounded-md" /><span>Cadence · Music, beautifully played.</span></div>
          <p>Android first. iOS coming soon.</p>
        </div>
      </footer>
    </main>
  );
}