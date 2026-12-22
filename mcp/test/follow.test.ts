import { describe, expect, test } from "bun:test";
import { buildGraph, followRelationships, ownerPhrasesTurned, particlesJoined, relationshipsOf, renderResult, routeByRules, RULES, seasonsInText, toKind, toSeasons, toShow } from "../src/core/index.ts";
import type { Result } from "../src/core/index.ts";
import { loadFromDisk } from "../src/node/disk.ts";
import { fixture, RAW } from "./fixture.ts";

const kg = fixture();
const follow = (args: Record<string, unknown>) => followRelationships(kg, args);

describe("a verb and its particle with the object between them are written in the schema's order", () => {
  test.each([
    ["who bumped them off", "who bumped off them"],
    ["Who is bumping any of them off?", "Who is bumping off any of them?"],
    ["who bumped Ben Vale off", "who bumped off Ben Vale"],
    ["Fay bumps him off in season 2", "Fay bumps off him in season 2"],
    // Not a noun phrase between, which is not told by its form, and not across a comma.
    ["who bumped her husband off", "who bumped her husband off"],
    ["who bumped into them, off the record", "who bumped into them, off the record"],
    ["who bumped off Ben Vale", "who bumped off Ben Vale"],
  ])("%s", (typed, joined) => {
    expect(particlesJoined(typed)).toBe(joined);
  });
});

describe("a verb phrase that ends in \"the ... of\" is written in the schema's order", () => {
  test.each([
    ["who took Ben Vale's life", "who took the life of Ben Vale"],
    ["Who took any of their lives?", "Who took the life of any of them?"],
    ["who took her first husband's life", "who took the life of her first husband"],
    ["who took the lives of her friends", "who took the life of her friends"],
    ["who is taking whose life", "who is taking the life of whom"],
    ["whose life did Fay take", "whom did Fay take the life of"],
    ["someone whose life was taken by Fay", "someone who was taken the life of by Fay"],
    ["the kids' lives were taken by whom", "the kids were taken the life of by whom"],
    ["which people had their lives taken by Fay", "which people were taken the life of by Fay"],
    // A regular verb's past is not listed in the schema (a phrase is listed once for a stem) and is a form of it all the same.
    ["whose death did Fay cause", "whom did Fay cause the death of"],
    ["someone whose death was caused by Fay", "someone who was caused the death of by Fay"],
    ["who caused the deaths of her friends", "who caused the death of her friends"],
    ["who caused Ben Vale's death", "who caused the death of Ben Vale"],
    // Not the verb with another object, not another noun, and not a role's phrase.
    ["who took a long look at Ben Vale's life", "who took a long look at Ben Vale's life"],
    ["who took Ben Vale's car", "who took Ben Vale's car"],
    ["who is on Fay's payroll", "who is on Fay's payroll"],
    ["at whose hands did Ben perish", "at whose hands did Ben perish"],
  ])("%s", (typed, turned) => {
    expect(ownerPhrasesTurned(typed)).toBe(turned);
  });
});

describe("several seasons", () => {
  test.each([
    [3, [3]],
    ["3", [3]],
    ["season 3", [3]],
    ["the first four seasons", [1, 2, 3, 4]],
    ["seasons 1 to 4", [1, 2, 3, 4]],
    ["seasons 2 and 3", [2, 3]],
    ["the last two seasons", [7, 8]],
    ["after season 5", [6, 7, 8]],
    ["before season 3", [1, 2]],
    ["from season 6 on", [6, 7, 8]],
    ["from season 6", [6]],
    ["from the sixth season", [6]],
    ["from season 6 onward", [6, 7, 8]],
    ["since season 6", [6, 7, 8]],
    ["through season 3", [1, 2, 3]],
    ["s1-4", [1, 2, 3, 4]],
    ["s2 and s5", [2, 5]],
    ["1-3, 5", [1, 2, 3, 5]],
    // "or" between two seasons is both, and after the singular a number in words is a
    // season where the phrase ends
    ["season four or five", [4, 5]],
    ["season three and four", [3, 4]],
    ["season 3 or 4", [3, 4]],
    ["up to and including season 6", [1, 2, 3, 4, 5, 6]],
    // a word after the season that makes a range of it
    ["season 2 or later", [2, 3, 4, 5, 6, 7, 8]],
    ["season six or later", [6, 7, 8]],
    ["the seventh season or later", [7, 8]],
    ["the sixth season onward", [6, 7, 8]],
    ["season 7 on", [7, 8]],
    ["season 2 or earlier", [1, 2]],
    ["season 6 through the end", [6, 7, 8]],
    // a word before it, and a season said by its place
    ["prior to season 3", [1, 2]],
    ["after the sixth season", [7, 8]],
    ["before the third season", [1, 2]],
    ["from the seventh season onward", [7, 8]],
    ["no later than season 2", [1, 2]],
    // seasons said by their place and joined
    ["the second and seventh seasons", [2, 7]],
    ["the first or the eighth season", [1, 8]],
    ["the first, second or fourth season", [1, 2, 4]],
    ["the third season or the eighth", [3, 8]],
    ["between the second and fourth seasons", [2, 3, 4]],
    ["the first through third seasons", [1, 2, 3]],
    ["from the sixth season to the eighth", [6, 7, 8]],
    // a range whose end comes a few words on
    ["season 5 through the end of the run in season 7", [5, 6, 7]],
    ["from season 2 all the way to season 4", [2, 3, 4]],
    // a count of seasons, and then which
    ["two seasons, 1 and 6", [1, 6]],
    ["the last two seasons, 7 and 8", [7, 8]],
    // a season left out
    ["except season 2", [1, 3, 4, 5, 6, 7, 8]],
    ["all but the last season", [1, 2, 3, 4, 5, 6, 7]],
    ["seasons 1 to 4 except season 2", [1, 3, 4]],
  ])("%p", (said, set) => {
    expect(toSeasons(said)).toEqual(set);
  });

  test("season phrases in a question: where the sentence goes on, and what names no season", () => {
    const read = (q: string) => seasonsInText(q).seasons;
    // "on" makes a range only where the sentence ends.
    expect(read("who was Ada seeing in season 2 on?")).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(read("who lived in season 2 on the corner")).toEqual([2]);
    expect(read("season 2 on who was Ada seeing")).toEqual([2, 3, 4, 5, 6, 7, 8]);
    // "that season" is one season, the one the phrase names.
    expect(read("I'm up to season 3 now, so who was Ada seeing that season")).toEqual([3]);
    expect(read("who had Ada married up to season 3")).toEqual([1, 2, 3]);
    // No season in particular.
    expect(read("who are the villains, taking every season into account")).toBeUndefined();
    expect(routeByRules(kg, "villains in any season")).toEqual([{ name: "list_characters", arguments: { group: "villains" } }]);
    expect(relationshipsOf(kg, { character: "Ada", season: "every season" }).misread).toEqual([]);
    // "the first two husbands" is not about seasons.
    expect(read("who were Ada's first two husbands")).toBeUndefined();
  });

  test("a range word or a leaving-out word beside a phrase read without it is said, not dropped", () => {
    for (const q of ["ada's friends in season 2 through the middle of the show", "ada's friends in every season except the last"]) {
      const [call] = routeByRules(kg, q);
      expect(relationshipsOf(kg, call!.arguments).misread).toContain("season");
    }
  });

  test("a list after the singular or after \"from\", a range said after \"and\", and a count of all the seasons", () => {
    const read = (q: string) => seasonsInText(q).seasons;
    // After the singular, numbers in words are a list where the phrase ends.
    expect(read("list the kids in season one, two or three.")).toEqual([1, 2, 3]);
    expect(read("the kids in season two and three people are married")).toEqual([2]);
    // "from" before a list is "in"; before one season with nothing after, that season.
    expect(read("every married pair from season 5, 6 or 7")).toEqual([5, 6, 7]);
    expect(read("the villains from season 3")).toEqual([3]);
    // The range said after the season.
    expect(read("Season 4 and everything after it: list the villains")).toEqual([4, 5, 6, 7, 8]);
    expect(read("the villains from season 4 and after")).toEqual([4, 5, 6, 7, 8]);
    expect(read("the villains from season 3 or earlier")).toEqual([1, 2, 3]);
    expect(read("who married after season 5 and before season 8")).toEqual(read("who married before season 8 and after season 5"));
    // "all the season 2 ..." is season 2; "all the seasons" is none in particular.
    expect(read("show me all the season 2 affairs")).toEqual([2]);
    expect(read("show me the affairs of all the seasons")).toBeUndefined();
    // The count of the seasons there are names them all, and is no unread count.
    for (const q of ["who married over the eight seasons", "who married in all eight seasons", "who married across all 8 seasons"]) {
      expect(read(q)).toBeUndefined();
      expect(seasonsInText(q).unread).toBe("");
    }
    expect(routeByRules(kg, "which kids were married over the eight seasons")[0]!.arguments.seasons).toBeUndefined();
    expect(seasonsInText("who married in two seasons").seasons).toBeUndefined();
  });

  test("a count of seasons that names none is not a season: it is said, not read as a number", () => {
    // "two seasons" counts them; only a phrase such as "the last two seasons" says which.
    for (const said of ["two season", "two seasons", "2 seasons", "four season who", "three seasons in all"]) {
      expect(toSeasons(said)).toBeUndefined();
      const r = follow({ start: "Ada", steps: "kids", seasons: said });
      expect(r.misread).toEqual(["seasons"]);
      expect(relationshipsOf(kg, { character: "Ada", season: said }).misread).toContain("season");
    }
    // The number alone, the number after the name, and a count from either end still name seasons.
    expect(toSeasons("two")).toEqual([2]);
    expect(toSeasons("season two")).toEqual([2]);
    expect(toSeasons("the first two seasons")).toEqual([1, 2]);
    expect(toSeasons("two seasons, 1 and 6")).toEqual([1, 6]);
    // In a question the count is passed on as said, and the tool says it was not read.
    for (const q of ["who was Ada's friend in two season", "who was Ada's friend for two seasons"]) {
      const [call] = routeByRules(kg, q);
      expect(relationshipsOf(kg, call!.arguments).misread).toContain("season");
    }
  });

  test("a season phrase is taken out of a question, short forms included", () => {
    const s = seasonsInText("ada's relationships s1-2");
    expect(s.seasons).toEqual([1, 2]);
    expect(s.rest.trim()).toBe("ada's relationships");
    expect(seasonsInText("who was married in the last two seasons").seasons).toEqual([7, 8]);
    expect(seasonsInText("who is Ada").seasons).toBeUndefined();
  });

  test("a short form stands in every phrase the long form stands in", () => {
    expect(seasonsInText("who was married from s4 on").seasons).toEqual([4, 5, 6, 7, 8]);
    expect(seasonsInText("who was married after s2").seasons).toEqual([3, 4, 5, 6, 7, 8]);
    expect(seasonsInText("who was married in s6 or earlier").seasons).toEqual([1, 2, 3, 4, 5, 6]);
    expect(seasonsInText("before s3, who was married").seasons).toEqual([1, 2]);
    expect(seasonsInText("who was married in the 3rd season").seasons).toEqual([3]);
    expect(seasonsInText("the 2nd and 5th seasons").seasons).toEqual([2, 5]);
    expect(toSeasons("from s4 on")).toEqual([4, 5, 6, 7, 8]);
    // The forms read before are read as they were.
    expect(seasonsInText("ada's friends s2 to s5").seasons).toEqual([2, 3, 4, 5]);
    expect(seasonsInText("ada's friends s2 and s5").seasons).toEqual([2, 5]);
    // An ordinal that counts something else is no season.
    expect(seasonsInText("who was Ada's 2nd husband").seasons).toBeUndefined();
  });

  test("a relationship counts when it holds in any season asked for, and the result says the set back", () => {
    const r = relationshipsOf(kg, { character: "Ada", season: "seasons 1 to 2" });
    expect(r.understood.season).toBe("1-2");
    expect(r.relationships.map((x) => x.id).sort()).toEqual(["ada-ben-spouse", "ada-cal-parent", "ada-dee-friend"]);
    expect(r.summary).toContain("in seasons 1-2");
    expect(relationshipsOf(kg, { character: "Ada", season: 3 }).understood.season).toBe(3);
  });

  test("what is not understood in a season phrase is said, never dropped", () => {
    const r = relationshipsOf(kg, { character: "Ada", season: "seasons 1 to 2 and 12" });
    expect(r.understood.season).toBe("1-2");
    expect(r.misread).toContain("season");
    expect(r.notes.join(" ")).toContain('"12" was not understood');
    // In a question too: the wording goes to the lookup, which says what it made of it.
    const [call] = routeByRules(kg, "ada's friends in seasons 1 to 2 and 12");
    expect(call!.name).toBe("relationships_of");
    expect(String(call!.arguments.season)).toContain("12");
    // A season word with nothing readable beside it is passed on as well.
    const loose = routeByRules(kg, "ada's enemies in the early seasons")[0]!;
    expect(relationshipsOf(kg, loose.arguments).misread).toContain("season");
  });
});

describe("follow_relationships", () => {
  const people = (r: Result) => (r.answer as { people: Record<string, string[]> }).people;

  test("a chain takes the steps in order and gives a path to each person", () => {
    const r = follow({ start: "Ada", steps: "husband, killed by" });
    expect(r.ok).toBe(true);
    expect(people(r)).toEqual({ ada: ["fay"] });
    expect(r.understood).toEqual({ start: "Ada Vale", steps: "family (husband) > antagonistic (killed by)", show: "list" });
    expect(r.groups![0]!.people[0]!.path).toEqual([{ to: "ben", via: ["ada-ben-spouse"] }, { to: "fay", via: ["fay-ben-killer"] }]);
    // The relationships on the path come with their evidence, and light up.
    expect(r.relationships.map((x) => x.id)).toEqual(["ada-ben-spouse", "fay-ben-killer"]);
    expect(r.highlight.edges.sort()).toEqual(["ada-ben-spouse", "fay-ben-killer"]);
    expect(r.highlight.nodes.sort()).toEqual(["ada", "ben", "fay"]);
  });

  test("what the result says it understood reads back as the same form", () => {
    const first = follow({ start: "Addie", steps: "husband, killed by", seasons: "the first two seasons" });
    const again = follow(first.understood);
    expect(again.answer).toEqual(first.answer);
    expect(again.understood).toEqual(first.understood);
  });

  test("the start member is left out of the final set only", () => {
    expect(people(follow({ start: "Cal", steps: "parents, kids" }))).toEqual({ cal: [] });
    // ... but may be passed through on the way: Ada's husband's wife's friends.
    expect(people(follow({ start: "Ada", steps: "married, married, friends" }))).toEqual({ ada: ["dee"] });
  });

  test("a chain that leads back to where it started says so", () => {
    const r = follow({ start: "Cal", steps: "parents, kids" });
    expect(r.summary).toBe("Cal Vale → family (parents) → family (children) reaches no one else: the steps lead back to Cal Vale.");
    expect(r.notes).toContain("Cal Vale is reached too (Cal Vale → Ada Vale → Cal Vale) and is left out: a result does not include the character it starts from.");
    // Nothing is said where the chain does not come back.
    const out = follow({ start: "Ada", steps: "husband, killed by" });
    expect(out.summary).toBe("Ada Vale → family (husband) → antagonistic (killed by) reaches 1 person: Fay Brook.");
    expect(out.notes.join(" ")).not.toContain("left out");
  });

  test("several characters are followed separately, and count gives one number each, zeros included", () => {
    const r = follow({ start: "Ada, Fay and Hal", steps: "any", show: "count" });
    expect(r.answer).toEqual({ counts: { ada: 4, fay: 2, hal: 0 } });
    expect(r.tally!.map((t) => [t.character.id, t.count])).toEqual([["ada", 4], ["fay", 2], ["hal", 0]]);
    expect(follow({ start: "ada,fay", steps: "any" }).groups!.map((g) => g.start.id)).toEqual(["ada", "fay"]);
  });

  test("rank orders the start members by how many, ties by name, zeros left out", () => {
    const r = follow({ show: "rank" });
    expect(r.understood).toEqual({ start: "everyone", steps: "any", show: "rank" });
    expect(r.answer).toEqual({ ranking: [["ada", 4], ["ben", 2], ["fay", 2], ["dee", 2], ["ben2", 1], ["cal", 1], ["eli", 1], ["gus", 1]] });
    expect(r.total).toBe(8);
    const top = follow({ show: "rank", limit: 2 });
    expect(top.tally!.map((t) => t.character.id)).toEqual(["ada", "ben"]);
    expect((top.answer as { ranking: unknown[] }).ranking).toHaveLength(8); // the answer is the whole ranking
    expect(top.summary).toContain("the first 2 are listed");
    expect(follow({ show: "rank", limit: "all" }).summary).toContain("None on record: Hal Lone");
  });

  test("common gives the people every start member reaches", () => {
    const r = follow({ start: "Ada and Fay", show: "common" });
    expect(r.answer).toEqual({ common: ["ben"] });
    expect(r.relationships.map((x) => x.id).sort()).toEqual(["ada-ben-spouse", "fay-ben-killer"]);
    const one = follow({ start: "Ada", show: "common" });
    expect(one.ok).toBe(false);
    expect(one.misread).toEqual(["start"]);
  });

  test("two people and no kind: the result names the other reading, the tie between the two", () => {
    const tie = (r: ReturnType<typeof follow>) => r.notes.some((n) => n.includes("connection_between"));
    expect(tie(follow({ start: "Ada and Fay", show: "common" }))).toBe(true);
    // With a kind named, or more than two people, or a group, only one reading fits.
    expect(tie(follow({ start: "Ada and Fay", steps: "married", show: "common" }))).toBe(false);
    expect(tie(follow({ start: "Ada, Fay, Cal", show: "common" }))).toBe(false);
    expect(tie(follow({ start: "housewives", show: "common" }))).toBe(false);
  });

  test("none gives the start members who reach no one, and says what that means", () => {
    const r = follow({ steps: "any", show: "none" });
    expect(r.answer).toEqual({ none: ["hal"] });
    expect(r.characters.map((c) => c.id)).toEqual(["hal"]);
    expect(r.notes.join(" ")).toContain("not that it did not happen");
  });

  test("a group, or everyone, means its members on screen in a season asked for", () => {
    expect([...(follow({ start: "outsiders" }).answer as { members: string[] }).members].sort()).toEqual(["eli", "gus", "hal"]);
    expect(follow({ start: "outsiders", seasons: 3 }).answer).toEqual({ members: ["gus"] });
    expect(follow({ start: "outsider", seasons: 3, show: "count" }).answer).toEqual({ count: 1 });
    expect(follow({ seasons: "2", show: "count" }).answer).toEqual({ count: 5 });
    // A named character is taken as given, whatever the seasons.
    expect(follow({ start: "hal", seasons: 3 }).answer).toEqual({ members: ["hal"] });
  });

  test("each step's relationship holds in a season asked for", () => {
    expect(people(follow({ start: "Ada", steps: "any", seasons: "1-2" }))).toEqual({ ada: ["ben", "cal", "dee"] });
    expect(people(follow({ start: "Ada", steps: "husband, killed by", seasons: 1 }))).toEqual({ ada: [] });
    expect(follow({ start: "Ada", steps: "any", seasons: "1-2" }).understood.seasons).toBe("1-2");
  });

  test("a relationship with no evidence stays in, and stays flagged", () => {
    const r = follow({ start: "Ada", steps: "affair" });
    expect(people(r)).toEqual({ ada: ["ben2"] });
    expect(r.relationships[0]!.status).toBe("unverified");
    expect(renderResult(r, kg)).toContain("UNVERIFIED");
  });

  test("a relationship recorded without a kind matches a step only by its whole type", () => {
    const raw = structuredClone(RAW) as { characters: unknown[]; relationships: unknown[] };
    raw.relationships.push({ id: "dee-hal-employment", source: "dee", target: "hal", type: "employment", seasons: [1], description: "Dee hires Hal as her gardener.", status: "verified", evidence: [] });
    const g = buildGraph(raw);
    expect(people(followRelationships(g, { start: "Dee", steps: "employees" }))).toEqual({ dee: [] });
    expect(people(followRelationships(g, { start: "Dee", steps: "work" }))).toEqual({ dee: ["eli", "hal"] });
    expect(people(followRelationships(g, { start: "Dee", steps: "any" }))).toEqual({ dee: ["ada", "eli", "hal"] });
  });

  test("what cannot be read is an answer that says so", () => {
    const who = follow({ start: "Zebediah", steps: "kids" });
    expect(who.ok).toBe(false);
    expect(who.misread).toEqual(["start"]);
    const step = follow({ start: "Ada", steps: "kids, zorblax" });
    expect(step.ok).toBe(false);
    expect(step.misread).toEqual(["steps"]);
    expect(step.summary).toContain("zorblax");
    const shown = follow({ start: "Ada", steps: "kids", show: "sideways" });
    expect(shown.ok).toBe(true);
    expect(shown.misread).toEqual(["show"]);
    expect(follow({ start: "Ada", steps: "kids", seasons: "the early ones" }).misread).toEqual(["seasons"]);
  });

  test("the words for how to show a result", () => {
    expect(["list", "how many", "the most", "fewest", "in common", "both", "never", "without"].map(toShow)).toEqual(["list", "count", "rank", "rank", "common", "common", "none", "none"]);
    expect(toShow("sideways")).toBeUndefined();
  });

  test("the text for an agent names each path by the ids it goes by", () => {
    const text = renderResult(follow({ start: "Ada", steps: "husband, killed by" }), kg);
    expect(text).toContain("Ada Vale → family (husband) → antagonistic (killed by) reaches 1 person: Fay Brook.");
    expect(text).toContain("- Fay Brook (id: fay; antagonist; S3): Ada Vale → Ben Vale (ada-ben-spouse) → Fay Brook (fay-ben-killer)");
    expect(text).toContain("The relationships these paths go by:");
    expect(text).toContain("Fay slips the poison into his tea.");
    const ranked = renderResult(follow({ show: "rank", limit: 2 }), kg);
    expect(ranked).toContain("- Ada Vale (id: ada): 4 (");
    expect(ranked).toContain("- Ben Vale (id: ben): 2 (");
  });
});

describe("follow_relationships on the real graph", () => {
  const real = loadFromDisk();

  test("a step may be a tie worked out from recorded ones, and is marked", () => {
    const r = followRelationships(real, { start: "Julie Mayer", steps: "grandparents" });
    const sophie = r.groups![0]!.people.find((p) => p.character.name === "Sophie Bremmer");
    expect(sophie).toBeDefined();
    expect(sophie!.path[0]!.inferred).toBeTruthy();
    expect(sophie!.path[0]!.via.length).toBeGreaterThan(1);
    expect(renderResult(r, real)).toContain("inferred");
  });

  test("a kind noun before the name with another kind after it is not the name's", () => {
    expect(routeByRules(kg, "name every child Ada Vale has, adopted ones too")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "child" } }]);
    expect(routeByRules(kg, "the friends Ada Vale had an affair with")[0]!.name).toBe("relationships_of");
  });

  test("a role step keeps a marriage whose description does not say husband or wife", () => {
    const r = followRelationships(real, { start: "Bree Van de Kamp", steps: "husband, killed by" });
    expect(r.groups![0]!.people.map((p) => p.character.name)).toContain("George Williams");
  });

  test("who is Lynette's husband married to: the chain leads back to Lynette, and says so", () => {
    const r = followRelationships(real, { start: "Lynette Scavo", steps: "husband, married" });
    expect(r.summary).toBe("Lynette Scavo → family (husband) → family (spouse) reaches no one else: the steps lead back to Lynette Scavo.");
    expect(r.notes.join(" ")).toContain("Lynette Scavo → Tom Scavo → Lynette Scavo");
  });

  test("two people and a season: the pair is looked up in that season", () => {
    expect(routeByRules(real, "are susan and mike married in season 8")).toEqual([{ name: "connection_between", arguments: { first: "Susan Mayer", second: "Mike Delfino", season: 8 } }]);
    expect(routeByRules(real, "what happened between Bree and Orson in the first four seasons")).toEqual([{ name: "connection_between", arguments: { first: "Bree Van de Kamp", second: "Orson Hodge", season: "1-4" } }]);
    // No season in the question, no season in the call.
    expect(routeByRules(real, "Bree and Orson")).toEqual([{ name: "connection_between", arguments: { first: "Bree Van de Kamp", second: "Orson Hodge" } }]);
  });

  // Found by an outside reader on 21 December 2026: "him" was read as Bree, so the
  // question was answered with the husband's victims.
  test("a relative named first, then a pronoun for them: the answer is the same as the plain question's", () => {
    const answer = (q: string) => followRelationships(real, routeByRules(real, q)[0]!.arguments).answer;
    const plain = answer("Who killed Bree's husband?");
    expect(plain).toEqual({ people: { bree: ["george"] } });
    for (const q of ["Bree's husband, who killed him?", "What about Bree's husband, who murdered him?", "Bree had a husband. Who killed him?", "Bree's husband died. Who killed him?"]) expect(answer(q)).toEqual(plain);
    expect(answer("Zach's mother, who killed her?")).toEqual(answer("Who killed Zach's mother?"));
    expect(answer("Mike's boss - who killed him?")).toEqual(answer("Who killed Mike's boss?"));
  });

  test("one slip of spelling is allowed in a possessive that opens a question", () => {
    expect(routeByRules(real, "brie's relationships s1-4")).toEqual([{ name: "relationships_of", arguments: { character: "Bree Van de Kamp", season: "1-4" } }]);
    RULES.leadingPossessiveSlip = false;
    try {
      expect(routeByRules(real, "brie's relationships s1-4")[0]!.name).toBe("search_story");
    } finally {
      RULES.leadingPossessiveSlip = true;
    }
  });
});

describe("how a word of the schema is read", () => {
  const of = (character: string, kind?: string) => [{ name: "relationships_of", arguments: kind ? { character, kind } : { character } }];
  test("a word whose stem the search passes over is read in its own form only", () => {
    expect(routeByRules(kg, "who was Ada Vale seeing")).toEqual(of("Ada Vale", "seeing"));
    expect(toKind("seeing")?.kinds).toEqual(["dating"]);
    expect(toKind("see")).toBeNull();
    expect(toKind("seen")).toBeUndefined();
    expect(routeByRules(kg, "who has Ada Vale been seen with")).toEqual(of("Ada Vale"));
  });

  test("an adverb that names a whole type asks for the type", () => {
    expect(toKind("seeing romantically")?.label).toBe("romantic");
    expect(toKind("dated romantically")?.kinds).toBeUndefined();
    // An adjective describes, and the one kind stands.
    expect(toKind("romantic affair")?.kinds).toEqual(["affair"]);
  });

  test("a word for people at large is a kind only as someone's", () => {
    expect(routeByRules(kg, "who are Cal Vale's folks")).toEqual(of("Cal Vale", "folks"));
    expect(routeByRules(kg, "Cal Vale and their folks")[0]!.arguments.kind).toBe("folks");
    expect(routeByRules(kg, "the folks Gus worked with")).toEqual(of("Gus", "worked with"));
  });

  test("a collective names several people", () => {
    expect(routeByRules(kg, "who is on Fay's payroll")).toEqual(of("Fay Brook", "payroll"));
    expect(routeByRules(kg, "who did away with Ben Vale")).toEqual(of("Ben Vale", "killed by"));
    expect(routeByRules(kg, "who was Ben Vale done in by")).toEqual(of("Ben Vale", "killed by"));
  });

  test("a verb or phrase of a directed kind takes its end from word order, as the schema states its subject", () => {
    // Said of the one who does it, and of the one it is done to.
    expect(routeByRules(kg, "who did Fay Brook bump off")).toEqual(of("Fay Brook", "victims"));
    expect(routeByRules(kg, "who bumped off Ben Vale")).toEqual(of("Ben Vale", "killed by"));
    expect(routeByRules(kg, "who slew Ben Vale")).toEqual(of("Ben Vale", "killed by"));
    expect(routeByRules(kg, "who took the life of Ben Vale")).toEqual(of("Ben Vale", "killed by"));
    expect(routeByRules(kg, "who did Fay Brook do away with")).toEqual(of("Fay Brook", "victims"));
    // A participle that is not in -ed is a passive beside "be", and a perfect after "has".
    expect(routeByRules(kg, "was Ben Vale slain")).toEqual(of("Ben Vale", "killed by"));
    expect(routeByRules(kg, "who was slain by Fay Brook")).toEqual(of("Fay Brook", "victims"));
    expect(routeByRules(kg, "who has Fay Brook slain")).toEqual(of("Fay Brook", "victims"));
    expect(routeByRules(kg, "who is Fay Brook killing")).toEqual(of("Fay Brook", "victims"));
  });

  test("an adjective in -ble after \"be\" is no passive: it is said of the one who did it", () => {
    expect(routeByRules(kg, "who is responsible for the death of Ben Vale")).toEqual(of("Ben Vale", "killed by"));
    expect(routeByRules(kg, "who was Fay Brook responsible for the death of")).toEqual(of("Fay Brook", "victims"));
    expect(routeByRules(kg, "Fay Brook is responsible for the death of whom")).toEqual(of("Fay Brook", "victims"));
    expect(routeByRules(kg, "who is responsible for the deaths of Ada Vale's friends")).toEqual([{ name: "follow_relationships", arguments: { start: "Ada Vale", steps: "friends, killed by" } }]);
    expect(routeByRules(kg, "who was responsible for the deaths of the most people")).toEqual([{ name: "follow_relationships", arguments: { steps: "victims", show: "rank" } }]);
    expect(routeByRules(kg, "which of the villains is responsible for the death of no one")).toEqual([{ name: "follow_relationships", arguments: { start: "antagonist", steps: "victims", show: "none" } }]);
    // Nor is a form in -ing, and a participle still is.
    expect(routeByRules(kg, "who was killing the most people")).toEqual([{ name: "follow_relationships", arguments: { steps: "victims", show: "rank" } }]);
    expect(routeByRules(kg, "who was killed by the most people")).toEqual([{ name: "follow_relationships", arguments: { steps: "killed by", show: "rank" } }]);
  });
});

describe("routeByRules: chains, counts, rankings and comparisons", () => {
  const form = (args: Record<string, unknown>) => [{ name: "follow_relationships", arguments: args }];

  // "have" with the verb in -ing and a pronoun for the subject after it: the verb says
  // what others are to the subject, so the other end is asked for.
  test.each([
    ["who did Fay Brook have working for her", { name: "relationships_of", arguments: { character: "Fay Brook", kind: "employees" } }],
    ["which people has Fay had working for her in season 3", { name: "relationships_of", arguments: { character: "Fay Brook", kind: "employees", season: 3 } }],
    ["how many people did Fay Brook have working for her", form({ start: "Fay Brook", steps: "employees", show: "count" })[0]!],
    ["who had the most people working for them", form({ steps: "employees", show: "rank" })[0]!],
    ["who had more people working for her, Ada Vale or Fay Brook", form({ start: "Ada Vale, Fay Brook", steps: "employees", show: "rank" })[0]!],
    ["Ada Vale has kids. who did those kids have working for them?", form({ start: "Ada Vale", steps: "kids, employees" })[0]!],
    // not with the person named between the two, nor without "have"
    ["who had Gus working for them", { name: "relationships_of", arguments: { character: "Gus", kind: "boss" } }],
    ["who is Gus working for", { name: "relationships_of", arguments: { character: "Gus", kind: "boss" } }],
    ["who has been working for Fay Brook", { name: "relationships_of", arguments: { character: "Fay Brook", kind: "employees" } }],
  ])("have ... working for them: %s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual([expected]);
  });

  test.each([
    // chains: a possessive on a kind word, "of", and a verb that adds a step
    ["Ada's husband's enemies", form({ start: "Ada Vale", steps: "husband, enemies" })],
    ["the enemies of Ada's husband", form({ start: "Ada Vale", steps: "husband, enemies" })],
    ["the kids of Fay's victims", form({ start: "Fay Brook", steps: "victims, kids" })],
    ["who killed Ada's husband", form({ start: "Ada Vale", steps: "husband, killed by" })],
    ["who did Ada's husband kill", form({ start: "Ada Vale", steps: "husband, victims" })],
    ["who does Ada's husband work for", form({ start: "Ada Vale", steps: "husband, boss" })],
    ["who works for Ada's husband", form({ start: "Ada Vale", steps: "husband, employees" })],
    ["Ada's husband's enemies in seasons 1 to 2", form({ start: "Ada Vale", steps: "husband, enemies", seasons: "1-2" })],
    // where a step ends: at a word that names people, and before an -ed or -ing form,
    // even when the next word is of the same type of relationship
    // words and phrases of the schema as steps
    ["who had beef with Ada's kids", form({ start: "Ada Vale", steps: "kids, beef with" })],
    ["who did Gus's workers fall out with", form({ start: "Gus", steps: "workers, fall out with" })],
    ["Ada's kids: who were they seeing", form({ start: "Ada Vale", steps: "kids, seeing" })],
    ["who are the folks of anyone Ada married", form({ start: "Ada Vale", steps: "married, folks" })],
    // what is said of a pronoun before the question opens is the scene, as of the name
    ["Fay has a few people on her payroll, so how many people work for her?", form({ start: "Fay Brook", steps: "employees", show: "count" })],
    // a noun for people heads a clause as "people" does
    ["who killed the men Ada was married to", form({ start: "Ada Vale", steps: "married, killed by" })],
    ["who dated the guys Ada had affairs with", form({ start: "Ada Vale", steps: "affairs, dated" })],
    ["who are the kids of the women Ben Vale married", form({ start: "Ben Vale", steps: "married, kids" })],
    ["the folks Gus worked for, who are their kids", form({ start: "Gus", steps: "boss, kids" })],
    // "carry on" only carries the noun, in a clause as in a list
    ["who was at odds with anyone who carried on an affair with Ada", form({ start: "Ada Vale", steps: "affair, at odds with" })],
    ["the kids of anyone who was carrying on a feud with Fay", form({ start: "Fay Brook", steps: "feud, kids" })],
    ["who is friends with the people Ada has been carrying on an affair with", form({ start: "Ada Vale", steps: "affair, friends" })],
    // a demonstrative with a noun for people stands for the people a sentence spoke of
    ["Gus worked for somebody. Who did that somebody kill?", form({ start: "Gus", steps: "boss, victims" })],
    ["Ben Vale was killed by someone. Who are that someone's kids?", form({ start: "Ben Vale", steps: "killed by, kids" })],
    ["Fay hired people, and who else were those same people working for?", form({ start: "Fay Brook", steps: "employees, boss" })],
    ["Ada dated someone, and that someone had enemies, so who are those other people friends with?", form({ start: "Ada Vale", steps: "dated, enemies, friends" })],
    // a kind word said with one: the word that takes its kind from what was said, and the
    // whole type the step is a kind of
    ["Ada had affairs. Who have those partners been married to?", form({ start: "Ada Vale", steps: "affairs, married" })],
    ["Ada had affairs; who are those lovers' kids?", form({ start: "Ada Vale", steps: "affairs, kids" })],
    // "the" with the kind word of the step just taken
    ["Ada has kids. Those kids have friends. Who are the friends' bosses?", form({ start: "Ada Vale", steps: "kids, friends, bosses" })],
    // not where someone else's follows: those are further people
    ["Ada has kids, those kids have parents, so who are the children those parents have?", form({ start: "Ada Vale", steps: "kids, parents, children" })],
    // "whose K": the kind is said of the one asked about, so its other end is asked for
    // from the people the rest of the question reaches
    ["whose children has Ada Vale hired", form({ start: "Ada Vale", steps: "employees, parents" })],
    ["whose boss did Gus kill", form({ start: "Gus", steps: "victims, employees" })],
    ["whose friend was married to Fay Brook", form({ start: "Fay Brook", steps: "married, friend" })],
    ["whose mother was dating someone Ada Vale worked for", form({ start: "Ada Vale", steps: "boss, dating, children" })],
    // and so does "who has a K who ..."
    ["who has a boss who was friends with Ben Vale", form({ start: "Ben Vale", steps: "friends, employees" })],
    ["which people had a friend that Ada Vale divorced", form({ start: "Ada Vale", steps: "divorced, friend" })],
    ["who has a parent that killed Ada Vale", form({ start: "Ada Vale", steps: "killed by, children" })],
    // "one of", "any of": some of the people is still the people
    ["who dated someone who worked for one of Ada Vale's kids", form({ start: "Ada Vale", steps: "kids, employees, dated" })],
    ["who killed one of Fay Brook's employees", form({ start: "Fay Brook", steps: "employees, killed by" })],
    ["the friends of anyone married to any of Gus's bosses", form({ start: "Gus", steps: "bosses, married, friends" })],
    ["Ada Vale has kids. who hired one of them?", form({ start: "Ada Vale", steps: "kids, boss" })],
    // "herself", "himself" after the name only stress it
    ["who are the people Ada Vale herself had hired married to", form({ start: "Ada Vale", steps: "employees, married" })],
    ["who is married to anyone Fay Brook was herself working for", form({ start: "Fay Brook", steps: "boss, married" })],
    ["who worked for someone Gus himself killed", form({ start: "Gus", steps: "victims, employees" })],
    // a kind word that names people straight before the name, and after the name only
    // that the person has them, or the same kind as a verb
    ["the bosses Gus has had, who were they married to?", form({ start: "Gus", steps: "bosses, married" })],
    ["who is a friend to the kids Ada Vale has?", form({ start: "Ada Vale", steps: "kids, friend" })],
    ["the enemies Fay Brook made, who did they work for", form({ start: "Fay Brook", steps: "enemies, boss" })],
    ["The employees Fay Brook hired are the children of which people?", form({ start: "Fay Brook", steps: "employees, parents" })],
    ["who are the parents of all the bosses Gus has had", form({ start: "Gus", steps: "bosses, parents" })],
    // the same kind after the comma says more about them, and is no step
    ["the kids Ada Vale has, adopted ones too, who are their friends", form({ start: "Ada Vale", steps: "kids, friends" })],
    // a role said of the person inside the clause, which ends on its preposition: the
    // person word stands for the other end
    ["list the friends of anyone Fay Brook was the boss of", form({ start: "Fay Brook", steps: "employees, friends" })],
    ["Gus has had a boss or two. Show me whoever they were the parent of.", form({ start: "Gus", steps: "boss, children" })],
    ["who killed the people Ada Vale was a mother to", form({ start: "Ada Vale", steps: "children, killed by" })],
    ["who are the kids of someone Gus was an employee of", form({ start: "Gus", steps: "boss, kids" })],
    // words with no verb: a kind word that names people straight after the name is the
    // name's, and "of" takes the whole of it
    ["friends of ada vale kids", form({ start: "Ada Vale", steps: "kids, friends" })],
    ["killers of fay brook employees", form({ start: "Fay Brook", steps: "employees, killers" })],
    ["kids of friends of gus bosses", form({ start: "Gus", steps: "bosses, friends, kids" })],
    // with a verb or a question word the words are a sentence, and are read in its order
    ["who are the friends of Ada Vale kids", form({ start: "Ada Vale", steps: "friends, kids" })],
    // a verb form before the group is said of it, and is no second group
    ["who employed the villains", form({ start: "antagonist", steps: "boss" })],
    ["who hired the kids", form({ start: "child", steps: "boss" })],
    // "dated or had affairs": the word straight after the group is a verb, whatever the list ends on
    ["who have the villains dated or had affairs with", form({ start: "antagonist", steps: "dated or affairs" })],
    ["who did the kids date or have affairs with", form({ start: "child", steps: "date or affairs" })],
    // "whose" with the kind word asks who, as "who" does
    ["whose employees have the villains been", form({ start: "antagonist", steps: "boss" })],
    ["show me everybody whose boss was a housewife", form({ start: "housewife", steps: "employees" })],
    ["whose victims were the kids", form({ start: "child", steps: "killed by" })],
    // "the show's" before the group says only where the question is asked
    ["who are the parents of the show's villains", form({ start: "antagonist", steps: "parents" })],
    ["who works for the show's housewives", form({ start: "housewife", steps: "employees" })],
    // the group, the kind said of it, and then the word that asks
    ["the villains were killed by which people", form({ start: "antagonist", steps: "killed by" })],
    ["kids dated who", form({ start: "child", steps: "dated" })],
    ["villains worked for whom in season 2", form({ start: "antagonist", steps: "boss", seasons: 2 })],
    // "any housewife", "some housewife": one of the group, whichever
    ["list the people any housewife had an affair with", form({ start: "housewife", steps: "affair" })],
    ["name everyone some housewife has hired", form({ start: "housewife", steps: "employees" })],
    // after one kind of it, the word for the whole type adds nothing
    ["show me everyone the housewives worked for at a job", form({ start: "housewife", steps: "boss" })],
    // "a villain" as the subject of a verb is one of the group
    ["everybody a villain killed", form({ start: "antagonist", steps: "victims" })],
    ["name everybody a villain has worked for", form({ start: "antagonist", steps: "boss" })],
    // what a group has: the word had is the kind, and the group is the one that has it
    ["which kids did the villains have", form({ start: "antagonist", steps: "kids" })],
    ["every child a villain has", form({ start: "antagonist", steps: "child" })],
    ["who are the kids the villains have", form({ start: "antagonist", steps: "kids" })],
    ["which sons and daughters did the villains have", form({ start: "antagonist", steps: "sons or daughters" })],
    ["which bosses have the housewives had", form({ start: "housewife", steps: "bosses" })],
    // schema: two more ways of saying whose orders someone works under
    ["who had a job under Fay Brook", [{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "employees" } }]],
    ["who took orders from the most people", form({ steps: "boss", show: "rank" })],
    // a word of size said of the people counted taken together: a list, a circle, a tally
    ["whose list of friends is the longest", form({ steps: "friends", show: "rank" })],
    ["who has the biggest circle of friends", form({ steps: "friends", show: "rank" })],
    ["show me the villain with the longest list of enemies", form({ start: "antagonist", steps: "enemies", show: "rank" })],
    ["whose tally of affairs is the highest in season 2", form({ steps: "affairs", show: "rank", seasons: 2 })],
    ["who has the shortest list of friends", form({ steps: "friends", show: "rank", limit: "all" })],
    // "the list of bosses" counts bosses: its "of" does not point at a group
    ["whose list of bosses is the longest", form({ steps: "bosses", show: "rank" })],
    // not of anything else
    ["who has the longest marriage", [{ name: "search_story", arguments: { text: "longest marriage" } }]],
    // a kind word that names several people in the singular is its own collection
    ["who's got the biggest staff", form({ steps: "staff", show: "rank" })],
    ["whose payroll was the longest in season 3", form({ steps: "payroll", show: "rank", seasons: 3 })],
    // a word that is measured, or a role said of the people measured, is the kind and
    // not a group, though it names one
    ["who has more coworkers than everybody else, name them", form({ steps: "coworkers", show: "rank" })],
    ["who was the boss of the most people", form({ steps: "employees", show: "rank" })],
    ["which person was the employer of the greatest number of people", form({ steps: "employees", show: "rank" })],
    // the word that asks comes last and says no kind: the question is in what came before
    ["one of the housewives has more friends than all the rest. which one?", form({ start: "housewife", steps: "friends", show: "rank" })],
    ["somebody had more enemies than anyone else in season 2. who?", form({ steps: "enemies", show: "rank", seasons: 2 })],
    // a negative with a comparative is the superlative, and so is "nobody else"
    ["nobody had more affairs than this person. who is it?", form({ steps: "affairs", show: "rank" })],
    ["nobody was dating more people than who", form({ steps: "dating", show: "rank" })],
    ["somebody made enemies like nobody else. tell me who.", form({ steps: "enemies", show: "rank" })],
    // where a kind is said after the word that asks, what came before still sets the scene
    ["nobody likes the villains, so who did they kill", form({ start: "antagonist", steps: "victims" })],
    ["which housewives have nobody working for them", form({ start: "housewife", steps: "employees", show: "none" })],
    // "between them" begins no step, and takes no kind word away from the question
    ["how many friends do Ada Vale's kids have between them", form({ start: "Ada Vale", steps: "kids, friends", show: "count" })],
    ["how many bosses have the people Ada Vale hired had between them", form({ start: "Ada Vale", steps: "employees, bosses", show: "count" })],
    // "family members", "a family member of": the people of the kind
    ["how many people did a family member of Ada Vale work for", form({ start: "Ada Vale", steps: "family, boss", show: "count" })],
    ["how many enemies do Ada Vale's family members have", form({ start: "Ada Vale", steps: "family, enemies", show: "count" })],
    // a group word is not lost to "each" (which is a pronoun only with "other"), to "some"
    // before it at the head of the question, or to a season's possessive before it
    ["show me each housewife without a single person employed by her", form({ start: "housewife", steps: "employees", show: "none" })],
    ["some villains had friends in season 2 and some had none. who are the ones with none?", form({ start: "antagonist", steps: "friends", show: "none", seasons: 2 })],
    ["season 2's villains: which of them never married", form({ start: "antagonist", steps: "married", show: "none", seasons: 2 })],
    // a word that names a group and a kind is the group after "every" or "each", as after "the"
    ["show me every villain who has zero friends", form({ start: "antagonist", steps: "friends", show: "none" })],
    ["give me every kid with nobody as a boss", form({ start: "child", steps: "boss", show: "none" })],
    // verbs that say there is none: "lack", "avoid", and "stay out of", "keep out of", "steer clear of"
    ["list every villain who stayed out of affairs", form({ start: "antagonist", steps: "affairs", show: "none" })],
    ["name the housewives who lacked a marriage", form({ start: "housewife", steps: "marriage", show: "none" })],
    ["which villains steered clear of marriage in season 2", form({ start: "antagonist", steps: "marriage", show: "none", seasons: 2 })],
    ["which housewives avoided affairs", form({ start: "housewife", steps: "affairs", show: "none" })],
    // a verb after the word that asks has "them" after it for its object
    ["Ada Vale's dates, who killed them", form({ start: "Ada Vale", steps: "dates, killed by" })],
    ["Ada Vale's dates, who did they kill", form({ start: "Ada Vale", steps: "dates, victims" })],
    ["Ada Vale's kids, who hired them", form({ start: "Ada Vale", steps: "kids, boss" })],
    ["Ada Vale's dates, who was killed by them", form({ start: "Ada Vale", steps: "dates, victims" })],
    ["of the people Ada Vale went out with, who ended up murdering any of them", form({ start: "Ada Vale", steps: "went out with, killed by" })],
    // "him", "her", "he": the one person the step before names, as "them" is the several
    ["Ada Vale's husband, who killed him", form({ start: "Ada Vale", steps: "husband, killed by" })],
    ["Ada Vale's husband - who murdered him?", form({ start: "Ada Vale", steps: "husband, killed by" })],
    ["Ada Vale's husband died. Who killed him?", form({ start: "Ada Vale", steps: "husband, killed by" })],
    ["Ada Vale's husband, who did he kill", form({ start: "Ada Vale", steps: "husband, victims" })],
    ["Cal Vale's mother, who hired her", form({ start: "Cal Vale", steps: "mother, boss" })],
    // a kind word that says no sex takes either pronoun
    ["Ada Vale's boss, who killed her", form({ start: "Ada Vale", steps: "boss, killed by" })],
    // one person the name is said to have, in the clause before
    ["Ada Vale had a husband. Who killed him?", form({ start: "Ada Vale", steps: "husband, killed by" })],
    ["Ada Vale has a husband. Who are his enemies?", form({ start: "Ada Vale", steps: "husband, enemies" })],
    // the pronoun's own step says the same people again, and is no second step
    ["Ada Vale has had a boss or two, so who are her employers friends with?", form({ start: "Ada Vale", steps: "employers, friends" })],
    // after a word for some of a group and its preposition, a demonstrative points back at the people so far, whatever noun it has
    ["Take Ada Vale's friends. Who took the life of anyone in that lot?", form({ start: "Ada Vale", steps: "friends, killed by" })],
    ["Ada Vale's dates. Who did away with one of that bunch?", form({ start: "Ada Vale", steps: "dates, killed by" })],
    ["Ada Vale's friends: who murdered any of those?", form({ start: "Ada Vale", steps: "friends, killed by" })],
    ["Ada Vale's kids. Who employed somebody on that list?", form({ start: "Ada Vale", steps: "kids, boss" })],
    ["Ada Vale's friends. Who did anyone in that lot kill?", form({ start: "Ada Vale", steps: "friends, victims" })],
    // a plural in the possessive names people even where the word could be a verb
    ["Ada Vale's friends, then their dates, then the dates' parents.", form({ start: "Ada Vale", steps: "friends, dates, parents" })],
    ["Ada Vale's dates. Who are the dates' parents?", form({ start: "Ada Vale", steps: "dates, parents" })],
    ["Find Ben Vale's killer, then that killer's dates, then tell me those dates' parents.", form({ start: "Ben Vale", steps: "killer, dates, parents" })],
    // with no one spoken of, people who are counted before the verb are its subject, and the one asked about is at the other end
    ["which person did the most people report to", form({ steps: "employees", show: "rank" })],
    ["name the character more people answered to than anybody else", form({ steps: "employees", show: "rank" })],
    ["who did more people kill than anyone else", form({ steps: "killed by", show: "rank" })],
    // "nobody" there is said what is asked of the one after "than"
    ["nobody answered to more people than which character", form({ steps: "boss", show: "rank" })],
    // a role's verb phrase in the passive, with "by" after it, is said of the other end
    ["who among the villains was worked for by the most people", form({ start: "antagonist", steps: "employees", show: "rank" })],
    ["which villain was reported to by the most people", form({ start: "antagonist", steps: "employees", show: "rank" })],
    ["which of the villains was reported to by no one", form({ start: "antagonist", steps: "employees", show: "none" })],
    ["which person was answered to by more people than anyone else", form({ steps: "employees", show: "rank" })],
    ["who worked for the most people", form({ steps: "boss", show: "rank" })],
    // a word that names the tie and no person is the scene for a kind of its type beside it, and no step
    ["Ada Vale's friends all hold jobs, so who do they work for?", form({ start: "Ada Vale", steps: "friends, boss" })],
    ["Ada Vale's kids and their jobs: how many bosses have they had?", form({ start: "Ada Vale", steps: "kids, bosses", show: "count" })],
    ["Find the people Ada Vale answered to at work, then give me everyone they've been wed to.", form({ start: "Ada Vale", steps: "boss, wed" })],
    ["who did Ada Vale's friends report to in their employment", form({ start: "Ada Vale", steps: "friends, boss" })],
    ["How many work colleagues does Ada Vale have?", form({ start: "Ada Vale", steps: "colleagues", show: "count" })],
    // not where it heads a noun for people, nor where a preposition gives it an object
    ["how many coworkers do Ada Vale's work contacts have?", form({ start: "Ada Vale", steps: "work, coworkers", show: "count" })],
    ["Which people handed a job to somebody who had worked under Ada Vale?", form({ start: "Ada Vale", steps: "employees, job" })],
    // a word for people and what "they" did, where that is the step just taken, are the people it reached
    ["Ada Vale has children, they got married, so who did the people they married date?", form({ start: "Ada Vale", steps: "children, married, date" })],
    ["Ada Vale has friends, and they work for some people. Who are the kids of the people they work for?", form({ start: "Ada Vale", steps: "friends, boss, kids" })],
    ["Ada Vale has friends. They dated people. Who did those people they dated marry?", form({ start: "Ada Vale", steps: "friends, dated, marry" })],
    // not when a kind was said since, of the people just reached: that is a step, and the words stand for the people it reaches
    ["Ada Vale dated someone, and that someone dated other people too. Who employed the people they dated?", form({ start: "Ada Vale", steps: "dated, dated, boss" })],
    ["Ada Vale dated a few people. Those people dated others in turn. Who did the people they dated marry?", form({ start: "Ada Vale", steps: "dated, dated, marry" })],
    ["Ada Vale worked for some people, and those people worked for others themselves. Who are the kids of the ones they worked for?", form({ start: "Ada Vale", steps: "boss, boss, kids" })],
    // and where it is no step yet, it is one
    ["Ada Vale has friends. Who did the people they dated marry?", form({ start: "Ada Vale", steps: "friends, dated, marry" })],
    // a demonstrative with a noun for several people taken together points back at the people so far
    ["Ada Vale has friends. What children does that group have?", form({ start: "Ada Vale", steps: "friends, children" })],
    ["Ada Vale has friends. Who are that bunch's bosses?", form({ start: "Ada Vale", steps: "friends, bosses" })],
    ["Ada Vale has friends, and they have bosses. What children does that last group have?", form({ start: "Ada Vale", steps: "friends, bosses, children" })],
    ["Ada Vale's friends had dates. Who did that whole lot marry?", form({ start: "Ada Vale", steps: "friends, dates, marry" })],
    ["Ada Vale worked for some people, those people were dating some people, so who did that last crowd go out with?", form({ start: "Ada Vale", steps: "boss, dating, go out with" })],
    ["Ada Vale's friends: who are the kids of any of those?", form({ start: "Ada Vale", steps: "friends, kids" })],
    // "by" straight after a verb of a directed kind names who did it, not how it came about
    ["which people were done away with by a friend of Ada Vale", form({ start: "Ada Vale", steps: "friend, victims" })],
    ["who was done away with by a date of Ada Vale in season 2", form({ start: "Ada Vale", steps: "date, victims", seasons: 2 })],
    // a verb phrase that ends in "the ... of", with the verb's object as the owner of the noun, or in the passive with the noun as subject
    ["who took Ben Vale's life", [{ name: "relationships_of", arguments: { character: "Ben Vale", kind: "killed by" } }]],
    ["whose life did Fay Brook take", [{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "victims" } }]],
    ["Ada Vale's friends. Who took their lives?", form({ start: "Ada Vale", steps: "friends, killed by" })],
    ["Ada Vale's dates. Who took any of their lives?", form({ start: "Ada Vale", steps: "dates, killed by" })],
    ["who took the lives of Ada Vale's friends", form({ start: "Ada Vale", steps: "friends, killed by" })],
    ["who dated someone whose life was taken by Fay Brook", form({ start: "Fay Brook", steps: "victims, dated" })],
    ["which people had their lives taken by a friend of Ada Vale", form({ start: "Ada Vale", steps: "friend, victims" })],
    // a list of kinds of the type just said, set off by punctuation, spells that type out before "they" too, and is no step
    ["Think of everyone Ada Vale had a job with, bosses and colleagues alike. How many siblings do they have?", form({ start: "Ada Vale", steps: "job, siblings", show: "count" })],
    ["Ada Vale's work life: bosses, staff, colleagues. Who are their kids?", form({ start: "Ada Vale", steps: "work, kids" })],
    ["Ada Vale's family: parents, kids and siblings. How many friends do they have?", form({ start: "Ada Vale", steps: "family, friends", show: "count" })],
    // not a list of another type, which is a step
    ["Ada Vale's family, and the bosses and staff of them. Who did they date?", form({ start: "Ada Vale", steps: "family, bosses or staff, date" })],
    // "theirs" after "of" points back at the people so far, as "them" does
    ["think of everybody Ada Vale had a working relationship with, bosses and colleagues and so on, how many siblings of theirs are on the show?", form({ start: "Ada Vale", steps: "working, siblings", show: "count" })],
    ["Ada Vale's dates, their bosses, and which friends of theirs", form({ start: "Ada Vale", steps: "dates, bosses, friends" })],
    ["Ada Vale's friends. Who are the enemies of theirs?", form({ start: "Ada Vale", steps: "friends, enemies" })],
    // a verb and its particle with the object between them
    ["Ada Vale's friends. Who bumped them off?", form({ start: "Ada Vale", steps: "friends, killed by" })],
    ["who bumped Ben Vale off", [{ name: "relationships_of", arguments: { character: "Ben Vale", kind: "killed by" } }]],
    // the same of a regular verb, whose past the schema does not list
    ["who caused the death of Ben Vale", [{ name: "relationships_of", arguments: { character: "Ben Vale", kind: "killed by" } }]],
    ["whose death did Fay Brook cause", [{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "victims" } }]],
    ["whose deaths were caused by a friend of Ada Vale", form({ start: "Ada Vale", steps: "friend, victims" })],
    ["who caused the deaths of Ada Vale's friends", form({ start: "Ada Vale", steps: "friends, killed by" })],
    // "a villain" of whom a role is said is one of the group: the question asks for the other end of the role
    ["which people had a villain as a former spouse", form({ start: "antagonist", steps: "former spouse" })],
    ["who has a villain for a mother or father", form({ start: "antagonist", steps: "children" })],
    ["whose husband or wife was a villain in season 2", form({ start: "antagonist", steps: "husband or wife", seasons: 2 })],
    ["who has a villain as a boss", form({ start: "antagonist", steps: "employees" })],
    // a second word for the same group, joined to the first, says the group again
    ["who did the villains and baddies kill", form({ start: "antagonist", steps: "victims" })],
    ["which villains or criminals never married", form({ start: "antagonist", steps: "married", show: "none" })],
    ["how many friends do the kids and the teenagers have", form({ start: "child", steps: "friends", show: "count" })],
    ["which of the kids or teens has the most friends", form({ start: "child", steps: "friends", show: "rank" })],
    ["who are the parents of the kids and teens", form({ start: "child", steps: "parents" })],
    // what a relationship ended in is what it is, and the kind it was before adds nothing
    ["whose marriage to Ben Vale ended in divorce", [{ name: "relationships_of", arguments: { character: "Ben Vale", kind: "divorce" } }]],
    ["which people had a marriage to one of the villains that ended in divorce", form({ start: "antagonist", steps: "divorce" })],
    ["how many of the housewives' marriages ended with a divorce", form({ start: "housewife", steps: "divorce", show: "count" })],
    // a noun with its article straight after the person word is the subject of the verb after the name
    ["who was in conflict with anyone that a child of Ben Vale has dated", form({ start: "Ben Vale", steps: "child, dated, conflict" })],
    ["who killed anyone that a friend of Ada Vale worked for", form({ start: "Ada Vale", steps: "friend, boss, killed by" })],
    ["who is friends with anyone a child of Ben Vale dated", form({ start: "Ben Vale", steps: "child, dated, friends" })],
    ["who is friends with anyone who is a child of Ben Vale", form({ start: "Ben Vale", steps: "child, friends" })],
    ["to whom have the people that carried on an affair with Ada Vale been wed", form({ start: "Ada Vale", steps: "affair, wed" })],
    // straight after "who" one verb may stand that only carries the kind word
    ["which characters were friends with someone who died at the hands of Fay Brook", form({ start: "Fay Brook", steps: "victims, friends" })],
    ["which characters were at odds with anyone who shared a workplace with a colleague of Fay Brook", form({ start: "Fay Brook", steps: "colleague, workplace, at odds with" })],
    ["which characters were at odds with someone who died at the hands of a son or daughter of Ben Vale", form({ start: "Ben Vale", steps: "son or daughter, victims, at odds with" })],
    ["the people who died at the hands of Fay Brook, who had they been feuding with", form({ start: "Fay Brook", steps: "victims, feuding" })],
    // a phrase of belonging with "as" says the kind word after it of the person word
    ["which people were killed by someone Ada Vale counts as a friend", form({ start: "Ada Vale", steps: "friend, victims" })],
    ["who dated anyone Ada Vale regarded as an enemy", form({ start: "Ada Vale", steps: "enemy, dated" })],
    // "at odds" with its "with" moved to the front
    ["with whom were Fay Brook's staff at odds", form({ start: "Fay Brook", steps: "staff, at odds" })],
    ["with which characters were the sons and daughters of anyone who employed Gus at odds", form({ start: "Gus", steps: "boss, sons or daughters, at odds" })],
    // a person word joined to the people reached by "on" or "among" is one of them
    ["which people shared a workplace with a colleague of someone on Fay Brook's staff", form({ start: "Fay Brook", steps: "staff, colleague, workplace" })],
    ["who dated anyone among Ada Vale's friends", form({ start: "Ada Vale", steps: "friends, dated" })],
    // a phrase of a directed kind in a chain takes its end from word order too
    ["by which characters were the villains slain", form({ start: "antagonist", steps: "killed by" })],
    ["who slew the villains", form({ start: "antagonist", steps: "killed by" })],
    ["which people took the life of someone Ada Vale counted as a friend", form({ start: "Ada Vale", steps: "friend, killed by" })],
    ["by whom were the victims of Ada Vale's friends slain", form({ start: "Ada Vale", steps: "friends, victims, killed by" })],
    // a clause with two auxiliaries is a step as one with one is
    ["who is friends with someone who had been working for Fay", form({ start: "Fay Brook", steps: "employees, friends" })],
    ["who is friends with someone who was working for Fay", form({ start: "Fay Brook", steps: "employees, friends" })],
    ["the kids of anyone who has been married to Ben Vale", form({ start: "Ben Vale", steps: "married, kids" })],
    ["who did Ada's enemies kill", form({ start: "Ada Vale", steps: "enemies, victims" })],
    ["who have Gus's bosses worked for", form({ start: "Gus", steps: "bosses, boss" })],
    ["who did Cal's parents marry", form({ start: "Cal Vale", steps: "parents, marry" })],
    ["who is Ada's husband married to", form({ start: "Ada Vale", steps: "husband, married" })],
    ["who has Ada's cousin married", form({ start: "Ada Vale", steps: "cousin, married" })],
    ["who did the killers of Ada's husband kill", form({ start: "Ada Vale", steps: "husband, killers, victims" })],
    ["who married the rivals of Fay", form({ start: "Fay Brook", steps: "rivals, married" })],
    // a word that takes its kind from the kind word before it is part of that step
    ["who did Ada's affair partners date", form({ start: "Ada Vale", steps: "affair partners, date" })],
    ["who have Ada's romantic partners worked for", form({ start: "Ada Vale", steps: "romantic partners, boss" })],
    ["the kids of Fay's business partners", form({ start: "Fay Brook", steps: "business partners, kids" })],
    ["the partners of Ada's enemies", form({ start: "Ada Vale", steps: "enemies, partners" })],
    // a name and then kind phrases, with no verb to make a sentence: steps in order
    ["fay brook victims kids", form({ start: "Fay Brook", steps: "victims, kids" })],
    ["ada vale husband killed by", form({ start: "Ada Vale", steps: "husband, killed by" })],
    ["ada vale husband killed who", form({ start: "Ada Vale", steps: "husband, victims" })],
    ["ada vale friends' bosses", form({ start: "Ada Vale", steps: "friends, bosses" })],
    ["ada vale friends of friends", form({ start: "Ada Vale", steps: "friends, friends" })],
    // the same word twice running is two steps: the friends of the friends
    ["ada vale friends friends", form({ start: "Ada Vale", steps: "friends, friends" })],
    ["gus bosses bosses kids", form({ start: "Gus", steps: "bosses, bosses, kids" })],
    // the two halves of one role side by side are that role, the "or" left out
    ["ada vale friends husbands wives", form({ start: "Ada Vale", steps: "friends, husbands or wives" })],
    ["gus bosses mom dad", form({ start: "Gus", steps: "bosses, mom or dad" })],
    ["ada vale husbands' wives", form({ start: "Ada Vale", steps: "husbands, wives" })],
    ["ada vale parents kids", form({ start: "Ada Vale", steps: "parents, kids" })],
    ["cal vale parents enemies season 2", form({ start: "Cal Vale", steps: "parents, enemies", seasons: 2 })],
    ["gus boss other employees", form({ start: "Gus", steps: "boss, employees" })],
    ["ada vale husband other marriages", form({ start: "Ada Vale", steps: "husband, marriages" })],
    ["fay brook victims killers victims", form({ start: "Fay Brook", steps: "victims, killers, victims" })],
    // a relative clause on a person word: the kind word inside it is a step
    ["who are the friends of the people working for Fay", form({ start: "Fay Brook", steps: "employees, friends" })],
    ["which people were friends with someone employed by Fay", form({ start: "Fay Brook", steps: "employees, friends" })],
    ["who did the people Ada was married to kill", form({ start: "Ada Vale", steps: "married, victims" })],
    ["who had an affair with someone Ada dated", form({ start: "Ada Vale", steps: "dated, affair" })],
    ["who did whoever killed Ben Vale work for", form({ start: "Ben Vale", steps: "killed by, boss" })],
    ["who are the kids of the person who hired Gus", form({ start: "Gus", steps: "boss, kids" })],
    ["who are the parents of anyone romantically involved with Cal", form({ start: "Cal Vale", steps: "romantically, parents" })],
    ["who killed the people Ada's husband dated", form({ start: "Ada Vale", steps: "husband, dated, killed by" })],
    ["who was killed by the people who killed Ada's husband", form({ start: "Ada Vale", steps: "husband, killed by, victims" })],
    ["who are the enemies of those who were friends of Ada", form({ start: "Ada Vale", steps: "friends, enemies" })],
    // not a person word's clause: the verb is the sentence's own
    ["by which people were friends of Ada employed", form({ start: "Ada Vale", steps: "friends, boss" })],
    ["which people were employed by a friend of Ada's", form({ start: "Ada Vale", steps: "friend, employees" })],
    // kind words joined by "or", "and" or a comma are one step
    ["who are the sons or daughters of Ada's friends", form({ start: "Ada Vale", steps: "friends, sons or daughters" })],
    ["who dated or had an affair with Fay's victims", form({ start: "Fay Brook", steps: "victims, dated or affair" })],
    ["who do the people Ada dated or married work for", form({ start: "Ada Vale", steps: "dated or married, boss" })],
    ["the husbands or wives of Cal's parents", form({ start: "Cal Vale", steps: "parents, husbands or wives" })],
    ["the spouses, current or former, of Ada's enemies", form({ start: "Ada Vale", steps: "enemies, spouses or former" })],
    ["who has the most husbands or wives", form({ steps: "husbands or wives", show: "rank" })],
    ["how many sons and daughters does Ada have", form({ start: "Ada Vale", steps: "sons or daughters", show: "count" })],
    // "ex-" before a plural
    ["the ex-wives of Ben Vale's killers", form({ start: "Ben Vale", steps: "killers, ex-wives" })],
    ["who are Ada's ex-husbands friends with", form({ start: "Ada Vale", steps: "ex-husbands, friends" })],
    // a pronoun stands for the person already named, and steps hang on it as on the name
    ["Ada had a rough year, so who are the friends of her kids", form({ start: "Ada Vale", steps: "kids, friends" })],
    ["besides Ben, who are the parents of his children", form({ start: "Ben Vale", steps: "children, parents" })],
    ["Ada was popular, so who killed her friends", form({ start: "Ada Vale", steps: "friends, killed by" })],
    ["With whom, besides Ada, did anyone she dated have an affair", form({ start: "Ada Vale", steps: "dated, affair" })],
    // "her" after a clause's kind word is the person, not what is hers
    ["Ada got a job, so who did the person that hired her marry", form({ start: "Ada Vale", steps: "boss, marry" })],
    // the name said again
    ["besides ada, who are the kids of ada's friends", form({ start: "Ada Vale", steps: "friends, kids" })],
    // after a step that names a kind of person a pronoun may mean that person: as before
    ["Ada's husband, who are his enemies", form({ start: "Ada Vale", steps: "husband, enemies" })],
    // "they", "their", "those people", and a kind word said again, carry the chain on
    ["whoever Cal dated, who are their parents", form({ start: "Cal Vale", steps: "dated, parents" })],
    ["Fay is trouble: whoever she killed, who were they married to", form({ start: "Fay Brook", steps: "victims, married" })],
    ["Ada has kids, and who are they friends with", form({ start: "Ada Vale", steps: "kids, friends" })],
    ["Ada had bosses, so who did those bosses marry", form({ start: "Ada Vale", steps: "bosses, marry" })],
    ["Fay killed some people; who were those victims married to", form({ start: "Fay Brook", steps: "victims, married" })],
    ["Ben was killed by someone. Who did that killer work for?", form({ start: "Ben Vale", steps: "killed by, boss" })],
    ["take Ada's friends, then their kids, then tell me who those kids dated", form({ start: "Ada Vale", steps: "friends, kids, dated" })],
    ["find the people Fay killed, then whoever hired them, and who did those people marry", form({ start: "Fay Brook", steps: "victims, boss, marry" })],
    // what comes before the word that opens the question sets the scene
    ["I lose track of this family, so who are the kids of Ada's friends", form({ start: "Ada Vale", steps: "friends, kids" })],
    ["I love a good feud, so who are the enemies of Ada's husband", form({ start: "Ada Vale", steps: "husband, enemies" })],
    // a comma inside the question does not cut it
    ["who are the spouses, past and present, of Cal's parents", form({ start: "Cal Vale", steps: "parents, spouses" })],
    // a kind said in more than one word (the schema's phrases) is one step
    ["who went out with Ada's friends", form({ start: "Ada Vale", steps: "friends, went out with" })],
    ["the people Ada went out with, who do they work for", form({ start: "Ada Vale", steps: "went out with, boss" })],
    ["who is at odds with someone Ada went out with", form({ start: "Ada Vale", steps: "went out with, at odds with" })],
    ["how many people are at odds with Fay", form({ start: "Fay Brook", steps: "at odds with", show: "count" })],
    ["who has gone out with the most people", form({ steps: "gone out with", show: "rank" })],
    // a role's phrase names the role of who comes before it, and the other end of who comes after
    ["who were the people working for Fay killed by", form({ start: "Fay Brook", steps: "employees, killed by" })],
    ["who died at the hands of someone in love with Ada", form({ start: "Ada Vale", steps: "love, victims" })],
    // counts: people, where relationships_of counts relationships
    ["how many kids does Ada have", form({ start: "Ada Vale", steps: "kids", show: "count" })],
    ["how many people did Fay kill", form({ start: "Fay Brook", steps: "victims", show: "count" })],
    // rankings
    ["who has the most enemies", form({ steps: "enemies", show: "rank" })],
    ["who killed the most people", form({ steps: "victims", show: "rank" })],
    ["which kids have the most friends in season 2", form({ start: "child", steps: "friends", show: "rank", seasons: 2 })],
    ["who has the fewest friends", form({ steps: "friends", show: "rank", limit: "all" })],
    // two people named and people of a kind asked for, in the plural: the ones both have
    ["which friends do Ada Vale and Fay Brook have", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "common" })],
    ["who are the kids Ada Vale and Ben Vale have together", form({ start: "Ada Vale, Ben Vale", steps: "kids", show: "common" })],
    ["who are the parents of Ada Vale and Ben Vale", form({ start: "Ada Vale, Ben Vale", steps: "parents", show: "common" })],
    ["who has more enemies, Ada or Fay", form({ start: "Ada Vale, Fay Brook", steps: "enemies", show: "rank" })],
    // a word of size said of a number ranks, where "number of" alone counts
    ["which kids have the largest number of friends", form({ start: "child", steps: "friends", show: "rank" })],
    ["who has the greatest number of enemies", form({ steps: "enemies", show: "rank" })],
    ["who has the smallest number of friends", form({ steps: "friends", show: "rank", limit: "all" })],
    ["who has a larger number of friends, Ada or Fay", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "rank" })],
    ["what is the number of people Fay killed", form({ start: "Fay Brook", steps: "victims", show: "count" })],
    // a comparative between two names, or against everyone
    ["Ada or Fay, who has the bigger circle of friends", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "rank" })],
    ["between Ada and Fay, whose list of friends is longer", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "rank" })],
    ["who has fewer friends, Ada or Fay", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "rank", limit: "all" })],
    ["who is friends with more people than anyone else", form({ steps: "friends", show: "rank" })],
    ["among the kids, who dated more people than any of the others", form({ start: "child", steps: "dated", show: "rank" })],
    ["who has the most relationships in the first two seasons", form({ show: "rank", seasons: "1-2" })],
    // what two people share
    ["who do Ada and Fay both know", form({ start: "Ada Vale, Fay Brook", show: "common" })],
    ["what do Ada and Fay have in common", form({ start: "Ada Vale, Fay Brook", show: "common" })],
    ["who did Ada and Fay both date", form({ start: "Ada Vale, Fay Brook", steps: "date", show: "common" })],
    // the same word before each name asks the question of each
    ["who is connected to Ada and to Fay", form({ start: "Ada Vale, Fay Brook", show: "common" })],
    ["which people are friends with Ada and also with Fay", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "common" })],
    ["who turns up among Ada's friends and among Fay's", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "common" })],
    // "each", "the same", "all three"
    ["who do Ada and Fay each know", form({ start: "Ada Vale, Fay Brook", show: "common" })],
    ["ada fay same friends", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "common" })],
    ["who is a kid of all three of Ada, Ben and Fay", form({ start: "Ada Vale, Ben Vale, Fay Brook", steps: "kid", show: "common" })],
    // a verb said of the names together takes its side from where they stand
    ["who do Ada and Fay both work for", form({ start: "Ada Vale, Fay Brook", steps: "boss", show: "common" })],
    ["who works for both Ada and Fay", form({ start: "Ada Vale, Fay Brook", steps: "employees", show: "common" })],
    ["who was hired by Ada and by Fay too", form({ start: "Ada Vale, Fay Brook", steps: "employees", show: "common" })],
    ["who killed both Ben and Cal", form({ start: "Ben Vale, Cal Vale", steps: "killed by", show: "common" })],
    // in a comparison the names answer "who"
    ["who killed more people, Ada or Fay", form({ start: "Ada Vale, Fay Brook", steps: "victims", show: "rank" })],
    ["who was killed by more people, Ben or Cal", form({ start: "Ben Vale, Cal Vale", steps: "killed by", show: "rank" })],
    // a kind word from before the question opens sets the scene: for a count, a
    // comparison, and what people share
    ["Ada Vale went through a few jobs, so I'm wondering how many friends she had in total", form({ start: "Ada Vale", steps: "friends", show: "count" })],
    ["thinking about the dads here, does Ada Vale or Fay Brook have more friends", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "rank" })],
    ["been thinking about the dads here, does Ada Vale or Fay Brook have more friends", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "rank" })],
    ["here's one I couldn't work out: who counts as a friend of both Ada Vale and Fay Brook", form({ start: "Ada Vale, Fay Brook", steps: "friend", show: "common" })],
    // a possessive on the name before the question opens, and a pronoun after it
    ["I can never keep Ada Vale's weddings straight, so how many different people has she been married to", form({ start: "Ada Vale", steps: "married", show: "count" })],
    ["Ada Vale's family is a mess, so how many relatives does she have", form({ start: "Ada Vale", steps: "relatives", show: "count" })],
    // but a pronoun may mean the one person the step names
    ["Ada Vale's husband was a crook, so who did he work for", form({ start: "Ada Vale", steps: "husband, boss" })],
    // a question that opens with its verb
    ["do any of the housewives have no kids", form({ start: "housewife", steps: "kids", show: "none" })],
    // what two people share, when it is not the tie between them
    ["what friends do Ada and Fay share", form({ start: "Ada Vale, Fay Brook", steps: "friends", show: "common" })],
    // who has none
    ["which kids never had an affair", form({ start: "child", steps: "affair", show: "none" })],
    ["who has no enemies in season 1", form({ steps: "enemies", show: "none", seasons: 1 })],
    // other words for none: "nobody", "zero", and "-less" on a kind word
    ["villains who dated nobody", form({ start: "antagonist", steps: "dated", show: "none" })],
    ["villains with zero kills", form({ start: "antagonist", steps: "victims", show: "none" })],
    ["which housewives are childless", form({ start: "housewife", steps: "child", show: "none" })],
    ["friendless villains", form({ start: "antagonist", steps: "friend", show: "none" })],
    ["neighbors nobody worked for", form({ start: "neighbor", steps: "employees", show: "none" })],
    ["among the villains, who is nobody's parent", form({ start: "antagonist", steps: "children", show: "none" })],
    // an unnamed person straight before the verb, after the group, is its subject: the group is acted on
    ["which villains went without anyone employing them", form({ start: "antagonist", steps: "boss", show: "none" })],
    ["which of the villains had no one killing them", form({ start: "antagonist", steps: "killed by", show: "none" })],
    ["which of the villains did nobody kill", form({ start: "antagonist", steps: "killed by", show: "none" })],
    // in the passive that person is the one acted on, and the group acts
    ["by which of the villains was no one employed", form({ start: "antagonist", steps: "employees", show: "none" })],
    ["by which of the villains was nobody killed", form({ start: "antagonist", steps: "victims", show: "none" })],
    ["which villains was nobody employed by", form({ start: "antagonist", steps: "employees", show: "none" })],
    // with the person after the verb the group acts, as before
    ["which villains killed nobody", form({ start: "antagonist", steps: "victims", show: "none" })],
    // that the role is denied changes nothing about whose it is
    ["which of the villains was not the boss of anyone", form({ start: "antagonist", steps: "employees", show: "none" })],
    ["which of the villains was never the boss of anyone", form({ start: "antagonist", steps: "employees", show: "none" })],
    ["who among the villains was not the mother of anyone", form({ start: "antagonist", steps: "children", show: "none" })],
    // "not" and "n't" before the kind word, where the question is asked
    ["which villains didn't kill anyone", form({ start: "antagonist", steps: "victims", show: "none" })],
    ["which of the housewives don't have any kids", form({ start: "housewife", steps: "kids", show: "none" })],
    ["who among the kids is not married to anyone", form({ start: "child", steps: "married", show: "none" })],
    ["which kids isnt married", form({ start: "child", steps: "married", show: "none" })],
    ["who doesn't have any enemies", form({ steps: "enemies", show: "none" })],
    // "having killed" is not a passive
    ["which of the neighbors are not on record as having killed anybody", form({ start: "neighbor", steps: "victims", show: "none" })],
    // a "not" before the question opens, or after its kind word, is not said of it
    ["not every villain is a killer, so which of the villains didn't kill anybody", form({ start: "antagonist", steps: "victims", show: "none" })],
    ["not counting affairs, who has the most enemies", form({ steps: "enemies", show: "rank" })],
    ["who has the most enemies, not counting family", form({ steps: "enemies", show: "rank" })],
    ["who did the housewives date in season 2, just dating, not affairs", form({ start: "housewife", steps: "date", seasons: 2 })],
    // the question opens at the question word that begins a clause
    ["romance isn't what the villains are known for, but which of them never married", form({ start: "antagonist", steps: "married", show: "none" })],
    // a group to start from
    ["the kids' parents", form({ start: "child", steps: "parents" })],
    ["the parents of the villains", form({ start: "antagonist", steps: "parents" })],
    // some of a group is the group
    ["which characters are the kids of one of the villains", form({ start: "antagonist", steps: "kids" })],
    // a kind said of a group, in a question that asks who and not which of the group
    ["who did the villains kill", form({ start: "antagonist", steps: "victims" })],
    ["who killed the villains", form({ start: "antagonist", steps: "killed by" })],
    ["by whom were the villains killed", form({ start: "antagonist", steps: "killed by" })],
    ["which people died at the hands of any of the villains", form({ start: "antagonist", steps: "victims" })],
    ["who have the kids worked for", form({ start: "child", steps: "boss" })],
    ["who works for the housewives in season 2", form({ start: "housewife", steps: "employees", seasons: 2 })],
    ["who did the neighbours have affairs with", form({ start: "neighbor", steps: "affairs" })],
    ["which people went out with one of the housewives", form({ start: "housewife", steps: "went out with" })],
    // a group and then a word that names people, with nothing else
    ["villains victims season 2", form({ start: "antagonist", steps: "victims", seasons: 2 })],
    ["housewives employees", form({ start: "housewife", steps: "employees" })],
    // a word that is a group and a kind: "the" before it, or leading the question
    ["who were the kids married to", form({ start: "child", steps: "married" })],
    ["villain with most kills", form({ start: "antagonist", steps: "victims", show: "rank" })],
    ["villains with no spouse", form({ start: "antagonist", steps: "spouse", show: "none" })],
    ["kids who never married", form({ start: "child", steps: "married", show: "none" })],
    ["which is the villain with the most kills", form({ start: "antagonist", steps: "victims", show: "rank" })],
    ["which of the younger kids has the most friends", form({ start: "child", steps: "friends", show: "rank" })],
    // "them" is the group said last before it
    ["the show had some scary villains, so which of them killed the most people", form({ start: "antagonist", steps: "victims", show: "rank" })],
    ["some of the kids grow up, so who were any of them married to", form({ start: "child", steps: "married" })],
    // the group's own clause says which end of the kind it is at
    ["whenever one of the villains got killed, who was it that did the killing", form({ start: "antagonist", steps: "killed by" })],
    // the kind asked about is the one said after the question opens
    ["affairs aside, which of the housewives has the most friends", form({ start: "housewife", steps: "friends", show: "rank" })],
    // a role said of the group itself asks for the other end
    ["who has one of the kids as a parent", form({ start: "child", steps: "children" })],
    ["which people have one of the housewives as their mother or step-mother", form({ start: "housewife", steps: "children" })],
    ["which of the housewives was never a mother to anyone", form({ start: "housewife", steps: "children", show: "none" })],
    // an unnamed person just before a role's phrase is the one it is said of
    ["which neighbors never had anyone working for them", form({ start: "neighbor", steps: "employees", show: "none" })],
    ["Fay Brook had staff, so how many people actually worked for her", form({ start: "Fay Brook", steps: "employees", show: "count" })],
    ["how many people did Fay Brook work for", form({ start: "Fay Brook", steps: "boss", show: "count" })],
  ])("%s", (q, calls) => {
    expect(routeByRules(kg, q)).toEqual(calls);
  });

  test.each([
    // One lookup answers these, so they stay with the tool that did before.
    ["Ada's husband", "relationships_of"],
    ["Ada's ex husband", "relationships_of"],
    ["Ada's adopted son", "relationships_of"],
    ["Fay's murder victims", "relationships_of"],
    ["Ada's dating partners", "relationships_of"],
    ["who are the people Ada dated", "relationships_of"],
    ["the people who work for Fay", "relationships_of"],
    // The same kind said twice in a bare run is one step, not two.
    ["fay brook victims killed", "relationships_of"],
    ["ada vale ex-husbands divorce", "relationships_of"],
    ["fay brook employees staff", "relationships_of"],
    ["ada vale friends list", "relationships_of"],
    // A word joined by "or", "and" or a comma is another word for the same step.
    ["Ada's ex-husbands or ex-wives", "relationships_of"],
    ["Ada's kids, step-kids included", "relationships_of"],
    // Words that point back with nothing further asked of them, and a kind word said
    // again that is not the step before it.
    ["Ada has kids, so who are they", "relationships_of"],
    ["Ada's kids, who are those kids", "relationships_of"],
    ["Ada has enemies, so who killed those friends", "relationships_of"],
    // A pronoun before the name stands for no one yet.
    ["all about his work, who are Ben Vale's bosses", "relationships_of"],
    // The question is put to the name; the pronoun after it adds to that.
    ["who is Ada married to, her husband I mean", "relationships_of"],
    ["who killed Ben Vale", "relationships_of"],
    // One word for the two names, or a different word before each, asks about the pair.
    ["how are Ada and Fay connected", "connection_between"],
    ["what is the connection between Ada and Fay", "connection_between"],
    ["what is the relationship of Ada to Fay", "connection_between"],
    ["who introduced Ada to Fay", "connection_between"],
    ["do Ada and Fay know each other", "connection_between"],
    // One tie that two people share is the tie between them.
    ["Ada and Fay share what relationship", "connection_between"],
    ["what connection do Ada and Fay share", "connection_between"],
    // "both" before the question opens is not said of the two named after it.
    ["they're both trouble, but how are Ada and Fay connected", "connection_between"],
    // "no longer", "at least" and "more than three" do not rank.
    ["Ada and Fay are no longer friends", "connection_between"],
    ["who has more than three kids", "search_story"],
    ["Ada and Fay", "connection_between"],
    ["how is cal related to gus", "connection_between"],
    ["villains", "list_characters"],
    // The group is what the question asks for, and a list of the others does not answer it.
    ["which villains killed someone", "search_story"],
    ["who among the villains killed someone", "search_story"],
    // Under "most" or "never", the group is not the one asked about.
    ["who never worked for the housewives", "search_story"],
    ["who did the housewives date the most", "search_story"],
    // "not" after a kind word that is a verb is said of something else.
    ["which villains killed but didn't marry", "search_story"],
    // Not a question about who.
    ["what do the housewives think about marriage", "search_story"],
    // A kind word from before the question opened is not said of the group: the question
    // asks for the group, and what came before it set the scene.
    ["there are so many children here, who are all the kids", "list_characters"],
    // "each other" names no group: it asks for the rivals two by two.
    ["who were rivals with each other in season 2", "list_relationships"],
    // A role with no other end to ask for.
    ["which of the housewives was never a wife to anyone", "search_story"],
    // After an article, a group word before one that names people describes them.
    // Two kinds between them are not one kind to list.
    ["who had the family feuds", "search_story"],
    ["all the affairs", "list_relationships"],
    ["the garden party", "search_story"],
  ])("%s stays with %s", (q, tool) => {
    expect(routeByRules(kg, q)[0]!.name).toBe(tool);
  });

  test.each([
    // A phrase is passed whole.
    ["who did Ada go out with", "go out with"],
    ["who is Cal going out with", "going out with"],
    ["who is at odds with Ada", "at odds with"],
    // A role's phrase: the role of the person before it, the other end of the person after it.
    ["who does Ada work for", "boss"],
    ["who works for Fay", "employees"],
    ["who works under Gus", "employees"],
    ["Ada was hired by whom", "boss"],
    ["who was hired by Fay", "employees"],
    ["who was Ben killed by", "killed by"],
    ["who was killed by Fay", "victims"],
    ["who did Ben die at the hands of", "killed by"],
    ["who died at the hands of Fay", "victims"],
    // The same role in a word and in a phrase is one step.
    ["ada vale boss work for", "boss"],
    // The words of a phrase apart are not the phrase.
    ["where does Ada work", "work"],
    ["who does Ada work with", "work with"],
  ])("%s asks one person for %s", (q, kind) => {
    const [call] = routeByRules(kg, q);
    expect([call!.name, call!.arguments.kind]).toEqual(["relationships_of", kind]);
  });

  test.each([
    // Kind phrases that no rule made a chain of are one kind when they say the same
    // thing, when one narrows the other, and when one is the other ended.
    ["who did Fay kill, her victims I mean", "victims"],
    ["which of her husbands did Ada marry first", "husbands"],
    ["from which spouses has Ada been divorced", "divorced"],
    // The whole type and then kinds of it: the whole type. One kind and then the word
    // for its whole type: the kind.
    ["who has Ada had work ties with, such as coworkers", "work"],
    ["which colleagues did Ada work with", "colleagues"],
    // A word that names the tie and no person, beside a kind of its type: the kind.
    ["Ada has had quite a career. Who were her coworkers?", "coworkers"],
    ["who are Ada's work colleagues", "colleagues"],
    // A list of several kinds of the type spells the whole type out, wherever it stands.
    ["Pull up everybody in Ada's work life: bosses, underlings, colleagues.", "work"],
    ["who are all the people Ada had a working relationship with, bosses, staff, coworkers?", "working"],
    ["Bosses, coworkers, underlings, anyone like that: give me everyone Ada knew professionally.", "professionally"],
    ["which bosses, staff and colleagues were in Ada's working life", "working"],
    ["name the bosses, underlings and coworkers in Ada's work life", "work"],
    ["Ada's relatives: parents, siblings, the lot", "relatives"],
    // A kind word said before the question opens sets the scene.
    ["I adore my sister, so who is Ada married to", "married"],
    ["her work life is a mess, so who exactly is Ada divorced from", "divorced"],
    ["Ada had a rough marriage, did she have any kids", "kids"],
    // Unless the question says no kind word after it opens.
    ["Ada's husband, who is he", "husband"],
    // A pronoun for one person does not mean several.
    ["Ada's kids are a handful, so who is her husband", "husband"],
    // A pronoun for the person, as an object in a later clause than the name, stands where
    // the person stands for the verb.
    ["Ben dies in the story. Who's the one that kills him?", "killed by"],
    ["Ben was feared. Who was killed by him?", "victims"],
    ["Fay ran the place, so who worked for her?", "employees"],
    ["Ada had kids. Who killed her?", "killed by"],
    ["Ben was a nasty man. Who did he kill?", "victims"],
    // A role noun is not its verb.
    ["who were the employees Fay had", "employees"],
    ["who employed Ada", "boss"],
  ])("%s asks one person for %s", (q, kind) => {
    const [call] = routeByRules(kg, q);
    expect([call!.name, call!.arguments.kind]).toEqual(["relationships_of", kind]);
  });

  test("the whole type with a list of its kinds reads as the whole type", () => {
    const [call] = routeByRules(kg, "who has Ada had work ties with, such as bosses or doctors");
    const r = relationshipsOf(kg, call!.arguments);
    expect([r.understood.kind, r.misread]).toEqual(["employment", []]);
  });

  test.each([
    // Otherwise they are passed together, and the tool says it could not tell what was asked.
    ["which sister is Ada married to", "sister, married"],
    ["who are Ada's friends, family included", "friends, family"],
  ])("%s is passed whole and not understood", (q, kind) => {
    const [call] = routeByRules(kg, q);
    expect([call!.name, call!.arguments.kind]).toEqual(["relationships_of", kind]);
    expect(relationshipsOf(kg, call!.arguments).misread).toEqual(["kind"]);
  });

  test("a list of kind words about one person is passed whole", () => {
    expect(routeByRules(kg, "Ada's sons or daughters")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "sons or daughters" } }]);
    expect(routeByRules(kg, "who are Ada's kids, step-kids included")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "kids or stepkids" } }]);
    // Straight after "or", a kind word of another type is still an alternative, and the tool says it has no one filter for the two.
    const mixed = routeByRules(kg, "who has the most friends or enemies");
    expect(mixed).toEqual(form({ steps: "friends or enemies", show: "rank" }));
    expect(followRelationships(kg, mixed[0]!.arguments).misread).toEqual(["steps"]);
    expect(relationshipsOf(kg, routeByRules(kg, "Ada's friends or enemies")[0]!.arguments).misread).toEqual(["kind"]);
    // One word, one kind: as before.
    expect(routeByRules(kg, "Ada's ex husband")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "ex" } }]);
  });

  // A pronoun that cannot be the person a kind word names, or that follows what the one
  // named is and not someone they have, is the one named.
  test.each([
    ["Ada Vale had a husband. Who killed her?", "killed by"],
    ["Ada Vale is a mother. Who killed her?", "killed by"],
    ["Ada Vale had a boss. Who employed her?", "boss"],
    ["Ada Vale's husband, who is her boss", "boss"],
  ])("%s asks the one named for %s", (q, kind) => {
    expect(routeByRules(kg, q)).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind } }]);
  });

  test("a season range goes to the tool that was already right", () => {
    expect(routeByRules(kg, "Addie's friends s1-2")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "friends", season: "1-2" } }]);
    expect(routeByRules(kg, "villains from season 2 on")).toEqual([{ name: "list_characters", arguments: { group: "villains", season: "2-8" } }]);
    expect(routeByRules(kg, "affairs before season 3")).toEqual([{ name: "list_relationships", arguments: { kind: "affairs", season: "1-2" } }]);
  });
});
