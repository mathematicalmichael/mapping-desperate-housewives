// The benchmark: how often does the system answer a question correctly, how often does it
// say it cannot, and how often does it give an answer that looks fine and is wrong?
//
// Questions and gold answers come from ../eval/questions.jsonl (see ../eval/WRITING.md and
// build_forms.py there). Each is routed three ways, as in run.ts:
//   rules   the model-free router (core/router.ts)
//   needle  Needle 3 alone
//   hybrid  the rules with the untuned Needle's reading added (routeWithModel): what the
//           web app did before it shipped a tuned model, which train/bench.ts scores
// The first call is run, its result is read as an answer of the gold's type, and the
// question is scored correct, abstained or wrong. score.ts says exactly how.
//
//   bun eval/bench.ts [--split dev|test|all]   default dev
//                     [--mode rules,needle,hybrid]
//                     [--family hop,chain2] [--style template,plain]
//                     [--verbose]              one entry per question: call, answer, gold
//                     [--json FILE]            the totals, and the same entries, as JSON
//                     [--questions FILE]       another question file of the same shape
//                     [--no-cache]             ask Needle again instead of reusing eval/.cache
//                     [--jobs N]               how many processes ask Needle at once; yours
//                                              to choose, by default one fewer than the cores
//
// The test split is held out: it is for final numbers. For its questions this prints
// totals and nothing else, with or without --verbose, and writes no question, call or
// answer to the JSON. Needle's answers to them are cached in a file of their own
// (eval/.cache/needle-*.test.json), apart from the one everyday runs use.

import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { callTool, needleTools, routeByRules, routeWithModel } from "../src/core/index.ts";
import type { KnowledgeGraph, Result, ToolCall } from "../src/core/index.ts";
import { loadFromDisk, REPO_ROOT } from "../src/node/disk.ts";
import { needleAsker } from "./needle.ts";
import { score, table, totals, totalsBy, type Answer, type Gold, type Row, type Scored, type Totals } from "./score.ts";

const HELD_OUT = "test";
const heldOut = (row: Row) => row.split === HELD_OUT;

const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const list = (name: string) => arg(name)?.split(",").map((s) => s.trim()).filter(Boolean);
const split = arg("--split") ?? "dev";
const modes = list("--mode") ?? ["rules", "needle", "hybrid"];
const families = list("--family");
const styles = list("--style");
const verbose = process.argv.includes("--verbose");
const jsonFile = arg("--json");
const questionsFile = arg("--questions") ?? resolve(REPO_ROOT, "eval/questions.jsonl");

const rows: Row[] = readFileSync(questionsFile, "utf8").split("\n").filter((l) => l.trim()).map((l, i) => {
  const r = JSON.parse(l) as Row;
  // Say which line, not what is on it: it may be a held-out question.
  if (!r.id || !r.q || !r.gold?.type || !Array.isArray(r.tools) || !r.split || !r.family || !r.style) throw new Error(`${questionsFile}, line ${i + 1}: not a question row`);
  return r;
});
const selected = rows.filter((r) => (split === "all" || r.split === split) && (!families || families.includes(r.family)) && (!styles || styles.includes(r.style)));
if (!selected.length) {
  console.error(`No question matches --split ${split}${families ? ` --family ${families}` : ""}${styles ? ` --style ${styles}` : ""} in ${questionsFile}.`);
  process.exit(1);
}

// ---- the ways of routing being compared (as in run.ts) ----

const kg = loadFromDisk();
const needle = needleAsker({ tools: needleTools(), noCache: process.argv.includes("--no-cache") });
const askNeedle = async (row: Row) => {
  const before = needle.asked;
  const r = await needle.ask(row.q, heldOut(row) ? HELD_OUT : "");
  if (needle.asked !== before && needle.asked % 100 === 0) console.error(`  Needle has answered ${needle.asked} new questions…`);
  return r;
};

// Needle answers a question in about two seconds on one core, so the ones not yet in the
// cache are shared among several processes before anything is scored.
const jobs = Number(arg("--jobs") ?? Math.max(1, availableParallelism() - 1));
if (!Number.isInteger(jobs) || jobs < 1) throw new Error("--jobs takes a whole number of at least 1");
if (modes.some((m) => m === "needle" || m === "hybrid")) await needle.prefetch(selected.map((row) => ({ q: row.q, bucket: heldOut(row) ? HELD_OUT : "" })), jobs);

type Router = (g: KnowledgeGraph, row: Row) => Promise<ToolCall[]>;
const routers: Record<string, Router> = {
  rules: async (g, row) => routeByRules(g, row.q),
  needle: async (_g, row) => (await askNeedle(row)).function_calls,
  hybrid: async (g, row) => {
    const r = await askNeedle(row);
    return routeWithModel(g, row.q, r.function_calls, r.suppressed_calls).calls;
  },
};

/** Why a question counts as abstained. */
function reason(calls: ToolCall[], res: Result | undefined): string {
  if (!calls.length || !res) return "no call";
  if (!res.ok) return "result not ok";
  if (res.misread.length) return "an argument was not understood";
  return "topic search";
}

interface Entry {
  row: Row;
  calls: ToolCall[];
  res: Result | undefined;
  scored: Scored;
}

// ---- printing ----

const ids = (xs: string[]) => {
  const sorted = [...xs].sort();
  return `[${sorted.slice(0, 12).join(", ")}${sorted.length > 12 ? `, … ${sorted.length} in all` : ""}]`;
};
const said = (given: Answer | Gold | undefined) => {
  if (!given) return "nothing of this type";
  const a: Answer = given; // a gold has the same two fields, by type
  return [a.ids ? ids(a.ids) : "", a.n !== undefined ? `n = ${a.n}` : ""].filter(Boolean).join(", ");
};
const callText = (calls: ToolCall[]) => calls.map((c) => `${c.name}(${JSON.stringify(c.arguments)})`).join(" ; ") || "(no call)";

function entryText(e: Entry): string {
  const s = e.scored;
  const lines = [
    `  ${s.outcome.padEnd(9)} ${e.row.id}  ${e.row.q}`,
    `            -> ${callText(e.calls)}`,
    s.outcome === "abstained"
      ? `            abstained: ${reason(e.calls, e.res)}${e.res?.misread.length ? ` (${e.res.misread.join(", ")})` : ""}`
      : `            answered ${said(s.answer)}${s.outcome === "correct" ? "" : `; gold ${said(e.row.gold)}`}${s.f1 !== undefined && s.outcome !== "correct" ? `   P ${s.precision!.toFixed(2)} R ${s.recall!.toFixed(2)}` : ""}`,
  ];
  if (!s.toolOk && s.tool) lines.push(`            tool: expected ${e.row.tools.join(" or ")}`);
  return lines.join("\n");
}

interface Block {
  mode: string;
  split: string;
  all: Totals;
  family: Record<string, Totals>;
  style: Record<string, Totals>;
  /** Why the abstained ones abstained. */
  abstentions: Record<string, number>;
}

const blocks: Block[] = [];
const openEntries: { mode: string; entry: Entry }[] = [];
const splitsPresent = [...new Set(selected.map((r) => r.split))].sort((a, b) => Number(a === HELD_OUT) - Number(b === HELD_OUT) || a.localeCompare(b));

for (const mode of modes) {
  const route = routers[mode];
  if (!route) throw new Error(`unknown mode ${mode}: rules, needle or hybrid`);
  const entries: Entry[] = [];
  for (const row of selected) {
    try {
      const calls = await route(kg, row);
      const res = calls[0] ? callTool(kg, calls[0]) : undefined;
      entries.push({ row, calls, res, scored: score(row, calls, res) });
    } catch (err) {
      // An error's text may quote the question.
      if (heldOut(row)) throw new Error(`scoring failed on the held-out question ${row.id}`);
      throw err;
    }
  }
  for (const s of splitsPresent) {
    const part = entries.filter((e) => e.row.split === s);
    const all = totals(part.map((e) => e.scored));
    const family = totalsBy(part, (e) => e.row.family, (e) => e.scored);
    const style = totalsBy(part, (e) => e.row.style, (e) => e.scored);
    const abstentions: Record<string, number> = {};
    for (const e of part) if (e.scored.outcome === "abstained") abstentions[reason(e.calls, e.res)] = (abstentions[reason(e.calls, e.res)] ?? 0) + 1;
    blocks.push({ mode, split: s, all, family: Object.fromEntries(family), style: Object.fromEntries(style), abstentions });

    console.log(`\n== ${mode} · ${s} · ${all.n} question${all.n === 1 ? "" : "s"} ==`);
    console.log(table([["all", all], ["by family", null], ...family.map(([k, t]): [string, Totals] => [`  ${k}`, t]), ["by style", null], ...style.map(([k, t]): [string, Totals] => [`  ${k}`, t])]));
    console.log("* over the questions whose gold answer is not empty");
    if (all.abstained) console.log(`abstained because: ${Object.entries(abstentions).sort((a, b) => b[1] - a[1]).map(([why, n]) => `${why} ${n}`).join(", ")}`);
    if (s === HELD_OUT) continue; // totals only
    for (const entry of part) openEntries.push({ mode, entry });
    if (verbose) console.log(`\n${part.map(entryText).join("\n")}`);
  }
}

if (needle.asked) {
  needle.save();
  console.log(`\nNeedle answered ${needle.asked} new questions at ${(needle.ms / needle.asked / 1000).toFixed(2)} s each; the rest came from eval/.cache.`);
}
if (splitsPresent.includes(HELD_OUT)) console.log(`\nThe ${HELD_OUT} split is held out: only its totals are shown.`);

if (jsonFile) {
  writeFileSync(jsonFile, JSON.stringify({
    questions: questionsFile,
    graph: { characters: kg.characters.length, relationships: kg.relationships.length },
    options: { split, modes, families: families ?? null, styles: styles ?? null },
    note: `Entries are given for every question outside the ${HELD_OUT} split; for that split there are totals only.`,
    totals: blocks,
    entries: openEntries.map(({ mode, entry: e }) => ({
      mode, id: e.row.id, form: e.row.form, family: e.row.family, split: e.row.split, style: e.row.style, q: e.row.q,
      outcome: e.scored.outcome, ...(e.scored.outcome === "abstained" ? { abstained: reason(e.calls, e.res) } : {}),
      tool: e.scored.tool, toolOk: e.scored.toolOk, calls: e.calls, understood: e.res?.understood ?? null, misread: e.res?.misread ?? [],
      answer: e.scored.answer ?? null, gold: e.row.gold,
      ...(e.scored.f1 !== undefined ? { precision: e.scored.precision, recall: e.scored.recall, f1: e.scored.f1 } : {}),
    })),
  }, null, 1));
  console.log(`\nWrote ${jsonFile}.`);
}
