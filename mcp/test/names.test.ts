import { describe, expect, test } from "bun:test";
import { findMentions, resolveName, routeByRules } from "../src/core/index.ts";
import { nameIndex, nameWordsByVowel } from "../src/core/names.ts";
import { loadFromDisk } from "../src/node/disk.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
const id = (q: string) => resolveName(kg, q)?.character.id;

describe("resolveName on the fixture", () => {
  test.each([
    ["Ada Vale", "ada"],
    ["ada", "ada"],
    ["ADA VALE", "ada"],
    ["Addie", "ada"], // alias
    ["Ada Brook", "ada"], // alias: a maiden name
    ["Ada's", "ada"], // possessive
    ["Mrs. O'Hara", "dee"], // title and apostrophe
    ["Dee", "dee"],
    ["ohara", "dee"],
    ["Dr. Stone", "eli"],
    ["Doctor Eli Stone", "eli"],
    ["Eli Stnoe", "eli"], // transposed letters
    ["Ada Vael", "ada"],
    ["Fay", "fay"],
    ["Brook", "fay"], // a surname outranks another character's alias word
  ])("%s -> %s", (query, expected) => {
    expect(id(query)).toBe(expected);
  });

  test("an ambiguous first name picks the best connected and lists the other", () => {
    const m = resolveName(kg, "Ben")!;
    expect(m.character.id).toBe("ben");
    expect(m.alternatives.map((c) => c.id)).toEqual(["ben2"]);
  });

  test("a shared surname lists the family", () => {
    const m = resolveName(kg, "Vale")!;
    expect(m.character.id).toBe("ada");
    expect(m.alternatives.map((c) => c.id).sort()).toEqual(["ben", "cal"]);
  });

  test("no match is null, not a guess", () => {
    expect(resolveName(kg, "Zebediah")).toBeNull();
    expect(resolveName(kg, "")).toBeNull();
    expect(resolveName(kg, "the")).toBeNull();
  });
});

describe("findMentions", () => {
  test("names inside a question, longest first", () => {
    const found = findMentions(kg, "How are Ada Vale and Mrs. O'Hara connected?");
    expect(found.map((m) => [m.character.id, m.text])).toEqual([
      ["ada", "Ada Vale"],
      ["dee", "Mrs. O'Hara"],
    ]);
  });

  test("possessives and lowercase", () => {
    expect(findMentions(kg, "addie's enemies").map((m) => m.character.id)).toEqual(["ada"]);
  });

  test("a question with no names finds none", () => {
    expect(findMentions(kg, "who was poisoned in the garden?")).toEqual([]);
  });
});

describe("a family name straight after a first name is the end of one full name", () => {
  const route = (q: string) => routeByRules(kg, q);
  const who = (q: string) => route(q).map((c) => c.arguments.character ?? [c.arguments.first, c.arguments.second]);

  test("a first name mistyped or cut short is the one member of the family it may be", () => {
    // Before, the first name went unread and the family name alone named Ada Vale.
    expect(route("who are Cla Vale's parents")).toEqual([{ name: "relationships_of", arguments: { character: "Cal Vale", kind: "parents" }, respelt: [{ typed: "cla", read: "cal" }] }]);
    expect(who("who is Bne Vale married to")).toEqual(["Ben Vale"]);
    expect(who("who are Fya Brook's enemies")).toEqual(["Fay Brook"]);
    expect(who("who did bne vale marry")).toEqual(["Ben Vale"]);
    // A first name that is someone else's: no Hal is a Vale, and one Vale is a letter from it.
    expect(route("who are Hal Vale's parents")).toEqual([{ name: "relationships_of", arguments: { character: "Cal Vale", kind: "parents" }, respelt: [{ typed: "hal", read: "cal" }] }]);
  });

  test("a first name that no one of the family has is said back, and the family name is not read alone", () => {
    for (const [q, typed] of [
      ["who is Zed Vale married to", "zed"],
      ["who did zed vale marry", "zed"],
      // A first name that is someone's, with a family name that is not theirs.
      ["who is Fay Vale married to", "fay vale"],
      ["who is Eli Brook married to", "eli brook"],
    ] as const) {
      const [call] = route(q);
      expect(call!.unread).toEqual([{ typed, may: [] }]);
      expect(call!.name).toBe("search_story");
    }
  });

  test("a name that is whole, an alias, a title and two people side by side read as before", () => {
    expect(who("who is Ben Moreno seeing")).toEqual(["Ben Moreno"]);
    expect(who("who are Ada Brook's friends")).toEqual(["Ada Vale"]);
    // A nickname with either family name the person bears.
    expect(who("who is Addie Vale married to")).toEqual(["Ada Vale"]);
    expect(who("who is addie brook married to")).toEqual(["Ada Vale"]);
    expect(who("who are Mrs. O'Hara's friends")).toEqual(["Mrs. Dee O'Hara"]);
    expect(who("is Ada Ben's wife")).toEqual([["Ada Vale", "Ben Vale"]]);
    // A family name after a word the system knows still stands alone.
    expect(who("who are the Vale kids")).toEqual(["Ada Vale"]);
    for (const q of ["who is Ben Moreno seeing", "who are the Vale kids"]) expect(route(q)[0]!.unread).toBeUndefined();
  });
});

describe("a word nothing knows straight after a first name is the rest of the name", () => {
  const route = (q: string) => routeByRules(kg, q);

  test("a name no one known bears is said back, whatever else the question says", () => {
    for (const [q, typed] of [
      ["who killed Hal Kozlow", "hal kozlow"],
      ["who killed hal kozlow", "hal kozlow"],
      ["is Gus Whitford's mother still alive", "gus whitford"],
      ["name ben xiv's wives in order", "ben xiv"],
      // With a capital, a word that is a typing error from a filler word is a name too.
      ["who is Ada Snow's mother", "ada snow"],
    ] as const) {
      const [call] = route(q);
      expect(call!.unread).toEqual([{ typed, may: [] }]);
      expect(call!.arguments.character).not.toBe("Hal Lone");
    }
    // The other person named is not answered about on their own.
    expect(route("is Fay really Hal Kozlow's sister")[0]!.unread).toEqual([{ typed: "hal kozlow", may: [] }]);
  });

  test("a family name one letter from the person's own is theirs", () => {
    expect(route("who did Hal Lohe marry")).toEqual([{ name: "relationships_of", arguments: { character: "Hal Lone", kind: "marry" }, respelt: [{ typed: "lohe", read: "lone" }] }]);
    expect(route("Fay Brock's enemies")).toEqual([{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "enemies" }, respelt: [{ typed: "brock", read: "brook" }] }]);
  });

  test("a word that joins two names, a mistyped filler word and a word after a comma are no family names", () => {
    expect(route("Ada vs Fay, who has more friends")[0]!.unread).toBeUndefined();
    expect(route("how do Ada and Fay knoow each other")).toEqual([{ name: "connection_between", arguments: { first: "Ada Vale", second: "Fay Brook" } }]);
    expect(route("Ada, zzyzx aside, who is her husband")[0]!.arguments.character).toBe("Ada Vale");
    expect(route("Ada's zzyzx")[0]!.arguments.character).toBe("Ada Vale");
  });

  test("after a first name with a capital, a word in small letters is no family name", () => {
    expect(route("Ada and Fay barely cross paths. What links them?")).toEqual([{ name: "connection_between", arguments: { first: "Ada Vale", second: "Fay Brook" } }]);
    expect(route("who did Ada smooch")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale" }, unread: [{ typed: "smooch", may: [] }] }]);
    expect(route("did Gus zigzag past his wife")[0]!.arguments).toEqual({ character: "Gus", kind: "wife" });
  });
});

describe("a word with a capital in mid-sentence that nothing knows is a name from outside the story", () => {
  const route = (q: string) => routeByRules(kg, q);
  const unread = (q: string) => route(q)[0]!.unread?.map((u) => u.typed);

  test("it is said back, though a name and a kind were read", () => {
    expect(unread("In Casablanca, who was Ada engaged to?")).toEqual(["casablanca"]);
    expect(unread("Who did Ada marry in Reno?")).toEqual(["reno"]);
    expect(unread("Who was Ada married to before Xavier came along?")).toEqual(["xavier"]);
    expect(unread("is Ada a bit like Dumbledore")).toContain("dumbledore");
  });

  test("not at the start of a sentence, not with a small letter, not a known word with a capital", () => {
    expect(unread("Zanzibar aside, who is Ada's husband")).toBeUndefined();
    expect(unread("Who did Ben marry? Zanzibar?")).toBeUndefined();
    expect(unread("who did Ada marry in reno")).toBeUndefined();
    expect(unread("Who Is Ada's Husband In Season Two")).toBeUndefined();
  });

  test("not a mistyped word of a name, nor a word joined to a name that may be a second name", () => {
    expect(unread("I am confused by the Vaels, who are the kids of Ada Vale?")).toBeUndefined();
    expect(route("What links Ada and Faye?")).toEqual([{ name: "connection_between", arguments: { first: "Ada Vale", second: "Fay Brook" } }]);
  });
});

describe("a name between \"the\" and a noun describes the noun and names no one", () => {
  const route = (q: string) => routeByRules(kg, q);

  test("the people asked about are the others", () => {
    // Before, the family name was a third person and the question was read for the first two.
    expect(route("I just got to the Vale storyline, so how are Fay Brook and Hal Lone linked")).toEqual([{ name: "connection_between", arguments: { first: "Fay Brook", second: "Hal Lone" } }]);
    expect(route("during that Ada Vale mess, who were Fay Brook's enemies")).toEqual([{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "enemies" } }]);
    expect(route("after the Ben Moreno scandal, who was Ada married to")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "married" } }]);
  });

  test("with no one else named, the name is all the question has to go by, and stays", () => {
    expect(route("I only saw bits of the Ada Vale storyline, who was it she married")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "married" } }]);
    expect(route("still not over the Fay Brook thing, so who were her enemies")).toEqual([{ name: "relationships_of", arguments: { character: "Fay Brook", kind: "enemies" } }]);
  });

  test("a noun the question is read by keeps the name", () => {
    expect(route("who are the Vale kids")).toEqual([{ name: "relationships_of", arguments: { character: "Ada Vale", kind: "kids" } }]);
    expect(route("what is the Ada Vale connection to Fay Brook")).toEqual([{ name: "connection_between", arguments: { first: "Ada Vale", second: "Fay Brook" } }]);
  });
});

describe("a name spelt by its sound, on the real graph", () => {
  const real = loadFromDisk();
  const route = (q: string) => routeByRules(real, q);
  const who = (q: string) => route(q)[0]!.arguments.character ?? route(q)[0]!.arguments.first;

  test("a word that is one name with a vowel wrong and another with its first two letters swapped is the better known of the two", () => {
    // "orsen" is "rosen" with two letters the wrong way round, and "orson" with one vowel wrong.
    expect(route("whats the deal with orsen and bree")).toEqual([{ name: "connection_between", arguments: { first: "Orson Hodge", second: "Bree Van de Kamp" }, respelt: [{ typed: "orsen", read: "orson" }] }]);
    expect(route("orsen's wife")).toEqual([{ name: "relationships_of", arguments: { character: "Orson Hodge", kind: "wife" }, respelt: [{ typed: "orsen", read: "orson" }] }]);
    // The mirror: "roson" is "orson" swapped and "rosen" with a vowel wrong, and is Orson as well.
    expect(route("Roson's wife")).toEqual([{ name: "relationships_of", arguments: { character: "Orson Hodge", kind: "wife" }, respelt: [{ typed: "roson", read: "orson" }] }]);
  });

  test("in this graph Orson and Rosen are the only two names a swap and a vowel put equally near", () => {
    const words = [...nameIndex(real).words].filter((w) => /^[a-z]{4,}$/.test(w));
    const swapped = words.map((w) => w[1]! + w[0]! + w.slice(2)).filter((t) => !words.includes(t));
    const both = [...new Set(swapped)].filter((t) => nameWordsByVowel(real, t).some((w) => w.length >= 4)).sort();
    expect(both).toEqual(["orsen", "roson"]);
  });

  test("a reading that makes a name with the words beside it stands, whoever is better known", () => {
    expect(who("who is Maxine Orsen married to")).toBe("Maxine Rosen");
    expect(who("who is Susan Amyer married to")).toBe("Susan Mayer");
    expect(who("who is Amma Solis married to")).toBe('Juanita "Mama" Solis');
    // A title says the word is a family name.
    expect(who("who is Mrs Orsen")).toBe("Maxine Rosen");
  });

  test("a swap is still what was meant where the other name is a consonant or a letter away, not a vowel", () => {
    expect(route("rbee's husband")).toEqual([{ name: "relationships_of", arguments: { character: "Bree Van de Kamp", kind: "husband" }, respelt: [{ typed: "rbee", read: "bree" }] }]);
    // "amyer" is one letter from Amber, "daele" from Dale, "evrn" from Evan: none by a vowel.
    expect(route("Amyer's wife")[0]!.respelt).toEqual([{ typed: "amyer", read: "mayer" }]);
    expect(route("Daele's wife")[0]!.respelt).toEqual([{ typed: "daele", read: "adele" }]);
    expect(route("Evrn's wife")[0]!.respelt).toEqual([{ typed: "evrn", read: "vern" }]);
  });

  test("a long family name two letters from the person's own is theirs", () => {
    expect(route("does katherine mayfare have a daughter")).toEqual([{ name: "relationships_of", arguments: { character: "Katherine Mayfair", kind: "daughter" }, respelt: [{ typed: "mayfare", read: "mayfair" }] }]);
    expect(route("Mike Delfeeno's wife")).toEqual([{ name: "relationships_of", arguments: { character: "Mike Delfino", kind: "wife" }, respelt: [{ typed: "delfeeno", read: "delfino" }] }]);
  });

  test("not another surname: the consonants must be the person's own", () => {
    const unknown = (q: string, typed: string) => expect(route(q)[0]!.unread).toEqual([{ typed, may: [] }]);
    unknown("who is Dave Williamson", "dave williamson");
    unknown("who is Tom Scavone", "tom scavone");
    unknown("who is Edie Britton", "edie britton");
    unknown("who is Libby Collier", "libby collier");
    // An ordinary word after a first name is not her family name either.
    expect(route("did libby collide with bree")[0]!.respelt).toBeUndefined();
  });

  test("not a short one, not one that begins with another letter, and not one that is a letter from someone else's name", () => {
    const unknown = (q: string, typed: string) => expect(route(q)[0]!.unread).toEqual([{ typed, may: [] }]);
    // "Yang" is two letters from Young, and four letters are too few to tell a slip from another name.
    unknown("is Paul Yang married", "paul yang");
    // Two letters from Carlson and from Watson, with another first letter.
    unknown("does Jane Barlton have a daughter", "jane barlton");
    unknown("does Keith Bartson have a daughter", "keith bartson");
    // Two letters from Heller, and one from Zeller, which is someone else's.
    unknown("does Samuel Zellert have a daughter", "samuel zellert");
  });
});

// A few names that will survive the factual review of data/graph.json.
describe("resolveName on the real graph", () => {
  const real = loadFromDisk();
  test.each([
    ["Gaby", "gabrielle"],
    ["Gabrielle", "gabrielle"],
    ["Mrs. McCluskey", "karen"],
    ["Bree Van de Kamp", "bree"],
    ["Van de Kamp", "bree"],
    ["Mary Alice", "maryalice"],
    ["Lynette's", "lynette"],
    ["Orsen Hodge", "orson"],
    ["susan mayer", "susan"],
  ])("%s -> %s", (query, expected) => {
    expect(resolveName(real, query)?.character.id).toBe(expected);
  });
});
