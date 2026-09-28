import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getSocialHub } from "@/lib/social.functions";
import { supabase } from "@/integrations/supabase/client";

export function useSocialHub(enabled = true) {
  const getHub = useServerFn(getSocialHub);
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const channel = supabase.channel(`cadence-social-hub-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "presence" }, () => void queryClient.invalidateQueries({ queryKey: ["social-hub"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "friendships" }, () => void queryClient.invalidateQueries({ queryKey: ["social-hub"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "song_messages" }, () => void queryClient.invalidateQueries({ queryKey: ["social-hub"] }))
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [enabled, queryClient]);
  return useQuery({
    queryKey: ["social-hub"],
    queryFn: () => getHub(),
    enabled,
    staleTime: 15_000,
  });
}