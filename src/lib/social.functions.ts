import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Track } from "./music";

const usernameSchema = z.string().trim().min(3).max(20);
const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(40),
  customStatus: z.string().trim().max(80),
  avatarPath: z.string().max(240).nullable(),
  artists: z.array(z.string().max(60)).max(20),
  genres: z.array(z.string().max(40)).max(20),
  languages: z.array(z.string().max(40)).max(12),
  onboardingComplete: z.boolean(),
  deviceMigratedAt: z.string().datetime().nullable(),
});
const trackSchema = z.object({
  id: z.string().min(1).max(200),
  title: z.string().min(1).max(300),
  artist: z.string().max(300),
  album: z.string().max(300),
  image: z.string().max(1500),
  url: z.string().max(2000),
  duration: z.number().int().min(0).max(86400),
  year: z.string().max(20),
  language: z.string().max(40),
  lyricsId: z.string().max(200).optional(),
});

async function adminClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const ensureMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { fallbackName?: string }) =>
    z.object({ fallbackName: z.string().max(40).optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const admin = await adminClient();
    const claimEmail = context.claims.email;
    const fallback = data.fallbackName ?? (typeof claimEmail === "string" ? claimEmail.split("@")[0] : "Listener") ?? "Listener";
    const { data: profile, error } = await admin.rpc("server_ensure_profile", {
      actor: context.userId,
      fallback_name: fallback,
    });
    if (error) throw new Error(error.message);
    return profile;
  });

export const usernameAvailable = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { username: string }) => ({ username: usernameSchema.parse(input.username) }))
  .handler(async ({ data, context }) => {
    const admin = await adminClient();
    const { data: available, error } = await admin.rpc("server_username_available", {
      actor: context.userId,
      requested: data.username,
    });
    if (error) throw new Error(error.message);
    return { available: Boolean(available) };
  });

export const claimUsername = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { username: string }) => ({ username: usernameSchema.parse(input.username) }))
  .handler(async ({ data, context }) => {
    const admin = await adminClient();
    const { data: profile, error } = await admin.rpc("server_claim_username", {
      actor: context.userId,
      requested: data.username,
    });
    if (error) throw new Error(error.message);
    return profile;
  });

export const saveMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.infer<typeof profileSchema>) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: profile, error } = await context.supabase
      .from("profiles")
      .update({
        display_name: data.displayName,
        custom_status: data.customStatus,
        avatar_path: data.avatarPath,
        selected_artists: data.artists,
        genres: data.genres,
        languages: data.languages,
        onboarding_complete: data.onboardingComplete,
        device_migrated_at: data.deviceMigratedAt,
      })
      .eq("user_id", context.userId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return profile;
  });

export const getSocialHub = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profileResult, presenceResult, friendshipResult, messagesResult, dailyResult, listeningResult] =
      await Promise.all([
        context.supabase.from("profiles").select("*").eq("user_id", context.userId).maybeSingle(),
        context.supabase.from("presence").select("*").eq("user_id", context.userId).maybeSingle(),
        context.supabase.from("friendships").select("*").order("updated_at", { ascending: false }),
        context.supabase.from("song_messages").select("*").order("created_at", { ascending: false }).limit(100),
        context.supabase.from("daily_songs").select("*").order("local_date", { ascending: false }).limit(1),
        context.supabase.from("listening_events").select("*").order("played_at", { ascending: false }).limit(500),
      ]);
    const error = profileResult.error ?? presenceResult.error ?? friendshipResult.error ?? messagesResult.error ?? dailyResult.error ?? listeningResult.error;
    if (error) throw new Error(error.message);
    const friendships = friendshipResult.data ?? [];
    const otherIds = friendships.map((row) => row.requester_id === context.userId ? row.addressee_id : row.requester_id);
    const admin = await adminClient();
    const [peopleResult, peoplePresenceResult] = otherIds.length
      ? await Promise.all([
          admin.from("profiles").select("user_id,username,display_name,avatar_path,custom_status,score,taste_score").in("user_id", otherIds),
          context.supabase.from("presence").select("*").in("user_id", friendships.filter(row => row.state === "accepted").map(row => row.requester_id === context.userId ? row.addressee_id : row.requester_id)),
        ])
      : [{ data: [], error: null }, { data: [], error: null }];
    if (peopleResult.error || peoplePresenceResult.error) throw new Error((peopleResult.error ?? peoplePresenceResult.error)?.message ?? "Could not load buds");
    const profile = profileResult.data;
    let avatarUrl: string | null = null;
    if (profile?.avatar_path) {
      const signed = await admin.storage.from("avatars").createSignedUrl(profile.avatar_path, 3600);
      avatarUrl = signed.data?.signedUrl ?? null;
    }
    const people = await Promise.all((peopleResult.data ?? []).map(async (person) => {
      if (!person.avatar_path) return { ...person, avatar_url: null };
      const signed = await admin.storage.from("avatars").createSignedUrl(person.avatar_path, 3600);
      return { ...person, avatar_url: signed.data?.signedUrl ?? null };
    }));
    return {
      userId: context.userId,
      email: String(context.claims.email ?? ""),
      profile: profile ? { ...profile, avatar_url: avatarUrl } : null,
      presence: presenceResult.data,
      friendships,
      people,
      peoplePresence: peoplePresenceResult.data ?? [],
      messages: messagesResult.data ?? [],
      dailySong: dailyResult.data?.[0] ?? null,
      listening: listeningResult.data ?? [],
    };
  });

export const searchPeople = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { query: string }) => z.object({ query: z.string().trim().min(2).max(20) }).parse(input))
  .handler(async ({ data, context }) => {
    const admin = await adminClient();
    const { data: people, error } = await admin.rpc("server_find_profiles", { actor: context.userId, search_term: data.query });
    if (error) throw new Error(error.message);
    return people ?? [];
  });

export const requestBud = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string }) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const admin = await adminClient();
    const result = await admin.rpc("server_request_bud", { actor: context.userId, target: data.userId });
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const respondBud = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { friendshipId: string; decision: "accepted" | "removed" | "blocked" }) => z.object({ friendshipId: z.string().uuid(), decision: z.enum(["accepted", "removed", "blocked"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const admin = await adminClient();
    const result = await admin.rpc("server_respond_bud", { actor: context.userId, friendship: data.friendshipId, decision: data.decision });
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const sendSong = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string; kind: "share" | "approval"; track: Track }) => z.object({ userId: z.string().uuid(), kind: z.enum(["share", "approval"]), track: trackSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const admin = await adminClient();
    const result = await admin.rpc("server_send_song", { actor: context.userId, target: data.userId, message_kind: data.kind, song: data.track });
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const decideApproval = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { messageId: string; decision: "accepted" | "denied" }) => z.object({ messageId: z.string().uuid(), decision: z.enum(["accepted", "denied"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const admin = await adminClient();
    const result = await admin.rpc("server_decide_approval", { actor: context.userId, message: data.messageId, decision: data.decision });
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const createTestAccounts = createServerFn({ method: "POST" }).handler(async () => {
  throw new Error("Not available from the public app");
});