// The vocabulary of the dataset, read from data/schema.json: what the graph may contain
// (types, kinds, which kinds have a direction, groups, the period relationships are dated
// by) and the single words people use for it. data/graphdb.py reads the same file to
// validate the graph.
//
// Not everything is in that file. A word there is one word, so phrases are still read in
// code, and that code names kinds of this show: "killed by", "works for", "hired by",
// "ex-husband", "in-law" and "co-worker" in vocab.ts, the verbs in router.ts, the family
// reasoning in kin.ts and the parent wording in query.ts. Another dataset needs those
// places edited as well as the file. The period's name sets the word read in questions
// and said back in answers; the argument names (`season`, `seasons`) and some notes say
// "season" whatever it is.
//
// For the page the import is resolved when the code is bundled: the browser needs no
// extra request, and a change to schema.json reaches the page only after `make build`.
// The server and the CLI read the file when they start. `--graph` picks another graph;
// it does not pick another schema.

import raw from "../../../data/schema.json";

export interface KindDef {
  type: string;
  directed?: boolean;
  /** A directed kind may be recorded both ways round for one pair (the boss can change). */
  both_ways?: boolean;
  /** How the edge reads from source to target, and from target to source. */
  forward?: string;
  reverse?: string;
  /** The kind this one records as ended: `"former": "spouse"` on `ex-spouse`. */
  former?: string;
}

/** A word or group of words that asks for some relationships: one kind, several, or a
 *  whole type. The patterns are regular expressions, matched without regard to case. */
export interface TermDef {
  label: string;
  words: string;
  /** The kind said in more than one word: "went out with". */
  phrases?: string[];
  /** Those of the term's words that name the tie itself and never a person in it: "job",
   *  "work", "career". "Her kids had jobs" speaks of no one the kids are tied to. */
  ties?: string;
  type: string;
  kinds?: string[];
  /** For a term of one directed kind: the end of the record that is the subject of the
   *  term's verbs and phrases. "Killed" and "took the life of" are said of the killer,
   *  the record's source, so the person they are said of is asked about as that end. */
  subject?: "source" | "target";
  pattern?: string;
  mention?: string;
  must?: string;
  derive?: string;
}

export interface RoleDef {
  label: string;
  words: string;
  /** The role said in more than one word, as it is said of the person who has it:
   *  "works for" (that person's boss), "killed by" (that person's killer). */
  phrases?: string[];
  kind: string;
  side?: "source" | "target";
  pattern?: string;
}

interface Schema {
  period: { name: string; first: number; last: number };
  groups: Record<string, string>;
  /** A group said in more than one word, under the group's name: "bad guys". */
  group_phrases?: Record<string, string[]>;
  types: string[];
  kinds: Record<string, KindDef>;
  terms: TermDef[];
  roles: RoleDef[];
  questions: {
    /** Words that, on their own, ask for every relationship of their kind ("affairs"). */
    whole_kind: string;
    /** Words that take their kind from the kind word before them ("affair partner",
     *  "business partner") and keep their own term's meaning alone. */
    takes_kind_before?: string;
  };
  names: { titles: string; common_words: string };
  search: { synonyms: string[] };
}

export const SCHEMA = raw as Schema;

export const PERIOD = SCHEMA.period;
export const TYPES: readonly string[] = SCHEMA.types;
export const KIND_DEFS: Readonly<Record<string, KindDef>> = SCHEMA.kinds;
export const DIRECTED_KINDS: readonly string[] = Object.keys(SCHEMA.kinds).filter((k) => SCHEMA.kinds[k]!.directed);

/** The kinds that record `kind` as ended (their `former` names it): spouse -> ex-spouse. */
export const formerOf = (kind: string): string[] => Object.keys(SCHEMA.kinds).filter((k) => SCHEMA.kinds[k]!.former === kind);

/** A pattern from the schema as a regular expression. */
export const pattern = (source: string | undefined): RegExp | undefined => (source ? new RegExp(source, "i") : undefined);

/** A space-separated word list from the schema. */
export const wordList = (s: string): string[] => s.split(/\s+/).filter(Boolean);
