// Rows of a question file where the rules and a model give the same answer and the scorer calls it wrong.
import { readFileSync } from "node:fs";
import { callTool, routeByRules } from "../../mcp/src/core/index.ts";
import { loadFromDisk } from "../../mcp/src/node/disk.ts";
import { abstains, sameScored, score } from "../../mcp/eval/score.ts";
import { runTuned } from "../tuned.ts";
const [file, answers, nShow] = [process.argv[2]!, process.argv[3]!, Number(process.argv[4] ?? 20)];
const rows = readFileSync(file, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l)).filter((r: any) => r.style !== "template" && r.split !== "test"); // held-out questions are left out: their wording is never printed
const kept = JSON.parse(readFileSync(answers, "utf8"));
const kg = loadFromDisk();
const hits: any[] = [];
for (const row of rows) {
  const calls = routeByRules(kg, row.q);
  const res = calls[0] ? callTool(kg, calls[0]) : undefined;
  const sr = score(row, calls, res);
  const r = kept[row.q]; if (!r) continue;
  const mc = r.function_calls.length ? r.function_calls : (r.suppressed_calls ?? []);
  const mres = mc[0] ? runTuned(kg, mc[0]) : undefined;
  const sm = score(row, mc, mres);
  if (!abstains(res) && !abstains(mres) && sameScored(sr.answer, sm.answer) && sr.outcome === "wrong") hits.push({ row, calls, mc, answer: sr.answer, raw: [JSON.stringify((res as any)?.answer ?? res).slice(0,160), JSON.stringify((mres as any)?.answer ?? mres).slice(0,160)] });
}
console.log(hits.length, "agreed and wrong;", hits.filter((h) => h.answer === undefined).length, "of them with no answer of the gold's type from either");
const by: Record<string, number> = {};
for (const h of hits) by[`${h.row.family}/${h.row.style}`] = (by[`${h.row.family}/${h.row.style}`] ?? 0) + 1;
console.log(JSON.stringify(by));
const step = Math.max(1, Math.floor(hits.length / nShow));
for (let i = 0; i < hits.length; i += step) {
  const h = hits[i];
  console.log(`\n[${h.row.family}/${h.row.style}] ${h.row.q}`);
  console.log("  call:  ", JSON.stringify(h.calls[0]).slice(0, 300));
  console.log("  model: ", JSON.stringify(h.mc[0]).slice(0, 300));
  console.log("  given: ", (JSON.stringify(h.answer) ?? "no answer of the gold type").slice(0, 220), h.answer === undefined ? h.raw.join("  |  ") : "");
  console.log("  gold:  ", JSON.stringify(h.row.gold).slice(0, 220), JSON.stringify(h.row.asks).slice(0, 200));
}
