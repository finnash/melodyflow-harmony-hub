import { Link } from "@tanstack/react-router";
import { ArrowDown, Check, CircleDashed, Download, Music2, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import icon from "@/assets/cadence-icon.png";
import homeScreen from "@/assets/landing/cadence-home-loaded.png.asset.json";
import searchScreen from "@/assets/landing/cadence-search-loaded.png.asset.json";
import shortsScreen from "@/assets/landing/cadence-shorts.png.asset.json";
import libraryScreen from "@/assets/landing/cadence-library-loaded.png.asset.json";
import playerScreen from "@/assets/landing/cadence-player.png.asset.json";
import lyricsVideo from "@/assets/landing/cadence-lyrics-motion.mp4.asset.json";
import lyricsWebm from "@/assets/landing/cadence-lyrics-motion.webm.asset.json";
import lyricsPoster from "@/assets/landing/cadence-lyrics-poster.png.asset.json";
import googleBadge from "@/assets/landing/google-play-badge.png.asset.json";
import appleBadge from "@/assets/landing/app-store-badge.svg.asset.json";
import { DownloadProfilePreview } from "@/components/DownloadProfilePreview";
import { useEffect, useRef } from "react";
import { CADENCE_RELEASES } from "@/lib/releases";
import { UI_CHANGES } from "@/lib/ui-gallery";

const SCREENS = [
  { name: "Home", detail: "Your listening, reshaped every day.", image: homeScreen.url },
  { name: "Search", detail: "Find the exact recording, not a close guess.", image: searchScreen.url },
  { name: "Shorts", detail: "Move through new music one track at a time.", image: shortsScreen.url },
  { name: "Player", detail: "Boom Shaka, front and centre.", image: playerScreen.url },
  { name: "Lyrics", detail: "Follow every line as the song moves.", image: lyricsPoster.url },
  { name: "Library", detail: "The songs you keep, always within reach.", image: libraryScreen.url },
  { name: "Profile", detail: "Your music identity. Fictional preview.", image: "" },
] as const;

function LyricsPreview() {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !motion.matches) void video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.05 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, []);
  return <video ref={ref} poster={lyricsPoster.url} muted loop playsInline preload="metadata" width={390} height={844} aria-label="Shape of You player with moving time-synced lyrics"><source src={lyricsWebm.url} type="video/webm" /><source src={lyricsVideo.url} type="video/mp4" /></video>;
}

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
              <a href="#top">Get Cadence</a>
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
              <div className="landing-store-option">
                <Button disabled variant="ghost" className="landing-store-badge disabled:opacity-100" aria-label="Android download coming after V1 compilation">
                  <img src={googleBadge.url} alt="Google Play" width={646} height={250} />
                </Button>
                <span>Android APK · after V1 compile</span>
              </div>
              <div className="landing-store-option">
                <Button disabled variant="ghost" className="landing-store-badge disabled:opacity-100" aria-label="iOS coming soon">
                  <img src={appleBadge.url} alt="App Store" width={120} height={40} />
                </Button>
                <span>iOS · coming soon</span>
              </div>
            </div>
            <p className="mt-4 flex items-center justify-center gap-2 font-landing-body text-[12px] text-muted-foreground lg:justify-start">
              <ShieldCheck className="size-4 text-primary" /> Downloads are not available yet. Not listed in stores.
            </p>
          </div>

          <div className="landing-stage" aria-label="Cadence app preview">
            <div className="landing-phone landing-phone--rear" aria-hidden>
              <img src={searchScreen.url} alt="" width={390} height={844} />
            </div>
            <div className="landing-phone landing-phone--main">
              <span className="landing-phone__speaker" aria-hidden />
              <div className="landing-demo-reel">
                {[homeScreen, shortsScreen, lyricsPoster].map((screen, index) => (
                  <img key={screen.asset_id} src={screen.url} alt={index === 0 ? "Fully loaded Cadence Home with your daily mix and trending music" : ""} width={390} height={844} />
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

      <section aria-labelledby="release-status-title" className="border-y border-hairline bg-surface/35 px-5 py-14 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:items-end">
          <div>
            <p className="font-landing-body text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Release status</p>
            <h2 id="release-status-title" className="mt-4 font-landing-heading text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[0.98]">Version 1 is taking shape.</h2>
            <p className="mt-4 max-w-lg font-landing-body text-[14px] leading-6 text-muted-foreground">The app can be previewed now. The signed Android build comes after Version 1 is approved; iOS follows later.</p>
          </div>
          <div className="landing-release-status" role="list" aria-label="Cadence release status">
            <div role="listitem">
              <span className="landing-release-status__icon landing-release-status__icon--ready"><Check aria-hidden /></span>
              <span><strong>Web preview</strong><small>Live for testing</small></span>
            </div>
            <div role="listitem">
              <span className="landing-release-status__icon"><Smartphone aria-hidden /></span>
              <span><strong>Android APK</strong><small>After V1 approval</small></span>
            </div>
            <div role="listitem">
              <span className="landing-release-status__icon"><CircleDashed aria-hidden /></span>
              <span><strong>iOS</strong><small>Coming later</small></span>
            </div>
          </div>
        </div>
      </section>

      <section id="inside" className="border-y border-hairline bg-surface/35 px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="font-landing-body text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">The actual app</p>
            <h2 className="mt-4 font-landing-heading text-[clamp(2.4rem,6vw,4.8rem)] font-semibold leading-[0.96]">No renders. No promises.<br />This is Cadence.</h2>
          </div>
          <div className="landing-screen-gallery no-scrollbar -mx-5 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 sm:-mx-8 sm:px-8 lg:-mx-5 lg:px-5">
            {SCREENS.map((screen, index) => (
              <article key={screen.name} className={`landing-screen-card ${index === 3 ? "lg:-translate-y-8" : index === 1 ? "lg:translate-y-8" : ""}`}>
                <div className="landing-screen-card__frame">
                  {screen.name === "Lyrics" ? <LyricsPreview /> : screen.name === "Profile" ? <DownloadProfilePreview /> : <img src={screen.image} alt={`${screen.name} screen in Cadence`} width={390} height={844} loading="lazy" />}
                </div>
                <p className="mt-4 font-landing-heading text-[17px] font-semibold">{screen.name}</p>
                <p className="mt-1 font-landing-body text-[12px] leading-5 text-muted-foreground">{screen.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="version-log-title" className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-end justify-between gap-6 border-b border-hairline pb-7">
            <div>
              <p className="font-landing-body text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Major changes only</p>
              <h2 id="version-log-title" className="mt-4 font-landing-heading text-[clamp(2.3rem,5vw,4.2rem)] font-semibold leading-none">Version log</h2>
            </div>
            <img src={icon} alt="Cadence" width={64} height={64} className="size-14 rounded-xl sm:size-16" />
          </div>
          <div className="landing-version-log">
            {CADENCE_RELEASES.map((release) => (
              <article key={release.version}>
                <img src={icon} alt="" width={44} height={44} />
                <div className="landing-version-log__meta">
                  <strong>{release.version}</strong>
                  <span>{release.date}</span>
                </div>
                <div>
                  <h3>{release.title}</h3>
                  <p>{release.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="ui-changelog" aria-labelledby="ui-changelog-title" className="border-t border-hairline bg-surface/35 px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="font-landing-body text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">UI change log</p>
            <h2 id="ui-changelog-title" className="mt-4 font-landing-heading text-[clamp(2.3rem,5vw,4.2rem)] font-semibold leading-none">Then and now.</h2>
            <p className="mt-4 font-landing-body text-[14px] leading-6 text-muted-foreground">A growing gallery of how Cadence has changed. Each pair shows a real earlier screen next to the version it became.</p>
          </div>
          <div className="mt-14 space-y-16">
            {UI_CHANGES.map((change) => (
              <article key={change.screen} className="grid gap-8 border-t border-hairline pt-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
                <div>
                  <p className="font-landing-body text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">{change.screen}</p>
                  <h3 className="mt-3 font-landing-heading text-[26px] font-semibold leading-tight">{change.title}</h3>
                  <p className="mt-3 font-landing-body text-[14px] leading-6 text-muted-foreground">{change.description}</p>
                  <p className="mt-5 font-landing-body text-[12px] text-muted-foreground"><strong className="text-foreground">{change.version}</strong> · {change.date}</p>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:gap-6">
                  {[{ label: "Before", src: change.before }, { label: "After", src: change.after }].map((shot) => (
                    <figure key={shot.label}>
                      <div className={`overflow-hidden rounded-[1.6rem] border bg-background shadow-player ${shot.label === "After" ? "border-primary/50" : "border-hairline opacity-80"}`}>
                        <img src={shot.src} alt={`${change.screen} screen ${shot.label.toLowerCase()} the update`} width={390} height={844} loading="lazy" className="block w-full" />
                      </div>
                      <figcaption className={`mt-3 text-center font-landing-body text-[11px] font-semibold uppercase tracking-[0.16em] ${shot.label === "After" ? "text-primary" : "text-muted-foreground"}`}>{shot.label}</figcaption>
                    </figure>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>


      <section className="border-t border-hairline px-5 py-20 sm:px-8 lg:py-28">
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