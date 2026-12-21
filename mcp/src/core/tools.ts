// The tool definitions: one source for the MCP server, for Needle in the browser, and
// for the eval. Written for a very small model (see mcp/README.md, "Designing for Needle"):
// few tools, flat arguments, every argument a span the model can copy out of the question,
// free text instead of enums, descriptions that state what the tool covers.

import { followRelationships } from "./follow.ts";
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
  /** What every caller but Needle is told, where the core takes more than Needle is
   *  offered: a range of seasons where Needle is asked for one number. */
  wide?: { type: "string" | "integer"; description: string };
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

const SEASONS = `one ${PERIOD.name} (${PERIOD.first} to ${PERIOD.last}) or several: 3, 1-4, 2 and 3, the first four, the last two, after 5, before 3`;
// Needle is offered one number, which is all a span copied from a question reliably
// gives it; the rules read ranges out of the question themselves. Agents are told the rest.
const season: Param = {
  type: "integer", minimum: PERIOD.first, maximum: PERIOD.last, description: `${PERIOD.name} number, ${PERIOD.first} to ${PERIOD.last}`,
  wide: { type: "string", description: SEASONS },
};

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
        // Kept from Needle: the rules read the season out of the question, and an argument
        // Needle is offered is one it fills in.
        season: { type: "string", needle: false, description: `only what holds between the two in ${SEASONS}. Leave out for everything` },
        // Kept from Needle for the same reason. For a yes-or-no question about one kind.
        kind: { type: "string", needle: false, description: "for a yes-or-no question about one kind of relationship between the two (were they married, did one work for the other): the kind as worded in the request, e.g. married, affair, worked for. Leave out for everything between them" },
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
  {
    name: "follow_relationships",
    description:
      "Follow kinds of relationship outward from a character, several characters, a group or everyone, and list, count, rank or compare who is reached. Use it for what one lookup cannot answer: the enemies of Bree's husbands (start Bree, steps husband, enemies), who had the most affairs (steps affair, show rank), who Susan and Edie both know (start Susan and Edie, show common), which housewives never had an affair (start housewives, steps affair, show none).",
    parameters: {
      type: "object",
      properties: {
        start: { type: "string", description: "who to start from: a character's name or id, several separated by commas, or a group (housewives, kids, villains). Leave out for everyone" },
        steps: { type: "string", description: "kind words in order, separated by commas, each as relationships_of takes them: husband, enemies, kids, parents, victims, killed by, boss, affair; or any" },
        show: { type: "string", description: "list (default): the people reached. count: how many. rank: the start members by how many, most first. common: the people every start member reaches. none: the start members who reach no one" },
        seasons: { type: "string", description: SEASONS },
        limit: { type: "string", description: "for rank: how many to list, or all. Default 10" },
      },
    },
    // The rules read chains, counts and comparisons out of a question by a closed set of
    // words; Needle has not been measured on a form with this many slots.
    needle: false,
    run: (kg, a) => followRelationships(kg, a),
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
  const res = tool.run(kg, args);
  // Mistyped words the reader of the question read: said, so that a wrong guess shows.
  const read = call.respelt?.length ? [`Read ${call.respelt.map((r) => `"${r.typed}" as ${r.read.split(" or ").map((w) => `"${w}"`).join(" or ")}`).join(", ")}.`] : [];
  if (!call.unread?.length) return read.length ? { ...res, notes: [...read, ...res.notes] } : res;
  // And words that were not read: the answer is to the rest of the question.
  const each = call.unread.map((u) => `"${u.typed}"${u.may.length ? ` (${u.may.map((w) => `"${w}"`).join(" or ")}?)` : ""}`);
  return { ...res, notes: [`Not understood, and left out of this answer: ${each.join(", ")}. Check the spelling.`, ...read, ...res.notes], misread: [...res.misread, "question"] };
}

/** Should a caller that guessed this call trust it? No, if a name matched nothing or an
 *  argument was not understood: better to route the question another way. */
export const trustworthy = (r: Result) => r.ok && r.misread.length === 0;

/** The parameters as a plain JSON schema, without our own marks. Needle gets the narrow
 *  form of each argument and none of the ones kept from it; everyone else gets the wide
 *  form where there is one. */
function schema(parameters: ToolDef["parameters"], forNeedle: boolean) {
  const properties = Object.fromEntries(
    Object.entries(parameters.properties)
      .filter(([, p]) => !(forNeedle && p.needle === false))
      .map(([name, { needle: _mark, wide, ...p }]) => [name, wide && !forNeedle ? wide : p]),
  );
  return { ...parameters, properties };
}

/** The shape Needle's engine takes (also the OpenAI "function" shape, unwrapped): the
 *  definitions the untuned model is given in the eval. The tuned model the web app loads
 *  is given the ones it was trained with, web/model/tools.json, and not these. */
export const needleTools = () =>
  TOOLS.filter((t) => t.needle !== false).map(({ name, description, parameters, triggers }) => ({ name, description, parameters: schema(parameters, true), ...(triggers ? { triggers } : {}) }));

/** The shape MCP's tools/list returns. */
export const mcpTools = () => TOOLS.map(({ name, description, parameters }) => ({ name, description, inputSchema: schema(parameters, false) }));
