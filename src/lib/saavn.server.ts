// Server-only catalogue client.
//
// Metadata is resolved here; the actual audio bytes are served straight from
// the public audio CDN to the device, so our server never proxies audio and
// concurrent listeners cost us nothing.
import CryptoJS from "crypto-js";
import type { ArtistAlbum, ArtistPage, ArtistSummary, Track } from "./music";

const BASE = "https://www.jiosaavn.com/api.php";
const COMMON = "_format=json&_marker=0&ctx=web6dot0&api_version=4";
const DES_KEY = CryptoJS.enc.Utf8.parse("38346591");

const cache = new Map<string, { at: number; value: unknown }>();
const TTL = 1000 * 60 * 10;
const MAX_CACHE_ENTRIES = 600;

async function call<T>(query: string): Promise<T> {
  const key = query;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) {
    // Refresh LRU order
    cache.delete(key);
    cache.set(key, hit);
    return hit.value as T;
  }

  const res = await fetch(`${BASE}?${COMMON}&${query}`, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`catalogue request failed: ${res.status}`);
  const value = (await res.json()) as T;
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { at: Date.now(), value });
  return value;
}

function decodeEntities(input: string) {
  return String(input ?? "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function streamUrl(encrypted: string, quality: "160" | "320") {
  if (!encrypted) return "";
  try {
    const decrypted = CryptoJS.DES.decrypt(
      { ciphertext: CryptoJS.enc.Base64.parse(encrypted) } as CryptoJS.lib.CipherParams,
      DES_KEY,
      { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 },
    ).toString(CryptoJS.enc.Utf8);
    if (!decrypted.startsWith("http")) return "";
    return decrypted.replace("_96.mp4", `_${quality}.mp4`);
  } catch {
    return "";
  }
}

type RawSong = {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  year?: string;
  language?: string;
  more_info?: {
    duration?: string;
    album?: string;
    encrypted_media_url?: string;
    artistMap?: { primary_artists?: { name: string; id?: string }[] };
    "320kbps"?: string;
    lyrics_id?: string;
  };
};

function normalize(raw: RawSong): Track | null {
  const info = raw?.more_info ?? {};
  const url = streamUrl(info.encrypted_media_url ?? "", info["320kbps"] === "true" ? "320" : "160");
  if (!raw?.id || !url) return null;
  const artists = info.artistMap?.primary_artists?.map((a) => a.name).filter(Boolean) ?? [];
  const fallbackArtist = decodeEntities(raw.subtitle ?? "").split(" - ")[0] ?? "";
  const track: Track = {
    id: raw.id,
    title: decodeEntities(raw.title),
    artist: artists.length ? artists.slice(0, 2).join(", ") : fallbackArtist || "Unknown artist",
    album: decodeEntities(info.album ?? ""),
    image: (raw.image ?? "").replace("150x150", "500x500").replace("50x50", "500x500"),
    url,
    duration: Number(info.duration ?? 0) || 0,
    year: raw.year ?? "",
    language: raw.language ?? "",
  };
  if (info.lyrics_id) track.lyricsId = info.lyrics_id;
  const leadId = info.artistMap?.primary_artists?.[0]?.id;
  if (leadId) track.artistId = String(leadId);
  const credited = (info.artistMap?.primary_artists ?? [])
    .filter((a) => a.id && a.name)
    .slice(0, 2)
    .map((a) => ({ id: String(a.id), name: decodeEntities(a.name) }));
  if (credited.length) track.artists = credited;
  return track;
}

function clean(list: unknown): Track[] {
  if (!Array.isArray(list)) return [];
  const out: Track[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    const track = normalize(raw as RawSong);
    if (track && !seen.has(track.id)) {
      seen.add(track.id);
      out.push(track);
    }
  }
  return out;
}

export async function trending(language: string): Promise<Track[]> {
  const data = await call<unknown>(
    `__call=content.getTrending&entity_type=song&entity_language=${encodeURIComponent(language)}`,
  );
  return clean(data);
}

export async function chartPlaylist(id: string): Promise<Track[]> {
  const data = await call<{ list?: unknown }>(`__call=playlist.getDetails&listid=${encodeURIComponent(id)}&n=50`);
  return clean(data.list);
}

// The catalogue's song index is heavily polluted with karaoke, instrumental and
// cover re-uploads that outrank the real recording. These patterns demote them.
const JUNK = [
  "karaoke",
  "instrumental",
  "cover version",
  "(cover)",
  "tribute",
  "originally perfomed",
  "originally performed",
  "made popular by",
  "in the style of",
  "nightcore",
  "slowed",
  "reverb",
  "bass boosted",
  "8d",
  "lofi",
  "lo-fi",
  "ringtone",
  "backing track",
  "piano version",
  "marimba",
  "hyperpop",
  "remake",
];

function relevance(track: Track, query: string) {
  const q = query.toLowerCase().trim();
  const title = track.title.toLowerCase();
  const haystack = `${title} ${track.album.toLowerCase()} ${track.artist.toLowerCase()}`;

  let score = 0;
  if (title === q) score += 6;
  else if (title.startsWith(q)) score += 4;
  else if (title.includes(q)) score += 2;

  // every query word that lands on the artist is a strong signal
  const words = q.split(/\s+/).filter((w) => w.length > 2);
  const artist = track.artist.toLowerCase();
  score += words.filter((w) => artist.includes(w)).length * 2;

  for (const bad of JUNK) if (haystack.includes(bad)) score -= 5;
  if (track.duration >= 90) score += 1;
  return score;
}

export async function search(query: string, count = 30, pageOffset = 0): Promise<Track[]> {
  const basePage = Math.max(0, pageOffset) * 3;
  const p1 = basePage + 1;
  const p2 = basePage + 2;
  const p3 = basePage + 3;

  const [pageOne, pageTwo, pageThree, auto] = await Promise.all([
    call<{ results?: unknown }>(
      `__call=search.getResults&q=${encodeURIComponent(query)}&p=${p1}&n=${Math.min(count, 40)}`,
    ).catch(() => ({}) as { results?: unknown }),
    call<{ results?: unknown }>(
      `__call=search.getResults&q=${encodeURIComponent(query)}&p=${p2}&n=${Math.min(count, 40)}`,
    ).catch(() => ({}) as { results?: unknown }),
    call<{ results?: unknown }>(
      `__call=search.getResults&q=${encodeURIComponent(query)}&p=${p3}&n=${Math.min(count, 40)}`,
    ).catch(() => ({}) as { results?: unknown }),
    pageOffset === 0
      ? call<{ songs?: { data?: unknown } }>(
          `__call=autocomplete.get&query=${encodeURIComponent(query)}&cc=in&includeMetaTags=1`,
        ).catch(() => ({}) as { songs?: { data?: unknown } })
      : Promise.resolve({} as { songs?: { data?: unknown } }),
  ]);

  const topIds = (Array.isArray(auto?.songs?.data) ? auto.songs.data : [])
    .map((s) => (s as { id?: string })?.id)
    .filter((id): id is string => Boolean(id))
    .slice(0, 8);
  const topHits = topIds.length ? await songsByIds(topIds).catch(() => [] as Track[]) : [];

  const merged = dedupeTracks([...topHits, ...clean(pageOne?.results), ...clean(pageTwo?.results), ...clean(pageThree?.results)]);

  return merged
    .map((track, i) => ({ track, score: relevance(track, query) - i * 0.01 }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.track)
    .slice(0, count);
}

/** Song-to-song graph recommendations from the CDN (`reco.getreco`). */
export async function songRecommendations(songId: string, count = 25): Promise<Track[]> {
  if (!songId) return [];
  const data = await call<unknown>(
    `__call=reco.getreco&pid=${encodeURIComponent(songId)}`,
  ).catch(() => []);
  return clean(data).slice(0, count);
}

export type CollectionSummary = {
  id: string;
  title: string;
  image: string;
  subtitle: string;
  type: "album" | "playlist";
};

export async function searchAlbums(query: string, page = 1): Promise<CollectionSummary[]> {
  const d = await call<{ results?: { id?: string; title?: string; name?: string; image?: string; subtitle?: string; music?: string; year?: string }[] }>(
    `__call=search.getAlbumResults&q=${encodeURIComponent(query)}&n=12&p=${page}`,
  ).catch(() => ({ results: [] }));
  return (d?.results ?? [])
    .filter((a) => a?.id && (a.title || a.name))
    .slice(0, 8)
    .map((a) => ({
      id: String(a.id),
      title: decodeEntities((a.title ?? a.name)!),
      image: bigImage(a.image),
      subtitle: decodeEntities(a.subtitle || a.music || a.year || "Album"),
      type: "album" as const,
    }));
}

export async function searchPlaylists(query: string, page = 1): Promise<CollectionSummary[]> {
  const d = await call<{ results?: { id?: string; title?: string; name?: string; image?: string; subtitle?: string; count?: string }[] }>(
    `__call=search.getPlaylistResults&q=${encodeURIComponent(query)}&n=12&p=${page}`,
  ).catch(() => ({ results: [] }));
  return (d?.results ?? [])
    .filter((p) => p?.id && (p.title || p.name))
    .slice(0, 8)
    .map((p) => ({
      id: String(p.id),
      title: decodeEntities((p.title ?? p.name)!),
      image: bigImage(p.image),
      subtitle: decodeEntities(p.subtitle || (p.count ? `${p.count} songs` : "Playlist")),
      type: "playlist" as const,
    }));
}

export async function albumDetails(albumId: string): Promise<Track[]> {
  if (!albumId) return [];
  const d = await call<{ list?: unknown; songs?: unknown }>(
    `__call=album.getDetails&albumid=${encodeURIComponent(albumId)}`,
  ).catch(() => ({}) as { list?: unknown; songs?: unknown });
  return clean(d?.list ?? d?.songs);
}

export async function featuredPlaylists(language: string, page = 1): Promise<CollectionSummary[]> {
  const d = await call<{ data?: { id?: string; listid?: string; title?: string; listname?: string; image?: string; subtitle?: string }[] }>(
    `__call=content.getFeaturedPlaylists&fetch_from_serialized_files=true&p=${page}&n=16&entity_language=${encodeURIComponent(language)}`,
  ).catch(() => ({ data: [] }));
  const items = Array.isArray(d?.data) ? d.data : [];
  return items
    .filter((p) => (p?.id || p?.listid) && (p.title || p.listname))
    .slice(0, 10)
    .map((p) => ({
      id: String(p.id ?? p.listid),
      title: decodeEntities((p.title ?? p.listname)!),
      image: bigImage(p.image),
      subtitle: decodeEntities(p.subtitle ?? "Featured playlist"),
      type: "playlist" as const,
    }));
}

export async function topAlbums(language: string, page = 1): Promise<CollectionSummary[]> {
  type TopAlbumsRes = {
    data?: { id?: string; albumid?: string; title?: string; name?: string; image?: string; subtitle?: string; year?: string }[];
    results?: { id?: string; albumid?: string; title?: string; name?: string; image?: string; subtitle?: string; year?: string }[];
  };
  const d = await call<TopAlbumsRes>(
    `__call=content.getAlbums&n=16&p=${page}&entity_language=${encodeURIComponent(language)}`,
  ).catch(() => ({ data: [] }) as TopAlbumsRes);
  const list = Array.isArray(d?.data) ? d.data : Array.isArray(d?.results) ? d.results : [];
  return list
    .filter((a) => (a?.id || a?.albumid) && (a.title || a.name))
    .slice(0, 10)
    .map((a) => ({
      id: String(a.id ?? a.albumid),
      title: decodeEntities((a.title ?? a.name)!),
      image: bigImage(a.image),
      subtitle: decodeEntities(a.subtitle ?? a.year ?? "Album"),
      type: "album" as const,
    }));
}

// The same recording is listed once per album/compilation it appears on, so an id
// check is not enough — collapse on title plus lead artist too.
function dedupeTracks(list: Track[]) {
  const ids = new Set<string>();
  const songs = new Set<string>();
  return list.filter((t) => {
    const fingerprint = `${t.title.toLowerCase().replace(/\s*\(from[^)]*\)/g, "").trim()}|${
      t.artist.toLowerCase().split(",")[0]?.trim() ?? ""
    }`;
    if (ids.has(t.id) || songs.has(fingerprint)) return false;
    ids.add(t.id);
    songs.add(fingerprint);
    return true;
  });
}

export async function songsByIds(ids: string[]): Promise<Track[]> {
  if (!ids.length) return [];
  const data = await call<{ songs?: unknown } | unknown>(
    `__call=song.getDetails&pids=${encodeURIComponent(ids.join(","))}`,
  );
  const list = Array.isArray(data) ? data : ((data as { songs?: unknown })?.songs ?? []);
  return clean(list);
}

type LyricsMatch = { title: string; artist: string; album?: string; duration?: number };

type LrcResult = {
  trackName?: string;
  artistName?: string;
  duration?: number;
  plainLyrics?: string;
  syncedLyrics?: string;
};

function normalizeMatchText(value: string) {
  return value.toLowerCase().replace(/&amp;/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
}

function lrcPayload(result: LrcResult) {
  const text = result.plainLyrics?.trim() ?? "";
  const lrc = result.syncedLyrics?.trim() ?? "";
  if (!text && !lrc) return null;
  return { text: text || lrc.replace(/\[[^\]]+\]/g, "").trim(), lrc, synced: Boolean(lrc), source: "LRCLIB" };
}

async function fallbackLyrics(match: LyricsMatch) {
  const artist = match.artist.split(",")[0]?.trim() ?? match.artist;
  const params = new URLSearchParams({ track_name: match.title, artist_name: artist });
  if (match.album) params.set("album_name", match.album);
  if (match.duration) params.set("duration", String(Math.round(match.duration)));
  try {
    const response = await fetch(`https://lrclib.net/api/get?${params}`, { headers: { "User-Agent": "Cadence/1.0" }, signal: AbortSignal.timeout(6_000) });
    if (response.ok) {
      const payload = lrcPayload(await response.json() as LrcResult);
      if (payload) return payload;
    }
  } catch { /* try the second metadata provider */ }
  try {
    const searchParams = new URLSearchParams({ track_name: match.title, artist_name: match.artist });
    const response = await fetch(`https://lrclib.net/api/search?${searchParams}`, { headers: { "User-Agent": "Cadence/1.0" }, signal: AbortSignal.timeout(6_000) });
    if (response.ok) {
      const results = await response.json() as LrcResult[];
      const wantedTitle = normalizeMatchText(match.title);
      const wantedArtists = normalizeMatchText(match.artist).split(" ").filter((word) => word.length > 2);
      const ranked = results
        .map((result) => {
          const resultTitle = normalizeMatchText(result.trackName ?? "");
          const resultArtist = normalizeMatchText(result.artistName ?? "");
          let score = resultTitle === wantedTitle ? 8 : resultTitle.includes(wantedTitle) || wantedTitle.includes(resultTitle) ? 4 : 0;
          score += wantedArtists.filter((word) => resultArtist.includes(word)).length * 2;
          if (match.duration && result.duration) score += Math.max(0, 4 - Math.abs(match.duration - result.duration) / 3);
          if (result.syncedLyrics) score += 2;
          return { result, score };
        })
        .sort((a, b) => b.score - a.score);
      const best = ranked[0];
      if (best && best.score >= 6) {
        const payload = lrcPayload(best.result);
        if (payload) return payload;
      }
    }
  } catch { /* continue to plain lyrics */ }
  try {
    const response = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(match.title)}`, { signal: AbortSignal.timeout(6_000) });
    if (response.ok) {
      const result = await response.json() as { lyrics?: string };
      const text = result.lyrics?.trim() ?? "";
      if (text) return { text, lrc: "", synced: false, source: "Lyrics.ovh" };
    }
  } catch { /* unavailable remains an honest empty state */ }
  return { text: "", lrc: "", synced: false, source: null };
}

export async function lyrics(songId: string, knownLyricsId: string | undefined, match: LyricsMatch) {
  let lyricsId = knownLyricsId;
  if (!lyricsId) {
    try {
      const details = await call<{ songs?: RawSong[] } | RawSong[]>(
        `__call=song.getDetails&pids=${encodeURIComponent(songId)}`,
      );
      const songs = Array.isArray(details) ? details : details?.songs ?? [];
      lyricsId = songs[0]?.more_info?.lyrics_id;
    } catch { /* catalogue lookup failed; use public fallbacks */ }
  }
  if (lyricsId) {
    try {
      const result = await call<{ lyrics?: string; snippet?: string }>(`__call=lyrics.getLyrics&lyrics_id=${encodeURIComponent(lyricsId)}`);
      const text = decodeEntities(result.lyrics ?? result.snippet ?? "").replace(/<br\s*\/?>/gi, "\n").trim();
      if (text) {
        const timed = await fallbackLyrics(match);
        if (timed.lrc) return { text, lrc: timed.lrc, synced: true, source: "Catalogue + LRCLIB" };
        return { text, lrc: "", synced: false, source: "Catalogue" };
      }
    } catch { /* continue to metadata matching */ }
  }
  return fallbackLyrics(match);
}

// ---- Artists ---------------------------------------------------------------

const bigImage = (u: unknown) => String(u ?? "").replace(/150x150|50x50/, "500x500");

type RawAlbum = { id?: string; title?: string; image?: string; year?: string };
function albums(list: unknown): ArtistAlbum[] {
  if (!Array.isArray(list)) return [];
  return (list as RawAlbum[])
    .filter((a) => a?.id && a.title)
    .map((a) => ({ id: String(a.id), title: decodeEntities(a.title!), image: bigImage(a.image), year: a.year ?? "" }));
}

type RawArtist = { id?: string; artistid?: string; name?: string; title?: string; image?: string; role?: string; description?: string };
function artistSummary(a: RawArtist): ArtistSummary | null {
  const id = a?.artistid ?? a?.id;
  const name = a?.name ?? a?.title;
  if (!id || !name) return null;
  return { id: String(id), name: decodeEntities(name), image: bigImage(a.image), role: a.role ?? a.description ?? "" };
}

export async function artistDetails(id: string): Promise<ArtistPage | null> {
  const d = await call<{ name?: string; topSongs?: unknown; latest_release?: unknown; singles?: unknown; image?: string; dominantType?: string; follower_count?: string; dominantLanguage?: string; isVerified?: boolean; topAlbums?: unknown; similarArtists?: unknown }>(
    `__call=artist.getArtistPageDetails&artistId=${encodeURIComponent(id)}&n_song=20&n_album=20&page=0&category=popularity&sort_order=desc`,
  );
  if (!d?.name) return null;
  const top = (d.topSongs as { songs?: unknown } | undefined)?.songs ?? d.topSongs;
  const latest = albums(d.latest_release).concat(albums(d.singles)).slice(0, 16);
  return {
    id,
    name: decodeEntities(String(d.name)),
    image: bigImage(d.image),
    role: String(d.dominantType ?? ""),
    followers: Number(d.follower_count ?? 0) || 0,
    language: String(d.dominantLanguage ?? ""),
    verified: Boolean(d.isVerified),
    topSongs: clean(top),
    latest,
    albums: albums((d.topAlbums as { albums?: unknown } | undefined)?.albums ?? d.topAlbums).slice(0, 20),
    similar: (Array.isArray(d.similarArtists) ? (d.similarArtists as RawArtist[]) : [])
      .map(artistSummary)
      .filter((a): a is ArtistSummary => Boolean(a))
      .slice(0, 12),
  };
}

export async function artistSongs(id: string, page: number): Promise<{ tracks: Track[]; hasMore: boolean }> {
  const d = await call<{ topSongs?: { songs?: unknown; last_page?: boolean } }>(
    `__call=artist.getArtistMoreSong&artistId=${encodeURIComponent(id)}&n_song=40&page=${page}&category=latest&sort_order=desc`,
  );
  const tracks = clean(d?.topSongs?.songs);
  return { tracks, hasMore: !d?.topSongs?.last_page && tracks.length > 0 };
}

export async function searchArtists(q: string): Promise<ArtistSummary[]> {
  const d = await call<{ results?: RawArtist[] }>(
    `__call=search.getArtistResults&q=${encodeURIComponent(q)}&n=20&p=1`,
  );
  const list = (d?.results ?? []).map((a) => artistSummary(a)).filter((a): a is ArtistSummary => Boolean(a));
  // The catalogue also stores duo credits ("Pritam & Arijit Singh") as artists.
  // Show real solo artists only so a search lands on the person.
  const solo = list.filter((a) => !/[&|,]| x | ft\.? | feat\.? /i.test(a.name));
  return (solo.length ? solo : list).slice(0, 8);
}
