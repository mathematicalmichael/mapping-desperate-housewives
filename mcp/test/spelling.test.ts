import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { callTool, routeByRules } from "../src/core/index.ts";
import { isRead } from "../src/core/lexicon.ts";
import { nearWords, oneSlipFrom, respell } from "../src/core/spelling.ts";
import { vocabularyForm, vocabularyStem } from "../src/core/vocab.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
/** The mistyped words of a question, in the order found: "typed > read", or with every
 *  word it may be where there is more than one. */
const flagged = (q: string) => {
  const { respelt, unread } = respell(kg, q);
  return [...respelt.map((r) => `${r.typed} > ${r.read}`), ...unread.map((u) => `${u.typed} > ${u.may.join(" | ")}`)];
};

describe("one typing error", () => {
  test("the four slips of the hand, and no other change", () => {
    const from = oneSlipFrom("maried");
    expect(from.get("married")).toBe("dropped");
    expect(oneSlipFrom("mraried").get("married")).toBe("swapped");
    expect(oneSlipFrom("marrried").get("married")).toBe("doubled");
    expect(oneSlipFrom("narried").has("married")).toBe(false); // the first letter is as typed
    expect(oneSlipFrom("marrird").get("married")).toBe("beside"); // r is beside e
    expect(oneSlipFrom("marriqd").has("married")).toBe(false); // q is not
    expect(oneSlipFrom("theme").has("them")).toBe(false); // a letter added that is no repeat
  });
  test("the first letter may only change places with the second", () => {
    expect(oneSlipFrom("hwich").get("which")).toBe("swapped");
    expect(oneSlipFrom("hich").has("which")).toBe(false);
  });
});

describe("mistyped words", () => {
  test.each([
    ["who is Ada maried to", ["maried > married"]],
    ["who is Ada mraried to", ["mraried > married"]],
    ["Ada's chidlren", ["chidlren > children"]],
    ["how mnay enemeis does Fay have", ["mnay > many", "enemeis > enemies"]],
    ["who did Fay kill in sesaon 2", ["sesaon > season"]],
    ["whihc villains never married", ["whihc > which"]],
    ["who do Ada and Fay boht know", ["boht > both"]],
    ["who has the moost friends", ["moost > most"]],
    // What was typed may be a letter short of four; what was meant may not be.
    ["who went out wth Ada", ["wth > with"]],
    // Two words with different meanings are that near: left unread.
    ["Ada's kis", ["kis > kids | kins | kiss"]],
    ["who has the mos friends", ["mos > moms | most"]],
    // Two forms of one word are one meaning; the likelier slip is the one read.
    ["Ada's friendd", ["friendd > friend"]],
    ["who datd Ada", ["datd > dated"]],
    // The ending the rules read on a kind word, on a mistyped one.
    ["which villains are chidlless", ["chidlless > childless"]],
    // A phrase is read by its small words too.
    ["who wnet out with Ada", ["wnet > went"]],
    // One part of a hyphenated word.
    ["Ada's ex-husbnad", ["husbnad > husband"]],
  ])("%s", (q, want) => expect(flagged(q)).toEqual(want));

  test.each([
    // Words the system knows nothing about and that are near nothing it reads.
    "I was wondering lately, who is Ada's biggest rival, lol",
    "random trivia: who is Fay",
    // A word of a name, and a word of the story's own text.
    "who is Ben Vale",
    "who was poisoned",
    // A known word with a regular ending is a word: a worker, not "worked".
    "which worker did Fay hire",
    "is Gus a cheater",
    // Near a filler word only: mistyped or not, it is passed over.
    "pleese, who is Fay",
    "who died in the snow",
    // A real word that differs from one the rules read by more than a slip of the hand.
    "the theme of the show",
    "a worded answer",
    // Short words have too many neighbours.
    "who is Ada's mum or dda",
  ])("nothing in: %s", (q) => expect(flagged(q)).toEqual([]));

  test("an ending never repeats the letter before it", () => {
    expect(flagged("Ada's kidss")).toEqual(["kidss > kids"]);
    expect(flagged("who is Ada marriedd to")).toEqual(["marriedd > married"]);
  });

  test("what was meant is written as the vocabulary writes its words", () => {
    expect(vocabularyForm("marries")).toBe(vocabularyStem("marry"));
    expect(vocabularyForm("divorcing")).toBe(vocabularyStem("divorce"));
    expect(vocabularyForm("romantically")).toBe(vocabularyStem("romantic"));
    expect(vocabularyForm("employ")).toBe(vocabularyStem("employs")); // "employs" is listed
    // Not what the stemmer alone would read: no verb ending on a noun, no plural of "all".
    for (const no of ["tiees", "daded", "killled", "alls"]) expect(vocabularyForm(no)).toBeUndefined();
    expect(nearWords(kg, "trees")).toEqual([]);
    // A bare stem is not a form ("peopl"), unless it is a short word of its own ("hat").
    expect(nearWords(kg, "peopl")).toEqual(["people"]);
    expect(nearWords(kg, "hat")).toEqual([]);
  });
});

describe("a question with a mistyped word", () => {
  test("is read with the word put right, and the result says how it was read", () => {
    const calls = routeByRules(kg, "who is Ada maried to in sesaon 2");
    expect(calls).toEqual([{
      name: "relationships_of", arguments: { character: "Ada Vale", kind: "married", season: 2 },
      respelt: [{ typed: "maried", read: "married" }, { typed: "sesaon", read: "season" }],
    }]);
    const res = callTool(kg, calls[0]!);
    expect(res.misread).toEqual([]);
    expect(res.notes[0]).toBe('Read "maried" as "married", "sesaon" as "season".');
  });
  test.each([
    ["Whihc villains nevr married", { name: "follow_relationships", arguments: { start: "antagonist", steps: "married", show: "none" } }],
    ["how mnay enemeis does Fay have", { name: "follow_relationships", arguments: { start: "Fay Brook", steps: "enemies", show: "count" } }],
    ["who wnet out with Ada", { name: "relationships_of", arguments: { character: "Ada Vale", kind: "went out with" } }],
    ["Ada's ex-husbnad", { name: "relationships_of", arguments: { character: "Ada Vale", kind: "ex" } }], // as "ex-husband" is read
    ["which villains are chidlless", { name: "follow_relationships", arguments: { start: "antagonist", steps: "child", show: "none" } }],
  ])("%s", (q, call) => {
    const [got] = routeByRules(kg, q);
    expect({ name: got!.name, arguments: got!.arguments }).toEqual(call);
    expect(got!.unread).toBeUndefined();
  });
  test("with two readings it is answered without the word, and the result says so", () => {
    const calls = routeByRules(kg, "Ada's kis");
    expect(calls).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale" }, unread: [{ typed: "kis", may: ["kids", "kins", "kiss"] }] }]);
    const res = callTool(kg, calls[0]!);
    expect(res.misread).toEqual(["question"]);
    expect(res.notes[0]).toBe('Not understood, and left out of this answer: "kis" ("kids" or "kins" or "kiss"?). Check the spelling.');
  });
  test("two readings that give the same call are no doubt", () => {
    const calls = routeByRules(kg, "who was Ada married to back ther");
    expect(calls).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "married" }, respelt: [{ typed: "ther", read: "their or there" }] }]);
    const res = callTool(kg, calls[0]!);
    expect(res.misread).toEqual([]);
    expect(res.notes[0]).toBe('Read "ther" as "their" or "there".');
    expect(routeByRules(kg, "waht is the connection between Ada and Fay")[0]!.unread).toBeUndefined();
    // Readings that part: "have" asks how many friends, "hate" asks about another kind.
    expect(routeByRules(kg, "how many friends did Ada hae")[0]!.unread).toEqual([{ typed: "hae", may: ["hate", "have"] }]);
  });
  test("a question with none carries nothing", () => {
    expect(routeByRules(kg, "who is Ada married to")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "married" } }]);
  });
});

describe("a mistyped name", () => {
  const routed = (q: string) => routeByRules(kg, q)[0]!;
  test.each([
    // It makes a name with the word beside it.
    ["who is Ada Vael married to", "vael", { name: "relationships_of", arguments: { character: "Ada Vale", kind: "married" } }],
    ["who killed Ben Vlae in season 2", "vlae", { name: "relationships_of", arguments: { character: "Ben Vale", kind: "killed by", season: 2 } }],
    ["who did Fay Brokk kill", "brokk", { name: "relationships_of", arguments: { character: "Fay Brook", kind: "victims" } }],
    // A possessive ending.
    ["Broook's employees", "broook", { name: "relationships_of", arguments: { character: "Fay Brook", kind: "employees" } }],
    // A capital inside a sentence; a title's full stop ends no sentence.
    ["who does Gus work for, is it Brok", "brok", { name: "connection_between", arguments: { first: "Gus", second: "Fay Brook" } }],
    ["who is Mrs. Ohraa", "ohraa", { name: "relationships_of", arguments: { character: "Mrs. Dee O'Hara" } }],
    // Joined to a name.
    ["how are ada and brok connected", "brok", { name: "connection_between", arguments: { first: "Ada Vale", second: "Fay Brook" } }],
  ])("%s", (q, typed, call) => {
    const got = routed(q);
    expect({ name: got.name, arguments: got.arguments }).toEqual(call);
    expect(got.respelt?.map((r) => r.typed)).toEqual([typed]);
    expect(got.unread).toBeUndefined();
  });
  test("with no mark of a name it is not read as one", () => {
    // Someone else is named: the word is not read as the name. It is said back, as any
    // unknown word is in a question that is answered with every kind of relationship.
    expect(routed("does Ada like the brok")).toEqual({ name: "relationships_of", arguments: { character: "Ada Vale" }, unread: [{ typed: "brok", may: [] }] });
    expect(routed("who are Ada's friends by the brok")).toEqual({ name: "relationships_of", arguments: { character: "Ada Vale", kind: "friends" } });
    // No one is: the question may be about it, so it is said back and not guessed.
    const lone = routed("how many enemies does brok have");
    expect(lone.unread).toEqual([{ typed: "brok", may: ["brook"] }]);
    expect(callTool(kg, lone).misread).toContain("question");
  });
});

describe("the words the rules read are declared", () => {
  // Every word of four letters or more that router.ts or the season reader in vocab.ts
  // names in quotes is one a rule reads, unless it is listed here as something else: a
  // tool, an argument, a value, or a word of a message.
  const NOT_WORDS_OF_A_QUESTION = new Set(
    ("relationships connection between list characters search story follow start steps show rank count common none seasons season kind character first second text group limit " +
      "person owner either string label source target pattern mention inlaw cowork ically ings graph model rules tool reading declined match victims killed boss employees " +
      "law mother father sister brother daughter parents step call").split(" "),
  );
  const quoted = (file: string) => {
    const code = readFileSync(join(import.meta.dir, "..", "src", "core", file), "utf8").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join("\n");
    return [...new Set([...code.matchAll(/"([a-z][a-z '-]*)"/g)].flatMap((m) => m[1]!.split(/[^a-z]+/)).filter((w) => w.length >= 4))];
  };
  test("router.ts", () => {
    const missing = quoted("router.ts").filter((w) => !isRead(w) && !vocabularyStem(w) && !NOT_WORDS_OF_A_QUESTION.has(w));
    expect(missing).toEqual([]);
  });
});
