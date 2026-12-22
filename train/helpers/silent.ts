// The rules on messages that should get no lookup: how often do they answer anyway?
import { readFileSync } from "node:fs";
import { callTool, routeByRules } from "../../mcp/src/core/index.ts";
import { loadFromDisk } from "../../mcp/src/node/disk.ts";
import { abstains, parseRows } from "../../mcp/eval/score.ts";
const kg = loadFromDisk();
const rows = parseRows<any>(readFileSync("train/questions.jsonl", "utf8"), "train/questions.jsonl").filter((r) => r.form === null || r.form === undefined);
// A row's batch is in its id ("x-b01-07" is of batch b01, "x-n12-07" of n12); the rows have no field for it.
const batch = (id: string) => /^x-([a-z]\d+)-/.exec(id)?.[1] ?? "?";
const t: Record<string, [number, number]> = {};
const ex: string[] = [];
for (const r of rows) {
  const calls = routeByRules(kg, r.q);
  const res = calls[0] ? callTool(kg, calls[0]) : undefined;
  const answered = !abstains(res);
  for (const k of ["all", `why ${r.why}`, `batch ${batch(r.id)}`]) { t[k] ??= [0, 0]; t[k]![0]++; if (answered) t[k]![1]++; }
  if (answered) ex.push(`${r.why}: ${r.q}  ->  ${JSON.stringify(calls[0]).slice(0, 140)}`);
}
// Up to twelve examples, spread evenly over the answered ones: the same twelve on every run.
const step = Math.max(1, Math.ceil(ex.length / 12));
const shown = ex.filter((_, i) => i % step === 0).slice(0, 12);
for (const [k, [n, a]] of Object.entries(t).sort()) console.log(k.padEnd(22), String(n).padStart(5), "answered", String(a).padStart(4), `${((100 * a) / n).toFixed(1)}%`);
console.log(shown.join("\n"));
