// Map the words people use ("affair", "married", "villains", "season six") onto the
// graph's vocabulary. Needle copies argument values out of the question verbatim and
// picks badly from closed enums when the question uses a synonym, so the tools take
// free text and normalise it here.

import type { RelType } from "./types.ts";

const STOP = new Set(
  ("a an the of in on at to for from by with about and or but is are was were be been being do does did has have had " +
    "who whom whose what which when where why how me my i you your it its this that these those there here " +
    "show tell give list find get see please can could would should will all any some each every " +
    "happen happened happens between during season seasons episode episodes character characters " +
    "anything something anyone someone like know known tell told want everything " +
    "back around ever again still also just really go going went get got " +
    "he she him her his hers they them their we us our " +
    "hey hi ok okay so well anyway thanks thank exactly actually up out " +
    "s").split(" "),
);
export const isStopword = (t: string) => STOP.has(t);

/** Light stemmer: enough that poisoned/poisoning/poisons and marry/married/marries meet. */
export function stem(t: string): string {
  if (t.length <= 3) return t;
  if (t.endsWith("ically")) return t.slice(0, -4); // romantically -> romantic
  if (t.endsWith("ies") || t.endsWith("ied")) return t.slice(0, -3) + "y";
  for (const suf of ["ing", "ed", "es", "s"]) {
    if (t.endsWith(suf) && t.length - suf.length >= 3 && !(suf === "s" && t.endsWith("ss"))) {
      let base = t.slice(0, -suf.length);
      // stabbed -> stab, but killed -> kill
      if ((suf === "ing" || suf === "ed") && base.length > 4 && /([b-df-hj-np-tv-z])\1$/.test(base)) base = base.slice(0, -1);
      return base.endsWith("e") && base.length > 3 ? base.slice(0, -1) : base;
    }
  }
  // love/loved, hire/hired, date/dating all end up without the "e"
  return t.endsWith("e") ? t.slice(0, -1) : t;
}

export function words(s: string): string[] {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean);
}

// ---- seasons ----

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, final: 8, last: 8,
};

/** 3, "3", "season 3", "s3", "three", "third" -> 3. Undefined when there is no season in it. */
export function toSeason(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isInteger(v) ? v : undefined;
  if (typeof v !== "string") return undefined;
  const digits = /(\d+)/.exec(v);
  if (digits) return Number(digits[1]);
  for (const w of words(v)) if (w in NUMBER_WORDS) return NUMBER_WORDS[w];
  return undefined;
}

/** Find "season 3" / "season three" / "third season" / "s3" in a question. */
export function seasonInText(text: string): number | undefined {
  const t = text.toLowerCase();
  const m =
    /\bseasons?\s+(\d+|one|two|three|four|five|six|seven|eight)\b/.exec(t) ??
    /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|final|last)\s+season\b/.exec(t) ??
    /\bs(\d)\b/.exec(t);
  return m ? toSeason(m[1]) : undefined;
}

// ---- relationship kinds ----

export interface KindFilter {
  /** How to say it back: "romantic (affair)". */
  label: string;
  type: RelType;
  /** Values of the `kind` field that qualify, when the data has it. */
  kinds?: string[];
  /** Fallback for data without `kind`: match against the description and id. */
  pattern?: RegExp;
  /** For a directed kind, which end the character asked about is on. "Andrew's dad":
   *  Andrew is the target of a parent relationship; "Bree's son": Bree is the source. */
  side?: "source" | "target";
  /** A narrower word within the kind (father, not mother), matched against descriptions
   *  because the graph does not record it. */
  role?: { label: string; pattern: RegExp };
  /** Required of the description as well, where the recorded kind is broader than the
   *  word asked: a grandparent is recorded as other-family, and so is a cousin. */
  must?: RegExp;
  /** For list_relationships: wording that, in the description of a relationship recorded
   *  as some other kind, says this kind of thing happened ("until Rex's death" in a
   *  marriage). Stricter than `pattern`, which is only ever applied within one type. */
  mention?: RegExp;
  /** Kin that follows from other relationships, worked out where it is not recorded. */
  derive?: Kin;
}

export type Kin = "sibling" | "grandparent" | "grandchild" | "in-law";

interface Role {
  kind: string;
  label: string;
  side?: "source" | "target";
  pattern?: RegExp;
}

const ROLES: [words: string, role: Role][] = [
  // Not a grandfather and not a father-in-law.
  ["father dad daddy stepfather", { kind: "parent", side: "target", label: "father", pattern: /\b(step)?father\b(?!-in-law)|\bdad\b/i }],
  ["mother mom mum mommy stepmother", { kind: "parent", side: "target", label: "mother", pattern: /\b(step)?mother\b(?!-in-law)|\bmom\b|\bmum\b/i }],
  ["parent parents", { kind: "parent", side: "target", label: "parents" }],
  ["son sons stepson", { kind: "parent", side: "source", label: "son", pattern: /\bsons?\b/i }],
  ["daughter daughters stepdaughter", { kind: "parent", side: "source", label: "daughter", pattern: /daughter/i }],
  ["child children kid kids baby babies", { kind: "parent", side: "source", label: "children" }],
  ["husband husbands", { kind: "spouse", label: "husband", pattern: /husband/i }],
  ["wife wives", { kind: "spouse", label: "wife", pattern: /\bwife\b|\bwives\b/i }],
  ["sister sisters", { kind: "sibling", label: "sister", pattern: /sister/i }],
  ["brother brothers", { kind: "sibling", label: "brother", pattern: /brother/i }],
  ["boss bosses employer employers", { kind: "employer", side: "target", label: "boss" }],
  ["employee employees staff", { kind: "employer", side: "source", label: "employees" }],
  ["victim victims", { kind: "killer", side: "source", label: "victims" }],
  ["killer killers murderer murderers", { kind: "killer", side: "target", label: "killed by" }],
];

const KINDS: { words: string; filter: Omit<KindFilter, "label">; label: string }[] = [
  { words: "married marry marriage husband wife wives spouse wed wedding", label: "family (spouse)", filter: { type: "family", kinds: ["spouse"], pattern: /marri|husband|wife|spouse|\bwed/i, mention: /\b(re)?marr(y|ies|ied)\b|\bwedding|\bweds?\b/i } },
  { words: "ex divorce divorced exhusband exwife former", label: "family (ex-spouse)", filter: { type: "family", kinds: ["ex-spouse"], pattern: /\bex\b|ex-|divorc|former/i, mention: /divorc|\bex-(husband|wife|spouse)/i } },
  { words: "parent mother father mom mum mommy dad daddy son daughter child children kid kids baby babies stepmother stepfather stepson stepdaughter adopted", label: "family (parent and child)", filter: { type: "family", kinds: ["parent"], pattern: /\bparents?\b|\b(step)?(mother|father)\b(?!-in-law)|\bmom\b|\bdad\b|\b(step)?(son|daughter)\b|child|adopt/i } },
  // "siblings" is listed because the stemmer takes "sibling" for a verb form (sibl-ing).
  { words: "sibling siblings sister brother twin", label: "family (sibling)", filter: { type: "family", kinds: ["sibling"], pattern: /sibling|sister|brother|twin/i, derive: "sibling" } },
  { words: "inlaw inlaws", label: "family (in-law)", filter: { type: "family", kinds: ["in-law"], pattern: /in-law/i, derive: "in-law" } },
  { words: "grandparent grandparents grandmother grandfather grandma grandpa granny granddad", label: "family (grandparents)", filter: { type: "family", kinds: ["other-family"], pattern: /\bgrand|grand(mother|father|parent|son|daughter|child)/i, must: /grand/i, derive: "grandparent" } },
  { words: "grandchild grandchildren grandson grandsons granddaughter granddaughters grandkid grandkids", label: "family (grandchildren)", filter: { type: "family", kinds: ["other-family"], pattern: /\bgrand|grand(mother|father|parent|son|daughter|child)/i, must: /grand/i, derive: "grandchild" } },
  { words: "aunt aunts uncle uncles niece nieces nephew nephews cousin cousins", label: "family (aunts, uncles and cousins)", filter: { type: "family", kinds: ["other-family"], pattern: /\baunt|\buncle|\bniece|\bnephew|\bcousin/i, must: /\baunt|\buncle|\bniece|\bnephew|\bcousin/i } },
  { words: "family families relative relatives related relation relations", label: "family", filter: { type: "family" } },
  { words: "affair affairs cheat cheated cheating mistress slept sleep sleeping fling hookup adultery", label: "romantic (affair)", filter: { type: "romantic", kinds: ["affair"], pattern: /affair|cheat|mistress|sle(ep|pt)|fling|adulter/i, mention: /\baffair|\bcheat|mistress|\bsle(eps?|pt) with|\bflings?\b|adulter|unfaithful|infidel/i } },
  { words: "date dated dating boyfriend girlfriend engaged fiance fiancee", label: "romantic (dating)", filter: { type: "romantic", kinds: ["dating"], pattern: /dat(e|ed|es|ing)\b|boyfriend|girlfriend|engag|fianc/i, mention: /\bdat(es|ed|ing)\b|boyfriend|girlfriend|\bengaged\b|fianc/i } },
  { words: "romantic romance romances love loved lover lovers crush kiss kissed interest interests", label: "romantic", filter: { type: "romantic" } },
  { words: "friend friends friendship friendships ally allies", label: "friends and neighbors (friend)", filter: { type: "neighbor", kinds: ["friend"], pattern: /friend|ally|allies|confid/i } },
  { words: "neighbor neighbors neighbour neighbours", label: "friends and neighbors", filter: { type: "neighbor" } },
  { words: "kill killed killer kills murder murdered murderer murders victim victims", label: "antagonistic (killer)", filter: { type: "antagonistic", kinds: ["killer"], pattern: /kill|murder|strangl|shot|shoot|poison|stab|\bdeath\b|\bdies\b/i, mention: /\bkill|\bmurder|strangl|\bshot\b|\bshoots?\b|poison|\bstab(s|bed)?\b|\bdeath\b|\bdies\b|\bdied\b|suicide/i } },
  { words: "enemy enemies rival rivals rivalry feud feuds nemesis antagonist antagonists antagonistic conflict conflicts hate hated hates fight fights fought villain villains blackmail blackmailed threat threatened", label: "antagonistic", filter: { type: "antagonistic" } },
  { words: "boss bosses employer employers employee employees employs employed hire hired hires staff", label: "employment (employer)", filter: { type: "employment", kinds: ["employer"], pattern: /employ|boss|hire|work(s|ed|ing)? for|nanny|maid|gardener|assistant/i } },
  { words: "coworker coworkers colleague colleagues business partner partners", label: "employment (coworker)", filter: { type: "employment", kinds: ["coworker"], pattern: /cowork|co-work|colleague|business|partner/i } },
  { words: "doctor doctors therapist lawyer attorney teacher detective patient client counselor", label: "employment (professional)", filter: { type: "employment", kinds: ["professional"], pattern: /doctor|\bdr\b|therap|lawyer|attorney|teach|detective|patient|client|counsel/i } },
  { words: "work works worked working job jobs employment professional career", label: "employment", filter: { type: "employment" } },
];

const KIND_BY_WORD = new Map<string, KindFilter>();
for (const k of KINDS) for (const w of k.words.split(" ")) KIND_BY_WORD.set(stem(w), { label: k.label, ...k.filter });
const ROLE_BY_WORD = new Map<string, Role>();
for (const [ws, role] of ROLES) for (const w of ws.split(" ")) ROLE_BY_WORD.set(stem(w), role);

/** "mother-in-law", "brother in law", "in-laws": one kind, however it is hyphenated. */
export const IN_LAW = /\b(?:(?:step)?(?:mother|father|sister|brother|son|daughter|parents?)[- ]in[- ]laws?|in-?laws?)\b/gi;

/** Words that ask for relationships in general and so filter nothing. */
const ANY_KIND = new Set(["relationship", "relationships", "connection", "connections", "connected", "tie", "ties", "link", "links", "everyone", "all", "any", "people"].map(stem));

/** "affair" / "her enemies" / "married to" -> a filter. `null` = the words name no
 *  particular kind; `undefined` = there were words but none was recognised. */
export function toKind(v: unknown): KindFilter | null | undefined {
  if (typeof v !== "string") return null;
  // A kind's own label reads back as that kind, whatever narrower words it contains
  // ("family (parent and child)" is not a request for parents only).
  const own = KINDS.find((k) => k.label === v.trim().toLowerCase());
  if (own) return { label: own.label, ...own.filter };
  const text = v
    .replace(/ex-(husband|wife|spouse)/gi, "ex")
    .replace(IN_LAW, "inlaw")
    .replace(/co-work/gi, "cowork")
    // The other end of a directed kind: "killed by", "works for".
    .replace(/\b(kill|murder)\w*\s+by\b/gi, "killer")
    .replace(/\bwork\w*\s+(for|under)\b/gi, "boss")
    .replace(/\b(hired|employed)\s+by\b/gi, "boss");
  const toks = words(text).map(stem);
  const content = toks.filter((t) => !isStopword(t));
  if (!content.length) return null;
  // "romantic affair", "family (spouse)": the more specific word wins.
  const found = content.map((t) => KIND_BY_WORD.get(t)).filter((k): k is KindFilter => !!k);
  const best = found.find((k) => k.kinds) ?? found[0];
  if (!best) return content.every((t) => ANY_KIND.has(t)) ? null : undefined;
  // "dad", "sons", "boss": a role within the kind. The labels below read back to the
  // same filter, so the form in the web app can show and resubmit them.
  const roles = content.map((t) => ROLE_BY_WORD.get(t)).filter((r): r is Role => !!r && !!best.kinds?.includes(r.kind));
  const role = roles.find((r) => r.pattern) ?? roles[0];
  if (!role) return best;
  return {
    ...best,
    label: `${best.label.split(" (")[0]} (${role.label})`,
    ...(role.side ? { side: role.side } : {}),
    ...(role.pattern ? { role: { label: role.label, pattern: role.pattern } } : {}),
  };
}

// ---- character groups ----

const GROUPS: [group: string, words: string][] = [
  ["child", "child children kid kids teen teens teenager teenagers son sons daughter daughters"],
  ["antagonist", "antagonist antagonists villain villains baddie baddies bad enemy enemies criminal criminals killer killers"],
  ["spouse", "spouse spouses husband husbands wife wives partner partners"],
  ["housewife", "housewife housewives main lead leads protagonist protagonists"],
  ["neighbor", "neighbor neighbors neighbour neighbours resident residents"],
  ["romance", "romance romances lover lovers boyfriend boyfriends girlfriend girlfriends"],
  ["family", "family families relative relatives parent parents"],
  ["employer", "employer employers boss bosses coworker coworkers colleague colleagues"],
  ["outsider", "outsider outsiders other others"],
  ["narrator", "narrator narrators"],
];
const GROUP_BY_WORD = new Map<string, string>();
for (const [g, ws] of GROUPS) for (const w of ws.split(" ")) GROUP_BY_WORD.set(stem(w), g);

/** "kids" -> "child", "villains" -> "antagonist". Falls back to a group name the data
 *  itself uses; undefined when the words name no group. */
export function toGroup(v: unknown, known: Iterable<string> = []): string | undefined {
  if (typeof v !== "string") return undefined;
  const toks = words(v).map(stem);
  const knownByStem = new Map([...known].map((g) => [stem(g.toLowerCase()), g]));
  for (const t of toks) {
    const hit = knownByStem.get(t) ?? GROUP_BY_WORD.get(t);
    if (hit) return hit;
  }
  return undefined;
}
