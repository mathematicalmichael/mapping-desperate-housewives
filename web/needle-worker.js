// Generated from mcp/src by "make -C mcp build". Do not edit.
(() => {
  // src/core/model.ts
  var MODEL_MAX_NEW_TOKENS = 384;
  var MODEL_BYTES = 35297556;

  // src/needle/engine.ts
  var OUT_CAPACITY = 1 << 16;

  class NeedleEngine {
    m;
    out;
    prefixTokens;
    constructor(m, out, prefixTokens) {
      this.m = m;
      this.out = out;
      this.prefixTokens = prefixTokens;
    }
    static async load(createCactus, opts) {
      const m = await createCactus({ wasmBinary: opts.wasmBinary, print: () => {}, printErr: () => {} });
      const lastError = () => String(m.ccall("cactus_last_error", "string", [], []) ?? "unknown error");
      const ptr = m._malloc(opts.model.length);
      m.HEAPU8.set(opts.model, ptr);
      if (m._cactus_load(ptr, BigInt(opts.model.length)) < 0)
        throw new Error(`Needle: could not load the model: ${lastError()}`);
      const prefix = m.ccall("cactus_init", "number", ["string", "string", "string"], [opts.system ?? null, JSON.stringify(opts.tools), null]);
      if (prefix < 0)
        throw new Error(`Needle: could not set up the tools: ${lastError()}`);
      return new NeedleEngine(m, m._malloc(OUT_CAPACITY), prefix);
    }
    complete(question, maxNewTokens = 256) {
      this.m._cactus_reset();
      const n = this.m.ccall("cactus_complete", "number", ["string", "number", "number", "number", "number", "number"], [question, 0, 0, maxNewTokens, this.out, OUT_CAPACITY]);
      const raw = this.m.UTF8ToString(this.out);
      if (n < 0)
        return { function_calls: [], success: false, error: raw || `engine returned ${n}` };
      try {
        const parsed = JSON.parse(raw);
        return { ...parsed, function_calls: Array.isArray(parsed.function_calls) ? parsed.function_calls : [] };
      } catch {
        return { function_calls: [], success: false, error: "engine returned unparseable output" };
      }
    }
  }

  // src/web/worker.ts
  var ctx = self;
  var CACHE_PREFIX = "kg-needle3-";
  var CACHE = `${CACHE_PREFIX}housewives-r64-2bit-cactus-4.2.2`;
  var WEIGHTS = "needle3-housewives.cact";
  var TOOLS = "tools.json";
  async function dropOldCaches() {
    if (typeof caches === "undefined")
      return;
    const names = await caches.keys().catch(() => []);
    await Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX) && n !== CACHE).map((n) => caches.delete(n).catch(() => false)));
  }
  async function fetchBytes(url, onProgress) {
    const cache = typeof caches !== "undefined" ? await caches.open(CACHE).catch(() => {
      return;
    }) : undefined;
    const hit = await cache?.match(url);
    if (hit)
      return new Uint8Array(await hit.arrayBuffer());
    const res = await fetch(url);
    if (!res.ok || !res.body)
      throw new Error(`could not download ${url} (HTTP ${res.status})`);
    const total = Number(res.headers.get("content-length")) || 0;
    const chunks = [];
    let loaded = 0;
    const reader = res.body.getReader();
    for (;; ) {
      const { done, value } = await reader.read();
      if (done)
        break;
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
    await cache?.put(url, new Response(bytes, { headers: { "content-type": "application/octet-stream" } })).catch(() => {});
    return bytes;
  }
  var engine;
  async function load(vendorUrl, modelUrl = new URL("../../model/", vendorUrl).href) {
    const t0 = performance.now();
    ctx.importScripts(vendorUrl + "cactus.js");
    if (!ctx.createCactus)
      throw new Error("cactus.js did not define createCactus");
    dropOldCaches();
    const sizes = { wasm: 0, model: 0, wasmTotal: 1409412, modelTotal: MODEL_BYTES };
    const report = () => ctx.postMessage({ type: "progress", stage: "download", loaded: sizes.wasm + sizes.model, total: sizes.wasmTotal + sizes.modelTotal });
    const [wasmBinary, model, toolsJson] = await Promise.all([
      fetchBytes(vendorUrl + "cactus.wasm", (l, t) => (sizes.wasm = l, t && (sizes.wasmTotal = t), report())),
      fetchBytes(modelUrl + WEIGHTS, (l, t) => (sizes.model = l, t && (sizes.modelTotal = t), report())),
      fetchBytes(modelUrl + TOOLS, () => {})
    ]);
    const tools = JSON.parse(new TextDecoder().decode(toolsJson));
    ctx.postMessage({ type: "progress", stage: "warmup" });
    engine = await NeedleEngine.load(ctx.createCactus, { wasmBinary, model, tools });
    ctx.postMessage({ type: "ready", ms: Math.round(performance.now() - t0) });
  }
  ctx.onmessage = (e) => {
    const msg = e.data;
    if (msg.type === "load") {
      load(msg.vendorUrl, msg.modelUrl).catch((err) => ctx.postMessage({ type: "error", message: String(err?.message ?? err) }));
    } else if (msg.type === "ask") {
      if (!engine)
        return ctx.postMessage({ type: "error", id: msg.id, message: "the model is not loaded yet" });
      try {
        const t0 = performance.now();
        const response = engine.complete(msg.question, MODEL_MAX_NEW_TOKENS);
        ctx.postMessage({ type: "answer", id: msg.id, response, ms: Math.round(performance.now() - t0) });
      } catch (err) {
        ctx.postMessage({ type: "error", id: msg.id, message: String(err?.message ?? err) });
      }
    }
  };
})();
