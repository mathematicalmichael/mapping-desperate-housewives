// The "Ask" panel on the graph page. A typed question becomes a tool call by lookup
// rules; where the rules have no answer and the visitor has switched the on-device model
// on, the model's reading is used instead (core/fallback.ts). The call is shown as an
// editable form; its result is listed with evidence and lit up on the graph.
//
// Built to web/ask.js. Hooks into index.html through window.dhGraph (filter state and a
// refresh function) and otherwise only reads the DOM that D3 produced.

import { buildGraph, callTool, isDirected, rulesThenModel, seasonRange, TOOLS, toSeasons } from "../core/index.ts";
import type { CharacterHit, Evidence, Hop, InferredHit, KnowledgeGraph, Reached, RelationshipHit, Result, ToolCall } from "../core/index.ts";
import type { NeedleResponse } from "../needle/engine.ts";
import type { FromWorker, ToWorker } from "./worker.ts";

interface GraphHook {
  state: { selectedSeasons: Set<number>; selectedNodeTypes: Set<string>; selectedEdgeTypes: Set<string> };
  refresh(): void;
  /** The page's evidence panel (web/evidence.js), where it is loaded: every passage
   *  behind a record, with links to the sources. */
  evidence?: { showRelationship(id: string): unknown; showCharacter(id: string): unknown };
}
declare const d3: any;
declare global {
  interface Window {
    dhGraph?: GraphHook;
  }
}

const SCRIPT_URL = (document.currentScript as HTMLScriptElement | null)?.src ?? new URL("web/ask.js", location.href).href;
const url = (rel: string) => new URL(rel, SCRIPT_URL).href;
// A stamp of web/ask.css, put in by the build (mcp/scripts/build.ts).
declare const __ASK_CSS_STAMP__: string;

const EXAMPLES = [
  "Who is Orson?", "Who did Gaby have an affair with in season 1?", "What happened between Susan and Edie?", "Villains of season 6", "All the affairs", "blackmail",
  "Who killed Bree's husband?", "Who had the most affairs?", "Which housewives never had an affair?",
];

// ---- tiny DOM helper ----

type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") el.className = String(v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
    else if (k in el && k !== "list") (el as any)[k] = v;
    else el.setAttribute(k, String(v));
  }
  for (const c of children) if (c || c === "") el.append(c);
  return el;
}

// ---- state ----

interface Answer {
  call: ToolCall;
  result: Result;
}
/** Whose reading is shown, and what the model made of the question (core/fallback.ts).
 *  `ms`: how long the model took. `model`: "reading" while it is still at it, "none" when
 *  it had no answer, "same" when it read the question as the rules did. `alone`: the
 *  rules had no answer. */
type Source =
  | { via: "rules"; model?: "reading" | "none" | "same"; ms?: number }
  | { via: "model"; ms: number; alone: boolean };
/** The other reading of the question, where the rules and the model both answered and
 *  said different things: a click swaps it with the one shown. `first` is whose reading
 *  was shown first, and `why` what put the model's first. */
interface Other {
  via: "rules" | "model";
  answers: Answer[];
  ms: number;
  first: "rules" | "model";
  why?: string;
}

let kg: KnowledgeGraph;
let answers: Answer[] = [];
let source: Source = { via: "rules" };
let other: Other | undefined;
/** Counts the questions asked and the answers edited, so that a model's reading that
 *  comes back late is not laid over something newer. */
let turn = 0;
let savedFilters: { seasons: number[]; nodeTypes: string[]; edgeTypes: string[] } | undefined;

// ---- graph highlighting ----

const svgEl = () => document.querySelector<SVGSVGElement>("#network");
const idOf = (el: Element) => (el as any).__data__?.id as string | undefined;

let hitNodes = new Set<string>();
let hitEdges = new Set<string>();
let focus: { nodes: Set<string>; edges: Set<string> } | undefined;
/** A ranking or a count: the number each character is shown with on the graph. */
let counts = new Map<string, number>();

const SVG_NS = "http://www.w3.org/2000/svg";

function paint() {
  const svg = svgEl();
  if (!svg) return;
  const on = hitNodes.size > 0;
  svg.classList.toggle("kg-on", on);
  svg.classList.toggle("kg-focusing", !!focus);
  for (const el of svg.querySelectorAll("g.node")) {
    const id = idOf(el);
    el.classList.toggle("kg-hit", on && !!id && hitNodes.has(id));
    el.classList.toggle("kg-focus", !!focus && !!id && focus.nodes.has(id));
    // The count sits above the node. Nothing is written when it is already right, so
    // the observer that repaints after a redraw is not set off by its own painting.
    const n = id ? counts.get(id) : undefined;
    let badge = el.querySelector(":scope > text.kg-count");
    if (n === undefined) {
      badge?.remove();
      continue;
    }
    if (!badge) {
      badge = document.createElementNS(SVG_NS, "text");
      badge.setAttribute("class", "kg-count");
      badge.setAttribute("text-anchor", "middle");
      badge.setAttribute("y", "-14");
      el.append(badge);
    }
    if (badge.textContent !== String(n)) badge.textContent = String(n);
  }
  for (const el of svg.querySelectorAll(".link-group")) {
    const id = idOf(el);
    el.classList.toggle("kg-hit", on && !!id && hitEdges.has(id));
    el.classList.toggle("kg-focus", !!focus && !!id && focus.edges.has(id));
  }
}

/** The seasons a result was asked about, when the question or the form named any. */
function askedSeasons(res: Result): number[] | undefined {
  const said = res.understood.season ?? res.understood.seasons;
  return said === undefined ? undefined : toSeasons(said);
}

/** Switch on whatever seasons, character groups and edge types the hits need, adding as
 *  few seasons as possible. Returns true when the graph had to be redrawn. */
function reveal(results: Result[]): boolean {
  const hook = window.dhGraph;
  if (!hook) return false;
  const signature = () => [hook.state.selectedSeasons, hook.state.selectedNodeTypes, hook.state.selectedEdgeTypes].map((s) => [...s].sort().join(",")).join("|");
  const before = signature();
  // Each question starts from the filters the visitor chose, not from what the previous
  // question switched on.
  if (savedFilters) {
    hook.state.selectedSeasons = new Set(savedFilters.seasons);
    hook.state.selectedNodeTypes = new Set(savedFilters.nodeTypes);
    hook.state.selectedEdgeTypes = new Set(savedFilters.edgeTypes);
  } else {
    savedFilters = { seasons: [...hook.state.selectedSeasons], nodeTypes: [...hook.state.selectedNodeTypes], edgeTypes: [...hook.state.selectedEdgeTypes] };
  }
  // A question that names seasons sets the sidebar to them, so the graph shows the
  // seasons the answer is about and no others.
  const named = results.flatMap((res) => askedSeasons(res) ?? []);
  if (named.length) hook.state.selectedSeasons = new Set(named);
  const { selectedSeasons, selectedNodeTypes, selectedEdgeTypes } = hook.state;

  // Each hit needs one selected season out of a set: an edge, one it is active in; a
  // character, one they appear in.
  const needs: number[][] = [];
  for (const res of results) {
    const set = askedSeasons(res);
    const within = (seasons: number[]) => {
      const some = set ? seasons.filter((s) => set.includes(s)) : [];
      return some.length ? some : seasons;
    };
    for (const r of res.relationships) {
      selectedEdgeTypes.add(r.type);
      selectedNodeTypes.add(r.source.group).add(r.target.group);
      needs.push(within(r.seasons), r.source.seasons, r.target.seasons);
    }
    // An inferred tie has no line of its own: what lights up is the chain of recorded
    // relationships it follows from, whichever seasons those are in.
    for (const r of res.support ?? []) {
      selectedEdgeTypes.add(r.type);
      selectedNodeTypes.add(r.source.group).add(r.target.group);
      needs.push(r.seasons, r.source.seasons, r.target.seasons);
    }
    for (const r of res.related ?? []) {
      selectedEdgeTypes.add(r.type);
      selectedNodeTypes.add(r.source.group).add(r.target.group);
      needs.push(within(r.seasons), r.source.seasons, r.target.seasons);
    }
    const people = [...res.characters, ...(res.tally ?? []).map((t) => t.character), ...(res.groups ?? []).flatMap((g) => [g.start, ...g.people.map((p) => p.character)])];
    for (const c of people) {
      selectedNodeTypes.add(c.group);
      needs.push(within(c.seasons));
    }
  }
  let open = needs.filter((n) => n.length && !n.some((s) => selectedSeasons.has(s)));
  while (open.length) {
    const count = new Map<number, number>();
    for (const n of open) for (const s of n) count.set(s, (count.get(s) ?? 0) + 1);
    const best = [...count.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0];
    selectedSeasons.add(best);
    open = open.filter((n) => !n.includes(best));
  }
  if (signature() === before) return false;
  hook.refresh();
  return true;
}

function restoreFilters() {
  const hook = window.dhGraph;
  if (!hook || !savedFilters) return;
  hook.state.selectedSeasons = new Set(savedFilters.seasons);
  hook.state.selectedNodeTypes = new Set(savedFilters.nodeTypes);
  hook.state.selectedEdgeTypes = new Set(savedFilters.edgeTypes);
  savedFilters = undefined;
  hook.refresh();
}

let fitTimers: number[] = [];
let ourZoom: any;

/** Pan and zoom so the given characters fill the view. Uses its own d3.zoom instance:
 *  the transform lives on the <svg> element, so the page's own zoom carries on from it. */
function zoomTo(ids: Set<string>) {
  const svg = svgEl();
  if (!svg || typeof d3 === "undefined" || !ids.size) return;
  const pts: { x: number; y: number }[] = [];
  for (const el of svg.querySelectorAll("g.node")) {
    const d = (el as any).__data__;
    if (d && ids.has(d.id) && Number.isFinite(d.x)) pts.push(d);
  }
  if (!pts.length) return;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const { width, height } = svg.getBoundingClientRect();
  // Keep clear of the Ask panel on the left when there is room for it.
  const panel = document.querySelector<HTMLElement>("#kg-ask");
  const inset = panel && !panel.classList.contains("kg-collapsed") && width > 900 ? panel.getBoundingClientRect().width + 24 : 0;
  const k = Math.max(0.3, Math.min(1.6, 0.85 / Math.max((x1 - x0 + 160) / (width - inset), (y1 - y0 + 120) / height)));
  const t = d3.zoomIdentity.translate(inset + (width - inset) / 2, height / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  ourZoom ??= d3.zoom().on("zoom", (e: any) => d3.select(svg).selectAll("g.links, g.nodes").attr("transform", e.transform));
  d3.select(svg).transition().duration(650).call(ourZoom.transform, t);
}

function fitSoon(redrawn: boolean) {
  fitTimers.forEach(clearTimeout);
  // After a redraw the layout is still moving: frame early, then again once it settles.
  fitTimers = (redrawn ? [900, 2600, 5200] : [50]).map((ms) => window.setTimeout(() => zoomTo(hitNodes), ms));
}
const cancelFit = () => fitTimers.forEach(clearTimeout);

function highlight(results: Result[]) {
  hitNodes = new Set(results.flatMap((r) => r.highlight.nodes));
  hitEdges = new Set(results.flatMap((r) => r.highlight.edges));
  counts = new Map(results.flatMap((r) => (r.tally ?? []).map((t): [string, number] => [t.character.id, t.count])));
  focus = undefined;
  // With nothing to light, the sidebar still follows the seasons the question named.
  if (!hitNodes.size && !results.some(askedSeasons)) return paint();
  const redrawn = reveal(results);
  paint();
  fitSoon(redrawn);
}

function clearAll() {
  answers = [];
  other = undefined;
  turn++;
  hitNodes = new Set();
  hitEdges = new Set();
  counts = new Map();
  focus = undefined;
  cancelFit();
  restoreFilters();
  paint();
  renderAnswers();
  // Undo the framing as well.
  const svg = svgEl();
  if (svg && ourZoom) d3.select(svg).transition().duration(400).call(ourZoom.transform, d3.zoomIdentity);
}

// ---- the tuned Needle model (optional, on-device, reads each question beside the rules) ----

type NeedleState = "off" | "loading" | "ready" | "failed";
let worker: Worker | undefined;
let needle: NeedleState = "off";
let needleStatus = "";
let nextId = 1;
const pending = new Map<number, { resolve(v: { response: NeedleResponse; ms: number }): void; reject(e: Error): void }>();

const mb = (n: number) => (n / 1e6).toFixed(0);

function startNeedle() {
  if (worker) return;
  needle = "loading";
  needleStatus = "Starting…";
  renderNeedle();
  worker = new Worker(url("needle-worker.js"));
  worker.onmessage = (e: MessageEvent<FromWorker>) => {
    const m = e.data;
    if (m.type === "progress") {
      needleStatus = m.stage === "download" ? `Downloading model… ${mb(m.loaded ?? 0)} of ${mb(m.total ?? 0)} MB` : "Warming up (about 10 seconds)…";
    } else if (m.type === "ready") {
      needle = "ready";
      needleStatus = "Ready. The model runs in your browser and reads each question beside the lookup rules. It answers the ones they cannot read, and where the two read a question differently you can switch between the readings.";
    } else if (m.type === "answer") {
      pending.get(m.id)?.resolve({ response: m.response, ms: m.ms });
      pending.delete(m.id);
      return;
    } else if (m.type === "error") {
      if (m.id !== undefined) {
        pending.get(m.id)?.reject(new Error(m.message));
        pending.delete(m.id);
        return;
      }
      needle = "failed";
      needleStatus = `Could not load the model: ${m.message}`;
      stopWorker();
    }
    renderNeedle();
  };
  worker.onerror = (e) => {
    needle = "failed";
    needleStatus = `Could not start the model: ${e.message || "worker error"}`;
    stopWorker();
    renderNeedle();
  };
  worker.postMessage({ type: "load", vendorUrl: url("vendor/cactus/"), modelUrl: url("model/") } satisfies ToWorker);
}

function stopWorker() {
  worker?.terminate();
  worker = undefined;
  for (const p of pending.values()) p.reject(new Error("the model was switched off"));
  pending.clear();
}

function askNeedle(question: string): Promise<{ response: NeedleResponse; ms: number }> {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    worker!.postMessage({ type: "ask", id, question } satisfies ToWorker);
  });
}

// ---- asking ----

const run = (calls: ToolCall[]): Answer[] => calls.map((call) => ({ call, result: callTool(kg, call) }));

async function ask(question: string) {
  const q = question.trim();
  if (!q) return;
  const mine = ++turn;
  other = undefined;
  setBusy(true);
  try {
    // The rules first: their answer is on the page at once. Where the model is ready it
    // reads the question too, and core/fallback.ts, which the benchmark scores, says what
    // that makes of the two: the model's answer where the rules had none, a second
    // reading to switch to where they differ, and which of the two comes first.
    const first = rulesThenModel(kg, q);
    const reading = needle === "ready";
    source = { via: "rules", ...(reading ? { model: "reading" as const } : {}) };
    answers = run(first.rules.calls);
    if (first.from === "rules") {
      renderAnswers();
      highlight(answers.map((a) => a.result));
    }
    if (reading) {
      try {
        const { response, ms } = await askNeedle(q);
        // Another question was asked meanwhile, or this answer's form was edited.
        if (mine !== turn) return;
        const read = rulesThenModel(kg, q, response);
        const shown: Answer[] = read.from === "model" ? [{ call: read.calls[0]!, result: read.result! }] : answers;
        source = read.from === "model" ? { via: "model", ms, alone: !read.other } : { via: "rules", ms, ...(read.other ? {} : { model: read.agreed ? "same" as const : "none" as const }) };
        if (read.other) {
          const why = read.unread && `The lookup rules read nothing by ${read.unread.map((w) => `“${w}”`).join(", ")}.`;
          other = { via: read.other.from, answers: read.other.calls.slice(0, 1).map((call) => ({ call, result: read.other!.result! })), ms, first: read.from === "model" ? "model" : "rules", why };
        }
        // The rules' answer is already on the page: only the line that says whose
        // reading it is changes, so that what the visitor has opened or scrolled to stays.
        if (shown === answers && first.from === "rules") return refreshSource();
        answers = shown;
      } catch (err) {
        if (mine !== turn) return;
        console.warn("The model failed, using the lookup rules alone:", err);
        source = { via: "rules" };
        if (first.from === "rules") return refreshSource();
      }
    }
    if (!answers.length) {
      answers = [];
      renderAnswers(`Nothing to look up in “${q}”. Try a character's name, two names, or a topic such as “blackmail”.`);
      highlight([]);
      return;
    }
    renderAnswers();
    highlight(answers.map((a) => a.result));
  } finally {
    if (mine === turn) setBusy(false);
  }
}

/** Swap the reading shown with the other one. */
function switchReading() {
  if (!other) return;
  const now = source.via;
  [answers, other] = [other.answers, { ...other, via: now, answers }];
  source = other.via === "rules" ? { via: "model", ms: other.ms, alone: false } : { via: "rules", ms: other.ms };
  renderAnswers();
  highlight(answers.map((a) => a.result));
}

/** Re-run one answer after its form was edited. */
function rerun(index: number, call: ToolCall) {
  // The lookup is now the visitor's own: no reading of the question stands beside it.
  turn++;
  other = undefined;
  setBusy(false);
  if (source.via === "rules" && source.model === "reading") source = { via: "rules" };
  answers[index] = { call, result: callTool(kg, call) };
  renderAnswers();
  highlight(answers.map((a) => a.result));
}

// ---- rendering ----

let root: HTMLElement;
let input: HTMLInputElement;
let askBtn: HTMLButtonElement;
let needleBox: HTMLElement;
let answersBox: HTMLElement;

function setBusy(busy: boolean) {
  askBtn.disabled = busy;
  askBtn.textContent = busy ? "…" : "Ask";
}

function renderNeedle() {
  const checked = needle !== "off";
  needleBox.replaceChildren(
    h("label", { class: "kg-toggle" },
      h("input", {
        type: "checkbox", checked,
        onchange: (e: Event) => {
          if ((e.target as HTMLInputElement).checked) {
            localStorage.setItem("kg-needle", "1");
            startNeedle();
          } else {
            localStorage.removeItem("kg-needle");
            stopWorker();
            needle = "off";
            needleStatus = "";
            renderNeedle();
          }
        },
      }),
      h("span", {}, "Second opinion from an on-device model"),
    ),
    h("div", { class: `kg-needle-status kg-${needle}` },
      needle === "off"
        ? "Off: questions are read by the lookup rules alone. Switching on downloads a 35 MB model once and runs it in this browser. It answers what the lookup rules cannot read and gives a second reading where it reads a question differently; nothing you type leaves your machine."
        : needleStatus,
    ),
  );
}

function evidenceNode(r: RelationshipHit): HTMLElement {
  // Where the page has an evidence panel, a row quotes one passage and a click opens the
  // rest there, so the two do not list the same evidence twice.
  const panel = !!window.dhGraph?.evidence;
  const all = r.evidence.filter((e) => !e.auto);
  const quoted = panel ? all.slice(0, 1) : all;
  if (quoted.length) {
    const more = r.evidenceTotal - quoted.length;
    return h("div", { class: "kg-evidence" },
      ...quoted.map((e: Evidence) =>
        h("div", { class: "kg-quote" },
          h("span", { class: "kg-cite" }, [e.episode, e.source, e.section].filter(Boolean).join(" · ")),
          e.quote ? h("q", {}, e.quote) : null,
          e.claim ? h("span", { class: "kg-claim" }, ` ${e.claim}`) : null,
        ),
      ),
      r.status !== "verified" || more > 0
        ? h("div", { class: "kg-status" }, [r.status !== "verified" ? `Status: ${r.status}` : "", more > 0 ? `${more} more on record${panel ? ": click for all of it" : ""}` : ""].filter(Boolean).join(" · "))
        : null,
    );
  }
  const auto = r.evidence.filter((e) => e.auto);
  return h("details", { class: "kg-evidence kg-unverified" },
    h("summary", {}, auto.length ? `Unverified · ${r.evidenceTotal} name-matched episodes` : "Unverified · no evidence on record"),
    auto.length
      ? h("div", {}, `No quoted evidence yet. Episodes in which both names occur: ${auto.map((e) => e.episode).join(", ")}${r.evidenceTotal > auto.length ? ", …" : ""}`)
      : null,
  );
}

function relationshipRow(r: RelationshipHit): HTMLElement {
  const mine = { nodes: new Set([r.source.id, r.target.id]), edges: new Set([r.id]) };
  return h("li", {
      class: "kg-row", tabIndex: 0,
      onmouseenter: () => ((focus = mine), paint()),
      onmouseleave: () => ((focus = undefined), paint()),
      onclick: (e: Event) => {
        if ((e.target as HTMLElement).closest("details")) return;
        cancelFit();
        zoomTo(mine.nodes);
        window.dhGraph?.evidence?.showRelationship(r.id);
      },
    },
    h("div", { class: "kg-row-head" },
      // A directed kind reads from the first name to the second: "Paul Young → Martha
      // Huber · killer of". Every other kind is mutual.
      h("span", { class: "kg-names" }, `${r.source.name} ${isDirected(r.kind) ? "→" : "↔"} ${r.target.name}`),
      h("span", { class: `kg-badge kg-type-${r.type}` }, isDirected(r.kind) ? `${r.kind} of` : r.kind ?? r.type),
      h("span", { class: "kg-seasons" }, seasonRange(r.seasons)),
    ),
    r.description ? h("div", { class: "kg-desc" }, r.description) : null,
    evidenceNode(r),
  );
}

/** A tie that is not in the graph as a relationship but follows from ones that are. */
function inferredRow(i: InferredHit): HTMLElement {
  const mine = { nodes: new Set([i.self.id, i.other.id]), edges: new Set(i.via) };
  return h("li", {
      class: "kg-row kg-inferred", tabIndex: 0,
      onmouseenter: () => ((focus = mine), paint()),
      onmouseleave: () => ((focus = undefined), paint()),
      onclick: () => {
        cancelFit();
        zoomTo(mine.nodes);
      },
    },
    h("div", { class: "kg-row-head" },
      // "Sophie Bremmer · Julie Mayer's grandparent": which of the two is which.
      h("span", { class: "kg-names" }, i.other.name),
      h("span", { class: "kg-badge kg-type-family" }, `${i.self.name}’s ${i.label}`),
      h("span", { class: "kg-badge kg-badge-inferred", title: "Not recorded as a relationship of its own: it follows from the relationships below" }, "inferred"),
      i.seasons ? h("span", { class: "kg-seasons" }, seasonRange(i.seasons)) : null,
    ),
    h("div", { class: "kg-desc" }, i.basis),
  );
}

// ---- follow_relationships: who is reached, from whom, and by what ----

/** Rows of people in one answer; the rest are counted. */
const REACHED_ROWS = 60;

function followRows(res: Result): Child[] {
  const groups = res.groups ?? [];
  if (!groups.length && !res.tally?.length) return [];
  const rels = new Map(res.relationships.map((r) => [r.id, r]));
  const names = new Map<string, string>();
  for (const r of res.relationships) names.set(r.source.id, r.source.name).set(r.target.id, r.target.name);

  /** What a path lights on the graph: its people and the relationships it goes by (for
   *  an inferred step, the recorded ones it follows from, and the people those pass). */
  const lit = (paths: { start: CharacterHit; path: Hop[] }[]) => {
    const nodes = new Set<string>();
    const edges = new Set<string>();
    for (const { start, path } of paths) {
      nodes.add(start.id);
      for (const hop of path) {
        nodes.add(hop.to);
        for (const id of hop.via) {
          edges.add(id);
          const r = rels.get(id);
          if (r) nodes.add(r.source.id).add(r.target.id);
        }
      }
    }
    return { nodes, edges };
  };
  const hover = (mine: { nodes: Set<string>; edges: Set<string> }) => ({
    tabIndex: 0,
    onmouseenter: () => ((focus = mine), paint()),
    onmouseleave: () => ((focus = undefined), paint()),
  });
  /** "Bree Van de Kamp · spouse · Rex Van de Kamp · killer · George Williams" */
  const pathLine = (start: CharacterHit, path: Hop[]) =>
    h("div", { class: "kg-path" },
      h("span", {}, start.name),
      ...path.flatMap((hop) => {
        const r = rels.get(hop.via[0] ?? "");
        return [
          h("span", { class: `kg-badge ${hop.inferred ? "kg-badge-inferred" : `kg-type-${r?.type ?? ""}`}`, title: hop.inferred ? "Not recorded as a relationship of its own: it follows from recorded ones" : r?.description }, hop.inferred ? `${hop.inferred}, inferred` : r?.kind ?? r?.type ?? "?"),
          h("span", {}, names.get(hop.to) ?? hop.to),
        ];
      }),
    );
  /** One person reached, with the paths that reach them. */
  const reachedRow = (p: Reached, paths: { start: CharacterHit; path: Hop[] }[]) => {
    const mine = lit(paths);
    const last = paths[0]?.path.at(-1);
    return h("li", {
        class: "kg-row kg-reached", ...hover(mine),
        onclick: () => {
          cancelFit();
          zoomTo(mine.nodes);
          // The last step is the one that makes this person part of the answer.
          if (paths.length === 1 && last && !last.inferred && last.via[0]) window.dhGraph?.evidence?.showRelationship(last.via[0]);
        },
      },
      h("div", { class: "kg-row-head" },
        h("span", { class: "kg-names" }, p.character.name),
        h("span", { class: "kg-seasons" }, seasonRange(p.character.seasons)),
      ),
      ...paths.map((x) => pathLine(x.start, x.path)),
    );
  };

  let room = REACHED_ROWS;
  const take = <T,>(xs: T[]): T[] => {
    const some = xs.slice(0, Math.max(0, room));
    room -= some.length;
    return some;
  };
  const rest = (n: number) => (n > 0 ? h("div", { class: "kg-subhead" }, `… and ${n} more`) : null);

  if (res.show === "common") {
    const shared = groups[0]?.people ?? [];
    const shown = take(shared);
    return [
      h("ul", { class: "kg-rows" }, ...shown.map((p) => reachedRow(p, groups.flatMap((g) => {
        const q = g.people.find((x) => x.character.id === p.character.id);
        return q ? [{ start: g.start, path: q.path }] : [];
      })))),
      rest(shared.length - shown.length),
    ];
  }

  if (res.tally) {
    // A count or a ranking: one row each, in order, with the people counted.
    const reached = new Map(groups.map((g) => [g.start.id, g]));
    const shown = take(res.tally);
    return [
      h("ol", { class: "kg-rows kg-tally" }, ...shown.map((t) => {
        const g = reached.get(t.character.id);
        const mine = g ? lit(g.people.map((p) => ({ start: g.start, path: p.path }))) : { nodes: new Set([t.character.id]), edges: new Set<string>() };
        const who = g?.people.map((p) => p.character.name) ?? [];
        return h("li", { class: "kg-row", ...hover(mine), onclick: () => (cancelFit(), zoomTo(mine.nodes)) },
          h("div", { class: "kg-row-head" },
            h("span", { class: "kg-names" }, t.character.name),
            h("span", { class: "kg-tally-count" }, String(t.count)),
          ),
          who.length ? h("div", { class: "kg-desc" }, who.length > 8 ? `${who.slice(0, 8).join(", ")} and ${who.length - 8} more` : who.join(", ")) : null,
        );
      })),
      rest(res.tally.length - shown.length),
    ];
  }

  const out: Child[] = [];
  let left = 0;
  for (const g of groups) {
    const shown = take(g.people);
    left += g.people.length - shown.length;
    if (!shown.length) continue;
    if (groups.length > 1) out.push(h("div", { class: "kg-subhead" }, `From ${g.start.name} · ${g.people.length}`));
    out.push(h("ul", { class: "kg-rows" }, ...shown.map((p) => reachedRow(p, [{ start: g.start, path: p.path }]))));
  }
  out.push(rest(left));
  return out;
}

function characterChip(c: Result["characters"][number]): HTMLElement {
  const mine = { nodes: new Set([c.id]), edges: new Set<string>() };
  return h("button", {
      class: "kg-chip", title: `${c.group} · ${seasonRange(c.seasons)}`,
      onmouseenter: () => ((focus = mine), paint()),
      onmouseleave: () => ((focus = undefined), paint()),
      onclick: () => {
        input.value = c.name;
        void ask(c.name);
      },
    }, c.name);
}

const SHOWS = ["list", "count", "rank", "common", "none"];
/** What an empty field of the form means. */
const PLACEHOLDERS: Record<string, string> = { limit: "usual", start: "everyone", steps: "none" };

/** The tool call as a form: change the tool or any argument and it runs again. */
function callForm(index: number, a: Answer): HTMLElement {
  const tool = TOOLS.find((t) => t.name === a.call.name) ?? TOOLS[0]!;
  const read = (form: HTMLFormElement, toolName: string): ToolCall => {
    const def = TOOLS.find((t) => t.name === toolName)!;
    const args: Record<string, unknown> = {};
    for (const [name, p] of Object.entries(def.parameters.properties)) {
      const v = (form.elements.namedItem(name) as HTMLInputElement | null)?.value.trim();
      if (v) args[name] = typeOf(p) === "integer" ? Number(v) : v;
    }
    return { name: toolName, arguments: args };
  };
  // Outside Needle an argument may take more than its narrow form: a season, a range.
  const typeOf = (p: { type: string; wide?: { type: string } }) => p.wide?.type ?? p.type;
  const form = h("form", {
    class: "kg-call",
    onsubmit: (e: Event) => {
      e.preventDefault();
      rerun(index, read(form, tool.name));
    },
  });
  form.append(
    h("select", {
        name: "__tool", title: "Which lookup to run",
        onchange: (e: Event) => {
          // Carry over what still fits: the names, the kind and the seasons.
          const next = TOOLS.find((t) => t.name === (e.target as HTMLSelectElement).value)!;
          const old = read(form, tool.name).arguments;
          const started = typeof old.start === "string" && !old.group ? old.start.split(/\s*,\s*/) : [];
          const names = [old.character, old.first, old.second, ...started].filter(Boolean) as string[];
          const args: Record<string, unknown> = {};
          for (const name of Object.keys(next.parameters.properties)) {
            if (name === "character" || name === "first") args[name] = names[0];
            else if (name === "second") args[name] = names[1];
            else if (name === "start") args[name] = names.join(", ") || old.group;
            else if (name === "steps") args[name] = old.kind;
            else if (name === "kind") args[name] = old.kind ?? (typeof old.steps === "string" ? old.steps.split(/\s*>\s*/)[0] : undefined);
            else if (name === "season" || name === "seasons") args[name] = old.season ?? old.seasons;
            else if (old[name] !== undefined) args[name] = old[name];
          }
          for (const name of Object.keys(args)) if (args[name] === undefined) delete args[name];
          rerun(index, { name: next.name, arguments: args });
        },
      },
      ...TOOLS.map((t) => h("option", { value: t.name, selected: t.name === tool.name }, t.name.replace(/_/g, " "))),
    ),
  );
  for (const [name, p] of Object.entries(tool.parameters.properties)) {
    const understood = a.result.understood[name];
    const given = a.call.arguments[name];
    const value = String(understood ?? given ?? "");
    const title = given !== undefined && understood !== undefined && String(given) !== String(understood) ? `You said “${given}”` : p.description;
    if (name === "show") {
      // One of five ways to show the result: a choice, and it runs when changed.
      form.append(
        h("label", {},
          h("span", {}, name),
          h("select", { name, title, onchange: () => rerun(index, read(form, tool.name)) },
            ...SHOWS.map((s) => h("option", { value: s, selected: s === (value || "list") }, s)),
          ),
        ),
      );
      continue;
    }
    const numeric = typeOf(p) === "integer";
    form.append(
      h("label", {},
        h("span", {}, name),
        h("input", {
          name, value,
          placeholder: tool.parameters.required?.includes(name) ? "required" : PLACEHOLDERS[name] ?? "any",
          type: numeric ? "number" : "text", min: p.minimum, max: p.maximum,
          size: numeric ? 3 : name === "steps" ? Math.max(14, Math.min(34, value.length)) : name === "seasons" || name === "season" || name === "limit" ? 5 : 14,
          title,
        }),
      ),
    );
  }
  form.append(h("button", { type: "submit", class: "kg-go", title: "Run this lookup" }, "↻"));
  return form;
}

function sourceLine(): HTMLElement {
  const took = (ms: number | undefined) => (ms === undefined ? "" : ` (${(ms / 1000).toFixed(1)} s)`);
  // Two readings: say whose is shown, why it came first, and offer the other.
  if (other) {
    const [mine, theirs] = source.via === "model" ? ["the on-device model's", "the lookup rules'"] : ["the lookup rules'", "the on-device model's"];
    const first = other.first === source.via;
    return h("div", { class: `kg-source${source.via === "model" ? " kg-source-model" : ""}` },
      `The lookup rules and the on-device model read this differently${took(other.ms)}. This is ${mine} reading${first ? "" : ", not the one shown first"}. ${first && source.via === "model" && other.why ? `${other.why} ` : ""}`,
      h("button", { type: "button", class: "kg-switch", onclick: switchReading, title: "Show the other reading of your question" }, `Show ${theirs} reading`),
    );
  }
  if (source.via === "model") return h("div", { class: "kg-source kg-source-model" }, `The lookup rules had no answer for this. This one is the on-device model's reading of your question${took(source.ms)}.`);
  const model = source.model === "reading" ? " The on-device model is reading it too…"
    : source.model === "same" ? ` The on-device model read it the same way${took(source.ms)}.`
    : source.model === "none" ? ` The on-device model had no answer for this${took(source.ms)}.`
    : "";
  return h("div", { class: "kg-source" }, `Matched by name and keyword.${model}`);
}

/** Say again whose reading this is, leaving the answer below as it stands. */
function refreshSource() {
  answersBox.querySelector(".kg-source")?.replaceWith(sourceLine());
}

function renderAnswers(message?: string) {
  if (message) return answersBox.replaceChildren(h("div", { class: "kg-empty" }, message));
  if (!answers.length) return answersBox.replaceChildren();
  answersBox.replaceChildren(
    h("div", { class: "kg-answers-head" }, sourceLine(), h("button", { class: "kg-clear", onclick: clearAll, title: "Clear the result and restore the filters" }, "Clear ✕")),
    ...answers.map((a, i) => {
      const res = a.result;
      const follows = res.tool === "follow_relationships";
      const list = res.tool === "list_characters" || (!res.relationships.length && !res.inferred?.length);
      // A search shows its best matches and says how many there are, and a ranking its
      // first ten; this asks for the rest.
      const more = res.total !== undefined && res.total > (follows ? res.tally?.length ?? 0 : res.relationships.length);
      const rows = res.relationships.length ? h("ul", { class: "kg-rows" }, ...res.relationships.map(relationshipRow)) : null;
      return h("section", { class: "kg-answer" },
        h("div", { class: "kg-understood" }, h("span", { class: "kg-label" }, "Understood as"), callForm(i, a)),
        // Caveats come before the count they qualify: "49 characters" reads as an answer
        // to the question unless the reader has already seen that a filter was dropped.
        ...res.notes.map((n) => h("div", { class: "kg-note" }, n)),
        h("div", { class: `kg-summary${res.ok ? "" : " kg-miss"}` }, more ? res.summary.replace(/ Give a limit of \d+ to see them all\.$/, "") : res.summary),
        more ? h("button", { type: "button", class: "kg-more", title: "The rest match less well and are listed after these", onclick: () => rerun(i, { name: a.call.name, arguments: { ...a.call.arguments, limit: res.total } }) }, `Show all ${res.total}`) : null,
        list && res.characters.length ? h("div", { class: "kg-chips" }, ...res.characters.map(characterChip)) : null,
        ...(follows ? followRows(res) : []),
        // The people are the answer to a chain; the records they were reached by, each
        // with its evidence, follow, folded away when there are many.
        follows && rows
          ? h("details", { class: "kg-paths", open: res.relationships.length <= 4 }, h("summary", {}, `The ${res.relationships.length === 1 ? "relationship" : `${res.relationships.length} relationships`} on ${res.relationships.length === 1 ? "this path" : "these paths"}, with evidence`), rows)
          : rows,
        res.related?.length ? h("div", { class: "kg-subhead" }, "Recorded as another kind, but described in those terms") : null,
        res.related?.length ? h("ul", { class: "kg-rows" }, ...res.related.map(relationshipRow)) : null,
        res.inferred?.length ? h("ul", { class: "kg-rows" }, ...res.inferred.map(inferredRow)) : null,
        res.support?.length ? h("div", { class: "kg-subhead" }, "The recorded relationships these follow from") : null,
        res.support?.length ? h("ul", { class: "kg-rows" }, ...res.support.map(relationshipRow)) : null,
      );
    }),
  );
  answersBox.scrollTop = 0;
}

function mount() {
  document.head.append(h("link", { rel: "stylesheet", href: `${url("ask.css")}?v=${__ASK_CSS_STAMP__}` }));
  const container = document.querySelector("#graph-container") ?? document.body;

  input = h("input", { type: "search", class: "kg-input", placeholder: "Ask about a character, two characters, or an event…", "aria-label": "Ask about the graph", autocomplete: "off" });
  askBtn = h("button", { type: "submit", class: "kg-ask-btn" }, "Ask");
  needleBox = h("div", { class: "kg-needle" });
  answersBox = h("div", { class: "kg-answers" });
  const body = h("div", { class: "kg-body" },
    h("div", { class: "kg-examples" }, ...EXAMPLES.map((q) => h("button", { type: "button", onclick: () => ((input.value = q), void ask(q)) }, q))),
    needleBox,
    answersBox,
  );
  root = h("div", { id: "kg-ask" },
    h("form", { class: "kg-bar", onsubmit: (e: Event) => (e.preventDefault(), void ask(input.value)) },
      input,
      askBtn,
      h("button", {
        type: "button", class: "kg-collapse", title: "Hide or show the panel",
        onclick: (e: Event) => {
          const collapsed = root.classList.toggle("kg-collapsed");
          (e.target as HTMLElement).textContent = collapsed ? "▾" : "▴";
        },
      }, "▴"),
    ),
    body,
  );
  container.append(root);
  renderNeedle();

  // D3 re-creates nodes and links whenever a filter changes; keep them painted.
  const svg = svgEl();
  if (svg) {
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => ((queued = false), paint()));
    }).observe(svg, { childList: true, subtree: true });
    // A manual pan or zoom means the visitor has taken over framing.
    svg.addEventListener("wheel", cancelFit, { passive: true });
    svg.addEventListener("pointerdown", cancelFit);
  }
  if (localStorage.getItem("kg-needle")) startNeedle();
}

async function main() {
  const res = await fetch(url("../data/graph.json"));
  if (!res.ok) throw new Error(`HTTP ${res.status} loading data/graph.json`);
  kg = buildGraph(await res.json());
  mount();
}

main().catch((err) => console.error("Ask panel could not start:", err));
