// Turn a typed question into a tool call.
//
// routeByRules needs no model: it finds the character names, the season and the kind of
// relationship by lookup. It is what the web app answers with, and the baseline a model
// is measured against in the eval. Where it has no answer the app may ask a tuned model
// instead: that is fallback.ts, not this file.
//
// routeWithModel adds the untuned Needle's reading of the same question. The rules are
// exact where they can be (a name spelt as the graph spells it, "season 3", "affair"), so
// that model is listened to only on what lookup cannot decide: which of two named people
// the question is about, and which misspelt word inside a sentence is meant as a name.
// The web app did this until the tuned model replaced it; it is kept for eval/run.ts and
// eval/bench.ts, which score it as "hybrid" beside the rules.

import { isRead, reads } from "./lexicon.ts";
import { bears, familyMembersNear, familyNameAlone, familyNameNear, findMentions, isNameWord, norm, resolveName, type Mention } from "./names.ts";
import { inStory } from "./search.ts";
import { JOINS_NAMES, respell, strange, type Spelt } from "./spelling.ts";
import { callTool, trustworthy } from "./tools.ts";
import type { Character, KnowledgeGraph, ToolCall } from "./types.ts";
import { SCHEMA, formerOf, wordList } from "./schema.ts";
import { IN_LAW, actEnds, groupPhraseLength, groupPhrasesJoined, inPeriod, inflected, isStopword, looseSeasonWord, namesAnyKind, namesPeople, otherEnd, ownerPhrasesTurned, particlesJoined, phraseLength, phraseWordOnly, rolePhrase, roleWord, seasonsInText, seasonsText, stem, takesKindBefore, tieNamed, toGroup, toKind, unhyphened, words } from "./vocab.ts";

/** The words the rules in this file read by name: declared to the speller, and kept here
 *  to tell them from the words the schema has only inside a phrase. */
const RULE_WORDS = new Set<string>();
function declare(list: Iterable<string>): void {
  const ws = [...list].map((w) => w.toLowerCase());
  ws.forEach((w) => RULE_WORDS.add(w));
  reads(ws);
}

/** Words that mean "list them" rather than naming a topic to search for. */
const LISTING_WORDS = ["cast", "everyone", "everybody", "people", "new", "appear", "appears", "appeared", "introduced", "name", "names"];
const LISTING = new Set(LISTING_WORDS.map(stem));

/** Words that name a whole kind of relationship, so that on their own they ask for all of
 *  it. Many more words imply a kind ("blackmail" is antagonistic, "doctor" professional)
 *  and those stay topics to search for: "blackmail" is not a request for every enmity. */
const WHOLE_KIND = new Set(wordList(SCHEMA.questions.whole_kind).map(stem));

/** What lookup alone can tell about a question. */
interface Reading {
  /** The season argument: a number for one season, "1-4" for several, and the question's
   *  own wording where part of it could not be read, so that the lookup says so. */
  season: number | string | undefined;
  /** The question's words, season phrase removed. */
  raw: string[];
  mentions: Mention[];
  /** One mention per character, in the order they appear. */
  people: Mention[];
  /** The words that are neither names nor filler. */
  content: string[];
  /** The first of them that names a kind of relationship. */
  kind: string | undefined;
  /** The mistyped words: those that were read, and those that could not be (see
   *  spelling.ts). The rest of the reading is of the question with the first put right. */
  spelt: Spelt;
}

/** Rules that can be switched off, so that the eval can measure what each one changes
 *  (eval/run.ts --no-leading-slip).
 *
 *  leadingPossessiveSlip: a possessive at the very start of a question is a strong sign
 *  that the word is a name ("brie's relationships"), so one slip of spelling is allowed
 *  there, where inside a sentence it is not. Measured before it was switched on: see the
 *  README. */
export const RULES = { leadingPossessiveSlip: true };

/** A family name straight after a first name is the end of one full name, not a second
 *  person: "Gaby Solis" is the Gaby who is a Solis; "Eddie Britt", where no Eddie is a
 *  Britt, is the one Britt whose first name is a typing error from it; and "Tom Young",
 *  where there is none, is a name no one known bears. The same goes for a family name
 *  after a word that was taken for a first name and not read ("Rxe Scavo"). A name no one
 *  bears is said back (`unknown`), and its family name is not read alone, as the
 *  best-known of the family.
 *
 *  A word nothing knows straight after a first name alone is the rest of that name too:
 *  "Hal Kozlow" is not the Hal the graph has, whose family name is another. With a small
 *  letter the word must also be no typing error from a known one ("Ada knoow" is "know");
 *  with a capital a typing error from a filler word does not count ("Ada Snow"). After a
 *  first name with a capital, a word in small letters is no name ("Fay barely"). One
 *  letter from the person's own family name, it is that name mistyped; so it is two
 *  letters from it, under the conditions `familyNameNear` sets. */
function fullNames(kg: KnowledgeGraph, found: Mention[], raw: string[], unread: { typed: string }[]) {
  const ends = /[,;:.?!]\W*$/;
  const mentions: Mention[] = [];
  const unknown: string[] = [];
  const respelt: { typed: string; read: string }[] = [];
  for (const m of found) {
    const family = familyNameAlone(m);
    const before = mentions[mentions.length - 1];
    const word = m.start > 0 ? raw[m.start - 1]! : "";
    // A word nothing knows straight after a first name is the rest of the name.
    const after = !family && m.end - m.start === 1 && !m.possessive && !ends.test(raw[m.end - 1]!) ? (raw[m.end] ?? "") : "";
    const next = norm(after.replace(/['’]s?(?=\W*$)/, ""));
    const capital = /^\W*[A-Z][a-z]/.test(after);
    // The rest of a name is written as its start is: after "Fay", "barely" is no name.
    const asWritten = capital || !/^\W*[A-Z]/.test(raw[m.start]!);
    const rest = asWritten && /^[a-z]{3,}$/.test(next) && !JOINS_NAMES.has(next) && !unread.some((u) => u.typed === next) && strange(kg, next, capital);
    // The nearest family name wins, and among equals the person named first.
    const near = rest ? [m.character, ...m.alternatives].flatMap((c) => { const f = familyNameNear(kg, c, next); return f ? [{ c, ...f }] : []; }) : [];
    const theirs = near.find((x) => x.off === Math.min(...near.map((y) => y.off)));
    if (theirs) {
      mentions.push({ ...m, character: theirs.c, alternatives: [], end: m.end + 1, text: `${m.text} ${after}`, possessive: /['’]s?\W*$/.test(after) });
      respelt.push({ typed: next, read: theirs.family });
    } else if (rest) unknown.push(norm(`${m.text} ${next}`));
    else if (!family || ends.test(word)) mentions.push(m);
    else if (before && before.end === m.start && !before.possessive && !familyNameAlone(before)) {
      const whole = { ...before, alternatives: [], end: m.end, text: `${before.text} ${m.text}`, possessive: m.possessive };
      const who = [before.character, ...before.alternatives].find((c) => bears(c, family));
      const near = who || before.end - before.start > 1 ? [] : familyMembersNear(kg, before.text, family);
      mentions.pop();
      if (who) mentions.push({ ...whole, character: who });
      else if (near.length === 1) {
        mentions.push({ ...whole, character: near[0]!.character });
        respelt.push({ typed: norm(before.text), read: near[0]!.first });
      } else unknown.push(norm(whole.text));
    } else if (!unread.some((u) => u.typed === norm(word))) mentions.push(m);
  }
  return { mentions, unknown, respelt };
}

/** The names of people, places and works from outside the story: a word with a capital
 *  in mid-sentence, where a capital is a choice and not the rule, that is no word the
 *  system knows and no typing error from one, filler words aside ("In Titanic,
 *  who was Ada engaged to", "is Ada like Dumbledore"). Whatever else the message says,
 *  it is about something the graph does not hold, and the word is said back. */
function properNouns(kg: KnowledgeGraph, raw: string[], inMention: (i: number) => boolean): string[] {
  return raw.flatMap((token, i) => {
    const word = token.replace(/^\W+|\W+$/g, "").replace(/['’]s?$/, "");
    const starts = i === 0 || /[.?!:;]\W*$/.test(raw[i - 1]!) || /^\W*["“‘(]/.test(token);
    if (starts || inMention(i) || !/^[A-Z][a-z]+$/.test(word)) return [];
    const typed = word.toLowerCase();
    // "Ada and Gabi": a word joined to a name is left to the rule for a second name.
    const joined = (JOINS_NAMES.has(norm(raw[i - 1] ?? "")) && inMention(i - 2)) || (JOINS_NAMES.has(norm(raw[i + 1] ?? "")) && inMention(i + 2));
    return strange(kg, typed, true) && !(joined && (resolveName(kg, typed)?.score ?? 0) >= 0.55) ? [typed] : [];
  });
}

/** The words that, straight before a name, make the name describe the noun after it. */
const BEFORE_A_NAME_THAT_DESCRIBES = new Set(["the", "this", "that", "a", "an"]);

/** A name between "the" and a noun says what the noun is about: "the Vale case", "that
 *  Ada Vale business". Where the question names someone else, they are who it asks
 *  about, and the name that describes is no one of them. Where it names no one else, the
 *  name is all it has to go by ("the Ada Vale story, who was it she married"), and stays.
 *  A noun the question can be read by keeps the name too: "the Vale kids" are someone's
 *  kids, and "the Ada Vale connection" is hers. */
function withoutDescribing(mentions: Mention[], raw: string[]): Mention[] {
  const word = (i: number) => (i >= 0 && i < raw.length ? words(raw[i]!) : []);
  const plain = (w: string | undefined) => !!w && /^[a-z]+$/.test(w) && !isStopword(w) && !isRead(w) && toKind(w) === undefined && !toGroup(w);
  const others = mentions.filter((m) => {
    const before = word(m.start - 1);
    if (m.possessive || !BEFORE_A_NAME_THAT_DESCRIBES.has(before[before.length - 1] ?? "") || /[,;:.?!]\W*$/.test(raw[m.end - 1]!)) return true;
    return mentions.some((o) => o.start === m.end) || !plain(word(m.end)[0]);
  });
  return others.length ? others : mentions;
}

/** The seasons a question says for itself, where what stands before it says seasons
 *  too. Before the question opens a season is where the asker is ("I skipped the first
 *  two seasons, so who are the villains from season 3 on", "we are on season 4 now, but
 *  who was married in season 1"), and it is not added to the one asked about. The
 *  question is the last clause, when it has the question word or the request and what
 *  stands before it has neither. */
function ownSeasons(question: string): ReturnType<typeof seasonsInText> | undefined {
  const body = question.replace(/[\s.,;:!?]+$/, "");
  const cut = Math.max(...[...body.matchAll(/[.,;:!?]\s+/g)].map((m) => m.index! + m[0].length), -1);
  if (cut < 0) return undefined;
  const [before, own] = [body.slice(0, cut), body.slice(cut)];
  const asks = (t: string) => words(t).some((w) => ASKS.has(w)) || /\b(can|could|would|will) you\b/i.test(t);
  if (asks(before) || !asks(own)) return undefined;
  const [scene, asked] = [seasonsInText(before), seasonsInText(own)];
  return scene.seasons?.length && asked.seasons?.length ? asked : undefined;
}
/** The words that ask for a person. */
const ASKS_WHO = new Set(["who", "whom", "whose", "whoever", "whomever"]);
/** The words a question asks with, wherever they stand. */
const ASKS = new Set(["who", "whom", "whose", "which", "what", "how"]);

function read(kg: KnowledgeGraph, typed: string): Reading {
  const spelt = respell(kg, typed);
  // "co-workers" is "coworkers": one word of the vocabulary, not two that it lacks.
  const question = particlesJoined(ownerPhrasesTurned(unhyphened(spelt.text)));
  const whole = seasonsInText(question);
  const text = groupPhrasesJoined(whole.rest);
  const s = ownSeasons(question) ?? whole;
  const readable = !!s.seasons && s.seasons.length > 0 && s.seasons.every(inPeriod) && !s.unread;
  const season = readable ? (s.seasons!.length === 1 ? s.seasons![0] : seasonsText(s.seasons!)) : s.seasons || s.unread ? s.said : looseSeasonWord(text);
  const raw = text.split(/\s+/).filter(Boolean);
  const { mentions: named, unknown, respelt } = fullNames(kg, findMentions(kg, text), raw, spelt.unread);
  const mentions = withoutDescribing(named, raw);
  if (unknown.length) spelt.unread = [...spelt.unread, ...unknown.map((typed) => ({ typed, may: [] }))];
  if (respelt.length) spelt.respelt = [...spelt.respelt, ...respelt];
  const first = raw[0]?.replace(/[^\w'’]+$/, "") ?? "";
  if (RULES.leadingPossessiveSlip && /['’]s$/i.test(first) && !mentions.some((m) => m.start === 0)) {
    const word = words(first).join(" ");
    const m = nameLike(kg, word) ? resolveName(kg, word) : null;
    if (m && m.score >= 0.55) mentions.unshift({ character: m.character, alternatives: m.alternatives, start: 0, end: 1, text: raw[0]!, possessive: true });
  }
  const inMention = (i: number) => mentions.some((m) => i >= m.start && i < m.end);
  const outside = properNouns(kg, raw, inMention).filter((w, i, all) => all.indexOf(w) === i && !spelt.unread.some((u) => u.typed.split(" ").includes(w)));
  if (outside.length) spelt.unread = [...spelt.unread, ...outside.map((typed) => ({ typed, may: [] }))];
  const content = raw.flatMap((w, i) => (inMention(i) ? [] : words(w))).filter((w) => !isStopword(w));
  return {
    season,
    raw,
    mentions,
    people: mentions.filter((m, i) => mentions.findIndex((o) => o.character === m.character) === i),
    content,
    // "mother-in-law" is one kind, not the word "mother".
    kind: new RegExp(IN_LAW.source, "i").test(text) ? "in-law" : content.find((w) => toKind(w)),
    spelt,
  };
}

// ---- which end of a directed relationship the question asks for ----
//
// "who killed Martha" and "who did Paul kill" use the same verb and want opposite ends of
// one record (the killer is its source). The graph stores the record once, so the reading
// has to come from the sentence: is the named person the one acting?

const PASSIVE = new Set(["was", "were", "is", "are", "been", "being", "got", "get", "gets"]);
/** Straight before a verb in -ed these make it a perfect, not a passive: "is on record
 *  as having killed", where "has been killed" is one. */
const PERFECT = new Set(["have", "has", "had", "having"]);
/** A role's phrase from the schema ("works for", "killed by", "at the hands of") names
 *  that role of the person it is said of, who comes before it: "who does Bree work for"
 *  asks for Bree's boss. Of a person who comes after it, it asks for the other end: "who
 *  works for Bree". `ws` are the question's words and `from` where to look. */
function phraseEnd(ws: string[], text: string, from: number, to: number, before: (at: number) => boolean | undefined): string | undefined {
  const said = words(text).map(stem);
  for (let k = from; k < ws.length && k < to; k++) {
    const p = rolePhrase(ws, k);
    // "at the hands of" does not answer for "at odds with": more than a filler word is shared.
    if (!p || !said.includes(stem(ws[k]!)) || !ws.slice(k, k + p.length).some((w) => !isStopword(w) && said.includes(stem(w)))) continue;
    const other = before(k) === false || heldBy(ws, k, p.length);
    // "was worked for by the most people", "who is reported to by Bree": the phrase's
    // verb in the passive, with "by" after the phrase, is said of the other end.
    const passive = ws[k + p.length] === "by" && ws[k]!.endsWith("ed") && PASSIVE.has(ws[k - 1] ?? "");
    return other !== passive ? p.other : p.role;
  }
  return undefined;
}

/** "Who did Bree have working for her", "who had the most people working for them":
 *  with "have", the verb in -ing and after it a pronoun for the subject, the phrase says
 *  what others are to the subject, so it asks for the other end. Between "have" and the
 *  verb only unnamed people may stand: in "who had Bree working for them" the phrase is
 *  said of Bree. */
function heldBy(ws: string[], k: number, length: number): boolean {
  if (!ws[k]!.endsWith("ing") || !HELD_BY.has(ws[k + length] ?? "") || toKind(ws[k + length + 1] ?? "")) return false;
  let j = k - 1;
  while (j >= 0 && k - j <= 4 && (HEADS.has(ws[j]!) || QUANTIFIERS.has(ws[j]!) || ARTICLES.has(ws[j]!) || BIGGEST.has(ws[j]!) || BIGGER.has(ws[j]!) || SMALLEST.has(ws[j]!) || SMALLER.has(ws[j]!))) j--;
  return j >= 0 && PERFECT.has(ws[j]!);
}
const HELD_BY = new Set(["them", "him", "her", "themselves", "himself", "herself"]);

/** Where the person word stands that the words at `k` are said of, when one comes just
 *  before them: "anyone working for", "people actually worked for", "nobody is employed
 *  by". Then whoever else is spoken of is at the other end: "the neighbors nobody worked
 *  for" asks about their employees, as "who works for the neighbors" does. -1 when the
 *  word before is anything else ("the people Bree worked for"). */
function subjectBefore(ws: string[], k: number): number {
  let j = k - 1;
  while (j >= 0 && LIGHT.has(ws[j]!)) j--;
  return j >= 0 && SOMEONE.has(ws[j]!) ? j : -1;
}

/** The verb or phrase of a directed kind in these words, where the schema says which end
 *  of the record its subject is ("killed", "took the life of": the killer): the two
 *  ends it may ask for, where it stands in `ws` from `from` on, and where it ends.
 *  "employees" is not "employ": a word that names an end is not the verb. */
function actAt(ws: string[], text: string, from = 0): { ends: [acting: string, actedOn: string]; at: number; end: number } | undefined {
  const ends = actEnds(text);
  if (!ends) return undefined;
  const said = words(text).filter((w) => !isStopword(w)).map(stem);
  const at = ws.findIndex((w, k) => k >= from && !!w && said.includes(stem(w)));
  return at < 0 ? undefined : { ends, at, end: at + Math.max(phraseLength(ws, at), 1) };
}

/** May the word after "be" be a passive participle? Not a form in -ing, and not an
 *  adjective in -ble: "is responsible for the death of" is said of the one who did it. */
const mayBePassive = (word: string): boolean => !word.endsWith("ing") && !/[ai]ble$/.test(word);

function directed(r: Reading, c: Character, kind: string | undefined): string | undefined {
  if (!kind) return kind;
  const named = r.mentions.find((x) => x.character === c);
  if (!named || named.possessive) return kind;
  const toks = r.raw.map((w) => words(w).join(" "));
  // "Rex dies. Who kills him?", "she ran the firm, so who worked for her": a pronoun for
  // the person, as an object in a later clause than the name, stands where the person
  // stands for the verb. ("Her" before a kind word is whose, not whom.)
  const object = toks.findIndex((w, i) => i >= named.end && (w === "him" || (w === "her" && !toKind(toks[i + 1] ?? ""))) && r.raw.slice(named.end - 1, i).some((x) => /[.?!,;:]\W*$/.test(x)));
  const m = object >= 0 ? { start: object, end: object + 1 } : named;
  const end = phraseEnd(toks, kind, 0, toks.length, (k) => m.end <= k && subjectBefore(toks, k) < m.end);
  if (end) return end;
  const act = actAt(toks, kind);
  if (!act) return kind;
  const at = act.at;
  const before = m.end <= at;
  const by = toks[act.end] === "by";
  // "was Rex killed", "Rex got killed", "who was Martha killed by": the verb in -ed, which
  // "is Paul killing" and "is the one with the most kills" are not.
  // And a participle that is not in -ed, where "be" stands straight before it or
  // straight before the name with the verb straight after: "was slain", "was Rex slain".
  const strict = mayBePassive(toks[at]!) && !PERFECT.has(toks[at - 1] ?? "") && (PASSIVE.has(toks[at - 1] ?? "") || (PASSIVE.has(toks[m.start - 1] ?? "") && m.end === at));
  const passive = by || strict || (toks[at]!.endsWith("ed") && !PERFECT.has(toks[at - 1] ?? "") && (PASSIVE.has(toks[m.start - 1] ?? "") || toks.slice(m.end, at).some((t) => PASSIVE.has(t))));
  const acting = before ? !passive : by;
  return act.ends[acting ? 0 : 1];
}

/** A word that could be a misspelt name: long enough, and not a word the graph's own
 *  vocabulary or story text already explains ("arson" is one letter from Orson). */
const nameLike = (kg: KnowledgeGraph, w: string) =>
  w.length >= 4 && !isStopword(w) && !toKind(w) && !toGroup(w) && !LISTING.has(stem(w)) && (isNameWord(kg, w) || isNameWord(kg, stem(w)) || !inStory(kg, w));

const relationshipsOf = (r: Reading, c: Character, word: string | undefined): ToolCall => {
  const kind = directed(r, c, word);
  return { name: "relationships_of", arguments: { character: c.name, ...(kind ? { kind } : {}), ...(r.season !== undefined ? { season: r.season } : {}) } };
};
const connectionBetween = (r: Reading, a: Character, b: Character): ToolCall => ({
  name: "connection_between",
  arguments: { first: a.name, second: b.name, ...(r.season !== undefined ? { season: r.season } : {}) },
});

// ---- chains, counts, rankings and comparisons: follow_relationships ----
//
// One lookup answers "Bree's husbands". These need the form with steps and a way of
// showing the result, and each is recognised by something exact:
//   a chain      a possessive on a kind word, or "of": "Bree's husband's enemies",
//                "the kids of Paul's victims"; a person word with a kind word in its
//                clause: "the people Bree worked for"; a name and then kind words with
//                no verb: "tom scavo spouse children"; and a word that stands for the
//                person named or for the people reached so far: "his kids", "those
//                bosses", "they" (see chainAt, bareRun and stepsOf)
//   count        "how many"
//   rank         "most", "fewest", and "more" between two names
//   common       "both", "in common", "share", between two or more names
//   none         "never", "no", "without", "nobody", "zero", "not" or "n't" before the
//                kind word, "-less" on it; of a group or of everyone
//   a group      a group word and one kind said of it: "who did the villains kill",
//                "villains victims" (see the end of formCall)
// A question that one of the other tools answers is left to it.

interface Tok {
  /** The word without punctuation or a possessive ending, lower case. */
  word: string;
  /** As typed, without the possessive ending: what toKind and toGroup are given. */
  core: string;
  possessive: boolean;
  inMention: boolean;
  /** Names a kind of relationship ("husband", "enemies", "killed", "ex-wife"), or takes
   *  one from the word before it ("partners"). */
  kind: boolean;
  /** Names one only together with the next word ("works for"). */
  joins?: boolean;
  /** A comma follows it. */
  comma: boolean;
  /** A clause ends with it: a comma, a semicolon, a colon or the end of a sentence. */
  breaks: boolean;
  /** A kind word that had "-less" on it ("childless"): the word is the kind, and the
   *  ending says there is none of it. */
  less?: boolean;
}

function tokens(r: Reading): Tok[] {
  const toks: Tok[] = r.raw.map((raw, i) => {
    const bare = raw.replace(/^[^\w]+|[^\w'’]+$/g, "");
    const possessive = /(['’]s|s['’])$/i.test(bare);
    const whole = bare.replace(/['’]s?$/i, "");
    const inMention = r.mentions.some((m) => i >= m.start && i < m.end);
    const less = !inMention && /.less$/i.test(whole) && !toKind(whole) && !!toKind(whole.slice(0, -4));
    const core = less ? whole.slice(0, -4) : whole;
    return { word: words(core).join(" "), core, possessive, inMention, ...(less ? { less } : {}), kind: !inMention && (!!toKind(core) || takesKindBefore(core)), comma: /,\W*$/.test(raw), breaks: /[,;:.?!]\W*$/.test(raw) && !r.mentions.some((m) => i >= m.start && i < m.end - 1) };
  });
  // "went out with", "works for", "killed by": words that name a kind, or one end of
  // one, only together. The schema lists them.
  const ws = toks.map((t) => t.word);
  for (let i = 0; i < toks.length; i++) {
    const n = phraseLength(ws, i);
    const run = toks.slice(i, i + n);
    if (n < 2 || run.some((t) => t.inMention) || run.slice(0, -1).some((t) => t.possessive || t.comma)) continue;
    run.forEach((t, k) => {
      t.kind = true;
      if (k < n - 1) t.joins = true;
    });
    i += n - 1;
  }
  // A word for people at large that names a kind too ("folks": people, and someone's
  // parents) is the kind only as someone's: after a possessive ("Bree's folks", "their
  // folks") or before "of" ("the folks of anyone she dated"). "The folks she worked
  // with" are people.
  toks.forEach((t, i) => {
    if (!t.kind || t.joins || !AT_LARGE_TOO.has(t.word)) return;
    const prev = toks[i - 1];
    if (!(prev && (prev.possessive || OWNERS.has(prev.word))) && toks[i + 1]?.word !== "of") t.kind = false;
  });
  return describing(toks);
}
/** The words that say whose: "their folks", "whose folks". */
const OWNERS = new Set(["their", "his", "her", "whose", "my", "your", "our", "its"]);
declare(OWNERS);
/** Words for people at large, which the schema may give a kind as well. */
const AT_LARGE_TOO = new Set(["people", "person", "persons", "characters", "character", "ones", "folks", "individuals"]);

/** Before a kind word, these say how the step before it came about: "through", "via",
 *  and "by" where it is no part of a phrase ("killed by"). */
const MEANS = new Set(["through", "via", "by"]);
/** The verb, and what follows it, that say what a relationship has become: "ended in
 *  divorce", "ending with a divorce". */
const ENDED = new Set(["ended", "ends", "ending", "end"]);
const ENDED_IN = new Set(["in", "with"]);
/** With "through" these say what someone lived through, not how: "went through a divorce". */
const LIVED = new Set(["went", "go", "goes", "going", "gone", "been", "got", "get", "came", "come"]);

/** The kind words that are no step of their own, because they only say more of the step
 *  beside them. Their `kind` is taken off, so that nothing reads them as one.
 *    - How it came about: a kind word that names no people, after "through", "via" or
 *      "by", once a kind has been said: "ex-wives of Bree through divorce", "the former
 *      spouse, by divorce, of ...", "friends through work". Not after the verb of a
 *      directed kind, where "by" names who did it: "done away with by a friend of".
 *    - The same kind again after "as", when a verb has said it: "who did Gus work for as
 *      an employee" says Gus's end of what "work for" asked for.
 *    - Examples: every kind word after "including", once a kind has been said. "The
 *      kids of the housewives, including step-kids and adopted ones" asks for the kids,
 *      and the tool's kind already holds the examples or it does not; either way they
 *      are no further step.
 *    - What it was before: a kind word, when "ended in" and another kind of its type
 *      follow: "a marriage that ended in divorce" is a divorce.
 *    - A verb that names only the type, with a noun for one kind of that type said
 *      with it: "worked alongside as colleagues", "worked with the most coworkers". The
 *      noun is the kind and the verb adds nothing. Not where the noun is someone's
 *      ("worked with Bree's coworkers"), which is a step from them. */
function describing(toks: Tok[]): Tok[] {
  const plain = (t: Tok | undefined): t is Tok => !!t && !t.kind && !t.inMention;
  const clear = (p: Phrase) => {
    for (let k = p.start; k < p.end; k++) {
      toks[k]!.kind = false;
      delete toks[k]!.joins;
    }
  };
  const oneClause = (a: number, b: number) => !toks.slice(a, b).some((t) => t.breaks);
  for (let i = 1; i < toks.length; i++) {
    const t = toks[i]!;
    if (!plain(t) || !toks.slice(0, i).some((x) => x.kind && !x.inMention)) continue;
    let k = i + 1;
    while (plain(toks[k]) && (ARTICLES.has(toks[k]!.word) || QUANTIFIERS.has(toks[k]!.word) || toks[k]!.word === "of")) k++;
    if (!toks[k]?.kind || toks[k]!.inMention) continue;
    const said = phraseAt(toks, k);
    // "done away with by a friend of Ada": "by" straight after a verb of a directed kind
    // names who did it, not how it came about.
    const acted = t.word === "by" && toks[i - 1]!.kind ? phrasesOf(toks).find((p) => p.end === i) : undefined;
    if (MEANS.has(t.word) && !LIVED.has(toks[i - 1]!.word) && !namesPeople(said.text) && !(acted && actEnds(acted.text))) clear(said);
    if (t.word !== "as") continue;
    const before = phrasesOf(toks).filter((p) => p.end <= i && oneClause(p.end - 1, i)).pop();
    const [a, b] = [before && toKind(before.text), toKind(said.text)];
    // "one of the kids as a parent" is not this: there "as" follows the people themselves.
    if (before && !namesPeople(before.text) && a?.kinds && b?.kinds && String(a.kinds) === String(b.kinds)) clear(said);
  }
  // What it ended in: "a marriage that ended in divorce" is a divorce, and the kind it
  // was before adds nothing.
  phrasesOf(toks).forEach((now, n, all) => {
    let j = now.start - 1;
    while (j >= 0 && plain(toks[j]) && ARTICLES.has(toks[j]!.word)) j--;
    if (j < 1 || !plain(toks[j]) || !plain(toks[j - 1]) || !ENDED_IN.has(toks[j]!.word) || !ENDED.has(toks[j - 1]!.word)) return;
    // The last kind word of its type before it: "a marriage to one of the villains that
    // ended in divorce".
    const b = toKind(now.text);
    const was = all.slice(0, n).reverse().find((p) => toKind(p.text)?.type === b?.type);
    const a = was && toKind(was.text);
    if (was && a?.kinds && b?.kinds && String(a.kinds) !== String(b.kinds)) clear(was);
  });
  // "her kids had jobs, so who did they work for", "who did she answer to at work": a
  // word that names the tie itself and no person (the schema's `ties`) is the scene for
  // a kind of its type said beside it, and no kind of its own. Not where it heads a noun
  // nothing else reads, which are people ("work contacts"), or the ties as such ("work
  // ties"), nor where a preposition after it gives it an object.
  phrasesOf(toks).forEach((p, n, all) => {
    const tie = tieNamed(toks[p.start]!.word);
    // "work colleagues": straight before a kind word of its type, in one phrase with it.
    const rest = toKind(toks.slice(p.start + 1, p.end).map((t) => t.core).join(" "));
    if (tie && p.end > p.start + 1 && rest?.type === tie && rest.kinds) clear({ ...p, end: p.start + 1 });
    const type = p.end === p.start + 1 ? tie : undefined;
    if (!type) return;
    const [t, noun] = [toks[p.start]!, toks[p.end]];
    const heads = !!noun && !t.comma && !t.breaks && plain(noun) && /^[a-z]+$/.test(noun.word) && !isStopword(noun.word) && (!isRead(noun.word) || namesAnyKind(noun.word));
    const beside = [all[n - 1], all[n + 1]].some((q) => !!q && toKind(q.text)?.type === type && !!toKind(q.text)?.kinds);
    // "gave a job to somebody": with a preposition after it the tie is said to be someone's.
    const to = !!noun && !t.comma && !t.breaks && plain(noun) && PREPOSITIONS.has(noun.word);
    if (!heads && !to && beside) clear(p);
  });
  // Examples of what has been said: every kind word after "including", to the end.
  const from = toks.findIndex((t, i) => plain(t) && t.word === "including" && toks.slice(0, i).some((x) => x.kind && !x.inMention));
  if (from >= 0) phrasesOf(toks).filter((p) => p.start > from).forEach(clear);
  const phrases = phrasesOf(toks);
  phrases.forEach((verb, n) => {
    const noun = phrases[n + 1];
    if (!noun || verb.end - verb.start !== 1 || !inflected(verb.text) || !namesPeople(noun.text) || noun.possessive || toks[noun.end]?.word === "of") return;
    const [a, b] = [toKind(verb.text), toKind(noun.text)];
    if (!a || a.kinds || !b?.kinds || a.type !== b.type || !oneClause(verb.end - 1, noun.start)) return;
    if (toks.slice(verb.end, noun.start).every((t) => plain(t) && !t.possessive && !PRONOUNS.has(t.word) && !THEY.has(t.word))) clear(verb);
  });
  return toks;
}

/** Where the question opens. In order: the first question word that begins a clause,
 *  after nothing but a word that joins it on or a preposition ("..., but which of them",
 *  "by whom"); with none, a verb that begins a clause as a question does ("..., does Karl
 *  or Tom have more relatives"); then "how", which is never a relative. These are `sure`.
 *  Failing them it is the first question word there is, which may be a relative ("the
 *  friend who works there"); -1 with none. */
function opening(toks: Tok[]): { at: number; sure: boolean } {
  const plain = (t: Tok) => !t.kind && !t.inMention;
  const asks = (t: Tok) => plain(t) && QUESTION_WORDS.has(t.word);
  const begins = (i: number): boolean => {
    let j = i;
    while (j > 0 && !toks[j - 1]!.breaks && OPENERS.has(toks[j - 1]!.word)) j--;
    return j === 0 || toks[j - 1]!.breaks;
  };
  for (const found of [
    toks.findIndex((t, i) => asks(t) && begins(i)),
    toks.findIndex((t, i) => plain(t) && OPENING_VERBS.has(t.word) && begins(i)),
    toks.findIndex((t) => plain(t) && t.word === "how"),
  ]) if (found >= 0) return { at: found, sure: true };
  return { at: toks.findIndex(asks), sure: false };
}
const opensAt = (toks: Tok[]): number => opening(toks).at;

/** The kind phrases that are part of the question. What is said before the question
 *  opens sets the scene ("she went through a few jobs, so how many coworkers did she
 *  have"), unless nothing is said after it ("Bree's husband, who is he"). */
function asked(toks: Tok[], phrases: Phrase[]): Phrase[] {
  const { at, sure } = opening(toks);
  const after = sure ? phrases.filter((p) => p.start > at) : [];
  return after.length ? after : phrases;
}

/** The verbs a question can open with: "does Karl have ...", "is Bree married", and a
 *  request, which asks as they do: "can you tell me who ...", "could you list ...". Not
 *  the forms that open no question ("been thinking about it, ..."). */
const OPENING_VERBS = new Set(["is", "are", "was", "were", "do", "does", "did", "has", "have", "had", "can", "could", "would"]);

/** One tie, in the singular: what "what relationship do Bree and Susan share" asks for
 *  is the one between the two, not the people each has ties to. */
const ONE_TIE = new Set(["relationship", "connection", "tie", "link", "bond"]);

type Cue = "count" | "rank" | "common" | "none";

/** Words of size. Said of a number ("the largest number of", "a greater number of") they
 *  ask who has the most or the fewest, and so does a comparative between two names ("who
 *  has the bigger family, Bree or Susan") or against everyone ("more than anyone else"). */
const BIGGEST = new Set(["greatest", "largest", "biggest", "highest", "longest"]);
const SMALLEST = new Set(["smallest", "lowest", "shortest"]);
const BIGGER = new Set(["more", "greater", "larger", "bigger", "higher", "longer"]);
const SMALLER = new Set(["fewer", "less", "smaller", "lower", "shorter"]);
const NUMBER = new Set(["number", "count", "total", "amount"]);
/** Words for the people a kind names, taken together, which a word of size is said of as
 *  it is of their number: "the longest list of enemies", "whose circle of friends is the
 *  biggest", "the largest tally of affairs". */
const COLLECTION = new Set(["list", "lists", "tally", "tallies", "roster", "circle", "circles", "collection", "string"]);
/** What a comparative is measured against when no one is named: "than anyone", "than any
 *  of the others", "than the rest". */
const EVERYONE = new Set(["any", "anyone", "anybody", "everyone", "everybody", "all", "every", "the", "other", "others"]);

/** Words that say there is none, wherever they stand: "never married", "has no kids",
 *  "without a spouse", "killed nobody", "zero kills". */
const NONE = new Set(["never", "no", "without", "none", "nobody", "zero", "lack", "lacks", "lacked", "lacking", "avoid", "avoids", "avoided", "avoiding"]);
/** Verbs that say there is none with "out of" or "clear of" after them: "stayed out of
 *  affairs", "kept out of feuds", "steered clear of marriage". */
const KEEPS = new Set(["stay", "stays", "stayed", "staying", "keep", "keeps", "kept", "keeping", "steer", "steers", "steered", "steering"]);
const AWAY = new Set(["out", "clear"]);
/** "not", and a verb with "n't" ("didn't", "isnt"), which say so only of what follows. */
const isNot = (w: string): boolean => w === "not" || (/n ?t$/.test(w) && AUXILIARY.has(w.replace(/ ?n ?t$/, "")));

/** The words that put a name in its own phrase: "to Bree and to Susan". */
const BEFORE_A_NAME = new Set(["of", "to", "with", "by", "among", "for", "from", "in", "around"]);
/** Words that say one of those named comes before the other in a count: "whose friends
 *  outnumber the other's", "who comes out ahead", "who comes out on top", "who tops it". */
const AHEAD = ["outnumber", "outnumbers", "outnumbered", "outnumbering", "ahead", "top", "tops", "leaderboard"];
/** Words that say the same people stand in two places: "where do the two lists overlap",
 *  "linked to Bree and Susan alike", "which names show up twice". */
const IN_BOTH = ["overlap", "overlaps", "overlapping", "intersect", "intersects", "intersection", "alike", "twice"];
/** Phrases that say a thing of each one named. They ask for the people each has only
 *  where the question asks for people: "who is tied to the two of them", not "how are
 *  the two of them tied". */
const OF_EACH = ["as well as", "at once", "the two of them", "the pair of them", "every one of them", "all of them"];
/** The words that ask for people. */
const ASKS_PEOPLE = new Set(["who", "whom", "whose", "anyone", "anybody", "everyone", "everybody", "people", "characters", "names"]);
declare([...AHEAD, ...IN_BOTH, ...OF_EACH.flatMap((p) => p.split(" "))]);
/** Kind words that name several people in the singular. */
const COLLECTIVES = new Set(["staff", "payroll", "offspring", "kin", "kinfolk", "kinsfolk"]);
/** "all three of them": a number that makes "all" mean what "both" means of two. */
const SEVERAL = new Set(["three", "four", "five", "six", "3", "4", "5", "6"]);

function cueOf(toks: Tok[], named: Mention[]): { show: Cue; fewest?: true } | undefined {
  const people = named.length;
  // Words said before the question opens, when the names come after it, set the scene:
  // "they're both main characters, but how are Bree and Susan connected".
  const opens = opensAt(toks);
  // Not when no one is named and no kind is said after it: then the question is in what
  // came before ("one of them has more friends than the rest. Which one?").
  const scene = opens > 0 && named.every((m) => m.start > opens) && (named.length > 0 || toks.some((t, i) => i > opens && t.kind)) ? opens : 0;
  const w = toks.map((t, i) => (t.inMention || i < scene ? "" : t.word));
  const has = (...xs: string[]) => xs.some((x) => w.includes(x));
  const pair = (a: string, b: string) => w.some((x, i) => x === a && w[i + 1] === b);
  /** Is one of these words used to rank? "at least" and "no longer" are not. */
  const ranks = (best: Set<string>, better: Set<string>) =>
    w.some((x, i) => {
      if (["at", "no", "any"].includes(w[i - 1] ?? "")) return false;
      if (best.has(x) || better.has(x)) if (NUMBER.has(w[i + 1] ?? "")) return true;
      // "whose list of friends is the longest", "the highest affair count": the size is
      // said of the people counted, wherever the word for them stands.
      if (best.has(x) && w.some((y) => NUMBER.has(y) || COLLECTION.has(y))) return true;
      // "the biggest staff", "whose payroll was the longest": a kind word that names
      // several people in the singular is its own collection.
      if (best.has(x) && toks.some((t, k) => k >= scene && t.kind && COLLECTIVES.has(t.core))) return true;
      if (!better.has(x)) return false;
      const than = w.indexOf("than", i + 1);
      return people >= 2 || (people === 0 && than > 0 && EVERYONE.has(w[than + 1] ?? ""));
    });
  // Who has none: a word that says so, or "-less" on a kind word ("childless"); and
  // "not" or "n't" where the question is asked, before any kind word that is not a word
  // for people ("which villains didn't kill anyone": not "who did they date, not marry").
  const negated = (): boolean => {
    if (toks.some((t, i) => i >= scene && !t.inMention && (t.less || (!t.kind && NONE.has(t.word))))) return true;
    if (w.some((x, i) => KEEPS.has(x) && AWAY.has(w[i + 1] ?? "") && w[i + 2] === "of")) return true;
    for (let i = scene; i < toks.length; i++) {
      const t = toks[i]!;
      if (t.kind && !namesPeople(t.core)) return false;
      if (!t.kind && !t.inMention && isNot(t.word)) return true;
      if (t.breaks) return false;
    }
    return false;
  };
  // "nobody had more affairs than this person": a negative with a comparative is the
  // superlative, and so is "nobody else" ("piled up enemies like nobody else").
  const nobody = (i: number) => w[i] === "nobody" || (w[i] === "no" && w[i + 1] === "one");
  const unbeaten = w.some((x, i) => (nobody(i) && w.slice(i + 1).some((y, k, rest) => (BIGGER.has(y) || SMALLER.has(y)) && rest.indexOf("than", k + 1) > 0)) || (nobody(i) && w[i + (x === "no" ? 2 : 1)] === "else"));
  if (people === 0 && unbeaten) return w.some((x) => SMALLER.has(x)) ? { show: "rank", fewest: true } : { show: "rank" };
  if (people === 0 && negated()) return { show: "none" };
  if (w.some((x, i) => (x === "fewest" || x === "least") && w[i - 1] !== "at") || ranks(SMALLEST, SMALLER)) return { show: "rank", fewest: true };
  if (w.some((x, i) => x === "most" && w[i - 1] !== "at") || ranks(BIGGEST, BIGGER) || has(...AHEAD)) return { show: "rank" };
  if (pair("how", "many") || pair("number", "of")) return { show: "count" };
  if (people < 2) return undefined;
  if (has("both", "common", "mutual", "same", ...IN_BOTH)) return { show: "common" };
  // "Who do Bree and Susan share a connection with" asks for people; "what connection do
  // Bree and Susan share" asks for the one between the two.
  const asksPeople = !has("how") && w.some((x) => ASKS_PEOPLE.has(x));
  if (has("share", "shares", "shared") && (asksPeople || !w.some((x) => ONE_TIE.has(x)))) return { show: "common" };
  const said = w.join(" ");
  if (asksPeople && OF_EACH.some((p) => ` ${said} `.includes(` ${p} `))) return { show: "common" };
  // "Bree, Susan and Edie all": what follows is said of each of them.
  if (asksPeople && toks.some((t, i) => t.word === "all" && !!toks[i - 1]?.inMention && named.some((m) => m.end === i))) return { show: "common" };
  // "each" of them, where "each other" is the pair; "all three".
  if (w.some((x, i) => (x === "each" && w[i + 1] !== "other") || (x === "all" && SEVERAL.has(w[i + 1] ?? "")))) return { show: "common" };
  // "connected to Bree and to Susan": the same word before each name asks the question
  // of each, where one word for the two ("between Bree and Susan") asks about the pair.
  const before = named.map((m) => toks[m.start - 1]?.word ?? "");
  if (BEFORE_A_NAME.has(before[0]!) && before.every((x) => x === before[0])) return { show: "common" };
  return undefined;
}

/** Does the kind word at `j` carry on the step the word before it began? "ex husband",
 *  "business partner", "adopted son": a word of the same type of relationship that
 *  describes the next one. A step ends at a possessive ("husband's" | "enemies"), at a
 *  word that names people ("enemies" | "kill", "husband" | "married": the people are the
 *  head of the phrase and what follows is said of them), and before an -ed or -ing form
 *  ("cousin" | "married": a describing word of that form comes before, not after). */
function continues(toks: Tok[], j: number): boolean {
  const [a, b] = [toks[j - 1], toks[j]];
  if (!a || !b || !a.kind || !b.kind || a.possessive) return false;
  if (a.joins) return true;
  // "affair partners", "dating partner": a word that takes its kind from the one before.
  if (takesKindBefore(b.core)) return !namesPeople(a.core);
  if (toKind(a.core)?.type !== toKind(b.core)?.type) return false;
  return !namesPeople(a.core) && !inflected(b.core);
}

const ARTICLES = new Set(["the", "all", "a", "an", "each", "every", "their", "his", "her"]);
/** The verbs that make a sentence of a question: "who did ...", "... has been ...". */
const AUXILIARY = new Set(["is", "are", "was", "were", "be", "been", "being", "do", "does", "did", "has", "have", "had", "having"]);
/** What a clause may put between a person and the kind word said of them: "has been",
 *  "is or was", "was in", "had an", "carried on an", "was herself having an". */
const LIGHT = new Set([...AUXILIARY, "ever", "once", "also", "still", "actually", "or", "in", "a", "an", "the", "got", "get", "carry", "carries", "carried", "carrying", "on", "herself", "himself", "themselves"]);

/** The verbs that say only that someone has the people a kind word names: "the bosses
 *  she has had", "the enemies she made". */
const HAS = new Set(["has", "have", "had", "having", "made", "make", "makes", "making"]);

interface Phrase {
  start: number;
  end: number;
  /** What to pass as a kind: the words, with " or " between alternatives. */
  text: string;
  possessive: boolean;
  /** It names alternatives: "sons or daughters". */
  listed: boolean;
}

/** The kind words starting at `i`, as one step. Kind words of one type joined by "or",
 *  "and" or a comma are alternatives for that one step ("sons or daughters", "dated or
 *  had an affair", "her kids, step-kids included"), and so is one after a describing
 *  word in such a list ("spouses, current or former"). */
function phraseAt(toks: Tok[], i: number): Phrase {
  const run = (from: number) => {
    let j = from + 1;
    while (j < toks.length && continues(toks, j)) j++;
    return j;
  };
  const plain = (t: Tok | undefined) => !!t && !t.kind && !t.inMention;
  const joins = (t: Tok | undefined) => plain(t) && (t!.word === "or" || t!.word === "and");
  /** The type of the kind phrase that starts at `k`. */
  const typeAt = (k: number) => toKind(toks.slice(k, run(k)).map((t) => t.core).join(" "))?.type;
  const type = typeAt(i);
  let end = run(i);
  const parts = [toks.slice(i, end)];
  for (;;) {
    const last = toks[end - 1]!;
    if (last.possessive) break;
    let k = end;
    if (joins(toks[k])) k++;
    else if (!last.comma) break;
    else if (plain(toks[k]) && toks[k]!.word && !isStopword(toks[k]!.word) && joins(toks[k + 1])) k += 2;
    // "dated or married": a kind word straight after the "or" is an alternative whatever
    // its type, and the tool says when the two have no one filter between them.
    const direct = k === end + 1 && toks[end]!.word === "or";
    for (let n = 0; n < 3 && plain(toks[k]) && LIGHT.has(toks[k]!.word); n++) k++;
    if (!toks[k]?.kind || (typeAt(k) !== type && !(direct && k === end + 1))) break;
    const next = run(k);
    parts.push(toks.slice(k, next));
    end = next;
  }
  // "family members", "staff member": the people of the kind, said with a noun for one of them.
  const member = !toks[end - 1]!.possessive && !toks[end - 1]!.comma && plain(toks[end]) && ["member", "members"].includes(toks[end]!.word) ? 1 : 0;
  return { start: i, end: end + member, text: parts.map((p) => p.map((t) => t.core).join(" ")).join(" or "), possessive: toks[end + member - 1]!.possessive, listed: parts.length > 1 };
}

/** Every kind phrase of the question, in order. */
function phrasesOf(toks: Tok[]): Phrase[] {
  const out: Phrase[] = [];
  for (let i = 0; i < toks.length; i++) {
    if (!toks[i]!.kind) continue;
    const p = phraseAt(toks, i);
    out.push(p);
    i = p.end - 1;
  }
  return out;
}

/** Words that stand for people not named: the head of a relative clause. */
const PERSON_WORDS = new Set(["people", "person", "persons", "someone", "somebody", "anyone", "anybody", "everyone", "everybody", "whoever", "whomever", "those", "ones", "one"]);
/** Words for a person or people left unnamed, as the subject of what is said next:
 *  "nobody worked for them", "is anyone's boss", "a mother to anyone". */
const SOMEONE = new Set([...PERSON_WORDS, "nobody", "folks", "characters", "character"]);
/** The nouns that head a clause said of people: the person words, and the nouns for
 *  people that say their sex or nothing more ("the men she married", "the guys she
 *  dated", "the folks she worked with"). The graph does not record sex, so the noun
 *  narrows nothing. */
const HEADS = new Set([...SOMEONE, "men", "man", "women", "woman", "guys", "guy", "ladies", "lady", "gals", "fellows"]);
/** The nouns for several people taken together, which say nothing of who they are:
 *  "that group", "that last bunch", "those two lots". */
const TOGETHER = new Set(["group", "groups", "bunch", "lot", "lots", "crowd", "set", "batch", "crew", "gang"]);
/** What may stand between a demonstrative and its noun, of people already spoken of:
 *  "those same guys", "that last group", "that whole bunch". */
const OF_THOSE = new Set(["same", "other", "last", "whole", "entire", "final"]);
/** "one of the kids", "any of them": some of a group, which is still the group. */
const QUANTIFIERS = new Set(["one", "any", "some", "each", "all", "most", "many", "several", "few", "either", "both"]);
const RELATIVE = new Set(["who", "whom", "that", "which"]);
const PREPOSITIONS = new Set(["for", "to", "with", "from", "by", "under"]);

/** Something in the sentence that steps hang on: a name, a group word, or a word that
 *  stands for people already spoken of. */
interface Thing {
  start: number;
  end: number;
  possessive: boolean;
  /** "her": possessive ("her husband") or not ("whoever hired her"). */
  either?: boolean;
}
/** Words that stand for the one person a question names: the person ("he", "him"), what
 *  is theirs ("his"), or either ("her"). */
const PRONOUNS = new Map<string, "person" | "owner" | "either">([["he", "person"], ["she", "person"], ["him", "person"], ["his", "owner"], ["her", "either"]]);
/** Kind words that say the sex of the one they name. The graph does not record sex, so
 *  this is all a pronoun has to agree with: "her" is not Bree's husband, "him" is not
 *  Zach's mother, and either may be Mike's boss. */
const HE_WORDS = new Set("husband father dad daddy stepfather son stepson brother grandfather grandpa granddad grandson uncle nephew boyfriend".split(" "));
const SHE_WORDS = new Set("wife mother mom mum mommy stepmother daughter stepdaughter sister grandmother grandma granny granddaughter aunt niece girlfriend mistress".split(" "));
/** May the pronoun stand for the one a kind word names? */
const agrees = (kind: string, pronoun: string): boolean => {
  const others = ["he", "him", "his"].includes(pronoun) ? SHE_WORDS : HE_WORDS;
  return !words(kind).some((w) => others.has(w));
};
/** Does the kind word name several people? A plural in -s, or one of the few that are
 *  plural without it, the collectives among them ("his staff", "her offspring"). */
const several = (text: string): boolean =>
  /[^s]s$/.test(words(text).pop() ?? "") || ["children", "people", "men", "women"].includes(words(text).pop() ?? "") || COLLECTIVES.has(words(text).pop() ?? "");
/** Words that stand for the people the steps so far have reached; true for the possessive.
 *  "theirs" stands after "of" as "them" does: "siblings of theirs". */
const THEY = new Map<string, boolean>([["they", false], ["them", false], ["their", true], ["theirs", false]]);
/** "those bosses", "that killer", "these people": people already spoken of, said again. */
const DEMONSTRATIVES = new Set(["those", "these", "that"]);
/** What joins a word for some of a group to the group: "any of", "anyone in", "one among". */
const SOME_OF = new Set(["of", "in", "on", "among", "from"]);
/** The words a question opens with. */
const QUESTION_WORDS = new Set(["who", "whom", "whose", "which", "what", "how"]);
/** What may stand before the question word at the start of its clause. */
const OPENERS = new Set(["so", "but", "and", "then", "or", "ok", "okay", "well", "by", "with", "for", "of", "to", "from", "in", "about", "among"]);
const SPOKEN_OF = new Set(["people", "person", "persons", "characters", "character", "ones", "folks", "individuals"]);

/** The steps that grammar hangs on one thing in the sentence, a name or a group word at
 *  [start, end). The thing grows as steps are taken, nearest first:
 *    its possessive      "Bree's husband's enemies"
 *    a relative clause   "the people Bree worked for", "someone employed by Bree",
 *                        "whoever killed Bree": a person word, and a kind word said of the
 *                        thing inside the clause
 *    "of"                "the enemies of ..."
 *  `used` is every word of the thing as it ends up. */
function chainAt(toks: Tok[], at: Thing): { steps: string[]; used: Set<number> } {
  const steps: string[] = [];
  let [s, e, open] = [at.start, at.end, at.possessive];
  const phrases = phrasesOf(toks);
  const plain = (t: Tok | undefined) => !!t && !t.kind && !t.inMention;
  /** The person word just before `i`, with its article: straight before it ("the people
   *  working for"), or over "who" or "that" ("someone who employed") and then, when
   *  `far`, a few light words as well ("those who were", "anyone who has been carrying
   *  on an"). */
  const head = (i: number, far: boolean): number => {
    let j = i - 1;
    let [skipped, verb] = [0, false];
    for (; far && skipped < 5 && j >= 0 && plain(toks[j]) && LIGHT.has(toks[j]!.word) && !toks[j]!.comma; skipped++, j--) verb ||= AUXILIARY.has(toks[j]!.word);
    // "who died at the hands of", "who shared a workplace with": straight after "who" one
    // verb may stand that only carries the kind word.
    if (far && j >= 1 && plain(toks[j]) && !toks[j]!.comma && !isStopword(toks[j]!.word) && !HEADS.has(toks[j]!.word) && plain(toks[j - 1]) && RELATIVE.has(toks[j - 1]!.word)) j--;
    // "those who were foes", "someone in conflict with": a verb needs its "who".
    if (j >= 0 && plain(toks[j]) && RELATIVE.has(toks[j]!.word)) j--;
    else if (verb) return -1;
    if (!(j >= 0 && plain(toks[j]) && HEADS.has(toks[j]!.word) && !toks[j]!.comma)) return -1;
    while (j > 0 && ARTICLES.has(toks[j - 1]!.word)) j--;
    return j;
  };
  /** "anyone that a child of Bree has dated": a noun with its article straight after the
   *  person word or its "that", and a verb after the thing. The noun is the subject of
   *  that verb and the person word its object, not what the noun is said of. */
  const subject = (noun: Phrase, person: number): boolean => {
    let v = e;
    for (let n = 0; n < 5 && plain(toks[v]) && LIGHT.has(toks[v]!.word) && !toks[v]!.comma; n++) v++;
    const between = toks.slice(person, noun.start);
    return ARTICLES.has(toks[noun.start - 1]?.word ?? "") && between.every((t) => plain(t) && (ARTICLES.has(t.word) || HEADS.has(t.word) || RELATIVE.has(t.word)))
      && !toks[e - 1]!.comma && !!toks[v]?.kind && !namesPeople(phraseAt(toks, v).text);
  };
  /** "the people working for Bree", "whoever killed Bree": the kind word before the
   *  thing, and a person word before that. */
  const clauseBefore = (): boolean => {
    let j = s - 1;
    while (j >= 0 && plain(toks[j]) && (PREPOSITIONS.has(toks[j]!.word) || ARTICLES.has(toks[j]!.word))) j--;
    // "anyone romantically involved with Bree": one word of description may come between.
    if (j >= 1 && plain(toks[j]) && toks[j]!.word && !isStopword(toks[j]!.word) && toks[j - 1]!.kind) j--;
    const said = phrases.find((p) => p.end === j + 1);
    if (!said || said.possessive || toks[j]!.comma) return false;
    const clause = head(said.start, true);
    if (clause < 0) return false;
    if (subject(said, clause)) return false;
    steps.push(sided(toks, said.text, { start: s, end: e }, said.start));
    s = clause;
    return true;
  };
  // "friends of bree van de kamp ex-spouses": in words with no verb to make a sentence of
  // them, a kind word that names people straight after the name is the name's, as with
  // "'s", and "of" takes the whole of it.
  const after = toks[e]?.kind ? phraseAt(toks, e) : undefined;
  if (!open && toks[s]!.inMention && toks[s - 1]?.word === "of" && after && namesPeople(after.text) && !toks[e - 1]!.comma
    && !toks.some((t) => !t.inMention && !t.kind && (AUXILIARY.has(t.word) || QUESTION_WORDS.has(t.word)))) open = true;
  // "the person that killed her": after a clause's kind word, "her" is not a possessive.
  if (open && at.either && clauseBefore()) open = false;
  for (;;) {
    if (open) {
      // "Bree's second husband", "Gaby's teenage gardener": a describing word may come between.
      let j = e;
      while (j < toks.length && j < e + 2 && !toks[j]!.kind && !toks[j]!.inMention && toks[j]!.word && !isStopword(toks[j]!.word)) j++;
      open = false; // "a friend of Bree's": a possessive with nothing after it
      if (!toks[j]?.kind) continue;
      const p = phraseAt(toks, j);
      steps.push(p.text);
      [e, open] = [p.end, p.possessive];
      continue;
    }
    // "the bosses Bree has had", "the enemies Bree made", "each child Bree has": a kind
    // word that names people straight before the thing, and after it only that the thing
    // has them, or the same kind said as a verb ("the bosses Bree worked for").
    // "which kids did the villains have": the verb's helper may stand between the two.
    // Of a group, not of a name or a pronoun: those are asked about in other ways.
    const helped = plain(toks[s - 1]) && AUXILIARY.has(toks[s - 1]!.word) && !toks[s - 1]!.comma && !toks[e - 1]!.inMention && !PRONOUNS.has(toks[e - 1]!.word) && !THEY.has(toks[e - 1]!.word);
    const noun = phrases.find((p) => p.end === (helped ? s - 1 : s) && !p.possessive && !toks[p.end - 1]!.comma && namesPeople(p.text));
    if (noun) {
      let [j, has] = [e, false];
      for (let n = 0; n < 4 && plain(toks[j]) && (LIGHT.has(toks[j]!.word) || HAS.has(toks[j]!.word)) && !toks[j - 1]!.comma; n++, j++) has ||= HAS.has(toks[j]!.word);
      const verb = toks[j]?.kind && !toks[j - 1]!.comma ? phraseAt(toks, j) : undefined;
      const [kn, kv] = [toKind(noun.text), verb ? toKind(verb.text) : undefined];
      if (verb ? !helped && !!kn && !!kv && kn.type === kv.type && String(kn.kinds) === String(kv.kinds) && !namesPeople(verb.text) : has) {
        steps.push(noun.text);
        e = verb ? verb.end : j;
        if (verb && plain(toks[e]) && PREPOSITIONS.has(toks[e]!.word)) e++;
        // "..., adopted ones too", "..., step or adopted": the same kind after the comma
        // says more about those people, as it does straight after the noun.
        let k = e;
        for (let n = 0; n < 2 && toks[e - 1]!.comma && plain(toks[k]) && !toks[k]!.comma; n++) k++;
        const more = toks[e - 1]!.comma && toks[k]?.kind ? toKind(phraseAt(toks, k).text) : undefined;
        if (more && kn && more.type === kn.type && String(more.kinds) === String(kn.kinds)) e = phraseAt(toks, k).end;
        s = noun.start;
        while (s > 0 && ARTICLES.has(toks[s - 1]!.word)) s--;
        continue;
      }
    }
    // "the people Bree has been married to": a person word before the thing, and after
    // it the kind word said of it.
    const before = head(s, false);
    if (before >= 0 && !toks[e - 1]!.comma) {
      let j = e;
      for (let n = 0; n < 5 && plain(toks[j]) && LIGHT.has(toks[j]!.word) && !toks[j]!.comma; n++) j++;
      // "someone Bree counts as a friend", "anyone she regarded as an enemy": a phrase of
      // belonging says the kind word after it of the person word.
      const as = phraseOf(NO_TOPIC.there, toks.map((t) => (plain(t) ? t.word : "")), j);
      if (as && toks[j + as - 1]!.word === "as") for (j += as; plain(toks[j]) && ARTICLES.has(toks[j]!.word); ) j++;
      if (toks[j]?.kind) {
        const p = phraseAt(toks, j);
        // "anyone Bree was the boss of", "whoever they were a mother to": the role is
        // said of the thing itself, and the clause ends on its preposition, so the
        // person word stands for the other end.
        const then = toks[p.end + 1];
        const own = namesPeople(p.text) && toks.slice(e, j).some((t) => BE.has(t.word)) && plain(toks[p.end]) && ["of", "to", "for"].includes(toks[p.end]!.word)
          && (!then || toks[p.end]!.comma || toks[p.end]!.breaks || (plain(then) && !ARTICLES.has(then.word) && !HEADS.has(then.word) && !DEMONSTRATIVES.has(then.word) && !THEY.has(then.word) && !PRONOUNS.has(then.word)));
        steps.push((own ? otherEnd(p.text) : undefined) ?? sided(toks, p.text, { start: s, end: e }, j));
        e = p.end;
        if (plain(toks[e]) && (PREPOSITIONS.has(toks[e]!.word) || (own && toks[e]!.word === "of"))) e++;
        s = before;
        continue;
      }
    }
    // "one of Bree's kids", "any of them": some of the people is still the people, and
    // what is said of the one is said of them ("whoever dated one of Bree's kids").
    if (s >= 2 && plain(toks[s - 1]) && toks[s - 1]!.word === "of" && plain(toks[s - 2]) && QUANTIFIERS.has(toks[s - 2]!.word) && !toks[s - 2]!.comma) {
      s -= 2;
      continue;
    }
    // "someone on Bree's staff", "anyone among her kids": a person word joined to the
    // people reached by "on" or "among" is one of them.
    if (steps.length && s >= 2 && plain(toks[s - 1]) && ["on", "among", "amongst"].includes(toks[s - 1]!.word) && plain(toks[s - 2]) && SOMEONE.has(toks[s - 2]!.word) && !toks[s - 2]!.comma) {
      s -= 2;
      continue;
    }
    if (clauseBefore()) continue;
    // "the enemies of ...": the one step that ends just before "of" ("the ex husbands of",
    // not "married friends of").
    let j = s - 1;
    while (j >= 0 && ARTICLES.has(toks[j]!.word)) j--;
    const owned = toks[j]?.word === "of" ? phrases.find((p) => p.end === j) : undefined;
    if (owned && !owned.possessive) {
      steps.push(owned.text);
      s = owned.start;
      // "those who were foes of Bree": the person word the step belongs to.
      const owner = head(s, true);
      if (owner >= 0 && !subject(owned, owner)) s = owner;
      // "anyone that a child of Bree dated": the article is part of what the step names,
      // so a person word before it can take the clause after.
      else while (s > 0 && plain(toks[s - 1]) && ARTICLES.has(toks[s - 1]!.word) && !toks[s - 1]!.comma) s--;
      continue;
    }
    break;
  }
  const used = new Set<number>();
  for (let k = s; k < e; k++) used.add(k);
  return { steps, used };
}

/** The words that deny what a verb says. */
const DENIES = new Set(["not", "never"]);

/** Are the unnamed people at `j` counted: "more people", "the most people"? Not "nobody":
 *  "nobody worked for more people than which character" says of nobody what it asks of
 *  the character. */
const counted = (ws: string[], j: number): boolean => {
  const w = ws[j - 1] ?? "";
  return ["most", "fewest"].includes(w) || BIGGER.has(w) || SMALLER.has(w) || BIGGEST.has(w) || SMALLEST.has(w);
};

/** A kind word that is a verb names one end of a directed record by where it stands:
 *  before what it is said of ("who killed Bree's husband": killed by), or after ("who
 *  did Bree's husband kill": victims). With nothing it is said of, the subject acts
 *  ("who killed the most people": victims). */
function sided(toks: Tok[], text: string, of?: { start: number; end: number }, from = 0): string {
  const ws = toks.map((t) => (t.inMention ? "" : t.word));
  // With no one spoken of, "who did the most people work for" has its own subject, the
  // people counted, so the one asked about is at the other end.
  const others = (k: number) => {
    const j = subjectBefore(ws, k);
    return j >= 0 && counted(ws, j);
  };
  const end = phraseEnd(ws, text, from, from + 8, (k) => (of ? of.end <= k && subjectBefore(ws, k) < of.end : others(k) ? false : undefined));
  if (end) return end;
  const act = actAt(ws, text, from);
  if (!act) return text;
  const at = act.at;
  const by = toks[act.end]?.word === "by";
  if (!of) return act.ends[by || (mayBePassive(toks[at]!.word) && PASSIVE.has(toks[at - 1]?.word ?? "")) || others(at) ? 1 : 0]!;
  // "anyone employing them", "did nobody kill": an unnamed person straight before the
  // verb, after what is spoken of, is the verb's subject, and what is spoken of is acted
  // on. In the passive that person is the one acted on: "by which of them was no one
  // employed", "was nobody employed by".
  const someone = subjectBefore(ws, at);
  if (someone >= of.end) {
    const be = ws[someone - 1] === "no" ? someone - 2 : someone - 1;
    const passive = by || (mayBePassive(ws[at]!) && (PASSIVE.has(ws[at - 1] ?? "") || PASSIVE.has(ws[be] ?? "")));
    return act.ends[passive ? 0 : 1]!;
  }
  const before = of.end <= at;
  // A participle that is not in -ed is a passive where "be" stands straight before it,
  // or straight before what it is said of with the verb straight after: "were slain",
  // "were the villains slain". Not "is Paul killing".
  const strict = mayBePassive(toks[at]!.word) && !PERFECT.has(toks[at - 1]?.word ?? "") && (PASSIVE.has(toks[at - 1]?.word ?? "") || (PASSIVE.has(toks[of.start - 1]?.word ?? "") && of.end === at));
  const passive = by || strict || (toks[at]!.word.endsWith("ed") && !PERFECT.has(toks[at - 1]?.word ?? "") && (PASSIVE.has(toks[of.start - 1]?.word ?? "") || toks.slice(of.end, at).some((t) => PASSIVE.has(t.word))));
  return act.ends[(before ? !passive : by) ? 0 : 1]!;
}

/** Does the question say this role of the thing itself, and so ask for the other end of
 *  it? "who has Bree as a mother" (Bree is the mother: her children), "which of them is a
 *  parent to anyone", "who is nobody's boss". The frames:
 *    - "as" or "for" straight after the thing: "who has Bree as their boss", "who has
 *      Bree for a boss"; and "on" with an owner word: "who has Bree on their payroll";
 *    - an unnamed person's possessive before the role ("nobody's parent"), and "whose"
 *      before it with the thing after: "whose boss is Bree";
 *    - "to" or "for" and an unnamed person after the role: "a mother to anyone", "a
 *      parent to more people";
 *    - the thing, "is", the role, and then "of", "to" or "for" with the one asked about:
 *      "Bree is the mother of which characters", "has been an employee of whom", "is
 *      Bree the boss of anyone", and "who is Bree the mother of", where the one asked
 *      about came first.
 *  "the boss of Bree" is none of them: there the role is said of someone else. */
function ownRole(toks: Tok[], p: Phrase, of?: { start: number; end: number }): boolean {
  if (!namesPeople(p.text)) return false;
  const plain = (t: Tok | undefined): t is Tok => !!t && !t.inMention && !t.kind;
  const unnamed = (t: Tok | undefined) => plain(t) && SOMEONE.has(t.word);
  const light = (t: Tok) => plain(t) && (LIGHT.has(t.word) || ARTICLES.has(t.word));
  let j = p.start - 1;
  while (j >= 0 && ARTICLES.has(toks[j]!.word)) j--;
  // "has Bree as a boss", "has Bree for a boss", and with an owner word "has Bree on
  // their payroll": the thing, and straight after it what it is to the one asked about.
  if (j >= 0 && plain(toks[j]) && (["as", "for"].includes(toks[j]!.word) || (toks[j]!.word === "on" && OWNERS.has(toks[j + 1]?.word ?? ""))) && of?.end === j) return true;
  if (unnamed(toks[j]) && toks[j]!.possessive) return true;
  // "Bree is whose boss": the thing, "is", and "whose" before the role, with no one after.
  // Not "the villains whose boss ...": straight after the thing "whose" is the thing's own.
  if (plain(toks[j]) && toks[j]!.word === "whose" && of && of.end < j && !toks[of.end - 1]!.possessive && toks.slice(of.end, j).every(light) && !toks.slice(p.end).some((t) => t.kind || t.inMention)) return true;
  if (plain(toks[j]) && toks[j]!.word === "whose" && of && of.start >= p.end && toks.slice(p.end, of.start).every(light) && !toks.slice(of.end).some((t) => t.kind || t.inMention)) return true;
  let k = p.end;
  const after = toks[k]?.word ?? "";
  // "Bree is the mother": the thing, and nothing but "is" and an article before the role.
  // Not of a possessive: "Bree's kids for season 3" says whose the kids are.
  // "was not the boss of anyone", "is never a parent to anyone": that it is denied changes
  // nothing about whose role it is.
  const is = !!of && of.end <= p.start && !toks[of.end - 1]!.possessive && toks.slice(of.end, p.start).every((t) => light(t) || (plain(t) && DENIES.has(t.word)));
  // "to how many people is Bree a boss", "of whom is Bree the mother": the preposition
  // has gone to the front with the word that asks, and the clause ends on the role.
  const fronted = toks.findIndex((t, i) => plain(t) && ["to", "of", "for"].includes(t.word) && (i === 0 || toks[i - 1]!.breaks) && plain(toks[i + 1]) && QUESTION_WORDS.has(toks[i + 1]!.word));
  if (is && fronted >= 0 && fronted < of!.start && !toks.slice(p.end).some((t) => t.kind || t.inMention)) return true;
  if (!["to", "for", "of"].includes(after)) return false;
  // "who is Bree the mother of": the clause ends there, but for what a season phrase
  // leaves behind when it is taken out ("... the mother of in season 3").
  const rest = toks[k]!.breaks ? [] : toks.slice(k + 1, toks.findIndex((t, i) => i > k && t.breaks) + 1 || toks.length);
  if (is && rest.every((t) => !t.word || (plain(t) && ["in", "during", "on", "at"].includes(t.word)))) return true;
  let counted = false;
  for (k++; k < toks.length && plain(toks[k]); k++) {
    const w = toks[k]!.word;
    const size = ["most", "fewest"].includes(w) || BIGGER.has(w) || SMALLER.has(w) || BIGGEST.has(w) || SMALLEST.has(w);
    if (!size && !ARTICLES.has(w) && !QUANTIFIERS.has(w) && !["single", "which", "what", "how"].includes(w) && !(counted && (NUMBER.has(w) || w === "of"))) break;
    counted ||= size;
  }
  // "who was the boss of the most people", "the employer of the greatest number of
  // people": with no one named, the role is said of the one asked about.
  if (!of && counted && unnamed(toks[k])) return true;
  const whom = plain(toks[k]) && ["who", "whom"].includes(toks[k]!.word);
  // "a parent to anyone Bree dated", "mother to someone who worked for Bree": the unnamed
  // person is the head of the clause that holds the thing, so the role is said of the
  // one asked about, and is a step from those people like "the parents of anyone ...".
  const head = !!of && k < of.end && toks.slice(k + 1, Math.max(of.start, k + 1)).every((t) => plain(t) && (RELATIVE.has(t.word) || LIGHT.has(t.word) || ARTICLES.has(t.word)));
  if (head && !is) return false;
  // "the boss of the people ..." is a step of a chain unless the thing is said to be it.
  return after === "of" ? is && (unnamed(toks[k]) || whom) : unnamed(toks[k]) || (is && whom);
}

/** What a question about one named person asks for when it says a role of that person:
 *  the other end of the role. "Bree is the mother of whom" asks for her children, and
 *  so does "who has Bree as their mother". Where the kind has no sides ("the wife of
 *  whom") it is the kind itself, her spouses; the whole is undefined where the question
 *  says no role of the person, or more than one kind. */
function otherEndAsked(toks: Tok[], m: { start: number; end: number }): { kind: string | undefined } | undefined {
  const said = asked(toks, phrasesOf(toks));
  // "whose wife has Bree been": a role of a kind that has no sides, said of the person
  // named, needs no telling apart. Whoever has that kind with her is at its other end.
  const sideless = (text: string): string | undefined => {
    const k = toKind(text);
    return k?.role && !k.side && k.kinds?.length === 1 ? k.kinds[0] : undefined;
  };
  if (said.length === 1) return ownRole(toks, said[0]!, m) ? { kind: otherEnd(said[0]!.text) ?? sideless(said[0]!.text) } : undefined;
  // "how many kids is Bree a mother to": the role, and the people at its other end said
  // as well. They are what is asked for, in the words the question has for them.
  if (said.length !== 2) return undefined;
  for (const [role, others] of [[said[1]!, said[0]!], [said[0]!, said[1]!]]) {
    const other = ownRole(toks, role!, m) ? otherEnd(role!.text) : undefined;
    const [ko, ks] = [other ? toKind(other) : undefined, toKind(others!.text)];
    if (ko && ks && ko.type === ks.type && String(ko.kinds) === String(ks.kinds) && ko.side === ks.side) return { kind: others!.text };
  }
  return undefined;
}

/** Words that set a phrase apart from the one before it as something further. */
const FURTHER = new Set(["other", "also", "else", "too"]);

/** Does the phrase at `b` say again what the phrase at `a`, just before it, said? "victims
 *  killed", "ex-spouses divorce", "employees staff": the same kind twice. It does not when
 *  it names another end of the kind ("victims' killers", "parents children"), or is set
 *  apart by a possessive, "of", "other" or "also" ("spouse, other marriages"). */
function restates(toks: Tok[], a: { text: string; end: number; possessive: boolean }, b: { text: string; start: number }): boolean {
  const [ka, kb] = [toKind(a.text), toKind(b.text)];
  if (!ka || !kb || ka.type !== kb.type || String(ka.kinds) !== String(kb.kinds) || ka.must !== kb.must) return false;
  if (a.possessive || toks.slice(a.end, b.start).some((t) => t.word === "of" || FURTHER.has(t.word))) return false;
  // The same word twice is not said twice to mean it once: "spouses spouses" are the
  // spouses of the spouses.
  const again = words(a.text).map(stem).join(" ") === words(b.text).map(stem).join(" ");
  return !again && (ka.label === kb.label || !namesPeople(b.text));
}

/** Are these two words for the two halves of one role: the same kind and the same end
 *  of it, each a role of its own ("husband" and "wife", "mother" and "father")? */
function halves(a: string, b: string): boolean {
  const [ka, kb] = [toKind(a), toKind(b)];
  return !!ka?.role && !!kb?.role && ka.role.label !== kb.role.label && ka.type === kb.type && String(ka.kinds) === String(kb.kinds) && ka.side === kb.side && ka.must === kb.must;
}

/** A name and then kind phrases with no verb to make a sentence of them: "tom scavo
 *  spouse children", "edie britt spouses killed who". The phrases are steps in order. */
function bareRun(toks: Tok[], m: Thing): string[] {
  if (m.start !== 0 || m.possessive || toks.some((t) => !t.inMention && AUXILIARY.has(t.word))) return [];
  const kept: Phrase[] = [];
  for (const p of phrasesOf(toks)) {
    const last = kept[kept.length - 1];
    if (p.start < m.end || (last && restates(toks, last, p))) continue;
    // "husbands wives", "mom dad": the two halves of one role side by side are that role
    // said for either, with the "or" left out. Not "husbands' wives".
    if (last && !last.possessive && last.end === p.start && halves(last.text, p.text)) kept[kept.length - 1] = { ...last, text: `${last.text} or ${p.text}`, end: p.end };
    else kept.push(p);
  }
  return kept.map((p) => sided(toks, p.text, { start: 0, end: p.start }, p.start));
}

/** The kind asked about one person: the first kind word, or the whole of a list of
 *  them ("her sons or daughters").
 *
 *  A question can hold several kind phrases that no rule made a chain of. They are one
 *  kind when they say the same thing ("victims ... killed"); when one is the whole type
 *  and the rest are kinds of it, given as examples ("work ties: bosses, coworkers ...");
 *  when one only narrows another ("married ... husband"); and when one is the other
 *  ended ("divorced ... spouses"). Otherwise they are passed together, and the tool
 *  says whether one filter holds them or it could not tell what was asked. */
function kindSaid(r: Reading): string | undefined {
  const toks = tokens(r);
  const all = phrasesOf(toks);
  const phrases = asked(toks, all);
  // "mother-in-law", "brother in law": one kind however it is written, so it is found in
  // the text and not in the words. It counts where the question says it: not in the
  // scene before the question opens, and not as an example of another kind ("family,
  // including in-laws").
  if (r.kind === "in-law") {
    const { at, sure } = opening(toks);
    const from = sure && all.some((p) => p.start > at) ? at : 0;
    const said = toks.slice(from).map((t) => (!t.kind && !t.inMention && toKind(t.core) ? "" : t.core)).join(" ");
    if (new RegExp(IN_LAW.source, "i").test(said)) return r.kind;
  }
  const first = phrases[0];
  // "bosses, staff or coworkers": a list no one filter holds is still kinds of one type
  // when each of them is.
  const listed = (text: string): ReturnType<typeof toKind> => {
    const each = text.split(" or ").map((k) => toKind(k));
    const [one] = each;
    return each.length > 1 && one && each.every((k) => !!k?.kinds && k.type === one.type) ? { ...one, label: text, kinds: [...new Set(each.flatMap((k) => k!.kinds!))] } : undefined;
  };
  const read = phrases.map((p) => ({ text: p.text, kind: toKind(p.text) ?? listed(p.text) }));
  const distinct = read.filter((x, i) => read.findIndex((o) => o.kind?.label === x.kind?.label) === i);
  if (distinct.length > 1) {
    const all = distinct.map((x) => x.text).join(", ");
    if (distinct.some((x) => !x.kind)) return all;
    const kinds = distinct as { text: string; kind: NonNullable<ReturnType<typeof toKind>> }[];
    // The whole type and then kinds of it is the whole type, the kinds being examples
    // ("work ties, such as bosses or doctors"); after one kind of it, the word for the
    // whole type adds nothing ("how many colleagues did she work with").
    const whole = kinds.find((x) => !x.kind.kinds);
    if (whole && kinds.some((x) => x.kind.type !== whole.kind.type)) return all;
    // A list of several kinds of it gives examples wherever it stands ("bosses, coworkers,
    // teachers: everyone she knew professionally").
    if (whole) return kinds.length === 2 && kinds[1] === whole && toKind(kinds[0]!.text) ? kinds[0]!.text : whole.text;
    const [a, b] = kinds;
    if (kinds.length > 2) return all;
    const ended = (x: typeof a, y: typeof a) => x!.kind.kinds!.every((k) => y!.kind.kinds!.some((earlier) => formerOf(earlier).includes(k)));
    if (ended(a, b)) return a!.text;
    if (ended(b, a)) return b!.text;
    // "married ... husband": the same kind, one of them saying which end or which role.
    const same = String(a!.kind.kinds) === String(b!.kind.kinds) && String(a!.kind.must) === String(b!.kind.must);
    const plain = (x: typeof a) => !x!.kind.side && !x!.kind.role;
    if (same && plain(a) !== plain(b)) return plain(a) ? b!.text : a!.text;
    return all;
  }
  // A list, or a phrase of the schema ("went out with"), is passed whole.
  if (first && (first.listed || toks[first.start]!.joins)) return first.text;
  // With the scene left out, the kind is the first one the question itself says. So is
  // a word that does not say which kind alone ("partners"): the tool says what it could be.
  // And where the first kind word typed only describes the one asked ("worked alongside
  // as colleagues").
  const other = !!first && !!r.kind && stem(words(first.text)[0] ?? "") !== stem(r.kind);
  return first && (phrases.length < all.length || !toKind(first.text) || other) ? first.text : r.kind;
}

function formCall(kg: KnowledgeGraph, r: Reading): ToolCall | undefined {
  const toks = tokens(r);
  const cue = cueOf(toks, r.people);
  const call = (start: string | undefined, steps: string[], show?: Cue): ToolCall => ({
    name: "follow_relationships",
    arguments: {
      ...(start ? { start } : {}),
      ...(steps.length ? { steps: steps.join(", ") } : {}),
      ...(show ? { show } : {}),
      ...(r.season !== undefined ? { seasons: r.season } : {}),
      // The ranking runs from most to fewest, so the fewest are at its end: list all of it.
      ...(cue?.fewest ? { limit: "all" } : {}),
    },
  });
  const phrases = phrasesOf(toks);
  /** Is the kind word at `k` joined to a step of the chain by "or", "and" or a comma,
   *  without being of its type ("his friends or enemies")? Then it is not a step after it.
   *  (One of the same type is part of the step: see phraseAt.) */
  const alternative = (used: Set<number>, k: number): boolean => {
    let j = k - 1;
    if (j >= 0 && ["or", "and"].includes(toks[j]!.word)) j--;
    else if (!toks[j]?.comma) return false;
    return j >= 0 && toks[j]!.kind && used.has(j);
  };
  /** The first kind phrase not already part of a chain, as a step; with `lo` and `hi`,
   *  the first that lies between them. */
  const looseAt = (used: Set<number>, of?: { start: number; end: number }, lo = 0, hi = toks.length): { step: string; start: number; end: number } | undefined => {
    const p = phrases.find((x) => x.end > lo && x.start < hi && !used.has(x.start) && !alternative(used, x.start));
    // "a parent to more people", "who is Bree the boss of": the role of the one it is
    // said of, which asks for the other end.
    return p && { step: (ownRole(toks, p, of) ? otherEnd(p.text) : undefined) ?? sided(toks, p.text, of, p.start), start: p.start, end: p.end };
  };
  const loose = (used: Set<number>, of?: { start: number; end: number }) => looseAt(used, of)?.step;

  /** Where the clause that holds the word at `i` starts. */
  const clauseStart = (i: number): number => {
    while (i > 0 && !toks[i - 1]!.breaks) i--;
    return i;
  };
  /** Is the kind word at `said` one person the people before it are said to have: "Bree
   *  had a husband", "Mike once had a boss"? Not what they are ("Gaby is a mom"). */
  const hadOne = (said: { start: number }, from: number): boolean => {
    const between = toks.slice(from, said.start);
    return between.length >= 2 && between.every((t) => !t.kind && !t.inMention && !t.comma && !t.breaks && (["has", "have", "had", "a", "an", "once", "also"].includes(t.word)))
      && between.some((t) => ["has", "have", "had"].includes(t.word)) && ["a", "an"].includes(between[between.length - 1]!.word);
  };
  /** Do two kind words ask for the same people ("worked for" and "bosses", "kids" and
   *  "children")? */
  const samePeople = (a: string, b: string): boolean => {
    const [ka, kb] = [toKind(a), toKind(b)];
    return !!ka && !!kb && ka.type === kb.type && String(ka.kinds) === String(kb.kinds) && ka.side === kb.side && String(ka.must) === String(kb.must);
  };
  /** May a kind word said with a demonstrative stand for the people a step reached? When
   *  it asks for the same people ("had bosses ... those bosses"); when it takes its kind
   *  from what was said ("had affairs ... those partners"); and when it names the whole
   *  type the step is a kind of ("had affairs ... those lovers"). */
  const refersTo = (step: string, ref: string): boolean => {
    if (samePeople(step, ref) || (takesKindBefore(ref) && toKind(ref) === undefined)) return true;
    const [ks, kr] = [toKind(step), toKind(ref)];
    return !!ks && !!kr && ks.type === kr.type && !kr.kinds && !!ks.kinds;
  };
  /** The words from `from` on that stand for the people the steps so far have reached:
   *  "they", "them", "their"; "those people"; and a kind word said again, "those bosses",
   *  "that killer", which has to be the kind of the step before it. */
  /** "the dates' parents", "those dates' bosses": a plural in the possessive names people
   *  even where the word could be a verb. */
  const owners = (p: Phrase): boolean => p.possessive && /[^s]s$/.test(words(p.text).pop() ?? "");
  const references = (from: number): { thing: Thing; kind?: string; definite?: boolean; did?: boolean; one?: string }[] => {
    const out: { thing: Thing; kind?: string; definite?: boolean; did?: boolean; one?: string }[] = [];
    for (let i = from; i < toks.length; i++) {
      const [t, next] = [toks[i]!, toks[i + 1]];
      if (t.kind || t.inMention) continue;
      if (THEY.has(t.word)) out.push({ thing: { start: i, end: i + 1, possessive: THEY.get(t.word)! } });
      // "Bree's husband, who killed him": a pronoun for one person may stand for the one
      // a step reached. Whether it does is for the step to say (see stepsOf).
      const one = PRONOUNS.get(t.word);
      if (one) out.push({ thing: { start: i, end: i + 1, possessive: one !== "person", either: one === "either" }, one: t.word });
      // "the bosses' kids", "the bosses were friends with": the article, where the kind
      // word is the one the step before it was taken by.
      const the = t.word === "the" && next?.kind ? phrases.find((p) => p.start === i + 1) : undefined;
      // Not where someone else's follows ("the children those parents have"): those are
      // further people.
      const further = toks[the?.end ?? 0];
      if (the && (namesPeople(the.text) || owners(the)) && !(further && (further.inMention || (!further.kind && (DEMONSTRATIVES.has(further.word) || THEY.has(further.word) || PRONOUNS.has(further.word))))))
        out.push({ thing: { start: i, end: the.end, possessive: the.possessive }, kind: the.text, definite: true });
      // "the people they married", "the ones they work for": a word for people and what
      // "they" did, where that is the step just taken, are the people it reached.
      if ((t.word === "the" || DEMONSTRATIVES.has(t.word)) && next && !next.kind && !next.inMention && HEADS.has(next.word)) {
        const k = RELATIVE.has(toks[i + 2]?.word ?? "") && !toks[i + 2]!.kind ? i + 3 : i + 2;
        const did = toks[k]?.word === "they" && !toks[k]!.kind ? phrases.find((p) => p.start === k + 1) : undefined;
        if (did) out.push({ thing: { start: i, end: did.end, possessive: false }, kind: did.text, definite: true, did: true });
      }
      // "anyone in that lot", "any of those", "somebody on that list": after a word for
      // some of a group and its preposition, a demonstrative points back at the people
      // so far, whatever noun it has.
      const [some, part] = [toks[i - 2], toks[i - 1]];
      const someOf = !!some && !!part && !some.kind && !some.inMention && (QUANTIFIERS.has(some.word) || PERSON_WORDS.has(some.word)) && SOME_OF.has(part.word);
      if (DEMONSTRATIVES.has(t.word) && someOf) {
        const noun = !t.breaks && !!next && !next.inMention;
        // "any of those" alone; "that lot" with a noun that is no kind word and no word
        // for people, which are read below.
        if (!noun) out.push({ thing: { start: i, end: i + 1, possessive: false } });
        else if (!next!.kind && !HEADS.has(next!.word)) out.push({ thing: { start: i, end: i + 2, possessive: false } });
        if (!noun || (!next!.kind && !HEADS.has(next!.word))) continue;
      }
      if (!DEMONSTRATIVES.has(t.word) || !next || next.inMention) continue;
      // "those people", "that someone", "those same guys", "those other people": a noun
      // for people.
      const noun = !next.kind && OF_THOSE.has(next.word) ? i + 2 : i + 1;
      if (toks[noun] && !toks[noun]!.kind && !toks[noun]!.inMention && (HEADS.has(toks[noun]!.word) || TOGETHER.has(toks[noun]!.word))) out.push({ thing: { start: i, end: noun + 1, possessive: toks[noun]!.possessive } });
      const said = toks[noun]?.kind ? phrases.find((p) => p.start === noun) : undefined;
      if (said && (namesPeople(said.text) || owners(said))) out.push({ thing: { start: i, end: said.end, possessive: said.possessive }, kind: said.text });
    }
    return out;
  };
  /** The steps asked of one person, in order. They hang on the person where the question
   *  picks them up: the name, the name said again, or a pronoun ("his kids", "whoever
   *  killed her"). A kind word outside that is one more step ("who killed Bree's
   *  husband"), and each word that stands for the people reached so far carries the
   *  chain on ("... had bosses, so who did those bosses work for", "their parents"; and
   *  "him", "her" or "he" after a step that names one person: "Bree's husband, who killed
   *  him"). What
   *  comes before the word that opens the question ("I lose track of this family, so who
   *  ...") sets the scene and is not a step. */
  let noOtherEnd = false;
  const stepsOf = (mentions: Mention[]): string[] => {
    const things: (Thing & { name: boolean })[] = mentions.map((m) => ({ start: m.start, end: m.end, possessive: m.possessive, name: true }));
    // A pronoun stands for someone already named. When the question is put to the name
    // itself ("who is Bree married to, her husband I mean"), a pronoun in a later clause
    // adds to that and does not pick the person up again.
    const named = mentions[0]!.start;
    const put = toks.some((t, i) => i < named && !t.kind && !t.inMention && QUESTION_WORDS.has(t.word) && clauseStart(i) === clauseStart(named));
    toks.forEach((t, i) => {
      const p = !t.kind && !t.inMention && i > named && !(put && clauseStart(i) > named) ? PRONOUNS.get(t.word) : undefined;
      if (p) things.push({ start: i, end: i + 1, possessive: p !== "person", either: p === "either", name: false });
    });
    things.sort((a, b) => a.start - b.start);
    let chain = chainAt(toks, things[0]!);
    let from = things[0]!;
    // "Bree's husband ... his mother": after a step that names a kind of person, a
    // pronoun may mean that person, so the reading stays with the name. A pronoun for
    // one person does not mean several ("Bree's kids ... her husband").
    const meant = (last: string | undefined) => last !== undefined && !!toKind(last)?.kinds && namesPeople(last) && !several(last);
    // The pronoun has to agree with the kind word: "Bree's husband ... her mother" is
    // Bree's mother.
    const stands = (last: string | undefined, pronoun: { start: number }) => meant(last) && agrees(last!, toks[pronoun.start]!.word);
    // "Bree had a husband. Whose son is he?": one person the name is said to have, in an
    // earlier clause, is who a pronoun in a later one means, as after "Bree's husband".
    // Not where the pronoun's own step asks for the same people ("Mike has had a boss
    // here and there, so who are his employers"): that says again what was asked.
    const scene = (c: { steps: string[]; used: Set<number> }, pronoun: { start: number }): boolean => {
      const [end, clause] = [Math.max(...chain.used) + 1, clauseStart(pronoun.start)];
      const said = clause > end ? looseAt(new Set([...chain.used, ...c.used]), { start: Math.min(...chain.used), end }, end, clause) : undefined;
      return !!said && hadOne(said, end) && stands(said.step, pronoun) && !samePeople(said.step, c.steps[0]!);
    };
    for (const thing of things.slice(1)) {
      const c = chainAt(toks, thing);
      if (c.steps.length && (thing.name || !(stands(chain.steps[chain.steps.length - 1], thing) || scene(c, thing)))) [chain, from] = [c, thing];
    }
    // "I can never keep Bree's weddings straight, so how many people has she married": a
    // possessive on the name before the question opens sets the scene when a pronoun
    // picks the person up again after it, and the question is asked of the pronoun.
    const open = opening(toks);
    const again = things.find((t) => !t.name && t.start > open.at);
    if (open.sure && again && from.possessive && chain.steps.length && Math.max(...chain.used) < open.at && !meant(chain.steps[chain.steps.length - 1])) chain = chainAt(toks, again);
    const steps = [...chain.steps];
    const used = new Set(chain.used);
    const opens = open.at;
    // "whose kids did Bree work for", "who has a parent who dated Bree": the kind is said
    // of the one asked about, so the question asks for its other end from the people the
    // rest of it reaches (the parents of Bree's bosses, the children of those she dated).
    const whose = ((): Phrase | undefined => {
      if (opens < 0) return undefined;
      let k = opens + 1;
      if (toks[opens]!.word !== "whose") {
        while (k < named && !toks[k]!.kind && !toks[k]!.inMention && (SPOKEN_OF.has(toks[k]!.word) || toks[k]!.word === "else" || toks[k]!.word === "other")) k++;
        if (!["has", "have", "had"].includes(toks[k]?.word ?? "") || !["a", "an"].includes(toks[k + 1]?.word ?? "")) return undefined;
        k += 2;
      }
      const p = phrases.find((x) => x.start === k);
      if (!p || p.end > named || p.possessive || inflected(p.text) || used.has(p.start)) return undefined;
      const then = toks[p.end];
      return toks[opens]!.word === "whose" || (!!then && !then.kind && !then.inMention && RELATIVE.has(then.word)) ? p : undefined;
    })();
    if (whose) used.add(whose.start);
    const asksFor = (found: string[]): string[] => {
      if (!whose) return found;
      const other = found.length ? otherEnd(whose.text) : undefined;
      // "whose wife did Tom work for": the graph does not say who the husband is, so the
      // question cannot be answered, and answering it as "who did Tom work for" would be wrong.
      if (found.length && !other) noOtherEnd = true;
      return other ? [...found, other] : [];
    };
    let lo = opens >= 0 && opens < Math.min(...chain.used) ? opens : 0;
    // "her work life: bosses, staff, coworkers", "the bosses and coworkers in her work
    // life": a list of kinds that name people, set off by punctuation from the word
    // for the whole type they are kinds of or said to be in it, spells that word out
    // and is no step from it, at the end of the chain or before "they".
    const spellsOut = (list: { step: string; start: number; end: number } | undefined, spanStart: number): boolean => {
      const whole = toKind(steps[steps.length - 1] ?? "");
      const within = (a: number, b: number) => a < b && toks[b - 1]!.word === "in" && toks.slice(a, b - 1).every((t) => !t.kind && !t.inMention && ["is", "are", "was", "were"].includes(t.word));
      const kinds = list?.step.split(" or ") ?? [];
      const apart = !!list && ((list.start > 0 && (toks[list.start - 1]!.comma || toks[list.start - 1]!.breaks)) || within(list.end, spanStart));
      return !!whole && !whole.kinds && kinds.length > 1 && apart && namesPeople(list!.step) && kinds.every((k) => toKind(k)?.type === whole.type);
    };
    for (;;) {
      const span = { start: Math.min(...chain.used), end: Math.max(...chain.used) + 1 };
      let next: { chain: { steps: string[]; used: Set<number> }; before?: { step: string; start: number; end: number } } | undefined;
      for (const ref of references(span.end)) {
        const c = chainAt(toks, ref.thing);
        const starts = Math.min(...c.used);
        // A kind word between the two is a step of its own: before the clause of the
        // reference when that is a later clause, else before the reference.
        // "her dates, who killed them": a verb after the word that asks has the
        // reference for its object, and is read with it.
        const asks = toks.findIndex((t, k) => k >= span.end && k < starts && !t.kind && !t.inMention && QUESTION_WORDS.has(t.word));
        const hi = clauseStart(starts) > span.end ? clauseStart(starts) : asks >= 0 ? asks : starts;
        const before = looseAt(new Set([...used, ...c.used]), span, Math.max(lo, span.end), hi);
        const last = steps[steps.length - 1];
        if (ref.one !== undefined) {
          // "Bree's husband, who killed him", "Bree had a husband. Who killed him?": the
          // pronoun is the one person the nearest step names, where it agrees with it;
          // else it is the person named, and no step.
          // A kind word between the two is that step only as someone the people so far
          // are said to have, and not where the verb the pronoun goes with asks for the
          // same people ("Mike had a boss. Who employed him?").
          const then = before ? c.steps[0] ?? looseAt(new Set([...used, ...c.used]), { start: starts, end: Math.max(...c.used) + 1 }, Math.max(lo, hi))?.step : undefined;
          const nearest = !before ? last : hadOne(before, span.end) && !(then && samePeople(before.step, then)) ? before.step : undefined;
          if (!stands(nearest, ref.thing)) continue;
          next = { chain: c, before };
          break;
        }
        if (ref.kind === undefined) {
          if (!before && last === undefined) continue;
          next = { chain: c, before };
          break;
        }
        // The kind word said again stands for the step just taken, or for one said
        // between the two; with "the" only for the step just taken, said the same way.
        // "the people they dated" is the step just taken only when no kind was said
        // since: "... and that someone dated other people too. Who employed the people
        // they dated?" has a step between, said of the people just reached, and the
        // words stand for the people that one reaches.
        const same = last !== undefined && samePeople(last, ref.kind) && !(ref.did && before);
        const between = !!before && (ref.definite ? samePeople(before.step, ref.kind) : refersTo(before.step, ref.kind));
        if (!same && !between && !(!ref.definite && last !== undefined && refersTo(last, ref.kind))) continue;
        next = { chain: c, before: same ? undefined : between ? before : undefined };
        break;
      }
      if (!next) {
        const last = steps.length || whose ? looseAt(used, span, lo) : undefined;
        if (last && !spellsOut(last, span.start)) steps.push(last.step);
        return asksFor(steps);
      }
      if (next.before && !spellsOut(next.before, span.start)) steps.push(next.before.step);
      chain = next.chain;
      steps.push(...chain.steps);
      chain.used.forEach((k) => used.add(k));
      // A word for those people that begins no step ("... have between them") leaves the
      // kind words of its own clause to be read as before.
      lo = Math.max(chain.steps.length || next.before ? span.end : lo, next.before?.end ?? 0, clauseStart(Math.min(...chain.used)));
    }
  };
  const names = r.people.map((m) => m.character.name).join(", ");

  if (r.people.length >= 2) {
    // Two or more people and a word that compares them.
    const used = new Set<number>();
    r.mentions.forEach((m) => { for (let k = m.start; k < m.end; k++) used.add(k); });
    if (!cue) {
      // "which exes do Bree and Rex have", "who are the kids Bree and Rex have": the
      // question asks for people of a kind, in the plural, and names two. What is
      // between the two is not people, so these are the ones both have.
      const open = opening(toks);
      // Not where one name is whose the other is ("the enemies of Ada's husband Ben").
      if (!open.sure || r.mentions.some((m) => m.possessive)) return undefined;
      let k = open.at + 1;
      if (toks[open.at]!.word === "who") while (toks[k] && !toks[k]!.kind && !toks[k]!.inMention && (["are", "were"].includes(toks[k]!.word) || ARTICLES.has(toks[k]!.word))) k++;
      else if (toks[open.at]!.word !== "which") return undefined;
      const p = phrases.find((x) => x.start === k);
      if (!p || k === open.at + 1 && toks[open.at]!.word === "who" || !namesPeople(p.text) || !several(p.text) || p.possessive || inflected(p.text)) return undefined;
      return call(names, [sided(toks, p.text, undefined, p.start)], "common");
    }
    // In a comparison the names answer "who" ("who killed more people, Bree or Susan").
    // In what they share, a verb is said of the names together ("who works for both
    // Bree and Susan"), so its side is read from where they stand.
    const together = { start: Math.min(...r.mentions.map((m) => m.start)), end: Math.max(...r.mentions.map((m) => m.end)) };
    // The kind is the one the question says, not one from the scene before it opens.
    const lo = asked(toks, phrases.filter((p) => !used.has(p.start)))[0]?.start ?? 0;
    const step = looseAt(used, cue.show === "common" ? together : undefined, lo)?.step;
    if (cue.show !== "common" && !step) return undefined;
    return call(names, step ? [step] : [], cue.show);
  }

  if (r.people.length === 1) {
    const m = r.people[0]!;
    const steps = stepsOf(r.mentions);
    if (noOtherEnd) return { name: "search_story", arguments: { text: r.content.join(" "), ...(r.season !== undefined ? { season: r.season } : {}) } };
    if (steps.length >= 2) return call(m.character.name, steps, cue?.show === "count" ? "count" : undefined);
    const run = bareRun(toks, m);
    if (run.length >= 2) return call(m.character.name, run, cue?.show === "count" ? "count" : undefined);
    // "how many people is Bree the boss of": her own role, so the other end is counted.
    const own = otherEndAsked(toks, m);
    if (own) return own.kind && cue?.show === "count" ? call(m.character.name, [own.kind], "count") : undefined;
    // "how many kids does Bree have": people, where relationships_of counts relationships.
    const kind = kindSaid(r);
    // Two kinds that nothing joined are not two steps: the other tool says it could not
    // tell what was asked.
    if (cue?.show === "count" && kind && !kind.includes(", ")) return call(m.character.name, [directed(r, m.character, kind) ?? kind], "count");
    return undefined;
  }

  // No one is named: a group, or everyone.
  const groups = new Set(kg.characters.map((c) => c.group));
  // "each other" and "than any of the others" speak of people already in the question,
  // whatever group the word "other" names.
  const pronoun = (i: number): boolean => {
    let j = i - 1;
    if (toks[j]?.word === "each") return ["other", "others"].includes(toks[i]!.word);
    while (j >= 0 && (EVERYONE.has(toks[j]!.word) || toks[j]!.word === "of")) j--;
    return toks[j]?.word === "than";
  };
  // "the kids and teens", "children or teenagers": a second word for the same group,
  // joined to the first, says it again and names no group of its own.
  const again = (i: number): boolean => {
    let j = i - 1;
    while (j >= 0 && ARTICLES.has(toks[j]!.word)) j--;
    const first = toks[j - 1];
    return j >= 1 && ["and", "or"].includes(toks[j]!.word) && !!first && !first.inMention && !!toGroup(first.core, groups) && toGroup(first.core, groups) === toGroup(toks[i]!.core, groups);
  };
  const isGroup = (t: Tok, i = toks.indexOf(t)) => !t.inMention && !t.less && !!toGroup(t.core, groups) && !pronoun(i) && !again(i);
  const opens = opensAt(toks);
  /** A describing word between an article and the group word: "the younger kids". */
  const describes = (j: number): boolean => {
    const t = toks[j];
    if (!t || t.kind || t.inMention || !ARTICLES.has(toks[j - 1]?.word ?? "")) return false;
    // "the show's villains": whose they are says only where the question is asked.
    if (t.possessive && THE_WORK.has(t.word)) return true;
    return !!t.word && !isStopword(t.word) && !QUESTION_WORDS.has(t.word) && t.word !== "most" && t.word !== "fewest";
  };
  const after = (i: number, ...ws: string[]) => {
    let j = describes(i - 1) ? i - 2 : i - 1;
    while (j >= 0 && ARTICLES.has(toks[j]!.word)) j--;
    // "the number of enemies" counts enemies, and so does "the list of enemies"; its
    // "of" does not point at a group.
    if (j >= 1 && toks[j]!.word === "of" && (NUMBER.has(toks[j - 1]!.word) || COLLECTION.has(toks[j - 1]!.word))) return false;
    return j >= 0 && ws.includes(toks[j]!.word);
  };
  // Many words name both a group and a kind ("kids", "husbands", "enemies"). One is the
  // group spoken of for sure (2) when it can be nothing else, when it is a possessive,
  // when it follows "which", or when it is what "of" or "among" points at. It may be (1)
  // when "the" stands before it ("who did the villains kill") or when it leads the
  // question ("villains with no spouse").
  const lead = toks.findIndex((t) => !ARTICLES.has(t.word) && !["some", "any"].includes(t.word) && !t.less);
  /** "more coworkers", "the most enemies", "the boss of more people": a word that is
   *  measured, or a role said of the people measured, is the kind and not the group. */
  const measures = (j: number): boolean => {
    while (ARTICLES.has(toks[j]?.word ?? "")) j++;
    const w = toks[j]?.word ?? "";
    return !toks[j]?.kind && (w === "most" || w === "fewest" || BIGGER.has(w) || SMALLER.has(w) || BIGGEST.has(w) || SMALLEST.has(w));
  };
  const measured = (i: number): boolean => (!toks[i]!.possessive && measures(i - 1) && !ARTICLES.has(toks[i - 1]!.word)) || (toks[i + 1]?.word === "of" && measures(i + 2));
  /** "which kids did the villains have", "every child a villain has": a word that is had
   *  by a group named after it is the kind, and that group the one spoken of. */
  const hadBy = (i: number): boolean => {
    let j = phrases.find((p) => p.start <= i && i < p.end)?.end ?? i + 1;
    if (AUXILIARY.has(toks[j]?.word ?? "")) j++;
    while (ARTICLES.has(toks[j]?.word ?? "")) j++;
    if (!toks[j] || !isGroup(toks[j]!, j) || toks[j]!.possessive) return false;
    for (j++; LIGHT.has(toks[j]?.word ?? "") && !HAS.has(toks[j]!.word); ) j++;
    return HAS.has(toks[j]?.word ?? "") && !toks[j + 1]?.kind;
  };
  /** "everybody a villain killed", "whoever a villain has worked for", "every child a
   *  villain has": one of the group, as the subject of a verb. */
  const acts = (i: number): boolean => {
    if (!["a", "an"].includes(toks[i - 1]?.word ?? "") || toks[i]!.comma) return false;
    let [j, has] = [i + 1, false];
    for (; j < toks.length && !toks[j]!.kind && !toks[j]!.inMention && (LIGHT.has(toks[j]!.word) || HAS.has(toks[j]!.word)) && !toks[j - 1]!.comma; j++) has ||= HAS.has(toks[j]!.word);
    return toks[j]?.kind ? !namesPeople(phraseAt(toks, j).text) : has;
  };
  /** "who had a villain as a boss", "a villain for a husband", "whose husband was a
   *  villain": one of the group, of whom a role is said. */
  const inARole = (i: number): boolean => {
    if (!["a", "an"].includes(toks[i - 1]?.word ?? "") || toks[i]!.comma) return false;
    let j = i + 2;
    while (ARTICLES.has(toks[j]?.word ?? "")) j++;
    if (["as", "for"].includes(toks[i + 1]?.word ?? "") && !toks[i + 1]!.kind && toks[j]?.kind && namesPeople(phraseAt(toks, j).text)) return true;
    const role = phrases.find((p) => p.end === i - 2);
    return !!role && ["is", "are", "was", "were", "been"].includes(toks[i - 2]?.word ?? "") && namesPeople(role.text);
  };
  const sign = (i: number): number => {
    const t = toks[i]!;
    if (!isGroup(t) || (t.kind && (measured(i) || hadBy(i)))) return 0;
    if (!t.kind || t.possessive || after(i, "which", "what", "of", "among")) return 2;
    if (acts(i) || inARole(i)) return 1;
    // "the family feuds": after an article, a word straight before one that names
    // people describes them, and is not a group of its own.
    const next = phrases.find((p) => p.start === i + 1);
    if (i > 0 && !t.comma && next && namesPeople(toks[i + 1]!.core)) return 0;
    return i === lead || ["the", "every", "each"].includes(toks[i - 1]?.word ?? "") ? 1 : 0;
  };
  const first = (from: number, to: number): number => {
    for (const sure of [2, 1]) for (let i = from; i < to; i++) if (sign(i) === sure) return i;
    return -1;
  };
  // The group is looked for where the question is asked, after the word that opens it;
  // then in "them" or "they", which with no one named stand for the group word said last
  // before them ("the show had scary villains, so which of them ..."); then in what was
  // said before the question opened ("among the villains, who ...").
  const them = toks.findIndex((t, i) => i > opens && !t.kind && !t.inMention && (t.word === "them" || t.word === "they"));
  let gi = first(opens + 1, toks.length);
  let at = gi;
  if (gi < 0 && them >= 0) {
    for (let i = them - 1; i >= 0 && gi < 0; i--) if (isGroup(toks[i]!) && !(toks[i]!.kind && measured(i))) gi = i;
    at = gi < 0 ? -1 : them;
  }
  if (gi < 0 && opens > 0) at = gi = first(0, opens);
  const group = gi < 0 ? undefined : toGroup(toks[gi]!.core, groups);
  // The group as it is spoken of: with its article, and with "one of" or "any of".
  let thing: Thing | undefined;
  if (at >= 0) {
    let s = at;
    if (describes(s - 1) && toks[s - 1]!.possessive) s--;
    // "any housewife", "some villain": one of the group, whichever.
    while (s > 0 && (ARTICLES.has(toks[s - 1]!.word) || (s === at && ["any", "some"].includes(toks[s - 1]!.word)))) s--;
    if (s >= 2 && toks[s - 1]!.word === "of" && QUANTIFIERS.has(toks[s - 2]!.word) && toks[s - 3]?.word !== "which") s -= 2;
    thing = { start: s, end: at + 1, possessive: toks[at]!.possessive };
  }
  // "the kids and the villains", "housewives or neighbors": a word for another group joined
  // to the group names two groups, and no form here asks about two.
  if (thing && ["and", "or"].includes(toks[thing.end]?.word ?? "")) {
    let j = thing.end + 1;
    while (ARTICLES.has(toks[j]?.word ?? "")) j++;
    const other = toks[j] && !toks[j]!.inMention && !toks[j]!.less && !pronoun(j) ? toGroup(toks[j]!.core, groups) : undefined;
    if (other && other !== group) return undefined;
  }
  const chain = thing ? chainAt(toks, thing) : { steps: [] as string[], used: new Set<number>() };
  const used = new Set(chain.used);
  if (gi >= 0) used.add(phrases.find((p) => p.start <= gi && gi < p.end)?.start ?? gi);
  const span = thing && { start: Math.min(...chain.used), end: Math.max(...chain.used) + 1 };
  // The kind asked about is the first said once the question has opened: what comes
  // before sets the scene. When the group stands in an earlier clause that says the same
  // kind of it ("whenever one of the villains got killed, who did the killing"), that
  // clause is where the group's end of it can be read.
  const free = phrases.filter((p) => !used.has(p.start) && !alternative(used, p.start));
  const put = free.find((p) => p.start > opens) ?? (chain.steps.length ? undefined : free[0]);
  const home = span ? clauseStart(span.start) : -1;
  const sameKind = (a: string, b: string) => {
    const [ka, kb] = [toKind(a), toKind(b)];
    return !!ka && !!kb && ka.type === kb.type && String(ka.kinds) === String(kb.kinds);
  };
  const said = (put && span && clauseStart(put.start) !== home ? free.find((p) => clauseStart(p.start) === home && sameKind(p.text, put.text)) : undefined) ?? put;
  const last = said && (ownRole(toks, said, span) ? otherEnd(said.text) : sided(toks, said.text, span, said.start));
  // A role said of the group itself that has no other end to ask for ("is anyone's wife").
  if (said && last === undefined) return undefined;
  // "whoever a villain reported to at work": after one kind of it, the word for the whole
  // type adds nothing.
  const [stepKind, saidKind] = [toKind(chain.steps[chain.steps.length - 1] ?? ""), said ? toKind(said.text) : undefined];
  const whole = !!stepKind?.kinds && !!saidKind && !saidKind.kinds && stepKind.type === saidKind.type;
  const steps = last && !whole && (cue || chain.steps.length) ? [...chain.steps, last] : chain.steps;
  const anyWord = toks.some((t) => !t.inMention && !t.kind && !!t.word && !isStopword(t.word) && toKind(t.core) === null);

  // "whose employees have the villains been", "everyone whose boss was a housewife":
  // "whose" with the kind word asks who, as "who" does.
  const who = opens >= 0 && (["who", "whom"].includes(toks[opens]!.word) || SPOKEN_OF.has(toks[opens + 1]?.word ?? "") || (toks[opens]!.word === "whose" && said?.start === opens + 1));
  const asksFor = (s: number): boolean => {
    // "which of the younger kids": one describing word may stand before the group.
    if (describes(s - 1)) s -= 2;
    while (s > 0 && ARTICLES.has(toks[s - 1]!.word)) s--;
    if (s === 0) return true;
    const [w, w1, w2] = [toks[s - 1]!.word, toks[s - 2]?.word, toks[s - 3]?.word];
    if (["which", "what", "among"].includes(w)) return true;
    if (w !== "of") return false;
    if (w1 === "one" && w2 === "which") return true;
    return s === 1 || toks[s - 2]!.breaks || ["which", "who", "whom", "out"].includes(w1!);
  };
  // "who never worked for the villains", "who did the villains kill the most": the group
  // is not the one asked about, and no form here asks about the others. The head of a
  // phrase is ("who is the villain with the most kills").
  const head = !!thing && ["with", "without", "who", "that", "whose"].includes(toks[thing.end]?.word ?? "");
  if (thing && (cue?.show === "rank" || cue?.show === "none") && opens >= 0 && QUESTION_WORDS.has(toks[opens]!.word) && at > opens && !asksFor(thing.start) && !head) return undefined;

  if (cue?.show === "rank" && (steps.length || anyWord)) return call(group, steps, "rank");
  if (cue?.show === "none" && steps.length) return call(group, steps, "none");
  if (cue?.show === "count" && group && steps.length) return call(group, steps, "count");
  // "the housewives' husbands", "the kids of the villains".
  if (!cue && group && chain.steps.length) return call(group, steps);
  if (cue || !group || !thing || !said || !last) return undefined;
  // A group and one kind said of it, with nothing else to go by. Two things make a
  // question of that: the kind word names people and stands straight after the group
  // ("villains victims", as "tom scavo spouse" of a name); or the question asks who, and
  // the group is not what it asks for ("who did the villains kill", "which people work
  // for any of the kids": not "which villains killed someone", whose answer is villains).
  const beside = thing.start === at && said.start === thing.end && namesPeople(said.text) && !toks[thing.end - 1]!.comma;
  // "the villains and the housewives": two groups side by side, neither said of the other.
  // A verb form before the group is said of it ("who employed the housewives").
  const coordinate = toks.slice(said.end, thing.start).every((t) => ["and", "or"].includes(t.word) || ARTICLES.has(t.word)) && said.end <= thing.start && namesPeople(said.text) && !inflected(said.text);
  // The same with the group first, when the word after it names a group too: "the
  // villains or the kids".
  const joins = toks.slice(thing.end, said.start);
  const coordinateAfter = thing.end <= said.start && joins.some((t) => ["and", "or"].includes(t.word)) && joins.every((t) => ["and", "or", "the", "all"].includes(t.word))
    && said.end === said.start + 1 && isGroup(toks[said.start]!, said.start) && !inflected(said.text);
  // Nor is a kind word from before the question opened, in a clause the group is not in.
  const scene = said.start < opens && clauseStart(said.start) !== home;
  // Nor one said with a reciprocal ("who worked together as coworkers"): that is said
  // of both people alike, so it asks for pairs and not for what a group has.
  const mutual = said.text.split(" ").some((_, i, ws) => phraseOf(NO_TOPIC.pairs, ws, i) > 0);
  // "the villains were killed by which characters", "neighbors dated who": the group, the
  // kind said of it, and then the word that asks, so the group is not what is asked for.
  const later = opens >= said.end && said.start >= thing.end;
  if (beside || (who && (later || !asksFor(thing.start)) && !coordinate && !coordinateAfter && !scene && !mutual)) return call(group, [last]);
  return undefined;
}

// ---- a question that names no one: what it asks to have listed ----

/** What the people of a question belong to, whatever it is: "the show's villains", "the
 *  series' leading women". */
const THE_WORK = new Set(["show", "series", "story"]);
// The short ones are left out of what a mistyped word may be read as: "snow" is not
// "show", and "store" is not "story".
declare([...THE_WORK].filter((w) => w.length > 5));

/** People at large, which a question may ask for as it asks for a group: "which
 *  characters", "everyone", "the cast", "the cast members". */
const AT_LARGE = new Set([...SPOKEN_OF, "everyone", "everybody", "anyone", "anybody", "cast", "member", "members"]);

// The lists below are phrases that name no topic, so that a question made of them and
// of a group or a kind still asks for a list. No position in the sentence tells them
// from a topic ("which kids turn up in season 3" and "which kids moved away in season
// 3" are built alike), so each is a class of phrases, listed as the class and not as
// the wordings met so far. They are whole phrases, matched word for word: "took place"
// is one and "took the kids" is not. "a|b c" is "a c" and "b c".

/** Saying only that someone is there. Verbs of appearing ("which kids show up", "turn
 *  up", "feature", "are seen") and phrases of belonging to a group ("are part of the
 *  show", "count as villains", "belong to the cast", "are considered villains", "serve
 *  as villains", "fill the villain role", "play the part of the villain"). */
const IS_THERE = [
  "show|shows|showed|showing up", "turn|turns|turned|turning up", "pop|pops|popped|popping up", "come|comes|came|coming up",
  "feature|features|featured|featuring", "figure|figures|figured|figuring in|among",
  "is|are|was|were|be|been seen|present|shown|featured|included|involved|listed",
  "part of", "member|members of", "belong|belongs|belonged|belonging to|among", "count|counts|counted|counting as|among", "number|numbers|numbered among",
  "is|are|was|were|be|been considered|classed|classified|regarded", "is|are|was|were|be|been considered|classed|classified|regarded as", "considered|classed|classified|regarded as",
  "make|makes|made|making up",
  "serve|serves|served|serving as", "act|acts|acted|acting as", "function|functions|functioned|functioning as",
  "fill|fills|filled|filling the|a", "play|plays|played|playing the|a", "role|roles", "role|part of", "group of",
];
/** Saying only that a relationship was so: "which affairs took place", "occurred", "are
 *  on record", "are recorded", "who ended up married"; and the phrases that say a thing
 *  again: "as in", "namely". */
const WAS_SO = [
  "take|takes|took|taking place", "occur|occurs|occurred|occurring", "come|comes|came|coming about", "exist|exists|existed|existing", "on record", "on the books",
  "is|are|was|were|be|been recorded|documented|known|found", "recorded|documented|found",
  "end|ends|ended|ending up", "wind|winds|wound|winding up", "as in", "namely",
];
/** The whole show, which limits nothing: "across the whole series", "over its entire
 *  run", "from beginning to end", "overall", "at any point". */
const WHOLE_SHOW = [
  "across|over|throughout|through|during the|its|this whole|entire|full series|show|run", "whole|entire|full series|show|run", "run of", "course of", "series", "throughout",
  "from beginning to end", "overall", "altogether", "in total", "at any|some point|time",
];
/** How the seasons named are taken together, which is how they are read already: any
 *  one of them will do ("in either the second or the third", "in at least one of
 *  them", "in one or the other"), and a range has its ends in it ("between seasons 3
 *  and 6 inclusive"). */
const SEASONS_TOGETHER = ["at least one", "either one", "either", "any one", "one or the other", "one or both", "inclusive", "inclusively"];
/** People taken two by two, which is a relationship and not a group: "pairs of rivals",
 *  "which couples", "coworkers with each other", "colleagues of one another". */
const IN_PAIRS = ["pair|pairs|pairing|pairings", "couple|couples", "twosome|twosomes", "each other", "one another", "together"];
/** Words that stand for a person not named, or count such people. Two of them, or one
 *  that says there is a second, are the two ends of a relationship: "one character
 *  killing another", "someone who killed someone", "everyone who was somebody's
 *  rival", "any two people who dated". */
const UNNAMED = new Set(["one", "another", "two", "someone", "somebody"]);
const A_SECOND = new Set(["another", "two", "someone", "somebody"]);
/** The forms of "be" that say what people are or were: "who were coworkers". */
const BE = new Set(["is", "are", "was", "were", "been"]);
/** The list itself, or one entry of it: "the roster of kids", "a rundown of the affairs",
 *  "roll call of the villains", "every case of a killing". */
const THE_LIST = [
  "roster|rosters", "lineup|lineups", "rundown|rundowns", "roll call", "tally|tallies", "inventory", "catalog|catalogue", "overview", "breakdown", "summary", "chart|charts",
  "case|cases", "instance|instances", "example|examples", "occurrence|occurrences",
];
/** How much of the list is wanted, which is all of it either way, and that nothing
 *  else is: "the full list", "the complete roster", "one combined list", "season 2
 *  only". */
const IN_FULL = ["full", "complete", "whole", "entire", "comprehensive", "exhaustive", "combined", "single", "only", "solely", "purely", "strictly", "specifically", "simply"];
/** A verb that only carries the noun after it: "having an affair", "carrying on an
 *  affair", "locked in a rivalry", "engaged in a feud". */
const CARRIES = ["having", "carry|carries|carried|carrying on", "conduct|conducts|conducted|conducting", "engage|engages|engaged|engaging in", "locked in", "caught up in"];
/** Prepositions and conjunctions that the search leaves in a topic and that name none
 *  alone: "as rivals", "across the seasons", "through divorce". Not those that set a
 *  time ("after", "before", "since"), which a season not read would hide behind, nor
 *  "against" and "over", which can say how things stand ("which marriages are over"). */
const NO_TOPIC_ALONE = new Set(["as", "across", "through", "among", "amongst", "into", "within", "if", "than"]);
/** The one who asks, as the subject of a clause, and what follows where the clause says
 *  what the asker will, should or is about to do: "I should expect", "we'll run into",
 *  "I'm dealing with". Not what the asker saw or thinks, which may tell of the story.
 *  "Will", "must", "might" and "need" are left out: the speller would no longer know
 *  "mist" for "most", or "ill" for "kill", if they were words the rules read. */
const SPEAKER = new Set(["i", "we"]);
const WILL_OR_SHOULD = new Set(["should", "would", "can", "could", "may", "ll", "m", "re", "d", "am", "are"]);
declare(WILL_OR_SHOULD);
/** What may stand between the verb of a request and what it asks for: "pull up every",
 *  "run through all", "fetch me the". */
const AFTER_A_REQUEST = new Set(["up", "out", "off", "through", "over", "me"]);
const BEFORE_WHAT_IS_ASKED = new Set(["every", "all", "each", "the", "a", "an", "any"]);

/** A list written with alternatives, spelt out: one array of words for each phrase. */
const spelt = (list: string[]): string[][] => list.flatMap((p) => p.split(" ").reduce<string[][]>((all, alts) => all.flatMap((a) => alts.split("|").map((w) => [...a, w])), [[]]));
const NO_TOPIC = {
  there: spelt(IS_THERE), so: spelt(WAS_SO), whole: spelt(WHOLE_SHOW), together: spelt(SEASONS_TOGETHER), pairs: spelt(IN_PAIRS),
  list: spelt(THE_LIST), full: spelt(IN_FULL), carries: spelt(CARRIES),
};
/** How many words the longest of these phrases takes up at `i`; 0 when none begins there. */
const phraseOf = (phrases: string[][], ws: string[], i: number): number =>
  Math.max(0, ...phrases.filter((p) => p.every((w, k) => ws[i + k] === w)).map((p) => p.length));

/** The words of a question that names no one: those of the question itself. What is
 *  said before it opens sets the scene ("for my notes, which kids ...", "I just finished
 *  season 1, so can you tell me ...") and is not what is asked, so long as the question
 *  says what it wants listed: a group, a kind of relationship, or people at large. With
 *  none of those in it the question leans on the scene ("the kids in season 2, who are
 *  they"), and every word counts. A question word that begins no clause opens the
 *  question all the same when no such word stands before it, for then it is no
 *  relative: "I wonder which kids ..." against "the kids who ...". */
function askedWords(r: Reading, groups: Set<string>): string[] & { owned: Set<number> } {
  const toks = tokens(r);
  const ws = toks.map((t) => t.word);
  // In one word, or in a phrase: "the bad guys", "went out with", "each other".
  const lists = (t: Tok, i: number) =>
    AT_LARGE.has(t.word) || (!isStopword(t.word) && (!!toGroup(t.word, groups) || toKind(t.word) !== undefined)) ||
    groupPhraseLength(ws, i) > 0 || phraseLength(ws, i) > 1 || phraseOf(NO_TOPIC.pairs, ws, i) > 0;
  const { at, sure } = opening(toks);
  const opens = at > 0 && (sure || !toks.slice(0, at).some(lists)) && toks.some((t, i) => i >= at && lists(t, i));
  const asked = r.raw.slice(opens ? at : 0);
  const out = asked.flatMap((w) => words(w));
  // The words written as owners: "the kids' relationships", "the villains' feuds".
  const owned = new Set<number>();
  let n = 0;
  for (const w of asked) {
    const parts = words(w);
    if (/['\u2019]s?$/.test(w.replace(/[.,;:!?]+$/, "")) && parts.length) {
      owned.add(n + parts.length - 1);
      if (parts[parts.length - 1] === "s" && parts.length > 1) owned.add(n + parts.length - 2);
    }
    n += parts.length;
  }
  return Object.assign(out, { owned });
}

/** The list a question with no one named asks for: of the characters, or those of a
 *  group ("the kids in season 2"), or of the relationships of one kind ("all the
 *  affairs", "who got married in season 3"). It asks for one when every word of it
 *  names the group or the kind, or is filler, or a phrase that names no topic. Any
 *  other word is a topic, and then this is undefined: "blackmail" is not a request for
 *  every enmity, and "affairs in the garden" is a search.
 *
 *  Many words name a group and a kind both ("coworkers", "spouses", "killers"). Such a
 *  word is the group ("who are the coworkers") unless the question asks for people two
 *  by two, which only a relationship answers: with a word for pairs ("pairs of
 *  spouses", "coworkers with each other"), with two question words ("who was coworkers
 *  with who"), with the word bare after "be" ("who were coworkers"), or beside a word
 *  that names the same kind and no group ("killers and victims"). */
function listCall(kg: KnowledgeGraph, r: Reading): ToolCall | undefined {
  const withSeason = <T extends Record<string, unknown>>(args: T) => (r.season !== undefined ? { ...args, season: r.season } : args);
  const groups = new Set(kg.characters.map((c) => c.group));
  const ws = askedWords(r, groups);
  const owned = ws.owned;
  /** The words that name something: a group, a kind (null for "relationships", which
   *  is any kind), or both. `whole` when the word names a whole kind on its own, and
   *  `bare` when it stands straight after "be". */
  const named: { text: string; group: string | undefined; kind: ReturnType<typeof toKind>; whole: boolean; bare: boolean; next: boolean; of?: boolean; end?: number }[] = [];
  /** Is the word that ends before `i` followed straight by one that names something,
   *  with no possessive between: "dating relationships", not "the kids' relationships". */
  const before = (i: number): boolean => i < ws.length && !isStopword(ws[i]!) && (toKind(ws[i]!) !== undefined || !!toGroup(ws[i]!, groups)) && !owned.has(i - 1);
  let listing = false;
  let so = false;
  // People two by two: a second question word, or a phrase for pairs wherever it stands
  // (also inside a phrase for a kind: "seeing each other").
  // And "by whom" after what was asked: "which characters were slain, and by whom".
  let pairs = ws.filter((w) => ["who", "whom", "whose"].includes(w)).length > 1 || ws.some((_, i) => phraseOf(NO_TOPIC.pairs, ws, i) > 0)
    || ws.some((w, i) => i > 1 && w === "by" && ["whom", "who"].includes(ws[i + 1] ?? ""));
  const second = ws.some((w) => A_SECOND.has(w));
  for (let i = 0; i < ws.length; ) {
    const [what, n] = Object.entries(NO_TOPIC).map(([k, ps]) => [k, phraseOf(ps, ws, i)] as const).reduce((a, b) => (b[1] > a[1] ? b : a));
    if (n) {
      // "who only shows up in season 3" is in no other season: more than a list says.
      if (what === "full" && phraseOf(NO_TOPIC.there, ws, i + n)) return undefined;
      if (what === "so") so = true;
      if (what === "pairs") pairs = true;
      i += n;
      continue;
    }
    // "marriages that ended in divorce": what a kind ended in is the kind, and what it
    // was before adds nothing (see `describing`).
    if (ENDED.has(ws[i]!) && ENDED_IN.has(ws[i + 1] ?? "")) {
      let k = i + 2;
      while (ARTICLES.has(ws[k] ?? "")) k++;
      const [was, now] = [named[named.length - 1], toKind(ws[k] ?? "")];
      if (was?.kind?.kinds && now?.kinds && was.kind.type === now.type && String(was.kind.kinds) !== String(now.kinds)) {
        named.pop();
        i = k;
        continue;
      }
    }
    // "someone else": the word after an unnamed person adds nothing.
    if (NO_TOPIC_ALONE.has(ws[i]!) || UNNAMED.has(ws[i]!) || (ws[i] === "else" && UNNAMED.has(ws[i - 1] ?? ""))) {
      i++;
      continue;
    }
    // "the villains I should expect", "the bad guys we'll run into": after what is asked
    // for, a clause about what the speaker will or should do says nothing of the story. It
    // ends the question, unless it names a kind or a group itself. "The villains I think
    // died" says more than a list does, and its words are read as any others.
    if (named.length && SPEAKER.has(ws[i]!) && !owned.has(i) && WILL_OR_SHOULD.has(ws[i + 1] ?? "")) {
      if (ws.slice(i + 1).some((w) => !isStopword(w) && (toKind(w) !== undefined || !!toGroup(w, groups)))) return undefined;
      break;
    }
    // "the bad guys": a group said in more than one word, which the schema lists too.
    const together = groupPhraseLength(ws, i);
    if (together) {
      const text = ws.slice(i, i + together).join(" ");
      named.push({ text, group: toGroup(text, groups), kind: undefined, whole: false, bare: false, next: false });
      i += together;
      continue;
    }
    // "went out with", "works for": the schema's phrases, which name a kind together. So
    // do a kind word and one that takes its kind from it: "business partners".
    const phrase = phraseLength(ws, i);
    const run = phrase < 2 && toKind(ws[i]!) && ws[i + 1] !== undefined && takesKindBefore(ws[i + 1]!) && toKind(`${ws[i]} ${ws[i + 1]}`) ? 2 : phrase;
    const text = ws.slice(i, i + Math.max(run, 1)).join(" ");
    // Straight after "be", or joined to a word that is: "were colleagues or coworkers".
    const joined = ["or", "and"].includes(ws[i - 1] ?? "") && !!named.length && named[named.length - 1]!.bare && named[named.length - 1]!.end === i - 1;
    const bare = BE.has(ws[i - 1] ?? "") || joined;
    const of = owned.has(i - 1) && A_SECOND.has(ws[ws[i - 1] === "s" ? i - 2 : i - 1] ?? "");
    i += Math.max(run, 1);
    if (run < 2) {
      if (LISTING.has(stem(text))) listing = true;
      if (isStopword(text) || LISTING.has(stem(text)) || AT_LARGE.has(text)) continue;
    }
    const group = run < 2 ? toGroup(text, groups) : undefined;
    const kind = toKind(text);
    // The verb of a request, which stands before anything is named, with no question
    // word before it, and straight before what is asked for: "pull up every affair",
    // "rattle off the kids", "can you run through all the villains". Not "who took out
    // the villains".
    if (!group && kind === undefined && ws.slice(0, i - 1).every((w) => isStopword(w) && !QUESTION_WORDS.has(w))) {
      let k = i;
      while (AFTER_A_REQUEST.has(ws[k] ?? "")) k++;
      if (BEFORE_WHAT_IS_ASKED.has(ws[k] ?? "")) {
        i = k;
        continue;
      }
    }
    if (!group && kind === undefined) return undefined;
    // "killed by" names the whole kind as "killed" does: by its word that names one.
    const whole = kind ? text.split(" ").find((w) => WHOLE_KIND.has(stem(w))) : undefined;
    named.push({ text: whole ?? text, group, kind, whole: !!whole, bare, next: before(i), of, end: i });
  }
  const same = <T>(xs: T[]): boolean => xs.every((x) => x === xs[0]);
  // An unnamed second person makes pairs of a kind that is named, and nothing of a group.
  // An unnamed second person makes pairs of a kind that is named: of a word that names
  // a group too only as that person's ("somebody's colleague", not "which kids know
  // someone").
  const two = pairs || (second && named.some((n) => n.kind && (!n.group || n.of))) || (named.length > 0 && named.every((n) => n.bare && n.whole));
  // Nothing but a group, or no one at all: the characters. Not where the words say
  // that something was so ("what took place in season 3"), which is said of no one,
  // and not of two groups at once, which is neither one.
  if (!so && !two && named.every((n) => n.group) && same(named.map((n) => n.group)) && (named.length || listing || r.season !== undefined)) {
    return { name: "list_characters", arguments: withSeason(named.length ? { group: named[0]!.text } : {}) };
  }
  // "all the affairs", "who got married in season 3", "relationships in season 2":
  // nothing but the name of a kind of relationship. That is a set to list in full, not
  // a topic to rank the best few matches for. The words must name one kind between
  // them, and one of them a whole kind unless pairs are asked for: "pairs of spouses"
  // are the marriages, where "spouses" alone are a group.
  const kinds = named.flatMap((n) => (n.kind ? [n.kind] : []));
  if (!named.length || named.some((n) => n.kind === undefined)) return undefined;
  if (!kinds.length) return r.season !== undefined ? { name: "list_relationships", arguments: withSeason({}) } : undefined;
  const whole = named.find((n) => n.whole);
  // "dating relationships", "the coworker relationship": a kind said of the word for
  // relationships of any kind names all of that kind. Not a type alone ("the villains'
  // relationships" are those the villains have).
  const ofAKind = named.some((n, i) => n.kind === null && !!named[i - 1]?.kind?.kinds && named[i - 1]!.next);
  if (same(kinds.map((k) => `${k.type} ${k.kinds?.join(" ") ?? ""}`))) {
    return whole || two || ofAKind ? { name: "list_relationships", arguments: withSeason({ kind: (whole ?? named.find((n) => n.kind))!.text }) } : undefined;
  }
  // "ex-husbands", "former spouses": a word for the kind a relationship is recorded as
  // when ended, straight before a word for the kind it ends, names the ended one with
  // it, as the two do of a person. That is a relationship and no group, so it is all of
  // that kind. Not "marriages and divorces", which asks for both.
  const said = [...new Set(named.filter((n) => n.kind).map((n) => n.text))].join(" ");
  const ended = kinds.every((k) => k.kinds) ? toKind(said) : undefined;
  if (!ended?.kinds || !named.filter((n) => n.kind?.label === ended.label).every((n) => n.next)) return undefined;
  return { name: "list_relationships", arguments: withSeason({ kind: said }) };
}

/** The closed lists above, and the words tested by name in this file: what the grammar
 *  of a question is read by. Declared so that a word one typing error from one of them
 *  is not passed over (see spelling.ts). */
declare([
  ...LISTING_WORDS, ...PASSIVE, ...PERFECT, ...OPENING_VERBS, ...ONE_TIE, ...BIGGEST, ...SMALLEST, ...BIGGER, ...SMALLER, ...NUMBER, ...COLLECTION, ...KEEPS, ...AWAY, ...EVERYONE, ...NONE,
  ...BEFORE_A_NAME, ...SEVERAL, ...ARTICLES, ...AUXILIARY, ...LIGHT, ...HAS, ...PERSON_WORDS, ...SOMEONE, ...HEADS, ...TOGETHER, ...OF_THOSE, ...QUANTIFIERS, ...RELATIVE, ...PREPOSITIONS,
  ...PRONOUNS.keys(), ...THEY.keys(), ...DEMONSTRATIVES, ...QUESTION_WORDS, ...OPENERS, ...SPOKEN_OF, ...FURTHER,
  ..."most fewest least many than both common mutual same share shares shared each other single among with without whose out not children people men women during including".split(" "),
  // Of the phrases that name no topic, the words that are not filler anywhere else:
  // "snow" is not "show" mistyped because "show up" is listed.
  ...AT_LARGE, ...Object.values(NO_TOPIC).flat().filter((p) => p.length === 1).flat(), ...NO_TOPIC_ALONE, ...AFTER_A_REQUEST, ...BEFORE_WHAT_IS_ASKED,
]);
/** The words read only inside a phrase that names no topic: "took" in "took place",
 *  "turned" in "turned up". The speller knows them. Outside the phrase and next to a name
 *  such a word is what the question says of that person, and the rules do not read it:
 *  "who turned Ada Vale in" is not answered as if every word had been read. */
const PHRASES_OF_SEVERAL = Object.values(NO_TOPIC).flat().filter((p) => p.length > 1);
const ONLY_IN_A_PHRASE = new Set(PHRASES_OF_SEVERAL.flat().filter((w) => !isStopword(w) && !RULE_WORDS.has(w)));
reads(ONLY_IN_A_PHRASE);

/** The calls as the reader of a question hands them on: with the mistyped words it read
 *  and those it could not, so that the result says so. */
const handOn = (r: Reading, calls: ToolCall[]): ToolCall[] => {
  const { respelt, unread } = r.spelt;
  if (!respelt.length && !unread.length) return calls;
  return calls.map((c) => ({ ...c, ...(unread.length ? { unread } : {}), ...(respelt.length ? { respelt } : {}) }));
};

function byRules(kg: KnowledgeGraph, r: Reading): ToolCall[] {
  const withSeason = <T extends Record<string, unknown>>(args: T) => (r.season !== undefined ? { ...args, season: r.season } : args);

  const form = formCall(kg, r);
  if (form) return [form];

  if (r.people.length >= 2) return [connectionBetween(r,r.people[0]!.character, r.people[1]!.character)];

  if (r.people.length === 1) {
    // "orsen and bree", "suzan and mike": a word joined to a known name by "and" is very
    // likely a second, misspelt name. Without a model, only there is spelling tolerance
    // safe inside a sentence.
    const only = r.people[0]!;
    const toks = r.raw.map((w) => words(w).join(" "));
    const neighbour = toks[only.start - 1] === "and" ? only.start - 2 : toks[only.end] === "and" ? only.end + 1 : -1;
    const word = toks[neighbour];
    if (word && nameLike(kg, word)) {
      const m = resolveName(kg, word);
      if (m && m.score >= 0.55 && m.character !== only.character) {
        return [neighbour < only.start ? connectionBetween(r,m.character, only.character) : connectionBetween(r,only.character, m.character)];
      }
    }
    // "Bree is the mother of whom", "who has Bree as their boss": the role is said of
    // the person named, and what is asked for is the other end of it. A role of a kind
    // with no sides ("the wife of whom") asks for whoever has that kind with her.
    const own = otherEndAsked(tokens(r), only);
    if (own && !own.kind) return [{ name: "search_story", arguments: withSeason({ text: r.content.join(" ") }) }];
    if (own) return [{ name: "relationships_of", arguments: withSeason({ character: only.character.name, kind: own.kind }) }];
    return [relationshipsOf(r, only.character, kindSaid(r))];
  }

  const list = listCall(kg, r);
  if (list) return [list];

  // A short question that is just a misspelt or uncapitalised name: "orsen hodge", "rose".
  if (r.content.length && r.content.length <= 3) {
    const m = resolveName(kg, r.content.join(" "));
    if (m && (m.score >= 0.7 || (m.score >= 0.55 && r.content.some((w) => nameLike(kg, w))))) return [relationshipsOf(r, m.character, undefined)];
  }

  if (!r.content.length) return [];
  return [{ name: "search_story", arguments: withSeason({ text: r.content.join(" ") }) }];
}

/** How many readings of a question's doubtful words are tried before giving up. */
const READINGS = 16;

/** The rules' reading of a question. A mistyped word with two readings is a doubt only
 *  if they lead to different calls: "ther" may be "their" or "there", and "who did
 *  Bree marry ther" asks the same either way. So each reading is tried, and where all
 *  give one call the word counts as read, as either. */
/** The words by which a question says "of any kind", in the singular: "a relationship
 *  of some kind", "linked in any way", "of whatever sort", "ties of all kinds". They name
 *  no kind. */
const OF_ANY_KIND = ["kind", "sort", "type", "way", "manner", "whatever", "whatsoever", "somehow"];
/** The words that say a thing holds of each one named: "to Ada and to Fay alike". */
const OF_EACH_ALIKE = ["alike", "equally", "likewise"];
// "kind" is not declared to the speller: "kin" is a word people write, and one letter off.
declare([...OF_ANY_KIND, ...OF_EACH_ALIKE].filter((w) => w !== OF_ANY_KIND[0]));
const NAMES_NO_KIND = new Set([...OF_ANY_KIND, ...OF_ANY_KIND.map((w) => `${w}s`), ...OF_EACH_ALIKE]);

/** A question that names people and is answered with every kind of relationship has
 *  said no kind the rules read. If it has words the rules read nothing by, from where it
 *  opens on, those are where it said one ("at whose hands did Ada die", "who is on
 *  friendly terms with Ada and Fay"): they are said back as not understood, and the
 *  answer is not given as if every kind had been asked for. Not a word that says "of
 *  any kind", and not what the speaker says of themselves ("I mean", "I'm wondering").
 *  A word the schema has only inside a phrase is not read where the phrase is not said:
 *  "payroll" in "on her payroll". Before the question opens only the clause that names
 *  the person counts, and only when the question itself speaks of no person. */
function kindNotRead(r: Reading, calls: ToolCall[]): string[] {
  const [call] = calls;
  const every = calls.length === 1 && ((call!.name === "relationships_of" && !call!.arguments.kind) || (call!.name === "follow_relationships" && !call!.arguments.steps));
  if (!every) return [];
  const toks = tokens(r);
  const { at, sure } = opening(toks);
  // "I mean", "I'm wondering", "I just think": the word after "I", and the one after that.
  const speaker = (t: Tok | undefined) => t?.word.split(" ")[0] === "i";
  const ofSpeaker = (i: number) => speaker(toks[i - 1]) || speaker(toks[i - 2]);
  // A word read only inside a phrase, next to a name where that phrase does not stand.
  const outside = (i: number) =>
    ONLY_IN_A_PHRASE.has(toks[i]!.word) && (!!toks[i - 1]?.inMention || !!toks[i + 1]?.inMention) && !PHRASES_OF_SEVERAL.some((p) => p.some((w, k) => w === toks[i]!.word && p.every((x, j) => toks[i - k + j]?.word === x)));
  const passed = (t: Tok, i: number) =>
    !t.inMention && /^[a-z]+$/.test(t.word) && !isStopword(t.word) && (!isRead(t.word) || outside(i) || (!t.kind && phraseWordOnly(t.word) && !RULE_WORDS.has(t.word))) && !NAMES_NO_KIND.has(t.word) && toKind(t.core) === undefined && !toGroup(t.core) && !ofSpeaker(i);
  // One person named before the question opens, and a question that speaks of no person
  // ("how does it go", "what would be on it", "how many"): the clause the name stands in
  // says what is asked about them.
  const ofPerson = (t: Tok) => t.inMention || t.kind || ASKS_WHO.has(t.word) || PRONOUNS.has(t.word) || THEY.has(t.word) || !!toGroup(t.core);
  const bare = call!.name === "relationships_of" && sure && !toks.slice(at).some(ofPerson);
  const clause = toks.map((_, i) => toks.slice(0, i).filter((t) => t.breaks).length);
  const named = new Set(bare ? toks.flatMap((t, i) => (t.inMention ? [clause[i]!] : [])) : []);
  // "whatever the relationship is", "any kind of tie", "in some relationship": the question
  // says in a word of its own that relationships as such are asked for, so it has said
  // its kind, and what else nothing reads is not one. Not where a word nothing reads
  // stands straight before that word and says what kind of it ("a frosty relationship").
  const asSuch = (t: Tok, i: number) => (!sure || i >= at) && !t.inMention && !t.kind && namesAnyKind(t.word) && !isStopword(t.word) && !SOMEONE.has(t.word) && !(i > 0 && passed(toks[i - 1]!, i - 1));
  // What a person named is said to own is still not read ("ties to Ada's bakery").
  const owned = (i: number) => !!toks[i - 1]?.inMention && toks[i - 1]!.possessive;
  const any = toks.some(asSuch);
  return [...new Set(toks.filter((t, i) => (!sure || i >= at || named.has(clause[i]!)) && passed(t, i) && (!any || owned(i))).map((t) => t.word))];
}

/** The words by which a speaker says someone is their own. */
const THE_SPEAKERS = new Set(["my", "our"]);

/** A person the speaker calls their own is no one of the story: "my boss", "our kids",
 *  "our baby". From where the question opens on, a kind word, a group word or a name in
 *  small letters straight after "my" or "our" is said back with it, whatever else was
 *  read. Before the question opens it is the asker's own scene ("my sister and I are
 *  arguing: who ...") and is passed over as it was. */
function speakersOwn(r: Reading): string[] {
  const toks = tokens(r);
  const { at, sure } = opening(toks);
  const person = (t: Tok | undefined) => !!t && (t.inMention ? /^[a-z]/.test(t.core) : t.kind || !!toGroup(t.core));
  return toks.flatMap((t, i) => (THE_SPEAKERS.has(t.word) && !t.inMention && (!sure || i >= at) && person(toks[i + 1]) ? [`${t.word} ${toks[i + 1]!.word}`] : []));
}

/** What the person named is said to own, where nothing reads it, is not someone of the
 *  story: "Ada's actor's mother", "the husband of Ada's stunt double", "Ada's car: who
 *  drives it". The word straight after a name in the possessive is said back when it is
 *  itself in the possessive or no kind word follows it (before a kind word it describes:
 *  "Ada's late husband"), whatever else was read. Before the question opens it is the
 *  asker's own scene ("I'm digging into Ada's backstory, so who ...") and is passed over. */
function ownedNotRead(r: Reading, calls: ToolCall[]): string[] {
  if (!calls.length || calls[0]!.name === "search_story") return [];
  const toks = tokens(r);
  const { at, sure } = opening(toks);
  const unread = (t: Tok) => !t.inMention && !t.kind && /^[a-z]+$/.test(t.word) && !isStopword(t.word) && !isRead(t.word) && toKind(t.core) === undefined && !toGroup(t.core);
  // "a friend of Ada's, considering only season 2": after a comma the name owns nothing.
  const owner = (t: Tok | undefined) => !!t && t.inMention && t.possessive && !t.comma && !t.breaks;
  return toks.flatMap((t, i) => ((!sure || i >= at) && owner(toks[i - 1]) && unread(t) && (t.possessive || !(toks[i + 1]?.kind || toks[i + 1]?.inMention)) ? [t.word] : []));
}

/** How many words read by nothing a question may have before they are weighed. */
const UNREAD_TO_WEIGH = 3;

/** A message answered on the strength of a name and a kind word, while most of what it
 *  says was read by nothing, is about something else: "how much would a wedding planner
 *  charge Ada's husband for a marquee". In the question itself, from the clause that
 *  opens it to its question mark, the words nothing reads are counted against what was
 *  read: the names, the kind and group words and the words a rule reads. Three or more
 *  that outnumber what was read are said back, and the message is not answered. What
 *  stands before the question opens or after its question mark is the asker's own scene
 *  and is not counted, nor is what the speaker says of themselves ("I'm curious"). */
function outweighed(r: Reading, calls: ToolCall[]): string[] {
  if (!calls.length || calls[0]!.name === "search_story") return [];
  const toks = tokens(r);
  const { at, sure } = opening(toks);
  let start = Math.max(at, 0);
  if (!sure) while (start > 0 && !toks[start - 1]!.breaks) start--;
  const asked = r.raw.findIndex((w, i) => i >= start && /\?\W*$/.test(w));
  const end = asked >= 0 ? asked + 1 : toks.length;
  const speaker = (t: Tok | undefined) => t?.word.split(" ")[0] === "i";
  const content = toks.map((t, i) => ({ t, i })).filter(({ t, i }) => i >= start && i < end && !t.inMention && /^[a-z]+$/.test(t.word) && !isStopword(t.word) && !speaker(toks[i - 1]) && !speaker(toks[i - 2]));
  const unread = content.filter(({ t }) => !t.kind && !isRead(t.word) && toKind(t.core) === undefined && !toGroup(t.core));
  const names = r.mentions.filter((m) => m.start >= start && m.start < end).length;
  const read = content.length - unread.length + names;
  return unread.length >= UNREAD_TO_WEIGH && unread.length > read ? unread.map(({ t }) => t.word) : [];
}

/** Every word of the question itself that nothing reads, however many were read beside
 *  it: what `outweighed` counts, without its threshold. For measuring how well such words
 *  tell a wrong answer from a right one (train/bench.ts --rows); the rules do not go by
 *  it. */
export function wordsNotRead(kg: KnowledgeGraph, question: string): string[] {
  const r = read(kg, question);
  const toks = tokens(r);
  const { at, sure } = opening(toks);
  let start = Math.max(at, 0);
  if (!sure) while (start > 0 && !toks[start - 1]!.breaks) start--;
  const asked = r.raw.findIndex((w, i) => i >= start && /\?\W*$/.test(w));
  const end = asked >= 0 ? asked + 1 : toks.length;
  const speaker = (t: Tok | undefined) => t?.word.split(" ")[0] === "i";
  return toks.filter((t, i) => i >= start && i < end && !t.inMention && /^[a-z]+$/.test(t.word) && !isStopword(t.word) && !speaker(toks[i - 1]) && !speaker(toks[i - 2])
    && !t.kind && !isRead(t.word) && toKind(t.core) === undefined && !toGroup(t.core)).map((t) => t.word);
}

function ruled(kg: KnowledgeGraph, question: string): { r: Reading; calls: ToolCall[] } {
  const r = read(kg, question);
  const calls = byRules(kg, r);
  const passed = [...new Set([...kindNotRead(r, calls), ...speakersOwn(r), ...ownedNotRead(r, calls), ...outweighed(r, calls)])].filter((w) => !r.spelt.unread.some((u) => u.typed === w));
  if (passed.length) r.spelt.unread = [...r.spelt.unread, ...passed.map((typed) => ({ typed, may: [] }))];
  const { unread } = r.spelt;
  // A word left unread with one reading is one the speller would not vouch for ("fan"
  // may be Fran, where no one else is named): trying the reading proves nothing.
  if (!unread.length || unread.some((u) => u.may.length < 2) || unread.reduce((n, u) => n * u.may.length, 1) > READINGS) return { r, calls };
  let texts = [r.spelt.text];
  for (const u of unread) texts = texts.flatMap((t) => u.may.map((w) => t.replace(new RegExp(`\\b${u.typed}\\b`, "gi"), w)));
  const each = texts.map((t) => {
    const reading = read(kg, t);
    return reading.spelt.unread.length ? undefined : JSON.stringify(byRules(kg, reading));
  });
  if (each[0] === undefined || each.some((c) => c !== each[0])) return { r, calls };
  const either = unread.map((u) => ({ typed: u.typed, read: u.may.join(" or ") }));
  return { r: { ...r, spelt: { ...r.spelt, respelt: [...r.spelt.respelt, ...either], unread: [] } }, calls: JSON.parse(each[0]) as ToolCall[] };
}

export function routeByRules(kg: KnowledgeGraph, question: string): ToolCall[] {
  const { r, calls } = ruled(kg, question);
  return handOn(r, calls);
}

// ---- adding a model's reading ----

const distinct = <T>(xs: T[]) => xs.filter((x, i) => xs.indexOf(x) === i);

/** The characters a model's name argument refers to. The model copies a span out of the
 *  question and is loose about where it ends ("bree's husband orson", "plumber mike",
 *  "brie ever"), so look for names inside the span; spelling tolerance is safe here in a
 *  way it is not across a whole sentence, because the model has said the span is a name. */
function peopleIn(kg: KnowledgeGraph, span: unknown): Character[] {
  if (typeof span !== "string") return [];
  const mentions = findMentions(kg, span);
  if (mentions.length) {
    const own = mentions.filter((m) => !m.possessive);
    return distinct((own.length ? own : mentions).map((m) => m.character));
  }
  const toks = words(span).filter((w) => nameLike(kg, w));
  if (!toks.length) return [];
  const whole = resolveName(kg, toks.join(" "));
  if (whole && whole.score >= 0.52) return [whole.character];
  return distinct(toks.flatMap((t) => {
    const m = resolveName(kg, t);
    return m && m.score >= 0.52 ? [m.character] : [];
  }));
}

export interface Routed {
  calls: ToolCall[];
  /** Whose reading this is: the model's where it told the rules something they could not
   *  see, "both" where the two agree, the rules' where the model's was set aside. */
  via: "model" | "rules" | "both";
  /** When the model's reading was set aside: why. */
  doubt?: string;
}

/** Combine the rules with a model's calls. `calls` are the ones the engine stands behind;
 *  `withheld` are ones it produced but held back for low confidence, which are worth
 *  reading all the same because nothing is taken from the model unchecked. */
export function routeWithModel(kg: KnowledgeGraph, question: string, calls: ToolCall[], withheld: ToolCall[] = []): Routed {
  const { r, calls: plain } = ruled(kg, question);
  const rules = handOn(r, plain);
  const set = (doubt: string): Routed => ({ calls: rules, via: "rules", doubt });

  const offered = calls.length ? calls : withheld;
  const call = offered[0];
  if (!call) return set("it declined to call a tool");
  // A chain, a count, a ranking or a comparison is read by rule from exact words, into a
  // form the model is not offered.
  if (rules[0]?.name === "follow_relationships") return set("the question asks for a chain, a count or a comparison, which the lookup rules read");
  const args = call.arguments ?? {};
  const known = r.people.map((m) => m.character);

  // Everything the model passes must be words of the question: it copies, and what it
  // did not copy it made up ("who got shot" -> character "Gaby").
  const asked = new Set(words(question).map(stem));
  const said = (v: unknown) => typeof v === "string" && words(v).length > 0 && words(v).every((w) => asked.has(stem(w)));
  for (const key of ["character", "first", "second"]) {
    if (key in args && !said(args[key])) return set(`"${String(args[key])}" is not in the question`);
  }
  const ownKind = said(args.kind) && toKind(args.kind) ? String(args.kind) : undefined;
  // Where one person is asked about, the kind is the rules' to read: they see "mother-in-law"
  // as one kind where the model copies "mother".
  const kind = r.kind ?? ownKind;

  let proposal: ToolCall | undefined;
  if (call.name === "relationships_of") {
    const subject = peopleIn(kg, args.character)[0];
    if (!subject) return set(`"${String(args.character ?? "")}" is not a character I know`);
    if (known.length >= 2) {
      // Two people are named. The rules can only pair them; the model may have seen that
      // the question is about one of them ("who did Gaby cheat on Carlos with").
      // That reading is believed only when the model also picked out the kind of
      // relationship asked about; its confidence score did not separate right from wrong.
      const others = distinct(offered.filter((c) => c.name === "relationships_of").flatMap((c) => peopleIn(kg, c.arguments?.character).slice(0, 1)));
      if (others.length > 1) proposal = rules[0]; // one lookup each: it is asking about the pair
      else if (!known.includes(subject)) return set(`${subject.name} is not named in the question`);
      else if (!ownKind) return set("two people are named, and it did not say what kind of relationship one of them is asked about");
      else proposal = relationshipsOf(r, subject, ownKind);
    } else if (known.length === 1 && subject !== known[0]) {
      // The model's subject is a name the rules could not match ("has brie ever fought
      // with her son andrew" -> "brie"), so two people are named after all.
      proposal = ownKind ? relationshipsOf(r, subject, ownKind) : connectionBetween(r,subject, known[0]!);
    } else if (known.length === 1) {
      proposal = rules[0]?.name === "relationships_of" ? relationshipsOf(r, subject, kind) : rules[0];
    } else {
      if (rules[0]?.name.startsWith("list_")) return set("the question asks for a whole group or kind, not one character");
      proposal = relationshipsOf(r, subject, kind);
    }
  } else if (call.name === "connection_between") {
    const named = distinct([...peopleIn(kg, args.first), ...peopleIn(kg, args.second)]);
    if (known.length >= 2) {
      const both = named.filter((c) => known.includes(c));
      proposal = both.length >= 2 ? connectionBetween(r,both[0]!, both[1]!) : rules[0];
    } else if (known.length === 1) {
      // The second name may be one the rules could not match: "has brie fought with andrew".
      const other = named.find((c) => c !== known[0]);
      if (!other) return set("it named only one character I know");
      proposal = named.indexOf(other) < named.indexOf(known[0]!) || !named.includes(known[0]!) ? connectionBetween(r,other, known[0]!) : connectionBetween(r,known[0]!, other);
    } else {
      if (rules[0]?.name.startsWith("list_")) return set("the question asks for a whole group or kind, not two characters");
      if (!named.length) return set("it named no character I know");
      proposal = named.length >= 2 ? connectionBetween(r,named[0]!, named[1]!) : relationshipsOf(r, named[0]!, kind);
    }
  } else if (rules[0]?.name === call.name) {
    proposal = rules[0]; // searching or listing: the rules' own arguments are the careful ones
  } else {
    return set(known.length ? `it chose ${call.name} though ${known[0]!.name} is named` : `it chose ${call.name}`);
  }

  if (!proposal) return set("it declined to call a tool");
  const bare = (c: ToolCall | undefined) => JSON.stringify(c && [c.name, c.arguments]);
  const same = bare(proposal) === bare(plain[0]);
  if (!same && !trustworthy(callTool(kg, proposal))) return set("its reading did not match the graph");
  return same ? { calls: rules, via: "both" } : { calls: [proposal], via: "model" };
}
