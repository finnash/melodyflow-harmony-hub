import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  ListPlus,
  Loader2,
  Lock,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import { formatTime, type Track } from "@/lib/music";
import { getFeed } from "@/lib/music.functions";
import {
  downloadTrackOffline,
  formatOfflineBytes,
  removeTrackOffline,
  useOfflineDownloads,
} from "@/lib/offline-cache";
import { usePlayer } from "@/lib/player";
import {
  createCustomPlaylist,
  deleteCustomPlaylist,
  toggleLibrary,
  toggleTrackInPlaylist,
  usePrefs,
  type CustomPlaylist,
} from "@/lib/store";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Your Library — Cadence" },
      {
        name: "description",
        content: "Your playlists, saved songs, and albums on Cadence.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:title", content: "Your Library on Cadence" },
      { property: "og:description", content: "Playlists and saved songs, one tap from playing." },
    ],
  }),
  component: LibraryPage,
});

type LibraryFilter = "All" | "Playlists" | "Songs" | "Albums";
type LibrarySheet =
  | { kind: "none" }
  | { kind: "new-playlist" }
  | { kind: "add-song"; targetPlaylistId?: string }
  | { kind: "pick-playlist"; track: Track };

function PlaylistMosaic({
  playlist,
  sizeClass = "w-11 h-11 rounded-[10px]",
}: {
  playlist: CustomPlaylist;
  sizeClass?: string;
}) {
  if (playlist.id === "liked") {
    return (
      <div
        className={`${sizeClass} flex shrink-0 items-center justify-center shadow-sm`}
        style={{
          backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
          color: "var(--cadence-accent-chip-text, #182338)",
        }}
      >
        <Heart className="h-[46%] w-[46%] fill-current" />
      </div>
    );
  }

  const covers = playlist.tracks
    .slice(0, 4)
    .map((t) => t.image)
    .filter(Boolean);

  if (covers.length === 0) {
    return (
      <div
        className={`${sizeClass} flex shrink-0 items-center justify-center border border-white/15 bg-white/10`}
      >
        <Music2 className="h-5 w-5 text-white/60" />
      </div>
    );
  }

  if (covers.length < 4) {
    return (
      <div className={`${sizeClass} shrink-0 overflow-hidden shadow-md ring-1 ring-white/15`}>
        <img src={covers[0]} alt={playlist.name} className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} grid shrink-0 grid-cols-2 grid-rows-2 overflow-hidden shadow-md ring-1 ring-white/15`}
    >
      {covers.map((url, idx) => (
        <img key={`${playlist.id}-${idx}`} src={url} alt="" className="h-full w-full object-cover" />
      ))}
    </div>
  );
}

function LibraryPage() {
  const { prefs, ready } = usePrefs();
  const offline = useOfflineDownloads();
  const player = usePlayer();
  const feedFn = useServerFn(getFeed);

  const [filter, setFilter] = useState<LibraryFilter>("All");
  const [query, setQuery] = useState("");
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<LibrarySheet>({ kind: "none" });
  const [toast, setToast] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // New playlist form
  const [newPlName, setNewPlName] = useState("");
  const [newPlTrackIds, setNewPlTrackIds] = useState<string[]>([]);

  // Add song sheet search
  const [songSearch, setSongSearch] = useState("");

  const languages = prefs.languages.length ? prefs.languages : ["hindi", "english"];
  const { data: feedData } = useQuery({
    queryKey: ["library-feed", languages],
    queryFn: () => feedFn({ data: { languages, tags: prefs.tags, recentArtists: [], savedArtists: [] } }),
    enabled: ready,
    staleTime: 1000 * 60 * 15,
  });

  const catalogTracks = useMemo(() => {
    const seen = new Set<string>();
    const list: Track[] = [];
    for (const t of [...offline.savedTracks, ...prefs.library, ...prefs.history.map((h) => h.track)]) {
      if (t && !seen.has(t.id)) {
        seen.add(t.id);
        list.push(t);
      }
    }
    for (const sec of feedData?.sections ?? []) {
      for (const t of sec.tracks) {
        if (!seen.has(t.id)) {
          seen.add(t.id);
          list.push(t);
        }
      }
    }
    return list;
  }, [offline.savedTracks, prefs.library, prefs.history, feedData]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2200);
  };

  const handleToggleOffline = async (track: Track) => {
    if (offline.isSaved(track.id)) {
      await removeTrackOffline(track.id);
      showToast(`Removed "${track.title}" from offline downloads`);
      return;
    }
    if (offline.isDownloading(track.id)) return;
    showToast(`Saving "${track.title}" inside Cadence…`);
    const res = await downloadTrackOffline(track);
    if (res.ok) {
      showToast(`Saved "${track.title}" offline (Cadence only)`);
    } else {
      showToast(res.error ?? `Could not download "${track.title}"`);
    }
  };

  const playlists = prefs.playlists ?? [];
  const likedTracks = prefs.library ?? [];

  const filteredPlaylists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return playlists;
    return playlists.filter((pl) => pl.name.toLowerCase().includes(q));
  }, [playlists, query]);

  const savedOfflineTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = offline.savedTracks;
    if (!q) return list;
    return list.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        (t.album?.toLowerCase().includes(q) ?? false),
    );
  }, [offline.savedTracks, query]);

  const recentPlayedTracks = useMemo(() => {
    const seen = new Set<string>();
    const list: Track[] = [];
    for (const h of prefs.history ?? []) {
      if (h?.track && !seen.has(h.track.id)) {
        seen.add(h.track.id);
        list.push(h.track);
      }
    }
    const q = query.trim().toLowerCase();
    if (!q) return list.slice(0, 15);
    return list
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          (t.album?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 15);
  }, [prefs.history, query]);

  const savedAlbums = useMemo(() => {
    const seen = new Set<string>();
    const list: Track[] = [];
    for (const t of [...offline.savedTracks, ...likedTracks, ...catalogTracks]) {
      const albumKey = (t.album || t.title).toLowerCase();
      if (!seen.has(albumKey)) {
        seen.add(albumKey);
        list.push(t);
      }
      if (list.length >= 6) break;
    }
    return list;
  }, [offline.savedTracks, likedTracks, catalogTracks]);

  const activePlaylist = useMemo<CustomPlaylist | null>(() => {
    if (activePlaylistId === "liked") {
      return {
        id: "liked",
        name: "Liked Songs",
        tracks: likedTracks,
        updatedAt: Date.now(),
      };
    }
    return playlists.find((pl) => pl.id === activePlaylistId) ?? null;
  }, [playlists, activePlaylistId, likedTracks]);

  const activePlaylistTotalSec = useMemo(
    () => (activePlaylist ? activePlaylist.tracks.reduce((sum, t) => sum + (t.duration || 0), 0) : 0),
    [activePlaylist],
  );

  const catalogSheetTracks = useMemo(() => {
    const q = songSearch.trim().toLowerCase();
    if (!q) return catalogTracks.slice(0, 30);
    return catalogTracks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          (t.album?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 30);
  }, [catalogTracks, songSearch]);

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlName.trim();
    if (!trimmed) return;
    const initialTracks = newPlTrackIds
      .map((id) => catalogTracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
    const created = await createCustomPlaylist(trimmed, initialTracks[0]);
    if (!created) return;
    if (created && initialTracks.length > 1) {
      for (const t of initialTracks.slice(1)) {
        toggleTrackInPlaylist(created.id, t);
      }
    }
    setNewPlName("");
    setNewPlTrackIds([]);
    setSheet({ kind: "none" });
    showToast(`Created playlist "${trimmed}"`);
  };

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-white select-none">
      {/* Fixed themed background matching app theme */}
      <div aria-hidden="true" className="screen-home pointer-events-none fixed inset-0 z-0" />

      {/* Library Sub-Header (Your Library + Add Song + Create Playlist) */}
      <header
        className={`relative z-20 flex shrink-0 items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2.5 transition-all duration-200 ${
          isScrolled ? "border-b border-white/8 bg-black/22 backdrop-blur-md" : ""
        }`}
      >
        {activePlaylist ? (
          <button
            type="button"
            onClick={() => setActivePlaylistId(null)}
            aria-label="Back to Library"
            className="-ml-1.5 flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-1 text-white/90 transition-all hover:bg-white/10 active:scale-95"
          >
            <ChevronLeft className="h-[20px] w-[20px]" />
            <span className="text-[13px] font-medium">Library</span>
          </button>
        ) : (
          <div className="min-w-0">
            <h1 className="font-display truncate text-[19px] font-bold leading-none tracking-tight text-white">
              Your Library
            </h1>
            <p className="mt-1 truncate text-[11px] text-white/65 tabular-nums">
              {playlists.length} {playlists.length === 1 ? "playlist" : "playlists"} ·{" "}
              {offline.savedTracks.length} saved
            </p>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSongSearch("");
              setSheet(
                activePlaylist
                  ? { kind: "add-song", targetPlaylistId: activePlaylist.id }
                  : { kind: "add-song", targetPlaylistId: "offline" },
              );
            }}
            aria-label="Save song offline"
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/12 px-3 py-1.5 text-[11.5px] font-semibold whitespace-nowrap text-white transition-all hover:bg-white/20 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>{activePlaylist ? "Add Song" : "Save Song"}</span>
          </button>

          {!activePlaylist ? (
            <button
              type="button"
              onClick={() => {
                setNewPlName("");
                setNewPlTrackIds([]);
                setSheet({ kind: "new-playlist" });
              }}
              aria-label="Create new playlist"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full shadow-sm transition-all hover:opacity-90 active:scale-90"
              style={{
                backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                color: "var(--cadence-accent-chip-text, #182338)",
              }}
            >
              <ListPlus className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </header>

      {/* Toast Banner */}
      {toast ? (
        <div
          role="status"
          className="relative z-20 mx-4 mb-2 shrink-0 rounded-[11px] border border-white/15 bg-black/45 px-3 py-1.5 text-center text-[11.5px] font-medium text-white backdrop-blur-md"
        >
          {toast}
        </div>
      ) : null}

      {/* Scrollable Body */}
      <main
        onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 8)}
        className="no-scrollbar relative z-10 flex-1 space-y-3.5 overflow-y-auto px-4 pb-[calc(8.75rem+env(safe-area-inset-bottom))]"
      >
        {activePlaylist ? (
          /* ===================== INSIDER PLAYLIST DETAIL VIEW ===================== */
          <div className="space-y-3 pt-1">
            {/* Playlist Hero Card */}
            <div className="flex items-center gap-3 rounded-[16px] border border-white/[0.1] bg-white/[0.09] p-3">
              <PlaylistMosaic playlist={activePlaylist} sizeClass="w-[78px] h-[78px] rounded-[13px]" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold tracking-[0.08em] text-white/60 uppercase">
                  Playlist
                </p>
                <h2 className="font-display mt-0.5 truncate text-[17px] font-bold leading-tight text-white">
                  {activePlaylist.name}
                </h2>
                <p className="mt-1 text-[11px] text-white/65 tabular-nums">
                  {activePlaylist.tracks.length}{" "}
                  {activePlaylist.tracks.length === 1 ? "song" : "songs"} ·{" "}
                  {formatTime(activePlaylistTotalSec)}
                </p>
              </div>
            </div>

            {/* Action Row */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={activePlaylist.tracks.length === 0}
                onClick={() =>
                  player.playQueue(
                    activePlaylist.tracks,
                    0,
                    0,
                    activePlaylist.id === "liked" ? undefined : activePlaylist.id,
                  )
                }
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-semibold transition-all active:scale-95 disabled:opacity-45"
                style={{
                  backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                  color: "var(--cadence-accent-chip-text, #182338)",
                }}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Play All</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSongSearch("");
                  setSheet({ kind: "add-song", targetPlaylistId: activePlaylist.id });
                }}
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white/12 px-3 py-2 text-[12px] font-semibold text-white transition-all hover:bg-white/18 active:scale-95"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Add Songs</span>
              </button>

              <button
                type="button"
                disabled={activePlaylist.tracks.length === 0}
                onClick={() => {
                  const pool = [...activePlaylist.tracks];
                  for (let i = pool.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
                  }
                  player.playQueue(
                    pool,
                    0,
                    0,
                    activePlaylist.id === "liked" ? undefined : activePlaylist.id,
                  );
                }}
                aria-label="Shuffle playlist"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-all hover:bg-white/18 active:scale-90 disabled:opacity-45"
              >
                <Shuffle className="h-4 w-4" />
              </button>

              {activePlaylist.id !== "liked" ? (
                <button
                  type="button"
                  onClick={() => {
                    const name = activePlaylist.name;
                    deleteCustomPlaylist(activePlaylist.id);
                    setActivePlaylistId(null);
                    showToast(`Deleted "${name}"`);
                  }}
                  aria-label={`Delete playlist ${activePlaylist.name}`}
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 transition-all hover:bg-rose-500/25 hover:text-white active:scale-90"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {/* Tracklist */}
            {activePlaylist.tracks.length === 0 ? (
              <div className="space-y-2.5 rounded-[16px] border border-white/10 bg-white/[0.07] p-5 text-center">
                <Music2 className="mx-auto h-7 w-7 text-white/50" />
                <p className="text-[13px] font-semibold text-white">
                  {activePlaylist.id === "liked" ? "No liked songs yet" : "This playlist is empty"}
                </p>
                <p className="text-[11.5px] text-white/60">
                  {activePlaylist.id === "liked"
                    ? "Tap the heart icon on any song or tap Add Songs above."
                    : "Tap Add Songs to add tracks into this playlist."}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {activePlaylist.tracks.map((track, idx) => {
                  const isCurrent = player.current?.id === track.id;
                  return (
                    <div
                      key={`${activePlaylist.id}-${track.id}-${idx}`}
                      className={`flex items-center gap-2.5 rounded-[12px] p-1.5 transition-colors ${
                        isCurrent ? "bg-white/14" : "hover:bg-white/8"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          player.playQueue(
                            activePlaylist.tracks,
                            idx,
                            0,
                            activePlaylist.id === "liked" ? undefined : activePlaylist.id,
                          )
                        }
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left active:scale-[0.985]"
                      >
                        <img
                          src={track.image}
                          alt={track.title}
                          className="h-10 w-10 shrink-0 rounded-[7px] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className="truncate text-[12.5px] font-semibold leading-tight"
                            style={{
                              color: isCurrent
                                ? "var(--cadence-accent-highlight, #7DA8F7)"
                                : "#FFFFFF",
                            }}
                          >
                            {track.title}
                          </p>
                          <p className="mt-0.5 truncate text-[10.5px] text-white/65">
                            {track.artist} · {formatTime(track.duration)}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleToggleOffline(track)}
                        aria-label={offline.isSaved(track.id) ? `Remove offline copy of ${track.title}` : `Download ${track.title} offline`}
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/60 transition-all hover:bg-white/12 hover:text-white active:scale-90"
                      >
                        {offline.isDownloading(track.id) ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : offline.isSaved(track.id) ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                          />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (activePlaylist.id === "liked") {
                            toggleLibrary(track);
                            showToast(`Unliked "${track.title}"`);
                          } else {
                            toggleTrackInPlaylist(activePlaylist.id, track);
                            showToast(`Removed "${track.title}"`);
                          }
                        }}
                        aria-label={`Remove ${track.title}`}
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/55 transition-all hover:bg-white/12 hover:text-white active:scale-90"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ===================== LIBRARY ROOT OVERVIEW ===================== */
          <>
            {/* Search Input Bar */}
            <div className="flex items-center gap-2 rounded-[12px] border border-white/12 bg-black/22 px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-white/55" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your playlists or songs..."
                aria-label="Filter library"
                className="w-full bg-transparent text-[12px] text-white placeholder:text-white/45 focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear library filter"
                  className="cursor-pointer text-white/55 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            {/* Interactive Filter Pills */}
            <div
              role="tablist"
              aria-label="Library filter"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto"
            >
              {(["All", "Playlists", "Songs", "Albums"] as LibraryFilter[]).map((tab) => {
                const active = filter === tab;
                return (
                  <button
                    key={tab}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-[5.5px] text-[12px] font-medium transition-all active:scale-95 ${
                      active ? "" : "bg-white/12 text-white/88 hover:bg-white/18"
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
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Playlists Section */}
            {filter === "All" || filter === "Playlists" ? (
              <section aria-label="Playlists" className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[14px] font-semibold tracking-tight text-white">
                    Playlists
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setNewPlName("");
                      setNewPlTrackIds([]);
                      setSheet({ kind: "new-playlist" });
                    }}
                    className="cursor-pointer text-[11.5px] font-medium text-white/75 hover:text-white"
                  >
                    + New Playlist
                  </button>
                </div>

                {/* Liked Songs (custom playlist structure: tap row/chevron to open, circular Play button only plays) */}
                {(() => {
                  const isPlayingLiked =
                    Boolean(player.current) &&
                    player.playing &&
                    likedTracks.some((t) => t.id === player.current?.id);
                  return (
                    <div className="flex items-center gap-3 rounded-[14px] border border-white/12 bg-white/[0.1] p-2.5 transition-all hover:bg-white/[0.13]">
                      <button
                        type="button"
                        onClick={() => setActivePlaylistId("liked")}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left active:scale-[0.985]"
                      >
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] shadow-sm"
                          style={{
                            backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                            color: "var(--cadence-accent-chip-text, #182338)",
                          }}
                        >
                          <Heart className="h-5 w-5 fill-current" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold leading-tight text-white">
                            Liked Songs
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-white/65 tabular-nums">
                            Playlist · {likedTracks.length}{" "}
                            {likedTracks.length === 1 ? "song" : "songs"}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={likedTracks.length === 0}
                        onClick={() => {
                          if (isPlayingLiked) {
                            player.toggle();
                          } else if (likedTracks.length > 0) {
                            player.playQueue(likedTracks, 0);
                          }
                        }}
                        aria-label={`${isPlayingLiked ? "Pause" : "Play"} Liked Songs`}
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white transition-all hover:bg-white/22 active:scale-90 disabled:opacity-35"
                      >
                        {isPlayingLiked ? (
                          <Pause className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActivePlaylistId("liked")}
                        aria-label="Open Liked Songs"
                        className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/55 hover:text-white"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })()}

                {/* User Playlists (Direct Play button + Insider view click) */}
                <div className="space-y-2">
                  {filteredPlaylists.map((playlist) => {
                    const isPlayingThis =
                      Boolean(player.current) &&
                      player.playing &&
                      playlist.tracks.some((t) => t.id === player.current?.id);

                    return (
                      <div
                        key={playlist.id}
                        className="flex items-center gap-3 rounded-[14px] border border-white/[0.08] bg-white/[0.08] p-2.5 transition-all hover:bg-white/[0.13]"
                      >
                        <button
                          type="button"
                          onClick={() => setActivePlaylistId(playlist.id)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left active:scale-[0.985]"
                        >
                          <PlaylistMosaic playlist={playlist} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold leading-tight text-white">
                              {playlist.name}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-white/65 tabular-nums">
                              {playlist.tracks.length}{" "}
                              {playlist.tracks.length === 1 ? "song" : "songs"}
                            </p>
                          </div>
                        </button>

                        {/* Direct Play / Pause button on the playlist card */}
                        <button
                          type="button"
                          disabled={playlist.tracks.length === 0}
                          onClick={() => {
                            if (isPlayingThis) {
                              player.toggle();
                            } else if (playlist.tracks.length > 0) {
                              player.playQueue(playlist.tracks, 0, 0, playlist.id);
                            }
                          }}
                          aria-label={`${isPlayingThis ? "Pause" : "Play"} ${playlist.name}`}
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white transition-all hover:bg-white/22 active:scale-90 disabled:opacity-35"
                        >
                          {isPlayingThis ? (
                            <Pause className="h-3.5 w-3.5 fill-current" />
                          ) : (
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setActivePlaylistId(playlist.id)}
                          aria-label={`Open ${playlist.name}`}
                          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/55 hover:text-white"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Saved Songs (Private In-App Offline Downloads) */}
            {filter === "All" || filter === "Songs" ? (
              <section aria-label="Saved Songs" className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <h2 className="font-display text-[14px] font-semibold tracking-tight text-white">
                      Saved Songs
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/75">
                      <Lock className="h-2.5 w-2.5" />
                      <span>
                        {offline.totalBytes > 0 ? `Offline · ${formatOfflineBytes(offline.totalBytes)}` : "In-app offline"}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSongSearch("");
                      setSheet({ kind: "add-song", targetPlaylistId: "offline" });
                    }}
                    className="shrink-0 cursor-pointer text-[11.5px] font-medium text-white/75 hover:text-white"
                  >
                    + Save Song
                  </button>
                </div>

                <div className="space-y-1 rounded-[15px] border border-white/10 bg-black/22 p-2">
                  {savedOfflineTracks.length === 0 ? (
                    <div className="space-y-2 py-4 text-center">
                      <Download className="mx-auto h-5 w-5 text-white/45" />
                      <p className="text-[12px] font-semibold text-white/85">
                        No offline songs downloaded yet
                      </p>
                      <p className="px-3 text-[11px] text-white/55">
                        Download songs to play offline inside Cadence only — private to your app.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSongSearch("");
                          setSheet({ kind: "add-song", targetPlaylistId: "offline" });
                        }}
                        className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-white/20"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Songs</span>
                      </button>
                    </div>
                  ) : (
                    savedOfflineTracks.map((track, idx) => {
                      const isCurrent = player.current?.id === track.id;
                      const isLiked = likedTracks.some((t) => t.id === track.id);
                      return (
                        <div
                          key={`offline-${track.id}-${idx}`}
                          className={`flex items-center gap-2 rounded-[11px] p-1.5 transition-colors ${
                            isCurrent ? "bg-white/12" : "hover:bg-white/8"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => player.playQueue(savedOfflineTracks, idx)}
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left active:scale-[0.985]"
                          >
                            <img
                              src={track.image}
                              alt={track.title}
                              className="h-10 w-10 shrink-0 rounded-[7px] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className="truncate text-[12.5px] font-semibold leading-tight"
                                style={{
                                  color: isCurrent
                                    ? "var(--cadence-accent-highlight, #7DA8F7)"
                                    : "#FFFFFF",
                                }}
                              >
                                {track.title}
                              </p>
                              <p className="mt-0.5 truncate text-[10.5px] text-white/65 tabular-nums">
                                {track.artist} · {formatTime(track.duration)}
                                {track.sizeBytes ? ` · ${formatOfflineBytes(track.sizeBytes)}` : ""}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleLibrary(track)}
                            aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all hover:bg-white/10 active:scale-90"
                            style={{
                              color: isLiked
                                ? "var(--cadence-accent-highlight, #7DA8F7)"
                                : "rgba(255,255,255,0.65)",
                            }}
                          >
                            <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleToggleOffline(track)}
                            aria-label={`Remove offline download ${track.title}`}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/60 transition-all hover:bg-rose-500/20 hover:text-white active:scale-90"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            ) : null}

            {/* Recently Played Section (Separated from Saved Offline Songs) */}
            {filter === "All" || filter === "Songs" ? (
              <section aria-label="Recently Played" className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[14px] font-semibold tracking-tight text-white">
                    Recently Played
                  </h2>
                  <span className="text-[11px] text-white/55 tabular-nums">
                    {recentPlayedTracks.length}{" "}
                    {recentPlayedTracks.length === 1 ? "song" : "songs"}
                  </span>
                </div>

                <div className="space-y-1 rounded-[15px] border border-white/10 bg-black/22 p-2">
                  {recentPlayedTracks.length === 0 ? (
                    <p className="py-4 text-center text-[11.5px] text-white/60">
                      Songs you play will appear here.
                    </p>
                  ) : (
                    recentPlayedTracks.map((track, idx) => {
                      const isCurrent = player.current?.id === track.id;
                      const isLiked = likedTracks.some((t) => t.id === track.id);
                      const isSaved = offline.isSaved(track.id);
                      const downloading = offline.isDownloading(track.id);
                      return (
                        <div
                          key={`recent-${track.id}-${idx}`}
                          className={`flex items-center gap-1.5 rounded-[11px] p-1.5 transition-colors ${
                            isCurrent ? "bg-white/12" : "hover:bg-white/8"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => player.playQueue(recentPlayedTracks, idx)}
                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left active:scale-[0.985]"
                          >
                            <img
                              src={track.image}
                              alt={track.title}
                              className="h-10 w-10 shrink-0 rounded-[7px] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className="truncate text-[12.5px] font-semibold leading-tight"
                                style={{
                                  color: isCurrent
                                    ? "var(--cadence-accent-highlight, #7DA8F7)"
                                    : "#FFFFFF",
                                }}
                              >
                                {track.title}
                              </p>
                              <p className="mt-0.5 truncate text-[10.5px] text-white/65 tabular-nums">
                                {track.artist} · {formatTime(track.duration)}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleToggleOffline(track)}
                            aria-label={isSaved ? `Saved ${track.title} offline` : `Download ${track.title} offline`}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/70 transition-all hover:bg-white/12 hover:text-white active:scale-90"
                          >
                            {downloading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : isSaved ? (
                              <CheckCircle2
                                className="h-4 w-4"
                                style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                              />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleLibrary(track)}
                            aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all hover:bg-white/10 active:scale-90"
                            style={{
                              color: isLiked
                                ? "var(--cadence-accent-highlight, #7DA8F7)"
                                : "rgba(255,255,255,0.65)",
                            }}
                          >
                            <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setSheet({ kind: "pick-playlist", track })}
                            aria-label={`Add ${track.title} to playlist`}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/75 transition-all hover:bg-white/12 hover:text-white active:scale-90"
                          >
                            <ListPlus className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            ) : null}

            {/* Saved Albums Shelf (3-column grid) */}
            {filter === "All" || filter === "Albums" ? (
              <section aria-label="Saved Albums" className="space-y-2">
                <h2 className="font-display text-[14px] font-semibold tracking-tight text-white">
                  Saved Albums
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  {savedAlbums.slice(0, 3).map((album, idx) => (
                    <button
                      key={`${album.id}-${idx}`}
                      type="button"
                      onClick={() => player.playQueue(savedAlbums, idx)}
                      className="group cursor-pointer text-left transition-transform active:scale-95"
                    >
                      <img
                        src={album.image}
                        alt={album.album || album.title}
                        className="aspect-square w-full rounded-[10px] object-cover shadow-md transition-transform group-hover:scale-105"
                      />
                      <p className="mt-1.5 truncate text-[11px] font-semibold text-white">
                        {album.album || album.title}
                      </p>
                      <p className="truncate text-[10px] text-white/60">{album.artist}</p>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </main>

      {/* ===================== SHEETS (New Playlist, Add Song, Pick Playlist) ===================== */}
      {sheet.kind !== "none" ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-xs"
          onClick={() => setSheet({ kind: "none" })}
        >
          <div
            className="w-full max-w-[480px] rounded-t-[22px] border-t border-white/15 px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
            style={{ background: "var(--cadence-sheet-bg, rgba(24, 32, 46, 0.97))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />

            {sheet.kind === "new-playlist" ? (
              <form onSubmit={handleCreatePlaylist} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[16px] font-bold text-white">New Playlist</h3>
                  <button
                    type="button"
                    onClick={() => setSheet({ kind: "none" })}
                    aria-label="Close"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <input
                  type="text"
                  value={newPlName}
                  onChange={(e) => setNewPlName(e.target.value)}
                  placeholder="Playlist name..."
                  autoFocus
                  className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2.5 text-[13.5px] text-white outline-none focus:border-white/40"
                />

                {catalogTracks.length ? (
                  <div>
                    <p className="mb-1.5 text-[11px] font-medium text-white/65">
                      Quick-pick songs (optional)
                    </p>
                    <div className="no-scrollbar max-h-44 space-y-1 overflow-y-auto">
                      {catalogTracks.slice(0, 12).map((t) => {
                        const checked = newPlTrackIds.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() =>
                              setNewPlTrackIds((prev) =>
                                prev.includes(t.id) ? prev.filter((id) => id !== t.id) : [...prev, t.id],
                              )
                            }
                            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-1.5 text-left ${
                              checked ? "bg-white/14" : "hover:bg-white/8"
                            }`}
                          >
                            <img src={t.image} alt="" className="h-8 w-8 rounded object-cover" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12px] font-medium text-white">{t.title}</p>
                              <p className="truncate text-[10px] text-white/60">{t.artist}</p>
                            </div>
                            {checked ? (
                              <Check
                                className="h-4 w-4 shrink-0"
                                style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                              />
                            ) : (
                              <Plus className="h-4 w-4 shrink-0 text-white/50" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={!newPlName.trim()}
                  className="w-full cursor-pointer rounded-full py-2.5 text-[13px] font-semibold transition-all disabled:opacity-45"
                  style={{
                    backgroundColor: "var(--cadence-accent-chip-bg, #A4B9F5)",
                    color: "var(--cadence-accent-chip-text, #182338)",
                  }}
                >
                  Create Playlist
                </button>
              </form>
            ) : sheet.kind === "add-song" ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[16px] font-bold text-white">
                    {sheet.targetPlaylistId === "offline"
                      ? "Save Songs Offline (Cadence Only)"
                      : sheet.targetPlaylistId === "liked"
                        ? "Add Songs to Liked Songs"
                        : sheet.targetPlaylistId
                          ? "Add Songs to Playlist"
                          : "Add Song to Library"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSheet({ kind: "none" })}
                    aria-label="Close"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3 py-2">
                  <Search className="h-4 w-4 text-white/55" />
                  <input
                    type="text"
                    value={songSearch}
                    onChange={(e) => setSongSearch(e.target.value)}
                    placeholder="Search catalog songs..."
                    className="w-full bg-transparent text-[13px] text-white outline-none"
                    autoFocus
                  />
                </div>

                <div className="no-scrollbar max-h-64 space-y-1 overflow-y-auto">
                  {catalogSheetTracks.map((track) => {
                    const isOfflineTarget = sheet.targetPlaylistId === "offline";
                    const isCustomTarget = Boolean(
                      sheet.targetPlaylistId &&
                        sheet.targetPlaylistId !== "liked" &&
                        sheet.targetPlaylistId !== "offline",
                    );
                    const targetPl = isCustomTarget
                      ? playlists.find((p) => p.id === sheet.targetPlaylistId)
                      : null;
                    const alreadyIn = isOfflineTarget
                      ? offline.isSaved(track.id)
                      : targetPl
                        ? targetPl.tracks.some((t) => t.id === track.id)
                        : likedTracks.some((t) => t.id === track.id);
                    const downloading = isOfflineTarget && offline.isDownloading(track.id);

                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          if (isOfflineTarget) {
                            void handleToggleOffline(track);
                          } else if (isCustomTarget && sheet.targetPlaylistId) {
                            toggleTrackInPlaylist(sheet.targetPlaylistId, track);
                            showToast(
                              alreadyIn
                                ? `Removed "${track.title}"`
                                : `Added "${track.title}" to playlist`,
                            );
                          } else {
                            toggleLibrary(track);
                            showToast(
                              alreadyIn
                                ? `Removed "${track.title}" from Liked Songs`
                                : `Added "${track.title}" to Liked Songs`,
                            );
                          }
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-white/8"
                      >
                        <img
                          src={track.image}
                          alt={track.title}
                          className="h-9 w-9 shrink-0 rounded-[7px] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-semibold text-white">
                            {track.title}
                          </p>
                          <p className="truncate text-[10.5px] text-white/60">{track.artist}</p>
                        </div>
                        {downloading ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-white/80" />
                        ) : alreadyIn ? (
                          <Check
                            className="h-4 w-4 shrink-0"
                            style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                          />
                        ) : isOfflineTarget ? (
                          <Download className="h-4 w-4 shrink-0 text-white/75" />
                        ) : (
                          <Plus className="h-4 w-4 shrink-0 text-white/75" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display truncate pr-2 text-[16px] font-bold text-white">
                    Add "{sheet.track.title}" to Playlist
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSheet({ kind: "none" })}
                    aria-label="Close"
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="no-scrollbar max-h-60 space-y-1.5 overflow-y-auto">
                  {playlists.length === 0 ? (
                    <p className="py-4 text-center text-[12px] text-white/60">
                      No playlists yet. Create one first!
                    </p>
                  ) : (
                    playlists.map((pl) => {
                      const has = pl.tracks.some((t) => t.id === sheet.track.id);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => {
                            toggleTrackInPlaylist(pl.id, sheet.track);
                            showToast(
                              has
                                ? `Removed from "${pl.name}"`
                                : `Added to "${pl.name}"`,
                            );
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            has
                              ? "border-white/30 bg-white/10 text-white"
                              : "border-white/10 text-white/85 hover:bg-white/5"
                          }`}
                        >
                          <span className="truncate text-[13px] font-medium">{pl.name}</span>
                          {has ? (
                            <Check
                              className="h-4 w-4 shrink-0"
                              style={{ color: "var(--cadence-accent-highlight, #7DA8F7)" }}
                            />
                          ) : (
                            <Plus className="h-4 w-4 shrink-0 text-white/60" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
