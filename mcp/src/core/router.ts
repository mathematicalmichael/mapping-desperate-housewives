// Turn a typed question into a tool call.
//
// routeByRules needs no model: it finds the character names, the season and the kind of
// relationship by lookup. It is what the web app uses when the on-device model is not
// loaded, and the baseline the model is measured against in the eval.
//
// routeWithModel adds a small model's reading of the same question. The rules are exact
// where they can be (a name spelt as the graph spells it, "season 3", "affair"), so the
// model is listened to only on what lookup cannot decide: which of two named people the
// question is about, and which misspelt word inside a sentence is meant as a name.

import { findMentions, isNameWord, resolveName, type Mention } from "./names.ts";
import { inStory } from "./search.ts";
import { callTool, trustworthy } from "./tools.ts";
import type { Character, KnowledgeGraph, ToolCall } from "./types.ts";
import { IN_LAW, isStopword, seasonInText, stem, toGroup, toKind, words } from "./vocab.ts";

const SEASON_PHRASE = /\b(seasons?\s+(\d+|one|two|three|four|five|six|seven|eight)|(first|second|third|fourth|fifth|sixth|seventh|eighth|final|last)\s+season|s\d)\b/gi;

/** Words that mean "list them" rather than naming a topic to search for. */
const LISTING = new Set(["cast", "everyone", "everybody", "people", "new", "appear", "appears", "appeared", "introduced", "name", "names"].map(stem));

/** Words that name a whole kind of relationship, so that on their own they ask for all of
 *  it. Many more words imply a kind ("blackmail" is antagonistic, "doctor" professional)
 *  and those stay topics to search for: "blackmail" is not a request for every enmity. */
const WHOLE_KIND = new Set(
  ("affair affairs cheat cheated cheating fling flings marriage marriages married marry wedding weddings divorce divorces divorced " +
    "dating dated romance romances romantic murder murders murdered murderer murderers kill killed killing killings victim victims " +
    "sibling siblings friendship friendships friends rivalry rivalries rival rivals feud feuds " +
    "family families relatives coworker coworkers colleague colleagues employee employees hired").split(" ").map(stem),
);

/** What lookup alone can tell about a question. */
interface Reading {
  season: number | undefined;
  /** The question's words, season phrase removed. */
  raw: string[];
  mentions: Mention[];
  /** One mention per character, in the order they appear. */
  people: Mention[];
  /** The words that are neither names nor filler. */
  content: string[];
  /** The first of them that names a kind of relationship. */
  kind: string | undefined;
}

function read(kg: KnowledgeGraph, question: string): Reading {
  const text = question.replace(SEASON_PHRASE, " ");
  const mentions = findMentions(kg, text);
  const raw = text.split(/\s+/).filter(Boolean);
  const inMention = (i: number) => mentions.some((m) => i >= m.start && i < m.end);
  const content = raw.flatMap((w, i) => (inMention(i) ? [] : words(w))).filter((w) => !isStopword(w));
  return {
    season: seasonInText(question),
    raw,
    mentions,
    people: mentions.filter((m, i) => mentions.findIndex((o) => o.character === m.character) === i),
    content,
    // "mother-in-law" is one kind, not the word "mother".
    kind: new RegExp(IN_LAW.source, "i").test(text) ? "in-law" : content.find((w) => toKind(w)),
  };
}

// ---- which end of a directed relationship the question asks for ----
//
// "who killed Martha" and "who did Paul kill" use the same verb and want opposite ends of
// one record (the killer is its source). The graph stores the record once, so the reading
// has to come from the sentence: is the named person the one acting?

/** Verbs whose subject is the source of the record (the killer, the employer). */
const ACTS = new Set(["kill", "murder", "hire", "employ"].map(stem));
const PASSIVE = new Set(["was", "were", "is", "are", "been", "being", "got", "get", "gets"]);
/** What to ask for when the named person is the one acting, and when acted upon. */
const ENDS: Record<string, [acting: string, actedOn: string]> = {
  [stem("kill")]: ["victims", "killed by"],
  [stem("murder")]: ["victims", "killed by"],
  [stem("hire")]: ["employees", "boss"],
  [stem("employ")]: ["employees", "boss"],
  // "work for" runs the other way: its subject is the employee.
  [stem("work")]: ["boss", "employees"],
};

function directed(r: Reading, c: Character, kind: string | undefined): string | undefined {
  if (!kind) return kind;
  const verb = words(kind).map(stem).find((w) => w in ENDS);
  const m = r.mentions.find((x) => x.character === c);
  if (!verb || !m || m.possessive) return kind;
  const toks = r.raw.map((w) => words(w).join(" "));
  const at = toks.findIndex((t) => stem(t) === verb);
  if (at < 0) return kind;
  if (!ACTS.has(verb) && !["for", "under"].includes(toks[at + 1] ?? "")) return kind; // "works with", "where does she work"
  const before = m.end <= at;
  const by = toks[at + 1] === "by";
  // "was Rex killed", "Rex got killed", "who was Martha killed by" - but not "is Paul killing".
  const passive = by || (!toks[at]!.endsWith("ing") && (PASSIVE.has(toks[m.start - 1] ?? "") || toks.slice(m.end, at).some((t) => PASSIVE.has(t))));
  const acting = before ? !passive : by;
  return ENDS[verb]![acting ? 0 : 1];
}

/** A word that could be a misspelt name: long enough, and not a word the graph's own
 *  vocabulary or story text already explains ("arson" is one letter from Orson). */
const nameLike = (kg: KnowledgeGraph, w: string) =>
  w.length >= 4 && !isStopword(w) && !toKind(w) && !toGroup(w) && !LISTING.has(stem(w)) && (isNameWord(kg, w) || isNameWord(kg, stem(w)) || !inStory(kg, w));

const relationshipsOf = (r: Reading, c: Character, word: string | undefined): ToolCall => {
  const kind = directed(r, c, word);
  return { name: "relationships_of", arguments: { character: c.name, ...(kind ? { kind } : {}), ...(r.season !== undefined ? { season: r.season } : {}) } };
};
const connectionBetween = (a: Character, b: Character): ToolCall => ({ name: "connection_between", arguments: { first: a.name, second: b.name } });

function byRules(kg: KnowledgeGraph, r: Reading): ToolCall[] {
  const withSeason = <T extends Record<string, unknown>>(args: T) => (r.season !== undefined ? { ...args, season: r.season } : args);

  if (r.people.length >= 2) return [connectionBetween(r.people[0]!.character, r.people[1]!.character)];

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
        return [neighbour < only.start ? connectionBetween(m.character, only.character) : connectionBetween(only.character, m.character)];
      }
    }
    return [relationshipsOf(r, only.character, r.kind)];
  }

  const groups = new Set(kg.characters.map((c) => c.group));
  const groupWord = r.content.find((w) => toGroup(w, groups));
  if (r.content.every((w) => toGroup(w, groups) || LISTING.has(stem(w))) && (r.content.length || r.season !== undefined)) {
    return [{ name: "list_characters", arguments: withSeason(groupWord ? { group: groupWord } : {}) }];
  }

  // "all the affairs", "who got married in season 3", "relationships in season 2": no
  // character, and nothing but the name of a kind of relationship. That is a set to list
  // in full, not a topic to rank the best few matches for.
  const anyKind = (w: string) => toKind(w) === null; // "relationships", "connections"
  const names = (w: string) => WHOLE_KIND.has(stem(w)) && !!toKind(w);
  const kindNamed = r.content.find(names);
  if (r.content.length && r.content.every((w) => names(w) || anyKind(w) || LISTING.has(stem(w))) && (kindNamed || (r.content.some(anyKind) && r.season !== undefined))) {
    return [{ name: "list_relationships", arguments: withSeason(kindNamed ? { kind: kindNamed } : {}) }];
  }

  // A short question that is just a misspelt or uncapitalised name: "orsen hodge", "rose".
  if (r.content.length && r.content.length <= 3) {
    const m = resolveName(kg, r.content.join(" "));
    if (m && (m.score >= 0.7 || (m.score >= 0.55 && r.content.some((w) => nameLike(kg, w))))) return [relationshipsOf(r, m.character, undefined)];
  }

  if (!r.content.length) return [];
  return [{ name: "search_story", arguments: withSeason({ text: r.content.join(" ") }) }];
}

export function routeByRules(kg: KnowledgeGraph, question: string): ToolCall[] {
  return byRules(kg, read(kg, question));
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
  const r = read(kg, question);
  const rules = byRules(kg, r);
  const set = (doubt: string): Routed => ({ calls: rules, via: "rules", doubt });

  const offered = calls.length ? calls : withheld;
  const call = offered[0];
  if (!call) return set("it declined to call a tool");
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
      proposal = ownKind ? relationshipsOf(r, subject, ownKind) : connectionBetween(subject, known[0]!);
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
      proposal = both.length >= 2 ? connectionBetween(both[0]!, both[1]!) : rules[0];
    } else if (known.length === 1) {
      // The second name may be one the rules could not match: "has brie fought with andrew".
      const other = named.find((c) => c !== known[0]);
      if (!other) return set("it named only one character I know");
      proposal = named.indexOf(other) < named.indexOf(known[0]!) || !named.includes(known[0]!) ? connectionBetween(other, known[0]!) : connectionBetween(known[0]!, other);
    } else {
      if (rules[0]?.name.startsWith("list_")) return set("the question asks for a whole group or kind, not two characters");
      if (!named.length) return set("it named no character I know");
      proposal = named.length >= 2 ? connectionBetween(named[0]!, named[1]!) : relationshipsOf(r, named[0]!, kind);
    }
  } else if (rules[0]?.name === call.name) {
    proposal = rules[0]; // searching or listing: the rules' own arguments are the careful ones
  } else {
    return set(known.length ? `it chose ${call.name} though ${known[0]!.name} is named` : `it chose ${call.name}`);
  }

  if (!proposal) return set("it declined to call a tool");
  const same = JSON.stringify(proposal) === JSON.stringify(rules[0]);
  if (!same && !trustworthy(callTool(kg, proposal))) return set("its reading did not match the graph");
  return { calls: [proposal], via: same ? "both" : "model" };
}
