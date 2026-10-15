export type CadenceRelease = {
  version: string;
  date: string;
  title: string;
  description: string;
};

// Keep this deliberately selective: only major features, removals, and substantial
// interface changes belong in the public release log.
export const CADENCE_RELEASES: readonly CadenceRelease[] = [
  {
    version: "Version 1 · Discovery preview",
    date: "October 15, 2026",
    title: "Search finds its rhythm",
    description: "Platform-ranked Global and India charts, hourly discovery checks, and artwork-led language and mood browsing join a refined Search experience.",
  },
  {
    version: "Version 1 · Player preview",
    date: "October 14, 2026",
    title: "Two ways to follow every line",
    description:
      "A redesigned player with a live lyric above song details, a lyrics preview below playback controls, and an immersive full lyrics view with synchronized highlighting and seeking.",
  },
  {
    version: "Version 1 · Preview",
    date: "October 2026",
    title: "Cadence takes its full shape",
    description:
      "A complete music-first preview with personalized discovery, synced lyrics, profiles, sharing, and a redesigned player across phone, tablet, and desktop.",
  },
  {
    version: "Foundation",
    date: "September 2026",
    title: "The listening system begins",
    description:
      "Full-song playback, Search, Shorts, Library, sound controls, onboarding, and the permanent Android foundation arrived together.",
  },
];