import { describe, expect, test } from "bun:test";
import { callTool, routeByRules } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

// A question answered with every kind of relationship said no kind the rules read. The
// words it has that nothing was read by are where it said one, so they are said back.
// The wordings are made up for these tests.
const kg = fixture();
const route = (q: string) => routeByRules(kg, q);
const unread = (q: string) => route(q)[0]!.unread?.map((u) => u.typed);

describe("kind words not read do not give an every-kind answer", () => {
  test("a kind the vocabulary lacks is said back", () => {
    expect(route("who did Ada Vale mentor")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale" }, unread: [{ typed: "mentor", may: [] }] }]);
    expect(unread("who are Ada Vale's bandmates")).toEqual(["bandmates"]);
    // "hands" is a word of the phrase "at the hands of", which is not said here.
    expect(unread("at whose hands did Ben Vale perish")).toEqual(["hands", "perish"]);
    expect(unread("who was on Fay Brook's speed dial")).toEqual(["speed", "dial"]);
    expect(unread("who was on the payroll of Fay Brook")).toBeUndefined();
    // The same with two people and "common".
    expect(route("who is on speaking terms with Ada Vale and with Fay Brook alike")).toEqual([
      { name: "follow_relationships", arguments: { start: "Ada Vale, Fay Brook", show: "common" }, unread: [{ typed: "speaking", may: [] }, { typed: "terms", may: [] }] },
    ]);
  });

  test("a question that asks for relationships as such has said its kind", () => {
    expect(unread("who do Ada Vale and Fay Brook have in common, whatever the relationship is, weird as it sounds?")).toBeUndefined();
    expect(unread("who stands in some relationship to Ada Vale")).toBeUndefined();
    expect(unread("anyone Ada Vale has a connection to, however flimsy")).toBeUndefined();
    expect(unread("Whose ties take in Ada Vale and Fay Brook alike?")).toBeUndefined();
    // Not where a word nothing reads says what kind of relationship it is.
    expect(unread("who is in a frosty relationship with Ada Vale?")).toEqual(["frosty"]);
    // Nor is what the person named is said to own read by it.
    expect(unread("who has ties to Ada Vale's bakery")).toEqual(["bakery"]);
    expect(unread("what is the relationship between Ada Vale's garden and the weather")).toEqual(["garden"]);
    // Without such a word the kind is still in what nothing read.
    expect(unread("who got on the bad side of both Ada Vale and Fay Brook")).toEqual(["side"]);
  });

  test("what the person named is said to own, where nothing reads it, is said back whatever kind was read", () => {
    expect(unread("who is Ada Vale's actor's mother")).toEqual(["actor"]);
    expect(unread("Who is the mother of Ada Vale's stunt double?")).toEqual(["stunt"]);
    expect(unread("what's the name of Ada Vale's understudy's husband")).toEqual(["understudy"]);
    expect(unread("who are the kids of Ada Vale's landlord")).toEqual(["landlord"]);
    // Before a kind word it describes, and is passed over.
    expect(unread("who is Ada Vale's ghastly husband")).toBeUndefined();
    // After a comma the name owns nothing; before the question opens it is the asker's scene.
    expect(unread("which people were hired by a friend of Ada Vale's, looking only at season 2")).toBeUndefined();
    expect(unread("I'm reading up on Ada Vale's backstory, so who were her parents married to?")).toBeUndefined();
  });

  test("a question about something else is not answered with the person's relationships unmarked", () => {
    expect(unread("who plays Ada Vale")).toEqual(["plays"]);
    expect(unread("what colour is Ada Vale's car")).toEqual(["colour", "car"]);
  });

  test("a word the rules read only inside a phrase is not read next to a name outside it", () => {
    // "took place", "turned up" and "wound up" name no topic; the verbs alone say something.
    expect(unread("who took Ada Vale")).toEqual(["took"]);
    expect(unread("who turned Ada Vale in")).toEqual(["turned"]);
    expect(unread("who wound Ada Vale")).toEqual(["wound"]);
    // Inside the phrase, and away from the name, they are read as before.
    expect(unread("who turned up with Ada Vale")).toBeUndefined();
    expect(unread("taking every season together, who is Ada Vale connected to")).toBeUndefined();
  });

  test("the answer says which words, and counts as not understood", () => {
    const [call] = route("who did Ada Vale mentor");
    const r = callTool(kg, call!);
    expect(r.notes.join(" ")).toContain('"mentor"');
  });

  test("a question that asks for every kind is answered as before", () => {
    for (const q of [
      "Ada Vale",
      "tell me about Ada Vale",
      "who is Ada Vale connected to",
      "ada vale relationships",
      "who does Ada Vale know",
      // Words that say "of any kind", or that it holds of each one named.
      "who is connected to Ada Vale in any way",
      "who has a relationship of some sort with Ada Vale",
      "who has ties of all kinds to Ada Vale",
      "who has a relationship of some kind with both Ada Vale and Fay Brook",
      "who is tied to Ada Vale and to Fay Brook alike, in whatever way",
      // What the speaker says of themselves.
      "who is linked to Ada Vale, I mean who does she have ties to",
      "who is linked to Ada Vale, I'm wondering",
      // Words before the question opens set the scene.
      "I was at the cinema with a sandwich, so who is Ada Vale connected to",
    ]) expect([q, unread(q)]).toEqual([q, undefined]);
  });

  test("a question whose kind was read is not touched, whatever else it says", () => {
    expect(route("who are Ada Vale's friends at the cinema")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "friends" } }]);
    expect(unread("how are Ada and Fay related, cinema or not")).toBeUndefined();
  });
});

describe("one person named before the question opens, and a question that speaks of no person", () => {
  test("the clause the name stands in says what is asked, and its unread words are said back", () => {
    expect(unread("If Ada Vale opened a bakery, what would be on it?")).toEqual(["opened", "bakery"]);
    expect(unread("There's an Ada line about gardening that everybody quotes. How does it go?")).toEqual(["line", "gardening", "quotes"]);
    expect(unread("ada vale trophies for gardening, how many")).toEqual(["trophies", "gardening"]);
  });

  test("a question that speaks of the person is answered as before", () => {
    expect(unread("I keep thinking about Ada lately. Who is she tied to?")).toBeUndefined();
    expect(unread("Ada Vale is a puzzle to me, who is she connected to?")).toBeUndefined();
    expect(unread("Ada Vale is a puzzle to me, what do we know of her?")).toBeUndefined();
    // Two people, and a question that says what is asked of them.
    expect(route("Ada Vale gets around. So does Fay Brook. Which people are the same?")[0]!.unread).toBeUndefined();
  });
});

describe("a person the speaker calls their own is no one of the story", () => {
  test("a kind word, a group word or a name in small letters after \"my\" or \"our\" is said back with it", () => {
    expect(route("is it normal that my boss texts me at night")).toEqual([{ name: "search_story", arguments: { text: "normal boss texts night" }, unread: [{ typed: "my boss", may: [] }] }]);
    expect(unread("what do I get my wife for our anniversary")).toEqual(["my wife"]);
    expect(unread("who are Ada's kids and who are my kids")).toEqual(["my kids"]);
    expect(unread("how do our neighbors compare with Ada's")).toContain("our neighbors");
  });

  test("before the question opens it is the asker's own scene, and the question is answered", () => {
    expect(route("My sister wants to know: who is Ada's husband?")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "husband" } }]);
    expect(unread("my wife and I are arguing about it, so who was Ben Vale married to?")).toBeUndefined();
    // "my" before a word that names no person.
    expect(unread("who is Ada's husband, in my opinion the nicest one")).toBeUndefined();
  });
});

describe("words read by nothing that outnumber what was read", () => {
  test("three or more in the question itself, more than the names and kind words read: said back, though a kind was read", () => {
    expect(route("does Ada's husband snore loudly during thunderstorms")).toEqual([
      { name: "relationships_of", arguments: { character: "Ada Vale", kind: "husband" }, unread: [{ typed: "snore", may: [] }, { typed: "loudly", may: [] }, { typed: "thunderstorms", may: [] }] },
    ]);
    expect(unread("what colour did Fay paint her kids' bedroom ceiling")).toEqual(["colour", "paint", "bedroom", "ceiling"]);
    expect(unread("how much would a wedding planner charge Ada's husband for a marquee")).toContain("marquee");
  });

  test("fewer than three, or no more than was read, and the question is answered", () => {
    expect(unread("who did Ada actually marry in the end")).toBeUndefined();
    expect(unread("who is Ada's husband these days")).toBeUndefined();
    expect(unread("who are the kids, the friends and the enemies of Ada's husband, roughly speaking")).toBeUndefined();
  });

  test("what stands before the question opens or after its question mark is not counted", () => {
    expect(unread("ok quick one, who is Ada's husband? asking because I skipped a bunch of episodes last night")).toBeUndefined();
    expect(unread("the finale left me puzzled and somewhat annoyed, so who are Ada's kids")).toBeUndefined();
  });
});
