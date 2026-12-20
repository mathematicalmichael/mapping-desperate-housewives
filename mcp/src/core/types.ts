// Shapes shared by the loader, the queries, the MCP server and the browser demo.
// Nothing in src/core may import a Node, Bun or DOM API: the same code runs in all three.

export const REL_TYPES = ["family", "romantic", "neighbor", "antagonistic", "employment"] as const;
export type RelType = (typeof REL_TYPES)[number];

export type Status = "verified" | "partial" | "unverified";

/** One citation. `auto` marks a legacy `cite` entry produced by name matching: an episode
 *  in which both names occur, never checked against the text. */
export interface Evidence {
  /** "S01E02", or "S01" for a legacy season-level cite. */
  episode: string;
  source?: string;
  section?: string;
  quote?: string;
  claim?: string;
  auto?: boolean;
}

export interface Character {
  id: string;
  name: string;
  seasons: number[];
  group: string;
  aliases: string[];
  evidence: Evidence[];
  status?: Status;
}

export interface Relationship {
  id: string;
  source: string;
  target: string;
  type: string;
  /** Finer than `type` (spouse, parent, affair, killer, ...). Absent in older data. */
  kind?: string;
  seasons: number[];
  description: string;
  evidence: Evidence[];
  status: Status;
}

export interface Episode {
  id: string;
  season: number;
  episode: number;
  title: string;
  airDate?: string;
}

export interface KnowledgeGraph {
  characters: Character[];
  relationships: Relationship[];
  byId: Map<string, Character>;
  relById: Map<string, Relationship>;
  /** Relationships touching a character, in file order. */
  edgesOf: Map<string, Relationship[]>;
  episodes: Map<string, Episode>;
  /** Records the loader skipped or repaired, for the caller to report. */
  problems: string[];
}

// ---- query results ----

export interface CharacterHit {
  id: string;
  name: string;
  group: string;
  seasons: number[];
  aliases?: string[];
}

export interface RelationshipHit {
  id: string;
  source: CharacterHit;
  target: CharacterHit;
  type: string;
  kind?: string;
  seasons: number[];
  description: string;
  status: Status;
  /** Capped; `evidenceTotal` is the full count. */
  evidence: Evidence[];
  evidenceTotal: number;
  /** Search relevance, when the result came from search_story. */
  score?: number;
}

/** What a tool returns. `highlight` is what the web app lights up; the text rendering
 *  for agents is derived from the rest (see render.ts). */
export interface Result {
  tool: string;
  ok: boolean;
  /** One sentence stating what was found. */
  summary: string;
  /** How each argument was understood, for display and correction. */
  understood: Record<string, string | number>;
  characters: CharacterHit[];
  relationships: RelationshipHit[];
  /** For connection_between with no direct tie: each path is a chain of relationship ids. */
  paths?: string[][];
  notes: string[];
  /** Arguments that were given but could not be understood (and were therefore ignored).
   *  A caller that guessed the arguments, such as a small model, should distrust the call. */
  misread: string[];
  highlight: { nodes: string[]; edges: string[] };
}

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
}
