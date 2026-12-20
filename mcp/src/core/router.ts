// Turn a typed question into a tool call without any model: find the character names,
// the season and the kind of relationship by lookup. This is what the web app uses when
// the on-device model is not loaded, the fallback when the model declines to call
// anything, and the baseline the model is measured against in the eval.

import { findMentions, resolveName } from "./names.ts";
import { callTool, trustworthy } from "./tools.ts";
import type { KnowledgeGraph, ToolCall } from "./types.ts";
import { isStopword, seasonInText, stem, toGroup, toKind, words } from "./vocab.ts";

const SEASON_PHRASE = /\b(seasons?\s+(\d+|one|two|three|four|five|six|seven|eight)|(first|second|third|fourth|fifth|sixth|seventh|eighth|final|last)\s+season|s\d)\b/gi;

/** Words that mean "list them" rather than naming a topic to search for. */
const LISTING = new Set(["cast", "everyone", "everybody", "people", "new", "appear", "appears", "appeared", "introduced", "name", "names"].map(stem));

export function routeByRules(kg: KnowledgeGraph, question: string): ToolCall[] {
  const season = seasonInText(question);
  const withSeason = <T extends Record<string, unknown>>(args: T) => (season !== undefined ? { ...args, season } : args);
  const text = question.replace(SEASON_PHRASE, " ");

  const mentions = findMentions(kg, text);
  const distinct = mentions.filter((m, i) => mentions.findIndex((o) => o.character === m.character) === i);

  if (distinct.length >= 2) {
    return [{ name: "connection_between", arguments: { first: distinct[0]!.character.name, second: distinct[1]!.character.name } }];
  }

  // What is left once names and filler are removed.
  const raw = text.split(/\s+/).filter(Boolean);
  const inMention = (i: number) => mentions.some((m) => i >= m.start && i < m.end);
  const content = raw.flatMap((w, i) => (inMention(i) ? [] : words(w))).filter((w) => !isStopword(w));

  if (distinct.length === 1) {
    // "orsen and bree", "suzan and mike": a word joined to a known name by "and" is very
    // likely a second, misspelt name. Only there is spelling tolerance safe inside a
    // sentence ("arson" is one letter from Orson).
    const only = distinct[0]!;
    const toks = raw.map((w) => words(w).join(" "));
    const neighbour = toks[only.start - 1] === "and" ? only.start - 2 : toks[only.end] === "and" ? only.end + 1 : -1;
    const word = toks[neighbour];
    if (word && word.length >= 4 && !isStopword(word) && !toKind(word)) {
      const m = resolveName(kg, word);
      if (m && m.score >= 0.55 && m.character !== only.character) {
        const pair = neighbour < only.start ? [m.character, only.character] : [only.character, m.character];
        return [{ name: "connection_between", arguments: { first: pair[0]!.name, second: pair[1]!.name } }];
      }
    }
    const kind = content.find((w) => toKind(w));
    return [{ name: "relationships_of", arguments: withSeason({ character: distinct[0]!.character.name, ...(kind ? { kind } : {}) }) }];
  }

  const groups = new Set(kg.characters.map((c) => c.group));
  const groupWord = content.find((w) => toGroup(w, groups));
  if (content.every((w) => toGroup(w, groups) || LISTING.has(stem(w))) && (content.length || season !== undefined)) {
    return [{ name: "list_characters", arguments: withSeason(groupWord ? { group: groupWord } : {}) }];
  }

  // A short question that is just a misspelt or uncapitalised name: "orsen hodge", "rose".
  if (content.length && content.length <= 3) {
    const m = resolveName(kg, content.join(" "));
    if (m && m.score >= 0.55) return [{ name: "relationships_of", arguments: withSeason({ character: m.character.name }) }];
  }

  if (!content.length) return [];
  return [{ name: "search_story", arguments: withSeason({ text: content.join(" ") }) }];
}

// ---- checking a model's call against the question ----

/** Question words that ask for a connection or a listing without being a topic. */
const FRAMING = new Set(
  ["relationship", "relationships", "connection", "connections", "connected", "related", "relate", "link", "linked", "tie", "ties", "story", "deal", "involved", ...LISTING].map(stem),
);

export interface Vetted {
  /** The call, with optional arguments the question does not support removed. */
  call: ToolCall;
  /** Undefined when the call can be used; otherwise why not. */
  doubt?: string;
}

/** A small model's call is only as good as its grounding. Keep it when every argument
 *  comes from the question and names something in the graph; otherwise say why, so the
 *  caller can route the question by rules instead. */
export function vetCall(kg: KnowledgeGraph, question: string, call: ToolCall): Vetted {
  const asked = new Set(words(question).map(stem));
  const inQuestion = (v: unknown) => typeof v === "string" && words(v).length > 0 && words(v).every((w) => asked.has(stem(w)));
  const args: Record<string, unknown> = { ...call.arguments };

  // A season the question never mentions is an invention; one it does mention wins.
  const season = seasonInText(question);
  if (season === undefined) delete args.season;
  else if ("season" in args) args.season = season;
  for (const optional of ["kind", "group"]) if (optional in args && !inQuestion(args[optional])) delete args[optional];
  const vetted: ToolCall = { name: call.name, arguments: args };

  for (const key of ["character", "first", "second", "text"]) {
    if (key in args && !inQuestion(args[key])) return { call: vetted, doubt: `"${String(args[key])}" is not in the question` };
  }

  // Content words of the question that no argument accounts for.
  const used = new Set(Object.values(args).flatMap((v) => (typeof v === "string" ? words(v).map(stem) : [])));
  const rest = words(question.replace(SEASON_PHRASE, " ")).filter((w) => !isStopword(w) && !used.has(stem(w)) && !FRAMING.has(stem(w)));
  if (call.name === "relationships_of" && !("kind" in args)) {
    // The model often names the character and drops "worked for" or "dad": put it back.
    const kind = rest.find((w) => toKind(w));
    if (kind) args.kind = kind;
  }
  if (call.name === "list_characters" && rest.length) {
    // Listing is what the model reaches for when unsure: "the fire in season 1" is not
    // a request to list season 1.
    return { call: vetted, doubt: `it left out "${rest.join(" ")}"` };
  }

  if (!trustworthy(callTool(kg, vetted))) return { call: vetted, doubt: "its reading did not match the graph" };
  return { call: vetted };
}

export interface Routed {
  calls: ToolCall[];
  via: "model" | "rules";
  /** When the model's calls were set aside: why. */
  doubt?: string;
}

/** What the web app does with a model's answer: use its calls if every one of them
 *  survives vetting, otherwise fall back to the rules. `withheld` are calls the engine
 *  produced but held back for low confidence; vetting is strict enough to consider them. */
export function routeWithModel(kg: KnowledgeGraph, question: string, calls: ToolCall[], withheld: ToolCall[] = []): Routed {
  const candidates = calls.length ? calls : withheld;
  if (!candidates.length) return { calls: routeByRules(kg, question), via: "rules", doubt: "it declined to call a tool" };
  const vetted = candidates.map((c) => vetCall(kg, question, c));
  const doubt = vetted.find((v) => v.doubt)?.doubt;
  if (doubt) return { calls: routeByRules(kg, question), via: "rules", doubt };
  return { calls: vetted.map((v) => v.call), via: "model" };
}
