// Questions that name no one and ask for a list: of characters, or of relationships of
// one kind. The wordings here are made up for these tests.

import { describe, expect, test } from "bun:test";
import { routeByRules } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
const characters = (args: Record<string, unknown>) => [{ name: "list_characters", arguments: args }];
const relationships = (args: Record<string, unknown>) => [{ name: "list_relationships", arguments: args }];
const search = (text: string, season?: number | string) => [{ name: "search_story", arguments: season === undefined ? { text } : { text, season } }];

describe("what is said before the question opens sets the scene", () => {
  test.each([
    ["before I forget, which teens are in season 2?", characters({ group: "teens", season: 2 })],
    ["my sister keeps quoting this thing at me, who are the villains?", characters({ group: "villains" })],
    ["we argued about it all through dinner; which marriages were there in season 1?", relationships({ kind: "marriages", season: 1 })],
    // The season may be said in the scene, and the question lean on it.
    ["I am on season 3 now, which characters are in it?", characters({ season: 3 })],
    // A kind word in the scene is not what is asked.
    ["the affairs were a lot to follow, so which people are in season 2?", characters({ season: 2 })],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("a request opens a question as a question word does", () => {
    expect(routeByRules(kg, "I only just got to the third season, so could you tell me who the villains are?")).toEqual(characters({ group: "villains", season: 3 }));
    expect(routeByRules(kg, "my notes are a mess, can you list the killings in season 2?")).toEqual(relationships({ kind: "killings", season: 2 }));
    expect(routeByRules(kg, "half asleep here, would you tell me who the neighbors are")).toEqual(characters({ group: "neighbors" }));
  });

  test("a question word that begins no clause opens the question when nothing before it could be what it is said of", () => {
    expect(routeByRules(kg, "I keep wondering which marriages there were in season 1")).toEqual(relationships({ kind: "marriages", season: 1 }));
    // "the kids who ...": a relative, and the words after it say something of the kids.
    expect(routeByRules(kg, "the kids who were married in season 3")).toEqual(search("kids married", 3));
  });

  test("a question that names nothing to list leans on the scene, and every word counts", () => {
    expect(routeByRules(kg, "the neighbors in season 2, who are they?")).toEqual(characters({ group: "neighbors", season: 2 }));
    expect(routeByRules(kg, "I am on season 3 now, who is in it?")).toEqual(search("am now", 3));
  });
});

describe("phrases that name no topic", () => {
  test.each([
    // Only that someone is there.
    ["Which teens turn up in the third season?", characters({ group: "teens", season: 3 })],
    ["Which of the villains can be seen in season 2?", characters({ group: "villains", season: 2 })],
    ["who counts as a villain?", characters({ group: "villain" })],
    ["Which characters are counted among the neighbors?", characters({ group: "neighbors" })],
    ["Which people are part of the show in season 2?", characters({ season: 2 })],
    ["which folks showed up in season 1?", characters({ season: 1 })],
    ["who makes up the cast in season 3", characters({ season: 3 })],
    // Only that a relationship was so.
    ["Which weddings took place in season 1?", relationships({ kind: "weddings", season: 1 })],
    ["which divorces are on record in season 2?", relationships({ kind: "divorces", season: 2 })],
    ["who ended up divorced in season 3?", relationships({ kind: "divorced", season: 3 })],
    ["what are the murders, as in who was killed", relationships({ kind: "murders" })],
    // A phrase of the schema's with a word in it that names a whole kind names it too.
    ["who was murdered by whom in season 2", relationships({ kind: "murdered", season: 2 })],
    // The whole show limits nothing.
    ["who are the villains across the whole series?", characters({ group: "villains" })],
    ["which affairs were there over the entire run of the show", relationships({ kind: "affairs" })],
    // Any one of the seasons named will do, which is how several are read.
    ["which of the kids are present in at least one of seasons 2 and 3?", characters({ group: "kids", season: "2-3" })],
    ["Which housewives are in either the first or the second season?", characters({ group: "housewives", season: "1-2" })],
    ["which marriages are on record between season 1 and season 3 inclusive?", relationships({ kind: "marriages", season: "1-3" })],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test.each([
    // The phrase, not its words: these say something else of the group or the kind.
    ["who took the kids in season 3?", search("took kids", 3)],
    ["which kids make trouble in season 2?", search("kids make trouble", 2)],
    ["which marriages are over in season 2?", search("marriages over", 2)],
    ["which teens turned sixteen", search("teens turned sixteen")],
    // What "took place" is said of no one, so it lists no characters.
    ["What took place in season 3?", search("took place", 3)],
  ])("%s stays a search", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });
});
