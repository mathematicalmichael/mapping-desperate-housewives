// Family ties that follow from recorded relationships.
//
// The graph records a parent once (source is the parent) and a marriage once. It does not
// record everything those imply: two people with a parent in common are siblings, a
// parent's parent is a grandparent, a spouse's parent is an in-law. Rather than store an
// edge for each (most would carry no story of their own), they are worked out here when
// asked for, named as inferred, and returned with the relationships they rest on.
//
// Only data that states its kinds can be reasoned over: a graph without `kind` yields
// nothing here.

import type { Character, KnowledgeGraph, Relationship } from "./types.ts";
import type { Kin } from "./vocab.ts";

export interface Inferred {
  kin: Kin;
  /** What `other` is to `self`: "sibling", "step-sibling", "grandparent", "parent-in-law". */
  label: string;
  self: Character;
  other: Character;
  /** The recorded relationships it follows from, in the order the basis names them. */
  via: Relationship[];
  basis: string;
  /** In-laws only: the seasons of the marriage. */
  seasons?: number[];
}

const edges = (kg: KnowledgeGraph, id: string) => kg.edgesOf.get(id) ?? [];
const parentEdges = (kg: KnowledgeGraph, id: string) => edges(kg, id).filter((r) => r.kind === "parent" && r.target === id);
const childEdges = (kg: KnowledgeGraph, id: string) => edges(kg, id).filter((r) => r.kind === "parent" && r.source === id);
const spouseEdges = (kg: KnowledgeGraph, id: string) => edges(kg, id).filter((r) => r.kind === "spouse");
const otherEnd = (r: Relationship, id: string) => (r.source === id ? r.target : r.source);
const who = (kg: KnowledgeGraph, id: string) => kg.byId.get(id)!;

/** Parent records cover step-parents, adoptive parents and birth parents alike; only the
 *  description says which. Empty when it does not say. */
export function parentQualifier(r: Relationship): "" | "step" | "adoptive" | "biological" {
  if (/\bstep-?\s?(mother|father|parent|son|daughter|child|mom|dad)/i.test(r.description)) return "step";
  if (/adopt|foster|\braised\b/i.test(r.description)) return "adoptive";
  if (/biological|birth (mother|father|parent)/i.test(r.description)) return "biological";
  return "";
}

const asParent = (r: Relationship) => {
  const q = parentQualifier(r);
  return q === "step" ? "step-parent" : q ? `${q} parent` : "parent";
};

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

interface SiblingTie {
  other: string;
  via: Relationship[];
  label: "sibling" | "half-sibling" | "step-sibling";
  basis: string;
}

/** Siblings of `id`: the recorded ones, then everyone who shares a recorded parent. */
function siblingTies(kg: KnowledgeGraph, id: string): { stored: Map<string, Relationship>; derived: SiblingTie[] } {
  const me = who(kg, id);
  const stored = new Map<string, Relationship>();
  for (const r of edges(kg, id)) if (r.kind === "sibling") stored.set(otherEnd(r, id), r);

  const shared = new Map<string, [mine: Relationship, theirs: Relationship][]>();
  for (const mine of parentEdges(kg, id)) {
    for (const theirs of childEdges(kg, mine.source)) {
      if (theirs.target === id) continue;
      const pairs = shared.get(theirs.target) ?? [];
      pairs.push([mine, theirs]);
      shared.set(theirs.target, pairs);
    }
  }
  const derived: SiblingTie[] = [];
  for (const [other, pairs] of shared) {
    if (stored.has(other)) continue;
    const them = who(kg, other);
    // Step-siblings when every parent they share is a step-parent to one of them.
    const isStep = (r: Relationship) => parentQualifier(r) === "step";
    const plain = pairs.filter(([mine, theirs]) => !isStep(mine) && !isStep(theirs));
    const step = plain.length === 0;
    // Half-siblings when they share exactly one parent and the records rule out a second:
    // a parent of one is on record as the other's step-parent, or each has a further parent
    // the other does not. One shared parent and nothing else on record proves nothing,
    // since the other parent may simply not be recorded.
    const sharedPlain = new Set(plain.map(([mine]) => mine.source));
    const further = (child: string) => parentEdges(kg, child).some((p) => !isStep(p) && !sharedPlain.has(p.source));
    const half = plain.length === 1 && (pairs.some(([mine, theirs]) => isStep(mine) !== isStep(theirs)) || (further(id) && further(other)));
    const parents = pairs.map(([mine, theirs]) => {
      const p = who(kg, mine.source).name;
      const a = asParent(mine);
      const b = asParent(theirs);
      if (a === "parent" && b === "parent") return p;
      return a === b ? `${p} (${a} of both)` : `${p} (${a} of ${me.name}, ${b} of ${them.name})`;
    });
    derived.push({
      other,
      via: pairs.flat(),
      label: step ? "step-sibling" : half ? "half-sibling" : "sibling",
      basis: `${me.name} and ${them.name} have ${pairs.length === 1 ? "a parent" : `${pairs.length} parents`} in common on record: ${list(parents)}.`,
    });
  }
  return { stored, derived };
}

function siblings(kg: KnowledgeGraph, self: Character): Inferred[] {
  return siblingTies(kg, self.id).derived.map((t) => ({
    kin: "sibling",
    label: t.label,
    self,
    other: who(kg, t.other),
    via: t.via,
    basis: t.basis,
  }));
}

function grand(kg: KnowledgeGraph, self: Character, up: boolean): Inferred[] {
  const out: Inferred[] = [];
  const near = up ? parentEdges(kg, self.id) : childEdges(kg, self.id);
  for (const first of near) {
    const middle = up ? first.source : first.target;
    for (const second of up ? parentEdges(kg, middle) : childEdges(kg, middle)) {
      const other = up ? second.source : second.target;
      if (other === self.id) continue;
      const [upper, lower] = up ? [second, first] : [first, second];
      const step = parentQualifier(upper) === "step" || parentQualifier(lower) === "step";
      const [old, young] = up ? [who(kg, other), self] : [self, who(kg, other)];
      out.push({
        kin: up ? "grandparent" : "grandchild",
        label: `${step ? "step-" : ""}${up ? "grandparent" : "grandchild"}`,
        self,
        other: who(kg, other),
        via: [upper, lower],
        basis: `${old.name} is on record as ${asParent(upper)} of ${who(kg, middle).name}, who is on record as ${asParent(lower)} of ${young.name}.`,
      });
    }
  }
  return out;
}

function inLaws(kg: KnowledgeGraph, self: Character, seasons?: readonly number[]): Inferred[] {
  const out: Inferred[] = [];
  const during = (r: Relationship) => seasons === undefined || r.seasons.some((s) => seasons.includes(s));
  const add = (label: string, other: string, marriage: Relationship, rest: Relationship[], basis: string) => {
    if (other === self.id) return;
    out.push({ kin: "in-law", label, self, other: who(kg, other), via: [marriage, ...rest], basis, seasons: marriage.seasons });
  };

  // Through my own marriages: my spouse's parents and siblings.
  for (const m of spouseEdges(kg, self.id).filter(during)) {
    const spouse = who(kg, otherEnd(m, self.id));
    for (const p of parentEdges(kg, spouse.id)) {
      add("parent-in-law", p.source, m, [p], `${self.name} is on record as married to ${spouse.name}, and ${who(kg, p.source).name} as ${asParent(p)} of ${spouse.name}.`);
    }
    const sib = siblingTies(kg, spouse.id);
    for (const [other, r] of sib.stored) add("sibling-in-law", other, m, [r], `${self.name} is on record as married to ${spouse.name}, and ${who(kg, other).name} as ${spouse.name}'s sibling.`);
    for (const t of sib.derived) add("sibling-in-law", t.other, m, t.via, `${self.name} is on record as married to ${spouse.name}. ${t.basis}`);
  }
  // Through my children's marriages.
  for (const c of childEdges(kg, self.id)) {
    const child = who(kg, c.target);
    for (const m of spouseEdges(kg, child.id).filter(during)) {
      const other = otherEnd(m, child.id);
      add("child-in-law", other, m, [c], `${self.name} is on record as ${asParent(c)} of ${child.name}, and ${child.name} as married to ${who(kg, other).name}.`);
    }
  }
  // Through my siblings' marriages.
  const mine = siblingTies(kg, self.id);
  const sibs: [id: string, via: Relationship[], basis: string][] = [
    ...[...mine.stored].map(([id, r]): [string, Relationship[], string] => [id, [r], `${who(kg, id).name} is on record as ${self.name}'s sibling`]),
    ...mine.derived.map((t): [string, Relationship[], string] => [t.other, t.via, t.basis.replace(/\.$/, "")]),
  ];
  for (const [id, via, basis] of sibs) {
    for (const m of spouseEdges(kg, id).filter(during)) {
      const other = otherEnd(m, id);
      add("sibling-in-law", other, m, via, `${basis}, and ${who(kg, id).name} is on record as married to ${who(kg, other).name}.`);
    }
  }
  return out;
}

/** Do the parent records make `elder` a grandparent of `younger`? */
export const isGrandparentOf = (kg: KnowledgeGraph, elder: string, younger: string): boolean =>
  parentEdges(kg, younger).some((p) => parentEdges(kg, p.source).some((g) => g.source === elder));

/** The recorded relationship that already states this tie, if there is one: it wins over
 *  the inferred tie, which then is not reported. */
export function recordedKin(kg: KnowledgeGraph, kin: Kin, a: string, b: string): Relationship | undefined {
  return edges(kg, a).find((r) => {
    if (otherEnd(r, a) !== b) return false;
    if (kin === "sibling") return r.kind === "sibling";
    if (kin === "in-law") return r.kind === "in-law";
    return r.kind === "other-family" && /grand/i.test(r.description);
  });
}

/** Kin of `self` of one sort that is not recorded as a relationship of its own. With a
 *  season or several, only people who appear in one of them (and, for in-laws, marriages
 *  that cover one). */
export function inferKin(kg: KnowledgeGraph, self: Character, kin: Kin, season?: number | readonly number[]): Inferred[] {
  const seasons = typeof season === "number" ? [season] : season;
  const found = kin === "sibling" ? siblings(kg, self) : kin === "in-law" ? inLaws(kg, self, seasons) : grand(kg, self, kin === "grandparent");
  const seen = new Set<string>();
  return found.filter((i) => {
    if (seen.has(i.other.id) || recordedKin(kg, kin, self.id, i.other.id)) return false;
    seen.add(i.other.id);
    return seasons === undefined || i.other.seasons.some((s) => seasons.includes(s));
  });
}

const ALL: Kin[] = ["sibling", "grandparent", "grandchild", "in-law"];

/** How `b` stands to `a` by inference, when nothing recorded between them says it. */
export function inferBetween(kg: KnowledgeGraph, a: Character, b: Character): Inferred | undefined {
  for (const kin of ALL) {
    const hit = inferKin(kg, a, kin).find((i) => i.other === b);
    if (hit) return hit;
  }
  return undefined;
}
