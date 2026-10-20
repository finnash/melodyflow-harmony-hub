import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const template = readFileSync(new URL('./presence.ts.template', import.meta.url), 'utf8');
function update(dataset: Record<string, string>) {
  let callback: (() => void) | undefined;
  let activity: Record<string, any> | undefined;
  let cleared = false;
  class Presence {
    on(_event: string, fn: () => void) { callback = fn; }
    setActivity(value: Record<string, any>) { activity = value; }
    clearActivity() { cleared = true; }
  }
  const code = ts.transpile(template.replace(/^import[^\n]+\n/, ''), { target: ts.ScriptTarget.ES2022 });
  vm.runInNewContext(code, { Presence, ActivityType: { Listening: 2 }, getTimestamps: (p: number, d: number) => [1000 - p, 1000 - p + d], document: { querySelector: () => ({ dataset }) } });
  callback?.();
  return { activity, cleared };
}
const song = { trackId: 'abc', title: 'Test song', artist: 'Test artist', artwork: 'https://example.com/cover.jpg', playing: 'true', loading: 'false', position: '30', duration: '180' };
test('playing track provides title, artist, artwork and its public song link', () => {
  const { activity } = update(song);
  expect(activity?.details).toBe('Test song');
  expect(activity?.state).toBe('Test artist');
  expect(activity?.largeImageKey).toBe(song.artwork);
  expect(activity?.buttons[0].url).toBe('https://melodyflow-harmony-hub.lovable.app/s/abc');
});
test('seeking recalculates playback timestamps', () => {
  expect(update(song).activity?.startTimestamp).toBe(970);
  expect(update({ ...song, position: '90' }).activity?.startTimestamp).toBe(910);
  expect(update({ ...song, position: '90' }).activity?.endTimestamp).toBe(1090);
});
test('paused playback clears listening activity', () => expect(update({ ...song, playing: 'false' }).cleared).toBe(true));
test('buffering clears falsely advancing activity', () => expect(update({ ...song, loading: 'true' }).cleared).toBe(true));
test('invalid duration omits countdown', () => expect(update({ ...song, duration: 'NaN' }).activity?.endTimestamp).toBeUndefined());