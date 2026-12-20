// Web Worker that owns the Needle model, so a 1 to 2 second inference and the initial
// download never freeze the graph. Built to web/needle-worker.js as a classic script.

import { needleTools } from "../core/tools.ts";
import { NeedleEngine, type CreateCactus, type NeedleResponse } from "../needle/engine.ts";

export type ToWorker = { type: "load"; vendorUrl: string } | { type: "ask"; id: number; question: string };
export type FromWorker =
  | { type: "progress"; stage: "download" | "warmup"; loaded?: number; total?: number }
  | { type: "ready"; ms: number }
  | { type: "answer"; id: number; response: NeedleResponse; ms: number }
  | { type: "error"; id?: number; message: string };

const ctx = self as unknown as { postMessage(m: FromWorker): void; onmessage: ((e: MessageEvent<ToWorker>) => void) | null; importScripts(...urls: string[]): void; createCactus?: CreateCactus };

// Bump when the vendored files change, so browsers drop the old copy.
const CACHE = "kg-needle3-cactus-4.2.2";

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

async function load(vendorUrl: string) {
  const t0 = performance.now();
  ctx.importScripts(vendorUrl + "cactus.js");
  if (!ctx.createCactus) throw new Error("cactus.js did not define createCactus");
  // Report the two downloads as one bar; the model is 96% of the bytes.
  const sizes = { wasm: 0, model: 0, wasmTotal: 1_409_412, modelTotal: 35_335_380 };
  const report = () => ctx.postMessage({ type: "progress", stage: "download", loaded: sizes.wasm + sizes.model, total: sizes.wasmTotal + sizes.modelTotal });
  const [wasmBinary, model] = await Promise.all([
    fetchBytes(vendorUrl + "cactus.wasm", (l, t) => ((sizes.wasm = l), t && (sizes.wasmTotal = t), report())),
    fetchBytes(vendorUrl + "needle3.cact", (l, t) => ((sizes.model = l), t && (sizes.modelTotal = t), report())),
  ]);
  ctx.postMessage({ type: "progress", stage: "warmup" });
  engine = await NeedleEngine.load(ctx.createCactus, { wasmBinary, model, tools: needleTools() });
  ctx.postMessage({ type: "ready", ms: Math.round(performance.now() - t0) });
}

ctx.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === "load") {
    load(msg.vendorUrl).catch((err) => ctx.postMessage({ type: "error", message: String(err?.message ?? err) }));
  } else if (msg.type === "ask") {
    if (!engine) return ctx.postMessage({ type: "error", id: msg.id, message: "the model is not loaded yet" });
    try {
      const t0 = performance.now();
      const response = engine.complete(msg.question);
      ctx.postMessage({ type: "answer", id: msg.id, response, ms: Math.round(performance.now() - t0) });
    } catch (err) {
      ctx.postMessage({ type: "error", id: msg.id, message: String((err as Error)?.message ?? err) });
    }
  }
};
