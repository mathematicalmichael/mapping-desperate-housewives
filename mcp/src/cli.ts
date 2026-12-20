// Try the retrieval from a shell.
//   bun src/cli.ts "who did Gaby have an affair with in season 1?"       (rule-based routing)
//   bun src/cli.ts --tool relationships_of character=Gaby kind=affair season=1
//   bun src/cli.ts --tool follow_relationships start=bree steps=married,enemies seasons=1-4 show=list
//   add --json for the structured result, --graph <path> for another graph file
//
// follow_relationships takes character ids as start (comma-separated for several) or a
// group name; with --json its result carries `answer`, the ids and numbers alone.
//   bun src/cli.ts --forms forms.jsonl
// runs one follow_relationships form per line ({start, steps, seasons, show}, where start
// is a list of ids, a group name or null) and prints one line each: {"answer": ...}, or
// {"error": ...} for a form that could not be read.

import { readFileSync } from "node:fs";
import { callTool, renderResult, routeByRules, TOOLS } from "./core/index.ts";
import type { ToolCall } from "./core/index.ts";
import { DEFAULT_GRAPH, loadFromDisk } from "./node/disk.ts";

const argv = process.argv.slice(2);
const flag = (name: string) => {
  const i = argv.indexOf(name);
  if (i < 0) return undefined;
  const [, value] = argv.splice(i, 2);
  return value;
};
const json = argv.includes("--json") && (argv.splice(argv.indexOf("--json"), 1), true);
const graphPath = flag("--graph") ?? DEFAULT_GRAPH;
const tool = flag("--tool");
const forms = flag("--forms");

if (!argv.length && !tool && !forms) {
  console.error(`usage: bun src/cli.ts "<question>" | --tool <name> key=value ... | --forms <file.jsonl>\ntools: ${TOOLS.map((t) => t.name).join(", ")}`);
  process.exit(2);
}

const kg = loadFromDisk(graphPath);
for (const p of kg.problems) console.error(`graph: ${p}`);

if (forms) {
  const lines = readFileSync(forms, "utf8").split("\n").filter((l) => l.trim());
  for (const line of lines) {
    const f = JSON.parse(line) as { start?: unknown; steps?: unknown; seasons?: unknown; show?: unknown; limit?: unknown };
    const res = callTool(kg, { name: "follow_relationships", arguments: { start: f.start ?? undefined, steps: f.steps ?? undefined, seasons: f.seasons ?? undefined, show: f.show ?? undefined, limit: f.limit ?? undefined } });
    console.log(JSON.stringify(res.ok && !res.misread.length ? { answer: res.answer } : { error: res.summary, misread: res.misread, notes: res.notes }));
  }
  process.exit(0);
}

const calls: ToolCall[] = tool
  ? [{ name: tool, arguments: Object.fromEntries(argv.map((kv) => [kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1)])) }]
  : routeByRules(kg, argv.join(" "));

if (!calls.length) console.log("No tool call: the question names nothing to look up.");
for (const call of calls) {
  const res = callTool(kg, call);
  if (json) console.log(JSON.stringify({ call, result: res }, null, 2));
  else console.log(`> ${call.name}(${JSON.stringify(call.arguments)})\n${renderResult(res, kg)}\n`);
}
