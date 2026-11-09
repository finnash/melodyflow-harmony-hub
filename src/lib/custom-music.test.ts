import { test } from "node:test";
import { strictEqual, deepStrictEqual } from "node:assert";
import { DITH_TRACK, DITH_FEATURE_START, DITH_FEATURE_END, featuredCustomTrack, searchCustomTracks } from "./custom-music";
test("the uploaded cover credits Dith as singer", () => {
  strictEqual(DITH_TRACK.artist, "Dith");
  strictEqual(DITH_TRACK.artists?.[0]?.name, "Dith");
});
test("the Home feature lasts exactly 24 hours", () => {
  strictEqual(DITH_FEATURE_END - DITH_FEATURE_START, 24 * 60 * 60 * 1000);
  strictEqual(featuredCustomTrack(DITH_FEATURE_START)?.id, DITH_TRACK.id);
  strictEqual(featuredCustomTrack(DITH_FEATURE_END - 1)?.id, DITH_TRACK.id);
  strictEqual(featuredCustomTrack(DITH_FEATURE_END), null);
  strictEqual(featuredCustomTrack(DITH_FEATURE_START - 1), null);
});
test("the cover remains searchable after the feature expires", () => {
  strictEqual(featuredCustomTrack(DITH_FEATURE_END + 1), null);
  deepStrictEqual(searchCustomTracks("Dith").map((t) => t.id), [DITH_TRACK.id]);
  deepStrictEqual(searchCustomTracks("Main Rahoon Ya Na Rahoon").map((t) => t.id), [DITH_TRACK.id]);
  deepStrictEqual(searchCustomTracks("unrelated recording"), []);
});