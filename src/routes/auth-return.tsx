import { createFileRoute } from '@tanstack/react-router';
import { useEffect } from 'react';
export const Route = createFileRoute('/auth-return')({
  head: () => ({ meta: [{ title: 'Open the Cadence Android app' }, { name: 'description', content: 'Secure return to the Cadence Android app after sign-in.' }, { property: 'og:title', content: 'Return to Cadence' }, { property: 'og:description', content: 'Open your Cadence Android app.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'referrer', content: 'no-referrer' }] }), component: NativeReturn,
});
function NativeReturn() {
  useEffect(() => { history.replaceState(null, '', '/auth-return'); }, []);
  return <main className="auth-screen grid min-h-dvh place-items-center px-6"><div className="max-w-sm text-center"><h1 className="font-display text-2xl font-bold">Open Cadence on Android</h1><p className="mt-4 text-sm leading-relaxed text-muted-foreground">If the app did not open, install the latest signed APK and enable supported links for Cadence in Android settings. You can also sign in with email directly inside the app.</p></div></main>;
}
