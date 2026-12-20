// Result -> compact text for an agent. Every relationship line carries its own
// citations, so a model with a small context can quote evidence without a second call.

import { isDirected, type CharacterHit, type Evidence, type Hop, type KnowledgeGraph, type RelationshipHit, type Result } from "./types.ts";

/** [1,2,3,5] -> "S1-3, S5" */
export function seasonRange(seasons: number[]): string {
  if (!seasons.length) return "no seasons recorded";
  const parts: string[] = [];
  let start = seasons[0]!;
  let prev = start;
  for (const s of [...seasons.slice(1), NaN]) {
    if (s === prev + 1) {
      prev = s;
      continue;
    }
    parts.push(start === prev ? `S${start}` : `S${start}-${prev}`);
    start = prev = s;
  }
  return parts.join(", ");
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export function evidenceLine(e: Evidence, kg?: KnowledgeGraph): string {
  const title = kg?.episodes.get(e.episode)?.title;
  const where = [e.episode + (title ? ` "${title}"` : ""), e.source, e.section].filter(Boolean).join(", ");
  if (!e.quote) return where;
  return `${where}: "${clip(e.quote, 220)}"${e.claim ? ` (shows: ${clip(e.claim, 120)})` : ""}`;
}

/** The first line of a relationship. A directed kind names what the source is and points
 *  at the target, so "who killed whom" can be read off the line: "Paul Young (killer) →
 *  Martha Huber". Every other kind is mutual. */
export function relationshipHead(r: RelationshipHit): string {
  return isDirected(r.kind) ? `${r.source.name} (${r.kind}) → ${r.target.name}` : `${r.source.name} ↔ ${r.target.name}`;
}

/** `quotes` = how many quoted citations to print; 0 prints the line alone. */
function relationshipLines(r: RelationshipHit, quotes: number, kg?: KnowledgeGraph): string[] {
  const label = r.kind ? `${r.type}/${r.kind}` : r.type;
  const lines = [`- ${relationshipHead(r)} [${label}, ${seasonRange(r.seasons)}] ${r.description} (id: ${r.id})`];
  if (!quotes) return lines;
  const quoted = r.evidence.filter((e) => !e.auto);
  const auto = r.evidence.filter((e) => e.auto);
  for (const e of quoted.slice(0, quotes)) lines.push(`    evidence: ${evidenceLine(e, kg)}`);
  if (quoted.length) {
    const more = r.evidenceTotal - Math.min(quotes, quoted.length);
    if (r.status !== "verified" || more > 0) lines.push(`    status: ${r.status}${more > 0 ? `; ${more} more citation${more === 1 ? "" : "s"} on record` : ""}`);
  } else if (auto.length) {
    lines.push(`    UNVERIFIED: no quoted evidence. Episodes where both names occur (${r.evidenceTotal} in all): ${auto.map((e) => e.episode).join(", ")}${r.evidenceTotal > auto.length ? ", …" : ""}`);
  } else {
    lines.push("    UNVERIFIED: no evidence on record.");
  }
  return lines;
}

const CHARACTER_CAP = 60;

// A result is read by a model with a small context, so its size is bounded whatever the
// question: a well-connected character has seventy relationships and each has a dozen
// citations. The fewer the relationships, the more of each one's evidence is quoted.
const QUOTES = (n: number) => (n <= 3 ? 3 : n <= 6 ? 2 : 1);
/** Past this many, only the first few carry a quote ... */
const QUOTED_WHEN_MANY = 8;
const MANY = 12;
/** ... and past this many the rest are counted, not listed. */
const LISTED = 30;
/** Short lines that follow the full ones in a list_relationships or search_story result. */
const BRIEF = 150;

/** People lines in a follow_relationships result, across all its start members. */
const REACHED = 40;
/** Names on one line of a count or a ranking. */
const NAMED = 6;

/** follow_relationships: who is reached, from whom, and by which recorded relationships.
 *  Each path names the ids it goes by; those relationships follow with their evidence. */
function followLines(res: Result, out: string[]): void {
  const names = new Map<string, string>();
  for (const r of res.relationships) names.set(r.source.id, r.source.name).set(r.target.id, r.target.name);
  const person = (c: CharacterHit) => `${c.name} (id: ${c.id}; ${c.group}; ${seasonRange(c.seasons)})`;
  const pathOf = (start: CharacterHit, path: Hop[]) =>
    [start.name, ...path.map((h) => `${names.get(h.to) ?? h.to} (${h.inferred ? `inferred ${h.inferred}, from ` : ""}${h.via.join(", ")})`)].join(" → ");
  const groups = res.groups ?? [];

  if (res.show === "common") {
    const shared = groups[0]?.people ?? [];
    for (const p of shared.slice(0, REACHED)) {
      out.push(`- ${person(p.character)}`);
      for (const g of groups) {
        const q = g.people.find((x) => x.character.id === p.character.id);
        if (q) out.push(`    ${pathOf(g.start, q.path)}`);
      }
    }
    if (shared.length > REACHED) out.push(`… and ${shared.length - REACHED} more.`);
    return;
  }

  if (res.tally) {
    // A count or a ranking: one line each, with the first few of the people counted.
    const reached = new Map(groups.map((g) => [g.start.id, g.people]));
    for (const t of res.tally.slice(0, CHARACTER_CAP)) {
      const ps = (reached.get(t.character.id) ?? []).map((p) => p.character.name);
      const who = ps.length > NAMED ? `${ps.slice(0, NAMED).join(", ")} and ${ps.length - NAMED} more` : ps.join(", ");
      out.push(`- ${t.character.name} (id: ${t.character.id}): ${t.count}${who ? ` (${who})` : ""}`);
    }
    if (res.tally.length > CHARACTER_CAP) out.push(`… and ${res.tally.length - CHARACTER_CAP} more.`);
    return;
  }

  let room = REACHED;
  groups.forEach((g, i) => {
    if (room <= 0) {
      if (room === 0) out.push(`… and ${groups.length - i} more start characters not listed. Start from fewer, or ask for a count.`);
      room = -1;
      return;
    }
    if (groups.length > 1) out.push(`From ${g.start.name} (id: ${g.start.id}), ${g.people.length}:`);
    const some = g.people.slice(0, room);
    for (const p of some) out.push(`- ${person(p.character)}: ${pathOf(g.start, p.path)}`);
    if (some.length < g.people.length) out.push(`… and ${g.people.length - some.length} more.`);
    room -= some.length;
  });
}

export function renderResult(res: Result, kg?: KnowledgeGraph): string {
  const out: string[] = [res.summary];
  const understood = Object.entries(res.understood).map(([k, v]) => `${k} = ${v}`);
  if (understood.length) out.push(`Understood as: ${understood.join("; ")}.`);

  const follows = res.tool === "follow_relationships";
  const aList = res.tool === "list_characters" || follows;
  const lead = aList ? res.characters.slice(0, CHARACTER_CAP) : res.characters;
  for (const c of lead) {
    out.push(`${aList ? "- " : ""}${c.name} (id: ${c.id}; ${c.group}; ${seasonRange(c.seasons)}${c.aliases?.length ? `; also called ${c.aliases.join(", ")}` : ""})`);
  }
  if (lead.length < res.characters.length) out.push(`… and ${res.characters.length - lead.length} more.`);
  if (follows) {
    followLines(res, out);
    if (res.relationships.length) out.push("The relationships these paths go by:");
  }

  const support = res.support ?? [];
  const related = res.related ?? [];
  const n = res.relationships.length + support.length + related.length;
  let printed = 0;
  const print = (r: RelationshipHit) => out.push(...relationshipLines(r, n > MANY ? (printed++ < QUOTED_WHEN_MANY ? 1 : 0) : QUOTES(n), kg));
  // list_relationships promises the whole set, and search_story returns as many as its
  // caller asked for, so past the full lines these go on in short ones (who, kind,
  // seasons, id) instead of stopping at a count.
  const whole = res.tool === "list_relationships" || res.tool === "search_story";
  const brief = (r: RelationshipHit) => out.push(`- ${relationshipHead(r)} [${r.kind ? `${r.type}/${r.kind}` : r.type}, ${seasonRange(r.seasons)}] (id: ${r.id})`);
  let room = LISTED; // full lines left, across the recorded relationships and the related ones
  const list = (rels: RelationshipHit[]) => {
    const full = rels.slice(0, room);
    room -= full.length;
    full.forEach(print);
    const rest = rels.slice(full.length);
    if (!rest.length) return;
    if (whole) {
      rest.slice(0, BRIEF).forEach(brief);
      if (rest.length > BRIEF) out.push(`… and ${rest.length - BRIEF} more not listed. ${res.tool === "search_story" ? "Add a word or a season to narrow the search." : "Add a kind or a season to see them."}`);
      return;
    }
    const byType = new Map<string, number>();
    for (const r of rest) byType.set(r.type, (byType.get(r.type) ?? 0) + 1);
    out.push(`… and ${rest.length} more not listed (${[...byType].map(([t, c]) => `${c} ${t}`).join(", ")}).`);
  };

  list(res.relationships);
  if (n > MANY && res.relationships.length > QUOTED_WHEN_MANY) {
    out.push(follows
      ? `Note: these paths go by ${res.relationships.length} relationships, so evidence is quoted for the first ${QUOTED_WHEN_MANY} only. Start from fewer characters, or ask relationships_of about one of them, to see each with its evidence.`
      : `Note: ${res.relationships.length} relationships matched, so evidence is quoted for the first ${QUOTED_WHEN_MANY} only. ${whole ? "Ask about one of them, or add a season," : "Ask again with a kind (family, affair, enemies, work) or a season"} to see fewer, each with its evidence.`);
  }
  if (related.length) {
    out.push("Recorded as another kind, but described in those terms:");
    list(related);
  }

  if (res.inferred?.length) {
    out.push("Inferred (not recorded as relationships of their own; each follows from the recorded relationships named):");
    for (const i of res.inferred) {
      out.push(`- ${i.other.name} is ${i.self.name}'s ${i.label}${i.seasons ? ` [${seasonRange(i.seasons)}]` : ""}, inferred: ${i.basis} (from: ${i.via.join(", ")})`);
    }
    if (support.length) {
      out.push("The recorded relationships these rest on:");
      support.slice(0, LISTED).forEach(print);
      if (support.length > LISTED) out.push(`… and ${support.length - LISTED} more not listed.`);
    }
  }
  for (const note of res.notes) out.push(`Note: ${note}`);
  return out.join("\n");
}
