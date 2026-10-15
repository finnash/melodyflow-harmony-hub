import { createServerFn } from "@tanstack/react-start";

export const getDiscovery = createServerFn({ method: "GET" }).handler(async () => {
  const { discovery } = await import("./discovery.server");
  return discovery();
});