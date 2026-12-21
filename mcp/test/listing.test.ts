// Questions that name no one and ask for a list: of characters, or of relationships of
// one kind. The wordings here are made up for these tests.

import { describe, expect, test } from "bun:test";
import { routeByRules } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
const characters = (args: Record<string, unknown>) => [{ name: "list_characters", arguments: args }];
const relationships = (args: Record<string, unknown>) => [{ name: "list_relationships", arguments: args }];
const search = (text: string, season?: number | string) => [{ name: "search_story", arguments: season === undefined ? { text } : { text, season } }];

describe("words about the list itself name no topic", () => {
  test.each([
    // The list, or one entry of it.
    ["the roster of teens for season 2", characters({ group: "teens", season: 2 })],
    ["a rundown of the feuds, season 1", relationships({ kind: "feuds", season: 1 })],
    ["roll call of the neighbors", characters({ group: "neighbors" })],
    ["every instance of a murder in season 2", relationships({ kind: "murder", season: 2 })],
    // How much of it is wanted.
    ["the complete lineup of villains", characters({ group: "villains" })],
    ["a combined tally of the weddings", relationships({ kind: "weddings" })],
    ["season 3 only: the teens", characters({ group: "teens", season: 3 })],
    // A verb that only carries the noun.
    ["who was having a fling in season 2", relationships({ kind: "fling", season: 2 })],
    ["which people were carrying on a feud", relationships({ kind: "feud" })],
    // Belonging to a group, said with a verb of serving or with "role" or "part".
    ["who serves as a villain in season 2", characters({ group: "villain", season: 2 })],
    ["which characters acted as the villains", characters({ group: "villains" })],
    ["which characters filled the villain role", characters({ group: "villain" })],
    ["who played the part of the villain", characters({ group: "villain" })],
    ["which characters belong to the group of housewives", characters({ group: "housewives" })],
    ["who served time", search("served time")],
    // Saying only that the relationship is there.
    ["between which characters did a marriage exist", relationships({ kind: "marriage" })],
    ["which affairs are on the books", relationships({ kind: "affairs" })],
    ["which marriages can be found in season 2", relationships({ kind: "marriages", season: 2 })],
    // A clause about the speaker after what is asked for says nothing of the story.
    ["who are the villains I should expect", characters({ group: "villains" })],
    ["who are the kids we'll run into in season 2", characters({ group: "kids", season: 2 })],
    ["who are the villains I can look forward to", characters({ group: "villains" })],
    ["who are the villains I think died", search("villains think died")],
    ["who are the kids we saw get arrested", search("kids saw arrested")],
    // A kind word and one that takes its kind from it name the kind together.
    ["every pair of business partners in season 2", relationships({ kind: "business partners", season: 2 })],
    ["which pairs were affair partners", relationships({ kind: "affair" })],
    // Joined to a word that stands straight after "be", a word stands there too.
    ["which characters were colleagues or coworkers", relationships({ kind: "colleagues" })],
    ["who were coworkers and colleagues in season 2", relationships({ kind: "coworkers", season: 2 })],
    // Two groups joined by "and" or "or" are neither said of the other.
    ["which characters were the villains or the kids", search("villains kids")],
    ["who are the kids and the villains", search("kids villains")],
    // and so they are when a kind is asked of them: no form asks about two groups
    ["who did the kids and the villains kill", search("kids villains kill")],
    ["which kids or villains never married", search("kids villains never married")],
    ["how many friends do the housewives and the neighbors have", search("many friends housewives neighbors")],
    // "by whom" after what was asked asks for the second person too.
    ["which characters were slain, and by whom", relationships({ kind: "slain" })],
    ["which characters got bumped off, and by who", relationships({ kind: "bumped off" })],
    ["who was hired, and by whom, in season 2", relationships({ kind: "hired", season: 2 })],
    // A phrase that ends in "the ... of", with the one it is said of before its noun.
    ["who took whose life in season 2", relationships({ kind: "took the life of", season: 2 })],
    ["which characters took another's life", relationships({ kind: "took the life of" })],
    ["show me every case of one character taking another's life", relationships({ kind: "taking the life of" })],
    ["who took someone else's life", relationships({ kind: "took the life of" })],
    ["who took another's car", search("took another car")],
    // A preposition or conjunction alone.
    ["who is listed as a villain", characters({ group: "villain" })],
    ["the marriages across seasons 1 to 2", relationships({ kind: "marriages", season: "1-2" })],
    // What a kind ended in is the kind; two kinds of different types are not one.
    ["which marriages ended in divorce", relationships({ kind: "divorce" })],
    ["list every marriage that ended in a divorce in season 2", relationships({ kind: "divorce", season: 2 })],
    ["which marriages ended in an affair", search("marriages ended affair")],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("the verb of a request stands first and straight before what is asked for", () => {
    expect(routeByRules(kg, "rattle off the villains in season 3")).toEqual(characters({ group: "villains", season: 3 }));
    expect(routeByRules(kg, "dig up every feud")).toEqual(relationships({ kind: "feud" }));
    expect(routeByRules(kg, "could you fetch me all the marriages")).toEqual(relationships({ kind: "marriages" }));
    // After a question word the same place holds a verb that says something.
    expect(routeByRules(kg, "who rattled the villains in season 3")[0]!.name).toBe("search_story");
    // And a noun before a preposition is a topic.
    expect(routeByRules(kg, "blackmail in season 3")[0]!.name).toBe("search_story");
  });

  test("\"only\" before a verb of appearing says more than a list does", () => {
    expect(routeByRules(kg, "which teens only show up in season 2")[0]!.name).toBe("search_story");
  });

  test("what is asked may be said by a phrase, and the scene before it is still the scene", () => {
    expect(routeByRules(kg, "I need this for my quiz night, so who went out with who?")).toEqual(relationships({ kind: "went out with" }));
  });
});

describe("people two by two are a relationship", () => {
  test.each([
    // An unnamed second person.
    ["every instance of one person murdering another", relationships({ kind: "murdering" })],
    ["everyone who was somebody's rival in season 2", relationships({ kind: "rival", season: 2 })],
    ["anyone who dated someone in season 1", relationships({ kind: "dated", season: 1 })],
    ["which two people were married", relationships({ kind: "married" })],
    // A word that names a group too, as that person's.
    ["everyone who was somebody's colleague", relationships({ kind: "colleague" })],
    // A reciprocal, wherever it stands.
    ["who was feuding together in season 3", relationships({ kind: "feuding", season: 3 })],
    ["which twosomes were dating", relationships({ kind: "dating" })],
    ["who worked together as colleagues", relationships({ kind: "colleagues" })],
    // A kind said of the word for relationships of any kind.
    ["the dating relationships in season 2", relationships({ kind: "dating", season: 2 })],
    ["every sibling relationship", relationships({ kind: "sibling" })],
    // A kind and the kind it is recorded as when ended.
    ["ex-spouses season 2", relationships({ kind: "ex spouses", season: 2 })],
    ["which former husbands and wives are there", relationships({ kind: "former husbands wives" })],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("not where the unnamed person is beside a group, or the word is the group's own", () => {
    expect(routeByRules(kg, "which teens know someone in season 2")).toEqual(characters({ group: "teens", season: 2 }));
    expect(routeByRules(kg, "the teens' relationships in season 2")[0]!.name).toBe("search_story");
    expect(routeByRules(kg, "the villain's relationships")[0]!.name).toBe("search_story");
    // Two kinds with no one reading stay a search.
    expect(routeByRules(kg, "the former villains")[0]!.name).toBe("search_story");
    expect(routeByRules(kg, "dating and murder pairs")[0]!.name).toBe("search_story");
  });
});

describe("phrases and words the schema gives for a kind or a group", () => {
  test.each([
    ["which couples were seeing each other", relationships({ kind: "seeing" })],
    ["who was sneaking around with who in season 2", relationships({ kind: "sneaking around", season: 2 })],
    ["who is vying with who", relationships({ kind: "vying" })],
    ["all the trysts in season 1", relationships({ kind: "trysts", season: 1 })],
    ["who are the leading ladies", characters({ group: "leading ladies" })],
    ["the evil characters in season 3", characters({ group: "evil", season: 3 })],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("a group's phrase is the group once, where a kind is said of it too", () => {
    const follow = (args: Record<string, unknown>) => [{ name: "follow_relationships", arguments: args }];
    expect(routeByRules(kg, "who are the other residents of the street in season 2")).toEqual(characters({ group: "other residents of the street", season: 2 }));
    // Not the group its first word names alone ("other").
    expect(routeByRules(kg, "which people employed the other residents of the street")).toEqual(follow({ start: "neighbor", steps: "boss" }));
    expect(routeByRules(kg, "who are the main women married to")).toEqual(follow({ start: "housewife", steps: "married" }));
    expect(routeByRules(kg, "the leading ladies' kids")).toEqual(follow({ start: "housewife", steps: "kids" }));
    expect(routeByRules(kg, "who did the bad guys kill in season 3")).toEqual(follow({ start: "antagonist", steps: "victims", seasons: 3 }));
  });

  test("of a person too", () => {
    expect(routeByRules(kg, "who was Ada Vale up against in season 2")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "up against", season: 2 } }]);
    // "off" alone is no word for a killing.
    expect(routeByRules(kg, "who saw Ada Vale off")[0]!.arguments.kind).toBeUndefined();
  });
});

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

  test("a season said in the scene is not added to the question's own", () => {
    expect(routeByRules(kg, "I gave the first two seasons a miss, so who are the villains from season 3 on?")).toEqual(characters({ group: "villains", season: "3-8" }));
    expect(routeByRules(kg, "we are on season 3 now, but which marriages were there in season 1?")).toEqual(relationships({ kind: "marriages", season: 1 }));
    expect(routeByRules(kg, "I am done with season 2, so could you list the teens in season 1?")).toEqual(characters({ group: "teens", season: 1 }));
    // Seasons said within the question, or before one that says none, are all asked about.
    expect(routeByRules(kg, "which marriages were there in season 1, or in season 2?")).toEqual(relationships({ kind: "marriages", season: "1-2" }));
    expect(routeByRules(kg, "Seasons 1 and 2 only. Who are the teens?")).toEqual(characters({ group: "teens", season: "1-2" }));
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

describe("each list of such phrases is a class, not the wordings met so far", () => {
  test.each([
    // Verbs of appearing.
    ["which teens pop up in season 2?", characters({ group: "teens", season: 2 })],
    ["which villains feature in season 3", characters({ group: "villains", season: 3 })],
    ["who figures in season 1", characters({ season: 1 })],
    ["which neighbors are shown in season 2?", characters({ group: "neighbors", season: 2 })],
    ["which kids come up in season 3", characters({ group: "kids", season: 3 })],
    // Belonging to a group.
    ["which characters belong to the villains?", characters({ group: "villains" })],
    ["who are the members of the cast in season 2", characters({ season: 2 })],
    ["which cast members are in season 3", characters({ season: 3 })],
    ["who is considered a villain", characters({ group: "villain" })],
    ["which characters are regarded as housewives", characters({ group: "housewives" })],
    // A relationship was so.
    ["which divorces occurred in season 2", relationships({ kind: "divorces", season: 2 })],
    ["which marriages are recorded in season 1?", relationships({ kind: "marriages", season: 1 })],
    ["the killings, namely who murdered who", relationships({ kind: "killings" })],
    // The whole show.
    ["who are the villains overall", characters({ group: "villains" })],
    ["which affairs were there from beginning to end", relationships({ kind: "affairs" })],
    ["who got married at any point", relationships({ kind: "married" })],
    ["which rivalries were there throughout the full run", relationships({ kind: "rivalries" })],
    // The seasons together.
    ["which kids are in one or the other of seasons 1 and 2", characters({ group: "kids", season: "1-2" })],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test.each([
    ["which kids came up with the plan", search("kids came plan")],
    ["who figured out the affairs", search("figured affairs")],
    ["which kids are considered a handful", search("kids considered handful")],
    ["who belongs in jail", search("belongs jail")],
  ])("%s stays a search", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });
});

describe("a word that names a group and a kind both", () => {
  test("is the group, on its own or after an article", () => {
    expect(routeByRules(kg, "colleagues season 3")).toEqual(characters({ group: "colleagues", season: 3 }));
    expect(routeByRules(kg, "Who are the colleagues in season 3?")).toEqual(characters({ group: "colleagues", season: 3 }));
    expect(routeByRules(kg, "which spouses show up in season 1")).toEqual(characters({ group: "spouses", season: 1 }));
  });

  test.each([
    // A word for pairs.
    ["What pairs of spouses does season 2 have?", relationships({ kind: "spouses", season: 2 })],
    ["which pairs of rivals were there in season 2?", relationships({ kind: "rivals", season: 2 })],
    ["Which couples were divorced from each other in season 3?", relationships({ kind: "divorced", season: 3 })],
    ["who were friends with each other in season 3?", relationships({ kind: "friends", season: 3 })],
    ["which characters were relatives of one another in season 1?", relationships({ kind: "relatives", season: 1 })],
    ["colleagues season 3 pairs", relationships({ kind: "colleagues", season: 3 })],
    // Two question words.
    ["who was coworkers with who in season 2", relationships({ kind: "coworkers", season: 2 })],
    ["who went out with who in season 2?", relationships({ kind: "went out with", season: 2 })],
    // Bare after "be".
    ["Who were colleagues in season 3?", relationships({ kind: "colleagues", season: 3 })],
    ["who were family in season 2", relationships({ kind: "family", season: 2 })],
    // Beside a word that names the same kind and no group.
    ["season 2 murderers and victims", relationships({ kind: "murderers", season: 2 })],
    ["Which killer-and-victim pairs are there in season 1?", relationships({ kind: "victim", season: 1 })],
  ])("asks for the relationships: %s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test.each([
    // Two kinds are not one kind, and two groups are not one group.
    ["marriages and divorces in season 3", search("marriages divorces", 3)],
    ["who had the family feuds", search("family feuds")],
    ["who are the husbands and wives in season 2", search("husbands wives", 2)],
    ["who are the parents and children", search("parents children")],
    // Pairs of nothing in particular.
    ["which pairs were there in season 2", search("pairs", 2)],
  ])("%s stays a search", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("words for one group are that group", () => {
    expect(routeByRules(kg, "kids and teens in season 2")).toEqual(characters({ group: "kids", season: 2 }));
  });
});

describe("a group said in more than one word", () => {
  // The schema lists the phrases (group_phrases); these two are the show's own.
  test.each([
    ["Who are the bad guys?", characters({ group: "bad guys" })],
    ["who is the bad guy in season 3", characters({ group: "bad guy", season: 3 })],
    ["which of the desperate housewives turn up in season 2?", characters({ group: "desperate housewives", season: 2 })],
  ])("%s", (question, expected) => {
    expect(routeByRules(kg, question)).toEqual(expected);
  });

  test("the phrase, not its words", () => {
    expect(routeByRules(kg, "who are the good guys")).toEqual(search("good guys"));
    expect(routeByRules(kg, "who is desperate in season 2")).toEqual(search("desperate", 2));
  });

  test("a mistyped word of the phrase is read as that word", () => {
    expect(routeByRules(kg, "who are the bad guyys")).toEqual([{ name: "list_characters", arguments: { group: "bad guys" }, respelt: [{ typed: "guyys", read: "guys" }] }]);
  });
});

describe("a word of the vocabulary written with a hyphen inside it", () => {
  test("is that word", () => {
    expect(routeByRules(kg, "who was co-workers with who in season 2")).toEqual(relationships({ kind: "coworkers", season: 2 }));
    expect(routeByRules(kg, "the house-wives in season 2")).toEqual(characters({ group: "housewives", season: 2 }));
    expect(routeByRules(kg, "who is Ada's boy-friend")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "boyfriend" } }]);
  });

  test("any other hyphen parts two words as before", () => {
    expect(routeByRules(kg, "Ada's mother-in-law")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "in-law" } }]);
    expect(routeByRules(kg, "which killer-and-victim pairs were there")).toEqual(relationships({ kind: "victim" }));
    expect(routeByRules(kg, "the block-party in season 1")).toEqual(search("block party", 1));
  });
});
