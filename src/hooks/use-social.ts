import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getSocialHub } from "@/lib/social.functions";

export function useSocialHub(enabled = true) {
  const getHub = useServerFn(getSocialHub);
  return useQuery({
    queryKey: ["social-hub"],
    queryFn: () => getHub(),
    enabled,
    staleTime: 15_000,
  });
}