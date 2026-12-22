// Ways of putting the rules and one or two tuned models together, scored side by side.
//
//   bun train/combine.ts --model A=train/out/cache/KEY.json [--model B=...]
//                        [--questions FILE] [--split dev|test] [--by family|style]
//
// One split at a time ("all" is not taken, as train/bench.ts takes it); --by is for dev
// only.
//
// Each --model names the answers a model gave (the file train/bench.ts keeps and prints
// the place of; for the test split the file beside it ending .test.json is read). Nothing
// is asked of a model here: a question with no kept answer is an error.
//
// A source "answers" when it makes a call that the tools run with every argument
// understood (the scorer's own test); two sources "agree" when their answers are the
// same. The ways, with R the rules, A the first model and B the second:
//
//   R, A, B              each alone
//   R then A             the rules' answer, and A's where the rules have none
//   A then R             the other way round
//   R and A agree        an answer only where both answer and agree: otherwise none
//   R unless A differs   as "R then A", but none where both answer and differ
//   R then B             as "R then A", with the second model
//   A and B agree        the two models only: an answer where they agree
//   R then (A and B agree)
//                        the rules' answer, and the models' where the rules have none
//                        and the two models agree
//   two of three         the answer two of R, A, B share; none where no two agree
//   two of three, else R then A
//                        the same, falling back to "R then A" where no two agree
//   R unless A and B agree against it
//                        "R then A", but the models' answer where they agree with each
//                        other and not with the rules
//
// Only totals are printed, so the test split may be given.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { callTool, routeByRules, type Result, type ToolCall } from "../mcp/src/core/index.ts";
import type { NeedleResponse } from "../mcp/src/needle/engine.ts";
import { loadFromDisk, REPO_ROOT } from "../mcp/src/node/disk.ts";
import { abstains, parseRows, sameReading, score, type Row, type Scored } from "../mcp/eval/score.ts";
import { runTuned } from "./tuned.ts";

const args = (name: string) => process.argv.flatMap((a, i) => (a === name ? [process.argv[i + 1]!] : []));
const split = args("--split")[0] ?? "dev";
const questionsFile = args("--questions")[0] ?? resolve(REPO_ROOT, "eval/questions.jsonl");
const rows: Row[] = parseRows(readFileSync(questionsFile, "utf8"), questionsFile);
const selected = rows.filter((r) => r.split === split && r.style !== "template");
if (!selected.length) {
  const has = [...new Set(rows.map((r) => r.split))].sort().join(", ");
  console.error(`${questionsFile} has no written question of the split "${split}". Its splits: ${has}. One split at a time is scored here.`);
  process.exit(1);
}
const kg = loadFromDisk();

interface Entry {
  res: Result | undefined;
  scored: Scored;
}
const none = (row: Row): Entry => ({ res: undefined, scored: score(row, [], undefined) });
/** One source's answer to one question. An error's text may quote the question, so for a
 *  held-out one only its id is given (as in mcp/eval/bench.ts). */
const entry = (row: Row, calls: ToolCall[], run: (call: ToolCall) => Result): Entry => {
  try {
    const res = calls[0] ? run(calls[0]) : undefined;
    return { res, scored: score(row, calls, res) };
  } catch (err) {
    if (row.split === "test") throw new Error(`scoring failed on the held-out question ${row.id}`);
    throw err;
  }
};
const has = (e: Entry) => !abstains(e.res);
// The scorer's rule, which train/bench.ts and the helpers count agreement by too.
const same = (a: Entry, b: Entry) => sameReading(a, b);
/** The answer is nobody or zero: one that two different wrong readings can both arrive at. */
const empty = (e: Entry) => e.scored.answer !== undefined && (e.scored.answer.ids ? e.scored.answer.ids.length === 0 : e.scored.answer.n === 0);

const rules: Entry[] = selected.map((row) => {
  let calls: ToolCall[];
  try {
    calls = routeByRules(kg, row.q);
  } catch (err) {
    if (row.split === "test") throw new Error(`scoring failed on the held-out question ${row.id}`);
    throw err;
  }
  return entry(row, calls, (call) => callTool(kg, call));
});
const models = args("--model").map((spec) => {
  const [name, file] = [spec.slice(0, spec.indexOf("=")), spec.slice(spec.indexOf("=") + 1)];
  const read = split === "test" ? file.replace(/\.json$/, ".test.json") : file;
  const kept = JSON.parse(readFileSync(read, "utf8")) as Record<string, NeedleResponse>;
  return {
    name,
    entries: selected.map((row) => {
      const r = kept[row.q];
      // Named by its id: the wording of a held-out question is never printed.
      if (!r) throw new Error(`${read} has no answer for question ${row.id}`);
      const calls = r.function_calls.length ? r.function_calls : (r.suppressed_calls ?? []);
      return entry(row, calls, (call) => runTuned(kg, call));
    }),
  };
});

const ways: [string, Entry[]][] = [["R: the rules", rules]];
const each = (f: (i: number) => Entry): Entry[] => selected.map((_, i) => f(i));
const [a, b] = [models[0], models[1]];
if (a) {
  const A = a.entries;
  const then = (x: Entry[], y: Entry[]) => each((i) => (has(x[i]!) ? x[i]! : y[i]!));
  ways.push([`A: ${a.name}`, A]);
  if (b) ways.push([`B: ${b.name}`, b.entries]);
  ways.push(["R then A", then(rules, A)], ["A then R", then(A, rules)]);
  ways.push(["R and A agree", each((i) => (same(rules[i]!, A[i]!) ? rules[i]! : none(selected[i]!)))]);
  ways.push(["R unless A differs", each((i) => (has(rules[i]!) && has(A[i]!) && !same(rules[i]!, A[i]!) ? none(selected[i]!) : then(rules, A)[i]!))]);
  if (b) {
    const B = b.entries;
    const two = (i: number): Entry | undefined => (same(rules[i]!, A[i]!) || same(rules[i]!, B[i]!) ? rules[i]! : same(A[i]!, B[i]!) ? A[i]! : undefined);
    ways.push(["R then B", then(rules, B)]);
    ways.push(["A and B agree", each((i) => (same(A[i]!, B[i]!) ? A[i]! : none(selected[i]!)))]);
    ways.push(["R then (A and B agree)", each((i) => (has(rules[i]!) ? rules[i]! : same(A[i]!, B[i]!) ? A[i]! : none(selected[i]!)))]);
    ways.push(["two of three", each((i) => two(i) ?? none(selected[i]!))]);
    ways.push(["two of three, else R then A", each((i) => two(i) ?? then(rules, A)[i]!)]);
    ways.push(["R unless A and B agree against it", each((i) => (same(A[i]!, B[i]!) && !same(rules[i]!, A[i]!) ? A[i]! : then(rules, A)[i]!))]);
  }
}

const pct = (n: number) => `${((100 * n) / selected.length).toFixed(1)}%`.padStart(7);
const width = Math.max(...ways.map(([name]) => name.length));
console.log(`${split}, ${selected.length} written questions${args("--questions")[0] ? ` of ${args("--questions")[0]}` : ""}`);
console.log(`${"".padEnd(width)}  correct  abstained    wrong   right of those answered`);
for (const [name, entries] of ways) {
  const count = (o: string) => entries.filter((e) => e.scored.outcome === o).length;
  const [c, n, w] = [count("correct"), count("abstained"), count("wrong")];
  console.log(`${name.padEnd(width)}  ${pct(c)}    ${pct(n)}  ${pct(w)}   ${c + w ? ((100 * c) / (c + w)).toFixed(1) : "-"}%`);
}
if (a) {
  // Where the rules answer: is the first model's agreement a sign the answer is right?
  const answered = selected.map((_, i) => i).filter((i) => has(rules[i]!));
  const right = (is: number[]) => is.filter((i) => rules[i]!.scored.outcome === "correct").length;
  const agreed = answered.filter((i) => same(rules[i]!, a.entries[i]!));
  const differed = answered.filter((i) => has(a.entries[i]!) && !same(rules[i]!, a.entries[i]!));
  const silent = answered.filter((i) => !has(a.entries[i]!));
  console.log(`\nThe rules answer ${answered.length}. A agrees on ${agreed.length} (the rules right on ${right(agreed)}), differs on ${differed.length} (the rules right on ${right(differed)}, ` +
    `A right on ${differed.filter((i) => a.entries[i]!.scored.outcome === "correct").length}), has no answer on ${silent.length} (the rules right on ${right(silent)}).`);

  const agreedEmpty = agreed.filter((i) => empty(rules[i]!));
  console.log(`Of the ${agreed.length} answers they agree on, ${agreedEmpty.length} are "nobody" or zero (right on ${right(agreedEmpty)}) and ${agreed.length - agreedEmpty.length} name someone or a number (right on ${right(agreed) - right(agreedEmpty)}).`);
  // Where the rules have no answer: what does the first model do there? Every question of the set has an
  // answer, so the rules are "wrongly silent" wherever they have none.
  const out = (e: Entry) => e.scored.outcome;
  const tally = (is: number[]) => `right on ${is.filter((i) => out(a.entries[i]!) === "correct").length}, wrong on ${is.filter((i) => out(a.entries[i]!) === "wrong").length}, silent on ${is.filter((i) => out(a.entries[i]!) === "abstained").length}`;
  const all = selected.map((_, i) => i);
  const wronglySilent = all.filter((i) => out(rules[i]!) === "abstained");
  const rulesWrong = all.filter((i) => out(rules[i]!) === "wrong");
  console.log(`The rules are wrongly silent on ${wronglySilent.length}: A is ${tally(wronglySilent)}.`);
  console.log(`The rules are wrong on ${rulesWrong.length}: A is ${tally(rulesWrong)}.`);
  // A as a check on the rules: a rules' answer is "flagged" when A answers otherwise or has no answer.
  const flagged = (i: number) => has(rules[i]!) && !same(rules[i]!, a.entries[i]!);
  const rulesRight = all.filter((i) => has(rules[i]!) && out(rules[i]!) === "correct");
  const share = (n: number, of: number) => (of ? `${((100 * n) / of).toFixed(1)}%` : "-");
  const [fw, fr] = [rulesWrong.filter(flagged).length, rulesRight.filter(flagged).length];
  console.log(`A as a check on the rules: it flags ${fw} of their ${rulesWrong.length} wrong answers (${share(fw, rulesWrong.length)}) and ${fr} of their ${rulesRight.length} right ones (${share(fr, rulesRight.length)}); of the flagged answers ${share(fw, fw + fr)} are wrong, of the unflagged ${share(rulesWrong.length - fw, rulesWrong.length - fw + rulesRight.length - fr)}.`);
  const by = args("--by")[0] as "family" | "style" | undefined;
  if (by && split === "test") console.log(`\n--by is not printed for the test split: only its totals are shown.`);
  if (by && split !== "test") {
    const groups = [...new Set(selected.map((r) => String(r[by])))].sort();
    console.log(`\nBy ${by}: questions, the rules right / silent / wrong, A right / silent / wrong, "R then A" right / wrong, and A on the rules' wrongly silent ones`);
    for (const g of groups) {
      const is = all.filter((i) => String(selected[i]![by]) === g);
      const n = (es: Entry[], o: string) => String(is.filter((i) => out(es[i]!) === o).length).padStart(5);
      const then = is.map((i) => (has(rules[i]!) ? rules[i]! : a.entries[i]!));
      const t = (o: string) => String(then.filter((e) => out(e) === o).length).padStart(5);
      console.log(`${g.padEnd(14)} ${String(is.length).padStart(5)}  ${n(rules, "correct")}${n(rules, "abstained")}${n(rules, "wrong")}  ${n(a.entries, "correct")}${n(a.entries, "abstained")}${n(a.entries, "wrong")}  ${t("correct")}${t("wrong")}   ${tally(is.filter((i) => out(rules[i]!) === "abstained"))}`);
    }
  }
}
