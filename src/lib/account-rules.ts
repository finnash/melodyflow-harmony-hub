export function canCreatePlaylist(userId: string | null | undefined) {
  return Boolean(userId);
}
export function toggleLikedTrack<T extends { id: string }>(library: T[], track: T) {
  return library.some((item) => item.id === track.id)
    ? library.filter((item) => item.id !== track.id)
    : [track, ...library].slice(0, 300);
}
export const NATIVE_AUTH_NONCE_KEY = 'cadence.native-auth';
export function readNativeReturn(raw: string, origin: string, pending: { nonce: string; at: number } | null, now: number) {
  try {
    const url = new URL(raw);
    if (url.origin !== origin || url.pathname !== '/auth-return' || !pending || now - pending.at > 600_000 || now < pending.at) return null;
    const hash = new URLSearchParams(url.hash.slice(1));
    if (hash.get('state') !== pending.nonce) return null;
    const access_token = hash.get('access_token');
    const refresh_token = hash.get('refresh_token');
    return access_token && refresh_token ? { access_token, refresh_token } : null;
  } catch { return null; }
}
