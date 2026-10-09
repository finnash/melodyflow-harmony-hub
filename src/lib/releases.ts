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