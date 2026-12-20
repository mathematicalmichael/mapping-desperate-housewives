// The "Ask" panel on the graph page. A typed question becomes a tool call (by lookup
// rules, or by the Needle model when the visitor switches it on); the call is shown as an
// editable form; its result is listed with evidence and lit up on the graph.
//
// Built to web/ask.js. Hooks into index.html through window.dhGraph (filter state and a
// refresh function) and otherwise only reads the DOM that D3 produced.

import { buildGraph, callTool, isDirected, routeByRules, routeWithModel, seasonRange, TOOLS } from "../core/index.ts";
import type { Evidence, InferredHit, KnowledgeGraph, RelationshipHit, Result, ToolCall } from "../core/index.ts";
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

const EXAMPLES = ["Who is Orson?", "Who did Gaby have an affair with in season 1?", "What happened between Susan and Edie?", "Villains of season 6", "All the affairs", "blackmail"];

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
type Source = { via: "rules" } | { via: "needle"; response: NeedleResponse; ms: number; agreed: boolean; fellBack?: string };

let kg: KnowledgeGraph;
let answers: Answer[] = [];
let source: Source = { via: "rules" };
let savedFilters: { seasons: number[]; nodeTypes: string[]; edgeTypes: string[] } | undefined;

// ---- graph highlighting ----

const svgEl = () => document.querySelector<SVGSVGElement>("#network");
const idOf = (el: Element) => (el as any).__data__?.id as string | undefined;

let hitNodes = new Set<string>();
let hitEdges = new Set<string>();
let focus: { nodes: Set<string>; edges: Set<string> } | undefined;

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
  }
  for (const el of svg.querySelectorAll(".link-group")) {
    const id = idOf(el);
    el.classList.toggle("kg-hit", on && !!id && hitEdges.has(id));
    el.classList.toggle("kg-focus", !!focus && !!id && focus.edges.has(id));
  }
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
  const { selectedSeasons, selectedNodeTypes, selectedEdgeTypes } = hook.state;

  // Each hit needs one selected season out of a set: an edge, one it is active in; a
  // character, one they appear in.
  const needs: number[][] = [];
  for (const res of results) {
    const asked = typeof res.understood.season === "number" ? res.understood.season : undefined;
    for (const r of res.relationships) {
      selectedEdgeTypes.add(r.type);
      selectedNodeTypes.add(r.source.group).add(r.target.group);
      needs.push(asked !== undefined ? [asked] : r.seasons, r.source.seasons, r.target.seasons);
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
      needs.push(asked !== undefined ? [asked] : r.seasons, r.source.seasons, r.target.seasons);
    }
    for (const c of res.characters) {
      selectedNodeTypes.add(c.group);
      needs.push(asked !== undefined && c.seasons.includes(asked) ? [asked] : c.seasons);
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
  focus = undefined;
  if (!hitNodes.size) return paint();
  const redrawn = reveal(results);
  paint();
  fitSoon(redrawn);
}

function clearAll() {
  answers = [];
  hitNodes = new Set();
  hitEdges = new Set();
  focus = undefined;
  cancelFit();
  restoreFilters();
  paint();
  renderAnswers();
  // Undo the framing as well.
  const svg = svgEl();
  if (svg && ourZoom) d3.select(svg).transition().duration(400).call(ourZoom.transform, d3.zoomIdentity);
}

// ---- Needle (optional, on-device) ----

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
      needleStatus = "Ready. Questions are read by the model in your browser.";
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
  worker.postMessage({ type: "load", vendorUrl: url("vendor/cactus/") } satisfies ToWorker);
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
  setBusy(true);
  try {
    let calls: ToolCall[] | undefined;
    source = { via: "rules" };
    if (needle === "ready") {
      try {
        const { response, ms } = await askNeedle(q);
        // The lookup rules read the question too; the model's reading is used where it
        // tells them something they cannot see (see core/router.ts).
        const routed = routeWithModel(kg, q, response.function_calls, response.suppressed_calls);
        source = { via: "needle", response, ms, agreed: routed.via === "both", ...(routed.via === "rules" ? { fellBack: routed.doubt ?? "it was unsure" } : {}) };
        calls = routed.calls;
      } catch (err) {
        source = { via: "rules" };
        console.warn("Needle failed, using lookup rules:", err);
      }
    }
    answers = run(calls ?? routeByRules(kg, q));
    if (!answers.length) {
      answers = [];
      renderAnswers(`Nothing to look up in “${q}”. Try a character's name, two names, or a topic such as “blackmail”.`);
      highlight([]);
      return;
    }
    renderAnswers();
    highlight(answers.map((a) => a.result));
  } finally {
    setBusy(false);
  }
}

/** Re-run one answer after its form was edited. */
function rerun(index: number, call: ToolCall) {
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
      h("span", {}, "Understand questions with an on-device AI model"),
    ),
    h("div", { class: `kg-needle-status kg-${needle}` },
      needle === "off"
        ? "Off: questions are matched by name and keyword. Switching on downloads Needle 3 (37 MB, once) and runs it in this browser; nothing you type leaves your machine."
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

/** The tool call as a form: change the tool or any argument and it runs again. */
function callForm(index: number, a: Answer): HTMLElement {
  const tool = TOOLS.find((t) => t.name === a.call.name) ?? TOOLS[0]!;
  const read = (form: HTMLFormElement, toolName: string): ToolCall => {
    const def = TOOLS.find((t) => t.name === toolName)!;
    const args: Record<string, unknown> = {};
    for (const [name, p] of Object.entries(def.parameters.properties)) {
      const v = (form.elements.namedItem(name) as HTMLInputElement | null)?.value.trim();
      if (v) args[name] = p.type === "integer" ? Number(v) : v;
    }
    return { name: toolName, arguments: args };
  };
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
          // Carry over what still fits: the first name, and the season.
          const next = TOOLS.find((t) => t.name === (e.target as HTMLSelectElement).value)!;
          const old = read(form, tool.name).arguments;
          const names = [old.character, old.first, old.second].filter(Boolean) as string[];
          const args: Record<string, unknown> = {};
          for (const name of Object.keys(next.parameters.properties)) {
            if (name === "character" || name === "first") args[name] = names[0];
            else if (name === "second") args[name] = names[1];
            else if (old[name] !== undefined) args[name] = old[name];
          }
          rerun(index, { name: next.name, arguments: args });
        },
      },
      ...TOOLS.map((t) => h("option", { value: t.name, selected: t.name === tool.name }, t.name.replace(/_/g, " "))),
    ),
  );
  for (const [name, p] of Object.entries(tool.parameters.properties)) {
    const understood = a.result.understood[name];
    const given = a.call.arguments[name];
    form.append(
      h("label", {},
        h("span", {}, name),
        h("input", {
          name, value: String(understood ?? given ?? ""),
          placeholder: tool.parameters.required?.includes(name) ? "required" : name === "limit" ? "best" : "any",
          type: p.type === "integer" ? "number" : "text", min: p.minimum, max: p.maximum,
          size: p.type === "integer" ? 3 : 14,
          title: given !== undefined && understood !== undefined && String(given) !== String(understood) ? `You said “${given}”` : p.description,
        }),
      ),
    );
  }
  form.append(h("button", { type: "submit", class: "kg-go", title: "Run this lookup" }, "↻"));
  return form;
}

function sourceLine(): HTMLElement {
  if (source.via === "rules") return h("div", { class: "kg-source" }, "Matched by name and keyword.");
  const r = source.response;
  const conf = typeof r.confidence === "number" ? ` · confidence ${r.confidence.toFixed(2)}` : "";
  const took = `${(source.ms / 1000).toFixed(1)} s${conf}`;
  return h("div", { class: "kg-source" },
    source.fellBack ? `Needle's reading was set aside (${source.fellBack}), so this was matched by name and keyword.`
      : source.agreed ? `Needle 3 and the name-and-keyword match read it the same way (${took}).`
      : `Read by Needle 3 in ${took}; matching by name and keyword alone would have read it differently.`,
    r.reasoning && !source.fellBack ? h("span", { class: "kg-reasoning", title: "The model's own account of where each argument came from" }, ` ${r.reasoning}`) : null,
  );
}

function renderAnswers(message?: string) {
  if (message) return answersBox.replaceChildren(h("div", { class: "kg-empty" }, message));
  if (!answers.length) return answersBox.replaceChildren();
  answersBox.replaceChildren(
    h("div", { class: "kg-answers-head" }, sourceLine(), h("button", { class: "kg-clear", onclick: clearAll, title: "Clear the result and restore the filters" }, "Clear ✕")),
    ...answers.map((a, i) => {
      const res = a.result;
      const list = res.tool === "list_characters" || (!res.relationships.length && !res.inferred?.length);
      // A search shows its best matches and says how many there are; this asks for the rest.
      const more = res.total !== undefined && res.total > res.relationships.length;
      return h("section", { class: "kg-answer" },
        h("div", { class: "kg-understood" }, h("span", { class: "kg-label" }, "Understood as"), callForm(i, a)),
        // Caveats come before the count they qualify: "49 characters" reads as an answer
        // to the question unless the reader has already seen that a filter was dropped.
        ...res.notes.map((n) => h("div", { class: "kg-note" }, n)),
        h("div", { class: `kg-summary${res.ok ? "" : " kg-miss"}` }, more ? res.summary.replace(/ Give a limit of \d+ to see them all\.$/, "") : res.summary),
        more ? h("button", { type: "button", class: "kg-more", title: "The rest match less well and are listed after these", onclick: () => rerun(i, { name: a.call.name, arguments: { ...a.call.arguments, limit: res.total } }) }, `Show all ${res.total}`) : null,
        list && res.characters.length ? h("div", { class: "kg-chips" }, ...res.characters.map(characterChip)) : null,
        res.relationships.length ? h("ul", { class: "kg-rows" }, ...res.relationships.map(relationshipRow)) : null,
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
  document.head.append(h("link", { rel: "stylesheet", href: url("ask.css") }));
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
