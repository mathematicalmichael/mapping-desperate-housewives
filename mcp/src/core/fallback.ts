// The rules first, and a tuned model where the rules have no answer.
//
// The rules read a question exactly or hand it back. A small model tuned on this graph's
// questions (web/model/) reads the ones they hand back. `rulesThenModel` is that
// combination, and the one place that says it: the Ask panel shows what it returns, and
// train/bench.ts scores what it returns as "rules>tuned", so that what is measured and
// what is shipped are the same code.
//
// The tuned model is taught calls that differ from the tools' own arguments in three small
// ways (train/render.py): seasons are always "seasons", a yes-or-no question about two
// people carries the kind asked about, and a group with no steps is asked of
// follow_relationships. `asTool` turns a taught call into one the tools take.

import { modelCalls, type ModelResponse } from "./model.ts";
import { routeByRules } from "./router.ts";
import { callTool } from "./tools.ts";
import type { KnowledgeGraph, Result, ToolCall } from "./types.ts";

type Args = Record<string, unknown>;

/** No answer was claimed: no call, a call an argument of which was not understood, or a
 *  topic search. */
export const abstains = (res: Result | undefined): boolean => !res || !res.ok || res.misread.length > 0 || res.tool === "search_story";

/** A taught call as the tools take it. */
export function asTool(call: ToolCall): ToolCall {
  const { seasons, ...rest } = (call.arguments ?? {}) as Args;
  const season = seasons === undefined ? {} : { season: seasons };
  switch (call.name) {
    case "follow_relationships":
      return { name: call.name, arguments: { ...rest, ...(seasons === undefined ? {} : { seasons }) } };
    case "connection_between": {
      const { kind: _asked, ...pair } = rest;
      return { name: call.name, arguments: { ...pair, ...season } };
    }
    default:
      return { name: call.name, arguments: { ...rest, ...season } };
  }
}

/** Run a taught call. */
export const runTuned = (kg: KnowledgeGraph, call: ToolCall): Result => callTool(kg, asTool(call));

/** One reading of a question: the calls, and the result of the first. */
export interface Lookup {
  calls: ToolCall[];
  result: Result | undefined;
}

export interface Answered extends Lookup {
  /** Whose answer this is: the rules', the model's, or no one's. */
  from: "rules" | "model" | "none";
  /** The rules' own reading, whoever answered: what there is to show when no one did. */
  rules: Lookup;
}

/** Answer a question by the rules, and by the model where the rules have no answer.
 *
 *  1. The rules route the question and their first call is run.
 *  2. If that is no answer (`abstains`) and a model's response is given, the model's
 *     first call is turned into the tools' own arguments and run in its place.
 *  3. If the model has no call, or its call is no answer either, no one answered.
 *
 *  `calls` and `result` are the rules' where they answer and the model's where they do
 *  not (empty when it has no call or was not asked); `from` says whether that is an
 *  answer. Without a response this is the rules alone: `from` is then "rules" or "none",
 *  and "none" is the sign that the model is worth asking. */
export function rulesThenModel(kg: KnowledgeGraph, question: string, response?: ModelResponse): Answered {
  const calls = routeByRules(kg, question);
  const rules: Lookup = { calls, result: calls[0] ? callTool(kg, calls[0]) : undefined };
  if (!abstains(rules.result)) return { from: "rules", ...rules, rules };
  const taught = response ? modelCalls(response)[0] : undefined;
  const call = taught && asTool(taught);
  const result = call && callTool(kg, call);
  return { from: abstains(result) ? "none" : "model", calls: call ? [call] : [], result, rules };
}
