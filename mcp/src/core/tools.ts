// The tool definitions: one source for the MCP server, for Needle in the browser, and
// for the eval. Written for a very small model (see mcp/README.md, "Designing for Needle"):
// few tools, flat arguments, every argument a span the model can copy out of the question,
// free text instead of enums, descriptions that state what the tool covers.

import { connectionBetween, listCharacters, relationshipsOf, searchStory } from "./query.ts";
import type { KnowledgeGraph, Result, ToolCall } from "./types.ts";

export interface ToolDef {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, { type: "string" | "integer"; description: string; minimum?: number; maximum?: number }>;
    required?: string[];
  };
  /** Needle only: case-insensitive regexes; a match forces a call to one of the matching tools. */
  triggers?: string[];
  run(kg: KnowledgeGraph, args: Record<string, unknown>): Result;
}

const season = { type: "integer", minimum: 1, maximum: 8, description: "season number, 1 to 8" } as const;

export const TOOLS: ToolDef[] = [
  {
    name: "relationships_of",
    description:
      "Look up one character: who they are and who they are connected to. Covers their family, marriages, romances and affairs, friends, enemies and work ties.",
    parameters: {
      type: "object",
      properties: {
        character: { type: "string", description: "the character's name as written in the request, e.g. Gaby, Mrs. McCluskey" },
        kind: { type: "string", description: "the kind of relationship asked about, as worded in the request, e.g. affair, married, family, enemies, friends, boss" },
        season,
      },
      required: ["character"],
    },
    run: (kg, a) => relationshipsOf(kg, a),
  },
  {
    name: "connection_between",
    description: "Explain how two named characters are connected to each other, how they are related, or what happened between them.",
    parameters: {
      type: "object",
      properties: {
        first: { type: "string", description: "the first character's name as written in the request" },
        second: { type: "string", description: "the second character's name as written in the request" },
      },
      required: ["first", "second"],
    },
    run: (kg, a) => connectionBetween(kg, a),
  },
  {
    name: "list_characters",
    description: "List the characters of the show, optionally only those appearing in one season or belonging to one group.",
    parameters: {
      type: "object",
      properties: {
        season,
        group: { type: "string", description: "the group asked about, as worded in the request, e.g. kids, villains, husbands, housewives, neighbors" },
      },
    },
    run: (kg, a) => listCharacters(kg, a),
  },
  {
    name: "search_story",
    description: "Search the plot for an event or topic when the request names no character, such as a murder, a poisoning, blackmail, a fire or a plane crash.",
    parameters: {
      type: "object",
      properties: {
        text: { type: "string", description: "the event or topic words copied from the request" },
        season,
      },
      required: ["text"],
    },
    run: (kg, a) => searchStory(kg, a),
  },
];

const byName = new Map(TOOLS.map((t) => [t.name, t]));

/** Run one tool call. Unknown tools and bad arguments come back as a result, never a throw. */
export function callTool(kg: KnowledgeGraph, call: ToolCall): Result {
  const tool = byName.get(call.name);
  if (!tool) {
    return {
      tool: call.name, ok: false, summary: `There is no tool called "${call.name}".`, understood: {}, characters: [], relationships: [],
      notes: [`Available tools: ${TOOLS.map((t) => t.name).join(", ")}.`], highlight: { nodes: [], edges: [] },
    };
  }
  const args = call.arguments && typeof call.arguments === "object" ? call.arguments : {};
  return tool.run(kg, args);
}

/** The shape Needle's engine takes (also the OpenAI "function" shape, unwrapped). */
export const needleTools = () => TOOLS.map(({ name, description, parameters, triggers }) => ({ name, description, parameters, ...(triggers ? { triggers } : {}) }));

/** The shape MCP's tools/list returns. */
export const mcpTools = () => TOOLS.map(({ name, description, parameters }) => ({ name, description, inputSchema: parameters }));
