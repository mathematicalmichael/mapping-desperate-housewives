// Typing errors: which words of a question may be passed over, and which may not.
//
// The rules read a question by the words they know and pass over the rest, which is how
// "lately" and "I was wondering" do no harm. A mistyped word is not one of those: in "who
// is Bree maried to" the word passed over is the question. The difference can be told
// without a dictionary:
//
//   A word that is one typing error from a word the rules read, and is not itself a word
//   the system knows, is that word mistyped. It may not be passed over.
//
// Where exactly one word the rules read is that near, the word is read as it: "maried"
// is "married". Where two with different meanings are ("kis": kids, kiss), it is left
// unread, and the answer says that it was given without it.
//
// "Knows" is wide: a word of the vocabulary, a word a rule reads by name, a filler word,
// a word of a name, or any word of the story's own text ("arson" is a word, though it is
// one letter from Orson). "One typing error" is what a hand does on a keyboard:
//
//   two neighbouring letters the wrong way round     married -> mraried
//   a letter left out                                married -> maried
//   a letter struck twice                            married -> marrried
//   the key beside the one meant                     married -> narried
//
// A letter that is neither beside the one meant nor a repeat is not a slip of the hand:
// "theme" is not "them" with a letter added, and "worded" is not "worked".
//
// The first letter is taken as typed: people rarely get it wrong, and without that rule
// every short word has a dozen neighbours ("date", "late", "gate"). It may only change
// places with the second ("hwo"). For the same reason no word of fewer than four letters
// is taken to be what was meant.

import { isRead } from "./lexicon.ts";
import { findMentions, isNameWord, isTitle } from "./names.ts";
import { storyWords } from "./search.ts";
import type { KnowledgeGraph } from "./types.ts";
import { isStopword, stem, vocabularyForm, vocabularyStem } from "./vocab.ts";

const LETTERS = "abcdefghijklmnopqrstuvwxyz";

/** The keys beside each letter on a QWERTY keyboard, in its own row and the rows above
 *  and below. */
const BESIDE: Record<string, string> = {
  q: "wa", w: "qeas", e: "wrsd", r: "etdf", t: "ryfg", y: "tugh", u: "yihj", i: "uojk", o: "ipkl", p: "ol",
  a: "qwsz", s: "awedzx", d: "serfxc", f: "drtgcv", g: "ftyhvb", h: "gyujbn", j: "huiknm", k: "jiolm", l: "kop",
  z: "asx", x: "zsdc", c: "xdfv", v: "cfgb", b: "vghn", n: "bhjm", m: "njk",
};

/** How a typed word differs from the word meant, likeliest first. */
const SLIPS = ["swapped", "doubled", "dropped", "beside"] as const;
type Slip = (typeof SLIPS)[number];

/** Every string that one typing error turns into `typed`, with the error it would be.
 *  The first letter stays, except that it may have changed places with the second. */
export function oneSlipFrom(typed: string): Map<string, Slip> {
  const out = new Map<string, Slip>();
  const add = (word: string, slip: Slip) => {
    if (word !== typed && !out.has(word)) out.set(word, slip);
  };
  const n = typed.length;
  for (let i = 0; i + 1 < n; i++) add(typed.slice(0, i) + typed[i + 1] + typed[i] + typed.slice(i + 2), "swapped");
  for (let i = 1; i < n; i++) if (typed[i] === typed[i - 1]) add(typed.slice(0, i) + typed.slice(i + 1), "doubled");
  for (let i = 1; i <= n; i++) for (const c of LETTERS) add(typed.slice(0, i) + c + typed.slice(i), "dropped");
  for (let i = 1; i < n; i++) for (const c of BESIDE[typed[i]!] ?? "") add(typed.slice(0, i) + c + typed.slice(i + 1), "beside");
  return out;
}

/** The shortest word that can be what was meant: below it, a word has too many
 *  neighbours. What was typed may be a letter shorter ("wth"). */
const SHORTEST = 4;

/** A word as the system writes it: a word of the vocabulary in one of its forms, a word
 *  a rule reads by name, a filler word, a word of a name, or a word of the story's text. */
function listed(kg: KnowledgeGraph, word: string): boolean {
  return isRead(word) || isStopword(word) || !!vocabularyForm(word) || isNameWord(kg, word) || isTitle(word) || storyWords(kg).has(word);
}

/** The regular endings of English, each with the last letters of the words it goes on:
 *  "worker" and "cheaters" are words if "work" and "cheat" are. No ending repeats the
 *  letter before it, so "kidss" and "marriedd" are not "kids" and "married" with one. */
const ENDINGS: [ending: string, after: RegExp][] = [
  ["s", /[^s]$/], ["es", /(?:s|x|z|ch|sh|o)$/], ["d", /e$/], ["ed", /[^e]$/], ["ing", /[^e]$/],
  ["r", /e$/], ["rs", /e$/], ["er", /[^e]$/], ["ers", /[^e]$/], ["ly", /[^l]$/],
];

/** Is this a word the system knows, so that it is never taken for another? Listed, or
 *  read by the vocabulary as it stands ("relate", "tied": the stemmer knows more forms
 *  than are listed, though a bare stem of some length such as "peopl" is no form), or a
 *  listed word of four letters or more with a regular ending. */
function known(kg: KnowledgeGraph, word: string): boolean {
  if (listed(kg, word) || (vocabularyStem(word) && (stem(word) !== word || word.length <= SHORTEST))) return true;
  return ENDINGS.some(([ending, after]) => {
    const base = word.slice(0, -ending.length);
    return word.endsWith(ending) && base.length >= SHORTEST && after.test(base) && listed(kg, base);
  });
}

/** What a word the rules read means to them, as a key: two forms of one vocabulary word
 *  ("friend", "friends") mean the same, and so do any two filler words. Undefined for a
 *  word the rules do not read. */
function meaning(word: string): string | undefined {
  const stem = vocabularyForm(word);
  if (stem) return `vocabulary ${stem}`;
  if (isRead(word)) return `rule ${word}`;
  return isStopword(word) ? "filler" : undefined;
}

const LESS = "less";

export interface Misspelt {
  /** The word as typed, lower case. */
  typed: string;
  /** The words it may be, likeliest typing error first, one for each meaning. */
  may: string[];
}

/** The words the rules read that are one typing error from this one, one for each
 *  meaning. Empty for a word the system knows, a short word, a word that is near
 *  nothing, and a word that is near filler words only: mistyped or not, that one is
 *  passed over, and "snow" is not "show". */
export function nearWords(kg: KnowledgeGraph, typed: string): string[] {
  const word = typed.toLowerCase();
  // "chidlless": the ending the rules read on a kind word, on a mistyped one.
  if (word.endsWith(LESS) && !known(kg, word)) {
    const base = nearWords(kg, word.slice(0, -LESS.length)).filter((w) => vocabularyForm(w));
    if (base.length) return base.map((w) => w + LESS);
  }
  if (word.length < SHORTEST - 1 || !/^[a-z]+$/.test(word) || known(kg, word)) return [];
  const byMeaning = new Map<string, { word: string; rank: number }>();
  for (const [candidate, slip] of oneSlipFrom(word)) {
    if (candidate.length < SHORTEST) continue;
    const key = meaning(candidate);
    if (!key) continue;
    const rank = SLIPS.indexOf(slip);
    const prior = byMeaning.get(key);
    if (!prior || rank < prior.rank) byMeaning.set(key, { word: candidate, rank });
  }
  if ([...byMeaning.keys()].every((key) => key === "filler")) return [];
  return [...byMeaning.values()].sort((a, b) => a.rank - b.rank).map((c) => c.word);
}

export interface Spelt {
  /** The question with each mistyped word that has one reading written as that word. */
  text: string;
  /** Those words: as typed, and as read. */
  respelt: { typed: string; read: string }[];
  /** The mistyped words that have more than one reading, left as typed. */
  unread: Misspelt[];
}

/** Read the mistyped words of a question: outside names, each word that is one typing
 *  error from a word the rules read. Capitals are kept where the word had one. */
export function respell(kg: KnowledgeGraph, question: string): Spelt {
  const mentions = findMentions(kg, question);
  const respelt: Spelt["respelt"] = [];
  const unread: Misspelt[] = [];
  let i = -1;
  const text = question.replace(/\S+/g, (token) => {
    i++;
    if (mentions.some((m) => i >= m.start && i < m.end)) return token;
    return token.replace(/[A-Za-z]+/g, (run) => {
      const typed = run.toLowerCase();
      const may = nearWords(kg, typed);
      if (!may.length) return run;
      if (may.length > 1) {
        if (!unread.some((u) => u.typed === typed)) unread.push({ typed, may });
        return run;
      }
      const read = may[0]!;
      if (!respelt.some((r) => r.typed === typed)) respelt.push({ typed, read });
      return /^[A-Z]/.test(run) ? read[0]!.toUpperCase() + read.slice(1) : read;
    });
  });
  return { text, respelt, unread };
}
