// What a result says, as an answer of one type: the people it names, a number, the top
// of a ranking, or the relationships it lists. The benchmark compares this with a
// question's gold answer (mcp/eval/score.ts, where each tool's answer of each type is
// set out), and the Ask panel compares two readings of one question by it (fallback.ts).

import type { Result } from "./types.ts";

export type AnswerType = "people" | "count" | "top" | "relationships";

/** An answer of one type: ids for a set, n for a count, both for a top. */
export interface Answer {
  ids?: string[];
  n?: number;
}

const uniq = (ids: string[]) => [...new Set(ids)];

function peopleOf(res: Result): string[] | undefined {
  switch (res.tool) {
    case "follow_relationships": {
      const a = res.answer;
      if (!a) return undefined;
      if ("people" in a) return uniq(Object.values(a.people).flat());
      if ("common" in a) return a.common;
      if ("none" in a) return a.none;
      if ("members" in a) return a.members;
      if ("counts" in a) return uniq((res.groups ?? []).flatMap((g) => g.people.map((p) => p.character.id)));
      if ("ranking" in a) return (res.tally ?? []).map((t) => t.character.id);
      return res.characters.map((c) => c.id); // a count of the start members: they are listed
    }
    case "relationships_of": {
      const self = res.characters[0]?.id;
      if (!self) return undefined;
      return uniq([...res.relationships.map((r) => (r.source.id === self ? r.target.id : r.source.id)), ...(res.inferred ?? []).map((i) => i.other.id)]);
    }
    case "list_characters":
      return res.characters.map((c) => c.id);
    case "list_relationships":
      return uniq(res.relationships.flatMap((r) => [r.source.id, r.target.id]));
    default:
      return undefined;
  }
}

function countOf(res: Result): number | undefined {
  const a = res.tool === "follow_relationships" ? res.answer : undefined;
  if (a && "count" in a) return a.count;
  if (a && "counts" in a) {
    const each = Object.values(a.counts);
    return each.length === 1 ? each[0] : undefined;
  }
  return peopleOf(res)?.length;
}

function topOf(res: Result): Answer | undefined {
  const a = res.tool === "follow_relationships" ? res.answer : undefined;
  if (!a || !("ranking" in a)) return undefined;
  const first = a.ranking[0];
  if (!first) return { ids: [], n: 0 };
  return { ids: a.ranking.filter(([, n]) => n === first[1]).map(([id]) => id), n: first[1] };
}

function relationshipsOf(res: Result): string[] | undefined {
  switch (res.tool) {
    case "connection_between":
      return res.paths?.length ? [] : res.relationships.map((r) => r.id);
    case "relationships_of":
    case "list_relationships":
      return res.relationships.map((r) => r.id);
    default:
      return undefined;
  }
}

/** What a result answers, as one type of answer. */
export function answerOf(res: Result, type: AnswerType): Answer | undefined {
  if (type === "people") {
    const ids = peopleOf(res);
    return ids && { ids };
  }
  if (type === "count") {
    const n = countOf(res);
    return n === undefined ? undefined : { n };
  }
  if (type === "top") return topOf(res);
  if (type === "relationships") {
    const ids = relationshipsOf(res);
    return ids && { ids };
  }
  throw new Error(`unknown answer type ${JSON.stringify(type)}`);
}

/** The type of answer a result is shown as: a ranking's top, a count's number, the
 *  relationships of a lookup that lists relationships and names no one as its answer,
 *  and otherwise the people. */
const shownAs = (res: Result): AnswerType => {
  const a = res.tool === "follow_relationships" ? res.answer : undefined;
  if (a && "ranking" in a) return "top";
  if (a && ("count" in a || "counts" in a)) return "count";
  return res.tool === "connection_between" || res.tool === "list_relationships" ? "relationships" : "people";
};

const equal = (a: Answer, b: Answer): boolean => {
  if (a.n !== b.n || (a.ids === undefined) !== (b.ids === undefined)) return false;
  const [x, y] = [new Set(a.ids ?? []), new Set(b.ids ?? [])];
  return x.size === y.size && [...x].every((id) => y.has(id));
};

/** A count asked of several people at once: a number for each of them. It has no one
 *  number, so it is no answer of the type "count" (`countOf`). */
const countsOf = (res: Result): Record<string, number> | undefined => {
  const a = res.tool === "follow_relationships" ? res.answer : undefined;
  return a && "counts" in a ? a.counts : undefined;
};

const sameCounts = (a: Record<string, number>, b: Record<string, number>): boolean => {
  const ids = Object.keys(a);
  return ids.length === Object.keys(b).length && ids.every((id) => a[id] === b[id]);
};

/** Do two results give the one who asked the same answer? They do when they are equal
 *  as the type each is shown as, wherever both have an answer of that type: a count of
 *  three and a list of the same three people say one thing, and so do one lookup and a
 *  chain of one step that reach the same people. A count of one friend and a list of one
 *  child do not.
 *
 *  Two counts asked of several people at once have no answer of the type they are shown
 *  as: they say the same when they give each of the same people the same number. */
export function sameAnswer(a: Result, b: Result): boolean {
  const both = [...new Set([shownAs(a), shownAs(b)])].map((type) => [answerOf(a, type), answerOf(b, type)] as const).filter(([x, y]) => x && y);
  if (both.length) return both.every(([x, y]) => equal(x!, y!));
  const [x, y] = [countsOf(a), countsOf(b)];
  return !!x && !!y && sameCounts(x, y);
}
