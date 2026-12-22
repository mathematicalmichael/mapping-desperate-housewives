// Build the browser bundles into web/. GitHub Pages serves the repository as it is, with
// no build step, so the output is committed; test/bundle.test.ts fails when it is stale.
//   bun scripts/build.ts            write web/ask.js and web/needle-worker.js
//   bun scripts/build.ts --check    exit 1 if the committed files differ from a fresh build

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const web = resolve(root, "..", "web");

export const BUNDLES = [
  { entry: join(root, "src/web/ask.ts"), out: join(web, "ask.js") },
  { entry: join(root, "src/web/worker.ts"), out: join(web, "needle-worker.js") },
];

// The panel asks for its stylesheet by an address that carries a stamp of the sheet's
// contents, so a browser that kept an older sheet fetches the new one. The stamp is in the
// bundle, so a change to web/ask.css makes the committed bundle stale until it is rebuilt.
const sheetStamp = () => new Bun.CryptoHasher("sha256").update(readFileSync(join(web, "ask.css"))).digest("hex").slice(0, 10);

export async function bundle(entry: string): Promise<string> {
  const built = await Bun.build({
    entrypoints: [entry], target: "browser", format: "iife", minify: false, sourcemap: "none",
    define: { __ASK_CSS_STAMP__: JSON.stringify(sheetStamp()) },
  });
  if (!built.success) throw new AggregateError(built.logs, `build of ${entry} failed`);
  const code = await built.outputs[0]!.text();
  return `// Generated from mcp/src by "make -C mcp build". Do not edit.\n${code}`;
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  let stale = false;
  for (const b of BUNDLES) {
    const code = await bundle(b.entry);
    if (check) {
      if (!existsSync(b.out) || readFileSync(b.out, "utf8") !== code) {
        console.error(`stale: ${b.out} (run "make -C mcp build")`);
        stale = true;
      }
    } else {
      writeFileSync(b.out, code);
      console.log(`${b.out}  ${(code.length / 1024).toFixed(1)} kB`);
    }
  }
  process.exit(stale ? 1 : 0);
}
