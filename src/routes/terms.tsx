import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/routes/privacy";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [
    { title: "Terms — Cadence" },
    { name: "description", content: "The terms for using Cadence and its music, social and sharing features." },
    { property: "og:title", content: "Cadence Terms" },
    { property: "og:description", content: "The terms for using Cadence and its music, social and sharing features." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Terms,
});

function Terms() {
  return <LegalPage title="Terms" updated="October 5, 2026">
    <p>Cadence is currently a test release. By using it, you agree to use the service lawfully and not interfere with playback, accounts or other listeners.</p>
    <h2>Music access</h2><p>Music availability can change by recording, region and catalogue source. Cadence does not promise that every song or lyric will always remain available.</p>
    <h2>Your account</h2><p>You are responsible for activity under your account and for keeping your sign-in details secure. Usernames and uploaded profile images must not impersonate or harm others.</p>
    <h2>Test releases</h2><p>Early builds may change, pause or lose test data while Cadence moves toward V1. Important release and account controls will be finalized before public availability.</p>
    <h2>Acceptable use</h2><p>Do not abuse public sharing, evade access controls, automate fake activity or attempt to view another listener’s private information.</p>
  </LegalPage>;
}