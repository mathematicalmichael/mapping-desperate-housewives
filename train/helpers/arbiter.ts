// Where the rules and a model both answer and differ: who is right, by the tools the two calls use.
//   bun train/helpers/arbiter.ts QUESTIONS.jsonl ANSWERS.json [dev|test]      (with no split, every row of the file)
// ANSWERS is the file bench.ts keeps a model's answers in (train/helpers/keys.ts lists them).
import { readFileSync } from "node:fs";
import { callTool, routeByRules, type ToolCall } from "../../mcp/src/core/index.ts";
import { loadFromDisk } from "../../mcp/src/node/disk.ts";
import { abstains, score, type Row } from "../../mcp/eval/score.ts";
import { runTuned } from "../tuned.ts";
const [qfile, afile, split] = process.argv.slice(2);
const rows: Row[] = readFileSync(qfile!, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l)).filter((r: Row) => (!split || r.split === split) && r.style !== "template");
const kept = JSON.parse(readFileSync(split === "test" ? afile!.replace(/\.json$/, ".test.json") : afile!, "utf8"));
const kg = loadFromDisk();
const shape = (c: ToolCall | undefined) => {
  if (!c) return "none";
  const a = c.arguments as Record<string, unknown>;
  const steps = Array.isArray(a.steps) ? a.steps.length : 0;
  return c.name === "follow_relationships" ? `follow/${steps}${a.show && a.show !== "list" ? "/" + a.show : ""}` : c.name.replace("_relationships", "").replace("relationships_", "rel_");
};
const t = new Map<string, [number, number, number]>();
for (const row of rows) {
  const rc = routeByRules(kg, row.q);
  const rr = rc[0] ? callTool(kg, rc[0]) : undefined;
  const k = kept[row.q];
  if (!k) continue;
  const mc: ToolCall[] = k.function_calls.length ? k.function_calls : (k.suppressed_calls ?? []);
  const mr = mc[0] ? runTuned(kg, mc[0]) : undefined;
  if (abstains(rr) || abstains(mr)) continue;
  const rs = score(row, rc, rr), ms = score(row, mc, mr);
  if (JSON.stringify(rs.answer) === JSON.stringify(ms.answer)) continue;
  const key = `${shape(rc[0])} | ${shape(mc[0])}`;
  const c = t.get(key) ?? [0, 0, 0];
  c[0]++; if (rs.outcome === "correct") c[1]++; if (ms.outcome === "correct") c[2]++;
  t.set(key, c);
}
console.log("rules' call | model's call".padEnd(44), "differ  rules right  model right");
for (const [k, [n, r, m]] of [...t].sort((a, b) => b[1][0] - a[1][0])) console.log(k.padEnd(44), String(n).padStart(6), String(r).padStart(11), String(m).padStart(12));
