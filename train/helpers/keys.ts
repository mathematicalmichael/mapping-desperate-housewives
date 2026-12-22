// name -> the file of answers bench.ts keeps for that model (run from the repo root). With --unscored, prints
// only the names whose model file here has no kept answers though the name has an entry.
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { MODEL_MAX_NEW_TOKENS } from "../../mcp/src/core/index.ts"; // what train/bench.ts makes its key with
const out = "train/out";
const file = `${out}/answers.json`;
const map: Record<string, string> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const variants = readdirSync(out).filter((f) => f.endsWith(".tools.json")).map((f) => f.replace(".tools.json", "")).sort((a, b) => a.length - b.length);
// Names whose model file here is not the one their entry's answers came from.
const unscored: string[] = [];
for (const f of readdirSync(out).filter((f) => f.endsWith(".cact"))) {
  const name = f.replace(".cact", "");
  // Worked out again on every run, so that a model scored again under the same name gets its new file. A name
  // whose model file is no longer here (collect.sh deletes them) keeps the file it had. So does one whose model
  // file has changed and has not been scored yet, and that is said: the entry is then of the earlier file.
  let variant = "closed";
  for (const v of variants) if (name.includes(v)) variant = v;
  const tools = JSON.parse(readFileSync(`${out}/${variant}.tools.json`, "utf8"));
  const key = Bun.hash(Buffer.concat([readFileSync(`${out}/${f}`), Buffer.from(JSON.stringify([tools, MODEL_MAX_NEW_TOKENS]))])).toString(36);
  const kept = `${out}/cache/${key}.json`;
  if (existsSync(kept)) {
    if (map[name] && map[name] !== kept) console.error(`${name}: now ${kept}; it was ${map[name]}, the answers of an earlier model file of that name.`);
    map[name] = kept;
  } else if (map[name]) {
    unscored.push(name);
    console.error(`${name}: the model file here is not the one whose answers are in ${map[name]}, and it has no kept answers yet. The entry is left as it was; score the model (train/score.sh ${name}) and run this again.`);
  }
}
writeFileSync(file, JSON.stringify(map, null, 1));
// --unscored: print those names and nothing else, one to a line, for collect.sh to keep their model files.
if (process.argv.includes("--unscored")) console.log(unscored.join("\n"));
else console.log(map);
