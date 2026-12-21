// Are the labels right? Every training example says which call answers its question.
// This runs each of those calls through the tools and compares what comes back with the
// answer the form was drawn with. A label the code reads wrongly would teach the model
// a call that gives a wrong answer.
//
//   bun train/verify.ts closed            totals by family
//   bun train/verify.ts spans --show 40   and the first 40 that are not right
//
// right     the call gives the form's answer (or, where the form has no worked-out
//           answer, runs with every argument understood)
// unread    the tools did not understand an argument, or found no such name
// differs   the call ran and gave another answer

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ToolCall } from "../mcp/src/core/index.ts";
import { loadFromDisk } from "../mcp/src/node/disk.ts";
import { score, type Gold } from "../mcp/eval/score.ts";
import { runTuned, yesOrNo } from "./tuned.ts";

interface Meta {
  id: string;
  family: string;
  style: string;
  q: string;
  answers: ToolCall[];
  gold: Gold | { type: "yes or no"; yes: boolean } | { type: "not worked out" } | null;
  tools: string[];
}

const variant = process.argv[2] ?? "closed";
const show = process.argv.includes("--show") ? Number(process.argv[process.argv.indexOf("--show") + 1]) : 0;
const out = join(import.meta.dir, "out");
const rows: Meta[] = readFileSync(join(out, `${variant}.meta.jsonl`), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const kg = loadFromDisk();

type Verdict = "right" | "unread" | "differs";
const tally = new Map<string, Record<Verdict, number>>();
const bad: { id: string; verdict: Verdict; q: string; call: string; why: string }[] = [];

for (const row of rows) {
  const call = row.answers[0];
  if (!call) continue;
  let verdict: Verdict;
  let why = "";
  const res = runTuned(kg, call);
  const understood = res.ok && res.misread.length === 0;
  if (row.gold?.type === "yes or no") {
    const yes = yesOrNo(kg, call);
    verdict = !understood || yes === undefined ? "unread" : yes === row.gold.yes ? "right" : "differs";
    why = `says ${yes}, the form says ${row.gold.yes}`;
  } else if (!row.gold || row.gold.type === "not worked out") {
    // A topic search finding nothing is a wrong label too.
    verdict = !understood ? "unread" : call.name === "search_story" && !res.relationships.length ? "differs" : "right";
    why = res.summary;
  } else {
    const s = score({ gold: row.gold, tools: row.tools }, [call], res);
    verdict = s.outcome === "correct" ? "right" : s.outcome === "abstained" ? "unread" : "differs";
    why = s.outcome === "abstained" ? `${res.summary} ${res.misread.join(",")}` : `gave ${JSON.stringify(s.answer)}, the form says ${JSON.stringify(row.gold).slice(0, 200)}`;
  }
  const t = tally.get(row.family) ?? { right: 0, unread: 0, differs: 0 };
  t[verdict]++;
  tally.set(row.family, t);
  if (verdict !== "right") bad.push({ id: row.id, verdict, q: row.q, call: JSON.stringify(call.arguments), why });
}

const pct = (a: number, n: number) => `${((100 * a) / n).toFixed(1)}%`;
const all = { right: 0, unread: 0, differs: 0 };
console.log(`${variant}: ${rows.filter((r) => r.answers.length).length} examples with a call\n`);
console.log("family          n   right  unread  differs");
for (const [family, t] of [...tally].sort()) {
  const n = t.right + t.unread + t.differs;
  console.log(`${family.padEnd(14)}${String(n).padStart(4)}  ${pct(t.right, n).padStart(6)}  ${String(t.unread).padStart(6)}  ${String(t.differs).padStart(7)}`);
  for (const k of ["right", "unread", "differs"] as const) all[k] += t[k];
}
const n = all.right + all.unread + all.differs;
console.log(`${"all".padEnd(14)}${String(n).padStart(4)}  ${pct(all.right, n).padStart(6)}  ${String(all.unread).padStart(6)}  ${String(all.differs).padStart(7)}`);
for (const b of bad.slice(0, show)) console.log(`\n${b.verdict}  ${b.id}\n  ${b.q}\n  ${b.call}\n  ${b.why}`);
writeFileSync(join(out, `${variant}.notright.jsonl`), bad.map((b) => JSON.stringify(b) + "\n").join(""));
