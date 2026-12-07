import { Link } from "@tanstack/react-router";
import { BadgeCheck, Play } from "lucide-react";
import type { Track } from "@/lib/music";
import { formatTime } from "@/lib/music";
import { usePlayer } from "@/lib/player";

interface HomeFeedSectionsProps {
  jumpBackTracks: Track[];
  newReleases: Track[];
  trendingTracks: Track[];
  moodTracks: Track[];
}

const MOOD_STATIONS = [
  { title: "Late Night Drive", subtitle: "Synthwave · R&B", gradient: "linear-gradient(180deg, rgba(18,22,40,0.06) 0%, rgba(18,22,40,0.82) 100%)" },
  { title: "Morning Focus", subtitle: "Lo-Fi · Ambient", gradient: "linear-gradient(180deg, rgba(16,28,36,0.06) 0%, rgba(16,28,36,0.82) 100%)" },
  { title: "Golden Hour", subtitle: "Indie · Acoustic", gradient: "linear-gradient(180deg, rgba(36,24,38,0.06) 0%, rgba(36,24,38,0.82) 100%)" },
  { title: "Pulse Workout", subtitle: "Pop · Electronic", gradient: "linear-gradient(180deg, rgba(24,20,38,0.06) 0%, rgba(24,20,38,0.82) 100%)" },
];

export function HomeFeedSections({
  jumpBackTracks,
  newReleases,
  trendingTracks,
  moodTracks,
}: HomeFeedSectionsProps) {
  const player = usePlayer();

  // Derive unique featured artists from feed tracks
  const featuredArtists = (() => {
    const seen = new Set<string>();
    const list: { name: string; image: string; track: Track; idx: number }[] = [];
    const pool = [...trendingTracks, ...newReleases, ...jumpBackTracks];
    pool.forEach((t, idx) => {
      const primary = t.artist.split(",")[0]?.trim();
      if (primary && !seen.has(primary)) {
        seen.add(primary);
        list.push({ name: primary, image: t.image, track: t, idx });
      }
    });
    return list.slice(0, 8);
  })();

  return (
    <div className="mt-4 space-y-4 px-3.5">
      {/* 1. Jump Back In — Compact 2x2 Quick-Resume Grid */}
      {jumpBackTracks.length ? (
        <section aria-label="Jump Back In">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-[13.5px] font-semibold tracking-tight text-white">
              Jump Back In
            </h3>
            <span className="text-[10.5px] font-medium text-white/65">Quick resume</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {jumpBackTracks.slice(0, 4).map((track, idx) => {
              const isActive = player.current?.id === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => player.playQueue(jumpBackTracks, idx)}
                  aria-label={`Resume ${track.title} by ${track.artist}`}
                  className="flex cursor-pointer items-center gap-2 rounded-[11px] border border-white/12 bg-black/26 p-1.5 pr-2.5 text-left backdrop-blur-md transition-all hover:bg-black/38 active:scale-[0.97]"
                  style={{
                    boxShadow: isActive
                      ? "inset 0 0 0 1.5px var(--cadence-accent-highlight, #7DA8F7)"
                      : undefined,
                  }}
                >
                  <img
                    src={track.image}
                    alt={track.title}
                    className="h-9 w-9 shrink-0 rounded-[7px] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold leading-tight text-white">
                      {track.title}
                    </p>
                    <p className="mt-0.5 truncate text-[9.5px] leading-tight text-white/70">
                      {track.artist}
                    </p>
                  </div>
                  {isActive && player.playing ? (
                    <div className="flex h-3 shrink-0 items-end gap-[1.5px]">
                      <span
                        className="animate-eq-1 h-2 w-[2px] rounded-full"
                        style={{ backgroundColor: "var(--cadence-accent-highlight, #7DA8F7)" }}
                      />
                      <span
                        className="animate-eq-2 h-3 w-[2px] rounded-full"
                        style={{ backgroundColor: "var(--cadence-accent-highlight, #7DA8F7)" }}
                      />
                      <span
                        className="animate-eq-3 h-1.5 w-[2px] rounded-full"
                        style={{ backgroundColor: "var(--cadence-accent-highlight, #7DA8F7)" }}
                      />
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 2. Featured Artists — Horizontal Circular Portraits */}
      {featuredArtists.length ? (
        <section aria-label="Featured Artists">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-[13.5px] font-semibold tracking-tight text-white">
              Featured Artists
            </h3>
            <Link
              to="/search"
              className="text-[11px] font-medium text-white/75 transition-colors hover:text-white"
            >
              Artist View
            </Link>
          </div>

          <div className="no-scrollbar -mr-3.5 flex gap-2.5 overflow-x-auto pr-3.5 pb-0.5">
            {featuredArtists.map((artist) => (
              <button
                key={artist.name}
                type="button"
                onClick={() => player.playQueue([artist.track], 0)}
                aria-label={`Play ${artist.name}`}
                className="group flex w-[78px] shrink-0 cursor-pointer flex-col items-center text-center transition-transform active:scale-[0.96]"
              >
                <div className="relative h-[62px] w-[62px] overflow-hidden rounded-full shadow-md ring-1 ring-white/25">
                  <img
                    src={artist.image}
                    alt={artist.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="mt-1.5 flex max-w-full items-center justify-center gap-0.5">
                  <p className="truncate text-[10px] font-semibold leading-tight text-white">
                    {artist.name}
                  </p>
                  <BadgeCheck
                    className="h-2.5 w-2.5 shrink-0"
                    style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                  />
                </div>
                <p className="mt-0.5 w-full truncate text-[9.5px] leading-tight text-white/70">
                  {artist.track.title}
                </p>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* 3. New Releases — Horizontal Album Shelf */}
      {newReleases.length ? (
        <section aria-label="New Releases">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-[13.5px] font-semibold tracking-tight text-white">
              New Releases
            </h3>
            <span className="text-[10.5px] font-medium text-white/65">Fresh drops</span>
          </div>

          <div className="no-scrollbar -mr-3.5 flex gap-2.5 overflow-x-auto pr-3.5 pb-0.5">
            {newReleases.slice(0, 8).map((track, idx) => (
              <button
                key={track.id}
                type="button"
                onClick={() => player.playQueue(newReleases, idx)}
                aria-label={`Play release ${track.title} by ${track.artist}`}
                className="group w-[104px] shrink-0 cursor-pointer text-left transition-transform active:scale-[0.96]"
              >
                <div className="relative h-[104px] w-[104px] overflow-hidden rounded-[12px] shadow-md ring-1 ring-white/15">
                  <img
                    src={track.image}
                    alt={track.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute right-1.5 bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-90 backdrop-blur-md transition-transform group-hover:scale-105">
                    <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
                  </span>
                </div>
                <p className="mt-1.5 truncate text-[11px] font-semibold leading-tight text-white">
                  {track.title}
                </p>
                <p className="mt-0.5 truncate text-[9.5px] leading-tight text-white/75 tabular-nums">
                  {track.artist}
                </p>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. Trending Now — Compact Ranked Track List */}
      {trendingTracks.length ? (
        <section
          aria-label="Trending Now"
          className="rounded-[16px] border border-white/12 bg-black/28 p-2.5 backdrop-blur-md"
        >
          <div className="mb-1.5 flex items-center justify-between px-1">
            <h3 className="font-display text-[13px] font-semibold tracking-tight text-white">
              Trending Now
            </h3>
            <span className="text-[10px] font-medium text-white/65">Top Charts</span>
          </div>

          <div className="space-y-1">
            {trendingTracks.slice(0, 4).map((track, idx) => {
              const isActive = player.current?.id === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => player.playQueue(trendingTracks, idx)}
                  aria-label={`Play trending track ${idx + 1}: ${track.title} by ${track.artist}`}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] p-1.5 text-left transition-all hover:bg-white/10 active:scale-[0.98]"
                  style={{
                    backgroundColor: isActive ? "rgba(255, 255, 255, 0.12)" : undefined,
                  }}
                >
                  <span
                    className="w-4 shrink-0 text-center text-[10.5px] font-bold tabular-nums"
                    style={{
                      color: isActive
                        ? "var(--cadence-accent-highlight, #7DA8F7)"
                        : "rgba(255,255,255,0.55)",
                    }}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <img
                    src={track.image}
                    alt={track.title}
                    className="h-8 w-8 shrink-0 rounded-[6px] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-[11.5px] font-semibold leading-tight"
                      style={{
                        color: isActive
                          ? "var(--cadence-accent-highlight, #7DA8F7)"
                          : "#FFFFFF",
                      }}
                    >
                      {track.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] leading-tight text-white/70">
                      {track.artist}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-white/65 tabular-nums">
                    {formatTime(track.duration)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 5. Curated Moods — Atmospheric 2x2 Station Cards */}
      {moodTracks.length ? (
        <section aria-label="Curated Moods">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-[13.5px] font-semibold tracking-tight text-white">
              Curated Moods
            </h3>
            <span className="text-[10.5px] font-medium text-white/65">Stations</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {MOOD_STATIONS.map((station, idx) => {
              const track = moodTracks[idx % moodTracks.length];
              if (!track) return null;
              return (
                <button
                  key={station.title}
                  type="button"
                  onClick={() => player.playQueue(moodTracks, idx % moodTracks.length)}
                  aria-label={`Play ${station.title} station`}
                  className="group relative h-[70px] cursor-pointer overflow-hidden rounded-[13px] text-left shadow-md ring-1 ring-white/15 transition-transform active:scale-[0.97]"
                >
                  <img
                    src={track.image}
                    alt={station.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{ background: station.gradient }}
                  />
                  <div className="absolute inset-x-2.5 bottom-2">
                    <p className="font-display truncate text-[12px] font-semibold leading-tight text-white">
                      {station.title}
                    </p>
                    <p className="mt-0.5 truncate text-[9.5px] leading-tight text-white/75">
                      {station.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
