// Load a .cact with the vendored browser engine and ask it a few questions.
//   bun train/helpers/try_cact.ts MODEL.cact TOOLS.json "question" ["question" ...]
// Prints, for each question, the calls the model made, the ones it held back, and how long it took.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { NeedleEngine, type CreateCactus } from "../../mcp/src/needle/engine.ts";

const vendor = `${import.meta.dir}/../../web/vendor/cactus`;
const [model, toolsPath, ...questions] = process.argv.slice(2);
const createCactus = createRequire(import.meta.url)(`${vendor}/cactus.js`) as CreateCactus;
const t0 = performance.now();
const engine = await NeedleEngine.load(createCactus, {
  wasmBinary: readFileSync(`${vendor}/cactus.wasm`),
  model: readFileSync(model!),
  tools: JSON.parse(readFileSync(toolsPath!, "utf8")),
});
console.log(`loaded in ${Math.round(performance.now() - t0)} ms, prefix ${engine.prefixTokens} tokens`);
for (const q of questions) {
  const t = performance.now();
  const r = engine.complete(q);
  console.log(`\n${q}\n  calls      ${JSON.stringify(r.function_calls)}\n  suppressed ${JSON.stringify(r.suppressed_calls ?? [])}\n  reasoning  ${r.reasoning ?? ""}\n  confidence ${r.confidence}  error ${r.error ?? ""}  ${Math.round(performance.now() - t)} ms`);
}
