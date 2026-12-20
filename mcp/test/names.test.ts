import { describe, expect, test } from "bun:test";
import { findMentions, resolveName } from "../src/core/index.ts";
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
