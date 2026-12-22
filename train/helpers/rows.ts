// One line per written question: its id and what the rules did with it.
import { readFileSync } from "node:fs";
import { callTool, routeByRules } from "../../mcp/src/core/index.ts";
import { loadFromDisk } from "../../mcp/src/node/disk.ts";
import { parseRows, score } from "../../mcp/eval/score.ts";
const kg = loadFromDisk();
// Held-out questions (the test split) are left out: their wording is never printed.
let held = 0;
for (const row of parseRows<any>(readFileSync(process.argv[2]!, "utf8"), process.argv[2]!)) {
  if (row.style === "template") continue;
  if (row.split === "test") { held++; continue; }
  const calls = routeByRules(kg, row.q);
  const res = calls[0] ? callTool(kg, calls[0]) : undefined;
  console.log([row.id, score(row, calls, res).outcome, row.family, row.q, JSON.stringify(calls[0] ?? null).slice(0, 200)].join("\t"));
}
if (held) console.error(`${held} held-out questions left out.`);
