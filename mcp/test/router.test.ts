import { describe, expect, test } from "bun:test";
import { needleTools, routeByRules, routeWithModel, TOOLS } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();

describe("routeByRules", () => {
  test.each([
    ["who is Fay?", [{ name: "relationships_of", arguments: { character: "Fay Brook" } }]],
    ["Addie", [{ name: "relationships_of", arguments: { character: "Ada Vale" } }]],
    ["Who was Ada married to in season 2?", [{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "married", season: 2 } }]],
    ["Ada's kids", [{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "kids" } }]],
    ["who killed Ben Vale", [{ name: "relationships_of", arguments: { character: "Ben Vale", kind: "killed" } }]],
    ["what happened between Ada and Mrs. O'Hara?", [{ name: "connection_between", arguments: { first: "Ada Vale", second: "Mrs. Dee O'Hara" } }]],
    ["how is cal related to gus", [{ name: "connection_between", arguments: { first: "Cal Vale", second: "Gus" } }]],
    ["list the kids in season two", [{ name: "list_characters", arguments: { group: "kids", season: 2 } }]],
    ["villains", [{ name: "list_characters", arguments: { group: "villains" } }]],
    ["who appears in the third season?", [{ name: "list_characters", arguments: { season: 3 } }]],
    ["who was poisoned?", [{ name: "search_story", arguments: { text: "poisoned" } }]],
    ["block party in season 1", [{ name: "search_story", arguments: { text: "block party", season: 1 } }]],
    ["eli stnoe", [{ name: "relationships_of", arguments: { character: "Dr. Eli Stone" } }]], // a misspelt name on its own
    ["what is it?", []],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });
});

describe("vetting a model's call", () => {
  const routed = (q: string, name: string, args: Record<string, unknown>) => routeWithModel(kg, q, [{ name, arguments: args }]);

  test("a grounded call is used as it is", () => {
    expect(routed("what happened between Ada and Fay?", "connection_between", { first: "Ada", second: "Fay" })).toEqual({
      calls: [{ name: "connection_between", arguments: { first: "Ada", second: "Fay" } }], via: "model",
    });
  });

  test("an invented season is dropped", () => {
    expect(routed("show all the villains", "list_characters", { group: "villains", season: 1 }).calls).toEqual([{ name: "list_characters", arguments: { group: "villains" } }]);
  });

  test("a kind the model dropped is put back from the question", () => {
    expect(routed("who worked for Fay", "relationships_of", { character: "Fay" }).calls).toEqual([{ name: "relationships_of", arguments: { character: "Fay", kind: "worked" } }]);
  });

  test.each([
    ["a name that is not in the question", "who is Fay?", "relationships_of", { character: "Ada" }],
    ["a name that matches no one", "who was poisoned?", "relationships_of", { character: "poisoned" }],
    ["listing when the question has a topic", "the poison in season 2", "list_characters", { season: 2 }],
    ["a group that is not one", "Ada's friends in season 2", "list_characters", { season: 2, group: "friends" }],
  ])("falls back to the rules on %s", (_why, q, name, args) => {
    const r = routed(q, name, args);
    expect(r.via).toBe("rules");
    expect(r.doubt).toBeTruthy();
    expect(r.calls).toEqual(routeByRules(kg, q));
  });

  test("no call at all falls back; a withheld call is considered", () => {
    expect(routeWithModel(kg, "who is Fay?", []).via).toBe("rules");
    expect(routeWithModel(kg, "Ada's family", [], [{ name: "relationships_of", arguments: { character: "Ada", kind: "family" } }]).via).toBe("model");
  });
});

describe("tool definitions", () => {
  test("stay within what a very small model handles", () => {
    expect(TOOLS.length).toBeLessThanOrEqual(5);
    for (const t of TOOLS) {
      expect(t.name).toMatch(/^[a-z_]+$/);
      // flat arguments only: strings and integers, no enums, no nesting
      for (const p of Object.values(t.parameters.properties)) {
        expect(["string", "integer"]).toContain(p.type);
        expect(p.description.length).toBeGreaterThan(0);
        expect(p).not.toHaveProperty("enum");
      }
      for (const r of t.parameters.required ?? []) expect(t.parameters.properties).toHaveProperty(r);
    }
  });

  test("the Needle form carries no run function", () => {
    expect(JSON.parse(JSON.stringify(needleTools()))).toEqual(needleTools());
  });
});
