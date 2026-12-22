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
//
// One reading is not a slip of the hand. A name is spelt by its sound too, so a word of
// a name that is the typed word but for one vowel stands beside one reached by swapping
// the first two letters, and the name resolver says which is meant (`bySound`).

import { isRead } from "./lexicon.ts";
import { bearsWord, familyMembersNear, familyNameAlone, findMentions, isNameSpan, isNameWord, isTitle, nameWordsByVowel, resolveName } from "./names.ts";
import { storyWords } from "./search.ts";
import type { KnowledgeGraph } from "./types.ts";
import { isStopword, stem, toKind, vocabularyForm, vocabularyStem } from "./vocab.ts";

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
export function known(kg: KnowledgeGraph, word: string): boolean {
  if (listed(kg, word) || (vocabularyStem(word) && (stem(word) !== word || word.length <= SHORTEST))) return true;
  return ENDINGS.some(([ending, after]) => {
    const base = word.slice(0, -ending.length);
    return word.endsWith(ending) && base.length >= SHORTEST && after.test(base) && listed(kg, base);
  });
}

/** What a word the rules read means to them, as a key: two forms of one vocabulary word
 *  ("friend", "friends") mean the same, and so do any two filler words; a word of a
 *  name means that word. Undefined for a word the rules do not read. */
function meaning(kg: KnowledgeGraph, word: string): string | undefined {
  const stem = vocabularyForm(word);
  // Two words for one thing mean the same: "kids" and "kiddos" are both someone's children.
  const kind = stem ? toKind(word) : undefined;
  if (stem) return `vocabulary ${kind ? kind.label : stem}`;
  if (isRead(word)) return `rule ${word}`;
  if (isNameWord(kg, word)) return `name ${word}`;
  return isStopword(word) ? "filler" : undefined;
}

const LESS = "less";

/** Is the word read as a word of a name and as nothing else? */
const nameOnly = (kg: KnowledgeGraph, word: string): boolean => meaning(kg, word) === `name ${word}`;

/** A name is spelt by its sound as often as a hand slips. "orsen" is Rosen with its
 *  first two letters the wrong way round, and it is Orson with one vowel written for
 *  another: the two are equally near. So where a word of a name is reached only by that
 *  swap, and another word of a name is the typed word but for one vowel, the one meant
 *  is the one whose bearer the name resolver takes the typed word for, which is the
 *  better known of the two (`resolveName`). Where the resolver settles on neither, both
 *  stay, and the word is left unread. Only for a word that makes no name with the words
 *  beside it and follows no title: "Maxine Orsen" and "Mrs Orsen" are Maxine Rosen. */
function bySound(kg: KnowledgeGraph, typed: string, may: string[]): string[] {
  const swapped = may.filter((w) => nameOnly(kg, w) && w[0] !== typed[0]);
  if (!swapped.length) return may;
  const rivals = nameWordsByVowel(kg, typed).filter((w) => w.length >= SHORTEST && nameOnly(kg, w) && !may.includes(w));
  if (!rivals.length) return may;
  const who = resolveName(kg, typed)?.character;
  const meant = who ? [...swapped, ...rivals].filter((w) => bearsWord(kg, who, w)) : [];
  const rest = may.filter((w) => !swapped.includes(w));
  return meant.length === 1 ? [...rest, meant[0]!] : [...may, ...rivals];
}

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
    const key = meaning(kg, candidate);
    if (!key) continue;
    const rank = SLIPS.indexOf(slip);
    const prior = byMeaning.get(key);
    if (!prior || rank < prior.rank) byMeaning.set(key, { word: candidate, rank });
  }
  if ([...byMeaning.keys()].every((key) => key === "filler")) return [];
  return [...byMeaning.values()].sort((a, b) => a.rank - b.rank).map((c) => c.word);
}

/** Is the word none the system knows and no typing error from one ("kono", "viii"; not
 *  "knoow", which is "know", nor "Myafairs")? Such a word is not a slip of the hand: it
 *  is a word from outside what the system reads. A filler word is not written with a
 *  capital in mid-sentence, so with one, being a typing error from a filler word does
 *  not count: "Snow" is not "show". */
export function strange(kg: KnowledgeGraph, typed: string, capital = false): boolean {
  const word = typed.toLowerCase();
  return /^[a-z]+$/.test(word) && !known(kg, word) && ![...oneSlipFrom(word).keys()].some((c) => known(kg, c) && !(capital && isStopword(c)));
}

export interface Spelt {
  /** The question with each mistyped word that has one reading written as that word. */
  text: string;
  /** Those words: as typed, and as read. */
  respelt: { typed: string; read: string }[];
  /** The mistyped words that have more than one reading, left as typed. */
  unread: Misspelt[];
}

/** The words that join two names: "Ada and Fay", "Ada or Fay", "Ada vs Fay". */
export const JOINS_NAMES = new Set(["and", "or", "vs", "versus", "&"]);

/** Read the mistyped words of a question: outside the names found as typed, each word
 *  that is one typing error from a word the rules read or from a word of a name.
 *  Capitals are kept where the word had one.
 *
 *  Names are many and short, and plenty of ordinary words are one letter from one ("pal",
 *  "page", "fan"). So a word is read as a word of a name only where the sentence marks it
 *  as a name: it makes a name with the words beside it ("Carlo Solis", "Lynette Scav"),
 *  it has a possessive ending ("Pauul's"), it has a capital inside a sentence ("has Oron
 *  worked"), or it is joined to a name ("Dave and Portr"). Of the words it may be, one
 *  that makes a name with its neighbours is the one: "Bth Young" is Beth Young, not
 *  "both". */
export function respell(kg: KnowledgeGraph, question: string): Spelt {
  // A name put right can show the word beside it to be part of it, so read twice.
  const first = respellOnce(kg, question);
  if (!first.respelt.length) return first;
  const second = respellOnce(kg, first.text);
  return { text: second.text, respelt: [...first.respelt, ...second.respelt], unread: second.unread };
}

function respellOnce(kg: KnowledgeGraph, question: string): Spelt {
  const mentions = findMentions(kg, question);
  const respelt: Spelt["respelt"] = [];
  const unread: Misspelt[] = [];
  const tokens = question.split(/\s+/).filter(Boolean);
  const bare = (k: number) => (tokens[k] ?? "").replace(/['’]s?(?=\W*$)/, "").replace(/^\W+|\W+$/g, "");
  /** Does the word make a name with the one or two words on either side of token `i`? */
  const named = (word: string, i: number): boolean => {
    const [p2, p1, n1, n2] = [bare(i - 2), bare(i - 1), bare(i + 1), bare(i + 2)];
    const ends = /[,;:.?!]\W*$/;
    const before = p1 && (!ends.test(tokens[i - 1]!) || isTitle(p1));
    const after = n1 && !ends.test(tokens[i]!);
    return (
      (!!before && isNameSpan(kg, [p1, word])) || (!!after && isNameSpan(kg, [word, n1])) || (!!before && !!after && isNameSpan(kg, [p1, word, n1])) ||
      (!!before && !!p2 && isNameSpan(kg, [p2, p1, word])) || (!!after && !!n2 && isNameSpan(kg, [word, n1, n2]))
    );
  };
  /** The family name that stands alone straight after token `i`, if one does. */
  const familyAfter = (i: number): string | undefined => {
    const next = mentions.find((m) => m.start === i + 1);
    return next && familyNameAlone(next);
  };
  let i = -1;
  const text = question.replace(/\S+/g, (token) => {
    i++;
    const at = i;
    if (mentions.some((m) => at >= m.start && at < m.end)) return token;
    const inMention = (k: number) => mentions.some((m) => k >= m.start && k < m.end);
    const joined = (JOINS_NAMES.has(bare(at - 1).toLowerCase()) && inMention(at - 2)) || (JOINS_NAMES.has(bare(at + 1).toLowerCase()) && inMention(at + 2));
    const starts = at === 0 || (/[.?!]\W*$/.test(tokens[at - 1]!) && !isTitle(bare(at - 1)));
    const possessive = /['’]s?\W*$/.test(token);
    return token.replace(/[A-Za-z]+/g, (run, offset: number) => {
      const typed = run.toLowerCase();
      let may = nearWords(kg, typed);
      // A word the system does not know, straight before a family name, is a first
      // name: the name of the one member of the family it is a typing error from
      // ("Tmo Scavo"), and otherwise a name that no one known bears ("Rxe Scavo").
      const family = offset === 0 && run.length > 1 && !possessive && !/[,;:.?!]\W*$/.test(token) && !known(kg, typed) ? familyAfter(at) : undefined;
      const firsts = family ? [...new Set(familyMembersNear(kg, typed, family).map((m) => m.first))] : [];
      if (firsts.length === 1) {
        if (!respelt.some((r) => r.typed === typed)) respelt.push({ typed, read: firsts[0]! });
        return /^[A-Z]/.test(run) ? firsts[0]![0]!.toUpperCase() + firsts[0]!.slice(1) : firsts[0]!;
      }
      if (!may.length) {
        if (family && !unread.some((u) => u.typed === typed)) unread.push({ typed, may: firsts });
        return run;
      }
      const withNeighbours = (words: string[]) => words.filter((w) => isNameWord(kg, w) && named(w, at));
      let inName = withNeighbours(may);
      // No reading makes a name with the words beside it, and no title says the word is a
      // family name: a name spelt by its sound may be what was meant.
      if (!inName.length && !isTitle(bare(at - 1))) inName = withNeighbours((may = bySound(kg, typed, may)));
      if (inName.length === 1) may = inName;
      else {
        // Without one of the marks of a name, a word of a name is not what was meant.
        const marked = joined || (possessive && offset === 0) || (!starts && /^[A-Z][a-z]/.test(run));
        const names = may.filter((w) => nameOnly(kg, w));
        if (!marked) may = may.filter((w) => !names.includes(w));
        if (!may.length) {
          // No mark, but no one else is named either: the question may be about this
          // word. Too little to read it as the name, too much to pass it over.
          if (!mentions.length && !unread.some((u) => u.typed === typed)) unread.push({ typed, may: names });
          return run;
        }
      }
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
