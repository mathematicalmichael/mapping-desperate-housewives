// Score a tuned Needle on the evaluation questions, beside the rules.
//
//   bun train/bench.ts --weights train/out/closed.cact [--tools train/out/closed.tools.json]
//                      (the tools the model was trained with; without --tools, web/model/tools.json,
//                      the tools of the model that ships)
//                      [--split dev|test|all]   default dev
//                      [--jobs N]               processes asking the model at once; default 3
//                      [--max-new N]            tokens the model may write per question; default 384
//                      [--verbose]              each dev question that is not correct
//                      [--questions FILE]       other questions in the same form, such as
//                                               eval/questions.typos-words.jsonl
//                      [--rules-only]           no model: the rules' scores on those questions
//                      [--agree FILE]           a second model's kept answers: the model's call
//                                               counts only where the second wrote the same call
//                                               (the same tool and arguments, in whatever order
//                                               the arguments are written; not "the same answer").
//                                               For the test split the file beside it ending
//                                               .test.json is read
//                      [--answers FILE]         in place of --weights: the model's answers as an
//                                               earlier run kept them (it prints where)
//                      [--rows FILE]            write one line per question that is not held
//                                               out: both calls, both outcomes, whether the
//                                               answers are the same (null where one of the
//                                               two has no answer), and the words of the
//                                               question that the rules read nothing by
//
// Four ways of answering are scored on the same questions:
//
//   tuned        the tuned model's call, run by the tools (train/tuned.ts)
//   rules        the rules' call, as mcp/eval/bench.ts scores it
//   rules>tuned  what the Ask panel shows first with the model on: the rules' answer,
//                the model's where the rules have none, and where the two differ the one
//                core/fallback.ts puts first. How often the other reading, a click away,
//                is the right one is printed under the tables.
//   tuned>rules  the model's answer, and the rules' where the model has none
//
// "Has none" is the scorer's abstention: no call, a call an argument of which was not
// understood, or a topic search. As in mcp/eval/bench.ts, the test split is held out:
// only its totals are printed, and its answers are cached in a file of their own.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import { MODEL_MAX_NEW_TOKENS, modelCalls, rulesThenModel, sameAnswer, wordsNotRead, type Result, type ToolCall } from "../mcp/src/core/index.ts";
import { NeedleEngine, type CreateCactus, type NeedleResponse } from "../mcp/src/needle/engine.ts";
import { loadFromDisk, REPO_ROOT } from "../mcp/src/node/disk.ts";
import { abstains, parseRows, sameReading, score, table, totals, totalsBy, type Row, type Scored, type Totals } from "../mcp/eval/score.ts";
import { runTuned } from "./tuned.ts";

const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const HELD_OUT = "test";

interface Job {
  weights: string;
  tools: unknown[];
  maxNew: number;
  questions: string[];
}
type Withheld = NeedleResponse & { validation?: { negation?: boolean; ungrounded?: string[]; rules?: string[] } };

async function engineFor(job: Pick<Job, "weights" | "tools">): Promise<NeedleEngine> {
  const vendor = resolve(REPO_ROOT, "web/vendor/cactus");
  const createCactus = createRequire(import.meta.url)(join(vendor, "cactus.js")) as CreateCactus;
  return NeedleEngine.load(createCactus, { wasmBinary: readFileSync(join(vendor, "cactus.wasm")), model: readFileSync(job.weights), tools: job.tools });
}

if (process.argv.includes("--worker")) {
  const job = JSON.parse(await Bun.stdin.text()) as Job;
  const engine = await engineFor(job);
  const answers: Record<string, NeedleResponse> = {};
  for (const q of job.questions) answers[q] = engine.complete(q, job.maxNew);
  process.stdout.write(JSON.stringify(answers));
  process.exit(0);
}

const rulesOnly = process.argv.includes("--rules-only");
const weights = arg("--weights") ?? "";
const answers = arg("--answers");
if (!rulesOnly && !answers && !existsSync(weights)) throw new Error("--weights takes a .cact file");
// Without --tools, the tools of the model that ships (web/model/tools.json, the closed labelling's): a tracked
// file, so that --answers and --rules-only work in a fresh clone.
const tools = JSON.parse(readFileSync(arg("--tools") ?? resolve(REPO_ROOT, "web/model/tools.json"), "utf8")) as unknown[];
const split = arg("--split") ?? "dev";
const jobs = Number(arg("--jobs") ?? 3);
const maxNew = Number(arg("--max-new") ?? MODEL_MAX_NEW_TOKENS);
const verbose = process.argv.includes("--verbose");

const questionsFile = arg("--questions") ?? resolve(REPO_ROOT, "eval/questions.jsonl");
const rows: Row[] = parseRows(readFileSync(questionsFile, "utf8"), questionsFile);
const selected = rows.filter((r) => split === "all" || r.split === split);
const kg = loadFromDisk();

// ---- the model's answers, cached per weights and tools ----

const dir = join(import.meta.dir, "out", "cache");
mkdirSync(dir, { recursive: true });
const key = rulesOnly || answers ? "none" : Bun.hash(Buffer.concat([readFileSync(weights), Buffer.from(JSON.stringify([tools, maxNew]))])).toString(36);
const fileOf = (held: boolean) => (answers ? (held ? answers.replace(/\.json$/, `.${HELD_OUT}.json`) : answers) : join(dir, `${key}${held ? `.${HELD_OUT}` : ""}.json`));
const cache = new Map<boolean, Record<string, Withheld>>();
for (const held of [false, true]) cache.set(held, existsSync(fileOf(held)) ? JSON.parse(readFileSync(fileOf(held), "utf8")) : {});
const heldOut = (row: Row) => row.split === HELD_OUT;

const missing = rulesOnly ? [] : selected.filter((r) => !cache.get(heldOut(r))![r.q]);
if (missing.length && answers) {
  // The file named is the one read: for held-out questions, the one beside it ending .test.json.
  const files = [...new Set(missing.map((r) => fileOf(heldOut(r))))];
  throw new Error(`${files.join(" and ")} ${files.length === 1 ? "has" : "have"} no answer for ${missing.length} of these questions`);
}
if (missing.length) {
  const n = Math.max(1, Math.min(jobs, Math.ceil(missing.length / 20)));
  console.error(`Asking the model ${missing.length} questions in ${n} process${n === 1 ? "" : "es"}…`);
  const t0 = performance.now();
  const shares = Array.from({ length: n }, (_, i) => missing.filter((_, j) => j % n === i));
  const done = await Promise.all(shares.map(async (share) => {
    const proc = Bun.spawn(["bun", import.meta.path, "--worker"], { stdin: "pipe", stdout: "pipe", stderr: "inherit" });
    proc.stdin.write(JSON.stringify({ weights, tools, maxNew, questions: share.map((r) => r.q) } satisfies Job));
    proc.stdin.end();
    const text = await new Response(proc.stdout).text();
    if ((await proc.exited) !== 0) throw new Error("a worker failed");
    return JSON.parse(text) as Record<string, Withheld>;
  }));
  for (const row of missing) cache.get(heldOut(row))![row.q] = done.find((d) => d[row.q])![row.q]!;
  for (const held of [false, true]) writeFileSync(fileOf(held), JSON.stringify(cache.get(held)));
  console.error(`…${((performance.now() - t0) / 1000).toFixed(0)} s, ${((performance.now() - t0) / missing.length / 1000 * n).toFixed(2)} s a question on one core.`);
}

// ---- scoring ----

interface Entry {
  row: Row;
  calls: ToolCall[];
  res: Result | undefined;
  scored: Scored;
}
const entry = (row: Row, calls: ToolCall[], res: Result | undefined): Entry => ({ row, calls, res, scored: score(row, calls, res) });

/** The model's calls: a withheld call is taken when it is all there is (modelCalls in
 *  mcp/src/core/model.ts, which the Ask panel goes by too). */
const callsOf = (r: Withheld): ToolCall[] => modelCalls(r);
/** A call as text with its arguments in one order, so that two models that wrote the
 *  same call with its arguments in another order are seen to agree. */
const canon = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v));

// A second model's answers are kept as the first's are: the held-out ones in a file of their own.
const agree = arg("--agree");
const secondFile = (held: boolean) => (held ? agree!.replace(/\.json$/, `.${HELD_OUT}.json`) : agree!);
const second = agree ? new Map([false, true].map((held) => [held, existsSync(secondFile(held)) ? (JSON.parse(readFileSync(secondFile(held), "utf8")) as Record<string, Withheld>) : {}])) : undefined;
if (second) {
  const lacking = selected.filter((r) => !second.get(heldOut(r))![r.q]);
  if (lacking.length) {
    console.error(`--agree: ${lacking.length} of these questions have no answer in ${[...new Set(lacking.map((r) => secondFile(heldOut(r))))].join(" or ")}`);
    process.exit(1);
  }
}
const tuned: Entry[] = [];
const rules: Entry[] = [];
// "rules>tuned" is what the Ask panel does, and is scored through the function the panel
// calls, so the two cannot drift apart.
const rulesThenTuned: Entry[] = [];
/** Where the panel has a second reading to switch to: is the first right, is the other? */
const readings: { row: Row; first: Scored; other: Scored; modelFirst: boolean }[] = [];
let withheld = 0;
let failed = 0;
for (const row of selected) {
  const r: Withheld = rulesOnly ? { function_calls: [] } : cache.get(heldOut(row))![row.q]!;
  if (!r.function_calls.length && r.suppressed_calls?.length) withheld++;
  if (r.success === false) failed++;
  let mine = callsOf(r);
  if (second && canon(mine[0]) !== canon(callsOf(second.get(heldOut(row))![row.q]!)[0])) mine = [];
  try {
    tuned.push(entry(row, mine, mine[0] ? runTuned(kg, mine[0]) : undefined));
    const answered = rulesThenModel(kg, row.q, { function_calls: mine });
    rules.push(entry(row, answered.rules.calls, answered.rules.result));
    rulesThenTuned.push(entry(row, answered.calls, answered.result));
    if (answered.other) readings.push({ row, first: score(row, answered.calls, answered.result), other: score(row, answered.other.calls, answered.other.result), modelFirst: answered.from === "model" });
  } catch (err) {
    // An error's text may quote the question (as in mcp/eval/bench.ts).
    if (heldOut(row)) throw new Error(`scoring failed on the held-out question ${row.id}`);
    throw err;
  }
}
const first = (a: Entry[], b: Entry[]) => a.map((e, i) => (abstains(e.res) ? b[i]! : e));
const ways: [string, Entry[]][] = rulesOnly ? [["rules", rules]] : [["tuned", tuned], ["rules", rules], ["rules>tuned", rulesThenTuned], ["tuned>rules", first(tuned, rules)]];

const splits = [...new Set(selected.map((r) => r.split))].sort((a, b) => Number(a === HELD_OUT) - Number(b === HELD_OUT));
const written = (e: Entry) => e.row.style !== "template";
for (const s of splits) {
  for (const [name, entries] of ways) {
    const part = entries.filter((e) => e.row.split === s);
    const five = part.filter(written);
    console.log(`\n== ${name} · ${s} · ${part.length} questions ==`);
    console.log(table([
      ["written (five styles)", totals(five.map((e) => e.scored))],
      ["template", totals(part.filter((e) => !written(e)).map((e) => e.scored))],
      ["by family, written", null], ...totalsBy(five, (e) => e.row.family, (e) => e.scored).map(([k, t]): [string, Totals] => [`  ${k}`, t]),
      ["by style", null], ...totalsBy(part, (e) => e.row.style, (e) => e.scored).map(([k, t]): [string, Totals] => [`  ${k}`, t]),
    ]));
  }
  // Where the two disagree, which is right: what a rule for combining them has to go on.
  const both = tuned.map((t, i) => [t, rules[i]!] as const).filter(([t, r]) => t.row.split === s && written(t) && !abstains(t.res) && !abstains(r.res));
  const same = both.filter(([t, r]) => sameReading(t, r));
  const differ = both.filter((pair) => !same.includes(pair));
  const right = (es: Entry[]) => es.filter((e) => e.scored.outcome === "correct").length;
  console.log(`\n${s}, written questions both answer: ${both.length}. Same answer: ${same.length}, of which correct ${right(same.map(([t]) => t))}. ` +
    `Different answers: ${differ.length}, the model right in ${right(differ.map(([t]) => t))}, the rules right in ${right(differ.map(([, r]) => r))}.`);
  // "The same answer" above is the scorer's, by the type of the gold answer; the panel's second reading below goes
  // by the type each result is shown as (sameAnswer). The two usually agree; say on how many questions they part.
  const part = both.filter(([t, r]) => sameReading(t, r) !== sameAnswer(t.res!, r.res!)).length;
  if (part) console.log(`${s}: the scorer's "same answer" and the panel's part on ${part} of those ${both.length}, so the count of different answers and the count of second readings are not one count.`);
  const offered = readings.filter((x) => x.row.split === s && x.row.style !== "template");
  const ok = (x: Scored) => x.outcome === "correct";
  console.log(`${s}, written questions where the panel has a second reading: ${offered.length}, the model's shown first in ${offered.filter((x) => x.modelFirst).length}. ` +
    `The one shown first is right in ${offered.filter((x) => ok(x.first)).length}, the other in ${offered.filter((x) => !ok(x.first) && ok(x.other)).length}, neither in ${offered.filter((x) => !ok(x.first) && !ok(x.other)).length}.`);
  if (verbose && s !== HELD_OUT) {
    for (const e of (rulesOnly ? rules : tuned).filter((e) => e.row.split === s && e.scored.outcome !== "correct")) {
      console.log(`\n${e.scored.outcome}  ${e.row.id}\n  ${e.row.q}\n  ${e.calls.map((c) => `${c.name}(${JSON.stringify(c.arguments)})`).join(" ; ") || "(no call)"}\n  ${e.res?.summary ?? ""}`);
    }
  }
}
if (arg("--rows")) {
  const line = (t: Entry, r: Entry) => JSON.stringify({
    id: t.row.id, q: t.row.q, family: t.row.family, style: t.row.style,
    rules: { call: r.calls[0] ?? null, outcome: r.scored.outcome }, model: { call: t.calls[0] ?? null, outcome: t.scored.outcome },
    // Whether the two give the same answer, where both answer; null where one has none.
    same: abstains(t.res) || abstains(r.res) ? null : sameReading(t, r), unread: wordsNotRead(kg, t.row.q),
  });
  writeFileSync(arg("--rows")!, tuned.map((t, i) => [t, rules[i]!] as const).filter(([t]) => !heldOut(t.row)).map(([t, r]) => line(t, r)).join("\n") + "\n");
}
// The place from the repository's root where it is inside it: this output is kept in files, and some are tracked.
const fromRoot = (file: string) => (relative(REPO_ROOT, resolve(file)).startsWith("..") ? resolve(file) : relative(REPO_ROOT, resolve(file)));
if (!rulesOnly) console.log(`\nThe model's answers are kept in ${fromRoot(fileOf(false))}.`);
console.log(`\nThe engine withheld the call on ${withheld} questions (taken anyway), and failed on ${failed}.`);
if (splits.includes(HELD_OUT)) console.log(`The ${HELD_OUT} split is held out: only its totals are shown.`);
