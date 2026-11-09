import audio from "@/assets/dith-main-rahoon.mp3.asset.json";
import cover from "@/assets/dith-cassette.jpg.asset.json";
import type { ArtistPage, Track } from "./music";

export const DITH_TRACK: Track = {
  id: "cadence-dith-main-rahoon", title: "Main Rahoon Ya Na Rahoon (Cover)",
  artist: "Dith", album: "Main Rahoon Ya Na Rahoon • Dith Cover",
  image: cover.url, url: audio.url, duration: 309.522, year: "2026", language: "hindi",
  artistId: "dith", artists: [{ id: "dith", name: "Dith" }],
};
export const DITH_FEATURE_START = Date.parse("2026-11-09T17:35:00Z");
export const DITH_FEATURE_END = DITH_FEATURE_START + 86_400_000;
export function featuredCustomTrack(now = Date.now()): Track | null {
  return now >= DITH_FEATURE_START && now < DITH_FEATURE_END ? DITH_TRACK : null;
}
export function searchCustomTracks(query: string): Track[] {
  const words = query.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const haystack = `${DITH_TRACK.title} ${DITH_TRACK.artist} Dit Main Rahun Ya Na Rahun मैं रहूँ या ना रहूँ`.toLowerCase();
  return words.length && words.every((word) => haystack.includes(word)) ? [DITH_TRACK] : [];
}
export const DITH_ARTIST: ArtistPage = {
  id: "dith", name: "Dith", image: cover.url, role: "Singer", followers: 0,
  language: "hindi", verified: false, topSongs: [DITH_TRACK], latest: [], albums: [], similar: [],
};