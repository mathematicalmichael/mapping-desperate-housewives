// Keyword search over relationship descriptions and their evidence (BM25).
// Small enough to rebuild on load: one document per relationship.

import { SCHEMA } from "./schema.ts";
import type { KnowledgeGraph, Relationship } from "./types.ts";
import { isStopword, stem, toKind, words, type KindFilter } from "./vocab.ts";

interface Doc {
  rel: Relationship;
  tf: Map<string, number>;
  length: number;
}

interface SearchIndex {
  docs: Doc[];
  df: Map<string, number>;
  avgLength: number;
}

// Query-side expansion for the words plots turn on.
const SYNONYM_GROUPS = SCHEMA.search.synonyms;
const SYNONYMS = new Map<string, string[]>();
for (const g of SYNONYM_GROUPS) {
  const ws = [...new Set(g.split(" ").map(stem))];
  for (const w of ws) SYNONYMS.set(w, ws.filter((o) => o !== w));
}

const terms = (s: string) => words(s).filter((t) => !isStopword(t)).map(stem);

const indexes = new WeakMap<KnowledgeGraph, SearchIndex>();

function build(kg: KnowledgeGraph): SearchIndex {
  const docs: Doc[] = [];
  const df = new Map<string, number>();
  for (const rel of kg.relationships) {
    const a = kg.byId.get(rel.source)!;
    const b = kg.byId.get(rel.target)!;
    const text = [
      rel.description, rel.description, // the description is the claim itself: count it twice
      a.name, b.name, ...a.aliases, ...b.aliases,
      rel.type, rel.kind ?? "",
      ...rel.evidence.flatMap((e) => [e.claim ?? "", e.quote ?? ""]),
    ].join(" ");
    const tf = new Map<string, number>();
    const toks = terms(text);
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    docs.push({ rel, tf, length: toks.length });
  }
  const avgLength = docs.reduce((n, d) => n + d.length, 0) / Math.max(1, docs.length);
  return { docs, df, avgLength };
}

function indexOf(kg: KnowledgeGraph): SearchIndex {
  let idx = indexes.get(kg);
  if (!idx) indexes.set(kg, (idx = build(kg)));
  return idx;
}

const wordSets = new WeakMap<KnowledgeGraph, Set<string>>();

/** Every word of the story text as it is written there, not stemmed: the nearest thing
 *  to a dictionary the graph carries. A word found here is a word, whatever it is near. */
export function storyWords(kg: KnowledgeGraph): Set<string> {
  let set = wordSets.get(kg);
  if (!set) {
    set = new Set<string>();
    for (const rel of kg.relationships) for (const t of words([rel.description, rel.type, rel.kind ?? "", ...rel.evidence.flatMap((e) => [e.claim ?? "", e.quote ?? ""])].join(" "))) set.add(t);
    wordSets.set(kg, set);
  }
  return set;
}

/** Does this word, or a synonym of it, occur anywhere in the story text? A word that
 *  does is a topic to search for, not a misspelt name ("arson" is one letter from Orson). */
export function inStory(kg: KnowledgeGraph, word: string): boolean {
  const idx = indexOf(kg);
  return terms(word).some((t) => idx.df.has(t) || (SYNONYMS.get(t) ?? []).some((s) => idx.df.has(s)));
}

export interface SearchHit {
  rel: Relationship;
  score: number;
}

export interface SearchFound {
  /** Best match first. */
  hits: SearchHit[];
  /** How many relationships matched, returned or not. */
  total: number;
}

/** How many are returned when the caller gives no limit. */
const SHOWN = 8;

/** Without a limit: the best matches, which are the ones scoring within reach of the best
 *  of them, and at most eight. With one: that many from the top of everything that
 *  matched. Either way `total` counts everything that matched, so a caller can say "8 of
 *  32" and ask for the rest. */
export function searchRelationships(kg: KnowledgeGraph, query: string, opts: { seasons?: readonly number[]; limit?: number } = {}): SearchFound {
  const idx = indexOf(kg);
  const base = [...new Set(terms(query))];
  if (!base.length) return { hits: [], total: 0 };
  // Each query word scores as its best-matching variant, synonyms at a discount.
  const groups = base.map((t) => [{ t, w: 1 }, ...(SYNONYMS.get(t) ?? []).map((s) => ({ t: s, w: 0.6 }))]);
  // A word that names a kind of relationship ("murdered", "affair") favours relationships
  // recorded as that kind over ones that merely use a similar word.
  const kinds = base.map((t) => toKind(t)).filter((k): k is KindFilter => !!k);
  const kindBoost = (rel: Relationship) => {
    let boost = 1;
    for (const k of kinds) {
      if (rel.kind && k.kinds?.includes(rel.kind)) boost = Math.max(boost, 1.6);
      else if (rel.type === k.type) boost = Math.max(boost, 1.15);
    }
    return boost;
  };
  const N = idx.docs.length;
  const k1 = 1.2;
  const b = 0.6;
  const hits: SearchHit[] = [];
  for (const d of idx.docs) {
    if (opts.seasons && !d.rel.seasons.some((s) => opts.seasons!.includes(s))) continue;
    let score = 0;
    let matched = 0;
    for (const g of groups) {
      let best = 0;
      for (const { t, w } of g) {
        const tf = d.tf.get(t);
        if (!tf) continue;
        const n = idx.df.get(t) ?? 0;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        best = Math.max(best, w * idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / idx.avgLength))));
      }
      if (best) matched++;
      score += best;
    }
    // Reward covering more of the question's words over repeating one of them, and drop
    // documents that do not share most of them: with every quote indexed, some
    // relationship contains almost any one word ("weather today" is not a hit because a
    // quote says "today").
    if (matched * 2 > groups.length) hits.push({ rel: d.rel, score: score * (matched / groups.length) * kindBoost(d.rel) });
  }
  hits.sort((x, y) => y.score - x.score);
  if (opts.limit !== undefined) return { hits: hits.slice(0, opts.limit), total: hits.length };
  const top = hits[0]?.score ?? 0;
  return { hits: hits.filter((h) => h.score >= top * 0.35).slice(0, SHOWN), total: hits.length };
}
