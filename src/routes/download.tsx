import { createFileRoute } from "@tanstack/react-router";
import { DownloadLanding } from "@/components/DownloadLanding";

export const Route = createFileRoute("/download")({
  head: () => ({
    meta: [
      { title: "Download Cadence — music, beautifully played" },
      { name: "description", content: "Meet Cadence for Android: full-song playback, discovery, Shorts, a personal library and time-synced lyrics." },
      { property: "og:title", content: "Download Cadence" },
      { property: "og:description", content: "A focused music app for Android, built around what you actually listen to." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DownloadLanding,
});