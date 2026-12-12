import { createFileRoute, useNavigate, type SearchSchemaInput } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Mail, Play } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { Button } from '@/components/ui/button';
import { NATIVE_AUTH_NONCE_KEY } from '@/lib/account-rules';
import logo from '@/assets/cadence-logo-v2.png';

export const Route = createFileRoute('/auth')({
  validateSearch: (search: { native?: unknown } & SearchSchemaInput): { native: string } => ({ native: typeof search['native'] === 'string' && /^[a-f0-9-]{36}$/.test(search['native']) ? search['native'] : '' }),
  head: () => ({ meta: [
    { title: 'Sign in to Cadence' },
    { name: 'description', content: 'Continue with Google or email to your Cadence profile, playlists and friends.' },
    { property: 'og:title', content: 'Sign in to Cadence' },
    { property: 'og:description', content: 'Your music. Your people. Your Cadence.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: AuthPage,
});
function GoogleMark() { return <svg aria-hidden="true" className="size-[18px] shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }
function AuthPage() {
  const navigate = useNavigate();
  const { native } = Route.useSearch();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const finish = () => native ? navigate({ to: '/auth-callback', search: { native }, replace: true }) : navigate({ to: '/profile', replace: true });
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const result = mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/auth-callback` } });
      if (result.error) { setMessage(result.error.message); return; }
      if (!result.data.session) { setMessage('Check your email to confirm your account, then return here to sign in.'); return; }
      await finish();
    } catch { setMessage('Could not connect. Please try again.'); } finally { setBusy(false); }
  };
  const google = async () => {
    setBusy(true); setMessage('');
    try {
      if (Capacitor.isNativePlatform()) {
        const nonce = crypto.randomUUID();
        localStorage.setItem(NATIVE_AUTH_NONCE_KEY, JSON.stringify({ nonce, at: Date.now() }));
        const { Browser } = await import('@capacitor/browser');
        await Browser.open({ url: `${window.location.origin}/auth?native=${nonce}` });
        setMessage('Finish Google sign-in in the browser, then tap Open Cadence.');
        return;
      }
      const callback = new URL('/auth-callback', window.location.origin);
      if (native) callback.searchParams.set('native', native);
      const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: callback.href });
      if (result.error) { setMessage(result.error.message); return; }
      if (!result.redirected) await finish();
    } catch { setMessage('Sign-in could not start. Please try again.'); } finally { setBusy(false); }
  };
  return <main className="auth-screen min-h-dvh px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
    <div className="mx-auto flex w-full max-w-5xl items-center justify-between"><Button variant="ghost" size="icon" aria-label="Back to music" onClick={() => void navigate({ to: '/' })}><ArrowLeft className="size-5"/></Button><span className="text-xs font-medium text-muted-foreground">Your listening space</span></div>
    <div className="mx-auto flex w-full max-w-[380px] flex-col items-center py-8 sm:py-14">
      <img src={logo} alt="Cadence" className="size-24 object-contain sm:size-28"/>
      <h1 className="mt-5 font-display text-[36px] font-bold leading-tight">Cadence</h1>
      <p className="mt-3 text-center text-sm text-muted-foreground">Your music. Your people. Your rhythm.</p>
      <div className="mt-9 w-full space-y-3">
        <Button className="google-sign-in h-12 w-full gap-2.5 rounded-lg" variant="outline" onClick={() => void google()} disabled={busy}><GoogleMark/>Continue with Google</Button>
        {!emailOpen ? <Button variant="secondary" className="h-12 w-full gap-2.5 rounded-lg" onClick={() => setEmailOpen(true)} disabled={busy}><Mail className="size-[18px]"/>Continue with email</Button> : <form onSubmit={submit} className="space-y-4 pt-3">
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-hairline p-1"><Button type="button" variant={mode === 'signin' ? 'secondary' : 'ghost'} onClick={() => { setMode('signin'); setMessage(''); }}>Sign in</Button><Button type="button" variant={mode === 'signup' ? 'secondary' : 'ghost'} onClick={() => { setMode('signup'); setMessage(''); }}>Create account</Button></div>
          <label className="block text-xs font-medium">Email<input autoComplete="email" required type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 h-12 w-full rounded-lg border border-hairline bg-surface px-4 text-sm outline-none focus:border-primary"/></label>
          <label className="block text-xs font-medium">Password<span className="relative mt-2 block"><input autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required minLength={mode === 'signup' ? 8 : 1} type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} className="h-12 w-full rounded-lg border border-hairline bg-surface px-4 pr-12 text-sm outline-none focus:border-primary"/><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute right-1 top-1">{showPassword ? <EyeOff className="size-4"/> : <Eye className="size-4"/>}</Button></span></label>
          <Button className="h-12 w-full gap-2 rounded-lg" disabled={busy}>{busy ? 'Please wait' : mode === 'signin' ? 'Sign in' : 'Create account'}<ArrowRight className="size-4"/></Button>
          {mode === 'signin' ? <Button type="button" variant="link" className="h-auto p-0 text-xs text-muted-foreground" onClick={() => void navigate({ to: '/forgot-password' })}>Forgot password?</Button> : null}
        </form>}
        {message ? <p role="status" className="pt-2 text-center text-sm text-primary">{message}</p> : null}
      </div>
      <div className="my-6 flex w-full items-center gap-4 text-xs text-muted-foreground"><span className="h-px flex-1 bg-hairline"/>or<span className="h-px flex-1 bg-hairline"/></div>
      <Button variant="ghost" className="h-11 gap-2 text-sm" onClick={() => void navigate({ to: '/' })}><Play className="size-4"/>Keep listening</Button>
      <p className="mt-7 text-center text-xs leading-relaxed text-muted-foreground">{native ? 'Sign in to return to your Android app.' : 'Likes stay on this device. Sign in to create playlists.'}</p>
    </div>
  </main>;
}
