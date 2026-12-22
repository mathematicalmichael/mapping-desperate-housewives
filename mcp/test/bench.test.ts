import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { callTool } from "../src/core/index.ts";
import type { Result } from "../src/core/index.ts";
import { abstains, answerOf, emptyGold, equalsGold, parseRows, prf, sameReading, sameScored, score, table, totals, type Scored } from "../eval/score.ts";
import { loadFromDisk } from "../src/node/disk.ts";
import { fixture } from "./fixture.ts";

const kg = fixture();
const run = (name: string, args: Record<string, unknown>): Result => callTool(kg, { name, arguments: args });
const sorted = (ids: string[] | undefined) => ids && [...ids].sort();

describe("the answer a result gives, in the gold's type", () => {
  test("people: follow_relationships", () => {
    expect(answerOf(run("follow_relationships", { start: "Ada", steps: "husband, killed by" }), "people")).toEqual({ ids: ["fay"] });
    // Several start members: everyone any of them reaches, once.
    expect(sorted(answerOf(run("follow_relationships", { start: "Ada, Fay", steps: "any" }), "people")!.ids)).toEqual(["ben", "ben2", "cal", "dee", "gus"]);
    expect(answerOf(run("follow_relationships", { start: "Ada and Fay", show: "common" }), "people")).toEqual({ ids: ["ben"] });
    expect(answerOf(run("follow_relationships", { steps: "any", show: "none" }), "people")).toEqual({ ids: ["hal"] });
    expect(answerOf(run("follow_relationships", { start: "outsiders", seasons: 3 }), "people")).toEqual({ ids: ["gus"] });
    // Shown as a count of several, the people counted; as a ranking, the members it lists.
    expect(sorted(answerOf(run("follow_relationships", { start: "Ada, Fay", steps: "any", show: "count" }), "people")!.ids)).toEqual(["ben", "ben2", "cal", "dee", "gus"]);
    expect(answerOf(run("follow_relationships", { show: "rank", limit: 2 }), "people")).toEqual({ ids: ["ada", "ben"] });
  });

  test("people: the other tools", () => {
    expect(answerOf(run("relationships_of", { character: "Ada", kind: "friends" }), "people")).toEqual({ ids: ["dee"] });
    expect(sorted(answerOf(run("relationships_of", { character: "Ben Vale" }), "people")!.ids)).toEqual(["ada", "fay"]);
    expect(sorted(answerOf(run("list_characters", { group: "outsiders" }), "people")!.ids)).toEqual(["eli", "gus", "hal"]);
    expect(sorted(answerOf(run("list_relationships", { kind: "killed" }), "people")!.ids)).toEqual(["ben", "fay"]);
    // How two people are connected names nobody as an answer.
    expect(answerOf(run("connection_between", { first: "Ada", second: "Ben Vale" }), "people")).toBeUndefined();
  });

  test("people: an inferred tie counts, by its other end", () => {
    const real = loadFromDisk();
    const res = callTool(real, { name: "relationships_of", arguments: { character: "Julie Mayer", kind: "grandparents" } });
    expect(res.inferred!.length).toBeGreaterThan(0);
    const ids = answerOf(res, "people")!.ids!;
    for (const i of res.inferred!) expect(ids).toContain(i.other.id);
    expect(ids).not.toContain(res.characters[0]!.id);
  });

  test("count", () => {
    expect(answerOf(run("follow_relationships", { start: "Ada", steps: "any", show: "count" }), "count")).toEqual({ n: 4 });
    expect(answerOf(run("follow_relationships", { start: "outsiders", show: "count" }), "count")).toEqual({ n: 3 });
    // One number is asked for, and several start members give several.
    expect(answerOf(run("follow_relationships", { start: "Ada, Fay", steps: "any", show: "count" }), "count")).toBeUndefined();
    // Anything else: the size of its people answer.
    expect(answerOf(run("follow_relationships", { start: "Ada", steps: "any" }), "count")).toEqual({ n: 4 });
    expect(answerOf(run("relationships_of", { character: "Ada" }), "count")).toEqual({ n: 4 });
    expect(answerOf(run("connection_between", { first: "Ada", second: "Ben Vale" }), "count")).toBeUndefined();
  });

  test("top: everyone tied for first place, with their number", () => {
    expect(answerOf(run("follow_relationships", { show: "rank" }), "top")).toEqual({ ids: ["ada"], n: 4 });
    expect(sorted(answerOf(run("follow_relationships", { start: "Ben Vale, Fay, Dee", show: "rank" }), "top")!.ids)).toEqual(["ben", "dee", "fay"]);
    expect(answerOf(run("follow_relationships", { start: "Hal", steps: "any", show: "rank" }), "top")).toEqual({ ids: [], n: 0 });
    expect(answerOf(run("follow_relationships", { start: "Ada", steps: "any" }), "top")).toBeUndefined();
    expect(answerOf(run("relationships_of", { character: "Ada" }), "top")).toBeUndefined();
  });

  test("relationships", () => {
    expect(answerOf(run("connection_between", { first: "Ada", second: "Ben Vale" }), "relationships")).toEqual({ ids: ["ada-ben-spouse"] });
    // A path through other people is not a relationship between the two.
    const path = run("connection_between", { first: "Cal", second: "Gus" });
    expect(path.paths!.length).toBeGreaterThan(0);
    expect(answerOf(path, "relationships")).toEqual({ ids: [] });
    expect(answerOf(run("connection_between", { first: "Ada", second: "Hal" }), "relationships")).toEqual({ ids: [] });
    expect(answerOf(run("list_relationships", { kind: "killed" }), "relationships")).toEqual({ ids: ["fay-ben-killer"] });
    expect(answerOf(run("relationships_of", { character: "Ada", kind: "friends" }), "relationships")).toEqual({ ids: ["ada-dee-friend"] });
    // The relationships a chain goes by are its paths, not its answer.
    expect(answerOf(run("follow_relationships", { start: "Ada", steps: "husband" }), "relationships")).toBeUndefined();
  });
});

describe("correct, abstained or wrong", () => {
  const call = (name: string, args: Record<string, unknown>) => [{ name, arguments: args }];
  const judged = (gold: Parameters<typeof score>[0]["gold"], tools: string[], name: string, args: Record<string, unknown>) => score({ gold, tools }, call(name, args), run(name, args));

  test("abstained: no call, not ok, an argument not understood, a topic search", () => {
    expect(abstains(undefined)).toBe(true);
    expect(abstains(run("relationships_of", { character: "Zebediah" }))).toBe(true);
    expect(abstains(run("relationships_of", { character: "Ada", season: "the early ones" }))).toBe(true);
    expect(abstains(run("search_story", { text: "poison" }))).toBe(true);
    expect(abstains(run("relationships_of", { character: "Ada" }))).toBe(false);
    expect(score({ gold: { type: "people", ids: [] }, tools: ["relationships_of"] }, [], undefined)).toEqual({ outcome: "abstained", tool: null, toolOk: false, answer: undefined, goldEmpty: true, precision: 0, recall: 0, f1: 0 });
    // It is decided before the answer is read: this lists the right people and says a season was not understood.
    const unsure = judged({ type: "people", ids: ["dee"] }, ["relationships_of"], "relationships_of", { character: "Ada", kind: "friends", season: "the early ones" });
    expect(unsure.outcome).toBe("abstained");
    expect(unsure.toolOk).toBe(true);
  });

  test("correct: sets as sets, a count by its number, a top by its people and their number", () => {
    expect(judged({ type: "people", ids: ["dee", "cal", "ben2", "ben"] }, ["follow_relationships"], "follow_relationships", { start: "Ada", steps: "any" })).toMatchObject({ outcome: "correct", toolOk: true, f1: 1 });
    expect(judged({ type: "people", ids: [] }, ["follow_relationships"], "follow_relationships", { start: "Hal", steps: "any" })).toMatchObject({ outcome: "correct", precision: 1, recall: 1, f1: 1 });
    const counted = judged({ type: "count", n: 4 }, ["follow_relationships"], "follow_relationships", { start: "Ada", steps: "any", show: "count" });
    expect(counted.outcome).toBe("correct");
    expect(counted.f1).toBeUndefined();
    expect(judged({ type: "top", ids: ["ada"], n: 4 }, ["follow_relationships"], "follow_relationships", { show: "rank" }).outcome).toBe("correct");
    expect(judged({ type: "top", ids: ["ada"], n: 3 }, ["follow_relationships"], "follow_relationships", { show: "rank" })).toMatchObject({ outcome: "wrong", f1: 1 });
    expect(judged({ type: "relationships", ids: ["ada-ben-spouse"] }, ["connection_between"], "connection_between", { first: "Ada", second: "Ben Vale" }).outcome).toBe("correct");
  });

  test("wrong: an answer that is not the gold, or none of the gold's type", () => {
    const partial = judged({ type: "people", ids: ["dee", "cal"] }, ["relationships_of"], "follow_relationships", { start: "Ada", steps: "any" });
    expect(partial).toMatchObject({ outcome: "wrong", toolOk: false, precision: 0.5, recall: 1 });
    expect(partial.f1).toBeCloseTo(2 / 3);
    expect(judged({ type: "count", n: 3 }, ["follow_relationships"], "follow_relationships", { start: "Ada", steps: "any", show: "count" }).outcome).toBe("wrong");
    expect(judged({ type: "people", ids: [] }, ["relationships_of"], "connection_between", { first: "Ada", second: "Ben Vale" })).toMatchObject({ outcome: "wrong", answer: undefined, f1: 0 });
  });

  test("precision, recall and F1", () => {
    expect(prf([], [])).toEqual({ precision: 1, recall: 1, f1: 1 });
    expect(prf([], ["a"])).toEqual({ precision: 0, recall: 0, f1: 0 });
    expect(prf(["a"], [])).toEqual({ precision: 0, recall: 0, f1: 0 });
    expect(prf(["a", "b", "b"], ["b", "c"])).toEqual({ precision: 0.5, recall: 0.5, f1: 0.5 });
    expect(equalsGold({ ids: ["b", "a"] }, { type: "people", ids: ["a", "b"] })).toBe(true);
    expect(equalsGold(undefined, { type: "people", ids: [] })).toBe(false);
  });

  test("totals, and their table", () => {
    const t = totals([
      { outcome: "correct", tool: "a", toolOk: true, answer: { ids: [] }, goldEmpty: true, precision: 1, recall: 1, f1: 1 },
      { outcome: "wrong", tool: "b", toolOk: false, answer: { ids: ["x"] }, goldEmpty: false, precision: 0, recall: 0, f1: 0 },
      { outcome: "abstained", tool: null, toolOk: false, answer: undefined, goldEmpty: false },
      { outcome: "correct", tool: "a", toolOk: true, answer: { n: 2 }, goldEmpty: false },
    ]);
    // Three of the four have a gold that is not empty, and one of those three is correct.
    expect(t).toEqual({ n: 4, correct: 2, abstained: 1, wrong: 1, tool: 2, nonEmpty: 3, nonEmptyCorrect: 1, sets: 2, precision: 0.5, recall: 0.5, f1: 0.5 });
    expect(table([["all", t], ["by family", null]]).split("\n")).toEqual([
      "           n  correct  abstained  wrong     F1   tool  n*  correct*",
      "all        4    50.0%      25.0%  25.0%  0.500  50.0%   3     33.3%",
      "by family",
    ]);
    expect(emptyGold({ type: "count", n: 0 })).toBe(true);
    expect(emptyGold({ type: "top", ids: ["a"], n: 0 })).toBe(false);
  });
});

describe("two scored answers are the same", () => {
  test("the same people in another order, or with one given twice", () => {
    expect(sameScored({ ids: ["a", "b", "c"] }, { ids: ["c", "a", "b"] })).toBe(true);
    expect(sameScored({ ids: ["a", "b"] }, { ids: ["b", "a", "b"] })).toBe(true);
    expect(sameScored({ ids: ["a", "b"], n: 2 }, { ids: ["b", "a"], n: 2 })).toBe(true);
  });
  test("other people, another number, or a set against a number are not", () => {
    expect(sameScored({ ids: ["a", "b"] }, { ids: ["a", "c"] })).toBe(false);
    expect(sameScored({ ids: ["a", "b"] }, { ids: ["a"] })).toBe(false);
    expect(sameScored({ n: 2 }, { n: 3 })).toBe(false);
    expect(sameScored({ ids: ["a", "b"], n: 2 }, { ids: ["a", "b"], n: 3 })).toBe(false);
    expect(sameScored({ ids: ["a", "b"] }, { n: 2 })).toBe(false);
    expect(sameScored({ ids: [] }, undefined)).toBe(false);
  });
  test("it goes with the scorer: two answers that both equal the gold are the same", () => {
    const gold = { type: "people" as const, ids: ["a", "b"] };
    const [x, y] = [{ ids: ["b", "a"] }, { ids: ["a", "b", "a"] }];
    expect(equalsGold(x, gold) && equalsGold(y, gold)).toBe(true);
    expect(sameScored(x, y)).toBe(true);
  });
});

describe("two sources give a question the same answer", () => {
  // A result with what it says in the type asked for, as the scorer would hand it over.
  const as = (res: Result | undefined, type: "people" | "top") => ({ res, scored: { answer: res && answerOf(res, type) } as Scored });
  const killer = run("follow_relationships", { start: "Ada", steps: "husband, killed by" });
  const again = run("follow_relationships", { start: "Ada", steps: "husband, killed by" });
  const others = run("follow_relationships", { start: "Ada, Fay", steps: "any" });
  test("by their scored answers where there is one", () => {
    expect(sameReading(as(killer, "people"), as(again, "people"))).toBe(true);
    expect(sameReading(as(killer, "people"), as(others, "people"))).toBe(false);
  });
  test("where neither holds an answer of the gold's type, by what each shows", () => {
    // A ranking was asked for and both gave a list: no scored answer on either side.
    expect(as(killer, "top").scored.answer).toBeUndefined();
    expect(as(others, "top").scored.answer).toBeUndefined();
    expect(sameReading(as(killer, "top"), as(again, "top"))).toBe(true);
    expect(sameReading(as(killer, "top"), as(others, "top"))).toBe(false);
  });
  test("two counts asked of several people at once, which hold no answer of the type they are shown as, by each person's number", () => {
    const [x, y] = ["Ada, Fay", "Fay, Ada"].map((start) => run("follow_relationships", { start, steps: "any", show: "count" }));
    const fewer = run("follow_relationships", { start: "Ada, Fay", steps: "friends", show: "count" });
    expect(x!.ok).toBe(true);
    expect(answerOf(x!, "count")).toBeUndefined();
    expect(as(x, "top").scored.answer).toBeUndefined();
    expect(sameReading(as(x, "top"), as(x, "top"))).toBe(true);
    expect(sameReading(as(x, "top"), as(y, "top"))).toBe(true);
    expect(sameReading(as(x, "top"), as(fewer, "top"))).toBe(false);
    expect(sameReading(as(x, "top"), as(killer, "top"))).toBe(false);
  });
  test("never where one of the two has no answer", () => {
    expect(sameReading(as(killer, "people"), as(undefined, "people"))).toBe(false);
    expect(sameReading(as(undefined, "people"), as(undefined, "people"))).toBe(false);
  });
});

describe("reading a question file", () => {
  test("a line that is not JSON is named by its number, and none of it is quoted", () => {
    const text = '{"id":"a"}\n\n{"id":"b", "q":"a secret wording\n';
    expect(parseRows<{ id: string }>('{"id":"a"}\n\n{"id":"b"}\n', "f.jsonl").map((r) => r.id)).toEqual(["a", "b"]);
    let message = "";
    try { parseRows(text, "f.jsonl"); } catch (e) { message = (e as Error).message; }
    expect(message).toBe("f.jsonl, line 3: not JSON");
  });
});

describe("bun eval/bench.ts", () => {
  test("for the held-out split it gives totals and nothing else", () => {
    const dir = mkdtempSync(join(tmpdir(), "bench-"));
    try {
      const questions = join(dir, "questions.jsonl");
      const out = join(dir, "out.json");
      const row = (id: string, split: string, q: string, gold: unknown, tools: string[]) => JSON.stringify({ id, form: id.split("/")[0], family: "hop", split, style: "template", q, gold, tools });
      writeFileSync(questions, [
        row("open-001/template", "dev", "Who killed Martha Huber?", { type: "people", ids: ["paul"] }, ["relationships_of"]),
        row("held-001/template", "test", "Who killed Rex Van de Kamp?", { type: "people", ids: ["george"] }, ["relationships_of"]),
      ].join("\n"));
      const mcp = resolve(import.meta.dir, "..");
      const done = Bun.spawnSync([process.execPath, "eval/bench.ts", "--questions", questions, "--split", "all", "--mode", "rules", "--verbose", "--json", out], { cwd: mcp });
      const printed = done.stdout.toString() + done.stderr.toString();
      expect(done.exitCode).toBe(0);
      const written = readFileSync(out, "utf8");

      // The open question is shown in full, and scored.
      expect(printed).toContain("== rules · dev · 1 question ==");
      expect(printed).toContain("open-001/template  Who killed Martha Huber?");
      expect(printed).toMatch(/correct\s+open-001/);
      const json = JSON.parse(written);
      expect(json.entries.map((e: { id: string }) => e.id)).toEqual(["open-001/template"]);
      expect(json.entries[0]).toMatchObject({ outcome: "correct", tool: "relationships_of", toolOk: true, answer: { ids: ["paul"] } });

      // The held-out one is counted, and nothing of it is printed or written.
      expect(printed).toContain("== rules · test · 1 question ==");
      expect(json.totals.map((b: { split: string; all: { n: number } }) => [b.split, b.all.n])).toEqual([["dev", 1], ["test", 1]]);
      for (const text of [printed, written]) {
        expect(text).not.toContain("Rex");
        expect(text).not.toContain("held-001");
        expect(text).not.toContain("george");
      }

      // Asked for alone, the held-out split still prints only totals.
      const alone = Bun.spawnSync([process.execPath, "eval/bench.ts", "--questions", questions, "--split", "test", "--mode", "rules", "--verbose"], { cwd: mcp });
      const text = alone.stdout.toString() + alone.stderr.toString();
      expect(text).toContain("== rules · test · 1 question ==");
      expect(text).not.toContain("Rex");
      expect(text).not.toContain("held-001");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
