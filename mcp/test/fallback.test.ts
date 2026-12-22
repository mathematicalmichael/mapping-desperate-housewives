import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { abstains, answerOf, asTool, callTool, MODEL_BYTES, MODEL_MAX_NEW_TOKENS, modelCalls, routeByRules, rulesThenModel, runTuned, sameAnswer, TOOLS, wordsNotRead } from "../src/core/index.ts";
import type { ToolCall } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
const call = (name: string, args: Record<string, unknown>): ToolCall => ({ name, arguments: args });
// A question the rules read, and two they hand back: one as a topic search, one with no call at all.
const READ = "who is Fay?";
const SEARCHED = "does faye have any enemies";
const NOTHING = "";

describe("the rules first, and the model where the rules have no answer", () => {
  test("these are the questions the tests take them for", () => {
    expect(abstains(callTool(kg, routeByRules(kg, READ)[0]!))).toBe(false);
    expect(routeByRules(kg, SEARCHED)[0]!.name).toBe("search_story");
    expect(routeByRules(kg, NOTHING)).toEqual([]);
  });

  test("the rules answer, and the model has no answer or reads the same lookup otherwise: the answer is the rules'", () => {
    const rules = routeByRules(kg, READ);
    for (const response of [undefined, { function_calls: [] }, { function_calls: [call("relationships_of", { character: "Ada Vale", kind: "friends" })] }]) {
      const a = rulesThenModel(kg, READ, response);
      expect(a.from).toBe("rules");
      expect(a.calls).toEqual(rules);
      expect(a.result).toEqual(callTool(kg, rules[0]!));
      expect(a.rules).toEqual({ calls: a.calls, result: a.result });
    }
  });

  test("both answer and say the same: the rules' answer, and no second reading", () => {
    const rules = routeByRules(kg, READ);
    // The same call, and another lookup that reaches the same people.
    for (const taught of [rules[0]!, call("follow_relationships", { start: "Ada Vale", steps: "kids" })]) {
      const q = taught === rules[0] ? READ : "Ada's kids";
      const a = rulesThenModel(kg, q, { function_calls: [taught] });
      expect(a.from).toBe("rules");
      expect(a.agreed).toBe(true);
      expect(a.other).toBeUndefined();
      expect(a.calls).toEqual(routeByRules(kg, q));
    }
  });

  test("both answer and differ, with the same lookup and every word read: the rules' reading first, the model's to switch to", () => {
    const taught = call("relationships_of", { character: "Ada Vale", kind: "friends" });
    const a = rulesThenModel(kg, READ, { function_calls: [taught] });
    expect(a.from).toBe("rules");
    expect(a.agreed).toBeUndefined();
    expect(a.unread).toBeUndefined();
    expect(a.other).toEqual({ from: "model", calls: [taught], result: callTool(kg, taught) });
  });

  test("both answer and differ, and the rules read nothing by a word: the model's reading first, and why", () => {
    const q = "Ada Vale's husband, who shot him";
    expect(wordsNotRead(kg, q)).toEqual(["shot"]);
    const rules = routeByRules(kg, q);
    expect(rules).toEqual([call("relationships_of", { character: "Ada Vale", kind: "husband" })]);
    const taught = call("follow_relationships", { start: "Ada Vale", steps: "husband, killed by" });
    const a = rulesThenModel(kg, q, { function_calls: [taught] });
    expect(a.from).toBe("model");
    expect(a.calls).toEqual([taught]);
    expect(a.unread).toEqual(["shot"]);
    expect(a.other).toEqual({ from: "rules", calls: rules, result: callTool(kg, rules[0]!) });
    expect(a.rules).toEqual({ calls: rules, result: callTool(kg, rules[0]!) });
  });

  test("another lookup is no reason to put the model first, and nor is an unread word in a question the rules had to respell", () => {
    const other = call("follow_relationships", { start: "Fay Brook", steps: "victims" });
    expect(rulesThenModel(kg, READ, { function_calls: [other] }).from).toBe("rules");
    // "husbnd" is respelt, so "shot" is not taken for a word the rules should have read.
    const q = "Ada Vale's husbnd, who shot him";
    expect(routeByRules(kg, q)[0]!.respelt).toEqual([{ typed: "husbnd", read: "husband" }]);
    const a = rulesThenModel(kg, q, { function_calls: [call("follow_relationships", { start: "Ada Vale", steps: "husband, killed by" })] });
    expect(a.from).toBe("rules");
    expect(a.other!.from).toBe("model");
    expect(a.unread).toBeUndefined();
  });

  test("the same answer is the same people, the same number, or the same relationships, as either result is shown", () => {
    const run = (name: string, args: Record<string, unknown>) => callTool(kg, call(name, args));
    const kids = run("relationships_of", { character: "Ada Vale", kind: "kids" });
    expect(sameAnswer(kids, run("follow_relationships", { start: "Ada Vale", steps: "kids" }))).toBe(true);
    expect(sameAnswer(kids, run("follow_relationships", { start: "Ada Vale", steps: "kids", show: "count" }))).toBe(true);
    expect(sameAnswer(kids, run("relationships_of", { character: "Ada Vale", kind: "friends" }))).toBe(false);
    expect(sameAnswer(kids, run("follow_relationships", { start: "Ada Vale", steps: "friends", show: "count" }))).toBe(false);
  });

  test("two counts asked of several people at once say the same when each person's number is the same, and then there is no second reading", () => {
    const count = (start: string, steps: string) => callTool(kg, call("follow_relationships", { start, steps, show: "count" }));
    const both = count("Ada, Fay", "any");
    // A number for each of the two, and no one number: no answer of the type it is shown as.
    expect(answerOf(both, "count")).toBeUndefined();
    expect(sameAnswer(both, count("Ada, Fay", "any"))).toBe(true);
    expect(sameAnswer(both, count("Fay, Ada", "any"))).toBe(true);
    expect(sameAnswer(both, count("Ada, Fay", "friends"))).toBe(false); // other numbers
    expect(sameAnswer(both, count("Ada", "any"))).toBe(false); // one of the two people
    const q = "how many friends do Ada and Fay have";
    const rules = routeByRules(kg, q);
    expect(answerOf(callTool(kg, rules[0]!), "count")).toBeUndefined();
    const a = rulesThenModel(kg, q, { function_calls: [rules[0]!] });
    expect(a.from).toBe("rules");
    expect(a.agreed).toBe(true);
    expect(a.other).toBeUndefined();
  });

  test.each([SEARCHED, NOTHING])("the rules have no answer and the model has a call: the answer is the model's, as the tools take it (%j)", (q) => {
    const taught = call("relationships_of", { character: "Fay Brook", kind: "enemies", seasons: "2" });
    const a = rulesThenModel(kg, q, { function_calls: [taught] });
    expect(a.from).toBe("model");
    expect(a.calls).toEqual([call("relationships_of", { character: "Fay Brook", kind: "enemies", season: "2" })]);
    expect(a.result).toEqual(callTool(kg, a.calls[0]!));
    expect(a.result).toEqual(runTuned(kg, taught));
    expect(abstains(a.result)).toBe(false);
    // The rules' own reading is still there to show.
    expect(a.rules.calls).toEqual(routeByRules(kg, q));
  });

  test("only the model's first call is run", () => {
    const a = rulesThenModel(kg, SEARCHED, { function_calls: [call("relationships_of", { character: "Fay Brook" }), call("relationships_of", { character: "Ada Vale" })] });
    expect(a.calls).toEqual([call("relationships_of", { character: "Fay Brook" })]);
  });

  test("the rules have no answer and the model has no call: no one answered", () => {
    for (const response of [undefined, { function_calls: [] }, { function_calls: [], suppressed_calls: [] }]) {
      const a = rulesThenModel(kg, SEARCHED, response);
      expect(a.from).toBe("none");
      expect(a.calls).toEqual([]);
      expect(a.result).toBeUndefined();
      expect(a.rules.calls).toEqual(routeByRules(kg, SEARCHED));
      expect(a.rules.result).toEqual(callTool(kg, a.rules.calls[0]!));
    }
    expect(rulesThenModel(kg, NOTHING).rules).toEqual({ calls: [], result: undefined });
  });

  test("a call the engine withheld is used when it is all there is", () => {
    const withheld = call("relationships_of", { character: "Fay Brook", kind: "enemies" });
    const a = rulesThenModel(kg, SEARCHED, { function_calls: [], suppressed_calls: [withheld] });
    expect(a.from).toBe("model");
    expect(a.calls).toEqual([withheld]);
    // Not when the engine stands behind another.
    const stood = call("relationships_of", { character: "Ada Vale" });
    expect(rulesThenModel(kg, SEARCHED, { function_calls: [stood], suppressed_calls: [withheld] }).calls).toEqual([stood]);
    expect(modelCalls({ function_calls: [], suppressed_calls: [withheld] })).toEqual([withheld]);
    expect(modelCalls({ function_calls: [stood], suppressed_calls: [withheld] })).toEqual([stood]);
    expect(modelCalls({ function_calls: [] })).toEqual([]);
  });

  test("a model's call that is no answer either is no one's answer, and is what was run", () => {
    // A name the tools do not know, and a topic search: both are abstentions.
    for (const taught of [call("relationships_of", { character: "Zebediah" }), call("search_story", { text: "enemies" })]) {
      const a = rulesThenModel(kg, SEARCHED, { function_calls: [taught] });
      expect(a.from).toBe("none");
      expect(a.calls).toEqual([taught]);
      expect(abstains(a.result)).toBe(true);
    }
  });
});

describe("a taught call as the tools take it", () => {
  test("connection_between: the kind asked about is dropped and \"seasons\" is the tool's \"season\"", () => {
    const taught = call("connection_between", { first: "Ada Vale", second: "Ben Vale", kind: "married", seasons: "2" });
    expect(asTool(taught)).toEqual(call("connection_between", { first: "Ada Vale", second: "Ben Vale", season: "2" }));
    const a = rulesThenModel(kg, NOTHING, { function_calls: [taught] });
    expect(a.from).toBe("model");
    expect(a.calls).toEqual([call("connection_between", { first: "Ada Vale", second: "Ben Vale", season: "2" })]);
    expect(a.result!.tool).toBe("connection_between");
    expect(a.result!.misread).toEqual([]);
  });

  test("the other tools: \"seasons\" is \"season\", except where the tool's own argument is \"seasons\"", () => {
    expect(asTool(call("relationships_of", { character: "Ada Vale", kind: "friends", seasons: "1-3" }))).toEqual(call("relationships_of", { character: "Ada Vale", kind: "friends", season: "1-3" }));
    expect(asTool(call("list_relationships", { kind: "affair", seasons: "4" }))).toEqual(call("list_relationships", { kind: "affair", season: "4" }));
    expect(asTool(call("follow_relationships", { start: "Ada Vale", steps: "friends, kids", seasons: "2" }))).toEqual(call("follow_relationships", { start: "Ada Vale", steps: "friends, kids", seasons: "2" }));
    // Nothing is added where no season was said, and a call with no arguments is one.
    expect(asTool(call("relationships_of", { character: "Ada Vale" }))).toEqual(call("relationships_of", { character: "Ada Vale" }));
    expect(asTool({ name: "list_characters" } as ToolCall)).toEqual(call("list_characters", {}));
  });

  test("a group with no steps is asked of follow_relationships, which lists it", () => {
    const res = runTuned(kg, call("follow_relationships", { start: "villains" }));
    expect(abstains(res)).toBe(false);
  });
});

describe("the files the panel loads (web/model/)", () => {
  const model = resolve(import.meta.dir, "..", "..", "web", "model");
  const sums = Object.fromEntries(readFileSync(resolve(model, "SHA256SUMS"), "utf8").trim().split("\n").map((l) => l.trim().split(/\s+/).reverse() as [string, string]));

  test("the progress bar's byte count is the weights' size", () => {
    expect(statSync(resolve(model, "needle3-housewives.cact")).size).toBe(MODEL_BYTES);
  });

  test("the tool definitions are the ones the model was trained with, and read as a list of tools", () => {
    const bytes = readFileSync(resolve(model, "tools.json"));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(sums["tools.json"]!);
    const tools = JSON.parse(bytes.toString("utf8")) as { name: string }[];
    expect(tools.map((t) => t.name).sort()).toEqual(["connection_between", "follow_relationships", "list_relationships", "relationships_of", "search_story"]);
    // Each is a tool the core runs.
    for (const t of tools) expect(TOOLS.some((own) => own.name === t.name)).toBe(true);
  });

  test("the model may write as many tokens as it was measured with", () => {
    expect(MODEL_MAX_NEW_TOKENS).toBe(384);
  });
});
