// Turn a typed question into a tool call without any model: find the character names,
// the season and the kind of relationship by lookup. This is what the web app uses when
// the on-device model is not loaded, the fallback when the model declines to call
// anything, and the baseline the model is measured against in the eval.

import { findMentions, resolveName } from "./names.ts";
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
