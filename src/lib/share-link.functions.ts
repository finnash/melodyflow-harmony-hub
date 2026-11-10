import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Track } from "./music";
import { DITH_TRACK } from "./custom-music";

const idSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) });

/** Public: song details + current link view count for a shared listing page. */
export const getSharedSong = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => idSchema.parse(data))
  .handler(async ({ data }): Promise<{ track: Track | null; views: number }> => {
    const { songsByIds } = await import("./saavn.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [tracks, row] = await Promise.all([
      data.id === DITH_TRACK.id ? Promise.resolve([DITH_TRACK]) : songsByIds([data.id]).catch(() => [] as Track[]),
      supabaseAdmin.from("song_link_views").select("views").eq("track_id", data.id).maybeSingle(),
    ]);
    return { track: tracks[0] ?? null, views: Number(row.data?.views ?? 0) };
  });

/** Public: counts one open of a shared link. Only the server can increment. */
export const recordSongLinkView = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => idSchema.parse(data))
  .handler(async ({ data }): Promise<number> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: views, error } = await supabaseAdmin.rpc("record_song_link_view" as never, { _track_id: data.id } as never);
    if (error) throw new Error(error.message);
    return Number(views ?? 0);
  });

export const SHARE_ORIGIN = "https://melodyflow-harmony-hub.lovable.app";
export const songLink = (id: string) => `${SHARE_ORIGIN}/s/${id}`;
