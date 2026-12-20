// Try the retrieval from a shell.
//   bun src/cli.ts "who did Gaby have an affair with in season 1?"       (rule-based routing)
//   bun src/cli.ts --tool relationships_of character=Gaby kind=affair season=1
//   add --json for the structured result, --graph <path> for another graph file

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

if (!argv.length && !tool) {
  console.error(`usage: bun src/cli.ts "<question>" | --tool <name> key=value ...\ntools: ${TOOLS.map((t) => t.name).join(", ")}`);
  process.exit(2);
}

const kg = loadFromDisk(graphPath);
for (const p of kg.problems) console.error(`graph: ${p}`);

const calls: ToolCall[] = tool
  ? [{ name: tool, arguments: Object.fromEntries(argv.map((kv) => [kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1)])) }]
  : routeByRules(kg, argv.join(" "));

if (!calls.length) console.log("No tool call: the question names nothing to look up.");
for (const call of calls) {
  const res = callTool(kg, call);
  if (json) console.log(JSON.stringify({ call, result: res }, null, 2));
  else console.log(`> ${call.name}(${JSON.stringify(call.arguments)})\n${renderResult(res, kg)}\n`);
}
