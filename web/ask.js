// Generated from mcp/src by "make -C mcp build". Do not edit.
(() => {
  // ../data/schema.json
  var schema_default = {
    about: "The vocabulary of this graph: what data/graph.json may contain and the words people use for it. Read by data/graphdb.py (make check) and by the query core in mcp/. To use the code on another dataset, rewrite this file.",
    period: {
      name: "season",
      first: 1,
      last: 8
    },
    groups: {
      child: "child children kid kids teen teens teenager teenagers son sons daughter daughters",
      antagonist: "antagonist antagonists villain villains baddie baddies bad enemy enemies criminal criminals killer killers",
      spouse: "spouse spouses husband husbands wife wives partner partners",
      housewife: "housewife housewives main lead leads protagonist protagonists",
      neighbor: "neighbor neighbors neighbour neighbours resident residents",
      romance: "romance romances lover lovers boyfriend boyfriends girlfriend girlfriends",
      family: "family families relative relatives parent parents",
      employer: "employer employers boss bosses coworker coworkers colleague colleagues",
      outsider: "outsider outsiders other others",
      narrator: "narrator narrators"
    },
    types: [
      "family",
      "romantic",
      "neighbor",
      "antagonistic",
      "employment"
    ],
    kinds: {
      spouse: {
        type: "family"
      },
      "ex-spouse": {
        type: "family"
      },
      parent: {
        type: "family",
        directed: true,
        forward: "is a parent of",
        reverse: "is a child of"
      },
      sibling: {
        type: "family"
      },
      "in-law": {
        type: "family"
      },
      "other-family": {
        type: "family"
      },
      dating: {
        type: "romantic"
      },
      affair: {
        type: "romantic"
      },
      friend: {
        type: "neighbor"
      },
      neighbor: {
        type: "neighbor"
      },
      rival: {
        type: "antagonistic"
      },
      enemy: {
        type: "antagonistic"
      },
      killer: {
        type: "antagonistic",
        directed: true,
        forward: "killed",
        reverse: "was killed by"
      },
      employer: {
        type: "employment",
        directed: true,
        both_ways: true,
        forward: "employs",
        reverse: "works for"
      },
      coworker: {
        type: "employment"
      },
      professional: {
        type: "employment"
      }
    },
    terms: [
      {
        label: "family (spouse)",
        words: "married marry marriage husband wife wives spouse wed wedding",
        type: "family",
        kinds: [
          "spouse"
        ],
        pattern: "marri|husband|wife|spouse|\\bwed",
        mention: "\\b(re)?marr(y|ies|ied)\\b|\\bwedding|\\bweds?\\b"
      },
      {
        label: "family (ex-spouse)",
        words: "ex divorce divorced exhusband exwife former",
        type: "family",
        kinds: [
          "ex-spouse"
        ],
        pattern: "\\bex\\b|ex-|divorc|former",
        mention: "divorc|\\bex-(husband|wife|spouse)"
      },
      {
        label: "family (parent and child)",
        words: "parent mother father mom mum mommy dad daddy son daughter child children kid kids baby babies stepmother stepfather stepson stepdaughter adopted",
        type: "family",
        kinds: [
          "parent"
        ],
        pattern: "\\bparents?\\b|\\b(step)?(mother|father)\\b(?!-in-law)|\\bmom\\b|\\bdad\\b|\\b(step)?(son|daughter)\\b|child|adopt"
      },
      {
        label: "family (sibling)",
        words: "sibling siblings sister brother twin",
        type: "family",
        kinds: [
          "sibling"
        ],
        pattern: "sibling|sister|brother|twin",
        derive: "sibling"
      },
      {
        label: "family (in-law)",
        words: "inlaw inlaws",
        type: "family",
        kinds: [
          "in-law"
        ],
        pattern: "in-law",
        derive: "in-law"
      },
      {
        label: "family (grandparents)",
        words: "grandparent grandparents grandmother grandfather grandma grandpa granny granddad",
        type: "family",
        kinds: [
          "other-family"
        ],
        pattern: "\\bgrand|grand(mother|father|parent|son|daughter|child)",
        must: "grand",
        derive: "grandparent"
      },
      {
        label: "family (grandchildren)",
        words: "grandchild grandchildren grandson grandsons granddaughter granddaughters grandkid grandkids",
        type: "family",
        kinds: [
          "other-family"
        ],
        pattern: "\\bgrand|grand(mother|father|parent|son|daughter|child)",
        must: "grand",
        derive: "grandchild"
      },
      {
        label: "family (aunts, uncles and cousins)",
        words: "aunt aunts uncle uncles niece nieces nephew nephews cousin cousins",
        type: "family",
        kinds: [
          "other-family"
        ],
        pattern: "\\baunt|\\buncle|\\bniece|\\bnephew|\\bcousin",
        must: "\\baunt|\\buncle|\\bniece|\\bnephew|\\bcousin"
      },
      {
        label: "family",
        words: "family families relative relatives related relation relations",
        type: "family"
      },
      {
        label: "romantic (affair)",
        words: "affair affairs cheat cheated cheating mistress slept sleep sleeping fling hookup adultery",
        type: "romantic",
        kinds: [
          "affair"
        ],
        pattern: "affair|cheat|mistress|sle(ep|pt)|fling|adulter",
        mention: "\\baffair|\\bcheat|mistress|\\bsle(eps?|pt) with|\\bflings?\\b|adulter|unfaithful|infidel"
      },
      {
        label: "romantic (dating)",
        words: "date dated dating boyfriend girlfriend engaged fiance fiancee",
        type: "romantic",
        kinds: [
          "dating"
        ],
        pattern: "dat(e|ed|es|ing)\\b|boyfriend|girlfriend|engag|fianc",
        mention: "\\bdat(es|ed|ing)\\b|boyfriend|girlfriend|\\bengaged\\b|fianc"
      },
      {
        label: "romantic",
        words: "romantic romance romances love loved lover lovers crush kiss kissed interest interests",
        type: "romantic"
      },
      {
        label: "friends and neighbors (friend)",
        words: "friend friends friendship friendships ally allies",
        type: "neighbor",
        kinds: [
          "friend"
        ],
        pattern: "friend|ally|allies|confid"
      },
      {
        label: "friends and neighbors",
        words: "neighbor neighbors neighbour neighbours",
        type: "neighbor"
      },
      {
        label: "antagonistic (killer)",
        words: "kill killed killer kills murder murdered murderer murders victim victims",
        type: "antagonistic",
        kinds: [
          "killer"
        ],
        pattern: "kill|murder|strangl|shot|shoot|poison|stab|\\bdeath\\b|\\bdies\\b",
        mention: "\\bkill|\\bmurder|strangl|\\bshot\\b|\\bshoots?\\b|poison|\\bstab(s|bed)?\\b|\\bdeath\\b|\\bdies\\b|\\bdied\\b|suicide"
      },
      {
        label: "antagonistic",
        words: "enemy enemies rival rivals rivalry feud feuds nemesis antagonist antagonists antagonistic conflict conflicts hate hated hates fight fights fought villain villains blackmail blackmailed threat threatened",
        type: "antagonistic"
      },
      {
        label: "employment (employer)",
        words: "boss bosses employer employers employee employees employs employed hire hired hires staff",
        type: "employment",
        kinds: [
          "employer"
        ],
        pattern: "employ|boss|hire|work(s|ed|ing)? for|nanny|maid|gardener|assistant"
      },
      {
        label: "employment (coworker)",
        words: "coworker coworkers colleague colleagues business partner partners",
        type: "employment",
        kinds: [
          "coworker"
        ],
        pattern: "cowork|co-work|colleague|business|partner"
      },
      {
        label: "employment (professional)",
        words: "doctor doctors therapist lawyer attorney teacher detective patient client counselor",
        type: "employment",
        kinds: [
          "professional"
        ],
        pattern: "doctor|\\bdr\\b|therap|lawyer|attorney|teach|detective|patient|client|counsel"
      },
      {
        label: "employment",
        words: "work works worked working job jobs employment professional career",
        type: "employment"
      }
    ],
    roles: [
      {
        label: "father",
        words: "father dad daddy stepfather",
        kind: "parent",
        side: "target",
        pattern: "\\b(step)?father\\b(?!-in-law)|\\bdad\\b"
      },
      {
        label: "mother",
        words: "mother mom mum mommy stepmother",
        kind: "parent",
        side: "target",
        pattern: "\\b(step)?mother\\b(?!-in-law)|\\bmom\\b|\\bmum\\b"
      },
      {
        label: "parents",
        words: "parent parents",
        kind: "parent",
        side: "target"
      },
      {
        label: "son",
        words: "son sons stepson",
        kind: "parent",
        side: "source",
        pattern: "\\bsons?\\b"
      },
      {
        label: "daughter",
        words: "daughter daughters stepdaughter",
        kind: "parent",
        side: "source",
        pattern: "daughter"
      },
      {
        label: "children",
        words: "child children kid kids baby babies",
        kind: "parent",
        side: "source"
      },
      {
        label: "husband",
        words: "husband husbands",
        kind: "spouse",
        pattern: "husband"
      },
      {
        label: "wife",
        words: "wife wives",
        kind: "spouse",
        pattern: "\\bwife\\b|\\bwives\\b"
      },
      {
        label: "sister",
        words: "sister sisters",
        kind: "sibling",
        pattern: "sister"
      },
      {
        label: "brother",
        words: "brother brothers",
        kind: "sibling",
        pattern: "brother"
      },
      {
        label: "boss",
        words: "boss bosses employer employers",
        kind: "employer",
        side: "target"
      },
      {
        label: "employees",
        words: "employee employees staff",
        kind: "employer",
        side: "source"
      },
      {
        label: "victims",
        words: "victim victims",
        kind: "killer",
        side: "source"
      },
      {
        label: "killed by",
        words: "killer killers murderer murderers",
        kind: "killer",
        side: "target"
      }
    ],
    questions: {
      whole_kind: "affair affairs cheat cheated cheating fling flings marriage marriages married marry wedding weddings divorce divorces divorced dating dated romance romances romantic murder murders murdered murderer murderers kill killed killing killings victim victims sibling siblings friendship friendships friends rivalry rivalries rival rivals feud feuds family families relatives coworker coworkers colleague colleagues employee employees hired"
    },
    names: {
      titles: "mr mrs ms miss dr doctor detective det father sister reverend rev judge principal mama officer nurse aunt uncle",
      common_words: "art rose grace penny young stone hunter will may"
    },
    search: {
      synonyms: [
        "kill murder murdered strangle shot shoot death dead die died",
        "cheat affair lover",
        "marry wed wedding husband wife marriage",
        "divorce ex",
        "steal stole theft rob",
        "jail prison arrest",
        "baby pregnant pregnancy birth",
        "fire arson burn burned"
      ]
    }
  };

  // src/core/schema.ts
  var SCHEMA = schema_default;
  var PERIOD = SCHEMA.period;
  var TYPES = SCHEMA.types;
  var KIND_DEFS = SCHEMA.kinds;
  var DIRECTED_KINDS = Object.keys(SCHEMA.kinds).filter((k) => SCHEMA.kinds[k].directed);
  var pattern = (source) => source ? new RegExp(source, "i") : undefined;
  var wordList = (s) => s.split(/\s+/).filter(Boolean);

  // src/core/types.ts
  var REL_TYPES = TYPES;
  var isDirected = (kind) => !!kind && DIRECTED_KINDS.includes(kind);
  // src/core/load.ts
  var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
  var str = (v) => typeof v === "string" && v.trim() ? v.trim() : undefined;
  var strList = (v) => Array.isArray(v) ? v.map(str).filter((s) => !!s) : [];
  var seasons = (v) => Array.isArray(v) ? [...new Set(v.map(Number).filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b) : [];
  var pad = (n) => String(n).padStart(2, "0");
  function episodeId(v) {
    const s = str(v);
    if (!s)
      return;
    const m = /^s?(\d{1,2})\s*[ex]\s*(\d{1,2})$/i.exec(s);
    if (m)
      return `S${pad(Number(m[1]))}E${pad(Number(m[2]))}`;
    const season = /^s(\d{1,2})$/i.exec(s);
    return season ? `S${pad(Number(season[1]))}` : undefined;
  }
  function legacyCite(v) {
    const m = /^(\d+)\.(\d+)$/.exec(str(v) ?? "");
    if (!m)
      return [];
    const season = Number(m[1]);
    const rest = m[2];
    if (season === 0)
      return [];
    if (Number(rest) === 0)
      return [{ episode: `S${pad(season)}`, auto: true }];
    const eps = rest.length === 4 ? [rest.slice(0, 2), rest.slice(2)] : [rest];
    return eps.map((e) => ({ episode: `S${pad(season)}E${pad(Number(e))}`, auto: true }));
  }
  function evidenceList(rec) {
    const out = [];
    if (Array.isArray(rec.evidence)) {
      for (const e of rec.evidence) {
        if (!isObj(e))
          continue;
        const episode = episodeId(e.episode ?? e.episode_id ?? e.ep);
        if (!episode)
          continue;
        const ev = { episode };
        const source = str(e.source);
        const section = str(e.section);
        const quote = str(e.quote ?? e.text);
        const claim = str(e.claim);
        if (source)
          ev.source = source;
        if (section)
          ev.section = section;
        if (quote)
          ev.quote = quote;
        if (claim)
          ev.claim = claim;
        out.push(ev);
      }
    } else if (Array.isArray(rec.cite)) {
      for (const c of rec.cite)
        out.push(...legacyCite(c));
    }
    return out;
  }
  function statusOf(rec, evidence) {
    const s = str(rec.status)?.toLowerCase();
    if (s === "verified" || s === "partial" || s === "unverified")
      return s;
    return evidence.some((e) => !e.auto) ? "verified" : "unverified";
  }
  function buildGraph(raw, opts = {}) {
    const problems = [];
    const root = isObj(raw) ? raw : {};
    if (!Array.isArray(root.characters) || !Array.isArray(root.relationships)) {
      problems.push("graph has no characters or relationships array");
    }
    const characters = [];
    const byId = new Map;
    for (const c of Array.isArray(root.characters) ? root.characters : []) {
      const id = isObj(c) ? str(c.id) : undefined;
      if (!isObj(c) || !id) {
        problems.push("character without an id skipped");
        continue;
      }
      if (byId.has(id)) {
        problems.push(`duplicate character id skipped: ${id}`);
        continue;
      }
      const evidence = evidenceList(c);
      const ch = {
        id,
        name: str(c.name) ?? id,
        seasons: seasons(c.seasons),
        group: str(c.group) ?? "other",
        aliases: strList(c.aliases),
        evidence
      };
      if (str(c.status) || evidence.length)
        ch.status = statusOf(c, evidence);
      characters.push(ch);
      byId.set(id, ch);
    }
    const relationships = [];
    const relById = new Map;
    const edgesOf = new Map(characters.map((c) => [c.id, []]));
    for (const r of Array.isArray(root.relationships) ? root.relationships : []) {
      const id = isObj(r) ? str(r.id) : undefined;
      if (!isObj(r) || !id) {
        problems.push("relationship without an id skipped");
        continue;
      }
      const source = str(r.source);
      const target = str(r.target);
      if (!source || !target || !byId.has(source) || !byId.has(target)) {
        problems.push(`${id}: unknown source or target, skipped`);
        continue;
      }
      if (relById.has(id)) {
        problems.push(`duplicate relationship id skipped: ${id}`);
        continue;
      }
      const evidence = evidenceList(r);
      const rel = {
        id,
        source,
        target,
        type: str(r.type) ?? "neighbor",
        seasons: seasons(r.seasons),
        description: str(r.description) ?? "",
        evidence,
        status: statusOf(r, evidence)
      };
      const kind = str(r.kind)?.toLowerCase();
      if (kind)
        rel.kind = kind;
      relationships.push(rel);
      relById.set(id, rel);
      edgesOf.get(source).push(rel);
      if (target !== source)
        edgesOf.get(target).push(rel);
    }
    const episodes = new Map;
    const epList = Array.isArray(opts.episodes) ? opts.episodes : isObj(opts.episodes) ? opts.episodes.episodes : undefined;
    for (const e of Array.isArray(epList) ? epList : []) {
      if (!isObj(e))
        continue;
      const id = episodeId(e.id);
      if (!id)
        continue;
      const ep = { id, season: Number(e.season), episode: Number(e.episode ?? e.number), title: str(e.title) ?? id };
      const airDate = str(e.air_date);
      if (airDate)
        ep.airDate = airDate;
      episodes.set(id, ep);
    }
    return { characters, relationships, byId, relById, edgesOf, episodes, problems };
  }
  var degree = (kg, id) => kg.edgesOf.get(id)?.length ?? 0;
  // src/core/names.ts
  var TITLES = new Set(wordList(SCHEMA.names.titles));
  function norm(s) {
    return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]s\b/g, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  var untitled = (tokens) => {
    let i = 0;
    while (i < tokens.length && TITLES.has(tokens[i]))
      i++;
    return tokens.slice(i);
  };
  var indexes = new WeakMap;
  function buildIndex(kg) {
    const keys = new Map;
    const tokens = new Map;
    const add = (key, character, weight) => {
      if (!key)
        return;
      const list = keys.get(key) ?? [];
      const prior = list.find((e) => e.character === character);
      if (prior)
        prior.weight = Math.max(prior.weight, weight);
      else
        list.push({ character, weight });
      keys.set(key, list);
    };
    const tokenOwners = new Map;
    for (const c of kg.characters)
      for (const t of new Set(untitled(norm(c.name).split(" "))))
        tokenOwners.set(t, (tokenOwners.get(t) ?? 0) + 1);
    for (const c of kg.characters) {
      const mine = new Set;
      const names = [c.name, ...c.aliases];
      names.forEach((name, i) => {
        const base = i === 0 ? 1 : 0.96;
        const full = norm(name).split(" ").filter(Boolean);
        const bare = untitled(full);
        full.forEach((t) => mine.add(t));
        add(full.join(" "), c, base);
        add(bare.join(" "), c, base - 0.02);
        for (let n = 1;n < bare.length; n++) {
          add(bare.slice(0, n).join(" "), c, base - 0.1);
          add(bare.slice(n).join(" "), c, base - (n === bare.length - 1 && bare.length > 2 ? 0.25 : 0.2));
        }
        for (const t of bare.slice(1, -1))
          add(t, c, base - 0.3);
      });
      add(norm(c.id), c, (tokenOwners.get(c.id) ?? 0) > 1 ? 0.9 : 1);
      tokens.set(c.id, mine);
    }
    return { keys, tokens };
  }
  function nameIndex(kg) {
    let idx = indexes.get(kg);
    if (!idx)
      indexes.set(kg, idx = buildIndex(kg));
    return idx;
  }
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max)
      return max + 1;
    let prev2 = [];
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1;i <= a.length; i++) {
      const cur = [i];
      let best = i;
      for (let j = 1;j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v;
        best = Math.min(best, v);
      }
      if (best > max)
        return max + 1;
      prev2 = prev;
      prev = cur;
    }
    return prev[b.length];
  }
  function isNameWord(kg, word) {
    const w = norm(word);
    for (const set of nameIndex(kg).tokens.values())
      if (set.has(w))
        return true;
    return false;
  }
  function rank(kg, found) {
    const ranked = [...found.entries()].sort((a, b) => b[1] - a[1] || degree(kg, b[0].id) - degree(kg, a[0].id));
    const top = ranked[0];
    if (!top)
      return null;
    return {
      character: top[0],
      score: top[1],
      alternatives: ranked.slice(1).filter(([, w]) => w >= top[1] - 0.25).slice(0, 5).map(([c]) => c)
    };
  }
  function resolveName(kg, query) {
    const idx = nameIndex(kg);
    const q = norm(query);
    if (!q)
      return null;
    const qTokens = q.split(" ");
    const bare = untitled(qTokens).join(" ") || q;
    const found = new Map;
    const offer = (c, w) => found.set(c, Math.max(found.get(c) ?? 0, w));
    for (const e of idx.keys.get(q) ?? [])
      offer(e.character, e.weight);
    if (bare !== q)
      for (const e of idx.keys.get(bare) ?? [])
        offer(e.character, e.weight * 0.98);
    if (found.size)
      return rank(kg, found);
    for (const c of kg.characters) {
      const have = idx.tokens.get(c.id);
      if (qTokens.every((t) => have.has(t)))
        offer(c, 0.72);
      else if (bare.split(" ").every((t) => have.has(t)))
        offer(c, 0.68);
    }
    if (found.size)
      return rank(kg, found);
    const max = bare.length >= 8 ? 2 : bare.length >= 4 ? 1 : 0;
    for (const [key, entries] of idx.keys) {
      let w = 0;
      if (max > 0) {
        const d = editDistance(bare, key, max);
        if (d <= max)
          w = 0.66 - d * 0.06;
      }
      if (!w && bare.length >= 3 && !bare.includes(" ") && !key.includes(" ") && key.startsWith(bare))
        w = 0.5;
      if (w)
        for (const e of entries)
          offer(e.character, w * e.weight);
    }
    return rank(kg, found);
  }
  var COMMON_WORDS = new Set(wordList(SCHEMA.names.common_words));
  function findMentions(kg, text) {
    const idx = nameIndex(kg);
    const raw = text.split(/\s+/).filter(Boolean);
    const toks = raw.map((w) => norm(w));
    const used = new Array(toks.length).fill(false);
    const out = [];
    for (let len = Math.min(4, toks.length);len >= 1; len--) {
      for (let i = 0;i + len <= toks.length; i++) {
        if (used.slice(i, i + len).some(Boolean))
          continue;
        const span = toks.slice(i, i + len);
        if (span.some((t) => !t))
          continue;
        const key = span.join(" ");
        const bare = untitled(key.split(" ")).join(" ");
        if (!bare)
          continue;
        let entries = idx.keys.get(key) ?? (bare !== key ? idx.keys.get(bare) : undefined);
        let possessive = /['’]s?$/.test(raw[i + len - 1].replace(/[^\w'’]+$/, ""));
        if (!entries && key.length > 3 && key.endsWith("s")) {
          entries = idx.keys.get(key.slice(0, -1));
          possessive = true;
        }
        if (len === 1) {
          entries = entries?.filter((e) => e.weight >= 0.75);
          const capitalised = /^[A-Z]/.test(raw[i]) && i > 0;
          if (COMMON_WORDS.has(key) && !capitalised && toks.length > 1)
            continue;
        }
        if (!entries?.length)
          continue;
        const m = rank(kg, new Map(entries.map((e) => [e.character, e.weight])));
        if (!m)
          continue;
        for (let k = i;k < i + len; k++)
          used[k] = true;
        out.push({ character: m.character, alternatives: m.alternatives, start: i, end: i + len, text: raw.slice(i, i + len).join(" "), possessive });
      }
    }
    return out.sort((a, b) => a.start - b.start);
  }
  // src/core/kin.ts
  var edges = (kg, id) => kg.edgesOf.get(id) ?? [];
  var parentEdges = (kg, id) => edges(kg, id).filter((r) => r.kind === "parent" && r.target === id);
  var childEdges = (kg, id) => edges(kg, id).filter((r) => r.kind === "parent" && r.source === id);
  var spouseEdges = (kg, id) => edges(kg, id).filter((r) => r.kind === "spouse");
  var otherEnd = (r, id) => r.source === id ? r.target : r.source;
  var who = (kg, id) => kg.byId.get(id);
  function parentQualifier(r) {
    if (/\bstep-?\s?(mother|father|parent|son|daughter|child|mom|dad)/i.test(r.description))
      return "step";
    if (/adopt|foster|\braised\b/i.test(r.description))
      return "adoptive";
    if (/biological|birth (mother|father|parent)/i.test(r.description))
      return "biological";
    return "";
  }
  var asParent = (r) => {
    const q = parentQualifier(r);
    return q === "step" ? "step-parent" : q ? `${q} parent` : "parent";
  };
  var list = (xs) => xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
  function siblingTies(kg, id) {
    const me = who(kg, id);
    const stored = new Map;
    for (const r of edges(kg, id))
      if (r.kind === "sibling")
        stored.set(otherEnd(r, id), r);
    const shared = new Map;
    for (const mine of parentEdges(kg, id)) {
      for (const theirs of childEdges(kg, mine.source)) {
        if (theirs.target === id)
          continue;
        const pairs = shared.get(theirs.target) ?? [];
        pairs.push([mine, theirs]);
        shared.set(theirs.target, pairs);
      }
    }
    const derived = [];
    for (const [other, pairs] of shared) {
      if (stored.has(other))
        continue;
      const them = who(kg, other);
      const isStep = (r) => parentQualifier(r) === "step";
      const plain = pairs.filter(([mine, theirs]) => !isStep(mine) && !isStep(theirs));
      const step = plain.length === 0;
      const sharedPlain = new Set(plain.map(([mine]) => mine.source));
      const further = (child) => parentEdges(kg, child).some((p) => !isStep(p) && !sharedPlain.has(p.source));
      const half = plain.length === 1 && (pairs.some(([mine, theirs]) => isStep(mine) !== isStep(theirs)) || further(id) && further(other));
      const parents = pairs.map(([mine, theirs]) => {
        const p = who(kg, mine.source).name;
        const a = asParent(mine);
        const b = asParent(theirs);
        if (a === "parent" && b === "parent")
          return p;
        return a === b ? `${p} (${a} of both)` : `${p} (${a} of ${me.name}, ${b} of ${them.name})`;
      });
      derived.push({
        other,
        via: pairs.flat(),
        label: step ? "step-sibling" : half ? "half-sibling" : "sibling",
        basis: `${me.name} and ${them.name} have ${pairs.length === 1 ? "a parent" : `${pairs.length} parents`} in common on record: ${list(parents)}.`
      });
    }
    return { stored, derived };
  }
  function siblings(kg, self) {
    return siblingTies(kg, self.id).derived.map((t) => ({
      kin: "sibling",
      label: t.label,
      self,
      other: who(kg, t.other),
      via: t.via,
      basis: t.basis
    }));
  }
  function grand(kg, self, up) {
    const out = [];
    const near = up ? parentEdges(kg, self.id) : childEdges(kg, self.id);
    for (const first of near) {
      const middle = up ? first.source : first.target;
      for (const second of up ? parentEdges(kg, middle) : childEdges(kg, middle)) {
        const other = up ? second.source : second.target;
        if (other === self.id)
          continue;
        const [upper, lower] = up ? [second, first] : [first, second];
        const step = parentQualifier(upper) === "step" || parentQualifier(lower) === "step";
        const [old, young] = up ? [who(kg, other), self] : [self, who(kg, other)];
        out.push({
          kin: up ? "grandparent" : "grandchild",
          label: `${step ? "step-" : ""}${up ? "grandparent" : "grandchild"}`,
          self,
          other: who(kg, other),
          via: [upper, lower],
          basis: `${old.name} is on record as ${asParent(upper)} of ${who(kg, middle).name}, who is on record as ${asParent(lower)} of ${young.name}.`
        });
      }
    }
    return out;
  }
  function inLaws(kg, self, season) {
    const out = [];
    const during = (r) => season === undefined || r.seasons.includes(season);
    const add = (label, other, marriage, rest, basis) => {
      if (other === self.id)
        return;
      out.push({ kin: "in-law", label, self, other: who(kg, other), via: [marriage, ...rest], basis, seasons: marriage.seasons });
    };
    for (const m of spouseEdges(kg, self.id).filter(during)) {
      const spouse = who(kg, otherEnd(m, self.id));
      for (const p of parentEdges(kg, spouse.id)) {
        add("parent-in-law", p.source, m, [p], `${self.name} is on record as married to ${spouse.name}, and ${who(kg, p.source).name} as ${asParent(p)} of ${spouse.name}.`);
      }
      const sib = siblingTies(kg, spouse.id);
      for (const [other, r] of sib.stored)
        add("sibling-in-law", other, m, [r], `${self.name} is on record as married to ${spouse.name}, and ${who(kg, other).name} as ${spouse.name}'s sibling.`);
      for (const t of sib.derived)
        add("sibling-in-law", t.other, m, t.via, `${self.name} is on record as married to ${spouse.name}. ${t.basis}`);
    }
    for (const c of childEdges(kg, self.id)) {
      const child = who(kg, c.target);
      for (const m of spouseEdges(kg, child.id).filter(during)) {
        const other = otherEnd(m, child.id);
        add("child-in-law", other, m, [c], `${self.name} is on record as ${asParent(c)} of ${child.name}, and ${child.name} as married to ${who(kg, other).name}.`);
      }
    }
    const mine = siblingTies(kg, self.id);
    const sibs = [
      ...[...mine.stored].map(([id, r]) => [id, [r], `${who(kg, id).name} is on record as ${self.name}'s sibling`]),
      ...mine.derived.map((t) => [t.other, t.via, t.basis.replace(/\.$/, "")])
    ];
    for (const [id, via, basis] of sibs) {
      for (const m of spouseEdges(kg, id).filter(during)) {
        const other = otherEnd(m, id);
        add("sibling-in-law", other, m, via, `${basis}, and ${who(kg, id).name} is on record as married to ${who(kg, other).name}.`);
      }
    }
    return out;
  }
  var isGrandparentOf = (kg, elder, younger) => parentEdges(kg, younger).some((p) => parentEdges(kg, p.source).some((g) => g.source === elder));
  function recordedKin(kg, kin, a, b) {
    return edges(kg, a).find((r) => {
      if (otherEnd(r, a) !== b)
        return false;
      if (kin === "sibling")
        return r.kind === "sibling";
      if (kin === "in-law")
        return r.kind === "in-law";
      return r.kind === "other-family" && /grand/i.test(r.description);
    });
  }
  function inferKin(kg, self, kin, season) {
    const found = kin === "sibling" ? siblings(kg, self) : kin === "in-law" ? inLaws(kg, self, season) : grand(kg, self, kin === "grandparent");
    const seen = new Set;
    return found.filter((i) => {
      if (seen.has(i.other.id) || recordedKin(kg, kin, self.id, i.other.id))
        return false;
      seen.add(i.other.id);
      return season === undefined || i.other.seasons.includes(season);
    });
  }
  var ALL = ["sibling", "grandparent", "grandchild", "in-law"];
  function inferBetween(kg, a, b) {
    for (const kin of ALL) {
      const hit = inferKin(kg, a, kin).find((i) => i.other === b);
      if (hit)
        return hit;
    }
    return;
  }

  // src/core/vocab.ts
  var STOP = new Set(("a an the of in on at to for from by with about and or but is are was were be been being do does did has have had " + "who whom whose what which when where why how me my i you your it its this that these those there here " + "show tell give list find get see please can could would should will all any some each every " + "happen happened happens between during season seasons episode episodes character characters " + "anything something anyone someone like know known tell told want everything " + "back around ever again still also just really go going went get got " + "he she him her his hers they them their we us our " + "hey hi ok okay so well anyway thanks thank exactly actually up out " + "s").split(" "));
  var isStopword = (t) => STOP.has(t);
  function stem(t) {
    if (t.length <= 3)
      return t;
    if (t.endsWith("ically"))
      return t.slice(0, -4);
    if (t.endsWith("ies") || t.endsWith("ied"))
      return t.slice(0, -3) + "y";
    for (const suf of ["ing", "ed", "es", "s"]) {
      if (t.endsWith(suf) && t.length - suf.length >= 3 && !(suf === "s" && t.endsWith("ss"))) {
        let base = t.slice(0, -suf.length);
        if ((suf === "ing" || suf === "ed") && base.length > 4 && /([b-df-hj-np-tv-z])\1$/.test(base))
          base = base.slice(0, -1);
        return base.endsWith("e") && base.length > 3 ? base.slice(0, -1) : base;
      }
    }
    return t.endsWith("e") ? t.slice(0, -1) : t;
  }
  function words(s) {
    return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);
  }
  var CARDINALS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"].slice(0, PERIOD.last);
  var ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"].slice(0, PERIOD.last);
  var NUMBER_WORDS = { final: PERIOD.last, last: PERIOD.last };
  CARDINALS.forEach((w, i) => NUMBER_WORDS[w] = i + 1);
  ORDINALS.forEach((w, i) => NUMBER_WORDS[w] = i + 1);
  var NUMBERED = `${PERIOD.name}s?\\s+(\\d+|${CARDINALS.join("|")})`;
  var ORDERED = `(${ORDINALS.join("|")}|final|last)\\s+${PERIOD.name}`;
  var SHORT = `${PERIOD.name[0]}(\\d)`;
  var PERIOD_PHRASE = new RegExp(`\\b(?:${NUMBERED}|${ORDERED}|${SHORT})\\b`, "gi");
  var inPeriod = (n) => Number.isInteger(n) && n >= PERIOD.first && n <= PERIOD.last;
  function toSeason(v) {
    if (typeof v === "number")
      return Number.isInteger(v) ? v : undefined;
    if (typeof v !== "string")
      return;
    const digits = /(\d+)/.exec(v);
    if (digits)
      return Number(digits[1]);
    for (const w of words(v))
      if (w in NUMBER_WORDS)
        return NUMBER_WORDS[w];
    return;
  }
  function seasonInText(text) {
    const t = text.toLowerCase();
    const m = new RegExp(`\\b${NUMBERED}\\b`).exec(t) ?? new RegExp(`\\b${ORDERED}\\b`).exec(t) ?? new RegExp(`\\b${SHORT}\\b`).exec(t);
    return m ? toSeason(m[1]) : undefined;
  }
  var ROLES = SCHEMA.roles.map((r) => {
    const p = pattern(r.pattern);
    return [r.words, { kind: r.kind, label: r.label, ...r.side ? { side: r.side } : {}, ...p ? { pattern: p } : {} }];
  });
  var KINDS = SCHEMA.terms.map((t) => {
    const [p, mention, must] = [pattern(t.pattern), pattern(t.mention), pattern(t.must)];
    return {
      words: t.words,
      label: t.label,
      filter: {
        type: t.type,
        ...t.kinds ? { kinds: t.kinds } : {},
        ...p ? { pattern: p } : {},
        ...mention ? { mention } : {},
        ...must ? { must } : {},
        ...t.derive ? { derive: t.derive } : {}
      }
    };
  });
  var KIND_BY_WORD = new Map;
  for (const k of KINDS)
    for (const w of k.words.split(" "))
      KIND_BY_WORD.set(stem(w), { label: k.label, ...k.filter });
  var ROLE_BY_WORD = new Map;
  for (const [ws, role] of ROLES)
    for (const w of ws.split(" "))
      ROLE_BY_WORD.set(stem(w), role);
  var IN_LAW = /\b(?:(?:step)?(?:mother|father|sister|brother|son|daughter|parents?)[- ]in[- ]laws?|in-?laws?)\b/gi;
  var ANY_KIND = new Set(["relationship", "relationships", "connection", "connections", "connected", "tie", "ties", "link", "links", "everyone", "all", "any", "people"].map(stem));
  function toKind(v) {
    if (typeof v !== "string")
      return null;
    const own = KINDS.find((k) => k.label === v.trim().toLowerCase());
    if (own)
      return { label: own.label, ...own.filter };
    const text = v.replace(/ex-(husband|wife|spouse)/gi, "ex").replace(IN_LAW, "inlaw").replace(/co-work/gi, "cowork").replace(/\b(kill|murder)\w*\s+by\b/gi, "killer").replace(/\bwork\w*\s+(for|under)\b/gi, "boss").replace(/\b(hired|employed)\s+by\b/gi, "boss");
    const toks = words(text).map(stem);
    const content = toks.filter((t) => !isStopword(t));
    if (!content.length)
      return null;
    const found = content.map((t) => KIND_BY_WORD.get(t)).filter((k) => !!k);
    const best = found.find((k) => k.kinds) ?? found[0];
    if (!best)
      return content.every((t) => ANY_KIND.has(t)) ? null : undefined;
    const roles = content.map((t) => ROLE_BY_WORD.get(t)).filter((r) => !!r && !!best.kinds?.includes(r.kind));
    const role = roles.find((r) => r.pattern) ?? roles[0];
    if (!role)
      return best;
    return {
      ...best,
      label: `${best.label.split(" (")[0]} (${role.label})`,
      ...role.side ? { side: role.side } : {},
      ...role.pattern ? { role: { label: role.label, pattern: role.pattern } } : {}
    };
  }
  var GROUPS = Object.entries(SCHEMA.groups);
  var GROUP_BY_WORD = new Map;
  for (const [g, ws] of GROUPS)
    for (const w of ws.split(" "))
      GROUP_BY_WORD.set(stem(w), g);
  function toGroup(v, known = []) {
    if (typeof v !== "string")
      return;
    const toks = words(v).map(stem);
    const knownByStem = new Map([...known].map((g) => [stem(g.toLowerCase()), g]));
    for (const t of toks) {
      const hit = knownByStem.get(t) ?? GROUP_BY_WORD.get(t);
      if (hit)
        return hit;
    }
    return;
  }

  // src/core/search.ts
  var SYNONYM_GROUPS = SCHEMA.search.synonyms;
  var SYNONYMS = new Map;
  for (const g of SYNONYM_GROUPS) {
    const ws = [...new Set(g.split(" ").map(stem))];
    for (const w of ws)
      SYNONYMS.set(w, ws.filter((o) => o !== w));
  }
  var terms = (s) => words(s).filter((t) => !isStopword(t)).map(stem);
  var indexes2 = new WeakMap;
  function build(kg) {
    const docs = [];
    const df = new Map;
    for (const rel of kg.relationships) {
      const a = kg.byId.get(rel.source);
      const b = kg.byId.get(rel.target);
      const text = [
        rel.description,
        rel.description,
        a.name,
        b.name,
        ...a.aliases,
        ...b.aliases,
        rel.type,
        rel.kind ?? "",
        ...rel.evidence.flatMap((e) => [e.claim ?? "", e.quote ?? ""])
      ].join(" ");
      const tf = new Map;
      const toks = terms(text);
      for (const t of toks)
        tf.set(t, (tf.get(t) ?? 0) + 1);
      for (const t of tf.keys())
        df.set(t, (df.get(t) ?? 0) + 1);
      docs.push({ rel, tf, length: toks.length });
    }
    const avgLength = docs.reduce((n, d) => n + d.length, 0) / Math.max(1, docs.length);
    return { docs, df, avgLength };
  }
  function indexOf(kg) {
    let idx = indexes2.get(kg);
    if (!idx)
      indexes2.set(kg, idx = build(kg));
    return idx;
  }
  function inStory(kg, word) {
    const idx = indexOf(kg);
    return terms(word).some((t) => idx.df.has(t) || (SYNONYMS.get(t) ?? []).some((s) => idx.df.has(s)));
  }
  var SHOWN = 8;
  function searchRelationships(kg, query, opts = {}) {
    const idx = indexOf(kg);
    const base = [...new Set(terms(query))];
    if (!base.length)
      return { hits: [], total: 0 };
    const groups = base.map((t) => [{ t, w: 1 }, ...(SYNONYMS.get(t) ?? []).map((s) => ({ t: s, w: 0.6 }))]);
    const kinds = base.map((t) => toKind(t)).filter((k) => !!k);
    const kindBoost = (rel) => {
      let boost = 1;
      for (const k of kinds) {
        if (rel.kind && k.kinds?.includes(rel.kind))
          boost = Math.max(boost, 1.6);
        else if (rel.type === k.type)
          boost = Math.max(boost, 1.15);
      }
      return boost;
    };
    const N = idx.docs.length;
    const k1 = 1.2;
    const b = 0.6;
    const hits = [];
    for (const d of idx.docs) {
      if (opts.season !== undefined && !d.rel.seasons.includes(opts.season))
        continue;
      let score = 0;
      let matched = 0;
      for (const g of groups) {
        let best = 0;
        for (const { t, w } of g) {
          const tf = d.tf.get(t);
          if (!tf)
            continue;
          const n = idx.df.get(t) ?? 0;
          const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
          best = Math.max(best, w * idf * (tf * (k1 + 1) / (tf + k1 * (1 - b + b * d.length / idx.avgLength))));
        }
        if (best)
          matched++;
        score += best;
      }
      if (matched * 2 > groups.length)
        hits.push({ rel: d.rel, score: score * (matched / groups.length) * kindBoost(d.rel) });
    }
    hits.sort((x, y) => y.score - x.score);
    if (opts.limit !== undefined)
      return { hits: hits.slice(0, opts.limit), total: hits.length };
    const top = hits[0]?.score ?? 0;
    return { hits: hits.filter((h) => h.score >= top * 0.35).slice(0, SHOWN), total: hits.length };
  }

  // src/core/query.ts
  var EVIDENCE_CAP = 6;
  var charHit = (c) => {
    const hit = { id: c.id, name: c.name, group: c.group, seasons: c.seasons };
    if (c.aliases.length)
      hit.aliases = c.aliases;
    return hit;
  };
  function relHit(kg, r, season) {
    const prefix = season !== undefined ? `S${String(season).padStart(2, "0")}` : undefined;
    const ranked = [...r.evidence].sort((a, b) => Number(!!b.quote) - Number(!!a.quote) || Number(!!prefix && b.episode.startsWith(prefix)) - Number(!!prefix && a.episode.startsWith(prefix)));
    const hit = {
      id: r.id,
      source: charHit(kg.byId.get(r.source)),
      target: charHit(kg.byId.get(r.target)),
      type: r.type,
      seasons: r.seasons,
      description: r.description,
      status: r.status,
      evidence: ranked.slice(0, EVIDENCE_CAP),
      evidenceTotal: r.evidence.length
    };
    if (r.kind)
      hit.kind = r.kind;
    return hit;
  }
  var typeOrder = (t) => {
    const i = REL_TYPES.indexOf(t);
    return i < 0 ? REL_TYPES.length : i;
  };
  function inferredHits(kg, found, listed, season) {
    if (!found.length)
      return {};
    const have = new Set(listed.map((r) => r.id));
    const support = new Map;
    for (const i of found)
      for (const r of i.via)
        if (!have.has(r.id))
          support.set(r.id, r);
    const inferred = found.map((i) => ({
      label: i.label,
      self: charHit(i.self),
      other: charHit(i.other),
      basis: i.basis,
      via: i.via.map((r) => r.id),
      ...i.seasons ? { seasons: i.seasons } : {}
    }));
    return { inferred, support: [...support.values()].map((r) => relHit(kg, r, season)) };
  }
  function result(tool, partial) {
    const relationships = partial.relationships ?? [];
    const characters = partial.characters ?? [];
    const inferred = partial.inferred ?? [];
    const related = partial.related ?? [];
    const support = [...partial.support ?? []];
    const nodes = new Set(characters.map((c) => c.id));
    for (const r of [...relationships, ...support, ...related])
      nodes.add(r.source.id).add(r.target.id);
    for (const i of inferred)
      nodes.add(i.self.id).add(i.other.id);
    return {
      tool,
      ok: partial.ok ?? true,
      summary: partial.summary,
      understood: partial.understood ?? {},
      characters,
      relationships,
      ...inferred.length ? { inferred, support } : {},
      ...related.length ? { related } : {},
      ...partial.paths ? { paths: partial.paths } : {},
      ...partial.total !== undefined ? { total: partial.total } : {},
      notes: partial.notes ?? [],
      misread: partial.misread ?? [],
      highlight: { nodes: [...nodes], edges: [...new Set([...relationships, ...support, ...related].map((r) => r.id))] }
    };
  }
  function unknownName(kg, tool, asked) {
    const said = typeof asked === "string" && asked.trim() ? `"${asked.trim()}"` : "that name";
    const top = [...kg.characters].sort((a, b) => degree(kg, b.id) - degree(kg, a.id)).slice(0, 8);
    return result(tool, {
      ok: false,
      summary: `No character matches ${said}.`,
      notes: [`Try a first or last name. Best-connected characters: ${top.map((c) => c.name).join(", ")}.`]
    });
  }
  function seasonArg(v, notes, misread) {
    if (v === undefined || v === null || v === "")
      return;
    const s = toSeason(v);
    if (s === undefined || !inPeriod(s)) {
      misread.push("season");
      notes.push(`Season ${JSON.stringify(v)} is not one of ${PERIOD.first} to ${PERIOD.last}, so all seasons are shown.`);
      return;
    }
    return s;
  }
  function limitArg(v, notes, misread) {
    if (v === undefined || v === null || v === "")
      return;
    const n = typeof v === "number" ? v : typeof v === "string" && /^\s*\d+\s*$/.test(v) ? Number(v) : NaN;
    if (!Number.isInteger(n) || n < 1) {
      misread.push("limit");
      notes.push(`Limit ${JSON.stringify(v)} is not a whole number of at least 1, so the best matches are shown.`);
      return;
    }
    return n;
  }
  var PARENT_WORD = "father|mother|dad|mom|mum|parents?|stepfather|stepmother";
  var CHILD_WORD = "sons?|daughters?|child|children|kids?|baby|stepson|stepdaughter";
  function selfIsChild(kg, r, self) {
    const me = kg.byId.get(self);
    const them = kg.byId.get(r.source === self ? r.target : r.source);
    const tokens = (c) => c.name.split(/\s+/).map((t) => t.replace(/[^\p{L}]/gu, "")).filter((t) => t.length > 1);
    const calledBy = (c, other) => {
      const own = tokens(c).filter((t) => !tokens(other).includes(t));
      if (!own.length)
        return;
      const m = new RegExp(`\\b(?:${own.join("|")})['’]s\\s+(?:[\\w-]+\\s+){0,2}?(?:(${PARENT_WORD})|(${CHILD_WORD}))\\b(?!-in-law)`, "i").exec(r.description);
      return m ? m[1] ? "parent" : "child" : undefined;
    };
    const toMe = calledBy(me, them);
    if (toMe)
      return toMe === "parent";
    const toThem = calledBy(them, me);
    if (toThem)
      return toThem === "child";
    if (me.group === "child" !== (them.group === "child"))
      return me.group === "child";
    return;
  }
  function applyKind(kg, rels, k, self, notes) {
    const ofType = rels.filter((r) => r.type === k.type);
    if (!k.kinds && !k.pattern)
      return ofType;
    let fine = ofType.filter((r) => r.kind ? k.kinds?.includes(r.kind) && (!k.must || k.must.test(r.description)) : k.pattern?.test(`${r.description} ${r.id}`));
    const worded = fine.length > 0;
    if (k.side)
      fine = fine.filter((r) => !r.kind || (k.side === "source" ? r.source : r.target) === self);
    const unsure = new Set;
    if (k.side && k.kinds?.includes("parent")) {
      const wantChild = k.side === "target";
      fine = fine.filter((r) => {
        if (r.kind)
          return true;
        const child = selfIsChild(kg, r, self);
        if (child === undefined)
          unsure.add(r);
        return child === undefined || child === wantChild;
      });
    }
    if (k.role && fine.length) {
      const narrowed = fine.filter((r) => k.role.pattern.test(r.description));
      if (narrowed.length)
        fine = narrowed;
      else
        notes.push(`The descriptions do not say which of these is the ${k.role.label}.`);
    }
    const open = fine.filter((r) => unsure.has(r)).length;
    if (open)
      notes.push(`${open === fine.length ? open === 1 ? "This relationship is" : "These relationships are" : `${open} of these ${open === 1 ? "is" : "are"}`} recorded without saying who is the parent and who the child, so ${open === 1 ? "it" : "they"} may be the other way round.`);
    if (fine.length || worded || !ofType.length || ofType.some((r) => r.kind))
      return fine;
    notes.push(`Nothing is recorded specifically as ${k.label}; showing every ${k.type} relationship instead.`);
    return ofType;
  }
  var plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  var also = (alts) => `Other characters this name could mean: ${alts.map((c) => `${c.name} (${c.id})`).join(", ")}.`;
  function relationshipsOf(kg, args) {
    const tool = "relationships_of";
    const m = typeof args.character === "string" ? resolveName(kg, args.character) : null;
    if (!m)
      return unknownName(kg, tool, args.character);
    const c = m.character;
    const notes = [];
    const misread = [];
    const understood = { character: c.name };
    if (m.alternatives.length)
      notes.push(also(m.alternatives));
    let rels = kg.edgesOf.get(c.id) ?? [];
    const season = seasonArg(args.season, notes, misread);
    if (season !== undefined) {
      rels = rels.filter((r) => r.seasons.includes(season));
      understood.season = season;
    }
    const kind = toKind(args.kind);
    if (kind) {
      rels = applyKind(kg, rels, kind, c.id, notes);
      understood.kind = kind.label;
    } else if (kind === undefined) {
      misread.push("kind");
      notes.push(`"${String(args.kind)}" is not a kind of relationship I recognise, so every kind is shown.`);
    }
    const other = (r) => r.source === c.id ? r.target : r.source;
    let found = [];
    if (kind?.derive) {
      if (kind.derive === "grandparent" || kind.derive === "grandchild") {
        const wantElder = kind.derive === "grandparent";
        rels = rels.filter((r) => {
          const them = kg.byId.get(other(r));
          const elder = isGrandparentOf(kg, them.id, c.id) ? true : isGrandparentOf(kg, c.id, them.id) ? false : them.group === "child" !== (c.group === "child") ? c.group === "child" : undefined;
          return elder === undefined || elder === wantElder;
        });
      }
      found = inferKin(kg, c, kind.derive, season);
    }
    const step = (r) => r.kind === "parent" && parentQualifier(r) === "step";
    if (kind?.side && kind.kinds?.includes("parent")) {
      const word = /\((.+)\)$/.exec(kind.label)?.[1] ?? "parent";
      const stepWord = { father: "stepfather", mother: "stepmother", parents: "step-parent", son: "stepson", daughter: "stepdaughter", children: "stepchild" };
      for (const r of rels) {
        const q = r.kind === "parent" ? parentQualifier(r) : "";
        if (q !== "step" && q !== "adoptive")
          continue;
        const them = kg.byId.get(other(r));
        const what = q === "step" ? stepWord[word] ?? "step-parent" : `adoptive ${word === "parents" ? "parent" : word === "children" ? "child" : word}`;
        notes.push(`${them.name} is ${c.name}'s ${what}, going by the description.`);
      }
    }
    const sorted = [...rels].sort((a, b) => typeOrder(a.type) - typeOrder(b.type) || Number(step(a)) - Number(step(b)) || degree(kg, other(b)) - degree(kg, other(a)));
    const total = sorted.length + found.length;
    const scope = `${kind ? `${kind.label} ` : ""}relationship${total === 1 ? "" : "s"}${season !== undefined ? ` in season ${season}` : ""}`;
    const split = !found.length ? "" : sorted.length ? `: ${sorted.length} on record, ${found.length} inferred from other relationships` : `, none on record: ${found.length === 1 ? "it is" : "they are"} inferred from other relationships`;
    return result(tool, {
      summary: `${c.name} has ${total || "no"} ${scope}${split}.`,
      understood,
      characters: [charHit(c)],
      relationships: sorted.map((r) => relHit(kg, r, season)),
      ...inferredHits(kg, found, sorted, season),
      notes,
      misread
    });
  }
  function shortestPaths(kg, a, b, limit = 3) {
    const dist = new Map([[a, 0]]);
    const parents = new Map;
    let frontier = [a];
    while (frontier.length && !dist.has(b)) {
      const next = [];
      for (const id of frontier) {
        for (const r of kg.edgesOf.get(id) ?? []) {
          const to = r.source === id ? r.target : r.source;
          const d = dist.get(to);
          if (d === undefined) {
            dist.set(to, dist.get(id) + 1);
            parents.set(to, [r]);
            next.push(to);
          } else if (d === dist.get(id) + 1) {
            parents.get(to).push(r);
          }
        }
      }
      frontier = next;
    }
    if (!dist.has(b))
      return [];
    const paths = [];
    const walk = (node, tail) => {
      if (paths.length >= limit)
        return;
      if (node === a)
        return void paths.push(tail);
      const seen = new Set;
      for (const r of parents.get(node) ?? []) {
        const from = r.source === node ? r.target : r.source;
        if (seen.has(from))
          continue;
        seen.add(from);
        walk(from, [r, ...tail]);
      }
    };
    walk(b, []);
    return paths;
  }
  function connectionBetween(kg, args) {
    const tool = "connection_between";
    const ma = typeof args.first === "string" ? resolveName(kg, args.first) : null;
    if (!ma)
      return unknownName(kg, tool, args.first);
    const mb = typeof args.second === "string" ? resolveName(kg, args.second) : null;
    if (!mb)
      return unknownName(kg, tool, args.second);
    const a = ma.character;
    let b = mb.character;
    const notes = [];
    if (a === b && mb.alternatives[0])
      b = mb.alternatives[0];
    if (a === b)
      return relationshipsOf(kg, { character: a.id });
    if (ma.alternatives.length)
      notes.push(also(ma.alternatives));
    const otherB = mb.alternatives.filter((c) => c !== b);
    if (otherB.length)
      notes.push(also(otherB));
    const understood = { first: a.name, second: b.name };
    const direct = (kg.edgesOf.get(a.id) ?? []).filter((r) => r.source === b.id || r.target === b.id);
    const kin = inferBetween(kg, a, b);
    const byInference = kin ? `It follows from other relationships that ${b.name} is ${a.name}'s ${kin.label}.` : "";
    if (direct.length) {
      const sorted = [...direct].sort((x, y) => (x.seasons[0] ?? 9) - (y.seasons[0] ?? 9) || typeOrder(x.type) - typeOrder(y.type));
      return result(tool, {
        summary: `${a.name} and ${b.name} are directly connected by ${plural(sorted.length, "relationship")}.${byInference && ` ${byInference}`}`,
        understood,
        characters: [charHit(a), charHit(b)],
        relationships: sorted.map((r) => relHit(kg, r)),
        ...inferredHits(kg, kin ? [kin] : [], sorted),
        notes
      });
    }
    if (kin) {
      return result(tool, {
        summary: `${a.name} and ${b.name} have no relationship recorded between them. ${byInference}`,
        understood,
        characters: [charHit(a), charHit(b)],
        ...inferredHits(kg, [kin], []),
        notes
      });
    }
    const paths = shortestPaths(kg, a.id, b.id);
    if (!paths.length) {
      return result(tool, { summary: `${a.name} and ${b.name} are not connected in the graph.`, understood, characters: [charHit(a), charHit(b)], notes });
    }
    const rels = [...new Set(paths.flat())];
    const names = (p) => {
      const chain = [a.id];
      for (const r of p)
        chain.push(r.source === chain[chain.length - 1] ? r.target : r.source);
      return chain.map((id) => kg.byId.get(id).name).join(" – ");
    };
    notes.unshift(...paths.map((p) => `Path: ${names(p)}`));
    return result(tool, {
      summary: `${a.name} and ${b.name} have no direct relationship; the shortest link is through ${plural(paths[0].length - 1, "other character")}.`,
      understood,
      characters: [charHit(a), charHit(b)],
      relationships: rels.map((r) => relHit(kg, r)),
      paths: paths.map((p) => p.map((r) => r.id)),
      notes
    });
  }
  function listCharacters(kg, args) {
    const tool = "list_characters";
    const notes = [];
    const misread = [];
    const understood = {};
    let chars = kg.characters;
    const season = seasonArg(args.season, notes, misread);
    if (season !== undefined) {
      chars = chars.filter((c) => c.seasons.includes(season));
      understood.season = season;
    }
    let group;
    if (typeof args.group === "string" && args.group.trim()) {
      group = toGroup(args.group, new Set(kg.characters.map((c) => c.group)));
      if (group) {
        chars = chars.filter((c) => c.group === group);
        understood.group = group;
      } else {
        misread.push("group");
        notes.push(`"${args.group}" is not a character group I recognise, so every group is shown. Groups: ${[...new Set(kg.characters.map((c) => c.group))].join(", ")}.`);
      }
    }
    const sorted = [...chars].sort((a, b) => degree(kg, b.id) - degree(kg, a.id) || a.name.localeCompare(b.name));
    const what = group ? `${group} character${sorted.length === 1 ? "" : "s"}` : `character${sorted.length === 1 ? "" : "s"}`;
    return result(tool, {
      summary: `${sorted.length || "No"} ${what}${season !== undefined ? ` in season ${season}` : ""}.`,
      understood,
      characters: sorted.map(charHit),
      notes,
      misread
    });
  }
  function listRelationships(kg, args) {
    const tool = "list_relationships";
    const notes = [];
    const misread = [];
    const understood = {};
    const season = seasonArg(args.season, notes, misread);
    const given = typeof args.kind === "string" && args.kind.trim() !== "";
    const kind = given ? toKind(args.kind) : null;
    if (given && kind === undefined) {
      return result(tool, {
        ok: false,
        summary: `"${String(args.kind)}" is not a kind of relationship I recognise.`,
        notes: ["Kinds: married, divorced, parents, siblings, in-laws, dating, affairs, friends, neighbors, rivals, enemies, killed, employers, coworkers; or a type: family, romantic, antagonistic, employment."],
        misread: ["kind"]
      });
    }
    if (!kind && season === undefined) {
      return result(tool, { ok: false, summary: "Give a kind of relationship, a season, or both.", notes, misread });
    }
    if (season !== undefined)
      understood.season = season;
    if (kind)
      understood.kind = kind.side && !kind.role ? kind.label.replace(/ \(.*\)$/, kind.kinds?.[0] ? ` (${kind.kinds[0]})` : "") : kind.label;
    const pool = season === undefined ? kg.relationships : kg.relationships.filter((r) => r.seasons.includes(season));
    let recorded = pool;
    let worded = [];
    if (kind) {
      const ofType = pool.filter((r) => r.type === kind.type);
      recorded = !kind.kinds && !kind.pattern ? ofType : ofType.filter((r) => r.kind ? kind.kinds?.includes(r.kind) && (!kind.must || kind.must.test(r.description)) : kind.pattern?.test(`${r.description} ${r.id}`));
      if (kind.role) {
        const narrowed = recorded.filter((r) => kind.role.pattern.test(r.description));
        if (narrowed.length)
          recorded = narrowed;
      }
      const stated = new Set(recorded);
      if (kind.mention)
        worded = pool.filter((r) => r.kind && !stated.has(r) && kind.mention.test(r.description));
    }
    const weight = (r) => degree(kg, r.source) + degree(kg, r.target);
    const inOrder = (rs) => [...rs].sort((a, b) => (a.seasons[0] ?? 9) - (b.seasons[0] ?? 9) || weight(b) - weight(a));
    const what = kind ? `${understood.kind} ` : "";
    const where = season !== undefined ? ` in season ${season}` : "";
    const noun = (n) => `relationship${n === 1 ? "" : "s"}`;
    const summary = !kind ? `${plural(recorded.length, "relationship")} ${recorded.length === 1 ? "is" : "are"} active${where}.` : `${recorded.length || "No"} ${noun(recorded.length)} ${recorded.length === 1 ? "is" : "are"} recorded as ${what.trim()}${where}${worded.length ? `; ${worded.length} more ${worded.length === 1 ? "is" : "are"} recorded as another kind but described in those terms` : ""}.`;
    return result(tool, {
      summary,
      understood,
      relationships: inOrder(recorded).map((r) => relHit(kg, r, season)),
      related: inOrder(worded).map((r) => relHit(kg, r, season)),
      notes,
      misread
    });
  }
  function searchStory(kg, args) {
    const tool = "search_story";
    const text = typeof args.text === "string" ? args.text.trim() : "";
    const notes = [];
    const misread = [];
    const season = seasonArg(args.season, notes, misread);
    const understood = { text };
    if (season !== undefined)
      understood.season = season;
    if (!text)
      return result(tool, { ok: false, summary: "No search words were given.", understood, notes, misread });
    const everything = typeof args.limit === "string" && /^\s*(all|every(thing)?)\s*$/i.test(args.limit);
    const asked = everything ? Infinity : limitArg(args.limit, notes, misread);
    const { hits, total } = searchRelationships(kg, text, { ...season !== undefined ? { season } : {}, ...asked !== undefined ? { limit: asked } : {} });
    if (asked !== undefined)
      understood.limit = everything ? total : asked;
    const where = season !== undefined ? ` in season ${season}` : "";
    return result(tool, {
      summary: !hits.length ? `Nothing in the graph mentions "${text}"${where}.` : hits.length < total ? `Showing the best ${hits.length} of ${total} relationships that mention "${text}"${where}. Give a limit of ${total} to see them all.` : `${plural(hits.length, "relationship")} mention${hits.length === 1 ? "s" : ""} "${text}"${where}, best match first.`,
      understood,
      relationships: hits.map((h) => ({ ...relHit(kg, h.rel, season), score: Math.round(h.score * 100) / 100 })),
      total,
      notes,
      misread
    });
  }
  // src/core/render.ts
  function seasonRange(seasons) {
    if (!seasons.length)
      return "no seasons recorded";
    const parts = [];
    let start = seasons[0];
    let prev = start;
    for (const s of [...seasons.slice(1), NaN]) {
      if (s === prev + 1) {
        prev = s;
        continue;
      }
      parts.push(start === prev ? `S${start}` : `S${start}-${prev}`);
      start = prev = s;
    }
    return parts.join(", ");
  }
  // src/core/tools.ts
  var season = { type: "integer", minimum: PERIOD.first, maximum: PERIOD.last, description: `${PERIOD.name} number, ${PERIOD.first} to ${PERIOD.last}` };
  var TOOLS = [
    {
      name: "relationships_of",
      description: "Look up one named character: who they are and who they are connected to. Covers their family, marriages, romances and affairs, friends, enemies and work ties.",
      parameters: {
        type: "object",
        properties: {
          character: { type: "string", description: "the character's name as written in the request, e.g. Gaby, Mrs. McCluskey" },
          kind: { type: "string", description: "the kind of relationship asked about, as worded in the request, e.g. affair, married, family, enemies, friends, worked for, killed" },
          season
        },
        required: ["character"]
      },
      triggers: ["^\\s*(who\\s+(is|was)|who's|tell me about|what about|describe)\\s+(?!in\\b|the\\b|a\\b)(?![\\s\\S]*\\b(and|between)\\b)"],
      run: (kg, a) => relationshipsOf(kg, a)
    },
    {
      name: "connection_between",
      description: "Explain how two named characters are connected to each other, how they are related, or what happened between them.",
      parameters: {
        type: "object",
        properties: {
          first: { type: "string", description: "the first character's name as written in the request" },
          second: { type: "string", description: "the second character's name as written in the request" }
        },
        required: ["first", "second"]
      },
      triggers: ["\\bbetween\\b[\\s\\S]*\\band\\b", "\\band\\b[\\s\\S]*\\b(related|connected|linked|know each other)\\b"],
      run: (kg, a) => connectionBetween(kg, a)
    },
    {
      name: "list_characters",
      description: "List a whole group of characters when the request names no character: the kids, the villains, the husbands, the housewives, the neighbors, or everyone in one season.",
      parameters: {
        type: "object",
        properties: {
          season,
          group: { type: "string", description: "one of these words, as written in the request: kids, villains, husbands, housewives, neighbors, lovers, family, bosses" }
        }
      },
      needle: false,
      run: (kg, a) => listCharacters(kg, a)
    },
    {
      name: "list_relationships",
      description: "List every relationship of one kind when the request names no character: all the affairs, the murders, the marriages, the feuds, across the whole show or in one season. The list is complete, not a sample.",
      parameters: {
        type: "object",
        properties: {
          kind: { type: "string", description: "the kind of relationship, as worded in the request, e.g. affairs, murders, marriages, friendships, rivalries" },
          season
        }
      },
      needle: false,
      run: (kg, a) => listRelationships(kg, a)
    },
    {
      name: "search_story",
      description: "Search the plot for an event or topic when the request names no character, such as a murder, a poisoning, blackmail, a fire or a plane crash.",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "the event or topic words copied from the request" },
          season,
          limit: {
            type: "integer",
            minimum: 1,
            needle: false,
            description: "how many relationships to return. Without it, the best matches, at most 8; the result says how many matched in all"
          }
        },
        required: ["text"]
      },
      run: (kg, a) => searchStory(kg, a)
    }
  ];
  var byName = new Map(TOOLS.map((t) => [t.name, t]));
  function callTool(kg, call) {
    const tool = byName.get(call.name);
    if (!tool) {
      return {
        tool: call.name,
        ok: false,
        summary: `There is no tool called "${call.name}".`,
        understood: {},
        characters: [],
        relationships: [],
        notes: [`Available tools: ${TOOLS.map((t) => t.name).join(", ")}.`],
        misread: [],
        highlight: { nodes: [], edges: [] }
      };
    }
    const args = call.arguments && typeof call.arguments === "object" ? call.arguments : {};
    return tool.run(kg, args);
  }
  var trustworthy = (r) => r.ok && r.misread.length === 0;

  // src/core/router.ts
  var SEASON_PHRASE = PERIOD_PHRASE;
  var LISTING = new Set(["cast", "everyone", "everybody", "people", "new", "appear", "appears", "appeared", "introduced", "name", "names"].map(stem));
  var WHOLE_KIND = new Set(wordList(SCHEMA.questions.whole_kind).map(stem));
  function read(kg, question) {
    const text = question.replace(SEASON_PHRASE, " ");
    const mentions = findMentions(kg, text);
    const raw = text.split(/\s+/).filter(Boolean);
    const inMention = (i) => mentions.some((m) => i >= m.start && i < m.end);
    const content = raw.flatMap((w, i) => inMention(i) ? [] : words(w)).filter((w) => !isStopword(w));
    return {
      season: seasonInText(question),
      raw,
      mentions,
      people: mentions.filter((m, i) => mentions.findIndex((o) => o.character === m.character) === i),
      content,
      kind: new RegExp(IN_LAW.source, "i").test(text) ? "in-law" : content.find((w) => toKind(w))
    };
  }
  var ACTS = new Set(["kill", "murder", "hire", "employ"].map(stem));
  var PASSIVE = new Set(["was", "were", "is", "are", "been", "being", "got", "get", "gets"]);
  var ENDS = {
    [stem("kill")]: ["victims", "killed by"],
    [stem("murder")]: ["victims", "killed by"],
    [stem("hire")]: ["employees", "boss"],
    [stem("employ")]: ["employees", "boss"],
    [stem("work")]: ["boss", "employees"]
  };
  function directed(r, c, kind) {
    if (!kind)
      return kind;
    const verb = words(kind).map(stem).find((w) => w in ENDS);
    const m = r.mentions.find((x) => x.character === c);
    if (!verb || !m || m.possessive)
      return kind;
    const toks = r.raw.map((w) => words(w).join(" "));
    const at = toks.findIndex((t) => stem(t) === verb);
    if (at < 0)
      return kind;
    if (!ACTS.has(verb) && !["for", "under"].includes(toks[at + 1] ?? ""))
      return kind;
    const before = m.end <= at;
    const by = toks[at + 1] === "by";
    const passive = by || !toks[at].endsWith("ing") && (PASSIVE.has(toks[m.start - 1] ?? "") || toks.slice(m.end, at).some((t) => PASSIVE.has(t)));
    const acting = before ? !passive : by;
    return ENDS[verb][acting ? 0 : 1];
  }
  var nameLike = (kg, w) => w.length >= 4 && !isStopword(w) && !toKind(w) && !toGroup(w) && !LISTING.has(stem(w)) && (isNameWord(kg, w) || isNameWord(kg, stem(w)) || !inStory(kg, w));
  var relationshipsOf2 = (r, c, word) => {
    const kind = directed(r, c, word);
    return { name: "relationships_of", arguments: { character: c.name, ...kind ? { kind } : {}, ...r.season !== undefined ? { season: r.season } : {} } };
  };
  var connectionBetween2 = (a, b) => ({ name: "connection_between", arguments: { first: a.name, second: b.name } });
  function byRules(kg, r) {
    const withSeason = (args) => r.season !== undefined ? { ...args, season: r.season } : args;
    if (r.people.length >= 2)
      return [connectionBetween2(r.people[0].character, r.people[1].character)];
    if (r.people.length === 1) {
      const only = r.people[0];
      const toks = r.raw.map((w) => words(w).join(" "));
      const neighbour = toks[only.start - 1] === "and" ? only.start - 2 : toks[only.end] === "and" ? only.end + 1 : -1;
      const word = toks[neighbour];
      if (word && nameLike(kg, word)) {
        const m = resolveName(kg, word);
        if (m && m.score >= 0.55 && m.character !== only.character) {
          return [neighbour < only.start ? connectionBetween2(m.character, only.character) : connectionBetween2(only.character, m.character)];
        }
      }
      return [relationshipsOf2(r, only.character, r.kind)];
    }
    const groups = new Set(kg.characters.map((c) => c.group));
    const groupWord = r.content.find((w) => toGroup(w, groups));
    if (r.content.every((w) => toGroup(w, groups) || LISTING.has(stem(w))) && (r.content.length || r.season !== undefined)) {
      return [{ name: "list_characters", arguments: withSeason(groupWord ? { group: groupWord } : {}) }];
    }
    const anyKind = (w) => toKind(w) === null;
    const names = (w) => WHOLE_KIND.has(stem(w)) && !!toKind(w);
    const kindNamed = r.content.find(names);
    if (r.content.length && r.content.every((w) => names(w) || anyKind(w) || LISTING.has(stem(w))) && (kindNamed || r.content.some(anyKind) && r.season !== undefined)) {
      return [{ name: "list_relationships", arguments: withSeason(kindNamed ? { kind: kindNamed } : {}) }];
    }
    if (r.content.length && r.content.length <= 3) {
      const m = resolveName(kg, r.content.join(" "));
      if (m && (m.score >= 0.7 || m.score >= 0.55 && r.content.some((w) => nameLike(kg, w))))
        return [relationshipsOf2(r, m.character, undefined)];
    }
    if (!r.content.length)
      return [];
    return [{ name: "search_story", arguments: withSeason({ text: r.content.join(" ") }) }];
  }
  function routeByRules(kg, question) {
    return byRules(kg, read(kg, question));
  }
  var distinct = (xs) => xs.filter((x, i) => xs.indexOf(x) === i);
  function peopleIn(kg, span) {
    if (typeof span !== "string")
      return [];
    const mentions = findMentions(kg, span);
    if (mentions.length) {
      const own = mentions.filter((m) => !m.possessive);
      return distinct((own.length ? own : mentions).map((m) => m.character));
    }
    const toks = words(span).filter((w) => nameLike(kg, w));
    if (!toks.length)
      return [];
    const whole = resolveName(kg, toks.join(" "));
    if (whole && whole.score >= 0.52)
      return [whole.character];
    return distinct(toks.flatMap((t) => {
      const m = resolveName(kg, t);
      return m && m.score >= 0.52 ? [m.character] : [];
    }));
  }
  function routeWithModel(kg, question, calls, withheld = []) {
    const r = read(kg, question);
    const rules = byRules(kg, r);
    const set = (doubt) => ({ calls: rules, via: "rules", doubt });
    const offered = calls.length ? calls : withheld;
    const call = offered[0];
    if (!call)
      return set("it declined to call a tool");
    const args = call.arguments ?? {};
    const known = r.people.map((m) => m.character);
    const asked = new Set(words(question).map(stem));
    const said = (v) => typeof v === "string" && words(v).length > 0 && words(v).every((w) => asked.has(stem(w)));
    for (const key of ["character", "first", "second"]) {
      if (key in args && !said(args[key]))
        return set(`"${String(args[key])}" is not in the question`);
    }
    const ownKind = said(args.kind) && toKind(args.kind) ? String(args.kind) : undefined;
    const kind = r.kind ?? ownKind;
    let proposal;
    if (call.name === "relationships_of") {
      const subject = peopleIn(kg, args.character)[0];
      if (!subject)
        return set(`"${String(args.character ?? "")}" is not a character I know`);
      if (known.length >= 2) {
        const others = distinct(offered.filter((c) => c.name === "relationships_of").flatMap((c) => peopleIn(kg, c.arguments?.character).slice(0, 1)));
        if (others.length > 1)
          proposal = rules[0];
        else if (!known.includes(subject))
          return set(`${subject.name} is not named in the question`);
        else if (!ownKind)
          return set("two people are named, and it did not say what kind of relationship one of them is asked about");
        else
          proposal = relationshipsOf2(r, subject, ownKind);
      } else if (known.length === 1 && subject !== known[0]) {
        proposal = ownKind ? relationshipsOf2(r, subject, ownKind) : connectionBetween2(subject, known[0]);
      } else if (known.length === 1) {
        proposal = rules[0]?.name === "relationships_of" ? relationshipsOf2(r, subject, kind) : rules[0];
      } else {
        if (rules[0]?.name.startsWith("list_"))
          return set("the question asks for a whole group or kind, not one character");
        proposal = relationshipsOf2(r, subject, kind);
      }
    } else if (call.name === "connection_between") {
      const named = distinct([...peopleIn(kg, args.first), ...peopleIn(kg, args.second)]);
      if (known.length >= 2) {
        const both = named.filter((c) => known.includes(c));
        proposal = both.length >= 2 ? connectionBetween2(both[0], both[1]) : rules[0];
      } else if (known.length === 1) {
        const other = named.find((c) => c !== known[0]);
        if (!other)
          return set("it named only one character I know");
        proposal = named.indexOf(other) < named.indexOf(known[0]) || !named.includes(known[0]) ? connectionBetween2(other, known[0]) : connectionBetween2(known[0], other);
      } else {
        if (rules[0]?.name.startsWith("list_"))
          return set("the question asks for a whole group or kind, not two characters");
        if (!named.length)
          return set("it named no character I know");
        proposal = named.length >= 2 ? connectionBetween2(named[0], named[1]) : relationshipsOf2(r, named[0], kind);
      }
    } else if (rules[0]?.name === call.name) {
      proposal = rules[0];
    } else {
      return set(known.length ? `it chose ${call.name} though ${known[0].name} is named` : `it chose ${call.name}`);
    }
    if (!proposal)
      return set("it declined to call a tool");
    const same = JSON.stringify(proposal) === JSON.stringify(rules[0]);
    if (!same && !trustworthy(callTool(kg, proposal)))
      return set("its reading did not match the graph");
    return { calls: [proposal], via: same ? "both" : "model" };
  }
  // src/web/ask.ts
  var SCRIPT_URL = document.currentScript?.src ?? new URL("web/ask.js", location.href).href;
  var url = (rel) => new URL(rel, SCRIPT_URL).href;
  var EXAMPLES = ["Who is Orson?", "Who did Gaby have an affair with in season 1?", "What happened between Susan and Edie?", "Villains of season 6", "All the affairs", "blackmail"];
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false)
        continue;
      if (k === "class")
        el.className = String(v);
      else if (k.startsWith("on") && typeof v === "function")
        el.addEventListener(k.slice(2), v);
      else if (k in el && k !== "list")
        el[k] = v;
      else
        el.setAttribute(k, String(v));
    }
    for (const c of children)
      if (c || c === "")
        el.append(c);
    return el;
  }
  var kg;
  var answers = [];
  var source = { via: "rules" };
  var savedFilters;
  var svgEl = () => document.querySelector("#network");
  var idOf = (el) => el.__data__?.id;
  var hitNodes = new Set;
  var hitEdges = new Set;
  var focus;
  function paint() {
    const svg = svgEl();
    if (!svg)
      return;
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
  function reveal(results) {
    const hook = window.dhGraph;
    if (!hook)
      return false;
    const signature = () => [hook.state.selectedSeasons, hook.state.selectedNodeTypes, hook.state.selectedEdgeTypes].map((s) => [...s].sort().join(",")).join("|");
    const before = signature();
    if (savedFilters) {
      hook.state.selectedSeasons = new Set(savedFilters.seasons);
      hook.state.selectedNodeTypes = new Set(savedFilters.nodeTypes);
      hook.state.selectedEdgeTypes = new Set(savedFilters.edgeTypes);
    } else {
      savedFilters = { seasons: [...hook.state.selectedSeasons], nodeTypes: [...hook.state.selectedNodeTypes], edgeTypes: [...hook.state.selectedEdgeTypes] };
    }
    const { selectedSeasons, selectedNodeTypes, selectedEdgeTypes } = hook.state;
    const needs = [];
    for (const res of results) {
      const asked = typeof res.understood.season === "number" ? res.understood.season : undefined;
      for (const r of res.relationships) {
        selectedEdgeTypes.add(r.type);
        selectedNodeTypes.add(r.source.group).add(r.target.group);
        needs.push(asked !== undefined ? [asked] : r.seasons, r.source.seasons, r.target.seasons);
      }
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
      const count = new Map;
      for (const n of open)
        for (const s of n)
          count.set(s, (count.get(s) ?? 0) + 1);
      const best = [...count.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
      selectedSeasons.add(best);
      open = open.filter((n) => !n.includes(best));
    }
    if (signature() === before)
      return false;
    hook.refresh();
    return true;
  }
  function restoreFilters() {
    const hook = window.dhGraph;
    if (!hook || !savedFilters)
      return;
    hook.state.selectedSeasons = new Set(savedFilters.seasons);
    hook.state.selectedNodeTypes = new Set(savedFilters.nodeTypes);
    hook.state.selectedEdgeTypes = new Set(savedFilters.edgeTypes);
    savedFilters = undefined;
    hook.refresh();
  }
  var fitTimers = [];
  var ourZoom;
  function zoomTo(ids) {
    const svg = svgEl();
    if (!svg || typeof d3 === "undefined" || !ids.size)
      return;
    const pts = [];
    for (const el of svg.querySelectorAll("g.node")) {
      const d = el.__data__;
      if (d && ids.has(d.id) && Number.isFinite(d.x))
        pts.push(d);
    }
    if (!pts.length)
      return;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const { width, height } = svg.getBoundingClientRect();
    const panel = document.querySelector("#kg-ask");
    const inset = panel && !panel.classList.contains("kg-collapsed") && width > 900 ? panel.getBoundingClientRect().width + 24 : 0;
    const k = Math.max(0.3, Math.min(1.6, 0.85 / Math.max((x1 - x0 + 160) / (width - inset), (y1 - y0 + 120) / height)));
    const t = d3.zoomIdentity.translate(inset + (width - inset) / 2, height / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    ourZoom ??= d3.zoom().on("zoom", (e) => d3.select(svg).selectAll("g.links, g.nodes").attr("transform", e.transform));
    d3.select(svg).transition().duration(650).call(ourZoom.transform, t);
  }
  function fitSoon(redrawn) {
    fitTimers.forEach(clearTimeout);
    fitTimers = (redrawn ? [900, 2600, 5200] : [50]).map((ms) => window.setTimeout(() => zoomTo(hitNodes), ms));
  }
  var cancelFit = () => fitTimers.forEach(clearTimeout);
  function highlight(results) {
    hitNodes = new Set(results.flatMap((r) => r.highlight.nodes));
    hitEdges = new Set(results.flatMap((r) => r.highlight.edges));
    focus = undefined;
    if (!hitNodes.size)
      return paint();
    const redrawn = reveal(results);
    paint();
    fitSoon(redrawn);
  }
  function clearAll() {
    answers = [];
    hitNodes = new Set;
    hitEdges = new Set;
    focus = undefined;
    cancelFit();
    restoreFilters();
    paint();
    renderAnswers();
    const svg = svgEl();
    if (svg && ourZoom)
      d3.select(svg).transition().duration(400).call(ourZoom.transform, d3.zoomIdentity);
  }
  var worker;
  var needle = "off";
  var needleStatus = "";
  var nextId = 1;
  var pending = new Map;
  var mb = (n) => (n / 1e6).toFixed(0);
  function startNeedle() {
    if (worker)
      return;
    needle = "loading";
    needleStatus = "Starting…";
    renderNeedle();
    worker = new Worker(url("needle-worker.js"));
    worker.onmessage = (e) => {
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
    worker.postMessage({ type: "load", vendorUrl: url("vendor/cactus/") });
  }
  function stopWorker() {
    worker?.terminate();
    worker = undefined;
    for (const p of pending.values())
      p.reject(new Error("the model was switched off"));
    pending.clear();
  }
  function askNeedle(question) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      worker.postMessage({ type: "ask", id, question });
    });
  }
  var run = (calls) => calls.map((call) => ({ call, result: callTool(kg, call) }));
  async function ask(question) {
    const q = question.trim();
    if (!q)
      return;
    setBusy(true);
    try {
      let calls;
      source = { via: "rules" };
      if (needle === "ready") {
        try {
          const { response, ms } = await askNeedle(q);
          const routed = routeWithModel(kg, q, response.function_calls, response.suppressed_calls);
          source = { via: "needle", response, ms, agreed: routed.via === "both", ...routed.via === "rules" ? { fellBack: routed.doubt ?? "it was unsure" } : {} };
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
  function rerun(index, call) {
    answers[index] = { call, result: callTool(kg, call) };
    renderAnswers();
    highlight(answers.map((a) => a.result));
  }
  var root;
  var input;
  var askBtn;
  var needleBox;
  var answersBox;
  function setBusy(busy) {
    askBtn.disabled = busy;
    askBtn.textContent = busy ? "…" : "Ask";
  }
  function renderNeedle() {
    const checked = needle !== "off";
    needleBox.replaceChildren(h("label", { class: "kg-toggle" }, h("input", {
      type: "checkbox",
      checked,
      onchange: (e) => {
        if (e.target.checked) {
          localStorage.setItem("kg-needle", "1");
          startNeedle();
        } else {
          localStorage.removeItem("kg-needle");
          stopWorker();
          needle = "off";
          needleStatus = "";
          renderNeedle();
        }
      }
    }), h("span", {}, "Understand questions with an on-device AI model")), h("div", { class: `kg-needle-status kg-${needle}` }, needle === "off" ? "Off: questions are matched by name and keyword. Switching on downloads Needle 3 (37 MB, once) and runs it in this browser; nothing you type leaves your machine." : needleStatus));
  }
  function evidenceNode(r) {
    const panel = !!window.dhGraph?.evidence;
    const all = r.evidence.filter((e) => !e.auto);
    const quoted = panel ? all.slice(0, 1) : all;
    if (quoted.length) {
      const more = r.evidenceTotal - quoted.length;
      return h("div", { class: "kg-evidence" }, ...quoted.map((e) => h("div", { class: "kg-quote" }, h("span", { class: "kg-cite" }, [e.episode, e.source, e.section].filter(Boolean).join(" · ")), e.quote ? h("q", {}, e.quote) : null, e.claim ? h("span", { class: "kg-claim" }, ` ${e.claim}`) : null)), r.status !== "verified" || more > 0 ? h("div", { class: "kg-status" }, [r.status !== "verified" ? `Status: ${r.status}` : "", more > 0 ? `${more} more on record${panel ? ": click for all of it" : ""}` : ""].filter(Boolean).join(" · ")) : null);
    }
    const auto = r.evidence.filter((e) => e.auto);
    return h("details", { class: "kg-evidence kg-unverified" }, h("summary", {}, auto.length ? `Unverified · ${r.evidenceTotal} name-matched episodes` : "Unverified · no evidence on record"), auto.length ? h("div", {}, `No quoted evidence yet. Episodes in which both names occur: ${auto.map((e) => e.episode).join(", ")}${r.evidenceTotal > auto.length ? ", …" : ""}`) : null);
  }
  function relationshipRow(r) {
    const mine = { nodes: new Set([r.source.id, r.target.id]), edges: new Set([r.id]) };
    return h("li", {
      class: "kg-row",
      tabIndex: 0,
      onmouseenter: () => (focus = mine, paint()),
      onmouseleave: () => (focus = undefined, paint()),
      onclick: (e) => {
        if (e.target.closest("details"))
          return;
        cancelFit();
        zoomTo(mine.nodes);
        window.dhGraph?.evidence?.showRelationship(r.id);
      }
    }, h("div", { class: "kg-row-head" }, h("span", { class: "kg-names" }, `${r.source.name} ${isDirected(r.kind) ? "→" : "↔"} ${r.target.name}`), h("span", { class: `kg-badge kg-type-${r.type}` }, isDirected(r.kind) ? `${r.kind} of` : r.kind ?? r.type), h("span", { class: "kg-seasons" }, seasonRange(r.seasons))), r.description ? h("div", { class: "kg-desc" }, r.description) : null, evidenceNode(r));
  }
  function inferredRow(i) {
    const mine = { nodes: new Set([i.self.id, i.other.id]), edges: new Set(i.via) };
    return h("li", {
      class: "kg-row kg-inferred",
      tabIndex: 0,
      onmouseenter: () => (focus = mine, paint()),
      onmouseleave: () => (focus = undefined, paint()),
      onclick: () => {
        cancelFit();
        zoomTo(mine.nodes);
      }
    }, h("div", { class: "kg-row-head" }, h("span", { class: "kg-names" }, i.other.name), h("span", { class: "kg-badge kg-type-family" }, `${i.self.name}’s ${i.label}`), h("span", { class: "kg-badge kg-badge-inferred", title: "Not recorded as a relationship of its own: it follows from the relationships below" }, "inferred"), i.seasons ? h("span", { class: "kg-seasons" }, seasonRange(i.seasons)) : null), h("div", { class: "kg-desc" }, i.basis));
  }
  function characterChip(c) {
    const mine = { nodes: new Set([c.id]), edges: new Set };
    return h("button", {
      class: "kg-chip",
      title: `${c.group} · ${seasonRange(c.seasons)}`,
      onmouseenter: () => (focus = mine, paint()),
      onmouseleave: () => (focus = undefined, paint()),
      onclick: () => {
        input.value = c.name;
        ask(c.name);
      }
    }, c.name);
  }
  function callForm(index, a) {
    const tool = TOOLS.find((t) => t.name === a.call.name) ?? TOOLS[0];
    const read = (form, toolName) => {
      const def = TOOLS.find((t) => t.name === toolName);
      const args = {};
      for (const [name, p] of Object.entries(def.parameters.properties)) {
        const v = form.elements.namedItem(name)?.value.trim();
        if (v)
          args[name] = p.type === "integer" ? Number(v) : v;
      }
      return { name: toolName, arguments: args };
    };
    const form = h("form", {
      class: "kg-call",
      onsubmit: (e) => {
        e.preventDefault();
        rerun(index, read(form, tool.name));
      }
    });
    form.append(h("select", {
      name: "__tool",
      title: "Which lookup to run",
      onchange: (e) => {
        const next = TOOLS.find((t) => t.name === e.target.value);
        const old = read(form, tool.name).arguments;
        const names = [old.character, old.first, old.second].filter(Boolean);
        const args = {};
        for (const name of Object.keys(next.parameters.properties)) {
          if (name === "character" || name === "first")
            args[name] = names[0];
          else if (name === "second")
            args[name] = names[1];
          else if (old[name] !== undefined)
            args[name] = old[name];
        }
        rerun(index, { name: next.name, arguments: args });
      }
    }, ...TOOLS.map((t) => h("option", { value: t.name, selected: t.name === tool.name }, t.name.replace(/_/g, " ")))));
    for (const [name, p] of Object.entries(tool.parameters.properties)) {
      const understood = a.result.understood[name];
      const given = a.call.arguments[name];
      form.append(h("label", {}, h("span", {}, name), h("input", {
        name,
        value: String(understood ?? given ?? ""),
        placeholder: tool.parameters.required?.includes(name) ? "required" : name === "limit" ? "best" : "any",
        type: p.type === "integer" ? "number" : "text",
        min: p.minimum,
        max: p.maximum,
        size: p.type === "integer" ? 3 : 14,
        title: given !== undefined && understood !== undefined && String(given) !== String(understood) ? `You said “${given}”` : p.description
      })));
    }
    form.append(h("button", { type: "submit", class: "kg-go", title: "Run this lookup" }, "↻"));
    return form;
  }
  function sourceLine() {
    if (source.via === "rules")
      return h("div", { class: "kg-source" }, "Matched by name and keyword.");
    const r = source.response;
    const conf = typeof r.confidence === "number" ? ` · confidence ${r.confidence.toFixed(2)}` : "";
    const took = `${(source.ms / 1000).toFixed(1)} s${conf}`;
    return h("div", { class: "kg-source" }, source.fellBack ? `Needle's reading was set aside (${source.fellBack}), so this was matched by name and keyword.` : source.agreed ? `Needle 3 and the name-and-keyword match read it the same way (${took}).` : `Read by Needle 3 in ${took}; matching by name and keyword alone would have read it differently.`, r.reasoning && !source.fellBack ? h("span", { class: "kg-reasoning", title: "The model's own account of where each argument came from" }, ` ${r.reasoning}`) : null);
  }
  function renderAnswers(message) {
    if (message)
      return answersBox.replaceChildren(h("div", { class: "kg-empty" }, message));
    if (!answers.length)
      return answersBox.replaceChildren();
    answersBox.replaceChildren(h("div", { class: "kg-answers-head" }, sourceLine(), h("button", { class: "kg-clear", onclick: clearAll, title: "Clear the result and restore the filters" }, "Clear ✕")), ...answers.map((a, i) => {
      const res = a.result;
      const list = res.tool === "list_characters" || !res.relationships.length && !res.inferred?.length;
      const more = res.total !== undefined && res.total > res.relationships.length;
      return h("section", { class: "kg-answer" }, h("div", { class: "kg-understood" }, h("span", { class: "kg-label" }, "Understood as"), callForm(i, a)), ...res.notes.map((n) => h("div", { class: "kg-note" }, n)), h("div", { class: `kg-summary${res.ok ? "" : " kg-miss"}` }, more ? res.summary.replace(/ Give a limit of \d+ to see them all\.$/, "") : res.summary), more ? h("button", { type: "button", class: "kg-more", title: "The rest match less well and are listed after these", onclick: () => rerun(i, { name: a.call.name, arguments: { ...a.call.arguments, limit: res.total } }) }, `Show all ${res.total}`) : null, list && res.characters.length ? h("div", { class: "kg-chips" }, ...res.characters.map(characterChip)) : null, res.relationships.length ? h("ul", { class: "kg-rows" }, ...res.relationships.map(relationshipRow)) : null, res.related?.length ? h("div", { class: "kg-subhead" }, "Recorded as another kind, but described in those terms") : null, res.related?.length ? h("ul", { class: "kg-rows" }, ...res.related.map(relationshipRow)) : null, res.inferred?.length ? h("ul", { class: "kg-rows" }, ...res.inferred.map(inferredRow)) : null, res.support?.length ? h("div", { class: "kg-subhead" }, "The recorded relationships these follow from") : null, res.support?.length ? h("ul", { class: "kg-rows" }, ...res.support.map(relationshipRow)) : null);
    }));
    answersBox.scrollTop = 0;
  }
  function mount() {
    document.head.append(h("link", { rel: "stylesheet", href: url("ask.css") }));
    const container = document.querySelector("#graph-container") ?? document.body;
    input = h("input", { type: "search", class: "kg-input", placeholder: "Ask about a character, two characters, or an event…", "aria-label": "Ask about the graph", autocomplete: "off" });
    askBtn = h("button", { type: "submit", class: "kg-ask-btn" }, "Ask");
    needleBox = h("div", { class: "kg-needle" });
    answersBox = h("div", { class: "kg-answers" });
    const body = h("div", { class: "kg-body" }, h("div", { class: "kg-examples" }, ...EXAMPLES.map((q) => h("button", { type: "button", onclick: () => (input.value = q, void ask(q)) }, q))), needleBox, answersBox);
    root = h("div", { id: "kg-ask" }, h("form", { class: "kg-bar", onsubmit: (e) => (e.preventDefault(), void ask(input.value)) }, input, askBtn, h("button", {
      type: "button",
      class: "kg-collapse",
      title: "Hide or show the panel",
      onclick: (e) => {
        const collapsed = root.classList.toggle("kg-collapsed");
        e.target.textContent = collapsed ? "▾" : "▴";
      }
    }, "▴")), body);
    container.append(root);
    renderNeedle();
    const svg = svgEl();
    if (svg) {
      let queued = false;
      new MutationObserver(() => {
        if (queued)
          return;
        queued = true;
        requestAnimationFrame(() => (queued = false, paint()));
      }).observe(svg, { childList: true, subtree: true });
      svg.addEventListener("wheel", cancelFit, { passive: true });
      svg.addEventListener("pointerdown", cancelFit);
    }
    if (localStorage.getItem("kg-needle"))
      startNeedle();
  }
  async function main() {
    const res = await fetch(url("../data/graph.json"));
    if (!res.ok)
      throw new Error(`HTTP ${res.status} loading data/graph.json`);
    kg = buildGraph(await res.json());
    mount();
  }
  main().catch((err) => console.error("Ask panel could not start:", err));
})();
