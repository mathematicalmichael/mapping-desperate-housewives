// How closely a tuned Needle reproduces its own labels.
//
//   bun train/fit.ts --weights train/out/NAME.cact [--variant closed] [--jobs 3] [--max-new 256]
//
// The benchmark asks whether the answer is right; this asks the narrower question the
// training set can answer exactly: for a question the trainer wrote a call for, did the
// model write that call? It is asked of two groups of training questions of the same
// size: the ones the trainer held back for validation (never trained on) and as many
// that it did train on. Low on both means the model has not learned the labels; high on
// the seen group and low on the held-back one means it learned them by heart.
//
// train/out/heldout.VARIANT.json names the two groups by line number in the training
// file; train/heldout.py writes it, by drawing the trainer's own shuffle again.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ToolCall } from "../mcp/src/core/index.ts";
import type { NeedleResponse } from "../mcp/src/needle/engine.ts";

const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const out = join(import.meta.dir, "out");
const variant = arg("--variant") ?? "closed";
const weights = arg("--weights");
if (!weights || !existsSync(weights)) throw new Error("--weights takes a .cact file");
const jobs = Number(arg("--jobs") ?? 3);
// 256, where the Ask panel and train/bench.ts allow 384 (MODEL_MAX_NEW_TOKENS). It is left at 256 because the
// kept answers of the tuning study are under that number, and another would ask the model for all of them again
// for next to nothing: in the 56,438 kept outputs the longest calls are 262 characters, far short of either
// limit, and 10 outputs (in 3 of the 54 files) have no call because the engine stopped them at the limit.
const maxNew = Number(arg("--max-new") ?? 256);

interface Meta {
  id: string;
  family: string;
  style: string;
  q: string;
  answers: ToolCall[];
}
const meta: Meta[] = readFileSync(join(out, `${variant}.meta.jsonl`), "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
const tools = JSON.parse(readFileSync(join(out, `${variant}.tools.json`), "utf8")) as unknown[];
const groups = JSON.parse(readFileSync(join(out, `heldout.${variant}.json`), "utf8")) as Record<string, number[]>;

const key = Bun.hash(Buffer.concat([readFileSync(weights), Buffer.from(JSON.stringify([tools, maxNew]))])).toString(36);
const file = join(out, "cache", `fit.${key}.json`);
const cache: Record<string, NeedleResponse> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const asked = [...new Set(Object.values(groups).flat().map((i) => meta[i]!.q))];
const missing = asked.filter((q) => !cache[q]);
if (missing.length) {
  console.error(`Asking the model ${missing.length} questions in ${jobs} processes…`);
  const shares = Array.from({ length: jobs }, (_, i) => missing.filter((_, j) => j % jobs === i));
  const done = await Promise.all(shares.map(async (share) => {
    const proc = Bun.spawn(["bun", join(import.meta.dir, "bench.ts"), "--worker"], { stdin: "pipe", stdout: "pipe", stderr: "inherit" });
    proc.stdin.write(JSON.stringify({ weights, tools, maxNew, questions: share }));
    proc.stdin.end();
    const text = await new Response(proc.stdout).text();
    if ((await proc.exited) !== 0) throw new Error("a worker failed");
    return JSON.parse(text) as Record<string, NeedleResponse>;
  }));
  for (const d of done) Object.assign(cache, d);
  writeFileSync(file, JSON.stringify(cache));
}

/** Where the model's call first parts from the label: the tool, or one argument. */
function difference(want: ToolCall | undefined, got: ToolCall | undefined): string | undefined {
  if (!want && !got) return undefined;
  if (!want) return "a call where the label has none";
  if (!got) return "no call where the label has one";
  if (want.name !== got.name) return "tool";
  const a = want.arguments as Record<string, unknown>;
  const b = got.arguments as Record<string, unknown>;
  // "Exactly" is to the letter: each argument is compared as written, so the same names in another order
  // are another value here (2 of 9,726 calls, when it was counted).
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (JSON.stringify(a[k]) === JSON.stringify(b[k])) continue;
    return `${k}: ${a[k] === undefined ? "added" : b[k] === undefined ? "left out" : "other value"}`;
  }
  return undefined;
}

const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)}%` : "-");
const lines: string[] = [];
for (const [name, ids] of Object.entries(groups)) {
  const rows = ids.map((i) => {
    const m = meta[i]!;
    const r = cache[m.q]!;
    const got = r.function_calls[0] ?? r.suppressed_calls?.[0];
    return { m, got, diff: difference(m.answers[0], got) };
  });
  const exact = rows.filter((r) => !r.diff);
  const withCall = rows.filter((r) => r.m.answers[0]);
  console.log(`\n== ${name} · ${rows.length} questions ==`);
  console.log(`the labelled call exactly: ${exact.length} (${pct(exact.length, rows.length)}); of the ${withCall.length} that have a call: ${withCall.filter((r) => !r.diff).length} (${pct(withCall.filter((r) => !r.diff).length, withCall.length)})`);
  const quiet = rows.filter((r) => !r.m.answers[0]);
  console.log(`messages that should get no call: ${quiet.length}; the model made none on ${quiet.filter((r) => !r.got).length} (${pct(quiet.filter((r) => !r.got).length, quiet.length)})`);
  const tally = (of: (r: (typeof rows)[number]) => string) => {
    const t = new Map<string, [number, number]>();
    for (const r of rows) {
      const c = t.get(of(r)) ?? [0, 0];
      c[0]++;
      if (!r.diff) c[1]++;
      t.set(of(r), c);
    }
    return [...t].sort((x, y) => y[1][0] - x[1][0]).map(([k, [n, ok]]) => `  ${k.padEnd(16)} ${String(n).padStart(4)}  ${pct(ok, n).padStart(6)}`);
  };
  console.log("by family (n, exact)\n" + tally((r) => r.m.family).join("\n"));
  console.log("by style (n, exact)\n" + tally((r) => r.m.style).join("\n"));
  const where = new Map<string, number>();
  for (const r of rows) if (r.diff) where.set(r.diff, (where.get(r.diff) ?? 0) + 1);
  console.log("where the call first parts from the label\n" + [...where].sort((x, y) => y[1] - x[1]).map(([k, n]) => `  ${String(n).padStart(4)}  ${k}`).join("\n"));
  for (const r of rows) if (r.diff) lines.push(JSON.stringify({ group: name, id: r.m.id, q: r.m.q, diff: r.diff, want: r.m.answers[0] ?? null, got: r.got ?? null }));
}
// The same model on the name-swapped copies (train/swap.py) keeps its own file.
const name = weights.split("/").pop()!.replace(/\.cact$/, "") + (variant.endsWith("-swap") ? ".swap" : "");
writeFileSync(join(out, `fit.${name}.notexact.jsonl`), lines.join("\n") + "\n");
console.log(`\nThe ${lines.length} calls that differ are in train/out/fit.${name}.notexact.jsonl.`);
