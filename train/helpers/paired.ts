// Two models on the same written questions: on how many is one right and the other not?
//   bun train/helpers/paired.ts FILE ANSWERS_A ANSWERS_B [--split test]
import { readFileSync } from "node:fs";
import { loadFromDisk } from "../../mcp/src/node/disk.ts";
import { score } from "../../mcp/eval/score.ts";
import { runTuned } from "../tuned.ts";
const [file, a, b] = process.argv.slice(2);
const split = process.argv.includes("--split") ? process.argv[process.argv.indexOf("--split") + 1] : undefined;
const rows = readFileSync(file!, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l)).filter((r: any) => r.style !== "template" && (!split || r.split === split));
const kg = loadFromDisk();
const outcome = (kept: any, row: any) => {
  const r = kept[row.q];
  if (!r) return "missing";
  const calls = r.function_calls.length ? r.function_calls : (r.suppressed_calls ?? []);
  return score(row, calls, calls[0] ? runTuned(kg, calls[0]) : undefined).outcome;
};
const [A, B] = [a, b].map((f) => JSON.parse(readFileSync(f!, "utf8")));
let both = 0, onlyA = 0, onlyB = 0, neither = 0;
for (const row of rows) {
  const [x, y] = [outcome(A, row) === "correct", outcome(B, row) === "correct"];
  if (x && y) both++; else if (x) onlyA++; else if (y) onlyB++; else neither++;
}
console.log(`${rows.length} questions: both right ${both}, only A ${onlyA}, only B ${onlyB}, neither ${neither}`);
