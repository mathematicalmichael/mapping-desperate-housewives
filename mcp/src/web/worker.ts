// Web Worker that owns the tuned Needle model (web/model/), so a 1 to 2 second inference
// and the initial download never freeze the graph. Built to web/needle-worker.js as a
// classic script.

import { MODEL_BYTES, MODEL_MAX_NEW_TOKENS } from "../core/model.ts";
import { NeedleEngine, type CreateCactus, type NeedleResponse } from "../needle/engine.ts";

/** `vendorUrl`: the folder of the engine (cactus.js, cactus.wasm). `modelUrl`: the folder
 *  of the tuned weights and the tool definitions they were trained with; where it is
 *  left out, web/model/ beside web/vendor/. */
export type ToWorker = { type: "load"; vendorUrl: string; modelUrl?: string } | { type: "ask"; id: number; question: string };
export type FromWorker =
  | { type: "progress"; stage: "download" | "warmup"; loaded?: number; total?: number }
  | { type: "ready"; ms: number }
  | { type: "answer"; id: number; response: NeedleResponse; ms: number }
  | { type: "error"; id?: number; message: string };

const ctx = self as unknown as { postMessage(m: FromWorker): void; onmessage: ((e: MessageEvent<ToWorker>) => void) | null; importScripts(...urls: string[]): void; createCactus?: CreateCactus };

// Bump when the engine, the weights or the tool definitions change, so browsers drop the
// old copy. Every cache of ours has this prefix; the ones that are not this one are
// deleted when the model is loaded.
const CACHE_PREFIX = "kg-needle3-";
const CACHE = `${CACHE_PREFIX}housewives-r64-2bit-cactus-4.2.2`;

/** The weights and the tool definitions the model was trained with (web/model/). */
const WEIGHTS = "needle3-housewives.cact";
const TOOLS = "tools.json";

/** Drop what earlier versions of the page kept: the untuned model was 35 MB of its own. */
async function dropOldCaches(): Promise<void> {
  if (typeof caches === "undefined") return;
  const names = await caches.keys().catch(() => [] as string[]);
  await Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX) && n !== CACHE).map((n) => caches.delete(n).catch(() => false)));
}

/** Fetch with progress, kept in Cache Storage so the 35 MB is downloaded once. */
async function fetchBytes(url: string, onProgress: (loaded: number, total: number) => void): Promise<Uint8Array> {
  const cache = typeof caches !== "undefined" ? await caches.open(CACHE).catch(() => undefined) : undefined;
  const hit = await cache?.match(url);
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`could not download ${url} (HTTP ${res.status})`);
  const total = Number(res.headers.get("content-length")) || 0;
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    onProgress(loaded, total);
  }
  const bytes = new Uint8Array(loaded);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.length;
  }
  // Best effort: a full or unavailable cache only costs a re-download next time.
  await cache?.put(url, new Response(bytes, { headers: { "content-type": "application/octet-stream" } })).catch(() => {});
  return bytes;
}

let engine: NeedleEngine | undefined;

async function load(vendorUrl: string, modelUrl = new URL("../../model/", vendorUrl).href) {
  const t0 = performance.now();
  ctx.importScripts(vendorUrl + "cactus.js");
  if (!ctx.createCactus) throw new Error("cactus.js did not define createCactus");
  void dropOldCaches();
  // Report the downloads as one bar; the model is 96% of the bytes.
  const sizes = { wasm: 0, model: 0, wasmTotal: 1_409_412, modelTotal: MODEL_BYTES };
  const report = () => ctx.postMessage({ type: "progress", stage: "download", loaded: sizes.wasm + sizes.model, total: sizes.wasmTotal + sizes.modelTotal });
  const [wasmBinary, model, toolsJson] = await Promise.all([
    fetchBytes(vendorUrl + "cactus.wasm", (l, t) => ((sizes.wasm = l), t && (sizes.wasmTotal = t), report())),
    fetchBytes(modelUrl + WEIGHTS, (l, t) => ((sizes.model = l), t && (sizes.modelTotal = t), report())),
    // The tool definitions are the file itself, fetched and cached beside the weights they
    // belong to: the model has to be given exactly the ones it was trained with.
    fetchBytes(modelUrl + TOOLS, () => {}),
  ]);
  const tools = JSON.parse(new TextDecoder().decode(toolsJson)) as unknown[];
  ctx.postMessage({ type: "progress", stage: "warmup" });
  // No system prompt, as in training and in train/bench.ts.
  engine = await NeedleEngine.load(ctx.createCactus, { wasmBinary, model, tools });
  ctx.postMessage({ type: "ready", ms: Math.round(performance.now() - t0) });
}

ctx.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === "load") {
    load(msg.vendorUrl, msg.modelUrl).catch((err) => ctx.postMessage({ type: "error", message: String(err?.message ?? err) }));
  } else if (msg.type === "ask") {
    if (!engine) return ctx.postMessage({ type: "error", id: msg.id, message: "the model is not loaded yet" });
    try {
      const t0 = performance.now();
      const response = engine.complete(msg.question, MODEL_MAX_NEW_TOKENS);
      ctx.postMessage({ type: "answer", id: msg.id, response, ms: Math.round(performance.now() - t0) });
    } catch (err) {
      ctx.postMessage({ type: "error", id: msg.id, message: String((err as Error)?.message ?? err) });
    }
  }
};
