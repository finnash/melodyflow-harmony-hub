// Client-safe shared types for the music catalogue.

export type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  image: string;
  url: string;
  duration: number;
  year: string;
  language: string;
  lyricsId?: string;
  artistId?: string;
  artists?: { id: string; name: string }[];
};

export type ArtistSummary = { id: string; name: string; image: string; role?: string };

export type ArtistAlbum = { id: string; title: string; image: string; year: string };

export type ArtistPage = ArtistSummary & {
  followers: number;
  language: string;
  verified: boolean;
  topSongs: Track[];
  latest: ArtistAlbum[];
  albums: ArtistAlbum[];
  similar: ArtistSummary[];
};

export type Section = {
  key: string;
  title: string;
  subtitle?: string;
  tracks: Track[];
};

export const LANGUAGES = [
  { id: "hindi", label: "Bollywood" },
  { id: "english", label: "Hollywood" },
  { id: "punjabi", label: "Punjabi" },
  { id: "tamil", label: "Tamil" },
  { id: "telugu", label: "Telugu" },
  { id: "marathi", label: "Marathi" },
] as const;

export const TAGS = [
  { id: "romance", label: "Romance", query: "romantic hits" },
  { id: "party", label: "Party", query: "party anthems" },
  { id: "chill", label: "Chill", query: "chill lofi" },
  { id: "workout", label: "Workout", query: "workout pump" },
  { id: "sad", label: "Heartbreak", query: "sad songs" },
  { id: "hiphop", label: "Hip-Hop", query: "hip hop rap" },
  { id: "retro", label: "Retro", query: "retro classics" },
  { id: "devotional", label: "Devotional", query: "devotional bhajan" },
  { id: "indie", label: "Indie", query: "indie acoustic" },
  { id: "dance", label: "Dance", query: "edm dance" },
] as const;

export type TagId = (typeof TAGS)[number]["id"];

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
