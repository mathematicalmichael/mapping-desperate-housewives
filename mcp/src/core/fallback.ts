// The rules and a tuned model, each reading the question, and which reading comes first.
//
// The rules read a question exactly or hand it back. A small model tuned on this graph's
// questions (web/model/) reads every question as well. Where the rules hand one back the
// model's reading is the answer; where both answer and differ, one is shown and the other
// is a click away. `rulesThenModel` is that combination, and the one place that says it:
// the Ask panel shows what it returns, and train/bench.ts scores what it returns as
// "rules>tuned", so that what is measured and what is shipped are the same code.
//
// The tuned model is taught calls that differ from the tools' own arguments in three small
// ways (train/render.py): seasons are always "seasons", a yes-or-no question about two
// people carries the kind asked about, and a group with no steps is asked of
// follow_relationships. `asTool` turns a taught call into one the tools take.

import { sameAnswer } from "./answer.ts";
import { modelCalls, type ModelResponse } from "./model.ts";
import { routeByRules, wordsNotRead } from "./router.ts";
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
  /** Both answered and said the same. */
  agreed?: boolean;
  /** Both answered and said different things: the reading that is not the answer, for
   *  the one who asked to switch to. */
  other?: Lookup & { from: "rules" | "model" };
  /** Why the model's reading comes first where the two differ: the words of the question
   *  the rules read nothing by. */
  unread?: string[];
}

/** Answer a question by the rules and by the model, and say which reading comes first.
 *
 *  1. The rules route the question and their first call is run. The model's first call,
 *     where a response is given, is turned into the tools' own arguments and run.
 *  2. Where only one of the two is an answer (`abstains`), that one is the answer; where
 *     neither is, no one answered.
 *  3. Where both are and they say the same (`sameAnswer`), it is the rules' answer, and
 *     `agreed` says the model read it the same way.
 *  4. Where they say different things, one is the answer and the other is `other`. The
 *     rules come first, unless they read nothing by some word of the question
 *     (`wordsNotRead`) and saw no typing error in it: then the model does, and `unread`
 *     has the words.
 *
 *  Step 4 is measured, not reasoned (train/README.md). On 1,800 questions kept out of
 *  training and out of the rules' tuning the two differed on 104, each right on 50; with
 *  a word unread the model was right in 19 of 20 and the rules in none. A mistyped word
 *  is unread too, and there the rules are the better reader: on the dev questions with
 *  typing errors in their words the model alone is right 85.5% of the time against the
 *  rules' 94.5% (81.1% against 89.8% on the second test set's copy, whose totals are
 *  where the need for this was first seen), so a question the rules had to respell
 *  stays theirs.
 *
 *  `calls` and `result` are the answer's (the model's when no one answered: empty when it
 *  has no call or was not asked). Without a response this is the rules alone: `from` is
 *  then "rules" or "none". */
export function rulesThenModel(kg: KnowledgeGraph, question: string, response?: ModelResponse): Answered {
  const calls = routeByRules(kg, question);
  const rules: Lookup = { calls, result: calls[0] ? callTool(kg, calls[0]) : undefined };
  const taught = response ? modelCalls(response)[0] : undefined;
  const call = taught && asTool(taught);
  const model: Lookup = { calls: call ? [call] : [], result: call && callTool(kg, call) };
  if (abstains(rules.result)) return { from: abstains(model.result) ? "none" : "model", ...model, rules };
  if (abstains(model.result)) return { from: "rules", ...rules, rules };
  if (sameAnswer(rules.result!, model.result!)) return { from: "rules", ...rules, rules, agreed: true };
  const unread = wordsNotRead(kg, question);
  const mistyped = !!(calls[0]!.respelt?.length || calls[0]!.unread?.length);
  if (!unread.length || mistyped) return { from: "rules", ...rules, rules, other: { from: "model", ...model } };
  return { from: "model", ...model, rules, other: { from: "rules", ...rules }, unread };
}
