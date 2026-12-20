import { describe, expect, test } from "bun:test";
import { buildGraph, episodeId, legacyCite } from "../src/core/index.ts";
import { fixture } from "./fixture.ts";

describe("legacy cite strings", () => {
  test("episode, two-parter, season summary, placeholder", () => {
    expect(legacyCite("1.02")).toEqual([{ episode: "S01E02", auto: true }]);
    expect(legacyCite("2.2324").map((e) => e.episode)).toEqual(["S02E23", "S02E24"]);
    expect(legacyCite("3.0")).toEqual([{ episode: "S03", auto: true }]);
    expect(legacyCite("0.0")).toEqual([]);
    expect(legacyCite("nonsense")).toEqual([]);
  });

  test("episode ids are normalised", () => {
    expect(episodeId("s1e2")).toBe("S01E02");
    expect(episodeId("S03E07")).toBe("S03E07");
    expect(episodeId("3x07")).toBe("S03E07");
    expect(episodeId("chapter one")).toBeUndefined();
  });
});

describe("buildGraph", () => {
  test("today's shape: cite becomes unverified, name-matched evidence", () => {
    const kg = buildGraph({
      characters: [
        { id: "a", name: "A One", seasons: [1], group: "neighbor" },
        { id: "b", name: "B Two", seasons: [1], group: "neighbor" },
      ],
      relationships: [{ id: "a-b", source: "a", target: "b", type: "neighbor", seasons: [1], cite: ["1.0", "1.02", "0.0"], description: "Friends." }],
    });
    const rel = kg.relById.get("a-b")!;
    expect(rel.status).toBe("unverified");
    expect(rel.evidence).toEqual([
      { episode: "S01", auto: true },
      { episode: "S01E02", auto: true },
    ]);
    expect(kg.byId.get("a")!.aliases).toEqual([]);
    expect(kg.problems).toEqual([]);
  });

  test("new shape: aliases, kind, quoted evidence and status are kept", () => {
    const kg = fixture();
    expect(kg.byId.get("ada")!.aliases).toEqual(["Addie", "Ada Brook"]);
    const rel = kg.relById.get("ada-ben-spouse")!;
    expect(rel.kind).toBe("spouse");
    expect(rel.status).toBe("verified");
    expect(rel.evidence[0]).toEqual({
      episode: "S01E01", source: "fandom", section: "Act I",
      quote: "Ada and her husband Ben host the block party.", claim: "They are married in season 1.",
    });
    expect(kg.relById.get("ada-ben2-affair")!.status).toBe("unverified");
    expect(kg.relById.get("ada-cal-parent")!.status).toBe("partial");
  });

  test("quoted evidence without a status field counts as verified", () => {
    const kg = buildGraph({
      characters: [{ id: "a", name: "A", seasons: [1], group: "x" }, { id: "b", name: "B", seasons: [1], group: "x" }],
      relationships: [{ id: "r", source: "a", target: "b", type: "family", seasons: [1], evidence: [{ episode: "S01E01", quote: "q" }] }],
    });
    expect(kg.relById.get("r")!.status).toBe("verified");
  });

  test("bad records are skipped and reported, not thrown", () => {
    const kg = buildGraph({
      characters: [{ id: "a", name: "A", seasons: [1], group: "x" }, { id: "a", name: "Dup", seasons: [1], group: "x" }, { name: "no id" }, 7],
      relationships: [
        { id: "ok", source: "a", target: "a", type: "family", seasons: [1] },
        { id: "dangling", source: "a", target: "ghost", type: "family", seasons: [1] },
        null,
      ],
    });
    expect(kg.characters.map((c) => c.id)).toEqual(["a"]);
    expect(kg.relationships.map((r) => r.id)).toEqual(["ok"]);
    expect(kg.problems.length).toBe(5); // duplicate, no id, not an object; dangling, null
    expect(buildGraph(null).problems.length).toBe(1);
  });

  test("episode titles come from the corpus index when given", () => {
    const kg = buildGraph({ characters: [], relationships: [] }, { episodes: [{ id: "S01E02", season: 1, episode: 2, title: "Ah, But Underneath", air_date: "2004-10-10" }] });
    expect(kg.episodes.get("S01E02")).toEqual({ id: "S01E02", season: 1, episode: 2, title: "Ah, But Underneath", airDate: "2004-10-10" });
  });
});
