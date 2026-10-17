export const HOME_BUD_LIMIT = 4;
export function homeBudIds(userId: string, friendships: readonly { requester_id: string; addressee_id: string; state: string }[]) {
  return [...new Set(friendships.filter(f => f.state === "accepted" && (f.requester_id === userId || f.addressee_id === userId)).map(f => f.requester_id === userId ? f.addressee_id : f.requester_id))].slice(0, HOME_BUD_LIMIT);
}
