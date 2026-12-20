// The vocabulary of the dataset, read from data/schema.json: the one file that says what
// the graph may contain (types, kinds, which kinds have a direction, groups, the period
// relationships are dated by) and which words people use for it. data/graphdb.py reads
// the same file to validate the graph. To run this code on another dataset, rewrite that
// file; nothing in src/core names a kind of this show except kin.ts and the parent
// wording in query.ts, which reason about families.
//
// The import is resolved when the code is bundled, so the browser needs no extra request.

import raw from "../../../data/schema.json";

export interface KindDef {
  type: string;
  directed?: boolean;
  /** A directed kind may be recorded both ways round for one pair (the boss can change). */
  both_ways?: boolean;
  /** How the edge reads from source to target, and from target to source. */
  forward?: string;
  reverse?: string;
}

/** A word or group of words that asks for some relationships: one kind, several, or a
 *  whole type. The patterns are regular expressions, matched without regard to case. */
export interface TermDef {
  label: string;
  words: string;
  type: string;
  kinds?: string[];
  pattern?: string;
  mention?: string;
  must?: string;
  derive?: string;
}

export interface RoleDef {
  label: string;
  words: string;
  kind: string;
  side?: "source" | "target";
  pattern?: string;
}

interface Schema {
  period: { name: string; first: number; last: number };
  groups: Record<string, string>;
  types: string[];
  kinds: Record<string, KindDef>;
  terms: TermDef[];
  roles: RoleDef[];
  questions: { whole_kind: string };
  names: { titles: string; common_words: string };
  search: { synonyms: string[] };
}

export const SCHEMA = raw as Schema;

export const PERIOD = SCHEMA.period;
export const TYPES: readonly string[] = SCHEMA.types;
export const KIND_DEFS: Readonly<Record<string, KindDef>> = SCHEMA.kinds;
export const DIRECTED_KINDS: readonly string[] = Object.keys(SCHEMA.kinds).filter((k) => SCHEMA.kinds[k]!.directed);

/** A pattern from the schema as a regular expression. */
export const pattern = (source: string | undefined): RegExp | undefined => (source ? new RegExp(source, "i") : undefined);

/** A space-separated word list from the schema. */
export const wordList = (s: string): string[] => s.split(/\s+/).filter(Boolean);
