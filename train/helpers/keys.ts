// name -> the file of answers bench.ts keeps for that model (run from the repo root)
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { MODEL_MAX_NEW_TOKENS } from "../../mcp/src/core/index.ts"; // what train/bench.ts makes its key with
const out = "train/out";
const file = `${out}/answers.json`;
const map: Record<string, string> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const variants = readdirSync(out).filter((f) => f.endsWith(".tools.json")).map((f) => f.replace(".tools.json", "")).sort((a, b) => a.length - b.length);
for (const f of readdirSync(out).filter((f) => f.endsWith(".cact"))) {
  const name = f.replace(".cact", "");
  if (map[name]) continue;
  let variant = "closed";
  for (const v of variants) if (name.includes(v)) variant = v;
  const tools = JSON.parse(readFileSync(`${out}/${variant}.tools.json`, "utf8"));
  const key = Bun.hash(Buffer.concat([readFileSync(`${out}/${f}`), Buffer.from(JSON.stringify([tools, MODEL_MAX_NEW_TOKENS]))])).toString(36);
  if (existsSync(`${out}/cache/${key}.json`)) map[name] = `${out}/cache/${key}.json`;
}
writeFileSync(file, JSON.stringify(map, null, 1));
console.log(map);
