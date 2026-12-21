// Scoring for bench.ts: what a result says, in the type of the gold answer, and whether
// that is the gold. No files, no model and no printing here, so the tests can run it.
//
// A question of ../../eval/questions.jsonl has a gold answer of one of four types. The
// system's answer is taken from the result of its first tool call:
//
//   people         follow_relationships: the people reached, over every start member
//                  (list); the people in common; the start members with none; the start
//                  members themselves when there are no steps. Shown as a count for
//                  several start members: the people counted. Shown as a ranking: the
//                  start members it lists.
//                  relationships_of: the other end of every relationship listed and of
//                  every inferred tie.
//                  list_characters: its characters.
//                  list_relationships: both ends of every relationship of the kind asked
//                  for (not the ones it adds as "described in those terms").
//                  connection_between: none. It says how two people are connected, and
//                  names nobody as an answer.
//   count          follow_relationships shown as a count: the number for its one start
//                  member (none when there are several), or how many start members there
//                  are when there are no steps. Anything else: the size of its people
//                  answer.
//   top            follow_relationships shown as a ranking: everyone tied for first
//                  place, and their number. Anything else: none.
//   relationships  relationships_of and list_relationships: the relationships listed (for
//                  list_relationships, again without the second group).
//                  connection_between: the direct relationships; the empty set when it
//                  reports none, or a path through other people.
//                  follow_relationships and list_characters: none. The relationships a
//                  chain goes by are its paths, not its answer.
//
// Each question then has one of three outcomes:
//
//   abstained  the system did not claim an answer: no call, a result that is not ok, an
//              argument it says it did not understand (misread), or a topic search (no
//              question in the set is one). This is decided first, whatever the result
//              went on to list.
//   correct    the answer is the gold: sets compared as sets, a count by its number, a top
//              by both its people and their number.
//   wrong      everything else, "none" included: an answer that looks fine and is not the
//              gold.
//
// An empty gold (nobody, nothing, zero) can be matched by a reading that is wrong and
// finds nothing, so the totals also count the correct among the questions whose gold is
// not empty.
//
// Precision, recall and F1 are for the three types that are sets of ids (people, top,
// relationships). Empty against empty is 1. A question with no answer of the gold's
// type, abstained or not, scores 0: F1 is over what the visitor was given.

import { abstains } from "../src/core/index.ts";
import type { Result, ToolCall } from "../src/core/index.ts";

export type Gold =
  | { type: "people"; ids: string[] }
  | { type: "count"; n: number }
  | { type: "top"; ids: string[]; n: number }
  | { type: "relationships"; ids: string[] };

export interface Row {
  id: string;
  form: string;
  family: string;
  split: string;
  style: string;
  q: string;
  gold: Gold;
  /** The tools that can answer it. */
  tools: string[];
}

/** An answer in a gold's type: ids for a set, n for a count, both for a top. */
export interface Answer {
  ids?: string[];
  n?: number;
}

export type Outcome = "correct" | "abstained" | "wrong";

export interface Scored {
  outcome: Outcome;
  /** The tool of the first call, if there was a call. */
  tool: string | null;
  /** Is it one of the tools the question can be answered with? */
  toolOk: boolean;
  /** Undefined: nothing in the result is an answer of the gold's type. */
  answer: Answer | undefined;
  /** The gold is nobody, nothing or zero: an answer a wrong reading can also arrive at. */
  goldEmpty: boolean;
  /** For the set types only. */
  precision?: number;
  recall?: number;
  f1?: number;
}

const uniq = (ids: string[]) => [...new Set(ids)];
const SET_TYPES = new Set(["people", "top", "relationships"]);

function peopleOf(res: Result): string[] | undefined {
  switch (res.tool) {
    case "follow_relationships": {
      const a = res.answer;
      if (!a) return undefined;
      if ("people" in a) return uniq(Object.values(a.people).flat());
      if ("common" in a) return a.common;
      if ("none" in a) return a.none;
      if ("members" in a) return a.members;
      if ("counts" in a) return uniq((res.groups ?? []).flatMap((g) => g.people.map((p) => p.character.id)));
      if ("ranking" in a) return (res.tally ?? []).map((t) => t.character.id);
      return res.characters.map((c) => c.id); // a count of the start members: they are listed
    }
    case "relationships_of": {
      const self = res.characters[0]?.id;
      if (!self) return undefined;
      return uniq([...res.relationships.map((r) => (r.source.id === self ? r.target.id : r.source.id)), ...(res.inferred ?? []).map((i) => i.other.id)]);
    }
    case "list_characters":
      return res.characters.map((c) => c.id);
    case "list_relationships":
      return uniq(res.relationships.flatMap((r) => [r.source.id, r.target.id]));
    default:
      return undefined;
  }
}

function countOf(res: Result): number | undefined {
  const a = res.tool === "follow_relationships" ? res.answer : undefined;
  if (a && "count" in a) return a.count;
  if (a && "counts" in a) {
    const each = Object.values(a.counts);
    return each.length === 1 ? each[0] : undefined;
  }
  return peopleOf(res)?.length;
}

function topOf(res: Result): Answer | undefined {
  const a = res.tool === "follow_relationships" ? res.answer : undefined;
  if (!a || !("ranking" in a)) return undefined;
  const first = a.ranking[0];
  if (!first) return { ids: [], n: 0 };
  return { ids: a.ranking.filter(([, n]) => n === first[1]).map(([id]) => id), n: first[1] };
}

function relationshipsOf(res: Result): string[] | undefined {
  switch (res.tool) {
    case "connection_between":
      return res.paths?.length ? [] : res.relationships.map((r) => r.id);
    case "relationships_of":
    case "list_relationships":
      return res.relationships.map((r) => r.id);
    default:
      return undefined;
  }
}

/** What a result answers, in the type of a gold answer. */
export function answerOf(res: Result, type: Gold["type"]): Answer | undefined {
  if (type === "people") {
    const ids = peopleOf(res);
    return ids && { ids };
  }
  if (type === "count") {
    const n = countOf(res);
    return n === undefined ? undefined : { n };
  }
  if (type === "top") return topOf(res);
  if (type === "relationships") {
    const ids = relationshipsOf(res);
    return ids && { ids };
  }
  throw new Error(`unknown gold type ${JSON.stringify(type)}`);
}

// The system did not claim an answer. It lives in the core, where the Ask panel's
// fallback to the tuned model goes by the same test.
export { abstains };

const sameSet = (a: string[], b: string[]) => {
  const x = new Set(a);
  const y = new Set(b);
  return x.size === y.size && [...x].every((id) => y.has(id));
};

export function equalsGold(answer: Answer | undefined, gold: Gold): boolean {
  if (!answer) return false;
  if (gold.type === "count") return answer.n === gold.n;
  if (!answer.ids || !sameSet(answer.ids, gold.ids)) return false;
  return gold.type !== "top" || answer.n === gold.n;
}

/** Precision, recall and F1 of one set of ids against another. Empty against empty is 1. */
export function prf(got: string[], want: string[]): { precision: number; recall: number; f1: number } {
  const g = new Set(got);
  const w = new Set(want);
  if (!g.size && !w.size) return { precision: 1, recall: 1, f1: 1 };
  const hit = [...g].filter((id) => w.has(id)).length;
  const precision = g.size ? hit / g.size : 0;
  const recall = w.size ? hit / w.size : 0;
  return { precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0 };
}

/** Score one question from the calls a router made and the result of the first. */
export function score(row: Pick<Row, "gold" | "tools">, calls: ToolCall[], res: Result | undefined): Scored {
  if (!SET_TYPES.has(row.gold.type) && row.gold.type !== "count") throw new Error(`unknown gold type ${JSON.stringify(row.gold.type)}`);
  const tool = calls[0]?.name ?? null;
  const abstained = abstains(res);
  const answer = abstained ? undefined : answerOf(res!, row.gold.type);
  const outcome: Outcome = abstained ? "abstained" : equalsGold(answer, row.gold) ? "correct" : "wrong";
  const sets = row.gold.type === "count" ? {} : answer?.ids ? prf(answer.ids, row.gold.ids) : { precision: 0, recall: 0, f1: 0 };
  return { outcome, tool, toolOk: tool !== null && row.tools.includes(tool), answer, goldEmpty: emptyGold(row.gold), ...sets };
}

/** No ids, or a count of zero. */
export const emptyGold = (gold: Gold): boolean => (gold.type === "count" ? gold.n === 0 : gold.ids.length === 0);

// ---- totals ----

export interface Totals {
  n: number;
  correct: number;
  abstained: number;
  wrong: number;
  /** How many called one of the question's tools. */
  tool: number;
  /** The questions whose gold is not empty, and how many of those are correct. An empty
   *  gold can be matched by a reading that is wrong and finds nothing. */
  nonEmpty: number;
  nonEmptyCorrect: number;
  /** Over the questions whose gold is a set: how many there are, and their mean scores. */
  sets: number;
  precision: number | null;
  recall: number | null;
  f1: number | null;
}

export function totals(scored: Scored[]): Totals {
  const sets = scored.filter((s) => s.f1 !== undefined);
  const mean = (key: "precision" | "recall" | "f1") => (sets.length ? sets.reduce((sum, s) => sum + s[key]!, 0) / sets.length : null);
  const count = (o: Outcome) => scored.filter((s) => s.outcome === o).length;
  return {
    n: scored.length, correct: count("correct"), abstained: count("abstained"), wrong: count("wrong"), tool: scored.filter((s) => s.toolOk).length,
    nonEmpty: scored.filter((s) => !s.goldEmpty).length, nonEmptyCorrect: scored.filter((s) => !s.goldEmpty && s.outcome === "correct").length,
    sets: sets.length, precision: mean("precision"), recall: mean("recall"), f1: mean("f1"),
  };
}

/** The totals of each group, in the order the groups first appear. */
export function totalsBy<T>(items: T[], key: (item: T) => string, scored: (item: T) => Scored): [string, Totals][] {
  const groups = new Map<string, Scored[]>();
  for (const item of items) {
    const k = key(item);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(scored(item));
  }
  return [...groups].map(([k, v]) => [k, totals(v)]);
}

const pct = (part: number, n: number) => (n ? `${((100 * part) / n).toFixed(1)}%` : "-");

/** A table of totals as text: one line per label. A label with no totals is a heading.
 *  The last two columns are over the questions whose gold is not empty: how many there
 *  are, and the share of them that are correct. */
export function table(rows: [string, Totals | null][]): string {
  const head = ["", "n", "correct", "abstained", "wrong", "F1", "tool", "n*", "correct*"];
  const body = rows.map(([label, t]) =>
    t ? [label, String(t.n), pct(t.correct, t.n), pct(t.abstained, t.n), pct(t.wrong, t.n), t.f1 === null ? "-" : t.f1.toFixed(3), pct(t.tool, t.n), String(t.nonEmpty), pct(t.nonEmptyCorrect, t.nonEmpty)]
      : [label, ...head.slice(1).map(() => "")]);
  const width = head.map((_, i) => Math.max(...[head, ...body].map((r) => r[i]!.length)));
  const line = (r: string[]) => r.map((c, i) => (i === 0 ? c.padEnd(width[i]!) : c.padStart(width[i]!))).join("  ").trimEnd();
  return [line(head), ...body.map(line)].join("\n");
}
