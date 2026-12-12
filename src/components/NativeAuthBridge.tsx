import { useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { NATIVE_AUTH_NONCE_KEY, readNativeReturn } from '@/lib/account-rules';

export function NativeAuthBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let stopped = false;
    let listener: PluginListenerHandle | undefined;
    let processing = false;
    const consume = async (url: string) => {
      if (processing || stopped) return;
      let pending = null;
      try { pending = JSON.parse(localStorage.getItem(NATIVE_AUTH_NONCE_KEY) || 'null') as { nonce: string; at: number } | null; } catch { return; }
      const tokens = readNativeReturn(url, window.location.origin, pending, Date.now());
      if (!tokens) return;
      processing = true;
      const { error } = await supabase.auth.setSession(tokens);
      if (!error) {
        localStorage.removeItem(NATIVE_AUTH_NONCE_KEY);
        const { Browser } = await import('@capacitor/browser');
        await Browser.close().catch(() => undefined);
        if (!stopped) void navigate({ to: '/profile', replace: true });
      }
      processing = false;
    };
    void import('@capacitor/app').then(async ({ App }) => {
      const handle = await App.addListener('appUrlOpen', ({ url }) => { void consume(url); });
      if (stopped) { await handle.remove(); return; }
      listener = handle;
      const launch = await App.getLaunchUrl();
      if (launch?.url) void consume(launch.url);
    });
    return () => { stopped = true; void listener?.remove(); };
  }, [navigate]);
  return null;
}
