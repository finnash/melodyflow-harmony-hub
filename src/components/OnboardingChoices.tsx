import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Check, Music2, Search, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getOnboardingVisuals, searchOnboardingArtists } from '@/lib/onboarding.functions';
import { LANGUAGES, TAGS } from '@/lib/music';
import { cn } from '@/lib/utils';
import logo from '@/assets/cadence-logo-v2.png';
export const onboardingVisualsOptions = { queryKey: ['onboarding-visuals'], queryFn: () => getOnboardingVisuals(), staleTime: 3_600_000 };
type Visuals = Awaited<ReturnType<typeof getOnboardingVisuals>>;
const VisualsContext = createContext<Visuals>({ artists: [], languages: [] });
export function OnboardingFrame({ children, step, total, back, footer, visuals }: { children: ReactNode; step: number; total: number; back: () => void; footer: ReactNode; visuals: Visuals }) {
  return <VisualsContext.Provider value={visuals}><main className="auth-screen min-h-dvh px-5 pb-32 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8">
    <header className="mx-auto flex max-w-4xl items-center justify-between"><Button size="icon" variant="ghost" aria-label="Previous step" onClick={back}><ArrowLeft className="size-5"/></Button><div className="flex items-center gap-2"><img src={logo} alt="" className="size-9 object-contain"/><span className="font-display text-base font-bold">Cadence</span></div><span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{step + 1} / {total}</span></header>
    <div className="mx-auto mt-5 flex max-w-2xl gap-1.5" aria-label={`Step ${step+1} of ${total}`}>{Array.from({length: total},(_,i) => <span key={i} className={cn('h-1 flex-1 rounded-full',i<=step?'bg-primary':'bg-hairline')}/>)}</div>
    <div className="mx-auto max-w-2xl pt-8">{children}</div>
    <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-hairline bg-background/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur-xl"><div className="mx-auto max-w-2xl">{footer}</div></footer>
  </main></VisualsContext.Provider>;
}
export function ChoiceHeading({ label, title, subtitle }: { label: string; title: string; subtitle: string }) { return <div className="mb-7"><p className="text-xs font-semibold uppercase text-primary">{label}</p><h1 className="mt-3 font-display text-[30px] font-bold leading-tight sm:text-[36px]">{title}</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{subtitle}</p></div>; }
function ChoiceImage({ src, name, portrait = false }: { src?: string; name: string; portrait?: boolean }) {
  const [failed,setFailed] = useState(false);
  return src && !failed ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover"/> : <div className="flex h-full w-full items-center justify-center bg-surface-raised text-foreground/60">{portrait ? <UserRound className="size-10"/> : <Music2 className="size-10"/>}<span className="sr-only">{name}</span></div>;
}
function toggle(values: string[], value: string) { return values.includes(value) ? values.filter(item => item !== value) : [...values,value]; }
export function ArtistChoices({ selected, onChange }: { selected: string[]; onChange: (values: string[]) => void }) {
  const data = useContext(VisualsContext);
  const search = useServerFn(searchOnboardingArtists);
  const [q,setQ] = useState(''); const [query,setQuery] = useState('');
  useEffect(() => { const timer=setTimeout(()=>setQuery(q.trim()),300);return()=>clearTimeout(timer); },[q]);
  const results=useQuery({queryKey:['onboarding-artists',query],queryFn:()=>search({data:{q:query}}),enabled:query.length>=2,staleTime:600_000});
  const artists=query.length>=2?results.data??[]:data?.artists??[];
  return <><label className="mb-6 flex items-center gap-3 rounded-lg border border-hairline bg-surface px-4"><Search className="size-4 text-muted-foreground"/><input aria-label="Search artists" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search your favorite artists" className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none"/></label>
    <p role="status" className="mb-5 text-xs text-muted-foreground">{selected.length ? `${selected.length} selected` : 'Pick your favorites, or explore later.'}</p>
    {selected.length ? <div className="mb-5 flex flex-wrap gap-2">{selected.map(name=><Button key={name} size="sm" variant="secondary" onClick={()=>onChange(toggle(selected,name))} aria-label={`Remove ${name}`}>{name}<Check className="size-3"/></Button>)}</div>:null}
    <div className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4">{artists.map(artist=>{const active=selected.includes(artist.name);return <Button key={artist.id} variant="ghost" aria-pressed={active} aria-label={`Select ${artist.name}`} disabled={!active && selected.length >= 20} onClick={()=>onChange(toggle(selected,artist.name))} className="h-auto min-w-0 flex-col gap-3 whitespace-normal p-0 hover:bg-transparent"><span className={cn('relative block aspect-square w-full overflow-hidden rounded-full border-[3px]',active?'border-primary':'border-transparent')}><ChoiceImage src={artist.image} name={artist.name} portrait/>{active?<span className="absolute bottom-1 right-1 grid size-7 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-4"/></span>:null}</span><span className="min-h-10 text-center text-xs font-semibold leading-relaxed sm:text-sm">{artist.name}</span></Button>;})}</div>
    {!artists.length?<p className="py-8 text-center text-sm text-muted-foreground">{results.isFetching?'Finding artists…':'No artists found. Try another name.'}</p>:null}
  </>;
}
export function LanguageChoices({ selected, onChange }: { selected: string[]; onChange: (values: string[]) => void }) {
  const data=useContext(VisualsContext);
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{LANGUAGES.map(language=>{const on=selected.includes(language.id);return <Button key={language.id} variant="ghost" aria-pressed={on} aria-label={`Select ${language.label}`} onClick={()=>onChange(toggle(selected,language.id))} className={cn('h-auto flex-col items-stretch gap-0 overflow-hidden rounded-lg border p-0 text-left',on?'border-primary bg-primary/10':'border-hairline bg-surface')}><span className="relative block aspect-[4/3] w-full overflow-hidden"><ChoiceImage src={data?.languages.find(item=>item.id===language.id)?.image || ""} name={language.label}/>{on?<span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-4"/></span>:null}</span><span className="px-3 py-3 text-sm font-semibold">{language.label}</span></Button>;})}</div>;
}
export function MoodChoices({ selected, onChange }: { selected: string[]; onChange: (values: string[]) => void }) {
  const data=useContext(VisualsContext);const covers=data?.languages.flatMap(language=>language.covers).filter(cover=>cover.image)??[];
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{TAGS.map((tag,i)=>{const on=selected.includes(tag.id);return <Button key={tag.id} variant="ghost" aria-pressed={on} aria-label={`Select ${tag.label}`} onClick={()=>onChange(toggle(selected,tag.id))} className={cn('relative h-28 justify-start overflow-hidden rounded-lg border p-4',on?'border-primary bg-primary/15':'border-hairline bg-surface')}><div aria-hidden className="absolute -right-2 -top-2 size-24 rotate-12 overflow-hidden rounded-lg opacity-45"><ChoiceImage src={covers[i%Math.max(1,covers.length)]?.image || ""} name={tag.label}/></div><span className="relative self-end text-base font-bold">{tag.label}</span>{on?<Check className="absolute left-4 top-4 size-5 text-primary"/>:null}</Button>;})}</div>;
}
export function CoverStrip() { const data=useContext(VisualsContext); const covers=data?.languages.flatMap(language=>language.covers).filter(item=>item.image).slice(0,6)??[];return <div aria-hidden className="my-8 grid grid-cols-3 gap-3 sm:grid-cols-6">{covers.map((cover,i)=><div key={`${cover.image}-${i}`} className="aspect-square overflow-hidden rounded-lg"><ChoiceImage src={cover.image} name={cover.title}/></div>)}</div>; }
