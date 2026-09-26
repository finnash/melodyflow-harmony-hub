export type PresenceState = "online" | "idle" | "offline";

export function effectivePresence(state: PresenceState | undefined, heartbeatAt: string | undefined): PresenceState {
  if (!heartbeatAt) return "offline";
  return Date.now() - new Date(heartbeatAt).getTime() > 120_000 ? "offline" : state ?? "offline";
}

export function lastSeenLabel(lastActiveAt: string | undefined) {
  if (!lastActiveAt) return "Offline";
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(lastActiveAt).getTime()) / 60_000));
  if (minutes < 60) return `Last seen ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Last seen ${hours}h ago`;
  return `Last seen ${Math.floor(hours / 24)}d ago`;
}