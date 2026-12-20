// data/schema.json is the one statement of the dataset's vocabulary. These tests hold it
// to what the code assumes, so a slip in the file fails here and not in an answer.

import { expect, test } from "bun:test";
import { DIRECTED_KINDS, KIND_DEFS, PERIOD, SCHEMA, TYPES, pattern, wordList } from "../src/core/schema.ts";
import { toGroup, toKind } from "../src/core/vocab.ts";

test("every kind belongs to a declared type, and a directed kind reads both ways", () => {
  for (const [kind, def] of Object.entries(KIND_DEFS)) {
    expect(TYPES, kind).toContain(def.type);
    if (def.directed) expect([kind, !!def.forward, !!def.reverse]).toEqual([kind, true, true]);
    if (def.both_ways) expect([kind, def.directed]).toEqual([kind, true]);
  }
  expect(DIRECTED_KINDS.length).toBeGreaterThan(0);
});

test("terms and roles name kinds that exist, of the right type", () => {
  for (const t of SCHEMA.terms) {
    expect(TYPES, t.label).toContain(t.type);
    for (const k of t.kinds ?? []) expect([t.label, KIND_DEFS[k]?.type]).toEqual([t.label, t.type]);
  }
  for (const r of SCHEMA.roles) {
    expect(KIND_DEFS[r.kind], r.label).toBeDefined();
    if (r.side) expect([r.label, KIND_DEFS[r.kind]!.directed]).toEqual([r.label, true]);
  }
});

test("every pattern in the schema is a valid regular expression", () => {
  const sources = [...SCHEMA.terms.flatMap((t) => [t.pattern, t.mention, t.must]), ...SCHEMA.roles.map((r) => r.pattern)];
  for (const s of sources) if (s) expect(() => pattern(s)).not.toThrow();
});

test("every kind can be asked for by one of its own words", () => {
  for (const t of SCHEMA.terms) {
    const word = wordList(t.words)[0]!;
    const found = toKind(word);
    expect([word, found?.type]).toEqual([word, t.type]);
  }
});

test("every group can be asked for by its own name and by its words", () => {
  for (const [group, words] of Object.entries(SCHEMA.groups)) {
    expect(toGroup(group, Object.keys(SCHEMA.groups))).toBe(group);
    expect(wordList(words).length).toBeGreaterThan(0);
  }
});

test("the period has a name and a range", () => {
  expect(PERIOD.name.length).toBeGreaterThan(0);
  expect(PERIOD.first).toBeLessThanOrEqual(PERIOD.last);
});
