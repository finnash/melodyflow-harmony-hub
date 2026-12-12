import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { PlayerProvider } from "../lib/player";
import { PlayerDock } from "../components/PlayerDock";
import { TabBar } from "../components/TabBar";
import { registerOfflineSupport } from "../lib/register-offline";
import { SocialPresenceBridge } from "../components/SocialPresenceBridge";
import { TouchSoundBridge } from "../components/TouchSoundBridge";
import { AmbientArtwork } from "../components/AmbientArtwork";
import { LaunchScreen } from "../components/LaunchScreen";
import { PlaybackActivityBridge } from "../components/PlaybackActivityBridge";
import { useCadenceViewport } from "../design-system/responsive";
import { supabase } from "@/integrations/supabase/client";
import { NativeAuthBridge } from "@/components/NativeAuthBridge";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-sm text-center">
        <h1 className="text-[28px] leading-tight">This page isn't here</h1>
        <p className="mt-3 text-[14px] text-muted-foreground">
          The screen you're looking for doesn't exist or has moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-[14px] font-semibold text-primary-foreground"
        >
          Back to Cadence
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error instanceof Error ? error : new Error(String(error)), { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-sm text-center">
        <h1 className="text-[26px] leading-tight">Playback hit a snag</h1>
        <p className="mt-3 text-[14px] text-muted-foreground">
          Something went wrong loading this screen. Try again in a moment.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-[14px] font-semibold text-primary-foreground"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-hairline px-5 py-3 text-[14px] font-medium"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1",
      },
      { title: "Cadence — music, beautifully played" },
      {
        name: "description",
        content:
          "Cadence streams the latest Bollywood and Hollywood music in full, ad free, with 8D sound and a feed that learns your taste.",
      },
      { name: "author", content: "Cadence" },
      { name: "theme-color", content: "#1C2534" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Cadence" },
      { property: "og:title", content: "Cadence — music, beautifully played" },
      {
        property: "og:description",
        content: "The latest Bollywood and Hollywood music, full length and ad free.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&family=DM+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap",
      },
      { rel: "preconnect", href: "https://c.saavncdn.com" },
      { rel: "preconnect", href: "https://aac.saavncdn.com" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/icons/icon-192.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const publicStandalone = pathname.startsWith("/s/") || ["/download", "/privacy", "/terms"].includes(pathname);
  const chrome = !publicStandalone && !["/welcome", "/auth", "/auth-callback", "/auth-return", "/forgot-password", "/reset-password", "/onboarding"].includes(pathname);
  const animatedLaunch = !publicStandalone && !pathname.startsWith("/auth");
  const viewport = useCadenceViewport();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset["deviceTier"] = viewport.tier;
    for (const [key, value] of Object.entries(viewport.cssVars)) {
      root.style.setProperty(key, value);
    }
  }, [viewport]);

  useEffect(() => {
    void registerOfflineSupport();
    const playlistSignIn = () => { void router.navigate({ to: "/auth" }); };
    window.addEventListener("cadence:playlist-signin", playlistSignIn);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      void queryClient.invalidateQueries({ queryKey: ["home-session"] });
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => { data.subscription.unsubscribe(); window.removeEventListener("cadence:playlist-signin", playlistSignIn); };
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <PlayerProvider>
        <NativeAuthBridge />
        <PlaybackActivityBridge />
        <LaunchScreen enabled={animatedLaunch} />
        <SocialPresenceBridge />
        <TouchSoundBridge />
        {chrome ? <AmbientArtwork /> : null}
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        {chrome ? (
          <>
            <PlayerDock />
            <TabBar />
          </>
        ) : null}
      </PlayerProvider>
    </QueryClientProvider>
  );
}
