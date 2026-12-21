// follow_relationships: one flat form for the questions a single lookup cannot answer.
//
//   start    one character, several, a group, or everyone
//   steps    kind words in order: "husband", then "enemies"
//   show     list | count | rank | common | none
//   seasons  a set
//
// "The enemies of Bree's husbands" is start Bree, steps husband > enemies. "Who had the
// most affairs" is everyone, step affair, show rank. "Who do Susan and Edie both know" is
// start Susan and Edie, show common. "Which housewives never had an affair" is the
// housewives, step affair, show none.
//
// What the form means:
// - A step from a character is the people at the other end of that character's
//   relationships that the word asks for, on the side it names ("kids", "boss"), holding in
//   at least one of the seasons asked for. It is what relationships_of answers for the
//   same word, except that a relationship recorded without a kind matches only a word for
//   its whole type.
// - A chain takes the steps in order from each start member separately. Each step's
//   relationship holds in an asked season; the steps need not share one.
// - A start member's result is the distinct people the last step reaches, without the
//   start member ("Bree's husbands' wives" does not answer Bree). The sets in the middle
//   of a chain may contain them.
// - A group, or everyone, means its members who appear in an asked season. Named
//   characters are taken as given.
// - With no steps, list gives the start members and count how many there are; rank,
//   common and none use the step "any".

import { degree } from "./load.ts";
import { resolveName } from "./names.ts";
import { charHit, limitArg, plural, relHit, result, saidSeasons, seasonArg, tiesOf, typeOrder, type Seasons } from "./query.ts";
import { SCHEMA } from "./schema.ts";
import type { Character, FormAnswer, Hop, KnowledgeGraph, Reached, Relationship, Result, Show, StartGroup } from "./types.ts";
import { during, inSeasons, kindWordAlone, toGroup, toKind, words, type KindFilter } from "./vocab.ts";

const TOOL = "follow_relationships";

// ---- reading the arguments ----

const SHOW_WORDS: Record<Show, string> = {
  list: "list show who whom people names name",
  count: "count many number total",
  rank: "rank ranking ranked most fewest least top more",
  common: "common both share shared sharing overlap mutual",
  none: "none never no without nobody zero",
};
const SHOW_BY_WORD = new Map<string, Show>();
for (const [show, ws] of Object.entries(SHOW_WORDS) as [Show, string][]) for (const w of ws.split(" ")) SHOW_BY_WORD.set(w, show);

/** "count", "how many", "most", "in common", "never" -> what to show. Undefined when the
 *  words name none of the five. */
export function toShow(v: unknown): Show | undefined {
  if (typeof v !== "string") return undefined;
  for (const w of words(v)) {
    const hit = SHOW_BY_WORD.get(w);
    if (hit) return hit;
  }
  return undefined;
}

const EVERYONE = new Set(["everyone", "everybody", "anyone", "anybody", "all", "any", "characters", "people", "cast"]);

/** Split "a, b and c" or "a > b" into its parts, leaving the inside of brackets alone:
 *  "family (aunts, uncles and cousins)" is one step. */
function parts(v: unknown, seps: RegExp): string[] {
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean);
  if (typeof v !== "string") return [];
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  const toks = v.split(/(\(|\)|\s+|,|;|>|→|&)/);
  for (const t of toks) {
    if (t === "(") depth++;
    if (t === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && seps.test(t)) {
      out.push(cur);
      cur = "";
    } else cur += t;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

interface Start {
  members: Character[];
  /** How the start is said back, and read again: names, a group, or "everyone". */
  said: string;
  /** A group of the data, when the start is one. */
  group?: string;
  everyone?: true;
}

function startOf(kg: KnowledgeGraph, v: unknown, seasons: Seasons, notes: string[]): Start | string {
  const byDegree = (cs: Character[]) => [...cs].sort((a, b) => degree(kg, b.id) - degree(kg, a.id) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const onScreen = (cs: Character[]) => byDegree(cs.filter((c) => during(seasons, c.seasons)));
  const whole = Array.isArray(v) ? undefined : typeof v === "string" ? v.trim() : "";
  if (whole === "" || (whole !== undefined && words(whole).length > 0 && words(whole).every((w) => EVERYONE.has(w) || w === "the"))) {
    return { members: onScreen(kg.characters), said: "everyone", everyone: true };
  }
  const groups = new Set([...Object.keys(SCHEMA.groups), ...kg.characters.map((c) => c.group)]);
  const asGroup = (g: string): Start => ({ members: onScreen(kg.characters.filter((c) => c.group === g)), said: g, group: g });
  if (whole !== undefined) {
    // An id is exact and so is a group's own name; then a name; then a word for a group.
    if (kg.byId.has(whole)) return { members: [kg.byId.get(whole)!], said: kg.byId.get(whole)!.name };
    if (groups.has(whole.toLowerCase())) return asGroup(whole.toLowerCase());
  }
  const named = parts(v, /^(,|;|&|and)$/i);
  if (named.length === 1) {
    const m = resolveName(kg, named[0]!);
    if (!(m && m.score >= 0.7)) {
      const g = toGroup(named[0], groups);
      if (g) return asGroup(g);
    }
  }
  const members: Character[] = [];
  for (const name of named) {
    const c = kg.byId.get(name) ?? resolveName(kg, name)?.character;
    if (!c) return name;
    const m = kg.byId.has(name) ? undefined : resolveName(kg, name);
    if (m?.alternatives.length) notes.push(`"${name}" was read as ${c.name}. It could also mean: ${m.alternatives.map((a) => `${a.name} (${a.id})`).join(", ")}.`);
    if (!members.includes(c)) members.push(c);
  }
  return { members, said: members.map((c) => c.name).join(", ") };
}

interface Step {
  /** Null: any relationship. */
  kind: KindFilter | null;
  label: string;
}

/** "husband, enemies" -> the steps; a string where one of them is not a kind word. */
function stepsOf(v: unknown): Step[] | string {
  const out: Step[] = [];
  for (const word of parts(v, /^(,|;|>|→|then)$/i)) {
    const kind = toKind(word);
    if (kind === undefined) return word;
    out.push({ kind, label: kind ? kind.label : "any" });
  }
  return out;
}

// ---- following ----

type Sets = Map<Character, Map<string, Hop[]>>;

/** Each start member's result: the people the last step reaches, with a path to each.
 *  `back` holds the start members their own chain leads back to, with the path: they are
 *  left out of their result, and a caller can say so. */
function follow(kg: KnowledgeGraph, members: Character[], steps: Step[], seasons: Seasons, notes: Set<string>): { sets: Sets; back: Map<Character, Hop[]> } {
  // One step from one character is the same whoever the chain started from.
  const cache = new Map<string, [to: string, hop: Hop][]>();
  const step = (id: string, i: number): [string, Hop][] => {
    const key = `${i} ${id}`;
    let hops = cache.get(key);
    if (hops) return hops;
    const c = kg.byId.get(id)!;
    const said: string[] = [];
    const { rels, found } = tiesOf(kg, c, steps[i]!.kind, seasons, said, true);
    for (const n of said) notes.add(n);
    const other = (r: Relationship) => (r.source === id ? r.target : r.source);
    const sorted = [...rels].sort((a, b) => typeOrder(a.type) - typeOrder(b.type) || degree(kg, other(b)) - degree(kg, other(a)));
    hops = [
      ...sorted.map((r): [string, Hop] => [other(r), { to: other(r), via: [r.id] }]),
      ...found.map((f): [string, Hop] => [f.other.id, { to: f.other.id, via: f.via.map((r) => r.id), inferred: f.label }]),
    ];
    cache.set(key, hops);
    return hops;
  };
  const sets: Sets = new Map();
  const back = new Map<Character, Hop[]>();
  for (const c of members) {
    let frontier = new Map<string, Hop[]>([[c.id, []]]);
    for (let i = 0; i < steps.length; i++) {
      const next = new Map<string, Hop[]>();
      for (const [id, path] of frontier) for (const [to, hop] of step(id, i)) if (!next.has(to)) next.set(to, [...path, hop]);
      frontier = next;
    }
    const own = frontier.get(c.id);
    if (own?.length) back.set(c, own);
    frontier.delete(c.id);
    sets.set(c, frontier);
  }
  return { sets, back };
}

// ---- the tool ----

const RANKED = 10;
const byName = (a: Character, b: Character) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const listed = (xs: string[], max = 6) => (xs.length <= max ? xs.join(", ") : `${xs.slice(0, max).join(", ")} and ${xs.length - max} more`);

export function followRelationships(kg: KnowledgeGraph, args: { start?: unknown; steps?: unknown; show?: unknown; seasons?: unknown; season?: unknown; limit?: unknown }): Result {
  const notes: string[] = [];
  const misread: string[] = [];
  const understood: Result["understood"] = {};
  const fail = (summary: string, arg: string, more: string[] = []) => result(TOOL, { ok: false, summary, understood, notes: [...more, ...notes], misread: [...misread, arg] });

  const seasons = seasonArg(args.seasons ?? args.season, notes, misread);
  if (misread.includes("season")) misread.splice(misread.indexOf("season"), 1, "seasons");

  const start = startOf(kg, args.start, seasons, notes);
  if (typeof start === "string") {
    const top = [...kg.characters].sort((a, b) => degree(kg, b.id) - degree(kg, a.id)).slice(0, 8);
    return fail(`No character or group matches "${start}".`, "start", [`Try a name, several names, or a group: ${Object.keys(SCHEMA.groups).join(", ")}. Best-connected characters: ${top.map((c) => c.name).join(", ")}.`]);
  }
  understood.start = start.said;

  const given = stepsOf(args.steps);
  if (typeof given === "string") {
    return fail(`"${given}" is not a kind of relationship I recognise.`, "steps", [...(kindWordAlone(given) ? [kindWordAlone(given)!] : []), "Steps are kind words in order, separated by commas: married, kids, parents, siblings, affair, dating, friends, enemies, victims, killed by, boss, employees, coworkers, family, romantic, work; or any."]);
  }

  let show: Show = "list";
  if (args.show !== undefined && args.show !== null && args.show !== "") {
    const s = toShow(args.show);
    if (s) show = s;
    else {
      misread.push("show");
      notes.push(`"${String(args.show)}" is not one of list, count, rank, common, none, so the people are listed.`);
    }
  }
  // Ranking, comparing and "none" are about relationships, so with no step they mean any.
  const steps: Step[] = !given.length && show !== "list" && show !== "count" ? [{ kind: null, label: "any" }] : given;
  if (steps.length) understood.steps = steps.map((s) => s.label).join(" > ");
  understood.show = show;
  if (seasons) understood.seasons = saidSeasons(seasons);

  const members = start.members;
  const where = inSeasons(seasons);
  const who = start.everyone ? "character" : start.group ? `${start.group} character` : "character";
  const hit = (id: string) => charHit(kg.byId.get(id)!);

  // No steps: the start members themselves.
  if (!steps.length) {
    const answer: FormAnswer = show === "count" ? { count: members.length } : { members: members.map((c) => c.id) };
    return result(TOOL, {
      show,
      summary: `${members.length || "No"} ${who}${members.length === 1 ? "" : "s"}${where}${!start.group && !start.everyone && members.length ? `: ${listed(members.map((c) => c.name))}` : ""}.`,
      understood,
      characters: members.map(charHit),
      answer,
      notes,
      misread,
    });
  }

  if (show === "common" && members.length < 2) {
    return fail("Finding what characters have in common takes two or more of them.", "start");
  }

  const said = new Set<string>();
  const { sets, back } = follow(kg, members, steps, seasons, said);
  if (members.length <= 3) notes.push(...said);
  const chain = steps.map((s) => (s.kind ? s.label : "any relationship")).join(" → ");
  const from = start.everyone ? "Every character" : start.group ? `Each ${start.group} character` : listed(members.map((c) => c.name), 4);
  const size = (c: Character) => sets.get(c)!.size;

  // The groups a result carries, and the relationships on their paths with the evidence.
  const groupOf = (c: Character, only?: Set<string>): StartGroup => ({
    start: charHit(c),
    people: [...sets.get(c)!].filter(([id]) => !only || only.has(id)).map(([id, path]): Reached => ({ character: hit(id), path })),
  });
  const onPaths = (groups: StartGroup[]) => {
    const ids = new Set<string>();
    for (const g of groups) for (const p of g.people) for (const h of p.path) for (const r of h.via) ids.add(r);
    return [...ids].map((id) => relHit(kg, kg.relById.get(id)!, seasons));
  };
  const sortedIds = (ids: Iterable<string>) => [...ids].sort();

  if (show === "common") {
    const first = sets.get(members[0]!)!;
    const common = new Set([...first.keys()].filter((id) => members.every((c) => sets.get(c)!.has(id))));
    const groups = members.map((c) => groupOf(c, common));
    const names = [...common].map((id) => kg.byId.get(id)!.name);
    // "What do Bree and Susan share" fits two readings: the people both are tied to, and
    // the tie between the two. With no kind named, say which this is and name the other.
    if (!given.length && !start.group && !start.everyone && members.length === 2) {
      notes.push(`This is who ${members[0]!.name} and ${members[1]!.name} are each tied to. What ties the two of them to each other is another question: connection_between answers it.`);
    }
    return result(TOOL, {
      show,
      summary: `${from} ${members.length === 2 ? "both" : "all"} reach ${common.size ? plural(common.size, "person").replace("persons", "people") : "no one"} by ${chain}${where}${names.length ? `: ${listed(names)}` : ""}.`,
      understood,
      groups: common.size ? groups : [],
      relationships: onPaths(groups),
      answer: { common: sortedIds(common) },
      notes,
      misread,
    });
  }

  if (show === "none") {
    const none = members.filter((c) => size(c) === 0);
    notes.push("None on record means the graph records nothing of the kind for them, not that it did not happen.");
    return result(TOOL, {
      show,
      summary: `${none.length || "None"} of ${members.length} ${who}${members.length === 1 ? "" : "s"} ${none.length === 1 ? "has" : "have"} no ${chain} on record${where}${none.length && none.length <= 12 ? `: ${listed(none.map((c) => c.name), 12)}` : ""}.`,
      understood,
      characters: none.map(charHit),
      answer: { none: sortedIds(none.map((c) => c.id)) },
      notes,
      misread,
    });
  }

  if (show === "rank") {
    const ranked = members.filter((c) => size(c) > 0).sort((a, b) => size(b) - size(a) || byName(a, b));
    const everything = typeof args.limit === "string" && /^\s*(all|every(thing|one)?)\s*$/i.test(args.limit);
    const limit = everything ? ranked.length : limitArg(args.limit, notes, misread) ?? RANKED;
    if (args.limit !== undefined && args.limit !== null && args.limit !== "" && !misread.includes("limit")) understood.limit = everything ? "all" : limit;
    const top = ranked.slice(0, limit);
    const groups = top.map((c) => groupOf(c));
    // With the whole ranking listed, its other end is in view too: say who is there,
    // and who was left out for having none.
    const least = ranked.length ? size(ranked.at(-1)!) : 0;
    const zeros = members.filter((c) => size(c) === 0);
    const tail = !everything || ranked.length < 2 ? ""
      : ` The fewest: ${listed(ranked.filter((c) => size(c) === least).map((c) => c.name), 4)} (${least}).${zeros.length && zeros.length <= 4 ? ` None on record: ${zeros.map((c) => c.name).join(", ")}.` : ""}`;
    return result(TOOL, {
      show,
      summary: ranked.length
        ? `Ranked by ${chain}${where}, most first: ${listed(top.slice(0, 3).map((c) => `${c.name} (${size(c)})`), 3)}${ranked.length > 3 ? ", …" : ""}. ${ranked.length} of ${members.length} ${who}${members.length === 1 ? "" : "s"} ${ranked.length === 1 ? "has" : "have"} at least one${top.length < ranked.length ? `; the first ${top.length} are listed` : ""}.${tail}`
        : `No ${who} has any ${chain} on record${where}.`,
      understood,
      tally: top.map((c) => ({ character: charHit(c), count: size(c) })),
      total: ranked.length,
      groups,
      relationships: onPaths(groups),
      answer: { ranking: ranked.map((c): [string, number] => [c.id, size(c)]) },
      notes,
      misread,
    });
  }

  // list and count: the people each start member reaches.
  const reaching = members.filter((c) => size(c) > 0);
  const groups = reaching.map((c) => groupOf(c));
  const everyone = new Set(reaching.flatMap((c) => [...sets.get(c)!.keys()]));
  const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);
  const one = members.length === 1 ? members[0]! : undefined;
  // A chain can lead back to where it started: "who did Gaby's gardener sleep with" is
  // Gaby. A start member is not part of their own result, so say when they were reached;
  // "reaches no one" alone would hide the answer.
  if (members.length <= 3) {
    for (const [c, path] of back) {
      const route = [c.name, ...path.map((h) => kg.byId.get(h.to)!.name)].join(" → ");
      notes.push(`${c.name} is reached too (${route}) and is left out: a result does not include the character it starts from.`);
    }
  }
  const nobody = one && back.has(one) ? `no one else${where}: the steps lead back to ${one.name}` : `no one${where}`;
  const summary = one
    ? `${one.name} → ${chain} reaches ${size(one) ? `${people(size(one))}${where}: ${listed([...sets.get(one)!.keys()].map((id) => kg.byId.get(id)!.name))}` : nobody}.`
    : `${from} → ${chain}${where}: ${reaching.length} of ${members.length} reach someone, ${people(everyone.size)} in all.`;
  const answer: FormAnswer = show === "count"
    ? { counts: Object.fromEntries(members.map((c) => [c.id, size(c)])) }
    : { people: Object.fromEntries(members.map((c) => [c.id, sortedIds(sets.get(c)!.keys())])) };
  return result(TOOL, {
    show,
    summary,
    understood,
    groups,
    ...(show === "count" && !one ? { tally: [...members].sort((a, b) => size(b) - size(a) || byName(a, b)).map((c) => ({ character: charHit(c), count: size(c) })) } : {}),
    relationships: onPaths(groups),
    answer,
    notes,
    misread,
  });
}
