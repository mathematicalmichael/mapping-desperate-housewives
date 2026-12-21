// A kind word that only says more of the step beside it is not a step of its own. The
// wordings here are made up for these tests.

import { describe, expect, test } from "bun:test";
import { routeByRules } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
const of = (character: string, kind: string) => [{ name: "relationships_of", arguments: { character, kind } }];
const follow = (args: Record<string, unknown>) => [{ name: "follow_relationships", arguments: args }];

describe("how a relationship came about is not another step", () => {
  test.each([
    ["Which people are ex-wives of Ben Vale through divorce?", of("Ben Vale", "ex")],
    ["who are Ada Vale's friends through work", of("Ada Vale", "friends")],
    ["who are Ada Vale's friends via work", of("Ada Vale", "friends")],
    ["who is the sibling, by marriage, of someone employed by Fay?", follow({ start: "Fay Brook", steps: "employees, sibling" })],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("a person named after the word is a step", () => {
    expect(routeByRules(kg, "who did Ada Vale's husband meet through his boss")).toEqual(follow({ start: "Ada Vale", steps: "husband, boss" }));
  });

  test("what someone went through is a step", () => {
    expect(routeByRules(kg, "who did Ada Vale's husband go through a divorce with")).toEqual(follow({ start: "Ada Vale", steps: "husband, divorce" }));
  });

  test("\"killed by\" is one phrase, and what follows it a step", () => {
    expect(routeByRules(kg, "who was killed by Ada Vale's husband")).toEqual(follow({ start: "Ada Vale", steps: "husband, victims" }));
  });
});

describe("a verb that names only the type takes its kind from the noun said with it", () => {
  test.each([
    ["How many people has Ada Vale worked among as colleagues?", follow({ start: "Ada Vale", steps: "colleagues", show: "count" })],
    ["Which of the housewives worked among the most coworkers?", follow({ start: "housewife", steps: "coworkers", show: "rank" })],
    ["who has Gus worked among as a coworker", of("Gus", "coworker")],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("not where the noun is someone's, which is a step from them", () => {
    expect(routeByRules(kg, "who worked with Ada Vale's coworkers")).toEqual(follow({ start: "Ada Vale", steps: "coworkers, worked with" }));
  });
});

describe("the same kind said again after \"as\"", () => {
  test("says the named person's end of what the verb asked for", () => {
    expect(routeByRules(kg, "who did Gus work for as an employee")).toEqual(of("Gus", "boss"));
    expect(routeByRules(kg, "who worked for Fay as an employee")).toEqual(of("Fay Brook", "employees"));
  });

  test("not after the people themselves, where it says their role", () => {
    expect(routeByRules(kg, "who has one of the kids as a parent")).toEqual(follow({ start: "child", steps: "children" }));
  });
});

describe("an in-law word counts where the question says it", () => {
  test("in the question, however it is written", () => {
    expect(routeByRules(kg, "who is Ada Vale's mother-in-law")).toEqual(of("Ada Vale", "in-law"));
    expect(routeByRules(kg, "who is Ben Vale's brother in law")).toEqual(of("Ben Vale", "in-law"));
    expect(routeByRules(kg, "how many in-laws does Ada Vale have")).toEqual(follow({ start: "Ada Vale", steps: "in-law", show: "count" }));
    // The question leans on the scene when it says no kind itself.
    expect(routeByRules(kg, "Ada Vale's in-laws, who are they?")).toEqual(of("Ada Vale", "in-law"));
  });

  test("not in the scene before the question opens", () => {
    expect(routeByRules(kg, "Ada Vale's in-laws are a handful, so how many friends does she have?")).toEqual(follow({ start: "Ada Vale", steps: "friends", show: "count" }));
    expect(routeByRules(kg, "counting in-laws and all the rest, how many relatives does Ada Vale have?")).toEqual(follow({ start: "Ada Vale", steps: "relatives", show: "count" }));
  });
});

describe("kind words after \"including\" are examples of the step already said", () => {
  test.each([
    ["who are the kids of the housewives, including step-kids and adopted ones?", follow({ start: "housewife", steps: "kids" })],
    ["How many people are family to Ada Vale, including spouses and in-laws?", follow({ start: "Ada Vale", steps: "family", show: "count" })],
    ["who are Ada Vale's relatives including in-laws", of("Ada Vale", "relatives")],
    ["who are the friends of Ada Vale's kids, including neighbors", follow({ start: "Ada Vale", steps: "kids, friends" })],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("with no kind said before it, what follows is the kind", () => {
    expect(routeByRules(kg, "who is close to Ada Vale, including friends")).toEqual(of("Ada Vale", "friends"));
  });
});

describe("the schema's phrases for a boss", () => {
  test("\"answer to\" and \"report to\" ask for the boss of the person before them", () => {
    expect(routeByRules(kg, "who does Gus answer to")).toEqual(of("Gus", "boss"));
    expect(routeByRules(kg, "who did Gus report to in season 3")).toEqual([{ name: "relationships_of", arguments: { character: "Gus", kind: "boss", season: 3 } }]);
    expect(routeByRules(kg, "who reports to Fay")).toEqual(of("Fay Brook", "employees"));
    // The same kind again after "as" is Gus's own end of it, and no second kind.
    expect(routeByRules(kg, "Which people did Gus answer to as an employee?")).toEqual(of("Gus", "boss"));
  });
});
