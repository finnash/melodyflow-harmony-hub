import { test } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert";
import { rankCatalogue, DISCOVERY_REFRESH_MS } from "./discovery";
import type { Track } from "./music";

const track = (id: string): Track => ({ id, title: id, artist: "Artist", album: "", image: "", url: "stream", duration: 180, year: "2026", language: "hindi" });
test("India ranks preserve source positions without promoting duplicate entries", () => {
  deepStrictEqual(rankCatalogue([track("a"), track("a"), track("b")]).map(({ rank, title }) => [rank, title]), [[1, "a"], [3, "b"]]);
});
test("chart refresh window is one hour", () => {
  strictEqual(DISCOVERY_REFRESH_MS, 3_600_000);
});