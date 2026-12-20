// Needle 3 for the evals: the engine build the browser uses, loaded once and only when a
// question is not in the cache, with its answers kept on disk.
//
// The cache is one file per set of tool definitions (and system prompt), so changing the
// routing code and scoring again costs nothing, and changing the definitions asks the
// model again. A `bucket` keeps some answers in a file of their own: bench.ts puts the
// held-out questions there, so the file that everyday runs read and write holds none of
// them.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { NeedleEngine, type CreateCactus, type NeedleResponse } from "../src/needle/engine.ts";
import { REPO_ROOT } from "../src/node/disk.ts";

export interface NeedleAsker {
  ask(q: string, bucket?: string): Promise<NeedleResponse>;
  /** Write the answers given since the last save. */
  save(): void;
  /** How many questions the model was asked (the rest came from the cache), and for how long. */
  readonly asked: number;
  readonly ms: number;
  /** The cache file of the default bucket. */
  readonly file: string;
}

export function needleAsker(opts: { tools: unknown[]; system?: string; noCache?: boolean }): NeedleAsker {
  const dir = join(import.meta.dir, ".cache");
  const base = `needle-${Bun.hash(JSON.stringify([opts.tools, opts.system])).toString(36)}`;
  const fileOf = (bucket: string) => join(dir, `${base}${bucket ? `.${bucket}` : ""}.json`);
  const caches = new Map<string, { answers: Record<string, NeedleResponse>; dirty: boolean }>();
  const cacheOf = (bucket: string) => {
    let c = caches.get(bucket);
    if (!c) {
      const file = fileOf(bucket);
      c = { answers: !opts.noCache && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}, dirty: false };
      caches.set(bucket, c);
    }
    return c;
  };
  let engine: NeedleEngine | undefined;
  let asked = 0;
  let ms = 0;

  return {
    async ask(q, bucket = "") {
      const cache = cacheOf(bucket);
      const hit = cache.answers[q];
      if (hit) return hit;
      if (!engine) {
        const vendor = resolve(REPO_ROOT, "web/vendor/cactus");
        const createCactus = createRequire(import.meta.url)(join(vendor, "cactus.js")) as CreateCactus;
        const t0 = performance.now();
        engine = await NeedleEngine.load(createCactus, {
          wasmBinary: readFileSync(join(vendor, "cactus.wasm")), model: readFileSync(join(vendor, "needle3.cact")), tools: opts.tools, ...(opts.system ? { system: opts.system } : {}),
        });
        console.log(`Needle 3 loaded: ${engine.prefixTokens} tool-prefix tokens, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
      }
      const t0 = performance.now();
      const r = engine.complete(q);
      ms += performance.now() - t0;
      asked++;
      cache.dirty = true;
      return (cache.answers[q] = r);
    },
    save() {
      for (const [bucket, c] of caches) {
        if (!c.dirty) continue;
        mkdirSync(dir, { recursive: true });
        writeFileSync(fileOf(bucket), JSON.stringify(c.answers));
        c.dirty = false;
      }
    },
    get asked() {
      return asked;
    },
    get ms() {
      return ms;
    },
    file: fileOf(""),
  };
}
