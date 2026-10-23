import homeOld from "@/assets/landing/cadence-home.png.asset.json";
import homeNew from "@/assets/landing/cadence-home-loaded.png.asset.json";
import searchOld from "@/assets/landing/cadence-search.png.asset.json";
import searchNew from "@/assets/landing/cadence-search-loaded.png.asset.json";
import libraryOld from "@/assets/landing/cadence-library.png.asset.json";
import libraryNew from "@/assets/landing/cadence-library-loaded.png.asset.json";

export type UiChange = {
  screen: string;
  version: string;
  date: string;
  title: string;
  description: string;
  before: string;
  after: string;
};

// Curated before/after gallery. Add an entry only when a screen visibly changes
// in a major release; keep the earlier capture so the gallery grows over time.
export const UI_CHANGES: readonly UiChange[] = [
  {
    screen: "Home",
    version: "Version 1 · Preview",
    date: "October 2026",
    title: "From a quiet start to a living feed",
    description: "Daily mixes, trending music and friend circles replaced the early, sparse Home screen.",
    before: homeOld.url,
    after: homeNew.url,
  },
  {
    screen: "Search",
    version: "Version 1 · Discovery preview",
    date: "October 15, 2026",
    title: "Search learns to browse",
    description: "Ranked Global and India charts and artwork-led mood and language cards joined the search bar.",
    before: searchOld.url,
    after: searchNew.url,
  },
  {
    screen: "Library",
    version: "Version 1 · Preview",
    date: "October 2026",
    title: "A library that feels like yours",
    description: "Saved songs, watch list and history moved into a cleaner, fuller layout.",
    before: libraryOld.url,
    after: libraryNew.url,
  },
];
