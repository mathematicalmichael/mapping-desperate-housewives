// Forgiving character-name matching: "Gaby", "Mrs. McCluskey", "bree van de kamp",
// "Orsen". A small model copies the name out of the question as the user typed it, so
// all of the tolerance has to live here.

import { degree } from "./load.ts";
import { SCHEMA, wordList } from "./schema.ts";
import type { Character, KnowledgeGraph } from "./types.ts";

/** Forms of address that precede a name ("Mrs.", "Detective"): data/schema.json. */
const TITLES = new Set(wordList(SCHEMA.names.titles));

/** Lowercase, strip accents and possessives, punctuation to spaces. */
export function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Drop leading titles only: in "andrew father" the second word is not a title. */
const untitled = (tokens: string[]) => {
  let i = 0;
  while (i < tokens.length && TITLES.has(tokens[i]!)) i++;
  return tokens.slice(i);
};

interface Entry {
  character: Character;
  weight: number;
}

export interface NameIndex {
  /** Exact lookups: normalised form -> candidates. */
  keys: Map<string, Entry[]>;
  /** All name tokens of each character, for "every word matches" lookups. */
  tokens: Map<string, Set<string>>;
  /** Every word of every name and alias. */
  words: Set<string>;
}

const indexes = new WeakMap<KnowledgeGraph, NameIndex>();

function buildIndex(kg: KnowledgeGraph): NameIndex {
  const keys = new Map<string, Entry[]>();
  const tokens = new Map<string, Set<string>>();
  const add = (key: string, character: Character, weight: number) => {
    if (!key) return;
    const list = keys.get(key) ?? [];
    const prior = list.find((e) => e.character === character);
    if (prior) prior.weight = Math.max(prior.weight, weight);
    else list.push({ character, weight });
    keys.set(key, list);
  };

  // A token shared by several characters ("juanita", "nick") must not let whichever
  // of them happens to own it as an id win outright.
  const tokenOwners = new Map<string, number>();
  for (const c of kg.characters) for (const t of new Set(untitled(norm(c.name).split(" ")))) tokenOwners.set(t, (tokenOwners.get(t) ?? 0) + 1);

  for (const c of kg.characters) {
    const mine = new Set<string>();
    // Nicknames and married names ("Gaby", "Bree Hodge") come from the graph's `aliases`.
    const names = [c.name, ...c.aliases];
    names.forEach((name, i) => {
      const base = i === 0 ? 1 : 0.96; // the display name outranks an alias
      const full = norm(name).split(" ").filter(Boolean);
      const bare = untitled(full);
      full.forEach((t) => mine.add(t));
      add(full.join(" "), c, base);
      add(bare.join(" "), c, base - 0.02);
      // "mary alice" for Mary Alice Young; "van de kamp" for Bree Van de Kamp.
      for (let n = 1; n < bare.length; n++) {
        add(bare.slice(0, n).join(" "), c, base - 0.1);
        add(bare.slice(n).join(" "), c, base - (n === bare.length - 1 && bare.length > 2 ? 0.25 : 0.2));
      }
      for (const t of bare.slice(1, -1)) add(t, c, base - 0.3);
    });
    add(norm(c.id), c, (tokenOwners.get(c.id) ?? 0) > 1 ? 0.9 : 1);
    tokens.set(c.id, mine);
  }
  return { keys, tokens, words: new Set([...tokens.values()].flatMap((set) => [...set])) };
}

export function nameIndex(kg: KnowledgeGraph): NameIndex {
  let idx = indexes.get(kg);
  if (!idx) indexes.set(kg, (idx = buildIndex(kg)));
  return idx;
}

/** Edit distance with adjacent transpositions, cut off once it exceeds `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2]! + 1);
      cur[j] = v;
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length]!;
}

/** Is this word part of some character's name or alias? */
export function isNameWord(kg: KnowledgeGraph, word: string): boolean {
  return nameIndex(kg).words.has(norm(word));
}

/** Do these words, in this order, make a name or part of one that the index knows:
 *  "carlos solis", "van de kamp", "mary alice"? */
export function isNameSpan(kg: KnowledgeGraph, words: string[]): boolean {
  return nameIndex(kg).keys.has(words.map(norm).join(" "));
}

/** Is this a form of address ("mrs", "detective")? */
export const isTitle = (word: string): boolean => TITLES.has(word.toLowerCase());

export interface NameMatch {
  character: Character;
  /** 1 = the exact name; below about 0.7 the match rests on spelling tolerance. */
  score: number;
  /** Other characters the same words could mean, best first. */
  alternatives: Character[];
}

function rank(kg: KnowledgeGraph, found: Map<Character, number>): NameMatch | null {
  const ranked = [...found.entries()].sort((a, b) => b[1] - a[1] || degree(kg, b[0].id) - degree(kg, a[0].id));
  const top = ranked[0];
  if (!top) return null;
  return {
    character: top[0],
    score: top[1],
    alternatives: ranked.slice(1).filter(([, w]) => w >= top[1] - 0.25).slice(0, 5).map(([c]) => c),
  };
}

export function resolveName(kg: KnowledgeGraph, query: string): NameMatch | null {
  const idx = nameIndex(kg);
  const q = norm(query);
  if (!q) return null;
  const qTokens = q.split(" ");
  const bare = untitled(qTokens).join(" ") || q;
  const found = new Map<Character, number>();
  const offer = (c: Character, w: number) => found.set(c, Math.max(found.get(c) ?? 0, w));

  for (const e of idx.keys.get(q) ?? []) offer(e.character, e.weight);
  if (bare !== q) for (const e of idx.keys.get(bare) ?? []) offer(e.character, e.weight * 0.98);
  if (found.size) return rank(kg, found);

  // Every word of the query is one of the character's name words ("mama solis").
  for (const c of kg.characters) {
    const have = idx.tokens.get(c.id)!;
    if (qTokens.every((t) => have.has(t))) offer(c, 0.72);
    else if (bare.split(" ").every((t) => have.has(t))) offer(c, 0.68);
  }
  if (found.size) return rank(kg, found);

  // Spelling tolerance: one slip in a short name, two in a long one; or a clipped
  // first name ("Kat", "Dani").
  const max = bare.length >= 8 ? 2 : bare.length >= 4 ? 1 : 0;
  for (const [key, entries] of idx.keys) {
    let w = 0;
    if (max > 0) {
      const d = editDistance(bare, key, max);
      if (d <= max) w = 0.66 - d * 0.06;
    }
    if (!w && bare.length >= 3 && !bare.includes(" ") && !key.includes(" ") && key.startsWith(bare)) w = 0.5;
    if (w) for (const e of entries) offer(e.character, w * e.weight);
  }
  return rank(kg, found);
}

export interface Mention {
  character: Character;
  alternatives: Character[];
  /** Token span in the normalised question: [start, end). */
  start: number;
  end: number;
  text: string;
  /** Written as a possessive ("Bree's", "brees"): in "Bree's husband Orson" the question
   *  is about Orson. */
  possessive: boolean;
}

// Names that are also ordinary words; as a lone lowercase word in a sentence they are
// more likely the word. "Rose's enemies" still matches because the name is capitalised.
const COMMON_WORDS = new Set(wordList(SCHEMA.names.common_words));

/** Find character names inside a free-text question, longest spans first. */
export function findMentions(kg: KnowledgeGraph, text: string): Mention[] {
  const idx = nameIndex(kg);
  const raw = text.split(/\s+/).filter(Boolean);
  const toks = raw.map((w) => norm(w));
  const used = new Array<boolean>(toks.length).fill(false);
  const out: Mention[] = [];
  for (let len = Math.min(4, toks.length); len >= 1; len--) {
    for (let i = 0; i + len <= toks.length; i++) {
      if (used.slice(i, i + len).some(Boolean)) continue;
      const span = toks.slice(i, i + len);
      if (span.some((t) => !t)) continue;
      const key = span.join(" ");
      const bare = untitled(key.split(" ")).join(" ");
      if (!bare) continue;
      let entries = idx.keys.get(key) ?? (bare !== key ? idx.keys.get(bare) : undefined);
      // "gabys husband", "andrews dad": a possessive typed without its apostrophe.
      let possessive = /['’]s?$/.test(raw[i + len - 1]!.replace(/[^\w'’]+$/, ""));
      if (!entries && key.length > 3 && key.endsWith("s")) {
        entries = idx.keys.get(key.slice(0, -1));
        possessive = true;
      }
      if (len === 1) {
        entries = entries?.filter((e) => e.weight >= 0.75);
        const capitalised = /^[A-Z]/.test(raw[i]!) && i > 0;
        if (COMMON_WORDS.has(key) && !capitalised && toks.length > 1) continue;
      }
      if (!entries?.length) continue;
      const m = rank(kg, new Map(entries.map((e) => [e.character, e.weight])));
      if (!m) continue;
      for (let k = i; k < i + len; k++) used[k] = true;
      out.push({ character: m.character, alternatives: m.alternatives, start: i, end: i + len, text: raw.slice(i, i + len).join(" "), possessive });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/** A person's names, each as its words without a title: the name shown and the aliases. */
const namesOf = (c: Character): string[][] => [c.name, ...c.aliases].map((n) => untitled(norm(n).split(" ").filter(Boolean))).filter((n) => n.length);

/** Does this person bear the family name: is it the end of one of their names, after a
 *  first name ("scavo" of Tom Scavo, "van de kamp" of Bree Van de Kamp)? */
export function bears(c: Character, family: string): boolean {
  const f = norm(family).split(" ");
  return namesOf(c).some((n) => n.length > f.length && n.slice(-f.length).join(" ") === f.join(" "));
}

const VOWELS = "aeiou";
/** A word without its vowels: what is left of a name when it is spelt by its sound. */
const consonants = (word: string): string => [...word].filter((ch) => !VOWELS.includes(ch)).join("");

/** The family name this person bears that the word is a misspelling of, and how many
 *  letters off it is. One letter, where the word is long enough to have few neighbours
 *  ("orlofski" of Eddie Orlofsky). Two letters, where the word is the name spelt by its
 *  sound ("mayfare" of Katherine Mayfair, "delfeeno" of Mike Delfino): seven letters or
 *  more, the same first letter, the same consonants in the same order, and not one
 *  letter from a word of someone else's name. Another surname is not that: "Williamson"
 *  is not Williams, "Scavone" is not Scavo, and "Samuel Zellert" is nearer Zeller than
 *  Heller. */
export function familyNameNear(kg: KnowledgeGraph, c: Character, word: string): { family: string; off: number } | undefined {
  if (word.length < 5) return undefined;
  const families = namesOf(c).filter((n) => n.length > 1).map((n) => n[n.length - 1]!);
  const one = families.find((f) => editDistance(f, word, 1) <= 1);
  if (one) return { family: one, off: 1 };
  if (word.length < 7) return undefined;
  const two = families.find((f) => f[0] === word[0] && consonants(f) === consonants(word) && editDistance(f, word, 2) <= 2);
  if (!two) return undefined;
  const mine = nameIndex(kg).tokens.get(c.id)!;
  const anothers = [...nameIndex(kg).words].some((n) => !mine.has(n) && editDistance(n, word, 1) <= 1);
  return anothers ? undefined : { family: two, off: 2 };
}


/** The words of names that are this word but for one vowel written for another, the
 *  first letter aside: what a name spelt by its sound looks like ("orsen": orson). */
export function nameWordsByVowel(kg: KnowledgeGraph, word: string): string[] {
  const w = norm(word);
  const apart = (n: string) => [...n].flatMap((ch, i) => (ch === w[i] ? [] : [i]));
  return [...nameIndex(kg).words].filter((n) => {
    if (n.length !== w.length || n[0] !== w[0]) return false;
    const at = apart(n);
    return at.length === 1 && VOWELS.includes(n[at[0]!]!) && VOWELS.includes(w[at[0]!]!);
  });
}

/** Is this word one of the words of the person's name or aliases? */
export function bearsWord(kg: KnowledgeGraph, c: Character, word: string): boolean {
  return nameIndex(kg).tokens.get(c.id)!.has(norm(word));
}

/** The family name a mention is, where it is one standing alone: the end of the person's
 *  name and not the start of any of their names ("Scavo", "Van de Kamp"). Undefined for a
 *  first name, a nickname, a full name, and a family name after a title. */
export function familyNameAlone(m: Mention): string | undefined {
  // "Ms. Britt" is whole as it stands: no first name goes before a title.
  const words = norm(m.text).split(" ").filter(Boolean);
  const said = words.join(" ");
  if (!said || TITLES.has(words[0]!) || !bears(m.character, said)) return undefined;
  // "Mrs. Scavo" is a title and the family name, not a name that starts with it.
  const starts = [m.character.name, ...m.character.aliases].map((n) => norm(n).split(" ").filter(Boolean)).filter((n) => !TITLES.has(n[0]!));
  return starts.some((n) => n.slice(0, said.split(" ").length).join(" ") === said) ? undefined : said;
}

/** The people who bear a family name whose first name the word may be, each with that
 *  first name: at most one typing error from it ("tmo" before "Scavo" is "tom"), or cut
 *  short ("Dani" before "Van de Kamp" is "danielle"). Inside one family the names are
 *  few, so a short name and any one error are allowed here, as they are not elsewhere. */
export function familyMembersNear(kg: KnowledgeGraph, word: string, family: string): { character: Character; first: string }[] {
  const w = norm(word);
  const out: { character: Character; first: string }[] = [];
  for (const c of kg.characters) {
    if (!bears(c, family)) continue;
    const first = namesOf(c).map((n) => n[0]!).find((f) => f !== w && (editDistance(w, f, 1) <= 1 || (w.length >= 3 && f.startsWith(w))));
    if (first) out.push({ character: c, first });
  }
  return out;
}
