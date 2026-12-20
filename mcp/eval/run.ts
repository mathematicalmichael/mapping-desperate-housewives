// Can a very small model do the retrieval? Score ways of turning a question into a
// lookup against eval/cases.json:
//   rules   the model-free router (core/router.ts)
//   needle  Needle 3 alone, through the same engine build the browser uses
//   hybrid  what the web app does with Needle switched on (core/router.ts, routeWithModel)
//
//   bun eval/run.ts [--split dev,hard-dev] [--mode rules,needle,hybrid] [--verbose]
//                   [--tools variant.json]   try other tool definitions on Needle: a JSON
//                                            array of { name, description, parameters, triggers }
//                   [--system "..."]         give Needle a system prompt as well
//                   [--no-cache]             ask Needle again instead of reusing eval/.cache
//                   [--no-leading-slip]      switch off one rule, to measure what it changes:
//                                            the spelling slip allowed in a leading possessive
//
// Needle's answers are cached per tool-definition set, so changing the routing code and
// re-scoring costs nothing; changing the tool definitions asks the model again.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { callTool, needleTools, routeByRules, routeWithModel, RULES } from "../src/core/index.ts";
import type { KnowledgeGraph, Result, ToolCall } from "../src/core/index.ts";
import { NeedleEngine, type CreateCactus, type NeedleResponse } from "../src/needle/engine.ts";
import { loadFromDisk, REPO_ROOT } from "../src/node/disk.ts";

interface Outcome {
  tool: string | null;
  [key: string]: string | number | null | undefined;
}
interface Case {
  split: string;
  q: string;
  accept: Outcome[];
  /** Characters the result must include, and ones it must leave out. */
  has?: string[];
  not?: string[];
}

/** What is wrong with the answer itself, if the case says what it should contain. */
function wrongAnswer(res: Result | undefined, c: Case): string | undefined {
  if (!c.has && !c.not) return undefined;
  // The people the answer names: both ends of each relationship found and of each inferred
  // tie. The relationships an inferred tie rests on are its evidence, not part of the answer.
  // For follow_relationships the relationships are the paths, not the answer: the answer
  // is the people reached, the characters counted, or the characters listed.
  const follows = res?.tool === "follow_relationships";
  const names = new Set([
    ...(follows ? [] : res?.relationships ?? []).flatMap((r) => [r.source.name, r.target.name]),
    ...(res?.inferred ?? []).flatMap((i) => [i.self.name, i.other.name]),
    ...(res?.characters ?? []).map((ch) => ch.name),
    ...(res?.tally ? res.tally.map((t) => t.character.name) : (res?.groups ?? []).flatMap((g) => g.people.map((p) => p.character.name))),
  ]);
  const missing = (c.has ?? []).filter((n) => !names.has(n));
  const extra = (c.not ?? []).filter((n) => names.has(n));
  if (!missing.length && !extra.length) return undefined;
  return [missing.length ? `missing ${missing.join(", ")}` : "", extra.length ? `should not include ${extra.join(", ")}` : ""].filter(Boolean).join("; ");
}

const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const splits = arg("--split")?.split(",");
const modes = (arg("--mode") ?? "rules,needle,hybrid").split(",");
const verbose = process.argv.includes("--verbose");

const kg = loadFromDisk();
const { cases } = JSON.parse(readFileSync(join(import.meta.dir, "cases.json"), "utf8")) as { cases: Case[] };
const selected = cases.filter((c) => !splits || splits.includes(c.split));
const splitNames = [...new Set(selected.map((c) => c.split))];

if (process.argv.includes("--no-leading-slip")) RULES.leadingPossessiveSlip = false;

const FILTERS = ["character", "first", "second", "kind", "group", "season", "start", "steps", "show", "seasons", "limit"];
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

// ---- Needle, with its answers cached on disk ----

const tools: unknown[] = arg("--tools") ? JSON.parse(readFileSync(arg("--tools")!, "utf8")) : needleTools();
const cacheDir = join(import.meta.dir, ".cache");
const system = arg("--system");
const cacheFile = join(cacheDir, `needle-${Bun.hash(JSON.stringify([tools, system])).toString(36)}.json`);
const cache: Record<string, NeedleResponse> = !process.argv.includes("--no-cache") && existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, "utf8")) : {};
let needle: NeedleEngine | undefined;
let asked = 0;
let askedMs = 0;

async function askNeedle(q: string): Promise<NeedleResponse> {
  const hit = cache[q];
  if (hit) return hit;
  if (!needle) {
    const vendor = resolve(REPO_ROOT, "web/vendor/cactus");
    const createCactus = createRequire(import.meta.url)(join(vendor, "cactus.js")) as CreateCactus;
    const t0 = performance.now();
    needle = await NeedleEngine.load(createCactus, { wasmBinary: readFileSync(join(vendor, "cactus.wasm")), model: readFileSync(join(vendor, "needle3.cact")), tools, ...(system ? { system } : {}) });
    console.log(`Needle 3 loaded: ${needle.prefixTokens} tool-prefix tokens, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  }
  const t0 = performance.now();
  const r = needle.complete(q);
  askedMs += performance.now() - t0;
  asked++;
  return (cache[q] = r);
}

// ---- the ways of routing being compared ----

type Router = (kg: KnowledgeGraph, q: string) => Promise<{ calls: ToolCall[]; note?: string }>;

/** In hybrid mode, how often the answer was the model's, the rules', or both agreeing. */
const via = { model: 0, rules: 0, both: 0 };

const routers: Record<string, Router> = {
  rules: async (g, q) => ({ calls: routeByRules(g, q) }),
  needle: async (_g, q) => {
    const r = await askNeedle(q);
    return { calls: r.function_calls, note: `conf ${r.confidence ?? "-"}${r.suppressed_calls?.length ? `, withheld ${show(r.suppressed_calls)}` : ""}` };
  },
  hybrid: async (g, q) => {
    const r = await askNeedle(q);
    const routed = routeWithModel(g, q, r.function_calls, r.suppressed_calls);
    const said = r.function_calls.length ? show(r.function_calls) : `withheld ${show(r.suppressed_calls ?? [])}`;
    via[routed.via]++;
    return { calls: routed.calls, note: `${routed.via}${routed.doubt ? `: ${routed.doubt}` : ""}; needle said ${said}` };
  },
};

const table: Record<string, Record<string, string>> = {};
for (const mode of modes) {
  const route = routers[mode];
  if (!route) throw new Error(`unknown mode ${mode}`);
  const tally = new Map(splitNames.map((s) => [s, { pass: 0, n: 0 }]));
  const lines: string[] = [];
  for (const c of selected) {
    const { calls, note } = await route(kg, c.q);
    const res = calls[0] ? callTool(kg, calls[0]) : undefined;
    const read = c.accept.some((want) => matches(res, want));
    const wrong = read ? wrongAnswer(res, c) : undefined;
    const pass = read && !wrong;
    const t = tally.get(c.split)!;
    t.n++;
    if (pass) t.pass++;
    if (!pass || verbose) lines.push(`  ${pass ? "ok  " : wrong ? "ANSWER" : "FAIL"} [${c.split}] ${c.q}\n         -> ${show(calls)}${note ? `   (${note})` : ""}${res ? `\n         understood ${JSON.stringify(res.understood)}` : ""}${wrong ? `\n         read correctly, but ${wrong}` : ""}`);
  }
  table[mode] = Object.fromEntries([...tally].map(([s, { pass, n }]) => [s, `${pass}/${n} (${Math.round((100 * pass) / n)}%)`]));
  console.log(`\n== ${mode} ==\n${lines.join("\n")}`);
  if (mode === "hybrid") console.log(`  hybrid answers: ${via.model} from Needle's reading, ${via.both} where Needle and the rules agreed, ${via.rules} from the rules alone`);
}

if (asked) {
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(cache));
  console.log(`\nNeedle answered ${asked} new questions at ${(askedMs / asked / 1000).toFixed(2)} s each (the rest came from ${cacheFile}).`);
}
console.log();
console.table(table);
