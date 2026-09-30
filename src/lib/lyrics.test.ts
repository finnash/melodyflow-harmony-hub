import { describe, expect, it } from "vitest";
import { activeLyricIndex, parseLrc } from "./lyrics";

describe("parseLrc", () => {
  it("parses fractions, ignores metadata, and sorts lines", () => {
    expect(parseLrc("[ar:Artist]\n[00:12.50]Second\n[00:01.2]First")).toEqual([
      { time: 1.2, text: "First" },
      { time: 12.5, text: "Second" },
    ]);
  });

  it("expands multiple timestamps on one lyric", () => {
    expect(parseLrc("[00:01.00][00:03.250]Again")).toEqual([
      { time: 1, text: "Again" },
      { time: 3.25, text: "Again" },
    ]);
  });
});

describe("activeLyricIndex", () => {
  const lines = [{ time: 2, text: "A" }, { time: 5, text: "B" }];
  it("returns the latest started line", () => {
    expect(activeLyricIndex(lines, 1)).toBe(-1);
    expect(activeLyricIndex(lines, 2)).toBe(0);
    expect(activeLyricIndex(lines, 9)).toBe(1);
  });
});