// Shapes shared by the loader, the queries, the MCP server and the browser demo.
// Nothing in src/core may import a Node, Bun or DOM API: the same code runs in all three.

import { DIRECTED_KINDS, TYPES } from "./schema.ts";

/** The relationship types, in the order results list them (data/schema.json). */
export const REL_TYPES: readonly string[] = TYPES;
export type RelType = string;

export type Status = "verified" | "partial" | "unverified";

/** Kinds recorded once, from source to target: in this dataset the source is the parent,
 *  the employer or the killer of the target. The inverse (child of, works for, killed by)
 *  is never stored; it is the same record read from the other end. Every other kind is
 *  symmetric. Which kinds these are is stated in data/schema.json. */
export { DIRECTED_KINDS };
export const isDirected = (kind: string | undefined): boolean => !!kind && DIRECTED_KINDS.includes(kind);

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

/** A family tie that is not recorded as a relationship of its own but follows from ones
 *  that are: two people with a parent in common are siblings. */
export interface InferredHit {
  /** What `other` is to `self`: "sibling", "step-sibling", "grandparent", "parent-in-law", ... */
  label: string;
  self: CharacterHit;
  other: CharacterHit;
  /** One sentence naming the recorded relationships it follows from. */
  basis: string;
  /** Their ids; each is in the result's `support` or `relationships`. */
  via: string[];
  /** For an in-law: the seasons of the marriage it rests on. */
  seasons?: number[];
}

// ---- follow_relationships ----

/** What a followed chain is asked to show: the people reached, how many, the start
 *  members ordered by how many, the people every start member reaches, or the start
 *  members who reach no one. */
export type Show = "list" | "count" | "rank" | "common" | "none";

/** One step of a path: the person it arrives at and the recorded relationship it went by.
 *  An inferred tie (a sibling worked out from a shared parent) names the relationships it
 *  follows from and what it is. */
export interface Hop {
  to: string;
  via: string[];
  inferred?: string;
}

export interface Reached {
  character: CharacterHit;
  /** One path from the start member to this person; there may be others. */
  path: Hop[];
}

/** The people one start member reaches. */
export interface StartGroup {
  start: CharacterHit;
  people: Reached[];
}

/** The answer as ids and numbers, for a program to compare. Which key it has follows
 *  from `show` and from whether there were steps:
 *  - `members`: the start members themselves (list, no steps), `count`: how many;
 *  - `people`: start id -> the ids reached, every start member included;
 *  - `counts`: start id -> how many, zeros included;
 *  - `ranking`: [start id, how many], largest first, ties by name, zeros left out, all of them;
 *  - `common`: the ids every start member reaches; `none`: the start ids that reach no one. */
export type FormAnswer =
  | { members: string[] }
  | { count: number }
  | { people: Record<string, string[]> }
  | { counts: Record<string, number> }
  | { ranking: [id: string, count: number][] }
  | { common: string[] }
  | { none: string[] };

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
  /** Ties worked out from recorded relationships rather than recorded themselves. */
  inferred?: InferredHit[];
  /** The recorded relationships the inferred ties rest on, with their evidence. */
  support?: RelationshipHit[];
  /** list_relationships: relationships recorded as some other kind whose description
   *  nonetheless puts them in the terms asked for (a marriage that ended in a killing). */
  related?: RelationshipHit[];
  /** search_story: how many relationships matched. `relationships` holds the best of
   *  them, or as many as the caller's limit asked for. follow_relationships, for a
   *  ranking: how many start members are in it, of which `tally` holds the first. */
  total?: number;
  /** follow_relationships: what was asked to be shown. */
  show?: Show;
  /** follow_relationships: per start member, the people reached and a path to each.
   *  Start members who reach no one are left out; for a ranking, those not listed are. */
  groups?: StartGroup[];
  /** follow_relationships, count and rank: start members with how many each reaches. */
  tally?: { character: CharacterHit; count: number }[];
  /** follow_relationships: the answer as ids and numbers. */
  answer?: FormAnswer;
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
  /** Set by the reader of a question, not by a caller: words of the question that look
   *  mistyped and could not be read, each with the words it may be. The call is the
   *  reading of the question without them, and its result says so. */
  unread?: { typed: string; may: string[] }[];
  /** Set by the reader of a question too: mistyped words that it read, as typed and as
   *  read ("their or there" where either reading gives this call). The result says so,
   *  and nothing is misread. */
  respelt?: { typed: string; read: string }[];
}
