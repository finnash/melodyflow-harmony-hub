import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { usePrefs } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { ArtistChoices, ChoiceHeading, CoverStrip, LanguageChoices, MoodChoices, OnboardingFrame, onboardingVisualsOptions } from '@/components/OnboardingChoices';
export const Route = createFileRoute('/welcome')({
  loader: ({context}) => context.queryClient.ensureQueryData(onboardingVisualsOptions),
  head:()=>({meta:[{title:'Find your rhythm | Cadence'},{name:'description',content:'Choose your music, favorite artists and moods to make Cadence your own.'},{property:'og:title',content:'Your music starts here | Cadence'},{property:'og:description',content:'A personal listening space shaped by your artists, languages and moods.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Welcome,
});
function Welcome(){
  const navigate=useNavigate();const {update}=usePrefs();const [step,setStep]=useState(0);const [name,setName]=useState('');const [languages,setLanguages]=useState<string[]>(['hindi','english']);const [artists,setArtists]=useState<string[]>([]);const [tags,setTags]=useState<string[]>([]);
  const finish=()=>{update({onboarded:true,name:name.trim(),languages,tags,selectedArtists:artists});void navigate({to:'/'});};
  return <OnboardingFrame visuals={Route.useLoaderData()} step={step} total={4} back={()=>step?setStep(step-1):void navigate({to:'/auth'})} footer={<><div className="mb-3 flex items-center justify-between text-xs text-muted-foreground"><span>{['Make yourself at home',`${languages.length} music worlds selected`,`${artists.length} artists selected`,`${tags.length} moods selected`][step]}</span>{step>1?<Button variant="link" className="h-auto p-0 text-xs text-muted-foreground" onClick={()=>step===3?finish():setStep(step+1)}>Skip for now</Button>:null}</div><Button className="h-12 w-full gap-2 rounded-lg" disabled={step===1&&!languages.length} onClick={()=>step===3?finish():setStep(step+1)}>{step===3?'Start listening':'Continue'}<ArrowRight className="size-4"/></Button></>}>
    {step===0?<><ChoiceHeading label="Made for you" title="Find your rhythm." subtitle="The songs you love. The artists you come back to. A listening space that feels like you."/><CoverStrip/><label className="block text-sm font-semibold">What should we call you?<input value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder="Your name (optional)" autoComplete="given-name" className="mt-3 h-12 w-full rounded-lg border border-hairline bg-surface px-4 text-sm outline-none focus:border-primary"/></label><p className="mt-4 text-xs text-muted-foreground">No account needed to start listening.</p></>:null}
    {step===1?<><ChoiceHeading label="Your music worlds" title="Music without borders." subtitle="Choose the sounds you want more of. You can always change your mix later."/><LanguageChoices selected={languages} onChange={setLanguages}/></>:null}
    {step===2?<><ChoiceHeading label="Your rotation" title="Who do you love listening to?" subtitle="Choose familiar favorites, discover someone new, or search for an artist."/><ArtistChoices selected={artists} onChange={setArtists}/></>:null}
    {step===3?<><ChoiceHeading label="Set the mood" title="What feels like you?" subtitle="Late-night headphones or a room full of energy. There’s space for every side of you."/><MoodChoices selected={tags} onChange={setTags}/></>:null}
  </OnboardingFrame>;
}
