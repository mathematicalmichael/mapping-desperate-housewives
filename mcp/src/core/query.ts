// The five retrieval operations. Each takes loosely typed arguments (a small model or a
// person typed them), says how it understood them, and returns the matching part of the
// graph together with its evidence.

import { inferBetween, inferKin, isGrandparentOf, parentQualifier, type Inferred } from "./kin.ts";
import { degree } from "./load.ts";
import { resolveName } from "./names.ts";
import { searchRelationships } from "./search.ts";
import type { Character, CharacterHit, InferredHit, KnowledgeGraph, Relationship, RelationshipHit, Result } from "./types.ts";
import { REL_TYPES } from "./types.ts";
import { PERIOD } from "./schema.ts";
import { inPeriod, toGroup, toKind, toSeason, type KindFilter } from "./vocab.ts";

/** Evidence entries carried per relationship in a result. Legacy name-matched cites run
 *  to 170 per relationship; quoted evidence is what a reader needs, a few at a time. */
const EVIDENCE_CAP = 6;

const charHit = (c: Character): CharacterHit => {
  const hit: CharacterHit = { id: c.id, name: c.name, group: c.group, seasons: c.seasons };
  if (c.aliases.length) hit.aliases = c.aliases;
  return hit;
};

function relHit(kg: KnowledgeGraph, r: Relationship, season?: number): RelationshipHit {
  // Prefer quoted evidence, and evidence from the season that was asked about.
  const prefix = season !== undefined ? `S${String(season).padStart(2, "0")}` : undefined;
  const ranked = [...r.evidence].sort(
    (a, b) => Number(!!b.quote) - Number(!!a.quote) || Number(!!prefix && b.episode.startsWith(prefix)) - Number(!!prefix && a.episode.startsWith(prefix)),
  );
  const hit: RelationshipHit = {
    id: r.id,
    source: charHit(kg.byId.get(r.source)!),
    target: charHit(kg.byId.get(r.target)!),
    type: r.type,
    seasons: r.seasons,
    description: r.description,
    status: r.status,
    evidence: ranked.slice(0, EVIDENCE_CAP),
    evidenceTotal: r.evidence.length,
  };
  if (r.kind) hit.kind = r.kind;
  return hit;
}

const typeOrder = (t: string) => {
  const i = (REL_TYPES as readonly string[]).indexOf(t);
  return i < 0 ? REL_TYPES.length : i;
};

/** Inferred ties as a result carries them: the ties, and the recorded relationships they
 *  rest on that the result does not already list. */
function inferredHits(kg: KnowledgeGraph, found: Inferred[], listed: Relationship[], season?: number): Pick<Result, "inferred" | "support"> {
  if (!found.length) return {};
  const have = new Set(listed.map((r) => r.id));
  const support = new Map<string, Relationship>();
  for (const i of found) for (const r of i.via) if (!have.has(r.id)) support.set(r.id, r);
  const inferred = found.map((i): InferredHit => ({
    label: i.label,
    self: charHit(i.self),
    other: charHit(i.other),
    basis: i.basis,
    via: i.via.map((r) => r.id),
    ...(i.seasons ? { seasons: i.seasons } : {}),
  }));
  return { inferred, support: [...support.values()].map((r) => relHit(kg, r, season)) };
}

function result(tool: string, partial: Partial<Result> & { summary: string }): Result {
  const relationships = partial.relationships ?? [];
  const characters = partial.characters ?? [];
  const inferred = partial.inferred ?? [];
  const related = partial.related ?? [];
  const support = [...(partial.support ?? [])];
  const nodes = new Set<string>(characters.map((c) => c.id));
  for (const r of [...relationships, ...support, ...related]) nodes.add(r.source.id).add(r.target.id);
  for (const i of inferred) nodes.add(i.self.id).add(i.other.id);
  return {
    tool,
    ok: partial.ok ?? true,
    summary: partial.summary,
    understood: partial.understood ?? {},
    characters,
    relationships,
    ...(inferred.length ? { inferred, support } : {}),
    ...(related.length ? { related } : {}),
    ...(partial.paths ? { paths: partial.paths } : {}),
    ...(partial.total !== undefined ? { total: partial.total } : {}),
    notes: partial.notes ?? [],
    misread: partial.misread ?? [],
    highlight: { nodes: [...nodes], edges: [...new Set([...relationships, ...support, ...related].map((r) => r.id))] },
  };
}

function unknownName(kg: KnowledgeGraph, tool: string, asked: unknown): Result {
  const said = typeof asked === "string" && asked.trim() ? `"${asked.trim()}"` : "that name";
  const top = [...kg.characters].sort((a, b) => degree(kg, b.id) - degree(kg, a.id)).slice(0, 8);
  return result(tool, {
    ok: false,
    summary: `No character matches ${said}.`,
    notes: [`Try a first or last name. Best-connected characters: ${top.map((c) => c.name).join(", ")}.`],
  });
}

function seasonArg(v: unknown, notes: string[], misread: string[]): number | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  const s = toSeason(v);
  if (s === undefined || !inPeriod(s)) {
    misread.push("season");
    notes.push(`Season ${JSON.stringify(v)} is not one of ${PERIOD.first} to ${PERIOD.last}, so all seasons are shown.`);
    return undefined;
  }
  return s;
}

/** How many to return: a whole number of at least one, as a number or as digits. */
function limitArg(v: unknown, notes: string[], misread: string[]): number | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  const n = typeof v === "number" ? v : typeof v === "string" && /^\s*\d+\s*$/.test(v) ? Number(v) : NaN;
  if (!Number.isInteger(n) || n < 1) {
    misread.push("limit");
    notes.push(`Limit ${JSON.stringify(v)} is not a whole number of at least 1, so the best matches are shown.`);
    return undefined;
  }
  return n;
}

const PARENT_WORD = "father|mother|dad|mom|mum|parents?|stepfather|stepmother";
const CHILD_WORD = "sons?|daughters?|child|children|kids?|baby|stepson|stepdaughter";

/** For a parent-and-child relationship recorded without a direction ("Mother and son"):
 *  is `self` the child? Undefined when nothing in the data says. Two signals: a
 *  possessive in the description ("Susan's biological father"), and one of the two being
 *  in the "child" group while the other is not. */
function selfIsChild(kg: KnowledgeGraph, r: Relationship, self: string): boolean | undefined {
  const me = kg.byId.get(self)!;
  const them = kg.byId.get(r.source === self ? r.target : r.source)!;
  const tokens = (c: Character) => c.name.split(/\s+/).map((t) => t.replace(/[^\p{L}]/gu, "")).filter((t) => t.length > 1);
  // What the description calls the other person, relative to `c`: "<c>'s father" -> parent.
  const calledBy = (c: Character, other: Character) => {
    const own = tokens(c).filter((t) => !tokens(other).includes(t));
    if (!own.length) return undefined;
    const m = new RegExp(`\\b(?:${own.join("|")})['’]s\\s+(?:[\\w-]+\\s+){0,2}?(?:(${PARENT_WORD})|(${CHILD_WORD}))\\b(?!-in-law)`, "i").exec(r.description);
    return m ? (m[1] ? "parent" : "child") : undefined;
  };
  const toMe = calledBy(me, them);
  if (toMe) return toMe === "parent";
  const toThem = calledBy(them, me);
  if (toThem) return toThem === "child";
  if ((me.group === "child") !== (them.group === "child")) return me.group === "child";
  return undefined;
}

function applyKind(kg: KnowledgeGraph, rels: Relationship[], k: KindFilter, self: string, notes: string[]): Relationship[] {
  const ofType = rels.filter((r) => r.type === k.type);
  if (!k.kinds && !k.pattern) return ofType;
  let fine = ofType.filter((r) => (r.kind ? k.kinds?.includes(r.kind) && (!k.must || k.must.test(r.description)) : k.pattern?.test(`${r.description} ${r.id}`)));
  const worded = fine.length > 0;
  // Direction is recorded where the data states the kind (source -> target).
  if (k.side) fine = fine.filter((r) => !r.kind || (k.side === "source" ? r.source : r.target) === self);
  // Where it does not, "Susan's mom" still should not answer with Susan's children:
  // drop the ones the data shows to be the wrong way round, and say so about the rest.
  const unsure = new Set<Relationship>();
  if (k.side && k.kinds?.includes("parent")) {
    const wantChild = k.side === "target";
    fine = fine.filter((r) => {
      if (r.kind) return true;
      const child = selfIsChild(kg, r, self);
      if (child === undefined) unsure.add(r);
      return child === undefined || child === wantChild;
    });
  }
  if (k.role && fine.length) {
    const narrowed = fine.filter((r) => k.role!.pattern.test(r.description));
    if (narrowed.length) fine = narrowed;
    else notes.push(`The descriptions do not say which of these is the ${k.role.label}.`);
  }
  const open = fine.filter((r) => unsure.has(r)).length;
  if (open) notes.push(`${open === fine.length ? (open === 1 ? "This relationship is" : "These relationships are") : `${open} of these ${open === 1 ? "is" : "are"}`} recorded without saying who is the parent and who the child, so ${open === 1 ? "it" : "they"} may be the other way round.`);
  // Where the data states the kind, "none" is the answer. Where it does not, the wording
  // of a description is a weak signal, so a miss falls back to the whole type and says so.
  // (Parent-and-child relationships that all point the other way are not a miss.)
  if (fine.length || worded || !ofType.length || ofType.some((r) => r.kind)) return fine;
  notes.push(`Nothing is recorded specifically as ${k.label}; showing every ${k.type} relationship instead.`);
  return ofType;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const also = (alts: Character[]) => `Other characters this name could mean: ${alts.map((c) => `${c.name} (${c.id})`).join(", ")}.`;

// ---- relationships_of ----

export function relationshipsOf(kg: KnowledgeGraph, args: { character?: unknown; kind?: unknown; season?: unknown }): Result {
  const tool = "relationships_of";
  const m = typeof args.character === "string" ? resolveName(kg, args.character) : null;
  if (!m) return unknownName(kg, tool, args.character);
  const c = m.character;
  const notes: string[] = [];
  const misread: string[] = [];
  const understood: Result["understood"] = { character: c.name };
  if (m.alternatives.length) notes.push(also(m.alternatives));

  let rels = kg.edgesOf.get(c.id) ?? [];
  const season = seasonArg(args.season, notes, misread);
  if (season !== undefined) {
    rels = rels.filter((r) => r.seasons.includes(season));
    understood.season = season;
  }
  const kind = toKind(args.kind);
  if (kind) {
    rels = applyKind(kg, rels, kind, c.id, notes);
    understood.kind = kind.label;
  } else if (kind === undefined) {
    misread.push("kind");
    notes.push(`"${String(args.kind)}" is not a kind of relationship I recognise, so every kind is shown.`);
  }

  const other = (r: Relationship) => (r.source === c.id ? r.target : r.source);

  // Kin that follows from other relationships: worked out where it is not on record.
  let found: Inferred[] = [];
  if (kind?.derive) {
    if (kind.derive === "grandparent" || kind.derive === "grandchild") {
      // A recorded grandparent tie does not say who is the elder; the parent records may.
      const wantElder = kind.derive === "grandparent";
      rels = rels.filter((r) => {
        const them = kg.byId.get(other(r))!;
        const elder = isGrandparentOf(kg, them.id, c.id) ? true : isGrandparentOf(kg, c.id, them.id) ? false : (them.group === "child") !== (c.group === "child") ? c.group === "child" : undefined;
        return elder === undefined || elder === wantElder;
      });
    }
    found = inferKin(kg, c, kind.derive, season);
  }

  // "Andrew's dad" matches his father and his stepfather: the plain parent goes first and
  // the other is named for what the description says he is.
  const step = (r: Relationship) => r.kind === "parent" && parentQualifier(r) === "step";
  if (kind?.side && kind.kinds?.includes("parent")) {
    const word = /\((.+)\)$/.exec(kind.label)?.[1] ?? "parent";
    const stepWord: Record<string, string> = { father: "stepfather", mother: "stepmother", parents: "step-parent", son: "stepson", daughter: "stepdaughter", children: "stepchild" };
    for (const r of rels) {
      const q = r.kind === "parent" ? parentQualifier(r) : "";
      if (q !== "step" && q !== "adoptive") continue;
      const them = kg.byId.get(other(r))!;
      const what = q === "step" ? stepWord[word] ?? "step-parent" : `adoptive ${word === "parents" ? "parent" : word === "children" ? "child" : word}`;
      notes.push(`${them.name} is ${c.name}'s ${what}, going by the description.`);
    }
  }

  const sorted = [...rels].sort((a, b) => typeOrder(a.type) - typeOrder(b.type) || Number(step(a)) - Number(step(b)) || degree(kg, other(b)) - degree(kg, other(a)));
  const total = sorted.length + found.length;
  const scope = `${kind ? `${kind.label} ` : ""}relationship${total === 1 ? "" : "s"}${season !== undefined ? ` in season ${season}` : ""}`;
  const split = !found.length ? "" : sorted.length ? `: ${sorted.length} on record, ${found.length} inferred from other relationships` : `, none on record: ${found.length === 1 ? "it is" : "they are"} inferred from other relationships`;
  return result(tool, {
    summary: `${c.name} has ${total || "no"} ${scope}${split}.`,
    understood,
    characters: [charHit(c)],
    relationships: sorted.map((r) => relHit(kg, r, season)),
    ...inferredHits(kg, found, sorted, season),
    notes,
    misread,
  });
}

// ---- connection_between ----

/** Shortest chains of relationships from a to b; at most `limit` of the shortest length. */
function shortestPaths(kg: KnowledgeGraph, a: string, b: string, limit = 3): Relationship[][] {
  const dist = new Map<string, number>([[a, 0]]);
  const parents = new Map<string, Relationship[]>();
  let frontier = [a];
  while (frontier.length && !dist.has(b)) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const r of kg.edgesOf.get(id) ?? []) {
        const to = r.source === id ? r.target : r.source;
        const d = dist.get(to);
        if (d === undefined) {
          dist.set(to, dist.get(id)! + 1);
          parents.set(to, [r]);
          next.push(to);
        } else if (d === dist.get(id)! + 1) {
          parents.get(to)!.push(r);
        }
      }
    }
    frontier = next;
  }
  if (!dist.has(b)) return [];
  const paths: Relationship[][] = [];
  const walk = (node: string, tail: Relationship[]) => {
    if (paths.length >= limit) return;
    if (node === a) return void paths.push(tail);
    const seen = new Set<string>(); // one path per intermediate character, not per parallel edge
    for (const r of parents.get(node) ?? []) {
      const from = r.source === node ? r.target : r.source;
      if (seen.has(from)) continue;
      seen.add(from);
      walk(from, [r, ...tail]);
    }
  };
  walk(b, []);
  return paths;
}

export function connectionBetween(kg: KnowledgeGraph, args: { first?: unknown; second?: unknown }): Result {
  const tool = "connection_between";
  const ma = typeof args.first === "string" ? resolveName(kg, args.first) : null;
  if (!ma) return unknownName(kg, tool, args.first);
  const mb = typeof args.second === "string" ? resolveName(kg, args.second) : null;
  if (!mb) return unknownName(kg, tool, args.second);
  const a = ma.character;
  let b = mb.character;
  const notes: string[] = [];
  // "Juanita and Juanita Solis": if both names landed on one character, try the runner-up.
  if (a === b && mb.alternatives[0]) b = mb.alternatives[0];
  if (a === b) return relationshipsOf(kg, { character: a.id });
  if (ma.alternatives.length) notes.push(also(ma.alternatives));
  const otherB = mb.alternatives.filter((c) => c !== b);
  if (otherB.length) notes.push(also(otherB));
  const understood = { first: a.name, second: b.name };

  const direct = (kg.edgesOf.get(a.id) ?? []).filter((r) => r.source === b.id || r.target === b.id);
  // Siblings, grandparents and in-laws are mostly not recorded: they follow from parent
  // and spouse records, and are reported as inferred.
  const kin = inferBetween(kg, a, b);
  const byInference = kin ? `It follows from other relationships that ${b.name} is ${a.name}'s ${kin.label}.` : "";
  if (direct.length) {
    const sorted = [...direct].sort((x, y) => (x.seasons[0] ?? 9) - (y.seasons[0] ?? 9) || typeOrder(x.type) - typeOrder(y.type));
    return result(tool, {
      summary: `${a.name} and ${b.name} are directly connected by ${plural(sorted.length, "relationship")}.${byInference && ` ${byInference}`}`,
      understood,
      characters: [charHit(a), charHit(b)],
      relationships: sorted.map((r) => relHit(kg, r)),
      ...inferredHits(kg, kin ? [kin] : [], sorted),
      notes,
    });
  }
  if (kin) {
    return result(tool, {
      summary: `${a.name} and ${b.name} have no relationship recorded between them. ${byInference}`,
      understood,
      characters: [charHit(a), charHit(b)],
      ...inferredHits(kg, [kin], []),
      notes,
    });
  }

  const paths = shortestPaths(kg, a.id, b.id);
  if (!paths.length) {
    return result(tool, { summary: `${a.name} and ${b.name} are not connected in the graph.`, understood, characters: [charHit(a), charHit(b)], notes });
  }
  const rels = [...new Set(paths.flat())];
  const names = (p: Relationship[]) => {
    const chain = [a.id];
    for (const r of p) chain.push(r.source === chain[chain.length - 1] ? r.target : r.source);
    return chain.map((id) => kg.byId.get(id)!.name).join(" – ");
  };
  notes.unshift(...paths.map((p) => `Path: ${names(p)}`));
  return result(tool, {
    summary: `${a.name} and ${b.name} have no direct relationship; the shortest link is through ${plural(paths[0]!.length - 1, "other character")}.`,
    understood,
    characters: [charHit(a), charHit(b)],
    relationships: rels.map((r) => relHit(kg, r)),
    paths: paths.map((p) => p.map((r) => r.id)),
    notes,
  });
}

// ---- list_characters ----

export function listCharacters(kg: KnowledgeGraph, args: { season?: unknown; group?: unknown }): Result {
  const tool = "list_characters";
  const notes: string[] = [];
  const misread: string[] = [];
  const understood: Result["understood"] = {};
  let chars = kg.characters;
  const season = seasonArg(args.season, notes, misread);
  if (season !== undefined) {
    chars = chars.filter((c) => c.seasons.includes(season));
    understood.season = season;
  }
  let group: string | undefined;
  if (typeof args.group === "string" && args.group.trim()) {
    group = toGroup(args.group, new Set(kg.characters.map((c) => c.group)));
    if (group) {
      chars = chars.filter((c) => c.group === group);
      understood.group = group;
    } else {
      misread.push("group");
      notes.push(`"${args.group}" is not a character group I recognise, so every group is shown. Groups: ${[...new Set(kg.characters.map((c) => c.group))].join(", ")}.`);
    }
  }
  const sorted = [...chars].sort((a, b) => degree(kg, b.id) - degree(kg, a.id) || a.name.localeCompare(b.name));
  const what = group ? `${group} character${sorted.length === 1 ? "" : "s"}` : `character${sorted.length === 1 ? "" : "s"}`;
  return result(tool, {
    summary: `${sorted.length || "No"} ${what}${season !== undefined ? ` in season ${season}` : ""}.`,
    understood,
    characters: sorted.map(charHit),
    notes,
    misread,
  });
}

// ---- list_relationships ----

/** Every relationship of one kind, across the show or in one season. Unlike search_story
 *  this is a filter, not a ranking: the answer is the whole set, however large.
 *
 *  It comes in two parts. First the relationships recorded as that kind. Then the ones
 *  recorded as something else whose description still puts them in those terms: a
 *  marriage that ended in a killing is not a `killer` record, but someone asking for the
 *  murders wants to see it. The two are kept apart so the reader knows which is which. */
export function listRelationships(kg: KnowledgeGraph, args: { kind?: unknown; season?: unknown }): Result {
  const tool = "list_relationships";
  const notes: string[] = [];
  const misread: string[] = [];
  const understood: Result["understood"] = {};
  const season = seasonArg(args.season, notes, misread);
  const given = typeof args.kind === "string" && args.kind.trim() !== "";
  const kind = given ? toKind(args.kind) : null;
  if (given && kind === undefined) {
    return result(tool, {
      ok: false,
      summary: `"${String(args.kind)}" is not a kind of relationship I recognise.`,
      notes: ["Kinds: married, divorced, parents, siblings, in-laws, dating, affairs, friends, neighbors, rivals, enemies, killed, employers, coworkers; or a type: family, romantic, antagonistic, employment."],
      misread: ["kind"],
    });
  }
  if (!kind && season === undefined) {
    return result(tool, { ok: false, summary: "Give a kind of relationship, a season, or both.", notes, misread });
  }
  if (season !== undefined) understood.season = season;
  // A kind word can carry a side ("victims", "boss"); with no character to stand on it,
  // only the kind is meant.
  if (kind) understood.kind = kind.side && !kind.role ? kind.label.replace(/ \(.*\)$/, kind.kinds?.[0] ? ` (${kind.kinds[0]})` : "") : kind.label;

  const pool = season === undefined ? kg.relationships : kg.relationships.filter((r) => r.seasons.includes(season));
  let recorded = pool;
  let worded: Relationship[] = [];
  if (kind) {
    const ofType = pool.filter((r) => r.type === kind.type);
    recorded = !kind.kinds && !kind.pattern ? ofType
      : ofType.filter((r) => (r.kind ? kind.kinds?.includes(r.kind) && (!kind.must || kind.must.test(r.description)) : kind.pattern?.test(`${r.description} ${r.id}`)));
    if (kind.role) {
      const narrowed = recorded.filter((r) => kind.role!.pattern.test(r.description));
      if (narrowed.length) recorded = narrowed;
    }
    // The widening applies where the data states its kinds; without them the description
    // was the only test there was, and it has been applied already.
    const stated = new Set(recorded);
    if (kind.mention) worded = pool.filter((r) => r.kind && !stated.has(r) && kind.mention!.test(r.description));
  }

  // Through the show in order, the better-connected pair first within a season.
  const weight = (r: Relationship) => degree(kg, r.source) + degree(kg, r.target);
  const inOrder = (rs: Relationship[]) => [...rs].sort((a, b) => (a.seasons[0] ?? 9) - (b.seasons[0] ?? 9) || weight(b) - weight(a));
  const what = kind ? `${understood.kind} ` : "";
  const where = season !== undefined ? ` in season ${season}` : "";
  const noun = (n: number) => `relationship${n === 1 ? "" : "s"}`;
  const summary = !kind ? `${plural(recorded.length, "relationship")} ${recorded.length === 1 ? "is" : "are"} active${where}.`
    : `${recorded.length || "No"} ${noun(recorded.length)} ${recorded.length === 1 ? "is" : "are"} recorded as ${what.trim()}${where}${worded.length ? `; ${worded.length} more ${worded.length === 1 ? "is" : "are"} recorded as another kind but described in those terms` : ""}.`;
  return result(tool, {
    summary,
    understood,
    relationships: inOrder(recorded).map((r) => relHit(kg, r, season)),
    related: inOrder(worded).map((r) => relHit(kg, r, season)),
    notes,
    misread,
  });
}

// ---- search_story ----

export function searchStory(kg: KnowledgeGraph, args: { text?: unknown; season?: unknown; limit?: unknown }): Result {
  const tool = "search_story";
  const text = typeof args.text === "string" ? args.text.trim() : "";
  const notes: string[] = [];
  const misread: string[] = [];
  const season = seasonArg(args.season, notes, misread);
  const understood: Result["understood"] = { text };
  if (season !== undefined) understood.season = season;
  if (!text) return result(tool, { ok: false, summary: "No search words were given.", understood, notes, misread });
  // "all" is a limit too: it is resolved to the number that matched.
  const everything = typeof args.limit === "string" && /^\s*(all|every(thing)?)\s*$/i.test(args.limit);
  const asked = everything ? Infinity : limitArg(args.limit, notes, misread);
  const { hits, total } = searchRelationships(kg, text, { ...(season !== undefined ? { season } : {}), ...(asked !== undefined ? { limit: asked } : {}) });
  if (asked !== undefined) understood.limit = everything ? total : asked;
  const where = season !== undefined ? ` in season ${season}` : "";
  return result(tool, {
    // The count that matched is stated even when fewer are returned: "8 relationships
    // mention it" would read as the whole answer.
    summary: !hits.length
      ? `Nothing in the graph mentions "${text}"${where}.`
      : hits.length < total
        ? `Showing the best ${hits.length} of ${total} relationships that mention "${text}"${where}. Give a limit of ${total} to see them all.`
        : `${plural(hits.length, "relationship")} mention${hits.length === 1 ? "s" : ""} "${text}"${where}, best match first.`,
    understood,
    relationships: hits.map((h) => ({ ...relHit(kg, h.rel, season), score: Math.round(h.score * 100) / 100 })),
    total,
    notes,
    misread,
  });
}
