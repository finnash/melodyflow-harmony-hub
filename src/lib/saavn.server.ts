// Server-only catalogue client.
//
// Metadata is resolved here; the actual audio bytes are served straight from
// the public audio CDN to the device, so our server never proxies audio and
// concurrent listeners cost us nothing.
import CryptoJS from "crypto-js";
import type { Track } from "./music";

const BASE = "https://www.jiosaavn.com/api.php";
const COMMON = "_format=json&_marker=0&ctx=web6dot0&api_version=4";
const DES_KEY = CryptoJS.enc.Utf8.parse("38346591");

const cache = new Map<string, { at: number; value: unknown }>();
const TTL = 1000 * 60 * 10;

async function call<T>(query: string): Promise<T> {
  const key = query;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value as T;

  const res = await fetch(`${BASE}?${COMMON}&${query}`, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`catalogue request failed: ${res.status}`);
  const value = (await res.json()) as T;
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
    artistMap?: { primary_artists?: { name: string }[] };
    "320kbps"?: string;
  };
};

function normalize(raw: RawSong): Track | null {
  const info = raw?.more_info ?? {};
  const url = streamUrl(info.encrypted_media_url ?? "", info["320kbps"] === "true" ? "320" : "160");
  if (!raw?.id || !url) return null;
  const artists = info.artistMap?.primary_artists?.map((a) => a.name).filter(Boolean) ?? [];
  const fallbackArtist = decodeEntities(raw.subtitle ?? "").split(" - ")[0] ?? "";
  return {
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

export async function search(query: string, count = 30): Promise<Track[]> {
  const data = await call<{ results?: unknown }>(
    `__call=search.getResults&q=${encodeURIComponent(query)}&p=1&n=${count}`,
  );
  return clean(data?.results);
}

export async function songsByIds(ids: string[]): Promise<Track[]> {
  if (!ids.length) return [];
  const data = await call<{ songs?: unknown } | unknown>(
    `__call=song.getDetails&pids=${encodeURIComponent(ids.join(","))}`,
  );
  const list = Array.isArray(data) ? data : ((data as { songs?: unknown })?.songs ?? []);
  return clean(list);
}
