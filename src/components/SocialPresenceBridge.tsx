import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePlayer } from "@/lib/player";
import { usePrefs } from "@/lib/store";

export function SocialPresenceBridge() {
  const player = usePlayer();
  const { prefs } = usePrefs();
  const privateSession = Boolean(prefs.privateSession);
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPlaybackSyncRef = useRef(0);
  const recordedTrackRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const syncUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (!cancelled) setUserId(data.user?.id ?? null);
    };
    void syncUser();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") setUserId(null);
      else if (session?.user.id) setUserId(session.user.id);
    });
    return () => { cancelled = true; data.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const setState = (state: "online" | "idle" | "offline") => {
      if (!userId) return;
      const now = new Date().toISOString();
      if (state === "online") {
        void supabase.from("presence").upsert({ user_id: userId, state, heartbeat_at: now, last_active_at: now });
      } else {
        void supabase.from("presence").upsert({ user_id: userId, state, heartbeat_at: now });
      }
    };
    const markActive = () => {
      if (idleRef.current) clearTimeout(idleRef.current);
      setState("online");
      idleRef.current = setTimeout(() => setState("idle"), 5 * 60 * 1000);
    };
    const heartbeat = setInterval(() => setState(document.hidden ? "idle" : "online"), 60_000);
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    events.forEach((event) => window.addEventListener(event, markActive, { passive: true }));
    const initial = window.setTimeout(markActive, 500);
    return () => {
      window.clearTimeout(initial);
      clearInterval(heartbeat);
      if (idleRef.current) clearTimeout(idleRef.current);
      events.forEach((event) => window.removeEventListener(event, markActive));
      setState("offline");
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || !player.current) return;
    if (privateSession) {
      void supabase.from("presence").upsert({
        user_id: userId,
        track_id: null,
        track_title: null,
        track_artist: null,
        track_album: null,
        track_image: null,
        track_url: null,
        is_playing: false,
        heartbeat_at: new Date().toISOString(),
        state: "online",
      });
      return;
    }
    const track = player.current;
    const nowMs = Date.now();
    const trackChanged = recordedTrackRef.current !== track.id;
    if (!trackChanged && nowMs - lastPlaybackSyncRef.current < 15_000 && player.playing) return;
    lastPlaybackSyncRef.current = nowMs;
    const startedAt = player.playing ? new Date(Date.now() - player.position * 1000).toISOString() : null;
    void supabase.from("presence").upsert({
      user_id: userId,
      track_id: track.id,
      track_title: track.title,
      track_artist: track.artist,
      track_album: track.album,
      track_image: track.image,
      track_url: track.url,
      track_duration: track.duration,
      playback_started_at: startedAt,
      playback_position: Math.floor(player.position),
      is_playing: player.playing,
      heartbeat_at: new Date().toISOString(),
      last_active_at: new Date().toISOString(),
      state: "online",
    }).then(({ error }) => {
      if (!error) void queryClient.invalidateQueries({ queryKey: ["social-hub"] });
    });
    if (player.playing && trackChanged) {
      recordedTrackRef.current = track.id;
      const localDate = new Intl.DateTimeFormat("en-CA").format(new Date());
      void supabase.from("daily_songs").insert({
        user_id: userId,
        local_date: localDate,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        track_id: track.id,
        track_title: track.title,
        track_artist: track.artist,
        track_album: track.album,
        track_image: track.image,
        track_url: track.url,
        track_duration: track.duration,
      });
      void supabase.from("listening_events").insert({ user_id: userId, track_id: track.id, track_title: track.title, track_artist: track.artist, track_image: track.image });
    }
  }, [userId, privateSession, player.current?.id, player.playing, player.position, queryClient]);

  return null;
}