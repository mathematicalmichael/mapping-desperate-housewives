// MCP server over stdio: a thin wrapper around src/core.
//   bun src/server.ts [--graph path/to/graph.json]
// Results are compact text with citations inline, sized for a small model's context.

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { callTool, mcpTools, renderResult } from "./core/index.ts";
import { DEFAULT_GRAPH, watchedGraph } from "./node/disk.ts";

const at = process.argv.indexOf("--graph");
const graphPath = at >= 0 ? process.argv[at + 1]! : DEFAULT_GRAPH;
const graph = watchedGraph(graphPath); // re-reads the file when it changes

const INSTRUCTIONS = [
  "A knowledge graph of the characters of the TV series Desperate Housewives and the relationships between them, by season.",
  "Answer questions about the show from these tools, not from memory.",
  "Names may be nicknames, partial or misspelt (Gaby, Mrs. McCluskey); each result says how it understood them.",
  "Every relationship line is followed by its evidence: episode id, source, section and a verbatim quote. Cite the episode ids you rely on.",
  "A line marked UNVERIFIED has no checked evidence behind it; say so if you use it.",
].join(" ");

const server = new Server({ name: "desperate-housewives-graph", version: "0.3.0" }, { capabilities: { tools: {} }, instructions: INSTRUCTIONS });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: mcpTools().map((t) => ({ ...t, annotations: { readOnlyHint: true } })),
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  try {
    const kg = graph();
    const result = callTool(kg, { name: req.params.name, arguments: req.params.arguments ?? {} });
    return { content: [{ type: "text", text: renderResult(result, kg) }] };
  } catch (err) {
    // Reaching here means the graph file is missing or not JSON; say which.
    return { content: [{ type: "text", text: `Could not read the graph at ${graphPath}: ${(err as Error).message}` }], isError: true };
  }
});

await server.connect(new StdioServerTransport());
