import { test } from 'node:test';
import { strictEqual, deepStrictEqual } from 'node:assert';
import { canCreatePlaylist, readNativeReturn, toggleLikedTrack } from './account-rules';
test('signed-out listeners can like a song without an account', () => {
  deepStrictEqual(toggleLikedTrack([], { id: 'song' }), [{ id: 'song' }]);
  deepStrictEqual(toggleLikedTrack([{ id: 'song' }], { id: 'song' }), []);
});
test('playlist creation requires a signed-in user', () => {
  strictEqual(canCreatePlaylist(null), false);
  strictEqual(canCreatePlaylist('listener'), true);
});
test('native sign-in accepts only the bound, unexpired official app link', () => {
  const origin = 'https://melodyflow-harmony-hub.lovable.app';
  const pending = { nonce: 'request', at: 1000 };
  const path = '/auth-return#state=request&access_token=test-access&refresh_token=test-refresh';
  deepStrictEqual(readNativeReturn(origin + path, origin, pending, 2000), { access_token: 'test-access', refresh_token: 'test-refresh' });
  strictEqual(readNativeReturn('https://other.example' + path, origin, pending, 2000), null);
  strictEqual(readNativeReturn(origin + path, origin, { nonce: 'different', at: 1000 }, 2000), null);
  strictEqual(readNativeReturn(origin + path, origin, pending, 602000), null);
});
