import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { passesByRules, type Case } from "../eval/cases.ts";
import { loadFromDisk } from "../src/node/disk.ts";

// The older case set, eval/cases.json, is scored by `make eval`, which nothing runs on its
// own: the table of README.md ("The eval") once stood four cases off what the code printed.
// So the rules' count for each split is held here. Counts only: no question is named.
// When one moves, run `bun eval/run.ts --mode rules`, see which case it is, and bring both
// this list and the table of README.md up to date.
const RULES_PASS: Record<string, [number, number]> = {
  dev: [32, 33],
  "hard-dev": [17, 22],
  test: [30, 32],
  "hard-test": [18, 24],
  answers: [22, 22],
  forms: [28, 28],
};

describe("eval/cases.json by the rules", () => {
  const kg = loadFromDisk();
  const { cases } = JSON.parse(readFileSync(join(import.meta.dir, "../eval/cases.json"), "utf8")) as { cases: Case[] };
  test("every split is in the list", () => {
    expect([...new Set(cases.map((c) => c.split))].sort()).toEqual(Object.keys(RULES_PASS).sort());
  });
  for (const [split, [pass, n]] of Object.entries(RULES_PASS)) {
    test(`${split}: ${pass} of ${n}`, () => {
      const mine = cases.filter((c) => c.split === split);
      expect([mine.filter((c) => passesByRules(kg, c)).length, mine.length]).toEqual([pass, n]);
    });
  }
});
