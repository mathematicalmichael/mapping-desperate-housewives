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
    // One record (Fay is the killer of Ben, Fay the employer of Gus) answers a question
    // from either end; the sentence says which end is wanted.
    ["who killed Ben Vale", [{ name: "relationships_of", arguments: { character: "Ben Vale", kind: "killed by" } }]],
    ["who was Ben Vale killed by", [{ name: "relationships_of", arguments: { character: "Ben Vale", kind: "killed by" } }]],
    ["was Ben Vale murdered", [{ name: "relationships_of", arguments: { character: "Ben Vale", kind: "killed by" } }]],
    ["who did Fay kill", [{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "victims" } }]],
    ["who was killed by Fay", [{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "victims" } }]],
    ["who does Gus work for", [{ name: "relationships_of", arguments: { character: "Gus", kind: "boss" } }]],
    ["who works for Fay", [{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "employees" } }]],
    ["who hired Gus", [{ name: "relationships_of", arguments: { character: "Gus", kind: "boss" } }]],
    ["who did Fay hire in season 3", [{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "employees", season: 3 } }]],
    ["where does Gus work", [{ name: "relationships_of", arguments: { character: "Gus", kind: "work" } }]],
    ["Ada's mother-in-law", [{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "in-law" } }]],
    ["what happened between Ada and Mrs. O'Hara?", [{ name: "connection_between", arguments: { first: "Ada Vale", second: "Mrs. Dee O'Hara" } }]],
    ["how is cal related to gus", [{ name: "connection_between", arguments: { first: "Cal Vale", second: "Gus" } }]],
    ["list the kids in season two", [{ name: "list_characters", arguments: { group: "kids", season: 2 } }]],
    ["villains", [{ name: "list_characters", arguments: { group: "villains" } }]],
    ["who appears in the third season?", [{ name: "list_characters", arguments: { season: 3 } }]],
    // A whole kind, named on its own, is a set to list in full...
    ["find all the affairs", [{ name: "list_relationships", arguments: { kind: "affairs" } }]],
    ["who got married in season 1", [{ name: "list_relationships", arguments: { kind: "married", season: 1 } }]],
    ["murders", [{ name: "list_relationships", arguments: { kind: "murders" } }]],
    ["killings in season 2", [{ name: "list_relationships", arguments: { kind: "killings", season: 2 } }]],
    ["all the relationships in season 3", [{ name: "list_relationships", arguments: { season: 3 } }]],
    // ... but a word that only implies a kind is a topic, and so is a kind with a topic beside it.
    ["blackmail", [{ name: "search_story", arguments: { text: "blackmail" } }]],
    ["affairs in the garden", [{ name: "search_story", arguments: { text: "affairs garden" } }]],
    ["who was poisoned?", [{ name: "search_story", arguments: { text: "poisoned" } }]],
    ["block party in season 1", [{ name: "search_story", arguments: { text: "block party", season: 1 } }]],
    // a misspelt name on its own: the call says how the word was read
    ["eli stnoe", [{ name: "relationships_of", arguments: { character: "Dr. Eli Stone" }, respelt: [{ typed: "stnoe", read: "stone" }] }]],
    ["what is it?", []],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });
});

describe("routeByRules: spelling tolerance", () => {
  test("a word the story uses is a topic, not a misspelt name", () => {
    // "tee" would be one letter from Dee; "tea" is in a quote, "garden" in another
    expect(routeByRules(kg, "garden")).toEqual([{ name: "search_story", arguments: { text: "garden" } }]);
  });

  test("role words and chatty filler do not hide the name", () => {
    expect(routeByRules(kg, "hey so who exactly is Fay anyway")).toEqual([{ name: "relationships_of", arguments: { character: "Fay Brook" } }]);
  });
});

describe("adding a model's reading", () => {
  const routed = (q: string, name: string, args: Record<string, unknown>) => routeWithModel(kg, q, [{ name, arguments: args }]);
  const relationships = (character: string, kind?: string) => [{ name: "relationships_of", arguments: { character, ...(kind ? { kind } : {}) } }];
  const connection = (first: string, second: string) => [{ name: "connection_between", arguments: { first, second } }];

  test("where the two agree, the rules' exact arguments are used", () => {
    expect(routed("what happened between Ada and Fay?", "connection_between", { first: "Ada", second: "Fay" })).toEqual({ calls: connection("Ada Vale", "Fay Brook"), via: "both" });
    expect(routed("who worked for Fay", "relationships_of", { character: "Fay" })).toEqual({ calls: relationships("Fay Brook", "employees"), via: "both" });
    // The model copies the verb; which end of the record is wanted is read from the sentence either way.
    expect(routed("who killed Ben Vale", "relationships_of", { character: "Ben Vale", kind: "killed" })).toEqual({ calls: relationships("Ben Vale", "killed by"), via: "both" });
  });

  test("the season always comes from the question", () => {
    expect(routed("Ada's friends in season 2", "relationships_of", { character: "Ada", kind: "friends", season: 5 }).calls).toEqual([
      { name: "relationships_of", arguments: { character: "Ada Vale", kind: "friends", season: 2 } },
    ]);
    expect(routed("Ada's friends", "relationships_of", { character: "Ada", kind: "friends", season: 1 }).calls).toEqual(relationships("Ada Vale", "friends"));
  });

  test("two people named, and the model says which one the question is about", () => {
    const q = "who did Ada cheat on Ben Vale with";
    expect(routeByRules(kg, q)).toEqual(connection("Ada Vale", "Ben Vale"));
    expect(routed(q, "relationships_of", { character: "Ada", kind: "cheat" })).toEqual({ calls: relationships("Ada Vale", "cheat"), via: "model" });
  });

  test("in a loose span the name that is not a possessive is the subject", () => {
    const q = "who are the enemies of Ada's husband Ben Vale";
    expect(routed(q, "relationships_of", { character: "Ada's husband Ben Vale", kind: "enemies" })).toEqual({ calls: relationships("Ben Vale", "enemies"), via: "model" });
  });

  test("two people named and no kind from the model: the pair stands", () => {
    const q = "is Ada on good terms with her son Cal";
    const r = routed(q, "relationships_of", { character: "Ada" });
    expect(r.via).toBe("rules");
    expect(r.calls).toEqual(connection("Ada Vale", "Cal Vale"));
  });

  test("a misspelt name the model put in a name slot counts as a second person", () => {
    const q = "has faye ever fought with Cal";
    expect(routeByRules(kg, q)).toEqual(relationships("Cal Vale", "fought"));
    expect(routed(q, "connection_between", { first: "faye", second: "Cal" })).toEqual({ calls: connection("Fay Brook", "Cal Vale"), via: "model" });
    expect(routed(q, "relationships_of", { character: "faye" })).toEqual({ calls: connection("Fay Brook", "Cal Vale"), via: "model" });
  });

  test("a misspelt name inside a sentence, where the rules can only search", () => {
    const q = "does faye have any enemies";
    expect(routeByRules(kg, q)[0]!.name).toBe("search_story");
    expect(routed(q, "relationships_of", { character: "faye", kind: "enemies" })).toEqual({ calls: relationships("Fay Brook", "enemies"), via: "model" });
  });

  test.each([
    ["a name that is not in the question", "who was poisoned?", "relationships_of", { character: "Ada" }],
    ["a name that matches no one", "who was poisoned?", "relationships_of", { character: "poisoned" }],
    ["one character when a group is asked for", "show all the villains", "relationships_of", { character: "villains" }],
    ["a search when a character is named", "who is Fay?", "search_story", { text: "Fay" }],
    ["a tool it was not given", "who is Fay?", "book_flight", { to: "Fay" }],
  ])("the rules stand on %s", (_why, q, name, args) => {
    const r = routed(q, name, args);
    expect(r.via).toBe("rules");
    expect(r.doubt).toBeTruthy();
    expect(r.calls).toEqual(routeByRules(kg, q));
  });

  test("no call at all falls back; a withheld call is read all the same", () => {
    expect(routeWithModel(kg, "who is Fay?", []).via).toBe("rules");
    expect(routeWithModel(kg, "Ada's family", [], [{ name: "relationships_of", arguments: { character: "Ada", kind: "family" } }]).via).toBe("both");
  });
});

describe("tool definitions", () => {
  test("stay within what a very small model handles", () => {
    // Needle is offered three of them; the sixth is for the rules and for larger models.
    expect(TOOLS.length).toBeLessThanOrEqual(6);
    expect(needleTools().length).toBeLessThanOrEqual(3);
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

  test("Needle is not offered an argument no question holds a span for", () => {
    const search = needleTools().find((t) => t.name === "search_story")!;
    expect(Object.keys(search.parameters.properties)).toEqual(["text", "season"]);
    expect(JSON.stringify(needleTools())).not.toContain('"needle"');
  });
});
