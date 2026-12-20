import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { BUNDLES, bundle } from "../scripts/build.ts";

// GitHub Pages serves web/ as committed, so the bundles must match the source.
test.each(BUNDLES.map((b) => [b.out.split("/").slice(-2).join("/"), b] as const))("%s is up to date (make -C mcp build)", async (_name, b) => {
  expect(existsSync(b.out)).toBe(true);
  expect(readFileSync(b.out, "utf8") === (await bundle(b.entry))).toBe(true);
});
