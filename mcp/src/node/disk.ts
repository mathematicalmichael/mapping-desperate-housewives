// Read the graph from the repository checkout. The only file outside src/server.ts and
// src/cli.ts that touches the filesystem; src/core takes parsed JSON.

import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph } from "../core/index.ts";
import type { KnowledgeGraph } from "../core/index.ts";

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const DEFAULT_GRAPH = join(REPO_ROOT, "data", "graph.json");

export function loadFromDisk(graphPath = DEFAULT_GRAPH): KnowledgeGraph {
  const raw = JSON.parse(readFileSync(graphPath, "utf8"));
  // data/corpus/episodes.json arrives with the evidence work; it only adds episode titles.
  const episodesPath = join(dirname(graphPath), "corpus", "episodes.json");
  const episodes = existsSync(episodesPath) ? JSON.parse(readFileSync(episodesPath, "utf8")) : undefined;
  return buildGraph(raw, { episodes });
}

/** A loader that re-reads the file when it changes on disk: the data is under active review. */
export function watchedGraph(graphPath = DEFAULT_GRAPH): () => KnowledgeGraph {
  let stamp = -1;
  let kg: KnowledgeGraph | undefined;
  return () => {
    const mtime = statSync(graphPath).mtimeMs;
    if (!kg || mtime !== stamp) {
      kg = loadFromDisk(graphPath);
      stamp = mtime;
    }
    return kg;
  };
}
