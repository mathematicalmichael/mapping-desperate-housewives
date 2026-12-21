import { describe, expect, test } from "bun:test";
import { buildGraph, callTool, connectionBetween, mcpTools, needleTools, followRelationships, listCharacters, listRelationships, relationshipsOf, renderResult, searchStory, seasonRange, toKind, toSeason } from "../src/core/index.ts";
import { inflected, namesPeople, stem } from "../src/core/vocab.ts";
import { loadFromDisk } from "../src/node/disk.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
const ids = (r: { relationships: { id: string }[] }) => r.relationships.map((x) => x.id);

describe("relationships_of", () => {
  test("all relationships, family first", () => {
    const r = relationshipsOf(kg, { character: "Addie" });
    expect(r.ok).toBe(true);
    expect(r.understood).toEqual({ character: "Ada Vale" });
    expect(ids(r)).toEqual(["ada-ben-spouse", "ada-cal-parent", "ada-ben2-affair", "ada-dee-friend"]);
    expect(r.highlight.nodes.sort()).toEqual(["ada", "ben", "ben2", "cal", "dee"]);
    expect(r.highlight.edges).toEqual(ids(r));
  });

  test.each([
    ["married", ["ada-ben-spouse"]],
    ["husband", ["ada-ben-spouse"]],
    ["kids", ["ada-cal-parent"]],
    ["family", ["ada-ben-spouse", "ada-cal-parent"]],
    ["affair", ["ada-ben2-affair"]],
    ["romantic (affair)", ["ada-ben2-affair"]], // the label the UI shows round-trips
    ["friends", ["ada-dee-friend"]],
    ["enemies", []],
  ])("kind %s", (kind, expected) => {
    expect(ids(relationshipsOf(kg, { character: "Ada", kind }))).toEqual(expected);
  });

  test("season filter, as a number or as words", () => {
    expect(ids(relationshipsOf(kg, { character: "Ada", season: 3 }))).toEqual(["ada-cal-parent", "ada-ben2-affair", "ada-dee-friend"]);
    expect(ids(relationshipsOf(kg, { character: "Ada", season: "season three" }))).toEqual(["ada-cal-parent", "ada-ben2-affair", "ada-dee-friend"]);
    expect(ids(relationshipsOf(kg, { character: "Ada", kind: "married", season: 3 }))).toEqual([]);
  });

  test("an unrecognised kind is ignored with a note, not an empty answer", () => {
    const r = relationshipsOf(kg, { character: "Ada", kind: "zorblax" });
    expect(r.relationships.length).toBe(4);
    expect(r.notes.join(" ")).toContain("zorblax");
  });

  test("an out-of-range season is ignored with a note", () => {
    const r = relationshipsOf(kg, { character: "Ada", season: 12 });
    expect(r.relationships.length).toBe(4);
    expect(r.notes.join(" ")).toContain("12");
  });

  test("an unknown name fails with suggestions", () => {
    const r = relationshipsOf(kg, { character: "Zebediah" });
    expect(r.ok).toBe(false);
    expect(r.summary).toContain("Zebediah");
    expect(r.relationships).toEqual([]);
    expect(relationshipsOf(kg, {}).ok).toBe(false);
  });

  test("ambiguous names are flagged", () => {
    const r = relationshipsOf(kg, { character: "Ben" });
    expect(r.understood.character).toBe("Ben Vale");
    expect(r.notes.join(" ")).toContain("Ben Moreno");
  });

  test("a directed kind is found from the target's side too", () => {
    expect(ids(relationshipsOf(kg, { character: "Ben Vale", kind: "killed" }))).toEqual(["fay-ben-killer"]);
    expect(ids(relationshipsOf(kg, { character: "Gus", kind: "boss" }))).toEqual(["fay-gus-employer"]);
  });

  test("role words pick a side of a directed kind", () => {
    // Ada is Cal's parent: Cal has a mother and no children; Ada has a son and no parents.
    expect(ids(relationshipsOf(kg, { character: "Cal", kind: "mom" }))).toEqual(["ada-cal-parent"]);
    expect(ids(relationshipsOf(kg, { character: "Cal", kind: "parents" }))).toEqual(["ada-cal-parent"]);
    expect(ids(relationshipsOf(kg, { character: "Cal", kind: "kids" }))).toEqual([]);
    expect(ids(relationshipsOf(kg, { character: "Ada", kind: "son" }))).toEqual(["ada-cal-parent"]);
    expect(ids(relationshipsOf(kg, { character: "Ada", kind: "mother" }))).toEqual([]);
    // Fay employs Gus.
    expect(ids(relationshipsOf(kg, { character: "Fay", kind: "employees" }))).toEqual(["fay-gus-employer"]);
    expect(ids(relationshipsOf(kg, { character: "Fay", kind: "boss" }))).toEqual([]);
    expect(ids(relationshipsOf(kg, { character: "Fay", kind: "victims" }))).toEqual(["fay-ben-killer"]);
    expect(ids(relationshipsOf(kg, { character: "Ben Vale", kind: "victims" }))).toEqual([]);
    // The inverse readings: the same records, asked for from the target's end.
    expect(ids(relationshipsOf(kg, { character: "Ben Vale", kind: "killed by" }))).toEqual(["fay-ben-killer"]);
    expect(ids(relationshipsOf(kg, { character: "Fay", kind: "killed by" }))).toEqual([]);
    expect(ids(relationshipsOf(kg, { character: "Ben Vale", kind: "killer" }))).toEqual(["fay-ben-killer"]);
    expect(ids(relationshipsOf(kg, { character: "Gus", kind: "works for" }))).toEqual(["fay-gus-employer"]);
    expect(ids(relationshipsOf(kg, { character: "Fay", kind: "works for" }))).toEqual([]);
    expect(ids(relationshipsOf(kg, { character: "Gus", kind: "hired by" }))).toEqual(["fay-gus-employer"]);
  });

  test("a role the description does not state keeps the candidate and says so", () => {
    const r = relationshipsOf(kg, { character: "Ada", kind: "husband" });
    expect(ids(r)).toEqual(["ada-ben-spouse"]); // described as "Married until Ben's death."
    expect(r.understood.kind).toBe("family (husband)");
    expect(r.notes.join(" ")).toContain("do not say which of these is the husband");
  });

  test("a description that states the other role rules the candidate out", () => {
    const r = relationshipsOf(kg, { character: "Cal", kind: "dad" });
    expect(ids(r)).toEqual([]); // described as "Mother and son."
    expect(r.understood.kind).toBe("family (father)");
    expect(ids(relationshipsOf(kg, { character: "Cal", kind: "mom" }))).toEqual(["ada-cal-parent"]);
  });

  test("the label shown for a role reads back as the same filter", () => {
    for (const word of ["dad", "mom", "parents", "son", "kids", "husband", "boss", "employees", "victims", "killed by", "works for", "grandma", "grandkids", "mother-in-law", "cousins"]) {
      const first = toKind(word)!;
      const again = toKind(first.label)!;
      expect([again.label, again.side, again.role?.label, again.derive]).toEqual([first.label, first.side, first.role?.label, first.derive]);
    }
  });

  test("a kind's own label asks for the whole kind, not one end of it", () => {
    // The Ask panel shows the label in an editable field and submits it back.
    for (const word of ["adopted", "killed", "hired", "married", "siblings"]) {
      const first = toKind(word)!;
      const again = toKind(first.label)!;
      expect([again.label, again.side, again.role]).toEqual([first.label, undefined, undefined]);
    }
    expect(toKind("family (parent and child)")!.side).toBeUndefined();
    expect(toKind("employment (employer)")!.side).toBeUndefined();
  });
});

describe("a kind that records another as ended (the schema's `former`)", () => {
  // Ina is married to Jon, and was divorced from Kit before the first season.
  const person = (id: string, name: string) => ({ id, name, seasons: [1, 2], group: "outsider" });
  const g = buildGraph({
    characters: [person("ina", "Ina Marsh"), person("jon", "Jon Marsh"), person("kit", "Kit Doyle"), person("lou", "Lou Doyle")],
    relationships: [
      { id: "ina-jon-spouse", source: "ina", target: "jon", type: "family", kind: "spouse", seasons: [1, 2], description: "Married.", status: "verified", evidence: [] },
      { id: "ina-kit-ex", source: "ina", target: "kit", type: "family", kind: "ex-spouse", seasons: [1], description: "Divorced before the story starts.", status: "verified", evidence: [] },
      { id: "kit-lou-parent", source: "kit", target: "lou", type: "family", kind: "parent", seasons: [1, 2], description: "Father and child.", status: "verified", evidence: [] },
    ],
  });
  const ids = (r: { relationships: { id: string }[] }) => r.relationships.map((x) => x.id).sort();

  test("with no season asked, it counts, each row says its kind, and a note says so", () => {
    const r = relationshipsOf(g, { character: "Ina", kind: "married" });
    expect(r.relationships.map((x) => [x.id, x.kind]).sort()).toEqual([["ina-jon-spouse", "spouse"], ["ina-kit-ex", "ex-spouse"]]);
    expect(r.understood.kind).toBe("family (spouse)");
    expect(r.notes.join(" ")).toContain("recorded as ended are counted too (ex-spouse)");
    expect(ids(relationshipsOf(g, { character: "Ina", kind: "husband" }))).toEqual(["ina-jon-spouse", "ina-kit-ex"]);
  });

  test("with a season asked, it is who held then", () => {
    const r = relationshipsOf(g, { character: "Ina", kind: "married", season: 1 });
    expect(ids(r)).toEqual(["ina-jon-spouse"]);
    expect(r.notes.join(" ")).not.toContain("ended");
  });

  test("the ended kind asked for by its own word is itself alone", () => {
    expect(ids(relationshipsOf(g, { character: "Ina", kind: "ex" }))).toEqual(["ina-kit-ex"]);
    expect(relationshipsOf(g, { character: "Jon", kind: "married" }).notes.join(" ")).not.toContain("ended");
  });

  test("a step of a chain means the same", () => {
    const people = (r: { answer?: unknown }) => Object.values((r.answer as { people: Record<string, string[]> }).people)[0];
    expect(people(followRelationships(g, { start: "Ina", steps: "married, kids" }))).toEqual(["lou"]);
    expect(people(followRelationships(g, { start: "Ina", steps: "married, kids", seasons: 1 }))).toEqual([]);
  });

  test("a list of all the marriages stays the records of that kind", () => {
    expect(ids(listRelationships(g, { kind: "marriages" }))).toEqual(["ina-jon-spouse"]);
  });
});

describe("parent and child, in data that records no direction", () => {
  // Today's graph.json: no `kind`, and "Mother and daughter" does not say who is which.
  const person = (id: string, name: string, group: string) => ({ id, name, seasons: [1], group });
  const family = (source: string, target: string, description: string) => ({ id: `${source}-${target}`, source, target, type: "family", seasons: [1], description });
  const legacy = buildGraph({
    characters: [person("sue", "Sue Marsh", "housewife"), person("jo", "Jo Marsh", "child"), person("sol", "Sol Brenner", "housewife"), person("al", "Al Prue", "family"), person("ann", "Ann Marsh", "family")],
    relationships: [
      family("sue", "jo", "Mother and daughter."),
      family("sue", "sol", "Mother-daughter; Sol often acts more like the child."),
      family("sue", "al", "Sue's biological father; he is reluctant to know her."),
      family("sue", "ann", "Mother-in-law; they clash."),
    ],
  });

  test("a child is not offered as the mother; what cannot be told is kept and flagged", () => {
    const r = relationshipsOf(legacy, { character: "Sue", kind: "mom" });
    expect(ids(r)).toEqual(["sue-sol"]);
    expect(r.notes.join(" ")).toContain("other way round");
  });

  test("a possessive in the description settles it", () => {
    const r = relationshipsOf(legacy, { character: "Sue", kind: "dad" });
    expect(ids(r)).toEqual(["sue-al"]);
    expect(r.notes).toEqual([]);
  });

  test("children: the known parent is dropped, the undecided one stays", () => {
    expect(ids(relationshipsOf(legacy, { character: "Sue", kind: "kids" })).sort()).toEqual(["sue-jo", "sue-sol"]);
    expect(ids(relationshipsOf(legacy, { character: "Jo", kind: "kids" }))).toEqual([]);
    expect(ids(relationshipsOf(legacy, { character: "Jo", kind: "mother" }))).toEqual(["sue-jo"]);
  });
});

describe("connection_between", () => {
  test("direct relationships", () => {
    const r = connectionBetween(kg, { first: "Ada", second: "Ben Vale" });
    expect(ids(r)).toEqual(["ada-ben-spouse"]);
    expect(r.paths).toBeUndefined();
  });

  test("no direct tie: the shortest chain", () => {
    const r = connectionBetween(kg, { first: "Cal", second: "Gus" });
    expect(r.paths).toEqual([["ada-cal-parent", "ada-ben-spouse", "fay-ben-killer", "fay-gus-employer"]]);
    expect(r.notes[0]).toBe("Path: Cal Vale – Ada Vale – Ben Vale – Fay Brook – Gus");
    expect(r.highlight.nodes.sort()).toEqual(["ada", "ben", "cal", "fay", "gus"]);
  });

  test("unconnected characters", () => {
    const r = connectionBetween(kg, { first: "Ada", second: "Hal" });
    expect(r.ok).toBe(true);
    expect(r.relationships).toEqual([]);
    expect(r.summary).toContain("not connected");
  });

  test("a season keeps to what holds between the two in it, and says what it left out", () => {
    const r = connectionBetween(kg, { first: "Ada", second: "Ben Vale", season: 2 });
    expect(ids(r)).toEqual(["ada-ben-spouse"]);
    expect(r.understood).toEqual({ first: "Ada Vale", second: "Ben Vale", season: 2 });
    expect(r.summary).toBe("Ada Vale and Ben Vale are directly connected by 1 relationship in season 2.");
    // Related, but not then: no relationship is listed, and no path through other people.
    const none = connectionBetween(kg, { first: "Ada", second: "Ben Vale", season: "season three" });
    expect(none.ok).toBe(true);
    expect(none.relationships).toEqual([]);
    expect(none.paths).toBeUndefined();
    expect(none.summary).toBe("Ada Vale and Ben Vale have no relationship recorded in season 3. 1 relationship between them is recorded in seasons 1-2.");
    // With no season, everything, as before.
    expect(connectionBetween(kg, { first: "Ada", second: "Ben Vale" }).summary).toBe("Ada Vale and Ben Vale are directly connected by 1 relationship.");
  });

  test("a path through others uses only relationships of the season", () => {
    expect(connectionBetween(kg, { first: "Ada", second: "Fay", season: 2 }).paths).toEqual([["ada-ben-spouse", "fay-ben-killer"]]);
    const r = connectionBetween(kg, { first: "Ada", second: "Fay", season: 1 });
    expect(r.paths).toBeUndefined();
    expect(r.summary).toBe("Ada Vale and Fay Brook are not connected in the graph in season 1. They are connected through others when every season is counted.");
  });

  test("a season that cannot be read is said, and not applied", () => {
    const r = connectionBetween(kg, { first: "Ada", second: "Ben Vale", season: "the early seasons" });
    expect(ids(r)).toEqual(["ada-ben-spouse"]);
    expect(r.misread).toEqual(["season"]);
    expect(r.notes.join(" ")).toContain("early seasons");
    expect(r.understood).toEqual({ first: "Ada Vale", second: "Ben Vale" });
  });

  test("an unknown name fails and names it", () => {
    const r = connectionBetween(kg, { first: "Ada", second: "Zebediah" });
    expect(r.ok).toBe(false);
    expect(r.summary).toContain("Zebediah");
  });
});

describe("connection_between with a kind: a yes-or-no question about the two", () => {
  const between = (first: string, second: string, kind: string, more: Record<string, unknown> = {}) => connectionBetween(kg, { first, second, kind, ...more });

  test("what of that kind holds between them, and only that", () => {
    const r = between("Ada", "Ben Vale", "married");
    expect(ids(r)).toEqual(["ada-ben-spouse"]);
    expect(r.understood).toEqual({ first: "Ada Vale", second: "Ben Vale", kind: "family (spouse)" });
    expect(r.summary).toBe("Ada Vale and Ben Vale have 1 family (spouse) relationship recorded between them.");
    expect(r.misread).toEqual([]);
  });

  test("none of that kind is an answer, with what else there is counted and not shown", () => {
    const r = between("Ada", "Ben Vale", "affair");
    expect(r.ok).toBe(true);
    expect(ids(r)).toEqual([]);
    expect(r.summary).toBe("Ada Vale and Ben Vale have no romantic (affair) relationship recorded between them.");
    expect(r.notes).toContain("Not shown: 1 other relationship recorded between them. Ask without the kind to see it.");
    // Nothing at all between the two: no path through others is offered as an answer.
    expect(ids(between("Cal", "Gus", "friends"))).toEqual([]);
  });

  test("a kind with a direction is read from either end", () => {
    for (const [first, second, kind] of [["Ada", "Cal", "mother"], ["Cal", "Ada", "mother"], ["Cal", "Ada", "son"], ["Fay", "Gus", "worked for"], ["Gus", "Fay", "boss"]] as const) {
      expect([first, kind, ids(between(first, second, kind)).length]).toEqual([first, kind, 1]);
    }
    expect(ids(between("Fay", "Ben Vale", "killed"))).toEqual(["fay-ben-killer"]);
  });

  test("a season limits it as it does without a kind", () => {
    expect(ids(between("Ada", "Ben Vale", "married", { season: 2 }))).toEqual(["ada-ben-spouse"]);
    const r = between("Ada", "Ben Vale", "married", { season: 3 });
    expect(ids(r)).toEqual([]);
    expect(r.summary).toBe("Ada Vale and Ben Vale have no family (spouse) relationship recorded between them in season 3.");
  });

  test("a kind that is not understood is said, and everything between the two is shown", () => {
    const r = between("Ada", "Ben Vale", "zzz");
    expect(r.misread).toEqual(["kind"]);
    expect(ids(r)).toEqual(["ada-ben-spouse"]);
    expect(ids(connectionBetween(kg, { first: "Ada", second: "Ben Vale" }))).toEqual(["ada-ben-spouse"]);
  });
});

test("the kind on connection_between is offered over MCP and kept from Needle", () => {
  const args = (tools: { name: string }[], key: "inputSchema" | "parameters") => Object.keys((tools.find((t) => t.name === "connection_between") as any)[key].properties);
  expect(args(mcpTools(), "inputSchema")).toEqual(["first", "second", "season", "kind"]);
  expect(args(needleTools(), "parameters")).toEqual(["first", "second"]);
});

describe("every tool takes the season as `season` or as `seasons`", () => {
  test("the two names give the same result", () => {
    const same = (a: unknown, b: unknown) => expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    same(relationshipsOf(kg, { character: "Ada", seasons: "1-2" }), relationshipsOf(kg, { character: "Ada", season: "1-2" }));
    same(connectionBetween(kg, { first: "Ada", second: "Ben Vale", seasons: 3 }), connectionBetween(kg, { first: "Ada", second: "Ben Vale", season: 3 }));
    same(listCharacters(kg, { group: "outsider", seasons: 3 }), listCharacters(kg, { group: "outsider", season: 3 }));
    same(listRelationships(kg, { kind: "married", seasons: "the first two" }), listRelationships(kg, { kind: "married", season: "the first two" }));
    same(searchStory(kg, { text: "poison", seasons: 2 }), searchStory(kg, { text: "poison", season: 2 }));
    same(followRelationships(kg, { start: "Ada", steps: "kids", season: 1 }), followRelationships(kg, { start: "Ada", steps: "kids", seasons: 1 }));
    expect(relationshipsOf(kg, { character: "Ada", seasons: "1-2" }).understood.season).toBe("1-2");
  });

  test("an unread season is said under either name, and an empty one is no season", () => {
    expect(relationshipsOf(kg, { character: "Ada", seasons: "the early ones" }).misread).toEqual(["season"]);
    expect(listCharacters(kg, { group: "outsider", season: "", seasons: 3 }).understood.season).toBe(3);
  });
});

describe("list_characters", () => {
  test("by season and by a worded group", () => {
    expect(listCharacters(kg, { season: 3 }).characters.map((c) => c.id).sort()).toEqual(["ada", "ben2", "cal", "dee", "fay", "gus"]);
    expect(listCharacters(kg, { group: "kids" }).characters.map((c) => c.id)).toEqual(["cal"]);
    expect(listCharacters(kg, { group: "villains", season: 3 }).characters.map((c) => c.id)).toEqual(["fay"]);
    expect(listCharacters(kg, { group: "villains", season: 1 }).characters).toEqual([]);
  });

  test("everyone, best connected first", () => {
    const r = listCharacters(kg, {});
    expect(r.characters.length).toBe(9);
    expect(r.characters[0]!.id).toBe("ada");
  });
});

describe("list_relationships", () => {
  const related = (r: { related?: { id: string }[] }) => (r.related ?? []).map((x) => x.id);

  test("every relationship recorded as the kind", () => {
    const r = listRelationships(kg, { kind: "affairs" });
    expect(r.understood).toEqual({ kind: "romantic (affair)" });
    expect(ids(r)).toEqual(["ada-ben2-affair"]);
    expect(r.related).toBeUndefined();
    expect(r.summary).toBe("1 relationship is recorded as romantic (affair).");
  });

  test("and, apart from those, the ones another kind's description puts in those terms", () => {
    // Fay killed Ben: a killer record. Ada's marriage "until Ben's death" is a spouse
    // record that someone asking for the murders would still want to see.
    const r = listRelationships(kg, { kind: "murders" });
    expect(ids(r)).toEqual(["fay-ben-killer"]);
    expect(related(r)).toEqual(["ada-ben-spouse"]);
    expect(r.summary).toBe("1 relationship is recorded as antagonistic (killer); 1 more is recorded as another kind but described in those terms.");
    expect(r.highlight.edges.sort()).toEqual(["ada-ben-spouse", "fay-ben-killer"]);
    const text = renderResult(r, kg);
    expect(text.indexOf("Fay Brook (killer) → Ben Vale")).toBeLessThan(text.indexOf("Recorded as another kind, but described in those terms:"));
    expect(text.indexOf("Recorded as another kind")).toBeLessThan(text.indexOf("Ada Vale ↔ Ben Vale"));
  });

  test("a season narrows both parts", () => {
    expect(ids(listRelationships(kg, { kind: "married", season: 1 }))).toEqual(["ada-ben-spouse"]);
    const none = listRelationships(kg, { kind: "murders", season: 3 });
    expect([ids(none), related(none)]).toEqual([[], []]);
    expect(none.summary).toBe("No relationships are recorded as antagonistic (killer) in season 3.");
  });

  test("a season alone lists everything active in it, in the order of the show", () => {
    const r = listRelationships(kg, { season: 3 });
    // By the season each began; within one, the better-connected pair first.
    expect(ids(r)).toEqual(["ada-dee-friend", "ada-cal-parent", "ada-ben2-affair", "fay-gus-employer"]);
    expect(r.summary).toBe("4 relationships are active in season 3.");
  });

  test("a word for one end of a kind means the whole kind here", () => {
    expect(listRelationships(kg, { kind: "victims" }).understood.kind).toBe("antagonistic (killer)");
    expect(ids(listRelationships(kg, { kind: "bosses" }))).toEqual(["fay-gus-employer"]);
  });

  test("nothing to go on, or a kind that is not one", () => {
    expect(listRelationships(kg, {}).ok).toBe(false);
    const r = listRelationships(kg, { kind: "zeppelins" });
    expect([r.ok, r.misread]).toEqual([false, ["kind"]]);
  });

  test("the text lists the whole set, the later ones in short lines", () => {
    const many = buildGraph({
      characters: Array.from({ length: 81 }, (_, i) => ({ id: `p${i}`, name: `Person ${i}`, seasons: [1], group: "neighbor" })),
      relationships: Array.from({ length: 80 }, (_, i) => ({
        id: `r${i}`, source: `p${i}`, target: `p${i + 1}`, type: "romantic", kind: "affair", seasons: [1], description: `Affair number ${i}.`, status: "verified",
        evidence: [{ episode: "S01E01", source: "fandom", section: "Act I", quote: `Quote for affair ${i}.` }],
      })),
    });
    const text = renderResult(listRelationships(many, { kind: "affairs" }));
    for (let i = 0; i < 80; i++) expect(text).toContain(`(id: r${i})`);
    expect(text.split("\n").filter((l) => l.includes("evidence:")).length).toBe(8);
    expect(text).not.toContain("more not listed");
    expect(text.length).toBeLessThan(9000);
  });
});

describe("search_story", () => {
  test("matches descriptions and evidence quotes, with stemming", () => {
    expect(ids(searchStory(kg, { text: "poisoning" }))).toEqual(["fay-ben-killer"]);
    expect(ids(searchStory(kg, { text: "block party" }))).toEqual(["ada-ben-spouse"]);
  });

  test("synonyms: murder finds a killing", () => {
    expect(ids(searchStory(kg, { text: "who murdered Ben" }))[0]).toBe("fay-ben-killer");
  });

  test("season filter and no hits", () => {
    expect(ids(searchStory(kg, { text: "poison", season: 1 }))).toEqual([]);
    expect(searchStory(kg, { text: "zeppelin" }).relationships).toEqual([]);
    expect(searchStory(kg, {}).ok).toBe(false);
  });

  describe("how many matched, and asking for more", () => {
    // Twenty relationships mention the fire: three in their description, the rest only in
    // a quoted passage, so the three rank first.
    const fires = buildGraph({
      characters: Array.from({ length: 21 }, (_, i) => ({ id: `p${i}`, name: `Person ${i}`, seasons: [1], group: "neighbor" })),
      relationships: Array.from({ length: 20 }, (_, i) => ({
        id: `r${i}`, source: `p${i}`, target: `p${i + 1}`, type: "neighbor", kind: "neighbor", seasons: [i < 10 ? 1 : 2], status: "verified",
        description: i < 3 ? "They set the fire, and the fire spread to the next house after the fire." : "Neighbours on the lane who wave to each other over the hedge on most mornings.",
        evidence: [{ episode: "S01E01", source: "fandom", section: "Act I", quote: i < 3 ? "The fire." : "They watched the fire from across the street with everybody else on the lane that night." }],
      })),
    });

    test("without a limit: the best matches, and the count of all that matched", () => {
      const r = searchStory(fires, { text: "fire" });
      expect(ids(r).length).toBe(8);
      expect(ids(r).slice(0, 3)).toEqual(["r0", "r1", "r2"]);
      expect(r.total).toBe(20);
      expect(r.summary).toBe('Showing the best 8 of 20 relationships that mention "fire". Give a limit of 20 to see them all.');
      expect(r.understood.limit).toBeUndefined();
    });

    test("with a limit: that many, from everything that matched", () => {
      const r = searchStory(fires, { text: "fire", limit: 12 });
      expect(ids(r).length).toBe(12);
      expect(ids(r).slice(0, 3)).toEqual(["r0", "r1", "r2"]);
      expect(r.summary).toBe('Showing the best 12 of 20 relationships that mention "fire". Give a limit of 20 to see them all.');
      const all = searchStory(fires, { text: "fire", limit: 20 });
      expect(ids(all).length).toBe(20);
      expect(all.summary).toBe('20 relationships mention "fire", best match first.');
      expect(all.highlight.edges.length).toBe(20);
    });

    test("the limit as digits or as the word all; the total follows the season", () => {
      expect(ids(searchStory(fires, { text: "fire", limit: "5" })).length).toBe(5);
      const all = searchStory(fires, { text: "fire", limit: "all", season: 2 });
      expect([ids(all).length, all.total, all.understood.limit]).toEqual([10, 10, 10]);
    });

    test("a limit that is not a count is said to be ignored", () => {
      const r = searchStory(fires, { text: "fire", limit: "lots" });
      expect([r.misread, ids(r).length, r.total]).toEqual([["limit"], 8, 20]);
      expect(r.notes[0]).toContain("Limit");
      expect(searchStory(fires, { text: "fire", limit: 0 }).misread).toEqual(["limit"]);
    });

    test("nothing is hidden when everything matched is shown", () => {
      const r = searchStory(kg, { text: "poisoning" });
      expect([r.total, r.summary]).toEqual([1, '1 relationship mentions "poisoning", best match first.']);
    });

    test("the text for an agent lists every one it asked for", () => {
      const text = renderResult(searchStory(fires, { text: "fire", limit: 20 }));
      for (let i = 0; i < 20; i++) expect(text).toContain(`(id: r${i})`);
      expect(text).not.toContain("more not listed");
    });
  });
});

describe("callTool and rendering", () => {
  test("unknown tool is a result, not a throw", () => {
    const r = callTool(kg, { name: "delete_everything", arguments: {} });
    expect(r.ok).toBe(false);
    expect(r.notes[0]).toContain("relationships_of");
  });

  test("text carries the quote, its source and the status", () => {
    const text = renderResult(relationshipsOf(kg, { character: "Ada" }), kg);
    expect(text).toContain("Ada Vale has 4 relationships.");
    expect(text).toContain('evidence: S01E01, fandom, Act I: "Ada and her husband Ben host the block party." (shows: They are married in season 1.)');
    expect(text).toContain("[family/spouse, S1-2]");
    expect(text).toContain("status: partial");
    expect(text).toContain("UNVERIFIED: no evidence on record.");
  });

  test("a directed kind names its source and points at its target", () => {
    const text = renderResult(relationshipsOf(kg, { character: "Ben Vale" }), kg);
    expect(text).toContain("- Fay Brook (killer) → Ben Vale [antagonistic/killer, S2]");
    expect(text).toContain("- Ada Vale ↔ Ben Vale [family/spouse, S1-2]");
    expect(renderResult(relationshipsOf(kg, { character: "Cal" }), kg)).toContain("- Ada Vale (parent) → Cal Vale [family/parent, S1-3]");
  });

  test("the more relationships match, the less of each one's evidence is quoted", () => {
    // One character tied to n others, each tie with five citations.
    const crowd = (n: number) => buildGraph({
      characters: [{ id: "hub", name: "Hub", seasons: [1], group: "housewife" }, ...Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Person ${i}`, seasons: [1], group: "neighbor" }))],
      relationships: Array.from({ length: n }, (_, i) => ({
        id: `hub-p${i}`, source: "hub", target: `p${i}`, type: i % 2 ? "neighbor" : "family", kind: i % 2 ? "friend" : "other-family", seasons: [1],
        description: `Tie number ${i}.`, status: "verified",
        evidence: Array.from({ length: 5 }, (_, j) => ({ episode: `S01E0${j + 1}`, source: "fandom", section: "Act I", quote: `Quote ${j} of tie ${i}, long enough to cost something when repeated.` })),
      })),
    });
    const text = (n: number) => renderResult(relationshipsOf(crowd(n), { character: "Hub" }));
    const quotes = (s: string) => s.split("\n").filter((l) => l.includes("evidence:")).length;
    expect(quotes(text(2))).toBe(6);
    expect(quotes(text(5))).toBe(10);
    expect(quotes(text(10))).toBe(10);
    const big = text(70);
    expect(quotes(big)).toBe(8);
    expect(big.split("\n").filter((l) => l.startsWith("- ")).length).toBe(30);
    expect(big).toContain("… and 40 more not listed (");
    expect(big).toContain("Ask again with a kind");
    expect(big.length).toBeLessThan(6000);
  });

  test("on the real graph a well-connected character still gives a short answer", () => {
    const real = loadFromDisk();
    const busiest = [...real.characters].sort((a, b) => (real.edgesOf.get(b.id)?.length ?? 0) - (real.edgesOf.get(a.id)?.length ?? 0))[0]!;
    expect(renderResult(callTool(real, { name: "relationships_of", arguments: { character: busiest.id } }), real).length).toBeLessThan(12000);
    if (real.relationships.every((r) => r.evidence.every((e) => e.auto))) {
      expect(renderResult(callTool(real, { name: "connection_between", arguments: { first: "Susan", second: "Lynette" } }), real)).toContain("UNVERIFIED");
    }
  });
});

describe("vocabulary", () => {
  test("seasons", () => {
    expect(toSeason(3)).toBe(3);
    expect(toSeason("season 3")).toBe(3);
    expect(toSeason("six")).toBe(6);
    expect(toSeason("the final season")).toBe(8);
    expect(toSeason("soon")).toBeUndefined();
    expect(seasonRange([1, 2, 3, 5, 7, 8])).toBe("S1-3, S5, S7-8");
  });

  test("kinds: null for no particular kind, undefined for unrecognised", () => {
    expect(toKind("relationships")).toBeNull();
    expect(toKind(undefined)).toBeNull();
    expect(toKind("zorblax")).toBeUndefined();
    expect(toKind("ex-husband")?.kinds).toEqual(["ex-spouse"]);
    expect(toKind("ex-wives")?.kinds).toEqual(["ex-spouse"]);
    expect(toKind("ex-spouses")?.label).toBe("family (ex-spouse)");
    expect(toKind("worked for")?.type).toBe("employment");
  });

  test("words joined by or, and or a comma are alternatives with one filter between them", () => {
    // roles of one kind: the role that holds them both, or the kind
    expect(toKind("sons or daughters")?.label).toBe("family (children)");
    expect(toKind("mothers and fathers")?.label).toBe("family (parents)");
    expect(toKind("husband or wife")?.label).toBe("family (spouse)");
    expect(toKind("husband or wife")?.role).toBeUndefined();
    expect(toKind("brothers, sisters")?.label).toBe("family (sibling)");
    expect(toKind("mother or son")?.side).toBeUndefined();
    expect(toKind("kids, step-kids")?.label).toBe("family (children)");
    // kinds of one type: both
    expect(toKind("dated or had an affair")?.kinds?.slice().sort()).toEqual(["affair", "dating"]);
    expect(toKind("dated or had an affair")?.label).toBe("romantic (dating or affair)");
    expect(toKind("spouses or ex-spouses")?.kinds?.slice().sort()).toEqual(["ex-spouse", "spouse"]);
    // one of them is the whole type
    expect(toKind("romantic or dating")?.label).toBe("romantic");
    // a describing word before the first is meant for each
    expect(toKind("former husbands or wives")?.label).toBe("family (ex-spouse)");
    // the same thing twice, and a word that is no kind
    expect(toKind("affairs and flings")?.kinds).toEqual(["affair"]);
    expect(toKind("friends or whatever")?.kinds).toEqual(["friend"]);
    // no one filter: different types, or one end of a kind with another kind
    expect(toKind("friends or enemies")).toBeUndefined();
    expect(toKind("husband or kids")).toBeUndefined();
    // the label of such a filter reads back, and a kind's own label is not taken apart
    expect(toKind(toKind("dated or had an affair")!.label)?.kinds?.slice().sort()).toEqual(["affair", "dating"]);
    expect(toKind("friends and neighbors")?.label).toBe("friends and neighbors");
    expect(toKind("family (aunts, uncles and cousins)")?.label).toBe("family (aunts, uncles and cousins)");
  });

  test("rivals are a kind of their own, and enemies the whole type", () => {
    expect(toKind("rivals")?.kinds).toEqual(["rival"]);
    expect(toKind("rivalries")?.label).toBe("antagonistic (rival)");
    expect(toKind("enemies")?.kinds).toBeUndefined();
    expect(toKind("enemies")?.label).toBe("antagonistic");
  });

  test("words for two different kinds in one phrase are not read as either", () => {
    expect(toKind("sister friends")).toBeUndefined();
    expect(toKind("killer husband")).toBeUndefined();
    // the two ends of one kind
    expect(toKind("son parents")).toBeUndefined();
    // a word for a whole type only describes
    expect(toKind("family friend")?.kinds).toEqual(["friend"]);
    expect(toKind("work friend")?.kinds).toEqual(["friend"]);
    // a kind with the kind it records as ended is the ended one, in either order
    expect(toKind("ex husband")?.kinds).toEqual(["ex-spouse"]);
    expect(toKind("divorced spouses")?.kinds).toEqual(["ex-spouse"]);
    // one kind in two words, and a role with its kind
    expect(toKind("murder victims")?.label).toBe("antagonistic (victims)");
    expect(toKind("adopted son")?.label).toBe("family (son)");
    expect(toKind("husband married")?.label).toBe("family (husband)");
  });

  test("a word that takes its kind from the kind word before it", () => {
    expect(toKind("affair partners")?.kinds).toEqual(["affair"]);
    expect(toKind("dating partner")?.kinds).toEqual(["dating"]);
    expect(toKind("romantic partners")?.label).toBe("romantic");
    expect(toKind("business partners")?.kinds).toEqual(["coworker"]);
    // Alone, and after a word that is no kind word, it does not say which kind, and the
    // tool says what it could be.
    expect(toKind("partners")).toBeUndefined();
    expect(toKind("her partners")).toBeUndefined();
    const r = relationshipsOf(kg, { character: "Ada", kind: "partners" });
    expect(r.misread).toEqual(["kind"]);
    expect(r.notes.join(" ")).toContain('"business partners" is employment (coworker)');
    expect(r.notes.join(" ")).toContain("romantic");
  });

  test("what sort of word a kind word is: one that names people, an -ed or -ing form", () => {
    for (const w of ["husband", "boss", "enemy", "killers", "rivals", "siblings", "ex-wives"]) expect([w, namesPeople(w)]).toEqual([w, true]);
    for (const w of ["adopted", "business", "dating", "married", "murder", "ex"]) expect([w, namesPeople(w)]).toEqual([w, false]);
    // The plural of an -ing word is that word: "killings" is "killing", which is "kill".
    expect(stem("killings")).toBe(stem("kill"));
    expect(stem("meetings")).toBe(stem("meet"));
    expect(stem("things")).toBe("thing");
    expect(toKind("killings")?.kinds).toEqual(["killer"]);
    expect(namesPeople("killings")).toBe(false);
    // A word in -s that also has an -ed or -ing form listed is a verb, not a plural.
    for (const w of ["kills", "dates", "works", "hires", "marries"]) expect([w, namesPeople(w)]).toEqual([w, false]);
    for (const w of ["married", "dating", "killed", "worked", "divorced"]) expect([w, inflected(w)]).toEqual([w, true]);
    // Nothing plainer is listed for these, so they are words of their own.
    for (const w of ["sibling", "wedding", "adopted", "husband"]) expect([w, inflected(w)]).toEqual([w, false]);
  });
});

// Facts that will hold whatever the review changes.
describe("the real graph", () => {
  const real = loadFromDisk();
  test("loads without problems", () => {
    expect(real.problems).toEqual([]);
    expect(real.characters.length).toBeGreaterThan(100);
  });
  test("Gabrielle and Carlos are connected", () => {
    const r = connectionBetween(real, { first: "Gaby", second: "Carlos" });
    expect(r.understood).toEqual({ first: "Gabrielle Solis", second: "Carlos Solis" });
    expect(r.relationships.length).toBeGreaterThan(0);
  });
  test("the four housewives are listed", () => {
    const names = listCharacters(real, { group: "housewives" }).characters.map((c) => c.name);
    for (const n of ["Susan Mayer", "Lynette Scavo", "Bree Van de Kamp", "Gabrielle Solis"]) expect(names).toContain(n);
  });
});
