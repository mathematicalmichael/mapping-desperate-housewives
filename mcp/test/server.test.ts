import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { RAW } from "./fixture.ts";

// Talks to the real server over stdio, the way an MCP client does.
describe("MCP server", () => {
  const dir = mkdtempSync(join(tmpdir(), "kg-mcp-"));
  const graphPath = join(dir, "graph.json");
  let client: Client;

  beforeAll(async () => {
    writeFileSync(graphPath, JSON.stringify(RAW));
    client = new Client({ name: "test", version: "0" });
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [resolve(import.meta.dir, "../src/server.ts"), "--graph", graphPath] }));
  });
  afterAll(async () => {
    await client.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const text = async (name: string, args: Record<string, unknown>) => {
    const res = await client.callTool({ name, arguments: args });
    return { text: (res.content as { type: string; text: string }[])[0]!.text, isError: res.isError };
  };

  test("lists the tools with their schemas", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual(["relationships_of", "connection_between", "list_characters", "list_relationships", "search_story", "follow_relationships"]);
    // Outside Needle a season argument takes a range, so it is described as text.
    expect((tools[0]!.inputSchema.properties as Record<string, { type: string }>).season!.type).toBe("string");
    expect(tools[0]!.inputSchema.required).toEqual(["character"]);
    // An agent can ask a search for more than its best matches; the schema is plain JSON
    // schema, without the mark that keeps the argument from Needle.
    expect((tools[4]!.inputSchema.properties as Record<string, unknown>).limit).toEqual({
      type: "integer", minimum: 1,
      description: "how many relationships to return. Without it, the best matches, at most 8; the result says how many matched in all",
    });
    expect(client.getInstructions()).toContain("not from memory");
  });

  test("a call returns compact text with citations", async () => {
    const r = await text("relationships_of", { character: "Addie", kind: "married" });
    expect(r.isError).toBeFalsy();
    expect(r.text).toContain("Ada Vale has 1 family (spouse) relationship.");
    expect(r.text).toContain("S01E01, fandom, Act I");
  });

  test("a name that matches nothing is an answer, not a protocol error", async () => {
    const r = await text("relationships_of", { character: "Zebediah" });
    expect(r.isError).toBeFalsy();
    expect(r.text).toContain("No character matches");
  });

  test("the graph is re-read when the file changes", async () => {
    const changed = structuredClone(RAW);
    changed.characters.push({ id: "ivy", name: "Ivy Newcomer", seasons: [3], group: "neighbor" });
    await Bun.sleep(20); // let the mtime move
    writeFileSync(graphPath, JSON.stringify(changed));
    expect((await text("relationships_of", { character: "Ivy" })).text).toContain("Ivy Newcomer has no relationships.");
  });
});
