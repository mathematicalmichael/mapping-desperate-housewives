// Map the words people use ("affair", "married", "villains", "season six") onto the
// graph's vocabulary. Needle copies argument values out of the question verbatim and
// picks badly from closed enums when the question uses a synonym, so the tools take
// free text and normalise it here.

import { reads } from "./lexicon.ts";
import { DIRECTED_KINDS, PERIOD, SCHEMA, formerOf, pattern, wordList } from "./schema.ts";
import type { RelType } from "./types.ts";

const STOP = new Set(
  ("a an the of in on at to for from by with about and or but is are was were be been being do does did has have had " +
    "who whom whose what which when where why how me my i you your it its this that these those there here " +
    "show tell give list find get see please can could would should will all any some each every " +
    "happen happened happens between during season seasons episode episodes character characters " +
    "anything something anyone someone like know known tell told want everything " +
    "back around ever again still also just really go going went get got " +
    "he she him her his hers they them their we us our " +
    "hey hi ok okay so well anyway thanks thank exactly actually up out " +
    "s").split(" "),
);
export const isStopword = (t: string) => STOP.has(t);

/** Light stemmer: enough that poisoned/poisoning/poisons and marry/married/marries meet. */
export function stem(t: string): string {
  if (t.length <= 3) return t;
  if (t.endsWith("ically")) return t.slice(0, -4); // romantically -> romantic
  if (t.endsWith("ies") || t.endsWith("ied")) return t.slice(0, -3) + "y";
  // The plural of an -ing word is that word: killings -> killing -> kill.
  if (t.endsWith("ings") && t.length > 5) return stem(t.slice(0, -1));
  for (const suf of ["ing", "ed", "es", "s"]) {
    if (t.endsWith(suf) && t.length - suf.length >= 3 && !(suf === "s" && t.endsWith("ss"))) {
      let base = t.slice(0, -suf.length);
      // stabbed -> stab, but killed -> kill
      if ((suf === "ing" || suf === "ed") && base.length > 4 && /([b-df-hj-np-tv-z])\1$/.test(base)) base = base.slice(0, -1);
      return base.endsWith("e") && base.length > 3 ? base.slice(0, -1) : base;
    }
  }
  // love/loved, hire/hired, date/dating all end up without the "e"
  return t.endsWith("e") ? t.slice(0, -1) : t;
}

export function words(s: string): string[] {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean);
}

// ---- seasons ----

// Relationships are dated by a numbered period: here the season, 1 to 8. Its name and
// range come from data/schema.json, so the words below follow the dataset. A cardinal
// names a number ("season three" is 3) and an ordinal a position ("the third season" is
// the third one, whatever number the first has). Numbers are spelt out up to twelve;
// beyond that only digits are read.
const CARDINALS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"].slice(0, PERIOD.last);
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"].slice(0, PERIOD.last - PERIOD.first + 1);
const NUMBER_WORDS: Record<string, number> = { final: PERIOD.last, last: PERIOD.last };
CARDINALS.forEach((w, i) => (NUMBER_WORDS[w] = i + 1));
ORDINALS.forEach((w, i) => (NUMBER_WORDS[w] = PERIOD.first + i));

// PERIOD.name goes into these patterns as it is: the schema checks that it is one word
// of lower-case letters.
const NUMBERED = `${PERIOD.name}s?\\s+(\\d+|${CARDINALS.join("|")})`;
const ORDERED = `(${ORDINALS.join("|")}|final|last)\\s+${PERIOD.name}`;
const SHORT = `${PERIOD.name[0]}(\\d+)`;
/** Every way a question names one period: "season 3", "third season", "s3". */
export const PERIOD_PHRASE = new RegExp(`\\b(?:${NUMBERED}|${ORDERED}|${SHORT})\\b`, "gi");

/** Is this number one of the dataset's periods? */
export const inPeriod = (n: number): boolean => Number.isInteger(n) && n >= PERIOD.first && n <= PERIOD.last;

/** 3, "3", "season 3", "s3", "three", "third" -> 3. Undefined when there is no season in it. */
export function toSeason(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isInteger(v) ? v : undefined;
  if (typeof v !== "string") return undefined;
  const digits = /(\d+)/.exec(v);
  if (digits) return Number(digits[1]);
  for (const w of words(v)) if (w in NUMBER_WORDS) return NUMBER_WORDS[w];
  return undefined;
}

/** Find "season 3" / "season three" / "third season" / "s3" in a question. */
export function seasonInText(text: string): number | undefined {
  const t = text.toLowerCase();
  const m = new RegExp(`\\b${NUMBERED}\\b`).exec(t) ?? new RegExp(`\\b${ORDERED}\\b`).exec(t) ?? new RegExp(`\\b${SHORT}\\b`).exec(t);
  return m ? toSeason(m[1]) : undefined;
}

// ---- several seasons ----
//
// "the first four seasons", "seasons 1 to 4", "seasons 2 and 3", "the last two seasons",
// "after season 5", "before season 3", "from season 6 on", "through season 3". A question
// has to say the period's name for a phrase to count ("the first two husbands" is not
// one); an argument need not ("1-4", "after 5", "first four").

interface PeriodPhrase {
  /** The periods the phrase names, as written: not yet checked against the range. */
  set: number[];
  /** Where it sits in the text. */
  start: number;
  end: number;
  /** "every season", "any season": no season in particular. */
  every?: boolean;
}

/** The words the season phrases below are made of, for the speller: the period's name,
 *  the numbers, and the words that make a range of a period or leave one out. */
reads([PERIOD.name, `${PERIOD.name}s`, ...CARDINALS, ...ORDINALS]);
reads(("final last first every each any all between through thru until till onward onwards forward forwards " +
  "after later following beyond before prior earlier preceding since from starting beginning above below " +
  "except excluding other than apart aside besides outside counting leaving ignoring end finale that this").split(" "));

const NUM = `(?:\\d+|${CARDINALS.join("|")})`;
const ORD = `(?:${ORDINALS.join("|")}|final|last)`;
const NAME = `${PERIOD.name}s?`;
/** "s" in "s3". */
const SHORT_LETTER = PERIOD.name[0]!;
const num = (s: string): number => (/^\d+$/.test(s) ? Number(s) : NUMBER_WORDS[s] ?? NaN);
const span = (a: number, b: number): number[] => {
  const out: number[] = [];
  for (let n = Math.min(a, b); n <= Math.max(a, b) && out.length < 1000; n++) out.push(n);
  return out;
};
const numbersIn = (s: string): number[] => [...s.matchAll(new RegExp(`\\b(?:${NUM}|${ORD})\\b`, "g"))].map((m) => num(m[0]));
const SEP = `(?:\\s*,\\s*(?:and\\s+|or\\s+)?|\\s+(?:and|or)\\s+|\\s*&\\s*)`;
const THE = `(?:the\\s+)?`;
/** The words that make a range between two periods. */
const TO = `(?:to|through|thru|until|till|-|–|—)`;
/** After a period: from it on. */
const ONWARD = `onward|onwards|forward|forwards`;
const ON = `(?:on|${ONWARD})`;
/** Nothing more of the phrase follows: the sentence ends, or the question itself starts
 *  ("season 3 on?", "season 3 on who was she seeing": not "season 3 on the lane"). */
const END = `(?=\\s*(?:[,.?!;:)]|$)|\\s+(?:who|whom|whose|which|what|how|did|does|do|is|are|was|were|has|have|had)\\b)`;
/** A few words with no comma among them. */
const words_ = (min: number, max: number) => `(?:[a-z'’-]+\\s+){${min},${max}}?`;

/** The words before a period that make a range of it, and which. */
const BEFORE_A_PERIOD: [words: string, range: "from" | "after" | "before" | "upTo"][] = [
  ["no\\s+later\\s+than", "upTo"],
  ["no\\s+earlier\\s+than", "from"],
  ["after|later\\s+than|following|beyond", "after"],
  ["before|prior\\s+to|earlier\\s+than|preceding", "before"],
  ["since|from|starting(?:\\s+(?:in|with|from))?|beginning(?:\\s+(?:in|with|from))?", "from"],
  ["until|till|through|thru|up\\s+to(?:\\s+and\\s+including)?|by", "upTo"],
];

/** The number of periods there are, in digits and in words. */
const WHOLE_COUNT = [String(PERIOD.last - PERIOD.first + 1), ...CARDINALS.filter((w) => NUMBER_WORDS[w] === PERIOD.last - PERIOD.first + 1)].join("|");
/** After a period and "and" or "or": from it on, or up to it. "Season 4 and everything
 *  after it", "season 4 and later", "season 3 or earlier". */
const AND_ON = `(?:and|or)\\s+(?:(?:everything|anything|all|whatever)\\s+(?:that\\s+(?:comes|came|follows|followed)\\s+)?)?(later|after|up|on|onward|onwards|beyond|above|earlier|before|below)\\b(?:\\s+(?:it|that)\\b)?`;

/** Periods said as a list with the period's name: "seasons 2 and 3", "seasons 1, 2 and
 *  5", "season 2 and season 3". After the singular a number in words is a period only
 *  where the phrase ends ("season four or five?", "season one, two or three.": not
 *  "season two and three people ..."). */
const LISTED =
  `${PERIOD.name}s\\s+${NUM}(?:${SEP}(?:${NAME}\\s+)?${NUM})+|${PERIOD.name}\\s+${NUM}(?:${SEP}${NUM})+${END}|` +
  `${PERIOD.name}\\s+${NUM}(?:${SEP}(?:${PERIOD.name}\\s+${NUM}|\\d+|${NUM}${END}))+`;

type PhraseRule = [RegExp, (m: RegExpExecArray) => number[], every?: boolean];

/** The rules, most specific first. `named`: the period's name must be in the phrase. */
function phraseRules(named: boolean): PhraseRule[] {
  const lead = named ? `${NAME}\\s+` : `(?:${NAME}\\s+)?`; // "season " before a number
  const tail = named ? `\\s+${PERIOD.name}s` : `(?:\\s+${NAME})?`; // " seasons" after a count
  /** One period by its number or by its place: "season 3", "the third season". */
  const one = `(?:${lead}(${NUM})|${THE}(${ORD})\\s+${PERIOD.name})`;
  const rx = (src: string) => new RegExp(src, "g");
  const from = (a: number) => (a > PERIOD.last ? [] : span(a, PERIOD.last));
  const upTo = (a: number) => (a < PERIOD.first ? [] : span(PERIOD.first, a));
  const ranged = (range: string, n: number) => (range === "after" ? from(n + 1) : range === "before" ? upTo(n - 1) : range === "from" ? from(n) : upTo(n));
  const rules: PhraseRule[] = [
    // "every season", "in any season", "all of the seasons": none in particular.
    // Not before a number: "all the season 2 affairs" are those of season 2.
    [rx(`\\b(?:every|each|any|all)(?:\\s+of)?(?:\\s+the)?\\s+${NAME}\\b(?!\\s+\\d)`), () => [], true],
    // "the first four seasons", "the last two seasons"; and said again as numbers, "the
    // last two seasons, 7 and 8"
    [rx(`\\b(first|last|final)\\s+(${NUM})${tail}(?:\\s*[,:]\\s*(?:so\\s+)?(${NUM}(?:${SEP}${NUM})+))?\\b`), (m) => {
      const k = num(m[2]!);
      const counted = !(k >= 1) ? [] : m[1] === "first" ? span(PERIOD.first, PERIOD.first + k - 1) : span(PERIOD.last - k + 1, PERIOD.last);
      return m[3] ? [...counted, ...numbersIn(m[3])] : counted;
    }],
    // "the eight seasons", "all eight seasons": a count that is the number of periods
    // there are names them all.
    [rx(`\\b(?:all\\s+)?(?:of\\s+)?(?:the\\s+)?(?:${WHOLE_COUNT})\\s+${PERIOD.name}s\\b`), () => [], true],
    // "s1-4", "s2 to s5", "s2 and s5"
    [rx(`\\b${SHORT_LETTER}(\\d+)\\s*(?:-|–|—|to|through|thru)\\s*${SHORT_LETTER}?(\\d+)\\b`), (m) => span(Number(m[1]), Number(m[2]))],
    [rx(`\\b${SHORT_LETTER}\\d+(?:${SEP}${SHORT_LETTER}?\\d+)+\\b`), (m) => [...m[0].matchAll(/\d+/g)].map((d) => Number(d[0]))],
    // "between seasons 2 and 5", "between the fourth and seventh seasons"
    [rx(`\\bbetween\\s+${lead}(${NUM})\\s+and\\s+(?:${NAME}\\s+)?(${NUM})\\b`), (m) => span(num(m[1]!), num(m[2]!))],
    [rx(`\\bbetween\\s+${THE}(${ORD})(?:\\s+${PERIOD.name})?\\s+and\\s+${THE}(${ORD})\\s+${NAME}\\b`), (m) => span(num(m[1]!), num(m[2]!))],
    // "seasons 1 to 4", "from season 2 through season 5", "1-4"
    [rx(`\\b(?:from\\s+)?${lead}(${NUM})\\s*${TO}\\s*(?:${NAME}\\s+)?(${NUM})\\b`), (m) => span(num(m[1]!), num(m[2]!))],
    // "the first through third seasons", "from the second season to the fifth"
    [rx(`\\b(?:from\\s+)?${THE}(${ORD})\\s*${TO}\\s*${THE}(${ORD})\\s+${NAME}\\b`), (m) => span(num(m[1]!), num(m[2]!))],
    [rx(`\\b(?:from\\s+)?${THE}(${ORD})\\s+${PERIOD.name}\\s*${TO}\\s*${THE}(${ORD})(?:\\s+${PERIOD.name}\\b|${END})`), (m) => span(num(m[1]!), num(m[2]!))],
    // "season 4 through the end of the show in season 8", "from season 2 all the way to
    // season 5": a range word, a few words with no comma, and the period it runs to
    [rx(`\\b${lead}(${NUM})\\s+(?:through|thru|until|till|up\\s+to)\\s+${words_(1, 6)}${PERIOD.name}\\s+(${NUM})\\b`), (m) => span(num(m[1]!), num(m[2]!))],
    [rx(`\\bfrom\\s+${lead}(${NUM})\\s+${words_(0, 3)}to\\s+${words_(0, 6)}${PERIOD.name}\\s+(${NUM})\\b`), (m) => span(num(m[1]!), num(m[2]!))],
    // "season 6 through the end", "the sixth season until the finale"
    [rx(`\\b(?:from\\s+)?${one}\\s+(?:to|through|thru|until|till|up\\s+to)\\s+the\\s+(?:very\\s+)?(?:end|finale|last)\\b`), (m) => from(num(m[1] ?? m[2]!))],
    // "from season 4 and after", "from season 3 or earlier": the range is said after it.
    [rx(`\\bfrom\\s+${one}\\s+${AND_ON}`), (m) => (["earlier", "before", "below"].includes(m[3] ?? "") ? upTo(num(m[1] ?? m[2]!)) : from(num(m[1] ?? m[2]!)))],
    // "from season 5, 6 or 7": "from" before a list is "in", and the list is read below.
    ...(named ? [[rx(`\\bfrom\\s+(?:${LISTED})(?:\\b|${END})`), (m: RegExpExecArray) => numbersIn(m[0])] as PhraseRule] : []),
    // "after season 5", "before the third season", "from season 6 on", "through season 3",
    // "prior to season 5"; "from season 3" with nothing after it is that season
    [rx(`\\b(${BEFORE_A_PERIOD.map(([w]) => w).join("|")})\\s+${one}(\\s+${ON}\\b)?`), (m) => {
      const word = m[1]!.replace(/\s+/g, " ");
      const n = num(m[2] ?? m[3]!);
      // "the villain from season 3" is of that season; "from season 3 on" runs from it.
      if (word === "from" && !m[4]) return [n];
      const range = BEFORE_A_PERIOD.find(([w]) => new RegExp(`^(?:${w})$`).test(word))?.[1] ?? "upTo";
      return ranged(range, n);
    }],
    // "season 5 onwards", "season 5 and later", "season 3 or earlier", "the fourth season
    // onward", "season 3 on" where the sentence ends
    [rx(`\\b${one}\\s+(?:(${ONWARD})\\b|${AND_ON}|on${END})`), (m) =>
      ["earlier", "before", "below"].includes(m[4] ?? "") ? upTo(num(m[1] ?? m[2]!)) : from(num(m[1] ?? m[2]!))],
    // "two seasons, 3 and 7": a count of periods, and then which
    [rx(`\\b${NUM}\\s+${PERIOD.name}s(?:\\s+[a-z]+)?\\s*[,:]\\s*(?:so\\s+)?(${NUM}(?:${SEP}${NUM})+)\\b`), (m) => numbersIn(m[1]!)],
    // "seasons 2 and 3", "seasons 1, 2 and 5", "season 2 and season 3"; after the
    // singular a number in words is a period only where the phrase ends ("season four or
    // five?": not "season two and three people ...")
    named
      ? [rx(`\\b(?:${LISTED})(?:\\b|${END})`), (m) => numbersIn(m[0])]
      : [rx(`\\b${lead}${NUM}(?:${SEP}(?:${NAME}\\s+)?${NUM})+\\b`), (m) => numbersIn(m[0])],
    // "the third and sixth seasons", "the second or the fourth season", "the fifth, sixth
    // or seventh season"; "the second season or the sixth"
    [rx(`\\b${ORD}(?:${SEP}${THE}${ORD})+\\s+${NAME}\\b`), (m) => numbersIn(m[0])],
    [rx(`\\b${ORD}\\s+${PERIOD.name}(?:${SEP}${THE}${ORD}(?:\\s+${PERIOD.name}\\b|${END}))+`), (m) => numbersIn(m[0])],
    // "the third season", "the final season"
    [rx(`\\b(${ORD})\\s+${PERIOD.name}\\b`), (m) => [NUMBER_WORDS[m[1]!]!]],
    // "season 3", "s3"
    [rx(`\\b${NAME}\\s+(${NUM})\\b`), (m) => [num(m[1]!)]],
    [rx(`\\b${SHORT_LETTER}(\\d+)\\b`), (m) => [Number(m[1])]],
  ];
  if (!named) {
    // The compact form results use to say a set back ("1-3, 5"), and a bare number or ordinal.
    const part = `\\d+(?:\\s*-\\s*\\d+)?`;
    rules.unshift([rx(`^\\s*(?:${NAME}\\s+)?(${part}(?:\\s*,\\s*${part})*)\\s*$`), (m) => m[1]!.split(",").flatMap((p) => { const [a, b] = p.split("-").map((x) => Number(x.trim())); return span(a!, b ?? a!); })]);
    rules.push([rx(`^\\s*(${NUM}|${ORD})\\s*$`), (m) => [num(m[1]!)]]);
  }
  return rules;
}

/** The short ways of writing a period, written out, so that every phrase a period can
 *  stand in reads them: "s4" is "season 4" ("from s4 on", "after s2", "s4 and later"),
 *  and "3rd" is "third" ("the 3rd season"). */
const writtenOut = (text: string): string =>
  text
    .replace(new RegExp(`\\b${SHORT_LETTER}(\\d+)\\b`, "gi"), (_, n: string) => `${PERIOD.name} ${n}`)
    .replace(/\b(\d+)(?:st|nd|rd|th)\b/gi, (all, n: string) => ORDINALS[Number(n) - PERIOD.first] ?? all);

const NAMED_RULES = phraseRules(true);
const BARE_RULES = phraseRules(false);

/** Words before a period phrase that leave it out: "except season 3", "all but the first
 *  season", "other than in seasons 1 and 2". */
const LEAVING_OUT = new RegExp(`\\b(?:except(?:\\s+for)?|excluding|other\\s+than|apart\\s+from|aside\\s+from|all\\s+but|besides|outside(?:\\s+of)?|not\\s+counting|leaving\\s+out|ignoring|but\\s+not)\\s+(?:(?:in|for|during)\\s+)?(?:the\\s+)?$`);

function periodPhrases(text: string, rules: PhraseRule[]): (PeriodPhrase & { out?: boolean })[] {
  const t = text.toLowerCase();
  const found: (PeriodPhrase & { out?: boolean })[] = [];
  for (const [re, read, every] of rules) {
    re.lastIndex = 0;
    for (let m = re.exec(t); m; m = re.exec(t)) {
      const end = m.index + m[0].length;
      // The words that leave the phrase out are part of it.
      const out = LEAVING_OUT.exec(t.slice(0, m.index));
      const start = out ? out.index : m.index;
      if (!found.some((f) => start < f.end && end > f.start)) found.push({ set: read(m), start, end, ...(every ? { every } : {}), ...(out ? { out: true } : {}) });
      if (m[0] === "") re.lastIndex++;
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

const distinctSorted = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);

/** The periods a question's phrases name together: those named, less those left out
 *  ("seasons 1 to 4 except season 3"; "every season but the last" is all but that one).
 *  Undefined when they name none in particular ("every season"). */
function periodsOf(found: (PeriodPhrase & { out?: boolean })[]): number[] | undefined {
  const named = found.filter((f) => !f.every && !f.out);
  const out = new Set(found.filter((f) => f.out && !f.every).flatMap((f) => f.set));
  if (!named.length && !out.size) return undefined;
  const base = named.length ? named.flatMap((f) => f.set) : span(PERIOD.first, PERIOD.last);
  return distinctSorted(base.filter((n) => !out.has(n)));
}


const without = (text: string, found: PeriodPhrase[]): string => {
  let rest = "";
  let at = 0;
  for (const f of found) {
    rest += text.slice(at, f.start) + " ";
    // "season 3's villains": the possessive goes with the phrase it is on.
    at = f.end + (/^['’]s\b/.exec(text.slice(f.end))?.[0].length ?? 0);
  }
  return rest + text.slice(at);
};

/** Words that make a range of a period, or leave one out. One of them left standing
 *  beside a phrase that was read without it means the phrase said more than was read
 *  ("season 4 through the middle of the show", "every season except the last"). */
const UNREAD_BESIDE = `through|thru|until|till|${ONWARD}|later|earlier|prior|except|excluding|besides`;

/** What is left of a season phrase once the parts that were read are taken out, if it
 *  still looks like part of one: a number, "s4", "-4", or the word "season" with nothing
 *  to go with it. Such a leftover must be said back, never dropped: "seasons 1 to 4"
 *  read as season 1 is a wrong answer that looks right. */
export function unreadSeasonWords(rest: string): string {
  const odd = new RegExp(`^(?:[-–—]?\\d+|${SHORT_LETTER}\\d+|${NAME}|${UNREAD_BESIDE})$`, "i");
  return rest.split(/\s+/).map((t) => t.replace(/^[^\w–—-]+|[^\w]+$/g, "")).filter((t) => odd.test(t)).join(" ");
}

/** The seasons an argument names: 3, "3", "season three", "1-4", "s1-4", "2 and 3", "the
 *  first four", "after 5", [1, 2]. The numbers are as written, so a caller can tell
 *  "season 12" (not a season) from no season at all, which is undefined. An empty list is
 *  a phrase that names no season ("after season 8"). `unread` is what in the argument
 *  looked like more of the phrase and was not understood. */
export function readSeasons(v: unknown): { seasons: number[] | undefined; unread: string; every?: boolean } {
  if (typeof v === "number") return { seasons: Number.isInteger(v) ? [v] : undefined, unread: "" };
  if (Array.isArray(v)) return { seasons: v.length && v.every((n) => typeof n === "number" && Number.isInteger(n)) ? distinctSorted(v as number[]) : undefined, unread: "" };
  if (typeof v !== "string" || !v.trim()) return { seasons: undefined, unread: "" };
  v = writtenOut(v);
  if (typeof v !== "string") return { seasons: undefined, unread: "" };
  const found = periodPhrases(v, BARE_RULES);
  // "every season", "any season": all of them, which is no limit at all.
  if (found.length) return { seasons: periodsOf(found), unread: unreadSeasonWords(without(v, found)), ...(found.every((f) => f.every) ? { every: true } : {}) };
  // A number straight before the period's name counts periods and names none: "three
  // seasons" is not season 3, and nor is "three season". Where it does name some, a
  // phrase above has read it ("the last three seasons").
  const counted = new RegExp(`\\b${NUM}\\s+${NAME}\\b`, "i").exec(v);
  if (counted) return { seasons: undefined, unread: counted[0] };
  const one = toSeason(v);
  return { seasons: one === undefined ? undefined : [one], unread: "" };
}

export const toSeasons = (v: unknown): number[] | undefined => readSeasons(v).seasons;

/** The season phrases in a question, and the question without them. `seasons` is
 *  undefined when the question names none; `said` is the wording of what was found
 *  together with anything beside it that looks like part of a season phrase and was not
 *  read, so that the lookup can say so. */
export function seasonsInText(typed: string): { seasons: number[] | undefined; said: string; unread: string; rest: string } {
  const text = writtenOut(typed);
  const found = periodPhrases(text, NAMED_RULES);
  const rest = without(text, found);
  // Only what stands next to a phrase can be an unread part of it; a number elsewhere in
  // the question ("her 2 kids") is not about seasons.
  const near: string[] = [];
  found.forEach((f, i) => {
    near.push(...text.slice(i ? found[i - 1]!.end : 0, f.start).trim().split(/\s+/).slice(-1));
    near.push(...text.slice(f.end, found[i + 1]?.start ?? text.length).trim().split(/\s+/).slice(0, 2));
  });
  const unread = unreadSeasonWords(near.join(" "));
  const said = [...found.map((f) => text.slice(f.start, f.end)), unread].filter(Boolean).join(" ");
  let seasons = periodsOf(found);
  // "I'm up to season 8 ..., who was she dating that season": "that season" is one
  // season, the one the phrase before it names, whatever range the phrase made of it.
  const named = found.filter((f) => !f.every);
  const numbers = named.length === 1 ? numbersIn(text.slice(named[0]!.start, named[0]!.end).toLowerCase()) : [];
  if (seasons && seasons.length > 1 && numbers.length === 1 && new RegExp(`\\b(?:that|this)\\s+${PERIOD.name}\\b`, "i").test(text.slice(named[0]!.end))) seasons = [numbers[0]!];
  return { seasons, said, unread, rest };
}

/** The period's name with no number that could be read ("the early seasons"), with the
 *  words on either side, so a lookup can say that it names no season. */
export function looseSeasonWord(text: string): string | undefined {
  const toks = text.split(/\s+/).filter(Boolean);
  const i = toks.findIndex((t) => new RegExp(`^${NAME}\\W*$`, "i").test(t));
  return i < 0 ? undefined : toks.slice(Math.max(0, i - 1), i + 2).join(" ").replace(/[^\w\s'’-]+/g, "").trim();
}

/** [1,2,3,5] -> "1-3, 5": how a set of seasons is said back, and read again by toSeasons. */
export function seasonsText(seasons: readonly number[]): string {
  const parts: string[] = [];
  for (let i = 0; i < seasons.length; i++) {
    let j = i;
    while (j + 1 < seasons.length && seasons[j + 1] === seasons[j]! + 1) j++;
    parts.push(i === j ? String(seasons[i]) : `${seasons[i]}-${seasons[j]}`);
    i = j;
  }
  return parts.join(", ");
}

/** " in season 3", " in seasons 1-4", or nothing: the end of a sentence about a result. */
export const inSeasons = (seasons: readonly number[] | undefined): string =>
  !seasons?.length ? "" : ` in ${PERIOD.name}${seasons.length === 1 ? "" : "s"} ${seasonsText(seasons)}`;

/** Does something dated by these seasons fall within the ones asked for? */
export const during = (asked: readonly number[] | undefined, seasons: readonly number[]): boolean =>
  asked === undefined || seasons.some((s) => asked.includes(s));

// ---- relationship kinds ----

export interface KindFilter {
  /** How to say it back: "romantic (affair)". */
  label: string;
  type: RelType;
  /** Values of the `kind` field that qualify, when the data has it. */
  kinds?: string[];
  /** Fallback for data without `kind`: match against the description and id. */
  pattern?: RegExp;
  /** For a directed kind, which end the character asked about is on. "Andrew's dad":
   *  Andrew is the target of a parent relationship; "Bree's son": Bree is the source. */
  side?: "source" | "target";
  /** A narrower word within the kind (father, not mother), matched against descriptions
   *  because the graph does not record it. `others` are the wordings of the roles it
   *  excludes: a description that says "mother" and not "father" is not the father, while
   *  one that says neither may be. */
  role?: { label: string; pattern: RegExp; others: RegExp[] };
  /** Required of the description as well, where the recorded kind is broader than the
   *  word asked: a grandparent is recorded as other-family, and so is a cousin. */
  must?: RegExp;
  /** For list_relationships: wording that, in the description of a relationship recorded
   *  as some other kind, says this kind of thing happened ("until Rex's death" in a
   *  marriage). Stricter than `pattern`, which is only ever applied within one type. */
  mention?: RegExp;
  /** Kin that follows from other relationships, worked out where it is not recorded. */
  derive?: Kin;
}

/** The kin kin.ts can work out: the values a term's `derive` may hold. */
export const KIN = ["sibling", "grandparent", "grandchild", "in-law"] as const;
export type Kin = (typeof KIN)[number];

interface Role {
  kind: string;
  label: string;
  side?: "source" | "target";
  pattern?: RegExp;
}

// The words for kinds and roles are data: data/schema.json, "terms" and "roles".
const ROLES: [words: string, role: Role][] = SCHEMA.roles.map((r) => {
  const p = pattern(r.pattern);
  return [r.words, { kind: r.kind, label: r.label, ...(r.side ? { side: r.side } : {}), ...(p ? { pattern: p } : {}) }];
});

const KINDS: { words: string; filter: Omit<KindFilter, "label">; label: string }[] = SCHEMA.terms.map((t) => {
  const [p, mention, must] = [pattern(t.pattern), pattern(t.mention), pattern(t.must)];
  return {
    words: t.words,
    label: t.label,
    filter: {
      type: t.type,
      ...(t.kinds ? { kinds: t.kinds } : {}),
      ...(p ? { pattern: p } : {}),
      ...(mention ? { mention } : {}),
      ...(must ? { must } : {}),
      ...(t.derive ? { derive: t.derive as Kin } : {}),
    },
  };
});

/** Words of the schema whose stem is a word the search passes over: "seeing" for dating,
 *  where "see" is filler. Such a word is read in its own form only. */
const OWN_FORM = new Set(KINDS.flatMap((k) => k.words.split(" ")).filter((w) => isStopword(stem(w)) && !isStopword(w)));
/** What a word of a question is looked up by: its stem, or itself where only that form
 *  is in the vocabulary. */
const key = (w: string): string => (OWN_FORM.has(w) ? w : stem(w));
const KIND_BY_WORD = new Map<string, KindFilter>();
for (const k of KINDS) for (const w of k.words.split(" ")) KIND_BY_WORD.set(key(w), { label: k.label, ...k.filter });
const ROLE_BY_WORD = new Map<string, Role>();
for (const [ws, role] of ROLES) for (const w of ws.split(" ")) ROLE_BY_WORD.set(stem(w), role);
const ROLE_WORDS = new Set(ROLES.flatMap(([ws]) => ws.split(" ")));
/** Is this exactly one of the words the schema lists for a role ("employees", where
 *  "employed" has the same stem and is not)? */
export const roleWord = (w: string): boolean => ROLE_WORDS.has(w.toLowerCase());

// ---- phrases: a kind, or one end of a kind, said in more than one word ----
//
// "went out with" is dating and "at odds with" an enmity: no one word of them says so.
// A role's phrase is how the role is said of the person who has it: "Ada works for ..."
// names Ada's boss, "Ben was killed by ..." Ben's killer. The schema lists them; a
// phrase reads as its term or role by standing for that entry's first word.

interface PhraseDef {
  stems: string[];
  /** The word of its term or role that the phrase stands for. */
  word: string;
  role?: Role;
}
const firstWord = (ws: string) => stem(ws.split(" ")[0]!);
const PHRASES: PhraseDef[] = [
  ...SCHEMA.terms.flatMap((t) => (t.phrases ?? []).map((p) => ({ stems: words(p).map(stem), word: firstWord(t.words) }))),
  ...SCHEMA.roles.flatMap((r, i) => (r.phrases ?? []).map((p) => ({ stems: words(p).map(stem), word: firstWord(r.words), role: ROLES[i]![1] }))),
].sort((a, b) => b.stems.length - a.stems.length);
// The words of the phrases that are words of the vocabulary: not their small words, or
// "wer" would be known as a form of "were" in "lives were taken by".
const PHRASE_STEMS = new Set([...SCHEMA.terms, ...SCHEMA.roles].flatMap((t) => t.phrases ?? []).flatMap((p) => words(p)).filter((w) => !isStopword(w)).map(stem));
// A phrase is read word by word, its small words too: "wen out with" is no phrase.
reads([...SCHEMA.terms, ...SCHEMA.roles].flatMap((t) => t.phrases ?? []).flatMap((p) => words(p)));
const phraseAt = (stems: string[], i: number): PhraseDef | undefined => PHRASES.find((p) => p.stems.every((s, k) => stems[i + k] === s));

/** Is this a word the schema has only inside a phrase ("payroll" of "on the payroll of",
 *  "terms" of "on friendly terms")? Alone it names nothing. */
export const phraseWordOnly = (word: string): boolean => {
  const s = stem(word.toLowerCase());
  return PHRASE_STEMS.has(s) && !isStopword(word.toLowerCase()) && !KIND_BY_WORD.has(s) && !ROLE_BY_WORD.has(s) && !GROUP_BY_WORD.has(s) && !ANY_KIND.has(s) && !TAKES_KIND_BEFORE.has(s);
};

/** How many of the words from `i` on make a phrase of the schema: 0 when none do. */
export function phraseLength(ws: string[], i: number): number {
  return phraseAt(ws.map(stem), i)?.stems.length ?? 0;
}

/** The role phrase that starts at word `i`: the role it names of the person it is said
 *  of, and the role at the other end of the same kind ("works for": boss, employees). */
export function rolePhrase(ws: string[], i: number): { length: number; role: string; other: string } | undefined {
  const p = phraseAt(ws.map(stem), i);
  const other = p?.role?.side ? ROLES.map(([, r]) => r).find((r) => r.kind === p.role!.kind && !!r.side && r.side !== p.role!.side && !r.pattern) : undefined;
  return p?.role && other ? { length: p.stems.length, role: p.role.label, other: other.label } : undefined;
}

/** The kind at the other end of this one: the parent's "children", the boss's
 *  "employees". The words themselves when the kind has no ends ("friend"), and undefined
 *  when it has none to give ("wife": the graph does not say who the husband is). */
export function otherEnd(text: string): string | undefined {
  const k = toKind(text);
  if (!k) return undefined;
  if (!k.side) return k.role ? undefined : text;
  return ROLES.map(([, r]) => r).find((r) => !!k.kinds?.includes(r.kind) && !!r.side && r.side !== k.side && !r.pattern)?.label;
}

// ---- the subject of a directed kind's verbs and phrases ----
//
// "Killed" and "took the life of" are said of the killer, "hired" of the employer. The
// schema says which end that is (a term's `subject`), and each end is asked for by the
// role that has it ("victims", "killed by").

/** For each term that states its subject, what its verbs and phrases ask for when the
 *  person they are said of is that subject, and when that person is the other end. */
type Ends = [acting: string, actedOn: string];
const ACTING: { term: (typeof SCHEMA.terms)[number]; ends: Ends }[] = SCHEMA.terms.flatMap((t) => {
  if (!t.subject || t.kinds?.length !== 1) return [];
  const end = (side: "source" | "target") => ROLES.map(([, r]) => r).find((r) => r.kind === t.kinds![0] && r.side === side && !r.pattern)?.label;
  const [acting, actedOn] = [end(t.subject), end(t.subject === "source" ? "target" : "source")];
  return acting && actedOn ? [{ term: t, ends: [acting, actedOn] as Ends }] : [];
});
/** Their verbs, by stem: the term's words that are not a role's ("employed", where
 *  "employees" has the same stem and names an end). And their phrases. */
const ACT_BY_STEM = new Map<string, Ends>(ACTING.flatMap(({ term, ends }) => term.words.split(" ").filter((w) => !ROLE_WORDS.has(w)).map((w): [string, Ends] => [stem(w), ends])));
const ACT_PHRASES = ACTING.flatMap(({ term, ends }) => (term.phrases ?? []).map((p) => ({ stems: words(p).map(stem), ends })));

/** The two ends a verb or phrase of a directed kind may ask for: of the person who
 *  does it ("who did Ada kill": her victims) and of the person it is done to ("who
 *  killed Ada": her killer). Undefined for words that name an end themselves ("victims",
 *  "killed by") and for a term that states no subject. */
export function actEnds(text: string): Ends | undefined {
  const typed = words(text);
  const stems = typed.map(stem);
  if (typed.some((w) => ROLE_WORDS.has(w)) || stems.some((_, i) => phraseAt(stems, i)?.role)) return undefined;
  const phrase = ACT_PHRASES.find((p) => stems.some((_, i) => p.stems.every((s, k) => stems[i + k] === s)));
  return phrase?.ends ?? stems.map((s) => ACT_BY_STEM.get(s)).find((ends) => !!ends);
}

/** Words that take their kind from the kind word before them: "affair partner" is the
 *  affair, "business partner" the business. Alone, such a word means what its term says. */
const TAKES_KIND_BEFORE = new Set((SCHEMA.questions.takes_kind_before ?? "").split(/\s+/).filter(Boolean).map(stem));
export const takesKindBefore = (v: string): boolean => TAKES_KIND_BEFORE.has(stem(words(v).pop() ?? ""));

/** What to say when such a word stands alone ("partners"): the kind it has after the
 *  word its own term lists before it, and that any other kind comes from the word
 *  before it too. Undefined for any other words. */
export function kindWordAlone(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const said = words(v).filter((w) => !isStopword(w));
  const word = said.find((w) => TAKES_KIND_BEFORE.has(stem(w)));
  if (!word || said.some((w) => !TAKES_KIND_BEFORE.has(stem(w)) && KIND_BY_WORD.has(stem(w)))) return undefined;
  const own = SCHEMA.terms.find((t) => t.words.split(" ").some((w) => stem(w) === stem(word)));
  const listed = own?.words.split(" ") ?? [];
  const before = listed[listed.findIndex((w) => stem(w) === stem(word)) - 1];
  const others = [...new Set(SCHEMA.terms.map((t) => t.type))].filter((t) => t !== own?.type);
  return `"${word}" on its own does not say which kind of relationship. It takes its kind from the word before it${own && before ? `: "${before} ${word}" is ${own.label}` : ""}; other readings are ${others.join(", ")}. Say which.`;
}

/** A word of the vocabulary written with a hyphen inside it is that word: "co-workers",
 *  "boy-friend", "step-mother". The text with each such word joined up. Any other
 *  hyphen parts two words as before ("killer-and-victim"), and the two spellings that
 *  are read with their hyphen stay as typed: two words that are each of the vocabulary
 *  ("ex-husband"), and "in-law". */
export function unhyphened(text: string): string {
  if (!text.includes("-")) return text;
  const inLaw = new RegExp(`^(?:${IN_LAW.source})$`, "i");
  return text.replace(/\b([a-z]+)-([a-z]+)\b/gi, (typed, a: string, b: string) =>
    vocabularyForm(a + b) && !(vocabularyForm(a) && vocabularyForm(b)) && !inLaw.test(typed) ? a + b : typed);
}

/** The verb phrases of the schema that end in "the <noun> of" ("took the life of"), by
 *  their noun, with the words that stand before "the": the phrases of a term that states
 *  the subject of its verbs. English says such a phrase in other orders too, with the
 *  verb's object as the owner of the noun. A role's phrase ("on the payroll of") is no
 *  verb and is not turned. */
const OF_A_NOUN = (() => {
  const by = new Map<string, Set<string>>();
  for (const p of SCHEMA.terms.filter((t) => t.subject).flatMap((t) => t.phrases ?? [])) {
    const w = words(p);
    if (w.length < 4 || w[w.length - 1] !== "of" || w[w.length - 3] !== "the") continue;
    const noun = w[w.length - 2]!;
    by.set(noun, (by.get(noun) ?? new Set()).add(w.slice(0, -3).join(" ")));
  }
  const plural = (n: string) => (n.endsWith("fe") ? n.slice(0, -2) + "ves" : n.endsWith("f") ? n.slice(0, -1) + "ves" : n.endsWith("y") ? n.slice(0, -1) + "ies" : n + "s");
  const either = (xs: string[]) => xs.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+")).join("|");
  // The forms of a verb the schema lists, and the regular ones it leaves out ("taking",
  // "caused": a phrase is listed once for a stem, so a regular past is not listed).
  const forms = (v: string) => [v, `${v}s`, `${v}ing`, ...(v.endsWith("e") ? [`${v.slice(0, -1)}ing`, `${v}d`] : [`${v}ed`])];
  return [...by].map(([noun, verbs]) => ({ noun, N: either([noun, plural(noun)]), plurals: either([plural(noun)]), V: either([...new Set([...verbs].flatMap(forms))].sort((a, b) => b.length - a.length)) }));
})();
/** An owner as the object of a verb, and as the subject of one. */
const OWNER_AS_OBJECT: Record<string, string> = { their: "them", her: "her", his: "him", whose: "whom", its: "it" };
const OWNER_AS_SUBJECT: Record<string, string> = { their: "they", her: "she", his: "he", whose: "who", its: "it" };
/** A word that cannot stand inside the owner of the noun: with one between the verb and
 *  the noun, the verb has another object ("took a look at her life"). */
const NOT_IN_AN_OWNER = new Set(["at", "in", "on", "to", "with", "for", "from", "by", "about", "into", "over"]);

/** A phrase that ends in "the <noun> of" written in the order the schema has it, where
 *  the question says it another way:
 *    the owner before the noun      "took Ada's life", "took any of their lives"  -> "took the life of Ada", "... of any of them"
 *    the noun in the plural         "took the lives of her friends"               -> "took the life of her friends"
 *    "whose" asked of the noun      "whose life did Fay take"                     -> "whom did Fay take the life of"
 *    the passive, the noun subject  "whose life was taken by Fay"                 -> "who was taken the life of by Fay"
 *    the passive after "have"       "had their lives taken by Fay"                -> "were taken the life of by Fay"
 *  The last two are no English, but they are what the rules read a passive from: a form
 *  of "be", the phrase, "by". */
export function ownerPhrasesTurned(text: string): string {
  let out = text;
  const isOwner = (w: string) => w.toLowerCase() in OWNER_AS_OBJECT || /['’]s?$/.test(w);
  const bare = (w: string, as: Record<string, string>) => as[w.toLowerCase()] ?? w.replace(/['’]s?$/, "");
  for (const { noun, N, plurals, V } of OF_A_NOUN) {
    const of = `the ${noun} of`;
    out = out.replace(new RegExp(`\\b(?:had|has|have|having)\\s+(?:their|his|her|its)(?:\\s+own)?\\s+(?:${N})\\s+(${V})\\s+by\\b`, "gi"), (_, v: string) => `were ${v} ${of} by`);
    out = out.replace(new RegExp(`(\\S+)\\s+(?:${N})\\s+((?:(?:had|has|have)\\s+)?(?:was|were|is|are|got|been|being))\\s+(${V})\\s+by\\b`, "gi"), (all, owner: string, be: string, v: string) =>
      isOwner(owner) ? `${bare(owner, OWNER_AS_SUBJECT)} ${be} ${v} ${of} by` : all);
    out = out.replace(new RegExp(`\\bwhose\\s+(?:${N})\\s+(did|does|do|has|have|had|will|would|could|can)\\s+([^,.;:?!]+?)\\s+(${V})\\b`, "gi"), (_, aux: string, who: string, v: string) => `whom ${aux} ${who} ${v} ${of}`);
    out = out.replace(new RegExp(`\\b(${V})\\s+((?:[^\\s,.;:?!]+\\s+){0,4}?)([^\\s,.;:?!]+)\\s+(?:${N})\\b`, "gi"), (all, v: string, before: string, owner: string) =>
      isOwner(owner) && !words(before).some((w) => NOT_IN_AN_OWNER.has(w)) ? `${v} ${of} ${before}${bare(owner, OWNER_AS_OBJECT)}` : all);
    out = out.replace(new RegExp(`\\b(${V})\\s+the\\s+(?:${plurals})\\s+of\\b`, "gi"), (_, v: string) => `${v} ${of}`);
  }
  return out;
}

/** The particles of English verbs ("bump off", "do in"): for reading a verb of the
 *  schema and its particle where the object stands between them. */
const PARTICLES = new Set(["off", "out", "in", "up", "down", "away", "over"]);
/** A pronoun as the object of a verb, alone or as some of several ("any of them"). */
const OBJECT_PRONOUN = /^(?:(?:any|all|each|one|some|both|none|either|neither)\s+of\s+)?(?:them|him|her|it|us|me|you)$/i;
/** The schema's verbs of two words, a verb and its particle, of a term that states the
 *  subject of its verbs. */
const PARTICLE_VERBS = SCHEMA.terms.filter((t) => t.subject).flatMap((t) => t.phrases ?? []).map((p) => words(p)).filter((w) => w.length === 2 && PARTICLES.has(w[1]!));

/** A verb and its particle with the object between them, written in the schema's order:
 *  "who bumped them off" -> "who bumped off them", "bumped Ben Vale off" -> "bumped off
 *  Ben Vale". The object is a pronoun or a name (words with a capital), the two things
 *  English puts there that are told by their form. */
export function particlesJoined(text: string): string {
  let out = text;
  for (const [verb, particle] of PARTICLE_VERBS) {
    const v = verb!;
    const V = [v, `${v}s`, `${v}ing`, ...(v.endsWith("e") ? [`${v.slice(0, -1)}ing`, `${v}d`] : [`${v}ed`])].join("|");
    out = out.replace(new RegExp(`\\b(${V})\\s+((?:[^\\s,.;:?!]+\\s+){0,2}?[^\\s,.;:?!]+)\\s+${particle}\\b`, "gi"), (all, verbForm: string, object: string) =>
      OBJECT_PRONOUN.test(object) || object.split(/\s+/).every((w) => /^[A-Z]/.test(w)) ? `${verbForm} ${particle} ${object}` : all);
  }
  return out;
}

/** "mother-in-law", "brother in law", "in-laws": one kind, however it is hyphenated. */
export const IN_LAW = /\b(?:(?:step)?(?:mother|father|sister|brother|son|daughter|parents?)[- ]in[- ]laws?|in-?laws?)\b/gi;

/** Words that ask for relationships in general and so filter nothing. */
const ANY_WORDS = ["relationship", "relationships", "connection", "connections", "connected", "tie", "ties", "link", "links", "everyone", "all", "any", "people"];
const ANY_KIND = new Set(ANY_WORDS.map(stem));
/** The words that name a tie itself and never a person in it ("job", "work", "career"),
 *  as the schema lists them on a term (`ties`), each with the type of its term. They are
 *  matched as written: "worked" is not "work". */
const TIE_WORDS = new Map(SCHEMA.terms.flatMap((t) => wordList(t.ties ?? "").map((w) => [w, t.type] as const)));
/** The type of the tie the word names, where it names a tie and no person. */
export const tieNamed = (word: string): string | undefined => TIE_WORDS.get(word.toLowerCase());

/** Is the word one that names relationships as such ("relationship", "ties", "linked")? */
export const namesAnyKind = (word: string): boolean => ANY_KIND.has(stem(word.toLowerCase()));

/** The stem of a word of the schema's vocabulary: a word for a kind, a role or a group,
 *  one that asks for any kind, or a word of a phrase ("went out with"). Undefined for
 *  any other word. */
export function vocabularyStem(word: string): string | undefined {
  const s = key(word.toLowerCase());
  return KIND_BY_WORD.has(s) || ROLE_BY_WORD.has(s) || GROUP_BY_WORD.has(s) || ANY_KIND.has(s) || TAKES_KIND_BEFORE.has(s) || ((PHRASE_STEMS.has(s) || GROUP_PHRASE_STEMS.has(s)) && !isStopword(word.toLowerCase())) ? s : undefined;
}

/** The forms a listed word is written in: itself, its plural, and for a verb (a word
 *  the schema also lists in -ed or -ing) those endings, as far as the stemmer reads them
 *  back as the same word: "marry" gives marries, married, marrying. */
function formsOf(word: string): string[] {
  const w = word.toLowerCase();
  const cut = w.slice(0, -1);
  const last = w.slice(-1);
  // A filler word takes no ending: "all" is listed, and "alls" is no word.
  if (isStopword(w)) return [w];
  const verb = VERB_STEMS.has(stem(w));
  const forms = [w];
  // "employs" is listed and "employ" is not: the word an ending was put on is a form.
  if (["s", "ed", "ing"].some((ending) => w === stem(w) + ending)) forms.push(stem(w));
  if (/(?:s|x|z|ch|sh)$/.test(w)) forms.push(`${w}es`);
  else if (last === "y" && !/[aeiou]y$/.test(w)) forms.push(`${cut}ies`);
  else forms.push(`${w}s`);
  if (w.endsWith("ic")) forms.push(`${w}ally`);
  if (verb && last === "e") forms.push(`${w}d`, `${cut}ing`);
  else if (verb && last === "y" && !/[aeiou]y$/.test(w)) forms.push(`${cut}ied`, `${w}ing`);
  else if (verb) {
    forms.push(`${w}ed`, `${w}ing`);
    // "wed", "stab": one vowel and one consonant at the end double the consonant.
    if (/[^aeiou][aeiou][^aeiouwxy]$/.test(w)) forms.push(`${w}${last}ed`, `${w}${last}ing`);
  }
  return forms.filter((f) => stem(f) === stem(w));
}

let forms: Set<string> | undefined;
/** As vocabularyStem, for a word that is written as the vocabulary's words are: one the
 *  schema lists, or a regular form of one. The stemmer alone reads more than that
 *  ("tiees" as "tie"), which is no harm in a word that was typed and no good in a guess
 *  at what was meant. */
export function vocabularyForm(word: string): string | undefined {
  forms ??= new Set(
    [...KINDS.map((k) => k.words), ...ROLES.map(([ws]) => ws), ...GROUPS.map(([, ws]) => ws), SCHEMA.questions.whole_kind, SCHEMA.questions.takes_kind_before ?? "", ...ANY_WORDS,
      ...[...SCHEMA.terms, ...SCHEMA.roles].flatMap((t) => t.phrases ?? []).flatMap((p) => words(p)).filter((w) => !isStopword(w)), ...GROUP_PHRASE_WORDS]
      .flatMap((ws) => ws.split(/\s+/).filter(Boolean)).flatMap(formsOf),
  );
  const w = word.toLowerCase();
  return forms.has(w) ? vocabularyStem(w) : undefined;
}

/** "affair" / "her enemies" / "married to" -> a filter. `null` = the words name no
 *  particular kind; `undefined` = there were words but none was recognised, or they name
 *  alternatives that no one filter covers ("friends or enemies"). */
export function toKind(said: unknown): KindFilter | null | undefined {
  if (typeof said !== "string") return null;
  const v = unhyphened(said);
  // A kind's own label reads back as that kind, whatever narrower words it contains
  // ("family (parent and child)" is not a request for parents only).
  const own = KINDS.find((k) => k.label === v.trim().toLowerCase());
  if (own) return { label: own.label, ...own.filter };
  // "husbands or wives", "dated or had an affair", "kids, step-kids included": words
  // joined by "or", "and" or a comma are alternatives, and ask for all of them.
  const alternatives = v.split(/,|\/|\b(?:or|and)\b/i).filter((s) => s.trim());
  if (alternatives.length > 1) {
    const read = alternatives.map(oneKind).filter((k): k is KindFilter => !!k);
    if (read.length === 1) return read[0];
    if (read.length > 1) {
      // "former husbands or wives": where the alternatives have no one filter as they
      // stand, the words that describe the first are meant for each.
      const lead = v.slice(0, v.indexOf(alternatives[0]!) + alternatives[0]!.length).trim().split(/\s+/).slice(0, -1).join(" ");
      const each = lead ? alternatives.map((a, i) => oneKind(i ? `${lead} ${a}` : a)).filter((k): k is KindFilter => !!k) : [];
      return together(read) ?? (each.length === read.length ? together(each) : undefined);
    }
  }
  return oneKind(v);
}

/** The one filter that covers all of these, if there is one. Roles of one kind give the
 *  role that holds them both (mother or father: parents; husband or wife: spouse). Kinds
 *  of one type give the kinds together (dated or had an affair), where neither has a side
 *  or a condition of its own. Anything else has no single filter. */
function together(found: KindFilter[]): KindFilter | undefined {
  const distinct = found.filter((k, i) => found.findIndex((o) => o.label === k.label) === i);
  const first = distinct[0]!;
  if (distinct.length === 1) return first;
  if (distinct.some((k) => k.type !== first.type)) return undefined;
  // One of them is the whole type already: "romantic or dating".
  const whole = distinct.find((k) => !k.kinds && !k.pattern);
  if (whole) return whole;
  const termOf = (k: KindFilter) => KINDS.find((t) => t.filter.kinds === k.kinds);
  const term = termOf(first);
  if (term && distinct.every((k) => termOf(k) === term)) {
    const filter: KindFilter = { label: term.label, ...term.filter };
    if (!first.side || distinct.some((k) => k.side !== first.side)) return filter;
    // The same end of a directed kind: the role that says no more than the end.
    const general = ROLES.map(([, r]) => r).find((r) => !!term.filter.kinds?.includes(r.kind) && r.side === first.side && !r.pattern);
    return general ? { ...filter, label: `${term.label.split(" (")[0]} (${general.label})`, side: first.side } : undefined;
  }
  // Different kinds of one type. Each must be a kind that reads back by its own name.
  const plain = (k: KindFilter) => !!k.kinds && !k.side && !k.role && !k.must && !k.derive && k.kinds.every((name) => !DIRECTED_KINDS.includes(name) && oneKind(name)?.kinds === k.kinds);
  if (!distinct.every(plain)) return undefined;
  const typeLabel = KINDS.find((t) => t.filter.type === first.type && !t.filter.kinds)?.label ?? first.type;
  const kinds = [...new Set(distinct.flatMap((k) => k.kinds!))];
  const all = (key: "pattern" | "mention") => {
    const sources = distinct.map((k) => k[key]?.source);
    return sources.every((s) => s) ? { [key]: new RegExp(sources.join("|"), "i") } : {};
  };
  return { label: `${typeLabel} (${kinds.join(" or ")})`, type: first.type, kinds, ...all("pattern"), ...all("mention") };
}

/** One kind, from words that name no alternatives. */
function oneKind(v: string): KindFilter | null | undefined {
  // "ex-husband", "ex-wives": the hyphen parts into two words below, and "ex" is the more
  // specific of them.
  const text = v.replace(IN_LAW, "inlaw").replace(/co-work/gi, "cowork");
  // "went out with", "killed by", "works for": a phrase stands for a word of its entry.
  const toks: string[] = [];
  const typed = words(text);
  const stems = typed.map(stem);
  for (let i = 0; i < stems.length; i++) {
    const p = phraseAt(stems, i);
    toks.push(p ? p.word : key(typed[i]!));
    if (p) i += p.stems.length - 1;
  }
  // "affair partners", "romantic partner": the second word takes its kind from the first.
  const content = toks.filter((t) => !isStopword(t)).filter((t, i, all) => !(i > 0 && TAKES_KIND_BEFORE.has(t) && KIND_BY_WORD.has(all[i - 1]!) && !TAKES_KIND_BEFORE.has(all[i - 1]!)));
  if (!content.length) return null;
  // "partners" with no kind word beside it does not say which kind: not understood.
  if (content.some((t) => TAKES_KIND_BEFORE.has(t)) && !content.some((t) => !TAKES_KIND_BEFORE.has(t) && KIND_BY_WORD.has(t))) return undefined;
  // "romantic affair", "family (spouse)": the more specific word wins.
  const found = content.map((t) => KIND_BY_WORD.get(t)).filter((k): k is KindFilter => !!k);
  let best = found.find((k) => k.kinds) ?? found[0];
  if (!best) return content.every((t) => ANY_KIND.has(t)) ? null : undefined;
  // "seeing romantically", "involved professionally": an adverb that names a whole type
  // says how the word beside it is meant, so the type is asked for and not the one
  // kind of it ("a romantic affair" is still the affair: an adjective describes).
  const how = typed.map((w) => (/.{4}ally$/.test(w) ? KIND_BY_WORD.get(key(w)) : undefined)).find((k) => k && !k.kinds);
  if (how && found.every((k) => k.type === how.type)) return how;
  // Words for two different kinds have no one reading ("sister friends", "killer
  // husband"): better to say so than to pick one. A word for a whole type only describes
  // ("family friend", "romantic rival"), and a kind with the kind it records as ended is
  // the ended one ("ex husband", "divorced spouses").
  for (const other of found) {
    if (!other.kinds || other.label === best.label) continue;
    const ended = (a: KindFilter, b: KindFilter) => a.kinds!.every((k) => b.kinds!.some((earlier) => formerOf(earlier).includes(k)));
    if (ended(other, best)) best = other;
    else if (!ended(best, other)) return undefined;
  }
  // "dad", "sons", "boss": a role within the kind. The labels below read back to the
  // same filter, so the form in the web app can show and resubmit them.
  const roles = content.map((t) => ROLE_BY_WORD.get(t)).filter((r): r is Role => !!r && !!best.kinds?.includes(r.kind));
  const role = roles.find((r) => r.pattern) ?? roles[0];
  if (!role) return best;
  // The two ends of one kind in one phrase ("son parents") have no one reading either.
  if (roles.some((r) => r.side && role.side && r.side !== role.side)) return undefined;
  // The other roles the same end of the same kind can be: mother beside father, wife
  // beside husband.
  const others = ROLES.map(([, r]) => r).filter((r) => r.kind === role.kind && r.side === role.side && r.label !== role.label && r.pattern).map((r) => r.pattern!);
  return {
    ...best,
    label: `${best.label.split(" (")[0]} (${role.label})`,
    ...(role.side ? { side: role.side } : {}),
    ...(role.pattern ? { role: { label: role.label, pattern: role.pattern, others } } : {}),
  };
}

// ---- character groups ----

const GROUPS: [group: string, words: string][] = Object.entries(SCHEMA.groups);
const GROUP_BY_WORD = new Map<string, string>();
for (const [g, ws] of GROUPS) for (const w of ws.split(" ")) GROUP_BY_WORD.set(stem(w), g);

/** A group said in more than one word ("the bad guys"): no one word of it need say so,
 *  and the words together are the group and no topic. The schema lists them. */
const GROUP_PHRASES: { stems: string[]; group: string }[] = Object.entries(SCHEMA.group_phrases ?? {})
  .flatMap(([group, phrases]) => phrases.map((p) => ({ stems: words(p).map(stem), group })))
  .sort((a, b) => b.stems.length - a.stems.length);
const GROUP_PHRASE_WORDS = Object.values(SCHEMA.group_phrases ?? {}).flat().flatMap((p) => words(p)).filter((w) => !isStopword(w));
const GROUP_PHRASE_STEMS = new Set(GROUP_PHRASE_WORDS.map(stem));
reads(GROUP_PHRASE_WORDS);
const groupPhraseAt = (stems: string[], i: number) => GROUP_PHRASES.find((p) => p.stems.every((s, k) => stems[i + k] === s));

/** The question with each group's phrase written as one word, its words joined by
 *  hyphens ("the other-residents-of-the-street"), so that what reads a question word by
 *  word meets the group once and not the words of its phrase ("other", "residents").
 *  Only the last word of the phrase may end a clause or be a possessive. */
export function groupPhrasesJoined(text: string): string {
  const raw = text.split(/\s+/).filter(Boolean);
  const one = raw.map((w) => words(w));
  const stems = one.map((ws) => (ws.length === 1 ? stem(ws[0]!) : ""));
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const n = groupPhraseAt(stems, i)?.stems.length ?? 0;
    const inner = raw.slice(i, i + n - 1);
    if (n < 2 || inner.some((w) => !/^[a-z]+$/i.test(w))) {
      out.push(raw[i]!);
      continue;
    }
    out.push(raw.slice(i, i + n).join("-"));
    i += n - 1;
  }
  return out.join(" ");
}

/** How many of the words from `i` on make a group's phrase of the schema: 0 when none do. */
export function groupPhraseLength(ws: string[], i: number): number {
  return groupPhraseAt(ws.map(stem), i)?.stems.length ?? 0;
}

// ---- what sort of word a kind word is ----
//
// The schema lists the words; these two tell, from the lists and the word's ending, how a
// word sits in a sentence, which is what parts one step of a chain from the next.

const KIND_WORDS = KINDS.flatMap((k) => k.words.split(" "));
/** The stems of kind words that are listed in a plain form: "marry", "kill", "date". */
const PLAIN_FORMS = new Set(KIND_WORDS.filter((w) => !/(ed|ings?)$/.test(w)).map(stem));
/** The stems of those also listed in an -ed or -ing form: the verbs among them.
 *  "sibling" and "wedding" have no plainer form, so "siblings" is a plural. */
const VERB_STEMS = new Set(KIND_WORDS.filter((w) => /(ed|ing)$/.test(w)).map(stem).filter((w) => PLAIN_FORMS.has(w)));

/** Does the word name people: a role or a group ("husband", "boss", "enemy"), or a plural
 *  ("rivals", "siblings")? Such a word is the head of its phrase. A word in -s whose
 *  -ed or -ing form is listed is taken as a verb, not a plural ("kills", "dates",
 *  "works"), which leaves out the few that are both ("her dates"). */
export function namesPeople(v: string): boolean {
  const w = words(v).pop() ?? "";
  return ROLE_BY_WORD.has(stem(w)) || GROUP_BY_WORD.has(stem(w)) || (w.length > 3 && /[^s]s$/.test(w) && !VERB_STEMS.has(stem(w)));
}

/** Is the word the -ed or -ing form of a kind word ("married", "dating", "killed")?
 *  "sibling" and "wedding" are not: nothing plainer is listed for them. */
export function inflected(v: string): boolean {
  const w = words(v).pop() ?? "";
  return /(ed|ing)$/.test(w) && PLAIN_FORMS.has(stem(w));
}

/** "kids" -> "child", "villains" -> "antagonist". Falls back to a group name the data
 *  itself uses; undefined when the words name no group. */
export function toGroup(v: unknown, known: Iterable<string> = []): string | undefined {
  if (typeof v !== "string") return undefined;
  const toks = words(unhyphened(v)).map(stem);
  const knownByStem = new Map([...known].map((g) => [stem(g.toLowerCase()), g]));
  for (let i = 0; i < toks.length; i++) {
    const phrase = groupPhraseAt(toks, i);
    if (phrase) return phrase.group;
  }
  for (const t of toks) {
    const hit = knownByStem.get(t) ?? GROUP_BY_WORD.get(t);
    if (hit) return hit;
  }
  return undefined;
}
