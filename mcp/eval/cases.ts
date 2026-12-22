// What a case of eval/cases.json asks of a lookup, and whether a result meets it. No files,
// no model and no printing here, so that eval/run.ts and the tests can both use it.
import { callTool, routeByRules } from "../src/core/index.ts";
import type { KnowledgeGraph, Result } from "../src/core/index.ts";

export interface Outcome {
  tool: string | null;
  [key: string]: string | number | null | undefined;
}
export interface Case {
  split: string;
  q: string;
  accept: Outcome[];
  /** Characters the result must include, and ones it must leave out. */
  has?: string[];
  not?: string[];
}

/** What is wrong with the answer itself, if the case says what it should contain. */
export function wrongAnswer(res: Result | undefined, c: Case): string | undefined {
  if (!c.has && !c.not) return undefined;
  // The people the answer names: both ends of each relationship found and of each inferred
  // tie. The relationships an inferred tie rests on are its evidence, not part of the answer.
  // For follow_relationships the relationships are the paths, not the answer: the answer
  // is the people reached, the characters counted, or the characters listed.
  const follows = res?.tool === "follow_relationships";
  const names = new Set([
    ...(follows ? [] : res?.relationships ?? []).flatMap((r) => [r.source.name, r.target.name]),
    ...(res?.inferred ?? []).flatMap((i) => [i.self.name, i.other.name]),
    ...(res?.characters ?? []).map((ch) => ch.name),
    ...(res?.tally ? res.tally.map((t) => t.character.name) : (res?.groups ?? []).flatMap((g) => g.people.map((p) => p.character.name))),
  ]);
  const missing = (c.has ?? []).filter((n) => !names.has(n));
  const extra = (c.not ?? []).filter((n) => names.has(n));
  if (!missing.length && !extra.length) return undefined;
  return [missing.length ? `missing ${missing.join(", ")}` : "", extra.length ? `should not include ${extra.join(", ")}` : ""].filter(Boolean).join("; ");
}

const FILTERS = ["character", "first", "second", "kind", "group", "season", "start", "steps", "show", "seasons", "limit"];
const norm = (s: unknown) => String(s ?? "").toLowerCase();

/** Does what the lookup understood equal an accepted outcome? Filters the outcome does
 *  not mention must be absent: an extra season or kind narrows the answer wrongly. */
export function matches(res: Result | undefined, want: Outcome): boolean {
  if (want.tool === null) return !res || !res.ok || res.highlight.nodes.length === 0;
  if (!res || res.tool !== want.tool || !res.ok) return false;
  for (const key of FILTERS) {
    if (norm(res.understood[key]) !== norm(want[key])) {
      // connection_between is symmetric
      const swapped = res.tool === "connection_between" && norm(res.understood.first) === norm(want.second) && norm(res.understood.second) === norm(want.first);
      if (!swapped) return false;
    }
  }
  const text = want["text~"];
  if (text !== undefined && !String(text).split(" ").every((w) => norm(res.understood.text).includes(w))) return false;
  return true;
}

/** Do the rules read this case as it asks, and answer it as it asks? */
export function passesByRules(kg: KnowledgeGraph, c: Case): boolean {
  const calls = routeByRules(kg, c.q);
  const res = calls[0] ? callTool(kg, calls[0]) : undefined;
  return c.accept.some((want) => matches(res, want)) && !wrongAnswer(res, c);
}
