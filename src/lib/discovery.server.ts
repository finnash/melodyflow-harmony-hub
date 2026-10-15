import { BROWSE_COLLECTIONS, DISCOVERY_REFRESH_MS, rankCatalogue, type Discovery, type DiscoveryChart } from "./discovery";
import { chartPlaylist, trending } from "./saavn.server";

let cached: { at: number; value: Discovery } | undefined;
let pending: Promise<Discovery> | undefined;

async function globalChart(): Promise<DiscoveryChart> {
  const res = await fetch("https://api.deezer.com/chart/0/tracks?limit=50", { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error("Chart unavailable");
  const data = await res.json() as { data?: { title: string; position?: number; artist?: { name: string }; album?: { cover_medium?: string } }[] };
  return {
    id: "global", title: "Top Global", source: "Deezer chart", scope: "Deezer worldwide chart · not an all-platform ranking", fetchedAt: new Date().toISOString(),
    entries: (data.data ?? []).slice(0, 50).map((entry, index) => ({ rank: entry.position ?? index + 1, title: entry.title, artist: entry.artist?.name ?? "", image: entry.album?.cover_medium ?? "" })),
  };
}

export async function discovery(): Promise<Discovery> {
  if (cached && Date.now() - cached.at < DISCOVERY_REFRESH_MS) return cached.value;
  if (pending) return pending;
  pending = (async () => {
    const languages = ["hindi", "english", "punjabi", "tamil", "telugu", "marathi"];
    const [global, indiaTracks, lists] = await Promise.all([
      globalChart().catch(() => null),
      chartPlaylist("1134548194").catch(() => []),
      Promise.all(languages.map((language) => trending(language).catch(() => []))),
    ]);
    const charts: DiscoveryChart[] = [];
    if (global?.entries.length) charts.push(global);
    if (indiaTracks.length) charts.push({ id: "india", title: "Top India", source: "JioSaavn · India Superhits Top 50", scope: "Most streamed this week on JioSaavn", fetchedAt: new Date().toISOString(), entries: rankCatalogue(indiaTracks) });
    // On upstream failure retain a previous chart with its original fetch time.
    for (const old of cached?.value.charts ?? []) if (!charts.some((chart) => chart.id === old.id)) charts.push(old);
    const collections = BROWSE_COLLECTIONS.map((collection, i) => {
      const tracks = lists[languages.indexOf(collection.language)] ?? [];
      return { ...collection, image: tracks[i % Math.max(1, tracks.length)]?.image ?? "" };
    });
    const value = { charts, collections };
    cached = { at: Date.now(), value };
    return value;
  })();
  try { return await pending; } finally { pending = undefined; }
}