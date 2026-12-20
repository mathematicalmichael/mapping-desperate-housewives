// Evidence panel: click a character or a relationship in the graph to see what
// the claim rests on. Each piece of evidence names an episode, quotes one of
// the sources word for word and links to the exact revision it was taken from.
//
// The panel reads the optional fields of data/graph.json (evidence, status,
// kind, aliases) and degrades to a plain summary when a record has none.

const EPISODES_URL = "data/corpus/episodes.json";

const STATUS_LABEL = {
  verified: "Verified",
  partial: "Partly verified",
  unverified: "Unverified",
};
const SOURCE_LABEL = {
  wikipedia: "Wikipedia",
  "wikipedia-article": "Wikipedia (episode article)",
  fandom: "Desperate Housewives Wiki",
};
// Kinds that read source -> target; every other relationship is mutual.
const DIRECTED_KINDS = {
  parent: (source, target) => `${source} is the parent of ${target}.`,
  employer: (source, target) => `${source} employs ${target}.`,
  killer: (source, target) => `${source} killed ${target}.`,
};

let episodesPromise = null;
function loadEpisodes() {
  if (!episodesPromise) {
    episodesPromise = fetch(EPISODES_URL)
      .then((response) => (response.ok ? response.json() : { episodes: [] }))
      .then((index) => new Map(index.episodes.map((e) => [e.id, e])))
      .catch(() => new Map());
  }
  return episodesPromise;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function seasonOf(episodeId) {
  return parseInt(episodeId.slice(1, 3), 10);
}

export function createEvidencePanel({ container, characters, relationships, selectedSeasons }) {
  const characterById = new Map(characters.map((c) => [c.id, c]));
  const relationshipById = new Map(relationships.map((r) => [r.id, r]));

  const panel = el("aside", "evidence-panel");
  panel.hidden = true;
  container.appendChild(panel);

  function close() {
    panel.hidden = true;
    panel.replaceChildren();
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });

  function header(title) {
    const head = el("div", "evidence-head");
    head.appendChild(el("h3", null, title));
    const button = el("button", "evidence-close", "×");
    button.setAttribute("aria-label", "Close");
    button.addEventListener("click", close);
    head.appendChild(button);
    return head;
  }

  function chips(record, labels) {
    const row = el("div", "evidence-chips");
    labels.filter(Boolean).forEach((label) => row.appendChild(el("span", "chip", label)));
    if (record.status) {
      row.appendChild(el("span", `chip status-${record.status}`, STATUS_LABEL[record.status] || record.status));
    }
    return row;
  }

  // Seasons the record is placed in, marking the ones that have no evidence.
  function seasonsLine(record) {
    const evidenced = new Set((record.evidence || []).map((e) => seasonOf(e.episode)));
    const line = el("div", "evidence-seasons");
    line.appendChild(el("span", "label", "Seasons "));
    record.seasons.forEach((season) => {
      const known = !record.evidence || evidenced.has(season);
      const mark = el("span", known ? "season" : "season unverified", String(season));
      if (!known) mark.title = "No evidence found for this season";
      line.appendChild(mark);
    });
    return line;
  }

  function evidenceList(record, episodes) {
    const wrap = el("div", "evidence-list");
    if (!record.evidence) {
      wrap.appendChild(el("p", "empty", "This record has not been reviewed against the sources yet."));
      return wrap;
    }
    if (!record.evidence.length) {
      wrap.appendChild(el("p", "empty", "No supporting passage was found in the sources. Treat this as unverified."));
      return wrap;
    }
    const bySeason = new Map();
    record.evidence.forEach((item) => {
      const season = seasonOf(item.episode);
      if (!bySeason.has(season)) bySeason.set(season, []);
      bySeason.get(season).push(item);
    });
    const selected = selectedSeasons();
    [...bySeason.keys()].sort((a, b) => a - b).forEach((season) => {
      const group = el("details", "evidence-season");
      group.open = selected.has(season) || bySeason.size === 1;
      const items = bySeason.get(season);
      group.appendChild(el("summary", null, `Season ${season} · ${items.length} ${items.length === 1 ? "passage" : "passages"}`));
      items.forEach((item) => {
        const episode = episodes.get(item.episode);
        const card = el("div", "evidence-item");
        card.appendChild(el("div", "claim", item.claim));
        card.appendChild(el("blockquote", null, item.quote));
        const cite = el("div", "cite");
        const title = episode ? `${item.episode} “${episode.title}”` : item.episode;
        const source = episode && episode.sources[item.source];
        const where = `${SOURCE_LABEL[item.source] || item.source}, ${item.section}`;
        cite.appendChild(el("span", null, `${title} · `));
        if (source) {
          const link = el("a", null, where);
          link.href = source.url;
          link.target = "_blank";
          link.rel = "noopener";
          cite.appendChild(link);
        } else {
          cite.appendChild(el("span", null, where));
        }
        card.appendChild(cite);
        group.appendChild(card);
      });
      wrap.appendChild(group);
    });
    return wrap;
  }

  function open(nodes) {
    panel.replaceChildren(...nodes);
    panel.hidden = false;
    panel.scrollTop = 0;
  }

  async function showRelationship(id) {
    const record = relationshipById.get(id);
    if (!record) return;
    const source = characterById.get(record.source);
    const target = characterById.get(record.target);
    const directed = DIRECTED_KINDS[record.kind];
    const title = directed
      ? `${source.name} → ${target.name}`
      : `${source.name} ↔ ${target.name}`;
    const nodes = [header(title)];
    if (directed) nodes.push(el("div", "evidence-direction", directed(source.name, target.name)));
    nodes.push(chips(record, [record.type, record.kind]));
    if (record.description) nodes.push(el("p", "description", record.description));
    nodes.push(seasonsLine(record));
    const episodes = await loadEpisodes();
    nodes.push(evidenceList(record, episodes));
    open(nodes);
  }

  async function showCharacter(id) {
    const record = characterById.get(id);
    if (!record) return;
    const nodes = [header(record.name)];
    nodes.push(chips(record, [record.group]));
    if (record.aliases && record.aliases.length) {
      nodes.push(el("p", "description", `Also known as ${record.aliases.join(", ")}.`));
    }
    nodes.push(seasonsLine(record));

    const selected = selectedSeasons();
    const ties = relationships.filter((r) =>
      (r.source === id || r.target === id) && r.seasons.some((s) => selected.has(s)));
    if (ties.length) {
      const list = el("div", "evidence-ties");
      list.appendChild(el("div", "label", "Relationships in the selected seasons"));
      ties.forEach((tie) => {
        const other = characterById.get(tie.source === id ? tie.target : tie.source);
        const row = el("button", "tie", `${other ? other.name : "?"} · ${tie.kind || tie.type}`);
        row.addEventListener("click", () => showRelationship(tie.id));
        list.appendChild(row);
      });
      nodes.push(list);
    }
    const episodes = await loadEpisodes();
    nodes.push(evidenceList(record, episodes));
    open(nodes);
  }

  return { showRelationship, showCharacter, close };
}
