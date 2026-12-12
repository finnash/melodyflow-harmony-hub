import { createFileRoute, useNavigate, type SearchSchemaInput } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import logo from '@/assets/cadence-logo-v2.png';
export const Route = createFileRoute('/auth-callback')({
  validateSearch: (search: { native?: unknown } & SearchSchemaInput): { native: string } => ({ native: typeof search['native'] === 'string' && /^[a-f0-9-]{36}$/.test(search['native']) ? search['native'] : '' }),
  head: () => ({ meta: [ { title: 'Completing your Cadence sign-in' }, { name: 'description', content: 'Return securely to your Cadence music account.' }, { property: 'og:title', content: 'Cadence account sign-in' }, { property: 'og:description', content: 'Finish signing in and return to your music.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' } ] }), component: AuthCallback,
});
function AuthCallback() {
  const navigate = useNavigate();
  const { native } = Route.useSearch();
  const [returnUrl, setReturnUrl] = useState('');
  const [message, setMessage] = useState('Finishing sign-in…');
  useEffect(() => {
    let stopped = false;
    void (async () => {
      const { data, error } = await supabase.auth.getUser();
      if (stopped) return;
      if (error || !data.user) { setMessage('Sign-in did not complete. Please try again.'); return; }
      if (!native) { void navigate({ to: '/profile', replace: true }); return; }
      const { data: sessionData } = await supabase.auth.getSession();
      if (stopped || !sessionData.session) return;
      const link = new URL('/auth-return', window.location.origin);
      link.hash = new URLSearchParams({ state: native, access_token: sessionData.session.access_token, refresh_token: sessionData.session.refresh_token }).toString();
      history.replaceState(null, '', `${window.location.pathname}?native=${native}`);
      setReturnUrl(link.href); setMessage('You’re signed in. Return to your music.');
    })();
    return () => { stopped = true; };
  }, [native, navigate]);
  return <main className="auth-screen flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center"><img src={logo} alt="Cadence" className="size-24 object-contain"/><h1 className="font-display text-2xl font-bold">Back to Cadence</h1><p role="status" className="text-sm text-muted-foreground">{message}</p>{returnUrl ? <Button asChild className="h-12 rounded-lg px-8"><a href={returnUrl} rel="noreferrer">Open Cadence</a></Button> : <Button variant="outline" onClick={() => void navigate({ to: '/auth', search: { native }, replace: true })}>Back to sign in</Button>}</main>;
}
