// Needle 3 for the evals: the engine build the browser uses, loaded once and only when a
// question is not in the cache, with its answers kept on disk.
//
// The cache is one file per set of tool definitions (and system prompt), so changing the
// routing code and scoring again costs nothing, and changing the definitions asks the
// model again. A `bucket` keeps some answers in a file of their own: bench.ts puts the
// held-out questions there, so the file that everyday runs read and write holds none of
// them.
//
// The engine answers one question at a time on one core, about two seconds each. For a
// long list, `prefetch` shares the questions not yet cached among several processes
// (needle-worker.ts), each with its own engine, and puts their answers in the cache.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { NeedleEngine, type CreateCactus, type NeedleResponse } from "../src/needle/engine.ts";
import { REPO_ROOT } from "../src/node/disk.ts";

export interface NeedleAsker {
  ask(q: string, bucket?: string): Promise<NeedleResponse>;
  /** Answer the questions not yet in the cache with `jobs` processes at once, and save.
   *  With one job, or only a few questions, nothing is done: `ask` answers them in turn. */
  prefetch(questions: { q: string; bucket?: string }[], jobs: number): Promise<void>;
  /** Write the answers given since the last save. */
  save(): void;
  /** How many questions the model was asked (the rest came from the cache), and for how
   *  long, summed over the processes that asked. */
  readonly asked: number;
  readonly ms: number;
  /** The cache file of the default bucket. */
  readonly file: string;
}

export async function loadEngine(tools: unknown[], system?: string): Promise<NeedleEngine> {
  const vendor = resolve(REPO_ROOT, "web/vendor/cactus");
  const createCactus = createRequire(import.meta.url)(join(vendor, "cactus.js")) as CreateCactus;
  return NeedleEngine.load(createCactus, { wasmBinary: readFileSync(join(vendor, "cactus.wasm")), model: readFileSync(join(vendor, "needle3.cact")), tools, ...(system ? { system } : {}) });
}

/** What a worker is sent on its standard input, and what it prints when done. */
export interface WorkerJob {
  tools: unknown[];
  system?: string;
  questions: string[];
  label: string;
}
export interface WorkerDone {
  answers: Record<string, NeedleResponse>;
  ms: number;
}

/** Answers are written out this often, so that an interrupted run keeps most of its work. */
const SAVE_EVERY = 100;
/** Fewer uncached questions than this per process are not worth a second engine. */
const WORTH_A_WORKER = 20;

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

  const save = () => {
    for (const [bucket, c] of caches) {
      if (!c.dirty) continue;
      mkdirSync(dir, { recursive: true });
      writeFileSync(fileOf(bucket), JSON.stringify(c.answers));
      c.dirty = false;
    }
  };

  return {
    async ask(q, bucket = "") {
      const cache = cacheOf(bucket);
      const hit = cache.answers[q];
      if (hit) return hit;
      if (!engine) {
        const t0 = performance.now();
        engine = await loadEngine(opts.tools, opts.system);
        console.log(`Needle 3 loaded: ${engine.prefixTokens} tool-prefix tokens, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
      }
      const t0 = performance.now();
      const r = engine.complete(q);
      ms += performance.now() - t0;
      asked++;
      cache.dirty = true;
      cache.answers[q] = r;
      if (asked % SAVE_EVERY === 0) save();
      return r;
    },

    async prefetch(questions, jobs) {
      const bucketOf = new Map<string, string>();
      for (const { q, bucket = "" } of questions) if (!cacheOf(bucket).answers[q] && !bucketOf.has(q)) bucketOf.set(q, bucket);
      const missing = [...bucketOf.keys()];
      const n = Math.min(Math.floor(jobs), Math.floor(missing.length / WORTH_A_WORKER));
      if (!(n > 1)) return;
      console.log(`Needle 3: ${missing.length} questions to answer, in ${n} processes.`);
      const shards = Array.from({ length: n }, (_, i) => missing.filter((_q, k) => k % n === i));
      const done = await Promise.all(shards.map(async (shard, i) => {
        // The questions go in and the answers come out by pipe, so nothing of them is
        // printed. The worker reports its progress in numbers only.
        const proc = Bun.spawn([process.execPath, join(import.meta.dir, "needle-worker.ts")], { stdin: "pipe", stdout: "pipe", stderr: "inherit" });
        proc.stdin.write(JSON.stringify({ tools: opts.tools, ...(opts.system ? { system: opts.system } : {}), questions: shard, label: `${i + 1} of ${n}` } satisfies WorkerJob));
        proc.stdin.end();
        const out = await new Response(proc.stdout).text();
        if ((await proc.exited) !== 0) throw new Error(`Needle process ${i + 1} of ${n} failed`);
        return JSON.parse(out) as WorkerDone;
      }));
      for (const d of done) {
        ms += d.ms;
        for (const [q, r] of Object.entries(d.answers)) {
          const cache = cacheOf(bucketOf.get(q)!);
          cache.answers[q] = r;
          cache.dirty = true;
          asked++;
        }
      }
      save();
    },

    save,
    get asked() {
      return asked;
    },
    get ms() {
      return ms;
    },
    file: fileOf(""),
  };
}
