import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronLeft, Globe2, Play, RefreshCw, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrackRow } from "@/components/TrackRow";
import { usePlayer } from "@/lib/player";
import type { Discovery, DiscoveryChart } from "@/lib/discovery";

type Props = { data: Discovery; chartId: string | undefined; onChart: (id?: string) => void; onSearch: (query: string) => void; onRefresh: () => void; refreshing: boolean };

export function SearchDiscovery({ data, chartId, onChart, onSearch, onRefresh, refreshing }: Props) {
  const player = usePlayer();
  const chart = data.charts.find((item) => item.id === chartId);
  if (chartId && !chart) return <section className="mt-8"><Button variant="ghost" onClick={() => onChart()}><ChevronLeft /> Browse</Button><p className="mt-6 text-muted-foreground">This chart is temporarily unavailable.</p><Button className="mt-4" onClick={onRefresh}>Try again</Button></section>;
  if (chart) {
    const queue = chart.entries.flatMap((entry) => entry.track ? [entry.track] : []);
    return <section className="mt-6">
      <Button variant="ghost" onClick={() => onChart()} className="-ml-3 text-muted-foreground"><ChevronLeft /> Browse</Button>
      <div className="mt-5 flex items-start justify-between gap-4 border-b border-hairline pb-6">
        <div><p className="eyebrow">{chart.source}</p><h2 className="mt-2 font-sans text-[30px] font-bold">{chart.title}</h2><p className="mt-3 text-[12px] text-muted-foreground">{chart.scope}</p><FetchTime chart={chart} /></div>
        {queue.length ? <Button size="icon" className="size-12 shrink-0 rounded-full" onClick={() => player.playQueue(queue)} aria-label={`Play ${chart.title}`} title={`Play ${chart.title}`}><Play /></Button> : null}
      </div>
      <ol className="mt-3 divide-y divide-hairline">
        {chart.entries.map((entry) => <li key={`${entry.rank}-${entry.title}`} className="flex items-center gap-3 py-1">
          <span className="w-7 shrink-0 text-center text-[15px] font-bold tabular-nums text-muted-foreground">{entry.rank}</span>
          {entry.track ? <div className="min-w-0 flex-1"><TrackRow track={entry.track} onPlay={() => player.playQueue(queue, queue.findIndex((track) => track.id === entry.track?.id))} /></div> : <>
            <img src={entry.image} alt="" className="my-2 size-12 shrink-0 rounded-md object-cover" loading="lazy" />
            <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-semibold">{entry.title}</p><p className="mt-1 truncate text-[12px] text-muted-foreground">{entry.artist}</p></div>
            <Button variant="ghost" size="icon" aria-label={`Find ${entry.title} in Cadence`} title="Find in Cadence" className="shrink-0 rounded-full border border-hairline" onClick={() => onSearch(`${entry.title} ${entry.artist}`.slice(0, 80))}><ArrowUpRight /></Button>
          </>}
        </li>)}
      </ol>
    </section>;
  }

  return <>
    <section className="mt-7" aria-label="Charts">
      <div className="mb-4 flex items-center justify-between"><h2 className="font-sans text-[18px] font-bold">In rotation</h2><Button variant="ghost" size="icon" onClick={onRefresh} disabled={refreshing} aria-label="Refresh discovery" title="Refresh discovery" className="size-9 rounded-full text-muted-foreground"><RefreshCw className={refreshing ? "animate-spin" : ""} /></Button></div>
      <div className="grid grid-cols-2 gap-3 md:gap-5">
        {(["global", "india"] as const).map((id) => {
          const item = data.charts.find((chart) => chart.id === id);
          return <Button key={id} variant="ghost" disabled={!item} onClick={() => onChart(id)} aria-label={`Open Top ${id === "global" ? "Global" : "India"} chart`} className={`discovery-chart discovery-${id} relative h-auto min-h-48 flex-col items-start justify-between overflow-hidden rounded-lg border border-hairline p-4 text-left hover:bg-surface-raised md:min-h-56 md:p-6`}>
            <div className="flex w-full items-center justify-between">{id === "global" ? <Globe2 className="size-5" /> : <TrendingUp className="size-5" />}<ArrowUpRight /></div>
            <div className="z-10 mt-6"><span className="block text-[10px] font-semibold uppercase">{id === "global" ? "Worldwide · Deezer" : "India · JioSaavn"}</span><span className="mt-1 block text-[23px] font-bold leading-tight md:text-[28px]">Top {id === "global" ? "Global" : "India"}</span><span className="mt-2 block text-[11px] font-normal opacity-70">{item ? `${item.entries.length} ranked songs` : "Temporarily unavailable"}</span></div>
            {item?.entries[0]?.image ? <img src={item.entries[0].image} alt="" loading="lazy" className="absolute -right-4 top-12 size-20 rotate-12 rounded-md object-cover opacity-35 md:top-16 md:size-28" /> : null}
          </Button>;
        })}
      </div>
      <p className="mt-3 text-[10px] leading-5 text-muted-foreground">Platform charts · checked hourly · catalogue availability varies</p>
    </section>
    <section className="mt-8" aria-label="Browse music">
      <h2 className="mb-4 font-sans text-[18px] font-bold">Find your frequency</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {data.collections.map((item) => <Button key={item.id} variant="ghost" onClick={() => onSearch(item.query)} className={`discovery-tile ${item.tone} relative h-28 items-start justify-start overflow-hidden rounded-lg p-4 text-left md:h-36`}>
          <span className="relative z-10 max-w-[65%] whitespace-normal text-[17px] font-bold leading-tight md:text-[19px]">{item.title}</span>
          {item.image ? <img src={item.image} alt="" loading="lazy" className="absolute -bottom-4 -right-3 size-20 rotate-[18deg] rounded-md object-cover shadow-lift md:size-28" /> : <TrendingUp className="absolute bottom-4 right-4 size-8 opacity-40" />}
        </Button>)}
      </div>
    </section>
    <Link to="/shorts" className="mt-7 flex items-center justify-between border-y border-hairline py-5"><div><p className="text-[15px] font-semibold">A little discovery, on repeat</p><p className="mt-1 text-[12px] text-muted-foreground">Your Shorts mix</p></div><ArrowUpRight className="size-5 text-primary" /></Link>
  </>;
}

function FetchTime({ chart }: { chart: DiscoveryChart }) {
  return <p className="mt-2 text-[10px] text-muted-foreground">Checked {new Date(chart.fetchedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} · refreshes hourly</p>;
}