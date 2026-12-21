// The calls the tuned model is taught to make (train/render.py), run by the tools as they
// are. The taught calls differ from the tools' own arguments in three small ways: seasons
// are always "seasons", a yes-or-no question about two people carries the kind asked
// about, and a group with no steps is asked of follow_relationships.

import { asTool, callTool, resolveName, runTuned, type KnowledgeGraph, type ToolCall } from "../mcp/src/core/index.ts";

type Args = Record<string, unknown>;

// asTool and runTuned live in the core (mcp/src/core/fallback.ts), beside the function the
// Ask panel answers with, and are passed on from here.
export { asTool, runTuned };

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
