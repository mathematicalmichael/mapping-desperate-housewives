// The tool definitions: one source for the MCP server, for Needle in the browser, and
// for the eval. Written for a very small model (see mcp/README.md, "Designing for Needle"):
// few tools, flat arguments, every argument a span the model can copy out of the question,
// free text instead of enums, descriptions that state what the tool covers.

import { connectionBetween, listCharacters, listRelationships, relationshipsOf, searchStory } from "./query.ts";
import { PERIOD } from "./schema.ts";
import type { KnowledgeGraph, Result, ToolCall } from "./types.ts";

interface Param {
  type: "string" | "integer";
  description: string;
  minimum?: number;
  maximum?: number;
  /** False to keep the argument from Needle, which fills in what it is offered: an agent
   *  sets it after reading a result, and nothing in a question is a span to copy into it. */
  needle?: false;
}

export interface ToolDef {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, Param>;
    required?: string[];
  };
  /** Needle only: case-insensitive regexes; a match forces a call to one of the matching tools. */
  triggers?: string[];
  /** False to keep the tool from Needle. Agents over MCP and the rules still use it. */
  needle?: false;
  run(kg: KnowledgeGraph, args: Record<string, unknown>): Result;
}

const season: Param = { type: "integer", minimum: PERIOD.first, maximum: PERIOD.last, description: `${PERIOD.name} number, ${PERIOD.first} to ${PERIOD.last}` };

export const TOOLS: ToolDef[] = [
  {
    name: "relationships_of",
    description:
      "Look up one named character: who they are and who they are connected to. Covers their family, marriages, romances and affairs, friends, enemies and work ties.",
    parameters: {
      type: "object",
      properties: {
        character: { type: "string", description: "the character's name as written in the request, e.g. Gaby, Mrs. McCluskey" },
        kind: { type: "string", description: "the kind of relationship asked about, as worded in the request, e.g. affair, married, family, enemies, friends, worked for, killed" },
        season,
      },
      required: ["character"],
    },
    // "who is Orson?", "tell me about Edie Britt": but not "who is in season 4?" and not
    // a question about two people, which the next tool owns.
    triggers: ["^\\s*(who\\s+(is|was)|who's|tell me about|what about|describe)\\s+(?!in\\b|the\\b|a\\b)(?![\\s\\S]*\\b(and|between)\\b)"],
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
    triggers: ["\\bbetween\\b[\\s\\S]*\\band\\b", "\\band\\b[\\s\\S]*\\b(related|connected|linked|know each other)\\b"],
    run: (kg, a) => connectionBetween(kg, a),
  },
  {
    name: "list_characters",
    description: "List a whole group of characters when the request names no character: the kids, the villains, the husbands, the housewives, the neighbors, or everyone in one season.",
    parameters: {
      type: "object",
      properties: {
        season,
        group: { type: "string", description: "one of these words, as written in the request: kids, villains, husbands, housewives, neighbors, lovers, family, bosses" },
      },
    },
    // Needle chose this tool whenever it was unsure (12 of the 22 hard-dev questions), and
    // the rules recognise a request for a group exactly, so it is not offered the choice.
    needle: false,
    run: (kg, a) => listCharacters(kg, a),
  },
  {
    name: "list_relationships",
    description:
      "List every relationship of one kind when the request names no character: all the affairs, the murders, the marriages, the feuds, across the whole show or in one season. The list is complete, not a sample.",
    parameters: {
      type: "object",
      properties: {
        kind: { type: "string", description: "the kind of relationship, as worded in the request, e.g. affairs, murders, marriages, friendships, rivalries" },
        season,
      },
    },
    // As with list_characters: the rules recognise a request for a whole kind exactly, and
    // every tool Needle is offered is one more it can pick wrongly.
    needle: false,
    run: (kg, a) => listRelationships(kg, a),
  },
  {
    name: "search_story",
    description: "Search the plot for an event or topic when the request names no character, such as a murder, a poisoning, blackmail, a fire or a plane crash.",
    parameters: {
      type: "object",
      properties: {
        text: { type: "string", description: "the event or topic words copied from the request" },
        season,
        limit: {
          type: "integer", minimum: 1, needle: false,
          description: "how many relationships to return. Without it, the best matches, at most 8; the result says how many matched in all",
        },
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
      notes: [`Available tools: ${TOOLS.map((t) => t.name).join(", ")}.`], misread: [], highlight: { nodes: [], edges: [] },
    };
  }
  const args = call.arguments && typeof call.arguments === "object" ? call.arguments : {};
  return tool.run(kg, args);
}

/** Should a caller that guessed this call trust it? No, if a name matched nothing or an
 *  argument was not understood: better to route the question another way. */
export const trustworthy = (r: Result) => r.ok && r.misread.length === 0;

/** The parameters as a plain JSON schema: our own `needle` marks removed and, for Needle,
 *  the arguments that carry one. */
function schema(parameters: ToolDef["parameters"], forNeedle: boolean) {
  const properties = Object.fromEntries(
    Object.entries(parameters.properties)
      .filter(([, p]) => !(forNeedle && p.needle === false))
      .map(([name, { needle: _mark, ...p }]) => [name, p]),
  );
  return { ...parameters, properties };
}

/** The shape Needle's engine takes (also the OpenAI "function" shape, unwrapped). */
export const needleTools = () =>
  TOOLS.filter((t) => t.needle !== false).map(({ name, description, parameters, triggers }) => ({ name, description, parameters: schema(parameters, true), ...(triggers ? { triggers } : {}) }));

/** The shape MCP's tools/list returns. */
export const mcpTools = () => TOOLS.map(({ name, description, parameters }) => ({ name, description, inputSchema: schema(parameters, false) }));
