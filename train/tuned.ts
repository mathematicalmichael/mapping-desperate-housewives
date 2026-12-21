// The calls the tuned model is taught to make (train/render.py), run by the tools as they
// are. The taught calls differ from the tools' own arguments in three small ways: seasons
// are always "seasons", a yes-or-no question about two people carries the kind asked
// about, and a group with no steps is asked of follow_relationships.

import { callTool, resolveName, type KnowledgeGraph, type Result, type ToolCall } from "../mcp/src/core/index.ts";

type Args = Record<string, unknown>;

/** The call as the tools take it. */
export function asTool(call: ToolCall): ToolCall {
  const { seasons, ...rest } = (call.arguments ?? {}) as Args;
  const season = seasons === undefined ? {} : { season: seasons };
  switch (call.name) {
    case "follow_relationships":
      return { name: call.name, arguments: { ...rest, ...(seasons === undefined ? {} : { seasons }) } };
    case "connection_between": {
      const { kind: _asked, ...pair } = rest;
      return { name: call.name, arguments: { ...pair, ...season } };
    }
    default:
      return { name: call.name, arguments: { ...rest, ...season } };
  }
}

/** Run a taught call. */
export const runTuned = (kg: KnowledgeGraph, call: ToolCall): Result => callTool(kg, asTool(call));

/** A yes-or-no question about two people: is the second one of the first's `kind`?
 *  Undefined when a name or the kind was not understood. */
export function yesOrNo(kg: KnowledgeGraph, call: ToolCall): boolean | undefined {
  const a = (call.arguments ?? {}) as Args;
  const second = typeof a.second === "string" ? resolveName(kg, a.second)?.character : undefined;
  if (!second || a.kind === undefined) return undefined;
  const res = callTool(kg, { name: "relationships_of", arguments: { character: a.first, kind: a.kind, ...(a.seasons === undefined ? {} : { season: a.seasons }) } });
  if (!res.ok || res.misread.length) return undefined;
  const reached = new Set<string>([...res.characters.map((c) => c.id), ...res.relationships.flatMap((r) => [r.source.id, r.target.id]), ...(res.inferred ?? []).map((i) => i.other.id)]);
  return reached.has(second.id);
}
