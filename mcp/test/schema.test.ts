// data/schema.json is the one statement of the dataset's vocabulary. These tests hold it
// to what the code assumes, so a slip in the file fails here and not in an answer.

import { expect, test } from "bun:test";
import { DIRECTED_KINDS, KIND_DEFS, PERIOD, SCHEMA, TYPES, formerOf, pattern, wordList } from "../src/core/schema.ts";
import { KIN, PERIOD_PHRASE, actEnds, kindWordAlone, stem, takesKindBefore, tieNamed, toGroup, toKind, toSeasons } from "../src/core/vocab.ts";

test("every kind belongs to a declared type, and a directed kind reads both ways", () => {
  for (const [kind, def] of Object.entries(KIND_DEFS)) {
    expect(TYPES, kind).toContain(def.type);
    if (def.directed) expect([kind, !!def.forward, !!def.reverse]).toEqual([kind, true, true]);
    if (def.both_ways) expect([kind, def.directed]).toEqual([kind, true]);
  }
  expect(DIRECTED_KINDS.length).toBeGreaterThan(0);
});

test("a kind that records another as ended names a kind of the same type, neither directed, and no chain of them", () => {
  const former = Object.entries(KIND_DEFS).filter(([, def]) => def.former !== undefined);
  expect(former.length).toBeGreaterThan(0);
  for (const [kind, def] of former) {
    const earlier = KIND_DEFS[def.former!];
    expect([kind, earlier !== undefined, def.former !== kind]).toEqual([kind, true, true]);
    expect([kind, earlier!.type, !!earlier!.directed, !!def.directed, earlier!.former]).toEqual([kind, def.type, false, false, undefined]);
    expect(formerOf(def.former!)).toContain(kind);
  }
  expect(formerOf("no such kind")).toEqual([]);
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

test("a group's phrase is two or more words, belongs to one group, term or role, and reads as the group", () => {
  const others = new Set([...SCHEMA.terms, ...SCHEMA.roles].flatMap((t) => t.phrases ?? []).map((p) => p.split(" ").map(stem).join(" ")));
  const owner = new Map<string, string>();
  for (const [group, phrases] of Object.entries(SCHEMA.group_phrases ?? {})) {
    expect([group, group in SCHEMA.groups]).toEqual([group, true]);
    for (const p of phrases) {
      expect([p, /^[a-z]+( [a-z]+)+$/.test(p)]).toEqual([p, true]);
      const key = p.split(" ").map(stem).join(" ");
      expect([p, owner.get(key), others.has(key)]).toEqual([p, undefined, false]);
      owner.set(key, group);
      expect([p, toGroup(p)]).toEqual([p, group]);
      // In a sentence, and in the singular.
      expect([p, toGroup(`who are the ${p} of the show`)]).toEqual([p, group]);
      expect([p, toGroup(p.replace(/s$/, ""))]).toEqual([p, group]);
    }
  }
});

test("the period's name is one lower-case word and its range is whole numbers", () => {
  // The name goes into regular expressions unescaped, and its first letter is the short
  // form ("s3").
  expect(PERIOD.name).toMatch(/^[a-z]+$/);
  expect([Number.isInteger(PERIOD.first), Number.isInteger(PERIOD.last)]).toEqual([true, true]);
  expect(PERIOD.first).toBeGreaterThanOrEqual(0);
  expect(PERIOD.first).toBeLessThanOrEqual(PERIOD.last);
});

test("ordinals count from the first period and the short form takes any number", () => {
  expect(toSeasons(`the first ${PERIOD.name}`)).toEqual([PERIOD.first]);
  expect(toSeasons(`the last ${PERIOD.name}`)).toEqual([PERIOD.last]);
  expect(toSeasons(`${PERIOD.name[0]}${PERIOD.last}`)).toEqual([PERIOD.last]);
  // A number past the range is still read whole, so that it can be reported as out of range.
  const beyond = `${PERIOD.name[0]}${PERIOD.last + 10}`;
  expect(toSeasons(beyond)).toEqual([PERIOD.last + 10]);
  expect(`in ${beyond} only`.match(PERIOD_PHRASE)).toEqual([beyond]);
});

test("term and role labels are unique", () => {
  // A label is how a filter is said back and how it is read again.
  const repeated = (labels: string[]) => labels.filter((l, i) => labels.indexOf(l) !== i);
  expect(repeated(SCHEMA.terms.map((t) => t.label))).toEqual([]);
  expect(repeated(SCHEMA.roles.map((r) => r.label))).toEqual([]);
});

test("a word belongs to one term only, and to one role only", () => {
  // Words are looked up by stem, and a stem listed twice would silently mean the later one.
  const clashes = (lists: { label: string; words: string }[]) => {
    const owner = new Map<string, string>();
    const found: string[] = [];
    for (const { label, words } of lists)
      for (const s of new Set(wordList(words).map(stem))) {
        if (owner.has(s)) found.push(`${s}: ${owner.get(s)} and ${label}`);
        owner.set(s, label);
      }
    return found;
  };
  expect(clashes(SCHEMA.terms)).toEqual([]);
  expect(clashes(SCHEMA.roles)).toEqual([]);
});

test("a phrase is two or more words, belongs to one term or role, and reads as it", () => {
  const owner = new Map<string, string>();
  const said = (label: string, phrases: string[] = []) =>
    phrases.map((p) => {
      expect([p, /^[a-z]+( [a-z]+)+$/.test(p)]).toEqual([p, true]);
      const key = p.split(" ").map(stem).join(" ");
      expect([p, owner.get(key)]).toEqual([p, undefined]);
      owner.set(key, label);
      return p;
    });
  for (const t of SCHEMA.terms) for (const p of said(t.label, t.phrases)) expect([p, toKind(p)?.label]).toEqual([p, t.label]);
  for (const r of SCHEMA.roles)
    for (const p of said(r.label, r.phrases)) {
      const found = toKind(p);
      expect([p, found?.kinds?.includes(r.kind), found?.label.endsWith(`(${r.label})`)]).toEqual([p, true, true]);
    }
  // Any form of its words will do, and other words around it do not hide it.
  expect(toKind("working for")?.label).toBe(toKind("boss")?.label);
  expect(toKind("who she works under now")?.label).toBe(toKind("boss")?.label);
  expect(toKind("murdered by")?.label).toBe(toKind("killer")?.label);
  // Not the words apart, or in another order.
  expect(toKind("out with")?.label).toBeUndefined();
  expect(toKind("for work")?.label).toBe(toKind("work")?.label);
});

test("the words a term lists as naming the tie itself are its own words, and are read as written", () => {
  const listed = SCHEMA.terms.filter((t) => t.ties);
  expect(listed.length).toBeGreaterThan(0);
  for (const t of listed) {
    const own = new Set(wordList(t.words));
    for (const w of wordList(t.ties!)) expect([t.label, w, own.has(w), tieNamed(w)]).toEqual([t.label, w, true, t.type]);
    // Its other words name no tie: a verb form or a word for people is not one.
    for (const w of [...own].filter((w) => !wordList(t.ties!).includes(w))) expect([w, tieNamed(w)]).toEqual([w, undefined]);
  }
  expect(tieNamed("Jobs")).toBe(tieNamed("jobs"));
  expect(tieNamed("bosses")).toBeUndefined();
});

test("a term that states its subject names one directed kind, and both ends of it can be asked for", () => {
  const stated = SCHEMA.terms.filter((t) => t.subject);
  expect(stated.length).toBeGreaterThan(0);
  for (const t of stated) {
    expect([t.label, t.kinds?.length, KIND_DEFS[t.kinds![0]!]?.directed]).toEqual([t.label, 1, true]);
    // Each end is a role of that kind that no pattern narrows.
    for (const side of ["source", "target"]) expect([t.label, side, SCHEMA.roles.some((r) => r.kind === t.kinds![0] && r.side === side && !r.pattern)]).toEqual([t.label, side, true]);
    // The term's phrases give the two ends; so do its words that are not a role's.
    for (const p of t.phrases ?? []) expect([p, actEnds(p)?.length]).toEqual([p, 2]);
    const roleWords = new Set(SCHEMA.roles.flatMap((r) => wordList(r.words)));
    for (const w of wordList(t.words).filter((w) => !roleWords.has(w))) expect([w, actEnds(w)?.length]).toEqual([w, 2]);
  }
  // The person a verb is said of is asked about as the subject's end, or as the other.
  const killed = actEnds("killed")!;
  expect(killed.map((end) => toKind(end)?.side)).toEqual(["source", "target"]);
  expect(actEnds("took the life of")).toEqual(killed);
  // A word that names an end itself gives none, and neither does a kind with no direction.
  for (const end of killed) expect([end, actEnds(end)]).toEqual([end, undefined]);
  expect(actEnds("married")).toBeUndefined();
});

test("a word that takes its kind from the word before it is also a word of a term", () => {
  // Alone it does not say which kind; the term that lists it is what the tool names as
  // one of its readings.
  for (const word of wordList(SCHEMA.questions.takes_kind_before ?? "")) {
    expect([word, takesKindBefore(word), toKind(word), !!kindWordAlone(word)]).toEqual([word, true, undefined, true]);
    expect([word, SCHEMA.terms.some((t) => wordList(t.words).includes(word))]).toEqual([word, true]);
  }
  expect(takesKindBefore("friend")).toBe(false);
});

test("every role word reads as its role", () => {
  // A role applies only within a term that holds its kind, so each of its words must
  // also be a word of such a term.
  for (const r of SCHEMA.roles)
    for (const word of wordList(r.words)) {
      const found = toKind(word);
      expect([word, found?.kinds?.includes(r.kind), found?.label.endsWith(`(${r.label})`)]).toEqual([word, true, true]);
    }
});

test("a term derives only kin the code can work out", () => {
  for (const t of SCHEMA.terms) if (t.derive !== undefined) expect(KIN as readonly string[], t.label).toContain(t.derive);
});
