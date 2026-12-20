// A small invented graph in the new schema (aliases, kind, evidence, status), so the
// tests assert exact results without depending on data/graph.json, which is under review.

import { buildGraph } from "../src/core/index.ts";

export const RAW = {
  characters: [
    { id: "ada", name: "Ada Vale", seasons: [1, 2, 3], group: "housewife", aliases: ["Addie", "Ada Brook"] },
    { id: "ben", name: "Ben Vale", seasons: [1, 2], group: "spouse" },
    { id: "cal", name: "Cal Vale", seasons: [1, 2, 3], group: "child" },
    { id: "dee", name: "Mrs. Dee O'Hara", seasons: [1, 2, 3], group: "neighbor" },
    { id: "eli", name: "Dr. Eli Stone", seasons: [2], group: "outsider" },
    { id: "fay", name: "Fay Brook", seasons: [3], group: "antagonist" },
    { id: "gus", name: "Gus", seasons: [3], group: "outsider" },
    { id: "ben2", name: "Ben Moreno", seasons: [3], group: "romance" },
    { id: "hal", name: "Hal Lone", seasons: [1], group: "outsider" },
  ],
  relationships: [
    {
      id: "ada-ben-spouse", source: "ada", target: "ben", type: "family", kind: "spouse", seasons: [1, 2],
      description: "Married until Ben's death.", status: "verified",
      evidence: [
        { episode: "S01E01", source: "fandom", section: "Act I", quote: "Ada and her husband Ben host the block party.", claim: "They are married in season 1." },
        { episode: "S02E05", source: "wikipedia", section: "Summary", quote: "Ben is found dead in the garden.", claim: "Ben dies in season 2." },
      ],
    },
    {
      id: "ada-cal-parent", source: "ada", target: "cal", type: "family", kind: "parent", seasons: [1, 2, 3],
      description: "Mother and son.", status: "partial",
      evidence: [{ episode: "S01E02", source: "fandom", section: "Act II", quote: "Ada grounds her son Cal.", claim: "Ada is Cal's mother." }],
    },
    {
      id: "ada-ben2-affair", source: "ada", target: "ben2", type: "romantic", kind: "affair", seasons: [3],
      description: "A secret affair.", status: "unverified", evidence: [],
    },
    {
      id: "ada-dee-friend", source: "ada", target: "dee", type: "neighbor", kind: "friend", seasons: [1, 2, 3],
      description: "Close friends who share secrets.", status: "verified",
      evidence: [{ episode: "S01E03", source: "fandom", section: "Teaser", quote: "Dee confides in Ada.", claim: "They are friends." }],
    },
    {
      id: "fay-ben-killer", source: "fay", target: "ben", type: "antagonistic", kind: "killer", seasons: [2],
      description: "Fay poisoned Ben.", status: "verified",
      evidence: [{ episode: "S02E05", source: "fandom", section: "Act V", quote: "Fay slips the poison into his tea.", claim: "Fay killed Ben." }],
    },
    {
      id: "eli-dee-professional", source: "eli", target: "dee", type: "employment", kind: "professional", seasons: [2],
      description: "Dee's doctor.", status: "verified",
      evidence: [{ episode: "S02E02", source: "wikipedia", section: "Summary", quote: "Dr. Stone treats Dee.", claim: "Eli is Dee's doctor." }],
    },
    {
      id: "fay-gus-employer", source: "fay", target: "gus", type: "employment", kind: "employer", seasons: [3],
      description: "Fay hires Gus to follow Ada.", status: "verified",
      evidence: [{ episode: "S03E01", source: "fandom", section: "Act I", quote: "Fay pays Gus in cash.", claim: "Fay employs Gus." }],
    },
  ],
};

export const fixture = () => buildGraph(RAW);
