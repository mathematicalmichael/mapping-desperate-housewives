// A question that says a role of the person it names asks for the other end of that
// role: "Fay is the boss of whom" asks for Fay's employees. The wordings here are made
// up for these tests.

import { describe, expect, test } from "bun:test";
import { routeByRules } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
const of = (character: string, kind: string, season?: number | string) => [{ name: "relationships_of", arguments: season === undefined ? { character, kind } : { character, kind, season } }];
const follow = (args: Record<string, unknown>) => [{ name: "follow_relationships", arguments: args }];

describe("a role said of the person named asks for the other end", () => {
  test.each([
    // The person, "is", the role, and then the one asked about.
    ["Ada Vale is the mother of which characters?", of("Ada Vale", "children")],
    ["Gus has been an employee of whom?", of("Gus", "boss")],
    ["Fay was the employer of which people in season 3?", of("Fay Brook", "employees", 3)],
    ["Is Fay the boss of anyone?", of("Fay Brook", "employees")],
    // The person, "is", and "whose" before the role.
    ["Fay Brook was whose boss? Name everyone.", of("Fay Brook", "employees")],
    ["Ada Vale is whose mother", of("Ada Vale", "children")],
    ["Gus has been whose employee in season 2?", of("Gus", "boss", 2)],
    ["Ada Vale is a mother to whom?", of("Ada Vale", "children")],
    // The one asked about came first, and the clause ends with the preposition.
    ["Who is Ada Vale the mother of?", of("Ada Vale", "children")],
    ["Who was Fay a boss for in season 3?", of("Fay Brook", "employees", 3)],
    ["the people Fay is the boss of", of("Fay Brook", "employees")],
    // "whose" before the role, and the person after.
    ["Whose boss is Fay?", of("Fay Brook", "employees")],
    ["whose son is Cal Vale", of("Cal Vale", "parents")],
    // "as" straight after the person.
    ["Which people have Ada Vale as their mother?", of("Ada Vale", "children")],
    ["who has had Fay as a boss", of("Fay Brook", "employees")],
    // "for" does what "as" does, and so does "on" with an owner word.
    ["who has Ada Vale for a mother", of("Ada Vale", "children")],
    ["which people have had Fay for a boss", of("Fay Brook", "employees")],
    ["who had Gus on their payroll", of("Gus", "boss")],
    // A kind with no ends is the same from either side.
    ["Ada Vale is a friend of whom?", of("Ada Vale", "friend")],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test.each([
    // The role is said of someone else, and asked of the person named.
    ["Who is the boss of Gus?", of("Gus", "boss")],
    ["Who is Gus's boss?", of("Gus", "boss")],
    ["Who does Gus have as a boss?", of("Gus", "boss")],
    ["Who is the mother of Cal Vale in season 2?", of("Cal Vale", "mother", 2)],
    // A possessive says whose the people are, whatever preposition a season phrase leaves.
    ["Ada Vale's kids for season 3", of("Ada Vale", "kids", 3)],
    ["show me Fay Brook's employees for seasons 2-3", of("Fay Brook", "employees", "2-3")],
  ])("not where the role is someone else's: %s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("a count or a comparison is of the other end too", () => {
    expect(routeByRules(kg, "How many people is Fay the boss of?")).toEqual(follow({ start: "Fay Brook", steps: "employees", show: "count" }));
    expect(routeByRules(kg, "Fay is the boss of how many people?")).toEqual(follow({ start: "Fay Brook", steps: "employees", show: "count" }));
    expect(routeByRules(kg, "Who is a parent to more people, Ada Vale or Fay?")).toEqual(follow({ start: "Ada Vale, Fay Brook", steps: "children", show: "rank" }));
  });

  test("a role said to an unnamed person who heads the clause the person is in is a step from those people", () => {
    // "anyone Gus worked for" are the ones the parents are parents to: Gus's bosses' parents.
    expect(routeByRules(kg, "who is a parent to anyone Gus worked for")).toEqual(follow({ start: "Gus", steps: "boss, parent" }));
    expect(routeByRules(kg, "which people are a boss to someone Ada Vale married")).toEqual(follow({ start: "Ada Vale", steps: "married, boss" }));
    expect(routeByRules(kg, "who is mother or father to anybody who was friends with Ada Vale")).toEqual(follow({ start: "Ada Vale", steps: "friends, mother or father" }));
    // The person said to be it is still asked for the other end.
    expect(routeByRules(kg, "is Fay a boss to anyone")).toEqual(of("Fay Brook", "employees"));
  });

  test("the role, and the people at its other end said as well: they are what is asked for", () => {
    expect(routeByRules(kg, "how many kids is Ada Vale a mother to in season 2")).toEqual(follow({ start: "Ada Vale", steps: "kids", show: "count", seasons: 2 }));
    expect(routeByRules(kg, "which kids is Ada Vale the mother of")).toEqual(of("Ada Vale", "kids"));
  });

  test("the preposition gone to the front with the word that asks", () => {
    expect(routeByRules(kg, "to how many people is Fay Brook a boss")).toEqual(follow({ start: "Fay Brook", steps: "employees", show: "count" }));
    expect(routeByRules(kg, "of whom is Ada Vale the mother")).toEqual(of("Ada Vale", "children"));
    expect(routeByRules(kg, "to how many kids is Ada Vale a mother")).toEqual(follow({ start: "Ada Vale", steps: "kids", show: "count" }));
    expect(routeByRules(kg, "to which people is Ada Vale's husband a boss")).toEqual(follow({ start: "Ada Vale", steps: "husband, employees" }));
  });

  test("a role said of several unnamed people is the person's own", () => {
    expect(routeByRules(kg, "Fay Brook was the boss of several people. how many people did those workers marry?")).toEqual(follow({ start: "Fay Brook", steps: "employees, marry", show: "count" }));
  });

  test("two kinds that nothing joins are not two steps of a count", () => {
    expect(routeByRules(kg, "how many friends did Ada Vale marry")).toEqual(of("Ada Vale", "friends, marry"));
  });

  test.each([
    // "wife" says which of the two a spouse is. Said of the person named, there is nothing
    // to tell apart: whoever is her spouse is the one she is the wife of.
    ["Ada Vale is the wife of whom?", of("Ada Vale", "spouse")],
    ["Whose wife has Ada Vale been?", of("Ada Vale", "spouse")],
    ["Whose husband is Ben Vale, or was he at some point?", of("Ben Vale", "spouse")],
    ["Which people has Ada Vale been the wife of in season 2?", of("Ada Vale", "spouse", 2)],
    ["Whose sister is Ada Vale?", of("Ada Vale", "sibling")],
    ["how many people has Ada Vale been the wife of", follow({ start: "Ada Vale", steps: "spouse", show: "count" })],
    // Said of her wife, it is the role as before.
    ["who is Ada Vale's wife", of("Ada Vale", "wife")],
  ])("a role of a kind with no sides, said of the person named: %s", (q, calls) => {
    expect(routeByRules(kg, q)).toEqual(calls);
  });

  test("a role with no other end on record is not answered when it is said of someone else", () => {
    // The graph does not say who the husband is: not answered as "who did Gus work for".
    expect(routeByRules(kg, "whose wife did Gus work for")).toEqual([{ name: "search_story", arguments: { text: "wife work" } }]);
    expect(routeByRules(kg, "who has a wife who worked for Gus")).toEqual([{ name: "search_story", arguments: { text: "wife worked" } }]);
    // A role with another end is answered.
    expect(routeByRules(kg, "whose mother did Gus work for")).toEqual(follow({ start: "Gus", steps: "boss, children" }));
  });

  test("\"whose\" straight after the people spoken of says the role is theirs to have", () => {
    // "Fay was whose boss" has "was" between; here nothing stands between, and the role names the other end.
    expect(routeByRules(kg, "list each villain whose victim count is zero")).toEqual(follow({ start: "antagonist", steps: "victim", show: "none" }));
    expect(routeByRules(kg, "list each villain whose employee count is zero")).toEqual(follow({ start: "antagonist", steps: "employee", show: "none" }));
    expect(routeByRules(kg, "name the kids whose number of employees is zero")).toEqual(follow({ start: "child", steps: "employees", show: "none" }));
  });
});
