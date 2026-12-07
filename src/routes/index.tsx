import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Pause, Play, Search, X } from "lucide-react";
import { getFeed } from "@/lib/music.functions";
import { madeForYou } from "@/lib/recommend";
import { usePrefs } from "@/lib/store";
import { usePlayer } from "@/lib/player";
import { CadenceMark } from "@/components/CadenceMark";
import { HomeFeedSections } from "@/components/HomeFeedSections";
import { featuredCustomTrack, DITH_FEATURE_END } from "@/lib/custom-music";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cadence — latest Bollywood & Hollywood music, free" },
      {
        name: "description",
        content:
          "Cadence streams the latest Bollywood and Hollywood releases in full, with 8D sound, shorts and a feed that learns your taste. No ads.",
      },
      { property: "og:title", content: "Cadence — your music, beautifully played" },
      {
        property: "og:description",
        content: "Latest Bollywood and Hollywood tracks, full length, ad free, with 8D audio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const HOME_CATEGORIES = ["For You", "Browse", "Playlists", "Radio"] as const;
type HomeCategory = (typeof HOME_CATEGORIES)[number];

const CURATED_MIX_CARDS = [
  {
    id: "daily-mix-1",
    title: "Daily Mix 1",
    artwork: "/assets/cadence/after-hours-hero.png",
    gradient: "linear-gradient(180deg, rgba(16,24,42,0.06) 0%, rgba(12,18,32,0.72) 100%)",
    offset: 0,
  },
  {
    id: "chill-vibes",
    title: "Chill Vibes",
    artwork: "/assets/cadence/golden-hour-cover.png",
    gradient: "linear-gradient(180deg, rgba(28,18,38,0.06) 0%, rgba(20,14,32,0.72) 100%)",
    offset: 2,
  },
  {
    id: "evening-focus",
    title: "Evening Focus",
    artwork: "/assets/cadence/album-dawn-fm.png",
    gradient: "linear-gradient(180deg, rgba(14,22,34,0.06) 0%, rgba(10,16,28,0.78) 100%)",
    offset: 4,
  },
  {
    id: "midnight-drive",
    title: "Midnight Drive",
    artwork: "/assets/cadence/theme-aura.png",
    gradient: "linear-gradient(180deg, rgba(24,18,40,0.06) 0%, rgba(18,12,30,0.78) 100%)",
    offset: 6,
  },
] as const;

const SLIDE_INTERVAL_MS = 5000;

function Home() {
  const navigate = useNavigate();
  const { prefs, ready } = usePrefs();
  const player = usePlayer();
  const feedFn = useServerFn(getFeed);

  const [activeCategory, setActiveCategory] = useState<HomeCategory>("For You");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [isBannerHovered, setIsBannerHovered] = useState(false);
  const [expandedSection, setExpandedSection] = useState<"none" | "recent" | "mixes">("none");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [featured, setFeatured] = useState(() => featuredCustomTrack());
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setFeatured(featuredCustomTrack()),
      Math.max(0, DITH_FEATURE_END - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready && !prefs.onboarded) void navigate({ to: "/welcome" });
  }, [ready, prefs.onboarded, navigate]);

  const languages = prefs.languages.length ? prefs.languages : ["hindi", "english"];
  const recentArtists = [
    ...new Set(
      prefs.history
        .slice(0, 12)
        .flatMap((item) => item.artist.split(",").map((artist) => artist.trim()))
        .filter(Boolean),
    ),
  ].slice(0, 6);
  const savedArtists = [
    ...new Set(
      prefs.library
        .slice(0, 12)
        .flatMap((item) => item.artist.split(",").map((artist) => artist.trim()))
        .filter(Boolean),
    ),
  ].slice(0, 6);

  const { data, isLoading } = useQuery({
    queryKey: ["feed", languages, prefs.tags, recentArtists, savedArtists],
    queryFn: () => feedFn({ data: { languages, tags: prefs.tags, recentArtists, savedArtists } }),
    enabled: ready,
    staleTime: 1000 * 60 * 10,
  });

  const allFeedTracks = useMemo(() => {
    const seen = new Set<string>();
    const list = [];
    for (const sec of data?.sections ?? []) {
      for (const t of sec.tracks) {
        if (!seen.has(t.id)) {
          seen.add(t.id);
          list.push(t);
        }
      }
    }
    return list;
  }, [data]);

  const picks = useMemo(() => {
    const ranked = data ? madeForYou(data.sections, prefs) : [];
    return featured ? [featured, ...ranked.filter((t) => t.id !== featured.id)] : ranked;
  }, [data, prefs, featured]);

  const featuredSlides = useMemo(() => {
    const sections = data?.sections ?? [];
    let pool = picks;
    if (activeCategory === "Browse" && sections[1]?.tracks.length) {
      pool = sections[1].tracks;
    } else if (activeCategory === "Playlists" && sections[2]?.tracks.length) {
      pool = sections[2].tracks;
    } else if (activeCategory === "Radio" && sections.length) {
      pool = [...sections].reverse()[0]?.tracks ?? picks;
    }
    const merged = [...pool, ...allFeedTracks].filter(
      (t, i, arr) => arr.findIndex((x) => x.id === t.id) === i,
    );
    return merged.slice(0, 6);
  }, [data, picks, allFeedTracks, activeCategory]);

  const recentTracks = useMemo(() => {
    const hist = prefs.history.slice(0, 12).map((h) => h.track).filter(Boolean);
    const source = hist.length ? hist : allFeedTracks;
    return expandedSection === "recent" ? source.slice(0, 12) : source.slice(0, 6);
  }, [prefs.history, allFeedTracks, expandedSection]);

  const mixPool = useMemo(() => {
    const sections = data?.sections ?? [];
    let pool = picks;
    if (activeCategory === "Browse" && sections[1]?.tracks.length) {
      pool = sections[1].tracks;
    } else if (activeCategory === "Playlists" && sections[2]?.tracks.length) {
      pool = sections[2].tracks;
    } else if (activeCategory === "Radio" && sections.length) {
      pool = sections[sections.length - 1]?.tracks ?? picks;
    }
    const merged = [...pool, ...allFeedTracks].filter(
      (t, i, arr) => arr.findIndex((x) => x.id === t.id) === i,
    );
    return merged;
  }, [data, picks, allFeedTracks, activeCategory]);

  const visibleMixCards = useMemo(
    () => (expandedSection === "mixes" ? CURATED_MIX_CARDS : CURATED_MIX_CARDS.slice(0, 2)),
    [expandedSection],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const pool = [...picks, ...allFeedTracks].filter(
      (t, i, arr) => arr.findIndex((x) => x.id === t.id) === i,
    );
    return pool
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          (t.album?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 5);
  }, [searchQuery, picks, allFeedTracks]);

  useEffect(() => {
    if (featuredSlides.length <= 1 || isBannerHovered) return;
    const id = window.setInterval(() => {
      setSlideDirection(1);
      setFeaturedIndex((i) => (i + 1) % featuredSlides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [featuredSlides.length, isBannerHovered]);

  const handleNextSlide = () => {
    if (!featuredSlides.length) return;
    setSlideDirection(1);
    setFeaturedIndex((i) => (i + 1) % featuredSlides.length);
  };

  const handlePrevSlide = () => {
    if (!featuredSlides.length) return;
    setSlideDirection(-1);
    setFeaturedIndex((i) => (i - 1 + featuredSlides.length) % featuredSlides.length);
  };

  const safeIdx = featuredSlides.length ? featuredIndex % featuredSlides.length : 0;
  const activeSlide = featuredSlides[safeIdx];
  const prevSlide =
    featuredSlides.length > 1
      ? featuredSlides[(safeIdx - 1 + featuredSlides.length) % featuredSlides.length]
      : undefined;
  const nextSlide =
    featuredSlides.length > 1 ? featuredSlides[(safeIdx + 1) % featuredSlides.length] : undefined;

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-white select-none">
      {/* Fixed full-viewport Home gradient so bottom always brightens behind MiniPlayer + TabBar */}
      <div
        aria-hidden="true"
        className="screen-home pointer-events-none fixed inset-0 z-0"
      />

      {/* Dynamic background ambient glow when Dynamic Theme is active */}
      {prefs.dynamicTheme && player.current ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
          style={{ background: "var(--cadence-dynamic-glow, transparent)" }}
        />
      ) : null}

      {/* Top Header (scroll-elevated frosted glass) */}
      <header
        className={`relative z-20 flex shrink-0 items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 transition-all duration-200 ${
          isScrolled ? "border-b border-white/8 bg-black/22 backdrop-blur-md" : ""
        }`}
      >
        <CadenceMark size={26} />

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsSearchOpen((v) => !v)}
            aria-label="Search tracks"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/95 transition-all hover:bg-white/10 active:scale-90"
          >
            {isSearchOpen ? (
              <X className="h-[19px] w-[19px] stroke-[2.1]" />
            ) : (
              <Search className="h-[19px] w-[19px] stroke-[2.1]" />
            )}
          </button>

          <Link
            to="/profile"
            aria-label="Open profile"
            className="h-8 w-8 cursor-pointer overflow-hidden rounded-full ring-1 ring-white/30 transition-all hover:ring-white/60 active:scale-90"
          >
            <img
              src="/assets/cadence/user-avatar.png"
              alt="Profile"
              className="h-full w-full object-cover"
            />
          </Link>
        </div>
      </header>

      {/* Expandable Inline Search Drawer */}
      <AnimatePresence>
        {isSearchOpen ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="relative z-20 shrink-0 overflow-hidden px-4"
          >
            <div className="mb-2 mt-1 rounded-xl border border-white/15 bg-black/25 p-2 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Search className="ml-1 h-4 w-4 text-white/60" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim()) {
                      void navigate({ to: "/search", search: { q: searchQuery.trim() } });
                    }
                  }}
                  placeholder="Search songs, artists, albums..."
                  className="w-full bg-transparent text-[13px] text-white placeholder-white/50 outline-none"
                  autoFocus
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="text-white/60 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              {searchQuery.trim() ? (
                <div className="mt-2 max-h-40 space-y-1 overflow-y-auto border-t border-white/10 pt-1.5">
                  {searchResults.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => void navigate({ to: "/search", search: { q: searchQuery.trim() } })}
                      className="w-full py-1.5 text-center text-[12px] text-white/75 hover:text-white"
                    >
                      Search all of Cadence for "{searchQuery.trim()}"
                    </button>
                  ) : (
                    searchResults.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          player.playQueue([track], 0);
                          setIsSearchOpen(false);
                          setSearchQuery("");
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-white/10"
                      >
                        <img
                          src={track.image}
                          alt={track.title}
                          className="h-8 w-8 rounded object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium text-white">
                            {track.title}
                          </p>
                          <p className="truncate text-[10.5px] text-white/60">{track.artist}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Scrollable Main Area */}
      <main
        onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 8)}
        className="no-scrollbar relative z-10 flex-1 overflow-y-auto pb-[calc(8.75rem+env(safe-area-inset-bottom))]"
      >
        {/* Category Filter Pills — evenly balanced across phone width */}
        <div className="no-scrollbar flex items-center justify-between gap-2 overflow-x-auto px-4 pt-1.5 pb-1.5">
          {HOME_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setActiveCategory(category);
                  setFeaturedIndex(0);
                }}
                className={`flex-1 cursor-pointer whitespace-nowrap rounded-full px-3 py-[7px] text-center text-[12.5px] font-medium transition-all duration-200 active:scale-95 ${
                  active
                    ? "shadow-sm"
                    : "bg-white/12 text-white/88 hover:bg-white/18"
                }`}
                style={
                  active
                    ? {
                        backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                        color: "var(--cadence-accent-chip-text, #182338)",
                      }
                    : undefined
                }
              >
                {category}
              </button>
            );
          })}
        </div>

        {isLoading && !data ? (
          <HomeSkeleton />
        ) : (
          <>
            {/* Hero Slideshow Banner with Flanking Peeking Cards */}
            {activeSlide ? (
              <div
                className="mt-2 overflow-hidden"
                onMouseEnter={() => setIsBannerHovered(true)}
                onMouseLeave={() => setIsBannerHovered(false)}
                onTouchStart={(e) => {
                  touchStartX.current = e.touches[0]?.clientX ?? null;
                  setIsBannerHovered(true);
                }}
                onTouchEnd={(e) => {
                  const start = touchStartX.current;
                  const end = e.changedTouches[0]?.clientX ?? null;
                  touchStartX.current = null;
                  setIsBannerHovered(false);
                  if (start !== null && end !== null && Math.abs(end - start) > 36) {
                    if (end < start) handleNextSlide();
                    else handlePrevSlide();
                  }
                }}
              >
                <div className="relative flex h-[min(56vw,244px)] items-center justify-center">
                  {/* Left Peeking Card */}
                  {prevSlide ? (
                    <button
                      type="button"
                      onClick={handlePrevSlide}
                      aria-label={`Previous featured release: ${prevSlide.title}`}
                      className="absolute left-[calc(50%-min(34vw,148px)-68px)] top-1/2 h-[min(48vw,208px)] w-[56px] -translate-y-1/2 cursor-pointer overflow-hidden rounded-[18px] opacity-45 transition-all duration-300 hover:opacity-65"
                    >
                      <img
                        src={prevSlide.image}
                        alt={prevSlide.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/25" />
                    </button>
                  ) : null}

                  {/* Right Peeking Card */}
                  {nextSlide ? (
                    <button
                      type="button"
                      onClick={handleNextSlide}
                      aria-label={`Next featured release: ${nextSlide.title}`}
                      className="absolute right-[calc(50%-min(34vw,148px)-68px)] top-1/2 h-[min(48vw,208px)] w-[56px] -translate-y-1/2 cursor-pointer overflow-hidden rounded-[18px] opacity-45 transition-all duration-300 hover:opacity-65"
                    >
                      <img
                        src={nextSlide.image}
                        alt={nextSlide.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/25" />
                    </button>
                  ) : null}

                  {/* Center Active Featured Card */}
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={`${activeCategory}-${activeSlide.id}`}
                      initial={{ opacity: 0, x: slideDirection * 32, scale: 0.94 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: slideDirection * -32, scale: 0.94 }}
                      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                      className="group relative h-[min(54vw,236px)] w-[min(68vw,296px)] overflow-hidden rounded-[22px] shadow-[0_14px_34px_rgba(0,0,0,0.42)]"
                    >
                      <motion.img
                        src={activeSlide.image}
                        alt={`${activeSlide.title} by ${activeSlide.artist}`}
                        initial={{ scale: 1.04 }}
                        animate={{ scale: 1.1 }}
                        transition={{ duration: 6, ease: "easeOut" }}
                        className="h-full w-full object-cover"
                      />

                      {/* Gradient overlay */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(180deg, rgba(16,22,34,0.08) 0%, rgba(16,22,34,0.18) 45%, rgba(12,17,28,0.88) 100%)",
                        }}
                      />

                      {/* Bottom info (Title on top, Artist below) & Play CTA */}
                      <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2.5">
                        <div className="min-w-0 text-left">
                          <h2 className="font-display truncate text-[20px] font-bold leading-[1.08] tracking-tight text-white">
                            {activeSlide.title}
                          </h2>
                          <p className="mt-0.5 truncate text-[12px] font-medium leading-tight text-white/80">
                            {activeSlide.artist}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (player.current?.id === activeSlide.id) {
                              player.toggle();
                            } else {
                              player.playQueue(featuredSlides, safeIdx);
                            }
                          }}
                          aria-label={`Play ${activeSlide.title} by ${activeSlide.artist}`}
                          className="flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full shadow-lg transition-transform hover:scale-105 active:scale-90"
                          style={{
                            backgroundColor: "var(--cadence-play-bg, #FFFFFF)",
                            color: "var(--cadence-play-icon, #1C2534)",
                          }}
                        >
                          {player.current?.id === activeSlide.id && player.playing ? (
                            <Pause className="h-[14px] w-[14px] fill-current" />
                          ) : (
                            <Play className="ml-0.5 h-[14px] w-[14px] fill-current" />
                          )}
                        </button>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Slideshow Indicator Dots */}
                <div className="mt-2.5 flex items-center justify-center gap-1.5">
                  {featuredSlides.map((slide, idx) => {
                    const isCurrent = idx === safeIdx;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => {
                          setSlideDirection(idx >= safeIdx ? 1 : -1);
                          setFeaturedIndex(idx);
                        }}
                        aria-label={`Show featured slide ${idx + 1}: ${slide.title}`}
                        className={`relative h-[5px] cursor-pointer overflow-hidden rounded-full transition-all duration-300 ${
                          isCurrent
                            ? "w-[20px] bg-white/30"
                            : "w-[5px] bg-white/35 hover:bg-white/60"
                        }`}
                      >
                        {isCurrent ? (
                          <motion.span
                            key={`progress-${activeCategory}-${safeIdx}-${isBannerHovered}`}
                            initial={{ scaleX: isBannerHovered ? 0.45 : 0 }}
                            animate={{ scaleX: isBannerHovered ? 0.45 : 1 }}
                            transition={{
                              duration: isBannerHovered ? 0.2 : SLIDE_INTERVAL_MS / 1000,
                              ease: "linear",
                            }}
                            style={{ transformOrigin: "left center" }}
                            className="absolute inset-0 rounded-full bg-white"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Recently Played Section — 3 proportional cards + peek of 4th */}
            {recentTracks.length ? (
              <section className="mt-3.5 px-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-display text-[15px] font-semibold tracking-tight text-white">
                    Recently Played
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSection(expandedSection === "recent" ? "none" : "recent")
                    }
                    className="cursor-pointer text-[12px] font-medium text-white/75 transition-colors hover:text-white"
                  >
                    {expandedSection === "recent" ? "Show Less" : "See All"}
                  </button>
                </div>

                <div className="no-scrollbar -mr-4 flex gap-3 overflow-x-auto pr-4 pb-0.5">
                  {recentTracks.map((track, idx) => {
                    const isActive = player.current?.id === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => player.playQueue(recentTracks, idx)}
                        aria-label={`Play ${track.title} by ${track.artist}`}
                        className="group w-[calc((100vw-32px-24px)/3.18)] max-w-[120px] shrink-0 cursor-pointer text-left transition-transform active:scale-[0.96]"
                      >
                        <div
                          className="relative aspect-[1.06/1] w-full overflow-hidden rounded-[13px] shadow-md transition-all"
                          style={{
                            boxShadow: isActive
                              ? "0 0 0 2px var(--cadence-accent-highlight, #7DA8F7)"
                              : undefined,
                          }}
                        >
                          <img
                            src={track.image}
                            alt={track.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          {isActive && player.playing ? (
                            <div className="absolute right-1.5 bottom-1.5 flex h-4 items-end gap-[2px] rounded-md bg-black/65 px-1.5 py-1 backdrop-blur-sm">
                              <span
                                className="animate-eq-1 h-2 w-[2px] rounded-full"
                                style={{
                                  backgroundColor: "var(--cadence-accent-highlight, #7DA8F7)",
                                }}
                              />
                              <span
                                className="animate-eq-2 h-2.5 w-[2px] rounded-full"
                                style={{
                                  backgroundColor: "var(--cadence-accent-highlight, #7DA8F7)",
                                }}
                              />
                              <span
                                className="animate-eq-3 h-1.5 w-[2px] rounded-full"
                                style={{
                                  backgroundColor: "var(--cadence-accent-highlight, #7DA8F7)",
                                }}
                              />
                            </div>
                          ) : null}
                        </div>
                        <p className="mt-1.5 truncate text-[12px] font-semibold leading-tight text-white">
                          {track.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] leading-tight text-white/70">
                          {track.artist}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Made For You Section — Clean atmospheric mix cards (1 row default) */}
            {mixPool.length ? (
              <section className="mt-3.5 px-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-display text-[15px] font-semibold tracking-tight text-white">
                    Made For You
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSection(expandedSection === "mixes" ? "none" : "mixes")
                    }
                    className="cursor-pointer text-[12px] font-medium text-white/75 transition-colors hover:text-white"
                  >
                    {expandedSection === "mixes" ? "Show Less" : "See All"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {visibleMixCards.map((mix) => {
                    const startIdx = mix.offset % mixPool.length;
                    return (
                      <button
                        key={mix.id}
                        type="button"
                        onClick={() => player.playQueue(mixPool, startIdx)}
                        aria-label={`Play ${mix.title}`}
                        className="group relative h-[74px] cursor-pointer overflow-hidden rounded-[15px] text-left shadow-md transition-transform active:scale-[0.97]"
                      >
                        <img
                          src={mix.artwork}
                          alt={mix.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0"
                          style={{ background: mix.gradient }}
                        />
                        <div className="absolute inset-x-3 bottom-2.5">
                          <p className="font-display truncate text-[14px] font-semibold leading-tight text-white">
                            {mix.title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Below-the-fold Feed Sections (visible when scrolling down) */}
            <div className="mt-5">
              <HomeFeedSections
                jumpBackTracks={recentTracks.length ? recentTracks : picks}
                newReleases={data?.sections[0]?.tracks ?? picks}
                trendingTracks={data?.sections[1]?.tracks ?? allFeedTracks}
                moodTracks={data?.sections[2]?.tracks ?? allFeedTracks}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="mt-3 px-4" aria-hidden>
      <div className="mx-auto h-[min(54vw,236px)] w-[min(68vw,296px)] rounded-[22px] bg-white/10" />
      <div className="mt-5 h-4 w-32 rounded bg-white/10" />
      <div className="mt-2.5 flex gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-[calc((100vw-32px-24px)/3.18)] max-w-[120px] shrink-0">
            <div className="aspect-[1.06/1] w-full rounded-[13px] bg-white/10" />
            <div className="mt-1.5 h-3 w-20 rounded bg-white/10" />
          </div>
        ))}
      </div>
      <div className="mt-4 h-4 w-28 rounded bg-white/10" />
      <div className="mt-2.5 grid grid-cols-2 gap-3">
        {[0, 1].map((i) => (
          <div key={i} className="h-[74px] rounded-[15px] bg-white/10" />
        ))}
      </div>
    </div>
  );
}
