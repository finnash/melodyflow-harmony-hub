import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [
    { title: "Privacy — Cadence" },
    { name: "description", content: "How Cadence handles account, listening, social and device information." },
    { property: "og:title", content: "Cadence Privacy" },
    { property: "og:description", content: "How Cadence handles account, listening, social and device information." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Privacy,
});

function Privacy() {
  return <LegalPage title="Privacy" updated="October 5, 2026">
    <p>Cadence uses account information to sign you in, keep your profile working and protect access to private features.</p>
    <h2>Listening and personalization</h2><p>Your saved music, recent listening, language choices and selected moods help shape recommendations. Public song links do not reveal your private profile.</p>
    <h2>Social activity</h2><p>Live listening activity, presence and last-seen information are available only to accepted buds through protected access rules.</p>
    <h2>Device information</h2><p>Cadence may use basic technical information needed to keep playback, offline recovery and security reliable. We do not sell personal information.</p>
    <h2>Your choices</h2><p>You can update your profile and social connections from the app. Account-deletion and data-export controls will be finalized before the public V1 release.</p>
  </LegalPage>;
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return <main className="landing-shell min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
    <div className="mx-auto max-w-3xl"><Link to="/download" className="font-landing-body text-[13px] text-primary">← Back to Cadence</Link><h1 className="mt-14 font-landing-heading text-5xl font-semibold">{title}</h1><p className="mt-3 font-landing-body text-[12px] text-muted-foreground">Last updated {updated}</p><article className="legal-copy mt-12">{children}</article></div>
  </main>;
}