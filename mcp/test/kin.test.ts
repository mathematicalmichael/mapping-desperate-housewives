// Siblings, grandparents and in-laws are not stored as relationships: they follow from the
// parent and spouse records, and the tools work them out. An invented family:
//
//   Nan ── parent of ──> Ada ══ married (S1-2) ══ Ben
//                         │ Ada and Ben are parents of Cal and Dot;
//                         │ Ben is Eve's father and Ada her stepmother; Ada is Rex's stepmother
//   Cal ══ married (S2-3) ══ Flo <── parent of ── Gil;  Flo and Hal are siblings on record
//
// On record as well: Cal and Dot as siblings, Nan and Cal as grandmother and grandson.

import { describe, expect, test } from "bun:test";
import { buildGraph, connectionBetween, relationshipsOf, renderResult, routeByRules } from "../src/core/index.ts";

const person = (id: string, name: string, group = "family") => ({ id, name, seasons: [1, 2, 3], group });
const parent = (p: string, c: string, description: string) => ({
  id: `${p}-${c}-parent`, source: p, target: c, type: "family", kind: "parent", seasons: [1, 2, 3], description, status: "verified",
  evidence: [{ episode: "S01E01", source: "fandom", section: "Act I", quote: `A line about ${p} and ${c}.` }],
});

const kg = buildGraph({
  characters: [
    person("nan", "Nan Vale"), person("ada", "Ada Vale", "housewife"), person("ben", "Ben Vale", "spouse"),
    person("cal", "Cal Vale", "child"), person("dot", "Dot Vale", "child"), person("eve", "Eve Vale", "child"), person("rex", "Rex Roe", "child"),
    person("flo", "Flo Marsh"), person("gil", "Gil Marsh"), { ...person("hal", "Hal Marsh"), seasons: [3] }, person("ivy", "Ivy Lone", "outsider"),
  ],
  relationships: [
    parent("nan", "ada", "Mother and daughter."),
    parent("ada", "cal", "Mother and son."), parent("ben", "cal", "Father and son."),
    parent("ada", "dot", "Mother and daughter."), parent("ben", "dot", "Father and daughter."),
    parent("ben", "eve", "Father and daughter, from his first marriage."), parent("ada", "eve", "Stepmother and stepdaughter."),
    parent("ada", "rex", "Stepmother and stepson; Rex is her first husband's boy."),
    parent("gil", "flo", "Father and daughter."),
    { id: "ada-ben-spouse", source: "ada", target: "ben", type: "family", kind: "spouse", seasons: [1, 2], description: "Married.", status: "verified", evidence: [] },
    { id: "cal-flo-spouse", source: "cal", target: "flo", type: "family", kind: "spouse", seasons: [2, 3], description: "Married in season 2.", status: "verified", evidence: [] },
    { id: "flo-hal-sibling", source: "flo", target: "hal", type: "family", kind: "sibling", seasons: [3], description: "Sister and brother.", status: "verified", evidence: [] },
    { id: "cal-dot-sibling", source: "cal", target: "dot", type: "family", kind: "sibling", seasons: [1, 2, 3], description: "Brother and sister, always at odds.", status: "verified", evidence: [] },
    { id: "nan-cal-grand", source: "nan", target: "cal", type: "family", kind: "other-family", seasons: [1], description: "Grandmother and grandson; Nan spoils him.", status: "verified", evidence: [] },
    { id: "ada-ivy-friend", source: "ada", target: "ivy", type: "neighbor", kind: "friend", seasons: [1], description: "Friends.", status: "verified", evidence: [] },
  ],
});

const ids = (r: { relationships: { id: string }[] }) => r.relationships.map((x) => x.id);
const inferred = (r: { inferred?: { other: { id: string }; label: string }[] }) => (r.inferred ?? []).map((i) => `${i.other.id}: ${i.label}`);

describe("siblings", () => {
  test("a recorded sibling is reported as recorded; the rest follow from shared parents", () => {
    const r = relationshipsOf(kg, { character: "Cal", kind: "siblings" });
    expect(ids(r)).toEqual(["cal-dot-sibling"]);
    // Eve shares Ben (her father) with Cal, and Cal's mother is on record as Eve's
    // stepmother, so they are half-siblings. Rex shares only Ada, who is his stepmother.
    expect(inferred(r)).toEqual(["eve: half-sibling", "rex: step-sibling"]);
    expect(r.summary).toBe("Cal Vale has 3 family (sibling) relationships: 1 on record, 2 inferred from other relationships.");
  });

  test("an inferred tie names the records it rests on, and they come with it", () => {
    const r = relationshipsOf(kg, { character: "Dot", kind: "sister" });
    const eve = r.inferred!.find((i) => i.other.id === "eve")!;
    expect(eve.via).toEqual(["ada-dot-parent", "ada-eve-parent", "ben-dot-parent", "ben-eve-parent"]);
    expect(eve.basis).toBe("Dot Vale and Eve Vale have 2 parents in common on record: Ada Vale (parent of Dot Vale, step-parent of Eve Vale) and Ben Vale.");
    expect(r.support!.map((s) => s.id)).toEqual(expect.arrayContaining(eve.via));
    expect(r.highlight.edges).toEqual(expect.arrayContaining(eve.via));
    expect(r.highlight.nodes).toEqual(expect.arrayContaining(["dot", "eve", "rex", "ada", "ben"]));
    const text = renderResult(r, kg);
    expect(text).toContain("- Eve Vale is Dot Vale's half-sibling, inferred: Dot Vale and Eve Vale have 2 parents in common on record");
    expect(text).toContain("(from: ada-dot-parent, ada-eve-parent, ben-dot-parent, ben-eve-parent)");
    expect(text).toContain("- Ben Vale (parent) → Eve Vale [family/parent, S1-3]");
  });

  test("half-siblings only where the records rule out a second shared parent", () => {
    const family = (...edges: [string, string][]) => buildGraph({
      characters: ["pa", "ma", "mo", "kit", "lou"].map((id) => person(id, id)),
      relationships: edges.map(([p, c]) => parent(p, c, "Parent and child.")),
    });
    const label = (kg: ReturnType<typeof family>) => relationshipsOf(kg, { character: "kit", kind: "siblings" }).inferred?.map((i) => i.label);
    // Each has a second parent the other does not.
    expect(label(family(["pa", "kit"], ["ma", "kit"], ["pa", "lou"], ["mo", "lou"]))).toEqual(["half-sibling"]);
    // Both parents in common.
    expect(label(family(["pa", "kit"], ["ma", "kit"], ["pa", "lou"], ["ma", "lou"]))).toEqual(["sibling"]);
    // One parent in common and no second parent on record for one of them: it may only be missing.
    expect(label(family(["pa", "kit"], ["ma", "kit"], ["pa", "lou"]))).toEqual(["sibling"]);
    expect(label(family(["pa", "kit"], ["pa", "lou"]))).toEqual(["sibling"]);
  });

  test("someone with no recorded parents has no inferred siblings", () => {
    const r = relationshipsOf(kg, { character: "Hal", kind: "siblings" });
    expect(ids(r)).toEqual(["flo-hal-sibling"]);
    expect(r.inferred).toBeUndefined();
  });
});

describe("grandparents and grandchildren", () => {
  test("a parent's parent, where no relationship records it", () => {
    const r = relationshipsOf(kg, { character: "Dot", kind: "grandmother" });
    expect(ids(r)).toEqual([]);
    expect(inferred(r)).toEqual(["nan: grandparent"]);
    expect(r.inferred![0]!.basis).toBe("Nan Vale is on record as parent of Ada Vale, who is on record as parent of Dot Vale.");
    expect(r.summary).toBe("Dot Vale has 1 family (grandparents) relationship, none on record: it is inferred from other relationships.");
  });

  test("the recorded tie wins and is read the right way round", () => {
    expect(ids(relationshipsOf(kg, { character: "Cal", kind: "grandparents" }))).toEqual(["nan-cal-grand"]);
    expect(relationshipsOf(kg, { character: "Cal", kind: "grandparents" }).inferred).toBeUndefined();
    // Cal is the grandson in that record, so it is not one of his grandchildren.
    expect(ids(relationshipsOf(kg, { character: "Cal", kind: "grandkids" }))).toEqual([]);
    const nan = relationshipsOf(kg, { character: "Nan", kind: "grandchildren" });
    expect(ids(nan)).toEqual(["nan-cal-grand"]);
    expect(inferred(nan)).toEqual(["dot: grandchild", "eve: step-grandchild", "rex: step-grandchild"]);
  });
});

describe("in-laws", () => {
  test("a spouse's parents and siblings, for the seasons of the marriage", () => {
    const r = relationshipsOf(kg, { character: "Flo", kind: "in-laws" });
    expect(inferred(r)).toEqual(["ada: parent-in-law", "ben: parent-in-law", "dot: sibling-in-law", "eve: sibling-in-law", "rex: sibling-in-law"]);
    expect(r.inferred![0]!.seasons).toEqual([2, 3]);
    expect(r.inferred![0]!.via).toEqual(["cal-flo-spouse", "ada-cal-parent"]);
    // Cal and Flo are not married in season 1.
    expect(relationshipsOf(kg, { character: "Flo", kind: "in-laws", season: 1 }).inferred).toBeUndefined();
  });

  test("from the other side: a child's spouse, a sibling's spouse", () => {
    expect(inferred(relationshipsOf(kg, { character: "Gil", kind: "in-law" }))).toEqual(["cal: child-in-law"]);
    expect(inferred(relationshipsOf(kg, { character: "Hal", kind: "brother-in-law" }))).toEqual(["cal: sibling-in-law"]);
    expect(inferred(relationshipsOf(kg, { character: "Ada", kind: "daughter-in-law" }))).toEqual(["flo: child-in-law"]);
  });

  test("the question is read as asking for in-laws", () => {
    expect(routeByRules(kg, "who is Flo's mother-in-law")).toEqual([{ name: "relationships_of", arguments: { character: "Flo Marsh", kind: "in-law" } }]);
    expect(routeByRules(kg, "Cal's in-laws in season 3")).toEqual([{ name: "relationships_of", arguments: { character: "Cal Vale", kind: "in-law", season: 3 } }]);
  });
});

describe("two people", () => {
  test("with nothing recorded between them, the inferred tie is the answer", () => {
    const r = connectionBetween(kg, { first: "Dot", second: "Nan" });
    expect(r.summary).toBe("Dot Vale and Nan Vale have no relationship recorded between them. It follows from other relationships that Nan Vale is Dot Vale's grandparent.");
    expect(ids(r)).toEqual([]);
    expect(r.support!.map((s) => s.id)).toEqual(["nan-ada-parent", "ada-dot-parent"]);
    expect(r.paths).toBeUndefined();
  });

  test("a recorded relationship is not repeated as an inferred one", () => {
    const r = connectionBetween(kg, { first: "Cal", second: "Dot" });
    expect(ids(r)).toEqual(["cal-dot-sibling"]);
    expect(r.inferred).toBeUndefined();
  });

  test("unrelated people still get the shortest path", () => {
    const r = connectionBetween(kg, { first: "Ivy", second: "Cal" });
    expect(r.inferred).toBeUndefined();
    expect(r.paths).toEqual([["ada-ivy-friend", "ada-cal-parent"]]);
  });
});

describe("a parent, a step-parent", () => {
  test("the plain parent comes first and the step-parent is named as one", () => {
    const r = relationshipsOf(kg, { character: "Eve", kind: "parents" });
    expect(ids(r)).toEqual(["ben-eve-parent", "ada-eve-parent"]);
    expect(r.notes).toContain("Ada Vale is Eve Vale's step-parent, going by the description.");
    const mom = relationshipsOf(kg, { character: "Eve", kind: "mom" });
    expect(ids(mom)).toEqual(["ada-eve-parent"]);
    expect(mom.notes).toContain("Ada Vale is Eve Vale's stepmother, going by the description.");
  });
});

describe("data that states no kinds", () => {
  test("nothing is inferred from it", () => {
    const legacy = buildGraph({
      characters: [person("jo", "Jo"), person("kim", "Kim"), person("lee", "Lee")],
      relationships: [
        { id: "jo-kim", source: "jo", target: "kim", type: "family", seasons: [1], description: "Mother and daughter." },
        { id: "jo-lee", source: "jo", target: "lee", type: "family", seasons: [1], description: "Mother and son." },
      ],
    });
    expect(relationshipsOf(legacy, { character: "Kim", kind: "siblings" }).inferred).toBeUndefined();
  });
});
