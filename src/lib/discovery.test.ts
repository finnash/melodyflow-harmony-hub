import { test, expect } from "bun:test";
import { rankCatalogue, DISCOVERY_REFRESH_MS } from "./discovery";
import type { Track } from "./music";

const track = (id: string): Track => ({ id, title: id, artist: "Artist", album: "", image: "", url: "stream", duration: 180, year: "2026", language: "hindi" });
test("India ranks preserve source positions without promoting duplicate entries", () => {
  expect(rankCatalogue([track("a"), track("a"), track("b")]).map(({ rank, title }) => [rank, title])).toEqual([[1, "a"], [3, "b"]]);
});
test("chart refresh window is one hour", () => {
  expect(DISCOVERY_REFRESH_MS).toBe(3_600_000);
});