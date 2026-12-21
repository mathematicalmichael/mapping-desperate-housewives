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
