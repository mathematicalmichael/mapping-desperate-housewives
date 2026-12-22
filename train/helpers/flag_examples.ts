// A few examples of the rules and a model disagreeing: up to three where the rules were wrong ("caught")
// and up to three where the rules were right ("alarm"), each with both answers and the right one.
//   bun train/helpers/flag_examples.ts QUESTIONS.jsonl ANSWERS.json
import { readFileSync } from "node:fs";
import { callTool, routeByRules } from "../../mcp/src/core/index.ts";
import { loadFromDisk } from "../../mcp/src/node/disk.ts";
import { abstains, parseRows, sameReading, score } from "../../mcp/eval/score.ts";
import { runTuned } from "../tuned.ts";
// Held-out questions (the test split) are left out: their wording is never printed.
const rows = parseRows<any>(readFileSync(process.argv[2]!, "utf8"), process.argv[2]!).filter((r) => r.split !== "test");
const kept = JSON.parse(readFileSync(process.argv[3]!, "utf8"));
const kg = loadFromDisk();
const names = (a: any) => a?.ids ? a.ids.map((i: string) => kg.characters.get?.(i)?.name ?? i).join(", ") || "nobody" : JSON.stringify(a);
let shown = { caught: 0, alarm: 0 };
for (const row of rows) {
  const calls = routeByRules(kg, row.q);
  const res = calls[0] ? callTool(kg, calls[0]) : undefined;
  if (abstains(res)) continue;
  const sr = score(row, calls, res);
  const r = kept[row.q]; if (!r) continue;
  const mc = r.function_calls.length ? r.function_calls : (r.suppressed_calls ?? []);
  const mres = mc[0] ? runTuned(kg, mc[0]) : undefined;
  const sm = score(row, mc, mres);
  if (sameReading({ res, scored: sr }, { res: mres, scored: sm })) continue;
  const kind = sr.outcome === "wrong" ? "caught" : sr.outcome === "correct" ? "alarm" : "";
  if (!kind || shown[kind as "caught"] >= 3 || row.q.length > 110) continue;
  shown[kind as "caught"]++;
  console.log(`[${kind}] ${row.q}\n   rules: ${names(sr.answer)}\n   model: ${names(sm.answer)}\n   right: ${names(row.gold)}`);
}
