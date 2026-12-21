// The rules on messages that should get no lookup: how often do they answer anyway?
import { readFileSync } from "node:fs";
import { callTool, routeByRules } from "../../mcp/src/core/index.ts";
import { loadFromDisk } from "../../mcp/src/node/disk.ts";
import { abstains } from "../../mcp/eval/score.ts";
const kg = loadFromDisk();
const rows = readFileSync("train/questions.jsonl", "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l)).filter((r: any) => r.form === null || r.form === undefined);
const t: Record<string, [number, number]> = {};
const ex: string[] = [];
for (const r of rows) {
  const calls = routeByRules(kg, r.q);
  const res = calls[0] ? callTool(kg, calls[0]) : undefined;
  const answered = !abstains(res);
  for (const k of ["all", `why ${r.why}`, `batch ${String(r.batch ?? "?").slice(0, 2)}`]) { t[k] ??= [0, 0]; t[k]![0]++; if (answered) t[k]![1]++; }
  if (answered && ex.length < 12 && Math.random() < 0.2) ex.push(`${r.why}: ${r.q}  ->  ${JSON.stringify(calls[0]).slice(0, 140)}`);
}
for (const [k, [n, a]] of Object.entries(t).sort()) console.log(k.padEnd(22), String(n).padStart(5), "answered", String(a).padStart(4), `${((100 * a) / n).toFixed(1)}%`);
console.log(ex.join("\n"));
