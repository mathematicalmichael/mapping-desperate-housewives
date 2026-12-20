// Can a very small model do the retrieval? Score three ways of turning a question into
// a lookup against eval/cases.json:
//   rules   the model-free router (core/router.ts)
//   needle  Needle 3 alone, through the same engine build the browser uses
//   hybrid  what the web app does: Needle's call if it found something, else the rules
//
//   bun eval/run.ts [--split dev|test] [--mode rules,needle,hybrid] [--verbose]
//                   [--tools variant.json]   try other tool definitions on Needle: a JSON
//                                            array of { name, description, parameters, triggers }

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { callTool, needleTools, routeByRules, routeWithModel } from "../src/core/index.ts";
import type { KnowledgeGraph, Result, ToolCall } from "../src/core/index.ts";
import { NeedleEngine, type CreateCactus, type NeedleResponse } from "../src/needle/engine.ts";
import { loadFromDisk, REPO_ROOT } from "../src/node/disk.ts";

interface Outcome {
  tool: string | null;
  [key: string]: string | number | null | undefined;
}
interface Case {
  split: "dev" | "test";
  q: string;
  accept: Outcome[];
}

const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const split = arg("--split");
const modes = (arg("--mode") ?? "rules,needle,hybrid").split(",");
const verbose = process.argv.includes("--verbose");

const kg = loadFromDisk();
const { cases } = JSON.parse(readFileSync(join(import.meta.dir, "cases.json"), "utf8")) as { cases: Case[] };
const selected = cases.filter((c) => !split || c.split === split);

const FILTERS = ["character", "first", "second", "kind", "group", "season"];
const norm = (s: unknown) => String(s ?? "").toLowerCase();

/** Does what the lookup understood equal an accepted outcome? Filters the outcome does
 *  not mention must be absent: an extra season or kind narrows the answer wrongly. */
function matches(res: Result | undefined, want: Outcome): boolean {
  if (want.tool === null) return !res || !res.ok || res.highlight.nodes.length === 0;
  if (!res || res.tool !== want.tool || !res.ok) return false;
  for (const key of FILTERS) {
    if (norm(res.understood[key]) !== norm(want[key])) {
      // connection_between is symmetric
      const swapped = res.tool === "connection_between" && norm(res.understood.first) === norm(want.second) && norm(res.understood.second) === norm(want.first);
      if (!swapped) return false;
    }
  }
  const text = want["text~"];
  if (text !== undefined && !String(text).split(" ").every((w) => norm(res.understood.text).includes(w))) return false;
  return true;
}

const show = (calls: ToolCall[]) => calls.map((c) => `${c.name}(${JSON.stringify(c.arguments)})`).join(" ; ") || "(no call)";

type Router = (kg: KnowledgeGraph, q: string) => { calls: ToolCall[]; note?: string };

let needle: NeedleEngine | undefined;
function askNeedle(q: string): NeedleResponse {
  return needle!.complete(q);
}

const routers: Record<string, Router> = {
  rules: (g, q) => ({ calls: routeByRules(g, q) }),
  needle: (_g, q) => {
    const r = askNeedle(q);
    return { calls: r.function_calls, note: `conf ${r.confidence ?? "-"}${r.suppressed_calls?.length ? `, withheld ${show(r.suppressed_calls)}` : ""}` };
  },
  hybrid: (g, q) => {
    const r = askNeedle(q);
    const routed = routeWithModel(g, q, r.function_calls, r.suppressed_calls);
    return { calls: routed.calls, note: routed.via === "model" ? "needle" : `rules: ${routed.doubt}; needle said ${show(r.function_calls.length ? r.function_calls : r.suppressed_calls ?? [])}` };
  },
};

if (modes.some((m) => m !== "rules")) {
  const vendor = resolve(REPO_ROOT, "web/vendor/cactus");
  const createCactus = createRequire(import.meta.url)(join(vendor, "cactus.js")) as CreateCactus;
  const t0 = performance.now();
  needle = await NeedleEngine.load(createCactus, {
    wasmBinary: readFileSync(join(vendor, "cactus.wasm")),
    model: readFileSync(join(vendor, "needle3.cact")),
    tools: arg("--tools") ? JSON.parse(readFileSync(arg("--tools")!, "utf8")) : needleTools(),
  });
  console.log(`Needle 3 loaded: ${needle.prefixTokens} tool-prefix tokens, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

const table: Record<string, Record<string, string>> = {};
for (const mode of modes) {
  const route = routers[mode];
  if (!route) throw new Error(`unknown mode ${mode}`);
  const tally = { dev: { pass: 0, n: 0 }, test: { pass: 0, n: 0 } };
  const failures: string[] = [];
  const t0 = performance.now();
  for (const c of selected) {
    const { calls, note } = route(kg, c.q);
    const res = calls[0] ? callTool(kg, calls[0]) : undefined;
    const pass = c.accept.some((want) => matches(res, want));
    tally[c.split].n++;
    if (pass) tally[c.split].pass++;
    if (!pass || verbose) failures.push(`  ${pass ? "ok  " : "FAIL"} [${c.split}] ${c.q}\n         -> ${show(calls)}${note ? `   (${note})` : ""}${res ? `\n         understood ${JSON.stringify(res.understood)}` : ""}`);
  }
  const pct = ({ pass, n }: { pass: number; n: number }) => (n ? `${pass}/${n} (${Math.round((100 * pass) / n)}%)` : "-");
  table[mode] = { dev: pct(tally.dev), test: pct(tally.test), "s/question": ((performance.now() - t0) / 1000 / selected.length).toFixed(2) };
  console.log(`\n== ${mode} ==\n${failures.join("\n")}`);
}
console.log();
console.table(table);
