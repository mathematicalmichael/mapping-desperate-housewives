// Thin wrapper over the Cactus WebAssembly engine running Needle 3, a 35 MB model that
// turns one question plus tool schemas into tool calls. No DOM, Node or Bun API here:
// the browser worker and the eval both pass in the engine factory and the bytes.
//
// Engine API (web/vendor/cactus/cactus.h): cactus_load(bytes, n), cactus_init(system,
// tools_json, index_path), cactus_complete(input, pcm, samples, max_new_tokens, out, cap),
// cactus_reset(). One module instance owns one conversation.

import type { ToolCall } from "../core/types.ts";

export interface NeedleResponse {
  /** Calls the engine is willing to make. Empty means it declined. */
  function_calls: ToolCall[];
  /** Calls it produced but withheld (confidence under 0.1, or an argument it could not ground). */
  suppressed_calls?: ToolCall[];
  /** The model's one-line account of where each argument came from. */
  reasoning?: string;
  confidence?: number | null;
  success?: boolean;
  error?: string | null;
  prefill_tps?: number;
  decode_tps?: number;
}

interface CactusModule {
  _malloc(n: number): number;
  _free(ptr: number): void;
  _cactus_load(ptr: number, n: bigint): number;
  _cactus_reset(): void;
  HEAPU8: Uint8Array;
  UTF8ToString(ptr: number): string;
  ccall(name: string, ret: string | null, argTypes: string[], args: unknown[]): unknown;
}

export type CreateCactus = (options: Record<string, unknown>) => Promise<CactusModule>;

const OUT_CAPACITY = 1 << 16;

export class NeedleEngine {
  private constructor(private m: CactusModule, private out: number, readonly prefixTokens: number) {}

  /** Load the weights and pin the tool schemas. Slow (seconds): the engine runs the tool
   *  definitions through the model once and caches the result for every later question. */
  static async load(createCactus: CreateCactus, opts: { wasmBinary: ArrayBuffer | Uint8Array; model: Uint8Array; tools: unknown[]; system?: string }): Promise<NeedleEngine> {
    const m = await createCactus({ wasmBinary: opts.wasmBinary, print: () => {}, printErr: () => {} });
    const lastError = () => String(m.ccall("cactus_last_error", "string", [], []) ?? "unknown error");
    // The engine may keep reading from this buffer, so it is never freed.
    const ptr = m._malloc(opts.model.length);
    m.HEAPU8.set(opts.model, ptr);
    if (m._cactus_load(ptr, BigInt(opts.model.length)) < 0) throw new Error(`Needle: could not load the model: ${lastError()}`);
    const prefix = m.ccall("cactus_init", "number", ["string", "string", "string"], [opts.system ?? null, JSON.stringify(opts.tools), null]) as number;
    if (prefix < 0) throw new Error(`Needle: could not set up the tools: ${lastError()}`);
    return new NeedleEngine(m, m._malloc(OUT_CAPACITY), prefix);
  }

  /** One question in, tool calls out. Each question is independent of the last. */
  complete(question: string, maxNewTokens = 256): NeedleResponse {
    this.m._cactus_reset();
    const n = this.m.ccall("cactus_complete", "number", ["string", "number", "number", "number", "number", "number"], [question, 0, 0, maxNewTokens, this.out, OUT_CAPACITY]) as number;
    const raw = this.m.UTF8ToString(this.out);
    if (n < 0) return { function_calls: [], success: false, error: raw || `engine returned ${n}` };
    try {
      const parsed = JSON.parse(raw) as NeedleResponse;
      return { ...parsed, function_calls: Array.isArray(parsed.function_calls) ? parsed.function_calls : [] };
    } catch {
      return { function_calls: [], success: false, error: "engine returned unparseable output" };
    }
  }
}
