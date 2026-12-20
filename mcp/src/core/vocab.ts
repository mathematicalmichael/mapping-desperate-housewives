// Map the words people use ("affair", "married", "villains", "season six") onto the
// graph's vocabulary. Needle copies argument values out of the question verbatim and
// picks badly from closed enums when the question uses a synonym, so the tools take
// free text and normalise it here.

import { PERIOD, SCHEMA, pattern } from "./schema.ts";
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

// Relationships are dated by a numbered period: here the season, 1 to 8. Its name and
// range come from data/schema.json, so the words below follow the dataset.
const CARDINALS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"].slice(0, PERIOD.last);
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"].slice(0, PERIOD.last);
const NUMBER_WORDS: Record<string, number> = { final: PERIOD.last, last: PERIOD.last };
CARDINALS.forEach((w, i) => (NUMBER_WORDS[w] = i + 1));
ORDINALS.forEach((w, i) => (NUMBER_WORDS[w] = i + 1));

const NUMBERED = `${PERIOD.name}s?\\s+(\\d+|${CARDINALS.join("|")})`;
const ORDERED = `(${ORDINALS.join("|")}|final|last)\\s+${PERIOD.name}`;
const SHORT = `${PERIOD.name[0]}(\\d)`;
/** Every way a question names one period: "season 3", "third season", "s3". */
export const PERIOD_PHRASE = new RegExp(`\\b(?:${NUMBERED}|${ORDERED}|${SHORT})\\b`, "gi");

/** Is this number one of the dataset's periods? */
export const inPeriod = (n: number): boolean => Number.isInteger(n) && n >= PERIOD.first && n <= PERIOD.last;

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
  const m = new RegExp(`\\b${NUMBERED}\\b`).exec(t) ?? new RegExp(`\\b${ORDERED}\\b`).exec(t) ?? new RegExp(`\\b${SHORT}\\b`).exec(t);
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

// The words for kinds and roles are data: data/schema.json, "terms" and "roles".
const ROLES: [words: string, role: Role][] = SCHEMA.roles.map((r) => {
  const p = pattern(r.pattern);
  return [r.words, { kind: r.kind, label: r.label, ...(r.side ? { side: r.side } : {}), ...(p ? { pattern: p } : {}) }];
});

const KINDS: { words: string; filter: Omit<KindFilter, "label">; label: string }[] = SCHEMA.terms.map((t) => {
  const [p, mention, must] = [pattern(t.pattern), pattern(t.mention), pattern(t.must)];
  return {
    words: t.words,
    label: t.label,
    filter: {
      type: t.type,
      ...(t.kinds ? { kinds: t.kinds } : {}),
      ...(p ? { pattern: p } : {}),
      ...(mention ? { mention } : {}),
      ...(must ? { must } : {}),
      ...(t.derive ? { derive: t.derive as Kin } : {}),
    },
  };
});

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

const GROUPS: [group: string, words: string][] = Object.entries(SCHEMA.groups);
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
