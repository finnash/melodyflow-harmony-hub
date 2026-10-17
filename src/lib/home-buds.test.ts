import { describe, expect, test } from "bun:test";
import { homeBudIds } from "./home-buds";
describe("Home friend circles", () => {
  test("shows only the first four accepted friends", () => {
    expect(homeBudIds("me", ["a","b","c","d","e"].map(addressee_id => ({requester_id:"me",addressee_id,state:"accepted"})))).toEqual(["a","b","c","d"]);
  });
  test("never includes pending, blocked, removed or unrelated users", () => {
    expect(homeBudIds("me", [{requester_id:"me",addressee_id:"pending",state:"pending"},{requester_id:"blocked",addressee_id:"me",state:"blocked"},{requester_id:"me",addressee_id:"removed",state:"removed"},{requester_id:"other",addressee_id:"stranger",state:"accepted"},{requester_id:"bud",addressee_id:"me",state:"accepted"}])).toEqual(["bud"]);
  });
});
