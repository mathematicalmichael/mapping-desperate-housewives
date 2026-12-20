// Result -> compact text for an agent. Every relationship line carries its own
// citations, so a model with a small context can quote evidence without a second call.

import type { Evidence, KnowledgeGraph, RelationshipHit, Result } from "./types.ts";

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

function relationshipLines(r: RelationshipHit, kg?: KnowledgeGraph): string[] {
  const label = r.kind ? `${r.type}/${r.kind}` : r.type;
  const lines = [`- ${r.source.name} ↔ ${r.target.name} [${label}, ${seasonRange(r.seasons)}] ${r.description} (id: ${r.id})`];
  const quoted = r.evidence.filter((e) => !e.auto);
  const auto = r.evidence.filter((e) => e.auto);
  for (const e of quoted.slice(0, 3)) lines.push(`    evidence: ${evidenceLine(e, kg)}`);
  if (quoted.length) {
    const more = r.evidenceTotal - Math.min(3, quoted.length);
    if (r.status !== "verified" || more > 0) lines.push(`    status: ${r.status}${more > 0 ? `; ${more} more citation${more === 1 ? "" : "s"} on record` : ""}`);
  } else if (auto.length) {
    lines.push(`    UNVERIFIED: no quoted evidence. Episodes where both names occur (${r.evidenceTotal} in all): ${auto.map((e) => e.episode).join(", ")}${r.evidenceTotal > auto.length ? ", …" : ""}`);
  } else {
    lines.push("    UNVERIFIED: no evidence on record.");
  }
  return lines;
}

const CHARACTER_CAP = 60;

export function renderResult(res: Result, kg?: KnowledgeGraph): string {
  const out: string[] = [res.summary];
  const understood = Object.entries(res.understood).map(([k, v]) => `${k} = ${v}`);
  if (understood.length) out.push(`Understood as: ${understood.join("; ")}.`);

  const lead = res.tool === "list_characters" ? res.characters.slice(0, CHARACTER_CAP) : res.characters;
  for (const c of lead) {
    out.push(`${res.tool === "list_characters" ? "- " : ""}${c.name} (id: ${c.id}; ${c.group}; ${seasonRange(c.seasons)}${c.aliases?.length ? `; also called ${c.aliases.join(", ")}` : ""})`);
  }
  if (lead.length < res.characters.length) out.push(`… and ${res.characters.length - lead.length} more.`);
  for (const r of res.relationships) out.push(...relationshipLines(r, kg));
  for (const n of res.notes) out.push(`Note: ${n}`);
  return out.join("\n");
}
