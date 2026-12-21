import { describe, expect, test } from "bun:test";
import { routeByRules } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

// With two or more people named, what tells a question about the pair from one about the
// people each of them has, and from one about which of them has more. The wordings are
// made up for these tests.
const kg = fixture();
const route = (q: string) => routeByRules(kg, q);
const follow = (start: string, show: string, steps?: string) => [{ name: "follow_relationships", arguments: { start, ...(steps ? { steps } : {}), show } }];
const pair = [{ name: "connection_between", arguments: { first: "Ada Vale", second: "Fay Brook" } }];

describe("the same people in two places: the ones both have", () => {
  test.each([
    ["where do Ada's friends and Fay's friends overlap", "friends"],
    ["Ada's enemies, Fay's enemies: do they intersect", "enemies"],
    ["which names show up twice among Ada's enemies and Fay's enemies", "enemies"],
    ["who is linked to Ada and Fay alike", undefined],
    ["who turns up in Ada's friends and in Fay's too", "friends"],
  ])("%s", (q, steps) => {
    expect(route(q)).toEqual(follow("Ada Vale, Fay Brook", "common", steps));
  });

  test("a phrase that says it of each one named, where the question asks for people", () => {
    for (const q of ["who is tied to Ada as well as Fay", "who is connected to the two of them, Ada and Fay", "which people are linked to the pair of them, Ada and Fay", "who knows every one of them, Ada and Fay"]) {
      expect([q, route(q)]).toEqual([q, follow("Ada Vale, Fay Brook", "common")]);
    }
    expect(route("who do Ada, Fay and Cal all know")).toEqual(follow("Ada Vale, Fay Brook, Cal Vale", "common"));
    // "Share" with a tie in the singular asks for people after "who", and for the tie after "what".
    expect(route("who do Ada and Fay share a connection with")).toEqual(follow("Ada Vale, Fay Brook", "common"));
    expect(route("what connection do Ada and Fay share")).toEqual(pair);
  });

  test("the same phrases in a question about the pair leave it about the pair", () => {
    for (const q of ["how are the two of them tied, Ada and Fay", "is Ada tied to Fay as well as Cal", "Ada and Fay as well as Cal"]) expect([q, route(q)]).toEqual([q, pair]);
  });
});

describe("one comes before the other in a count", () => {
  test.each([
    ["whose friends outnumber the other's, Ada's or Fay's", "friends"],
    ["Ada versus Fay: who comes out ahead on enemies", "enemies"],
    ["Ada or Fay, who comes out on top for friends", "friends"],
  ])("%s", (q, steps) => {
    expect(route(q)).toEqual(follow("Ada Vale, Fay Brook", "rank", steps));
  });

  test("with no one named it is everyone", () => {
    expect(route("who tops the list for friends")).toEqual([{ name: "follow_relationships", arguments: { steps: "friends", show: "rank" } }]);
  });
});
