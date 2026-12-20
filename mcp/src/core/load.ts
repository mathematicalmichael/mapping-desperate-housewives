// Turn the parsed contents of data/graph.json into an indexed KnowledgeGraph.
//
// The file is changing underneath this code (see README): `cite` is being replaced by
// `evidence`, and `aliases`, `kind` and `status` are being added. The loader accepts both
// shapes and never throws on a malformed record; it skips it and says so in `problems`.

import type { Character, Episode, Evidence, KnowledgeGraph, Relationship, Status } from "./types.ts";

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter((s): s is string => !!s) : []);
const seasons = (v: unknown): number[] =>
  Array.isArray(v) ? [...new Set(v.map(Number).filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b) : [];

const pad = (n: number) => String(n).padStart(2, "0");

/** "S01E02", "s1e2", "1x02" -> "S01E02". Returns undefined for anything else. */
export function episodeId(v: unknown): string | undefined {
  const s = str(v);
  if (!s) return undefined;
  const m = /^s?(\d{1,2})\s*[ex]\s*(\d{1,2})$/i.exec(s);
  if (m) return `S${pad(Number(m[1]))}E${pad(Number(m[2]))}`;
  const season = /^s(\d{1,2})$/i.exec(s);
  return season ? `S${pad(Number(season[1]))}` : undefined;
}

/** Legacy cite strings: "1.02" one episode, "2.2324" a two-parter, "1.0" the season
 *  summary, "0.0" the "nothing found" placeholder. */
export function legacyCite(v: unknown): Evidence[] {
  const m = /^(\d+)\.(\d+)$/.exec(str(v) ?? "");
  if (!m) return [];
  const season = Number(m[1]);
  const rest = m[2]!;
  if (season === 0) return [];
  if (Number(rest) === 0) return [{ episode: `S${pad(season)}`, auto: true }];
  const eps = rest.length === 4 ? [rest.slice(0, 2), rest.slice(2)] : [rest];
  return eps.map((e) => ({ episode: `S${pad(season)}E${pad(Number(e))}`, auto: true }));
}

function evidenceList(rec: Obj): Evidence[] {
  const out: Evidence[] = [];
  if (Array.isArray(rec.evidence)) {
    for (const e of rec.evidence) {
      if (!isObj(e)) continue;
      const episode = episodeId(e.episode ?? e.episode_id ?? e.ep);
      if (!episode) continue;
      const ev: Evidence = { episode };
      const source = str(e.source);
      const section = str(e.section);
      const quote = str(e.quote ?? e.text);
      const claim = str(e.claim);
      if (source) ev.source = source;
      if (section) ev.section = section;
      if (quote) ev.quote = quote;
      if (claim) ev.claim = claim;
      out.push(ev);
    }
  } else if (Array.isArray(rec.cite)) {
    for (const c of rec.cite) out.push(...legacyCite(c));
  }
  return out;
}

function statusOf(rec: Obj, evidence: Evidence[]): Status {
  const s = str(rec.status)?.toLowerCase();
  if (s === "verified" || s === "partial" || s === "unverified") return s;
  // No explicit status: quoted evidence counts, name-matched legacy cites do not.
  return evidence.some((e) => !e.auto) ? "verified" : "unverified";
}

export interface LoadOptions {
  /** Parsed data/corpus/episodes.json, when available: gives episodes their titles. */
  episodes?: unknown;
}

export function buildGraph(raw: unknown, opts: LoadOptions = {}): KnowledgeGraph {
  const problems: string[] = [];
  const root = isObj(raw) ? raw : {};
  if (!Array.isArray(root.characters) || !Array.isArray(root.relationships)) {
    problems.push("graph has no characters or relationships array");
  }

  const characters: Character[] = [];
  const byId = new Map<string, Character>();
  for (const c of Array.isArray(root.characters) ? root.characters : []) {
    const id = isObj(c) ? str(c.id) : undefined;
    if (!isObj(c) || !id) {
      problems.push("character without an id skipped");
      continue;
    }
    if (byId.has(id)) {
      problems.push(`duplicate character id skipped: ${id}`);
      continue;
    }
    const evidence = evidenceList(c);
    const ch: Character = {
      id,
      name: str(c.name) ?? id,
      seasons: seasons(c.seasons),
      group: str(c.group) ?? "other",
      aliases: strList(c.aliases),
      evidence,
    };
    if (str(c.status) || evidence.length) ch.status = statusOf(c, evidence);
    characters.push(ch);
    byId.set(id, ch);
  }

  const relationships: Relationship[] = [];
  const relById = new Map<string, Relationship>();
  const edgesOf = new Map<string, Relationship[]>(characters.map((c) => [c.id, []]));
  for (const r of Array.isArray(root.relationships) ? root.relationships : []) {
    const id = isObj(r) ? str(r.id) : undefined;
    if (!isObj(r) || !id) {
      problems.push("relationship without an id skipped");
      continue;
    }
    const source = str(r.source);
    const target = str(r.target);
    if (!source || !target || !byId.has(source) || !byId.has(target)) {
      problems.push(`${id}: unknown source or target, skipped`);
      continue;
    }
    if (relById.has(id)) {
      problems.push(`duplicate relationship id skipped: ${id}`);
      continue;
    }
    const evidence = evidenceList(r);
    const rel: Relationship = {
      id,
      source,
      target,
      type: str(r.type) ?? "neighbor",
      seasons: seasons(r.seasons),
      description: str(r.description) ?? "",
      evidence,
      status: statusOf(r, evidence),
    };
    const kind = str(r.kind)?.toLowerCase();
    if (kind) rel.kind = kind;
    relationships.push(rel);
    relById.set(id, rel);
    edgesOf.get(source)!.push(rel);
    if (target !== source) edgesOf.get(target)!.push(rel);
  }

  const episodes = new Map<string, Episode>();
  const epList = Array.isArray(opts.episodes) ? opts.episodes : isObj(opts.episodes) ? opts.episodes.episodes : undefined;
  for (const e of Array.isArray(epList) ? epList : []) {
    if (!isObj(e)) continue;
    const id = episodeId(e.id);
    if (!id) continue;
    const ep: Episode = { id, season: Number(e.season), episode: Number(e.episode ?? e.number), title: str(e.title) ?? id };
    const airDate = str(e.air_date);
    if (airDate) ep.airDate = airDate;
    episodes.set(id, ep);
  }

  return { characters, relationships, byId, relById, edgesOf, episodes, problems };
}

export const degree = (kg: KnowledgeGraph, id: string): number => kg.edgesOf.get(id)?.length ?? 0;
