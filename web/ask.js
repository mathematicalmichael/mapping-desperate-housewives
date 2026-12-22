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
      child: "child children kid kids teen teens teenager teenagers son sons daughter daughters youngster youngsters kiddo kiddos",
      antagonist: "antagonist antagonists villain villains baddie baddies bad enemy enemies criminal criminals killer killers evil villainous",
      spouse: "spouse spouses husband husbands partner partners",
      housewife: "housewife housewives wife wives main lead leads leading protagonist protagonists",
      neighbor: "neighbor neighbors neighbour neighbours resident residents",
      romance: "romance romances lover lovers boyfriend boyfriends girlfriend girlfriends",
      family: "family families relative relatives parent parents",
      employer: "employer employers boss bosses coworker coworkers colleague colleagues",
      outsider: "outsider outsiders other others",
      narrator: "narrator narrators"
    },
    group_phrases: {
      antagonist: ["bad guys"],
      child: ["young ones", "younger generation"],
      housewife: ["desperate housewives", "main women", "leading ladies", "main ladies", "leading women", "ladies of wisteria lane", "women of wisteria lane"],
      neighbor: ["other residents of the street", "residents of the street", "other residents", "wisteria lane residents", "wisteria lane neighbors", "residents of wisteria lane", "next door neighbors"]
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
        type: "family",
        former: "spouse"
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
        words: "married marry marriage husband wife wives spouse wed wedding hitched hubby",
        phrases: [
          "tie the knot",
          "tied the knot",
          "exchange vows"
        ],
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
        words: "parent mother father mom mum mommy dad daddy son daughter child children kid kids baby babies stepmother stepfather stepson stepdaughter adopted offspring stepchild stepchildren stepkid stepkids kiddo kiddos folks",
        type: "family",
        kinds: [
          "parent"
        ],
        pattern: "\\bparents?\\b|\\b(step)?(mother|father)\\b(?!-in-law)|\\bmom\\b|\\bdad\\b|\\b(step)?(son|daughter)\\b|child|adopt"
      },
      {
        label: "family (sibling)",
        words: "sibling siblings sister brother twin sib sibs",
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
        words: "family families relative relatives related relation relations kin kinfolk kinsfolk",
        type: "family"
      },
      {
        label: "romantic (affair)",
        words: "affair affairs cheat cheated cheating mistress slept sleep sleeping fling hookup adultery unfaithful infidelity extramarital liaison liaisons tryst trysts",
        phrases: [
          "sneak around",
          "snuck around"
        ],
        type: "romantic",
        kinds: [
          "affair"
        ],
        pattern: "affair|cheat|mistress|sle(ep|pt)|fling|adulter",
        mention: "\\baffair|\\bcheat|mistress|\\bsle(eps?|pt) with|\\bflings?\\b|adulter|unfaithful|infidel"
      },
      {
        label: "romantic (dating)",
        words: "date dated dating boyfriend girlfriend engaged fiance fiancee sweetheart sweethearts beau beaus seeing",
        phrases: [
          "go out with",
          "goes out with",
          "going out with",
          "went out with",
          "gone out with",
          "go out together",
          "going out together",
          "went out together"
        ],
        type: "romantic",
        kinds: [
          "dating"
        ],
        pattern: "dat(e|ed|es|ing)\\b|boyfriend|girlfriend|engag|fianc",
        mention: "\\bdat(es|ed|ing)\\b|boyfriend|girlfriend|\\bengaged\\b|fianc"
      },
      {
        label: "romantic",
        words: "romantic romance romances love loved lover lovers crush kiss kissed interest interests romantically flame flames paramour paramours",
        type: "romantic"
      },
      {
        label: "friends and neighbors (friend)",
        words: "friend friends friendship friendships ally allies pal pals buddy buddies chum chums befriend befriends befriended befriending bestie besties confidant confidants confidante",
        phrases: [
          "friendly with",
          "on friendly terms with",
          "on good terms with",
          "on friendly terms",
          "on good terms"
        ],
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
        words: "kill killed killer kills murder murdered murderer murders victim victims slay slays slew slain slaying homicide homicides",
        phrases: [
          "bump off",
          "take the life of",
          "took the life of",
          "taken the life of",
          "do away with",
          "did away with",
          "done away with",
          "cause the death of",
          "responsible for the death of"
        ],
        type: "antagonistic",
        kinds: [
          "killer"
        ],
        subject: "source",
        pattern: "kill|murder|strangl|shot|shoot|poison|stab|\\bdeath\\b|\\bdies\\b",
        mention: "\\bkill|\\bmurder|strangl|\\bshot\\b|\\bshoots?\\b|poison|\\bstab(s|bed)?\\b|\\bdeath\\b|\\bdies\\b|\\bdied\\b|suicide"
      },
      {
        label: "antagonistic (rival)",
        words: "rival rivals rivalry rivalries competitor competitors compete competes competed competing competition vie vies vied vying",
        phrases: [
          "compete against",
          "compete with"
        ],
        type: "antagonistic",
        kinds: [
          "rival"
        ],
        pattern: "rival"
      },
      {
        label: "antagonistic",
        words: "enemy enemies feud feuds nemesis antagonist antagonists antagonistic conflict conflicts hate hated hates fight fights fought villain villains blackmail blackmailed threat threatened foe foes adversary adversaries clash clashes clashed hostile hostility animosity grudge grudges quarrel quarrels opponent opponents archenemy",
        phrases: [
          "at odds with",
          "at odds",
          "bad blood with",
          "have it in for",
          "has it in for",
          "had it in for",
          "up against",
          "beef with",
          "fall out with",
          "fell out with",
          "fallen out with"
        ],
        type: "antagonistic"
      },
      {
        label: "employment (employer)",
        words: "boss bosses employer employers employee employees employs employed hire hired hires staff gardener gardeners nanny nannies maid maids subordinate subordinates underling underlings supervisor supervisors worker workers payroll",
        type: "employment",
        kinds: [
          "employer"
        ],
        subject: "source",
        pattern: "employ|boss|hire|work(s|ed|ing)? for|nanny|maid|gardener|assistant"
      },
      {
        label: "employment (coworker)",
        words: "coworker coworkers colleague colleagues business partner partners workmate workmates associate associates workplace",
        phrases: [
          "work with",
          "work alongside",
          "in business with",
          "work together"
        ],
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
        words: "work works worked working job jobs employment professional career professionally",
        ties: "work job jobs employment career",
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
        words: "parent parents folks",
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
        words: "child children kid kids baby babies offspring stepchild stepchildren stepkid stepkids kiddo kiddos",
        kind: "parent",
        side: "source"
      },
      {
        label: "husband",
        words: "husband husbands hubby hubbies",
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
        words: "boss bosses employer employers supervisor supervisors",
        phrases: [
          "work for",
          "work under",
          "answer to",
          "report to",
          "job under",
          "take orders from",
          "took orders from",
          "hired by",
          "employed by",
          "on the payroll of"
        ],
        kind: "employer",
        side: "target"
      },
      {
        label: "employees",
        words: "employee employees staff subordinate subordinates underling underlings worker workers payroll",
        kind: "employer",
        side: "source"
      },
      {
        label: "gardener",
        words: "gardener gardeners",
        kind: "employer",
        side: "source",
        pattern: "gardener"
      },
      {
        label: "nanny",
        words: "nanny nannies",
        kind: "employer",
        side: "source",
        pattern: "nanny|nannies"
      },
      {
        label: "maid",
        words: "maid maids",
        kind: "employer",
        side: "source",
        pattern: "\\bmaids?\\b|housekeeper"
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
        phrases: [
          "killed by",
          "murdered by",
          "at the hands of",
          "slain by",
          "bumped off by",
          "life was taken by",
          "lives were taken by",
          "done in by"
        ],
        kind: "killer",
        side: "target"
      }
    ],
    questions: {
      takes_kind_before: "partner partners",
      whole_kind: "affair affairs cheat cheated cheating fling flings marriage marriages married marry wedding weddings divorce divorces divorced dating dated romance romances romantic murder murders murdered murderer murderers kill killed killing killings victim victims sibling siblings friendship friendships friends rivalry rivalries rival rivals feud feuds family families relatives coworker coworkers colleague colleagues employee employees hired workmate workmates infidelity liaison liaisons tryst trysts homicide homicides"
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
  var formerOf = (kind) => Object.keys(SCHEMA.kinds).filter((k) => SCHEMA.kinds[k].former === kind);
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
    return { keys, tokens, words: new Set([...tokens.values()].flatMap((set) => [...set])) };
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
    return nameIndex(kg).words.has(norm(word));
  }
  function isNameSpan(kg, words) {
    return nameIndex(kg).keys.has(words.map(norm).join(" "));
  }
  var isTitle = (word) => TITLES.has(word.toLowerCase());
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
  var namesOf = (c) => [c.name, ...c.aliases].map((n) => untitled(norm(n).split(" ").filter(Boolean))).filter((n) => n.length);
  function bears(c, family) {
    const f = norm(family).split(" ");
    return namesOf(c).some((n) => n.length > f.length && n.slice(-f.length).join(" ") === f.join(" "));
  }
  var VOWELS = "aeiou";
  var consonants = (word) => [...word].filter((ch) => !VOWELS.includes(ch)).join("");
  function familyNameNear(kg, c, word) {
    if (word.length < 5)
      return;
    const families = namesOf(c).filter((n) => n.length > 1).map((n) => n[n.length - 1]);
    const one = families.find((f) => editDistance(f, word, 1) <= 1);
    if (one)
      return { family: one, off: 1 };
    if (word.length < 7)
      return;
    const two = families.find((f) => f[0] === word[0] && consonants(f) === consonants(word) && editDistance(f, word, 2) <= 2);
    if (!two)
      return;
    const mine = nameIndex(kg).tokens.get(c.id);
    const anothers = [...nameIndex(kg).words].some((n) => !mine.has(n) && editDistance(n, word, 1) <= 1);
    return anothers ? undefined : { family: two, off: 2 };
  }
  function nameWordsByVowel(kg, word) {
    const w = norm(word);
    const apart = (n) => [...n].flatMap((ch, i) => ch === w[i] ? [] : [i]);
    return [...nameIndex(kg).words].filter((n) => {
      if (n.length !== w.length || n[0] !== w[0])
        return false;
      const at = apart(n);
      return at.length === 1 && VOWELS.includes(n[at[0]]) && VOWELS.includes(w[at[0]]);
    });
  }
  function bearsWord(kg, c, word) {
    return nameIndex(kg).tokens.get(c.id).has(norm(word));
  }
  function familyNameAlone(m) {
    const words = norm(m.text).split(" ").filter(Boolean);
    const said = words.join(" ");
    if (!said || TITLES.has(words[0]) || !bears(m.character, said))
      return;
    const starts = [m.character.name, ...m.character.aliases].map((n) => norm(n).split(" ").filter(Boolean)).filter((n) => !TITLES.has(n[0]));
    return starts.some((n) => n.slice(0, said.split(" ").length).join(" ") === said) ? undefined : said;
  }
  function familyMembersNear(kg, word, family) {
    const w = norm(word);
    const out = [];
    for (const c of kg.characters) {
      if (!bears(c, family))
        continue;
      const first = namesOf(c).map((n) => n[0]).find((f) => f !== w && (editDistance(w, f, 1) <= 1 || w.length >= 3 && f.startsWith(w)));
      if (first)
        out.push({ character: c, first });
    }
    return out;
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
  function inLaws(kg, self, seasons) {
    const out = [];
    const during = (r) => seasons === undefined || r.seasons.some((s) => seasons.includes(s));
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
    const seasons = typeof season === "number" ? [season] : season;
    const found = kin === "sibling" ? siblings(kg, self) : kin === "in-law" ? inLaws(kg, self, seasons) : grand(kg, self, kin === "grandparent");
    const seen = new Set;
    return found.filter((i) => {
      if (seen.has(i.other.id) || recordedKin(kg, kin, self.id, i.other.id))
        return false;
      seen.add(i.other.id);
      return seasons === undefined || i.other.seasons.some((s) => seasons.includes(s));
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

  // src/core/lexicon.ts
  var READ = new Set;
  function reads(words) {
    for (const w of words)
      READ.add(w.toLowerCase());
  }
  var isRead = (word) => READ.has(word);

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
    if (t.endsWith("ings") && t.length > 5)
      return stem(t.slice(0, -1));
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
  var ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"].slice(0, PERIOD.last - PERIOD.first + 1);
  var NUMBER_WORDS = { final: PERIOD.last, last: PERIOD.last };
  CARDINALS.forEach((w, i) => NUMBER_WORDS[w] = i + 1);
  ORDINALS.forEach((w, i) => NUMBER_WORDS[w] = PERIOD.first + i);
  var NUMBERED = `${PERIOD.name}s?\\s+(\\d+|${CARDINALS.join("|")})`;
  var ORDERED = `(${ORDINALS.join("|")}|final|last)\\s+${PERIOD.name}`;
  var SHORT = `${PERIOD.name[0]}(\\d+)`;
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
  reads([PERIOD.name, `${PERIOD.name}s`, ...CARDINALS, ...ORDINALS]);
  reads(("final last first every each any all between through thru until till onward onwards forward forwards " + "after later following beyond before prior earlier preceding since from starting beginning above below " + "except excluding other than apart aside besides outside counting leaving ignoring end finale that this").split(" "));
  var NUM = `(?:\\d+|${CARDINALS.join("|")})`;
  var ORD = `(?:${ORDINALS.join("|")}|final|last)`;
  var NAME = `${PERIOD.name}s?`;
  var SHORT_LETTER = PERIOD.name[0];
  var num = (s) => /^\d+$/.test(s) ? Number(s) : NUMBER_WORDS[s] ?? NaN;
  var span = (a, b) => {
    const out = [];
    for (let n = Math.min(a, b);n <= Math.max(a, b) && out.length < 1000; n++)
      out.push(n);
    return out;
  };
  var numbersIn = (s) => [...s.matchAll(new RegExp(`\\b(?:${NUM}|${ORD})\\b`, "g"))].map((m) => num(m[0]));
  var SEP = `(?:\\s*,\\s*(?:and\\s+|or\\s+)?|\\s+(?:and|or)\\s+|\\s*&\\s*)`;
  var THE = `(?:the\\s+)?`;
  var TO = `(?:to|through|thru|until|till|-|–|—)`;
  var ONWARD = `onward|onwards|forward|forwards`;
  var ON = `(?:on|${ONWARD})`;
  var END = `(?=\\s*(?:[,.?!;:)]|$)|\\s+(?:who|whom|whose|which|what|how|did|does|do|is|are|was|were|has|have|had)\\b)`;
  var words_ = (min, max) => `(?:[a-z'’-]+\\s+){${min},${max}}?`;
  var BEFORE_A_PERIOD = [
    ["no\\s+later\\s+than", "upTo"],
    ["no\\s+earlier\\s+than", "from"],
    ["after|later\\s+than|following|beyond", "after"],
    ["before|prior\\s+to|earlier\\s+than|preceding", "before"],
    ["since|from|starting(?:\\s+(?:in|with|from))?|beginning(?:\\s+(?:in|with|from))?", "from"],
    ["until|till|through|thru|up\\s+to(?:\\s+and\\s+including)?|by", "upTo"]
  ];
  var WHOLE_COUNT = [String(PERIOD.last - PERIOD.first + 1), ...CARDINALS.filter((w) => NUMBER_WORDS[w] === PERIOD.last - PERIOD.first + 1)].join("|");
  var AND_ON = `(?:and|or)\\s+(?:(?:everything|anything|all|whatever)\\s+(?:that\\s+(?:comes|came|follows|followed)\\s+)?)?(later|after|up|on|onward|onwards|beyond|above|earlier|before|below)\\b(?:\\s+(?:it|that)\\b)?`;
  var LISTED = `${PERIOD.name}s\\s+${NUM}(?:${SEP}(?:${NAME}\\s+)?${NUM})+|${PERIOD.name}\\s+${NUM}(?:${SEP}${NUM})+${END}|` + `${PERIOD.name}\\s+${NUM}(?:${SEP}(?:${PERIOD.name}\\s+${NUM}|\\d+|${NUM}${END}))+`;
  function phraseRules(named) {
    const lead = named ? `${NAME}\\s+` : `(?:${NAME}\\s+)?`;
    const tail = named ? `\\s+${PERIOD.name}s` : `(?:\\s+${NAME})?`;
    const one = `(?:${lead}(${NUM})|${THE}(${ORD})\\s+${PERIOD.name})`;
    const rx = (src) => new RegExp(src, "g");
    const from = (a) => a > PERIOD.last ? [] : span(a, PERIOD.last);
    const upTo = (a) => a < PERIOD.first ? [] : span(PERIOD.first, a);
    const ranged = (range, n) => range === "after" ? from(n + 1) : range === "before" ? upTo(n - 1) : range === "from" ? from(n) : upTo(n);
    const rules = [
      [rx(`\\b(?:every|each|any|all)(?:\\s+of)?(?:\\s+the)?\\s+${NAME}\\b(?!\\s+\\d)`), () => [], true],
      [rx(`\\b(first|last|final)\\s+(${NUM})${tail}(?:\\s*[,:]\\s*(?:so\\s+)?(${NUM}(?:${SEP}${NUM})+))?\\b`), (m) => {
        const k = num(m[2]);
        const counted = !(k >= 1) ? [] : m[1] === "first" ? span(PERIOD.first, PERIOD.first + k - 1) : span(PERIOD.last - k + 1, PERIOD.last);
        return m[3] ? [...counted, ...numbersIn(m[3])] : counted;
      }],
      [rx(`\\b(?:all\\s+)?(?:of\\s+)?(?:the\\s+)?(?:${WHOLE_COUNT})\\s+${PERIOD.name}s\\b`), () => [], true],
      [rx(`\\b${SHORT_LETTER}(\\d+)\\s*(?:-|–|—|to|through|thru)\\s*${SHORT_LETTER}?(\\d+)\\b`), (m) => span(Number(m[1]), Number(m[2]))],
      [rx(`\\b${SHORT_LETTER}\\d+(?:${SEP}${SHORT_LETTER}?\\d+)+\\b`), (m) => [...m[0].matchAll(/\d+/g)].map((d) => Number(d[0]))],
      [rx(`\\bbetween\\s+${lead}(${NUM})\\s+and\\s+(?:${NAME}\\s+)?(${NUM})\\b`), (m) => span(num(m[1]), num(m[2]))],
      [rx(`\\bbetween\\s+${THE}(${ORD})(?:\\s+${PERIOD.name})?\\s+and\\s+${THE}(${ORD})\\s+${NAME}\\b`), (m) => span(num(m[1]), num(m[2]))],
      [rx(`\\b(?:from\\s+)?${lead}(${NUM})\\s*${TO}\\s*(?:${NAME}\\s+)?(${NUM})\\b`), (m) => span(num(m[1]), num(m[2]))],
      [rx(`\\b(?:from\\s+)?${THE}(${ORD})\\s*${TO}\\s*${THE}(${ORD})\\s+${NAME}\\b`), (m) => span(num(m[1]), num(m[2]))],
      [rx(`\\b(?:from\\s+)?${THE}(${ORD})\\s+${PERIOD.name}\\s*${TO}\\s*${THE}(${ORD})(?:\\s+${PERIOD.name}\\b|${END})`), (m) => span(num(m[1]), num(m[2]))],
      [rx(`\\b${lead}(${NUM})\\s+(?:through|thru|until|till|up\\s+to)\\s+${words_(1, 6)}${PERIOD.name}\\s+(${NUM})\\b`), (m) => span(num(m[1]), num(m[2]))],
      [rx(`\\bfrom\\s+${lead}(${NUM})\\s+${words_(0, 3)}to\\s+${words_(0, 6)}${PERIOD.name}\\s+(${NUM})\\b`), (m) => span(num(m[1]), num(m[2]))],
      [rx(`\\b(?:from\\s+)?${one}\\s+(?:to|through|thru|until|till|up\\s+to)\\s+the\\s+(?:very\\s+)?(?:end|finale|last)\\b`), (m) => from(num(m[1] ?? m[2]))],
      [rx(`\\bfrom\\s+${one}\\s+${AND_ON}`), (m) => ["earlier", "before", "below"].includes(m[3] ?? "") ? upTo(num(m[1] ?? m[2])) : from(num(m[1] ?? m[2]))],
      ...named ? [[rx(`\\bfrom\\s+(?:${LISTED})(?:\\b|${END})`), (m) => numbersIn(m[0])]] : [],
      [rx(`\\b(${BEFORE_A_PERIOD.map(([w]) => w).join("|")})\\s+${one}(\\s+${ON}\\b)?`), (m) => {
        const word = m[1].replace(/\s+/g, " ");
        const n = num(m[2] ?? m[3]);
        if (word === "from" && !m[4])
          return [n];
        const range = BEFORE_A_PERIOD.find(([w]) => new RegExp(`^(?:${w})$`).test(word))?.[1] ?? "upTo";
        return ranged(range, n);
      }],
      [rx(`\\b${one}\\s+(?:(${ONWARD})\\b|${AND_ON}|on${END})`), (m) => ["earlier", "before", "below"].includes(m[4] ?? "") ? upTo(num(m[1] ?? m[2])) : from(num(m[1] ?? m[2]))],
      [rx(`\\b${NUM}\\s+${PERIOD.name}s(?:\\s+[a-z]+)?\\s*[,:]\\s*(?:so\\s+)?(${NUM}(?:${SEP}${NUM})+)\\b`), (m) => numbersIn(m[1])],
      named ? [rx(`\\b(?:${LISTED})(?:\\b|${END})`), (m) => numbersIn(m[0])] : [rx(`\\b${lead}${NUM}(?:${SEP}(?:${NAME}\\s+)?${NUM})+\\b`), (m) => numbersIn(m[0])],
      [rx(`\\b${ORD}(?:${SEP}${THE}${ORD})+\\s+${NAME}\\b`), (m) => numbersIn(m[0])],
      [rx(`\\b${ORD}\\s+${PERIOD.name}(?:${SEP}${THE}${ORD}(?:\\s+${PERIOD.name}\\b|${END}))+`), (m) => numbersIn(m[0])],
      [rx(`\\b(${ORD})\\s+${PERIOD.name}\\b`), (m) => [NUMBER_WORDS[m[1]]]],
      [rx(`\\b${NAME}\\s+(${NUM})\\b`), (m) => [num(m[1])]],
      [rx(`\\b${SHORT_LETTER}(\\d+)\\b`), (m) => [Number(m[1])]]
    ];
    if (!named) {
      const part = `\\d+(?:\\s*-\\s*\\d+)?`;
      rules.unshift([rx(`^\\s*(?:${NAME}\\s+)?(${part}(?:\\s*,\\s*${part})*)\\s*$`), (m) => m[1].split(",").flatMap((p) => {
        const [a, b] = p.split("-").map((x) => Number(x.trim()));
        return span(a, b ?? a);
      })]);
      rules.push([rx(`^\\s*(${NUM}|${ORD})\\s*$`), (m) => [num(m[1])]]);
    }
    return rules;
  }
  var writtenOut = (text) => text.replace(new RegExp(`\\b${SHORT_LETTER}(\\d+)\\b`, "gi"), (_, n) => `${PERIOD.name} ${n}`).replace(/\b(\d+)(?:st|nd|rd|th)\b/gi, (all, n) => ORDINALS[Number(n) - PERIOD.first] ?? all);
  var NAMED_RULES = phraseRules(true);
  var BARE_RULES = phraseRules(false);
  var LEAVING_OUT = new RegExp(`\\b(?:except(?:\\s+for)?|excluding|other\\s+than|apart\\s+from|aside\\s+from|all\\s+but|besides|outside(?:\\s+of)?|not\\s+counting|leaving\\s+out|ignoring|but\\s+not)\\s+(?:(?:in|for|during)\\s+)?(?:the\\s+)?$`);
  function periodPhrases(text, rules) {
    const t = text.toLowerCase();
    const found = [];
    for (const [re, read, every] of rules) {
      re.lastIndex = 0;
      for (let m = re.exec(t);m; m = re.exec(t)) {
        const end = m.index + m[0].length;
        const out = LEAVING_OUT.exec(t.slice(0, m.index));
        const start = out ? out.index : m.index;
        if (!found.some((f) => start < f.end && end > f.start))
          found.push({ set: read(m), start, end, ...every ? { every } : {}, ...out ? { out: true } : {} });
        if (m[0] === "")
          re.lastIndex++;
      }
    }
    return found.sort((a, b) => a.start - b.start);
  }
  var distinctSorted = (xs) => [...new Set(xs)].sort((a, b) => a - b);
  function periodsOf(found) {
    const named = found.filter((f) => !f.every && !f.out);
    const out = new Set(found.filter((f) => f.out && !f.every).flatMap((f) => f.set));
    if (!named.length && !out.size)
      return;
    const base = named.length ? named.flatMap((f) => f.set) : span(PERIOD.first, PERIOD.last);
    return distinctSorted(base.filter((n) => !out.has(n)));
  }
  var without = (text, found) => {
    let rest = "";
    let at = 0;
    for (const f of found) {
      rest += text.slice(at, f.start) + " ";
      at = f.end + (/^['’]s\b/.exec(text.slice(f.end))?.[0].length ?? 0);
    }
    return rest + text.slice(at);
  };
  var UNREAD_BESIDE = `through|thru|until|till|${ONWARD}|later|earlier|prior|except|excluding|besides`;
  function unreadSeasonWords(rest) {
    const odd = new RegExp(`^(?:[-–—]?\\d+|${SHORT_LETTER}\\d+|${NAME}|${UNREAD_BESIDE})$`, "i");
    return rest.split(/\s+/).map((t) => t.replace(/^[^\w–—-]+|[^\w]+$/g, "")).filter((t) => odd.test(t)).join(" ");
  }
  function readSeasons(v) {
    if (typeof v === "number")
      return { seasons: Number.isInteger(v) ? [v] : undefined, unread: "" };
    if (Array.isArray(v))
      return { seasons: v.length && v.every((n) => typeof n === "number" && Number.isInteger(n)) ? distinctSorted(v) : undefined, unread: "" };
    if (typeof v !== "string" || !v.trim())
      return { seasons: undefined, unread: "" };
    v = writtenOut(v);
    if (typeof v !== "string")
      return { seasons: undefined, unread: "" };
    const found = periodPhrases(v, BARE_RULES);
    if (found.length)
      return { seasons: periodsOf(found), unread: unreadSeasonWords(without(v, found)), ...found.every((f) => f.every) ? { every: true } : {} };
    const counted = new RegExp(`\\b${NUM}\\s+${NAME}\\b`, "i").exec(v);
    if (counted)
      return { seasons: undefined, unread: counted[0] };
    const one = toSeason(v);
    return { seasons: one === undefined ? undefined : [one], unread: "" };
  }
  var toSeasons = (v) => readSeasons(v).seasons;
  function seasonsInText(typed) {
    const text = writtenOut(typed);
    const found = periodPhrases(text, NAMED_RULES);
    const rest = without(text, found);
    const near = [];
    found.forEach((f, i) => {
      near.push(...text.slice(i ? found[i - 1].end : 0, f.start).trim().split(/\s+/).slice(-1));
      near.push(...text.slice(f.end, found[i + 1]?.start ?? text.length).trim().split(/\s+/).slice(0, 2));
    });
    const unread = unreadSeasonWords(near.join(" "));
    const said = [...found.map((f) => text.slice(f.start, f.end)), unread].filter(Boolean).join(" ");
    let seasons = periodsOf(found);
    const named = found.filter((f) => !f.every);
    const numbers = named.length === 1 ? numbersIn(text.slice(named[0].start, named[0].end).toLowerCase()) : [];
    if (seasons && seasons.length > 1 && numbers.length === 1 && new RegExp(`\\b(?:that|this)\\s+${PERIOD.name}\\b`, "i").test(text.slice(named[0].end)))
      seasons = [numbers[0]];
    return { seasons, said, unread, rest };
  }
  function looseSeasonWord(text) {
    const toks = text.split(/\s+/).filter(Boolean);
    const i = toks.findIndex((t) => new RegExp(`^${NAME}\\W*$`, "i").test(t));
    return i < 0 ? undefined : toks.slice(Math.max(0, i - 1), i + 2).join(" ").replace(/[^\w\s'’-]+/g, "").trim();
  }
  function seasonsText(seasons) {
    const parts = [];
    for (let i = 0;i < seasons.length; i++) {
      let j = i;
      while (j + 1 < seasons.length && seasons[j + 1] === seasons[j] + 1)
        j++;
      parts.push(i === j ? String(seasons[i]) : `${seasons[i]}-${seasons[j]}`);
      i = j;
    }
    return parts.join(", ");
  }
  var inSeasons = (seasons) => !seasons?.length ? "" : ` in ${PERIOD.name}${seasons.length === 1 ? "" : "s"} ${seasonsText(seasons)}`;
  var during = (asked, seasons) => asked === undefined || seasons.some((s) => asked.includes(s));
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
  var OWN_FORM = new Set(KINDS.flatMap((k) => k.words.split(" ")).filter((w) => isStopword(stem(w)) && !isStopword(w)));
  var key = (w) => OWN_FORM.has(w) ? w : stem(w);
  var KIND_BY_WORD = new Map;
  for (const k of KINDS)
    for (const w of k.words.split(" "))
      KIND_BY_WORD.set(key(w), { label: k.label, ...k.filter });
  var ROLE_BY_WORD = new Map;
  for (const [ws, role] of ROLES)
    for (const w of ws.split(" "))
      ROLE_BY_WORD.set(stem(w), role);
  var ROLE_WORDS = new Set(ROLES.flatMap(([ws]) => ws.split(" ")));
  var firstWord = (ws) => stem(ws.split(" ")[0]);
  var PHRASES = [
    ...SCHEMA.terms.flatMap((t) => (t.phrases ?? []).map((p) => ({ stems: words(p).map(stem), word: firstWord(t.words) }))),
    ...SCHEMA.roles.flatMap((r, i) => (r.phrases ?? []).map((p) => ({ stems: words(p).map(stem), word: firstWord(r.words), role: ROLES[i][1] })))
  ].sort((a, b) => b.stems.length - a.stems.length);
  var PHRASE_STEMS = new Set([...SCHEMA.terms, ...SCHEMA.roles].flatMap((t) => t.phrases ?? []).flatMap((p) => words(p)).filter((w) => !isStopword(w)).map(stem));
  reads([...SCHEMA.terms, ...SCHEMA.roles].flatMap((t) => t.phrases ?? []).flatMap((p) => words(p)));
  var phraseAt = (stems, i) => PHRASES.find((p) => p.stems.every((s, k) => stems[i + k] === s));
  var phraseWordOnly = (word) => {
    const s = stem(word.toLowerCase());
    return PHRASE_STEMS.has(s) && !isStopword(word.toLowerCase()) && !KIND_BY_WORD.has(s) && !ROLE_BY_WORD.has(s) && !GROUP_BY_WORD.has(s) && !ANY_KIND.has(s) && !TAKES_KIND_BEFORE.has(s);
  };
  function phraseLength(ws, i) {
    return phraseAt(ws.map(stem), i)?.stems.length ?? 0;
  }
  function rolePhrase(ws, i) {
    const p = phraseAt(ws.map(stem), i);
    const other = p?.role?.side ? ROLES.map(([, r]) => r).find((r) => r.kind === p.role.kind && !!r.side && r.side !== p.role.side && !r.pattern) : undefined;
    return p?.role && other ? { length: p.stems.length, role: p.role.label, other: other.label } : undefined;
  }
  function otherEnd2(text) {
    const k = toKind(text);
    if (!k)
      return;
    if (!k.side)
      return k.role ? undefined : text;
    return ROLES.map(([, r]) => r).find((r) => !!k.kinds?.includes(r.kind) && !!r.side && r.side !== k.side && !r.pattern)?.label;
  }
  var ACTING = SCHEMA.terms.flatMap((t) => {
    if (!t.subject || t.kinds?.length !== 1)
      return [];
    const end = (side) => ROLES.map(([, r]) => r).find((r) => r.kind === t.kinds[0] && r.side === side && !r.pattern)?.label;
    const [acting, actedOn] = [end(t.subject), end(t.subject === "source" ? "target" : "source")];
    return acting && actedOn ? [{ term: t, ends: [acting, actedOn] }] : [];
  });
  var ACT_BY_STEM = new Map(ACTING.flatMap(({ term, ends }) => term.words.split(" ").filter((w) => !ROLE_WORDS.has(w)).map((w) => [stem(w), ends])));
  var ACT_PHRASES = ACTING.flatMap(({ term, ends }) => (term.phrases ?? []).map((p) => ({ stems: words(p).map(stem), ends })));
  function actEnds(text) {
    const typed = words(text);
    const stems = typed.map(stem);
    if (typed.some((w) => ROLE_WORDS.has(w)) || stems.some((_, i) => phraseAt(stems, i)?.role))
      return;
    const phrase = ACT_PHRASES.find((p) => stems.some((_, i) => p.stems.every((s, k) => stems[i + k] === s)));
    return phrase?.ends ?? stems.map((s) => ACT_BY_STEM.get(s)).find((ends) => !!ends);
  }
  var TAKES_KIND_BEFORE = new Set((SCHEMA.questions.takes_kind_before ?? "").split(/\s+/).filter(Boolean).map(stem));
  var takesKindBefore = (v) => TAKES_KIND_BEFORE.has(stem(words(v).pop() ?? ""));
  function kindWordAlone(v) {
    if (typeof v !== "string")
      return;
    const said = words(v).filter((w) => !isStopword(w));
    const word = said.find((w) => TAKES_KIND_BEFORE.has(stem(w)));
    if (!word || said.some((w) => !TAKES_KIND_BEFORE.has(stem(w)) && KIND_BY_WORD.has(stem(w))))
      return;
    const own = SCHEMA.terms.find((t) => t.words.split(" ").some((w) => stem(w) === stem(word)));
    const listed = own?.words.split(" ") ?? [];
    const before = listed[listed.findIndex((w) => stem(w) === stem(word)) - 1];
    const others = [...new Set(SCHEMA.terms.map((t) => t.type))].filter((t) => t !== own?.type);
    return `"${word}" on its own does not say which kind of relationship. It takes its kind from the word before it${own && before ? `: "${before} ${word}" is ${own.label}` : ""}; other readings are ${others.join(", ")}. Say which.`;
  }
  function unhyphened(text) {
    if (!text.includes("-"))
      return text;
    const inLaw = new RegExp(`^(?:${IN_LAW.source})$`, "i");
    return text.replace(/\b([a-z]+)-([a-z]+)\b/gi, (typed, a, b) => vocabularyForm(a + b) && !(vocabularyForm(a) && vocabularyForm(b)) && !inLaw.test(typed) ? a + b : typed);
  }
  var OF_A_NOUN = (() => {
    const by = new Map;
    for (const p of SCHEMA.terms.filter((t) => t.subject).flatMap((t) => t.phrases ?? [])) {
      const w = words(p);
      if (w.length < 4 || w[w.length - 1] !== "of" || w[w.length - 3] !== "the")
        continue;
      const noun = w[w.length - 2];
      by.set(noun, (by.get(noun) ?? new Set).add(w.slice(0, -3).join(" ")));
    }
    const plural = (n) => n.endsWith("fe") ? n.slice(0, -2) + "ves" : n.endsWith("f") ? n.slice(0, -1) + "ves" : n.endsWith("y") ? n.slice(0, -1) + "ies" : n + "s";
    const either = (xs) => xs.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+")).join("|");
    const forms = (v) => [v, `${v}s`, `${v}ing`, ...v.endsWith("e") ? [`${v.slice(0, -1)}ing`, `${v}d`] : [`${v}ed`]];
    return [...by].map(([noun, verbs]) => ({ noun, N: either([noun, plural(noun)]), plurals: either([plural(noun)]), V: either([...new Set([...verbs].flatMap(forms))].sort((a, b) => b.length - a.length)) }));
  })();
  var OWNER_AS_OBJECT = { their: "them", her: "her", his: "him", whose: "whom", its: "it" };
  var OWNER_AS_SUBJECT = { their: "they", her: "she", his: "he", whose: "who", its: "it" };
  var NOT_IN_AN_OWNER = new Set(["at", "in", "on", "to", "with", "for", "from", "by", "about", "into", "over"]);
  function ownerPhrasesTurned(text) {
    let out = text;
    const isOwner = (w) => w.toLowerCase() in OWNER_AS_OBJECT || /['’]s?$/.test(w);
    const bare = (w, as) => as[w.toLowerCase()] ?? w.replace(/['’]s?$/, "");
    for (const { noun, N, plurals, V } of OF_A_NOUN) {
      const of = `the ${noun} of`;
      out = out.replace(new RegExp(`\\b(?:had|has|have|having)\\s+(?:their|his|her|its)(?:\\s+own)?\\s+(?:${N})\\s+(${V})\\s+by\\b`, "gi"), (_, v) => `were ${v} ${of} by`);
      out = out.replace(new RegExp(`(\\S+)\\s+(?:${N})\\s+((?:(?:had|has|have)\\s+)?(?:was|were|is|are|got|been|being))\\s+(${V})\\s+by\\b`, "gi"), (all, owner, be, v) => isOwner(owner) ? `${bare(owner, OWNER_AS_SUBJECT)} ${be} ${v} ${of} by` : all);
      out = out.replace(new RegExp(`\\bwhose\\s+(?:${N})\\s+(did|does|do|has|have|had|will|would|could|can)\\s+([^,.;:?!]+?)\\s+(${V})\\b`, "gi"), (_, aux, who, v) => `whom ${aux} ${who} ${v} ${of}`);
      out = out.replace(new RegExp(`\\b(${V})\\s+((?:[^\\s,.;:?!]+\\s+){0,4}?)([^\\s,.;:?!]+)\\s+(?:${N})\\b`, "gi"), (all, v, before, owner) => isOwner(owner) && !words(before).some((w) => NOT_IN_AN_OWNER.has(w)) ? `${v} ${of} ${before}${bare(owner, OWNER_AS_OBJECT)}` : all);
      out = out.replace(new RegExp(`\\b(${V})\\s+the\\s+(?:${plurals})\\s+of\\b`, "gi"), (_, v) => `${v} ${of}`);
    }
    return out;
  }
  var PARTICLES = new Set(["off", "out", "in", "up", "down", "away", "over"]);
  var OBJECT_PRONOUN = /^(?:(?:any|all|each|one|some|both|none|either|neither)\s+of\s+)?(?:them|him|her|it|us|me|you)$/i;
  var PARTICLE_VERBS = SCHEMA.terms.filter((t) => t.subject).flatMap((t) => t.phrases ?? []).map((p) => words(p)).filter((w) => w.length === 2 && PARTICLES.has(w[1]));
  function particlesJoined(text) {
    let out = text;
    for (const [verb, particle] of PARTICLE_VERBS) {
      const v = verb;
      const V = [v, `${v}s`, `${v}ing`, ...v.endsWith("e") ? [`${v.slice(0, -1)}ing`, `${v}d`] : [`${v}ed`]].join("|");
      out = out.replace(new RegExp(`\\b(${V})\\s+((?:[^\\s,.;:?!]+\\s+){0,2}?[^\\s,.;:?!]+)\\s+${particle}\\b`, "gi"), (all, verbForm, object) => OBJECT_PRONOUN.test(object) || object.split(/\s+/).every((w) => /^[A-Z]/.test(w)) ? `${verbForm} ${particle} ${object}` : all);
    }
    return out;
  }
  var IN_LAW = /\b(?:(?:step)?(?:mother|father|sister|brother|son|daughter|parents?)[- ]in[- ]laws?|in-?laws?)\b/gi;
  var ANY_WORDS = ["relationship", "relationships", "connection", "connections", "connected", "tie", "ties", "link", "links", "everyone", "all", "any", "people"];
  var ANY_KIND = new Set(ANY_WORDS.map(stem));
  var TIE_WORDS = new Map(SCHEMA.terms.flatMap((t) => wordList(t.ties ?? "").map((w) => [w, t.type])));
  var tieNamed = (word) => TIE_WORDS.get(word.toLowerCase());
  var namesAnyKind = (word) => ANY_KIND.has(stem(word.toLowerCase()));
  function vocabularyStem(word) {
    const s = key(word.toLowerCase());
    return KIND_BY_WORD.has(s) || ROLE_BY_WORD.has(s) || GROUP_BY_WORD.has(s) || ANY_KIND.has(s) || TAKES_KIND_BEFORE.has(s) || (PHRASE_STEMS.has(s) || GROUP_PHRASE_STEMS.has(s)) && !isStopword(word.toLowerCase()) ? s : undefined;
  }
  function formsOf(word) {
    const w = word.toLowerCase();
    const cut = w.slice(0, -1);
    const last = w.slice(-1);
    if (isStopword(w))
      return [w];
    const verb = VERB_STEMS.has(stem(w));
    const forms = [w];
    if (["s", "ed", "ing"].some((ending) => w === stem(w) + ending))
      forms.push(stem(w));
    if (/(?:s|x|z|ch|sh)$/.test(w))
      forms.push(`${w}es`);
    else if (last === "y" && !/[aeiou]y$/.test(w))
      forms.push(`${cut}ies`);
    else
      forms.push(`${w}s`);
    if (w.endsWith("ic"))
      forms.push(`${w}ally`);
    if (verb && last === "e")
      forms.push(`${w}d`, `${cut}ing`);
    else if (verb && last === "y" && !/[aeiou]y$/.test(w))
      forms.push(`${cut}ied`, `${w}ing`);
    else if (verb) {
      forms.push(`${w}ed`, `${w}ing`);
      if (/[^aeiou][aeiou][^aeiouwxy]$/.test(w))
        forms.push(`${w}${last}ed`, `${w}${last}ing`);
    }
    return forms.filter((f) => stem(f) === stem(w));
  }
  var forms;
  function vocabularyForm(word) {
    forms ??= new Set([
      ...KINDS.map((k) => k.words),
      ...ROLES.map(([ws]) => ws),
      ...GROUPS.map(([, ws]) => ws),
      SCHEMA.questions.whole_kind,
      SCHEMA.questions.takes_kind_before ?? "",
      ...ANY_WORDS,
      ...[...SCHEMA.terms, ...SCHEMA.roles].flatMap((t) => t.phrases ?? []).flatMap((p) => words(p)).filter((w) => !isStopword(w)),
      ...GROUP_PHRASE_WORDS
    ].flatMap((ws) => ws.split(/\s+/).filter(Boolean)).flatMap(formsOf));
    const w = word.toLowerCase();
    return forms.has(w) ? vocabularyStem(w) : undefined;
  }
  function toKind(said) {
    if (typeof said !== "string")
      return null;
    const v = unhyphened(said);
    const own = KINDS.find((k) => k.label === v.trim().toLowerCase());
    if (own)
      return { label: own.label, ...own.filter };
    const alternatives = v.split(/,|\/|\b(?:or|and)\b/i).filter((s) => s.trim());
    if (alternatives.length > 1) {
      const read = alternatives.map(oneKind).filter((k) => !!k);
      if (read.length === 1)
        return read[0];
      if (read.length > 1) {
        const lead = v.slice(0, v.indexOf(alternatives[0]) + alternatives[0].length).trim().split(/\s+/).slice(0, -1).join(" ");
        const each = lead ? alternatives.map((a, i) => oneKind(i ? `${lead} ${a}` : a)).filter((k) => !!k) : [];
        return together(read) ?? (each.length === read.length ? together(each) : undefined);
      }
    }
    return oneKind(v);
  }
  function together(found) {
    const distinct = found.filter((k, i) => found.findIndex((o) => o.label === k.label) === i);
    const first = distinct[0];
    if (distinct.length === 1)
      return first;
    if (distinct.some((k) => k.type !== first.type))
      return;
    const whole = distinct.find((k) => !k.kinds && !k.pattern);
    if (whole)
      return whole;
    const termOf = (k) => KINDS.find((t) => t.filter.kinds === k.kinds);
    const term = termOf(first);
    if (term && distinct.every((k) => termOf(k) === term)) {
      const filter = { label: term.label, ...term.filter };
      if (!first.side || distinct.some((k) => k.side !== first.side))
        return filter;
      const general = ROLES.map(([, r]) => r).find((r) => !!term.filter.kinds?.includes(r.kind) && r.side === first.side && !r.pattern);
      return general ? { ...filter, label: `${term.label.split(" (")[0]} (${general.label})`, side: first.side } : undefined;
    }
    const plain = (k) => !!k.kinds && !k.side && !k.role && !k.must && !k.derive && k.kinds.every((name) => !DIRECTED_KINDS.includes(name) && oneKind(name)?.kinds === k.kinds);
    if (!distinct.every(plain))
      return;
    const typeLabel = KINDS.find((t) => t.filter.type === first.type && !t.filter.kinds)?.label ?? first.type;
    const kinds = [...new Set(distinct.flatMap((k) => k.kinds))];
    const all = (key) => {
      const sources = distinct.map((k) => k[key]?.source);
      return sources.every((s) => s) ? { [key]: new RegExp(sources.join("|"), "i") } : {};
    };
    return { label: `${typeLabel} (${kinds.join(" or ")})`, type: first.type, kinds, ...all("pattern"), ...all("mention") };
  }
  function oneKind(v) {
    const text = v.replace(IN_LAW, "inlaw").replace(/co-work/gi, "cowork");
    const toks = [];
    const typed = words(text);
    const stems = typed.map(stem);
    for (let i = 0;i < stems.length; i++) {
      const p = phraseAt(stems, i);
      toks.push(p ? p.word : key(typed[i]));
      if (p)
        i += p.stems.length - 1;
    }
    const content = toks.filter((t) => !isStopword(t)).filter((t, i, all) => !(i > 0 && TAKES_KIND_BEFORE.has(t) && KIND_BY_WORD.has(all[i - 1]) && !TAKES_KIND_BEFORE.has(all[i - 1])));
    if (!content.length)
      return null;
    if (content.some((t) => TAKES_KIND_BEFORE.has(t)) && !content.some((t) => !TAKES_KIND_BEFORE.has(t) && KIND_BY_WORD.has(t)))
      return;
    const found = content.map((t) => KIND_BY_WORD.get(t)).filter((k) => !!k);
    let best = found.find((k) => k.kinds) ?? found[0];
    if (!best)
      return content.every((t) => ANY_KIND.has(t)) ? null : undefined;
    const how = typed.map((w) => /.{4}ally$/.test(w) ? KIND_BY_WORD.get(key(w)) : undefined).find((k) => k && !k.kinds);
    if (how && found.every((k) => k.type === how.type))
      return how;
    for (const other of found) {
      if (!other.kinds || other.label === best.label)
        continue;
      const ended = (a, b) => a.kinds.every((k) => b.kinds.some((earlier) => formerOf(earlier).includes(k)));
      if (ended(other, best))
        best = other;
      else if (!ended(best, other))
        return;
    }
    const roles = content.map((t) => ROLE_BY_WORD.get(t)).filter((r) => !!r && !!best.kinds?.includes(r.kind));
    const role = roles.find((r) => r.pattern) ?? roles[0];
    if (!role)
      return best;
    if (roles.some((r) => r.side && role.side && r.side !== role.side))
      return;
    const others = ROLES.map(([, r]) => r).filter((r) => r.kind === role.kind && r.side === role.side && r.label !== role.label && r.pattern).map((r) => r.pattern);
    return {
      ...best,
      label: `${best.label.split(" (")[0]} (${role.label})`,
      ...role.side ? { side: role.side } : {},
      ...role.pattern ? { role: { label: role.label, pattern: role.pattern, others } } : {}
    };
  }
  var GROUPS = Object.entries(SCHEMA.groups);
  var GROUP_BY_WORD = new Map;
  for (const [g, ws] of GROUPS)
    for (const w of ws.split(" "))
      GROUP_BY_WORD.set(stem(w), g);
  var GROUP_PHRASES = Object.entries(SCHEMA.group_phrases ?? {}).flatMap(([group, phrases]) => phrases.map((p) => ({ stems: words(p).map(stem), group }))).sort((a, b) => b.stems.length - a.stems.length);
  var GROUP_PHRASE_WORDS = Object.values(SCHEMA.group_phrases ?? {}).flat().flatMap((p) => words(p)).filter((w) => !isStopword(w));
  var GROUP_PHRASE_STEMS = new Set(GROUP_PHRASE_WORDS.map(stem));
  reads(GROUP_PHRASE_WORDS);
  var groupPhraseAt = (stems, i) => GROUP_PHRASES.find((p) => p.stems.every((s, k) => stems[i + k] === s));
  function groupPhrasesJoined(text) {
    const raw = text.split(/\s+/).filter(Boolean);
    const one = raw.map((w) => words(w));
    const stems = one.map((ws) => ws.length === 1 ? stem(ws[0]) : "");
    const out = [];
    for (let i = 0;i < raw.length; i++) {
      const n = groupPhraseAt(stems, i)?.stems.length ?? 0;
      const inner = raw.slice(i, i + n - 1);
      if (n < 2 || inner.some((w) => !/^[a-z]+$/i.test(w))) {
        out.push(raw[i]);
        continue;
      }
      out.push(raw.slice(i, i + n).join("-"));
      i += n - 1;
    }
    return out.join(" ");
  }
  function groupPhraseLength(ws, i) {
    return groupPhraseAt(ws.map(stem), i)?.stems.length ?? 0;
  }
  var KIND_WORDS = KINDS.flatMap((k) => k.words.split(" "));
  var PLAIN_FORMS = new Set(KIND_WORDS.filter((w) => !/(ed|ings?)$/.test(w)).map(stem));
  var VERB_STEMS = new Set(KIND_WORDS.filter((w) => /(ed|ing)$/.test(w)).map(stem).filter((w) => PLAIN_FORMS.has(w)));
  function namesPeople(v) {
    const w = words(v).pop() ?? "";
    return ROLE_BY_WORD.has(stem(w)) || GROUP_BY_WORD.has(stem(w)) || w.length > 3 && /[^s]s$/.test(w) && !VERB_STEMS.has(stem(w));
  }
  function inflected(v) {
    const w = words(v).pop() ?? "";
    return /(ed|ing)$/.test(w) && PLAIN_FORMS.has(stem(w));
  }
  function toGroup(v, known = []) {
    if (typeof v !== "string")
      return;
    const toks = words(unhyphened(v)).map(stem);
    const knownByStem = new Map([...known].map((g) => [stem(g.toLowerCase()), g]));
    for (let i = 0;i < toks.length; i++) {
      const phrase = groupPhraseAt(toks, i);
      if (phrase)
        return phrase.group;
    }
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
  var wordSets = new WeakMap;
  function storyWords(kg) {
    let set = wordSets.get(kg);
    if (!set) {
      set = new Set;
      for (const rel of kg.relationships)
        for (const t of words([rel.description, rel.type, rel.kind ?? "", ...rel.evidence.flatMap((e) => [e.claim ?? "", e.quote ?? ""])].join(" ")))
          set.add(t);
      wordSets.set(kg, set);
    }
    return set;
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
      if (opts.seasons && !d.rel.seasons.some((s) => opts.seasons.includes(s)))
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
  function relHit(kg, r, seasons) {
    const prefixes = (seasons ?? []).map((s) => `S${String(s).padStart(2, "0")}`);
    const asked = (e) => Number(prefixes.some((p) => e.episode.startsWith(p)));
    const ranked = [...r.evidence].sort((a, b) => Number(!!b.quote) - Number(!!a.quote) || asked(b) - asked(a));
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
    for (const g of partial.groups ?? []) {
      nodes.add(g.start.id);
      for (const p of g.people)
        nodes.add(p.character.id);
    }
    for (const t of partial.tally ?? [])
      nodes.add(t.character.id);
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
      ...partial.show ? { show: partial.show } : {},
      ...partial.groups ? { groups: partial.groups } : {},
      ...partial.tally ? { tally: partial.tally } : {},
      ...partial.answer ? { answer: partial.answer } : {},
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
    const { seasons: s, unread, every } = readSeasons(v);
    if (every && !unread)
      return;
    if (!s?.length || !s.every(inPeriod)) {
      misread.push("season");
      notes.push(`Season ${JSON.stringify(v)} is not one of ${PERIOD.first} to ${PERIOD.last}, so all seasons are shown.`);
      return;
    }
    if (unread) {
      misread.push("season");
      notes.push(`In ${JSON.stringify(v)}, "${unread}" was not understood; this shows ${PERIOD.name}${s.length === 1 ? "" : "s"} ${seasonsText(s)}.`);
    }
    return s;
  }
  var seasonGiven = (args) => {
    const given = (v) => v !== undefined && v !== null && v !== "";
    return given(args.season) ? args.season : args.seasons;
  };
  var saidSeasons = (s) => s.length === 1 ? s[0] : seasonsText(s);
  function limitArg(v, notes, misread) {
    if (v === undefined || v === null || v === "")
      return;
    const n = typeof v === "number" ? v : typeof v === "string" && /^\s*\d+\s*$/.test(v) ? Number(v) : NaN;
    if (!Number.isInteger(n) || n < 1) {
      misread.push("limit");
      notes.push(`Limit ${JSON.stringify(v)} is not a whole number of at least 1, so the usual number is shown.`);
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
  function applyKind(kg, rels, k, self, notes, strict = false) {
    const ofType = rels.filter((r) => r.type === k.type);
    if (!k.kinds && !k.pattern)
      return ofType;
    let fine = ofType.filter((r) => r.kind ? k.kinds?.includes(r.kind) && (!k.must || k.must.test(r.description)) : !strict && k.pattern?.test(`${r.description} ${r.id}`));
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
      const role = k.role;
      const said = (r) => role.pattern.test(r.description);
      const kept = fine.filter((r) => said(r) || !role.others.some((p) => p.test(r.description)));
      const unsaid = kept.filter((r) => !said(r)).length;
      if (unsaid)
        notes.push(unsaid === kept.length ? `The descriptions do not say which of these is the ${role.label}.` : `${unsaid} of these ${unsaid === 1 ? "is" : "are"} included because the description does not say who is the ${role.label}.`);
      fine = kept;
    }
    const open = fine.filter((r) => unsure.has(r)).length;
    if (open)
      notes.push(`${open === fine.length ? open === 1 ? "This relationship is" : "These relationships are" : `${open} of these ${open === 1 ? "is" : "are"}`} recorded without saying who is the parent and who the child, so ${open === 1 ? "it" : "they"} may be the other way round.`);
    if (strict || fine.length || worded || !ofType.length || ofType.some((r) => r.kind))
      return fine;
    notes.push(`Nothing is recorded specifically as ${k.label}; showing every ${k.type} relationship instead.`);
    return ofType;
  }
  function tiesOf(kg, c, kind, seasons, notes, strict = false) {
    let rels = (kg.edgesOf.get(c.id) ?? []).filter((r) => during(seasons, r.seasons));
    if (!kind)
      return { rels, found: [] };
    const ended = seasons === undefined ? (kind.kinds ?? []).flatMap(formerOf).filter((k) => !kind.kinds.includes(k)) : [];
    rels = applyKind(kg, rels, ended.length ? { ...kind, kinds: [...kind.kinds, ...ended] } : kind, c.id, notes, strict);
    if (rels.some((r) => r.kind && ended.includes(r.kind)))
      notes.push(`No ${PERIOD.name} was asked for, so the ones recorded as ended are counted too (${ended.join(", ")}).`);
    if (!kind.derive)
      return { rels, found: [] };
    if (kind.derive === "grandparent" || kind.derive === "grandchild") {
      const wantElder = kind.derive === "grandparent";
      rels = rels.filter((r) => {
        const them = kg.byId.get(r.source === c.id ? r.target : r.source);
        const elder = isGrandparentOf(kg, them.id, c.id) ? true : isGrandparentOf(kg, c.id, them.id) ? false : them.group === "child" !== (c.group === "child") ? c.group === "child" : undefined;
        return elder === undefined || elder === wantElder;
      });
    }
    return { rels, found: inferKin(kg, c, kind.derive, seasons) };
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
    const season = seasonArg(seasonGiven(args), notes, misread);
    if (season !== undefined)
      understood.season = saidSeasons(season);
    const kind = toKind(args.kind);
    if (kind) {
      understood.kind = kind.label;
    } else if (kind === undefined) {
      misread.push("kind");
      notes.push(kindWordAlone(args.kind) ?? `"${String(args.kind)}" is not a kind of relationship I recognise, so every kind is shown.`);
    }
    const { rels, found } = tiesOf(kg, c, kind ?? null, season, notes);
    const other = (r) => r.source === c.id ? r.target : r.source;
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
    const scope = `${kind ? `${kind.label} ` : ""}relationship${total === 1 ? "" : "s"}${inSeasons(season)}`;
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
  function shortestPaths(kg, a, b, seasons = undefined, limit = 3) {
    const dist = new Map([[a, 0]]);
    const parents = new Map;
    let frontier = [a];
    while (frontier.length && !dist.has(b)) {
      const next = [];
      for (const id of frontier) {
        for (const r of kg.edgesOf.get(id) ?? []) {
          if (!during(seasons, r.seasons))
            continue;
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
    const misread = [];
    const asked = seasonGiven(args);
    if (a === b && mb.alternatives[0])
      b = mb.alternatives[0];
    if (a === b)
      return relationshipsOf(kg, { character: a.id, kind: args.kind, season: asked });
    if (ma.alternatives.length)
      notes.push(also(ma.alternatives));
    const otherB = mb.alternatives.filter((c) => c !== b);
    if (otherB.length)
      notes.push(also(otherB));
    const season = seasonArg(asked, notes, misread);
    const where = inSeasons(season);
    const understood = { first: a.name, second: b.name, ...season ? { season: saidSeasons(season) } : {} };
    const both = [charHit(a), charHit(b)];
    const ever = (kg.edgesOf.get(a.id) ?? []).filter((r) => r.source === b.id || r.target === b.id);
    const kind = toKind(args.kind);
    if (kind === undefined) {
      misread.push("kind");
      notes.push(kindWordAlone(args.kind) ?? `"${String(args.kind)}" is not a kind of relationship I recognise, so everything between the two is shown.`);
    } else if (kind) {
      understood.kind = kind.label;
      const between = (c, o) => {
        const { rels, found } = tiesOf(kg, c, kind, season, [], true);
        return { rels: rels.filter((r) => r.source === o.id || r.target === o.id), found: found.filter((i) => i.other === o) };
      };
      const [ofA, ofB] = [between(a, b), between(b, a)];
      const rels = [...new Set([...ofA.rels, ...ofB.rels])].sort((x, y) => (x.seasons[0] ?? 9) - (y.seasons[0] ?? 9) || typeOrder(x.type) - typeOrder(y.type));
      const found = ofA.found.length ? ofA.found : ofB.found;
      const others = ever.filter((r) => !rels.includes(r));
      if (others.length)
        notes.push(`Not shown: ${plural(others.length, "other relationship")} recorded between them. Ask without the kind to see ${others.length === 1 ? "it" : "them"}.`);
      const follows = found.map((i) => ` It follows from other relationships that ${i.other.name} is ${i.self.name}'s ${i.label}.`).join("");
      return result(tool, {
        summary: `${a.name} and ${b.name} have ${rels.length ? plural(rels.length, `${kind.label} relationship`) : `no ${kind.label} relationship`} recorded between them${where}.${follows}`,
        understood,
        characters: both,
        relationships: rels.map((r) => relHit(kg, r, season)),
        ...inferredHits(kg, found, rels, season),
        notes,
        misread
      });
    }
    const direct = ever.filter((r) => during(season, r.seasons));
    const outside = ever.filter((r) => !direct.includes(r));
    const elsewhere = `${plural(outside.length, "relationship")} between them ${outside.length === 1 ? "is" : "are"} recorded${inSeasons([...new Set(outside.flatMap((r) => r.seasons))].sort((x, y) => x - y))}`;
    const kin = inferBetween(kg, a, b);
    const byInference = kin ? `It follows from other relationships that ${b.name} is ${a.name}'s ${kin.label}.` : "";
    if (kin && season)
      notes.push("The family tie that follows from other relationships is not limited to the season asked for.");
    if (direct.length) {
      const sorted = [...direct].sort((x, y) => (x.seasons[0] ?? 9) - (y.seasons[0] ?? 9) || typeOrder(x.type) - typeOrder(y.type));
      if (outside.length)
        notes.push(`Not shown: ${elsewhere}.`);
      return result(tool, {
        summary: `${a.name} and ${b.name} are directly connected by ${plural(sorted.length, "relationship")}${where}.${byInference && ` ${byInference}`}`,
        understood,
        characters: both,
        relationships: sorted.map((r) => relHit(kg, r, season)),
        ...inferredHits(kg, kin ? [kin] : [], sorted),
        notes,
        misread
      });
    }
    if (outside.length) {
      return result(tool, {
        summary: `${a.name} and ${b.name} have no relationship recorded${where}. ${elsewhere[0].toUpperCase()}${elsewhere.slice(1)}.${byInference && ` ${byInference}`}`,
        understood,
        characters: both,
        ...inferredHits(kg, kin ? [kin] : [], []),
        notes: [...notes, "Ask without the season to see them."],
        misread
      });
    }
    if (kin) {
      return result(tool, {
        summary: `${a.name} and ${b.name} have no relationship recorded between them. ${byInference}`,
        understood,
        characters: both,
        ...inferredHits(kg, [kin], []),
        notes,
        misread
      });
    }
    const paths = shortestPaths(kg, a.id, b.id, season);
    if (!paths.length) {
      const linked = !!season && shortestPaths(kg, a.id, b.id).length > 0;
      return result(tool, {
        summary: `${a.name} and ${b.name} are not connected in the graph${where}.${linked ? " They are connected through others when every season is counted." : ""}`,
        understood,
        characters: both,
        notes,
        misread
      });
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
      summary: `${a.name} and ${b.name} have no direct relationship${where}; the shortest link is through ${plural(paths[0].length - 1, "other character")}.`,
      understood,
      characters: both,
      relationships: rels.map((r) => relHit(kg, r, season)),
      paths: paths.map((p) => p.map((r) => r.id)),
      notes,
      misread
    });
  }
  function listCharacters(kg, args) {
    const tool = "list_characters";
    const notes = [];
    const misread = [];
    const understood = {};
    let chars = kg.characters;
    const season = seasonArg(seasonGiven(args), notes, misread);
    if (season !== undefined) {
      chars = chars.filter((c) => during(season, c.seasons));
      understood.season = saidSeasons(season);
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
      summary: `${sorted.length || "No"} ${what}${inSeasons(season)}.`,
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
    const season = seasonArg(seasonGiven(args), notes, misread);
    const given = typeof args.kind === "string" && args.kind.trim() !== "";
    const kind = given ? toKind(args.kind) : null;
    if (given && kind === undefined) {
      return result(tool, {
        ok: false,
        summary: `"${String(args.kind)}" is not a kind of relationship I recognise.`,
        notes: [...kindWordAlone(args.kind) ? [kindWordAlone(args.kind)] : [], "Kinds: married, divorced, parents, siblings, in-laws, dating, affairs, friends, neighbors, rivals, enemies, killed, employers, coworkers; or a type: family, romantic, antagonistic, employment."],
        misread: ["kind"]
      });
    }
    if (!kind && season === undefined) {
      return result(tool, { ok: false, summary: "Give a kind of relationship, a season, or both.", notes, misread });
    }
    if (season !== undefined)
      understood.season = saidSeasons(season);
    if (kind)
      understood.kind = kind.side && !kind.role ? kind.label.replace(/ \(.*\)$/, kind.kinds?.[0] ? ` (${kind.kinds[0]})` : "") : kind.label;
    const pool = kg.relationships.filter((r) => during(season, r.seasons));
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
    const where = inSeasons(season);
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
    const season = seasonArg(seasonGiven(args), notes, misread);
    const understood = { text };
    if (season !== undefined)
      understood.season = saidSeasons(season);
    if (!text)
      return result(tool, { ok: false, summary: "No search words were given.", understood, notes, misread });
    const everything = typeof args.limit === "string" && /^\s*(all|every(thing)?)\s*$/i.test(args.limit);
    const asked = everything ? Infinity : limitArg(args.limit, notes, misread);
    const { hits, total } = searchRelationships(kg, text, { ...season !== undefined ? { seasons: season } : {}, ...asked !== undefined ? { limit: asked } : {} });
    if (asked !== undefined)
      understood.limit = everything ? total : asked;
    const where = inSeasons(season);
    return result(tool, {
      summary: !hits.length ? `Nothing in the graph mentions "${text}"${where}.` : hits.length < total ? `Showing the best ${hits.length} of ${total} relationships that mention "${text}"${where}. Give a limit of ${total} to see them all.` : `${plural(hits.length, "relationship")} mention${hits.length === 1 ? "s" : ""} "${text}"${where}, best match first.`,
      understood,
      relationships: hits.map((h) => ({ ...relHit(kg, h.rel, season), score: Math.round(h.score * 100) / 100 })),
      total,
      notes,
      misread
    });
  }
  // src/core/answer.ts
  var uniq = (ids) => [...new Set(ids)];
  function peopleOf(res) {
    switch (res.tool) {
      case "follow_relationships": {
        const a = res.answer;
        if (!a)
          return;
        if ("people" in a)
          return uniq(Object.values(a.people).flat());
        if ("common" in a)
          return a.common;
        if ("none" in a)
          return a.none;
        if ("members" in a)
          return a.members;
        if ("counts" in a)
          return uniq((res.groups ?? []).flatMap((g) => g.people.map((p) => p.character.id)));
        if ("ranking" in a)
          return (res.tally ?? []).map((t) => t.character.id);
        return res.characters.map((c) => c.id);
      }
      case "relationships_of": {
        const self = res.characters[0]?.id;
        if (!self)
          return;
        return uniq([...res.relationships.map((r) => r.source.id === self ? r.target.id : r.source.id), ...(res.inferred ?? []).map((i) => i.other.id)]);
      }
      case "list_characters":
        return res.characters.map((c) => c.id);
      case "list_relationships":
        return uniq(res.relationships.flatMap((r) => [r.source.id, r.target.id]));
      default:
        return;
    }
  }
  function countOf(res) {
    const a = res.tool === "follow_relationships" ? res.answer : undefined;
    if (a && "count" in a)
      return a.count;
    if (a && "counts" in a) {
      const each = Object.values(a.counts);
      return each.length === 1 ? each[0] : undefined;
    }
    return peopleOf(res)?.length;
  }
  function topOf(res) {
    const a = res.tool === "follow_relationships" ? res.answer : undefined;
    if (!a || !("ranking" in a))
      return;
    const first = a.ranking[0];
    if (!first)
      return { ids: [], n: 0 };
    return { ids: a.ranking.filter(([, n]) => n === first[1]).map(([id]) => id), n: first[1] };
  }
  function relationshipsOf2(res) {
    switch (res.tool) {
      case "connection_between":
        return res.paths?.length ? [] : res.relationships.map((r) => r.id);
      case "relationships_of":
      case "list_relationships":
        return res.relationships.map((r) => r.id);
      default:
        return;
    }
  }
  function answerOf(res, type) {
    if (type === "people") {
      const ids = peopleOf(res);
      return ids && { ids };
    }
    if (type === "count") {
      const n = countOf(res);
      return n === undefined ? undefined : { n };
    }
    if (type === "top")
      return topOf(res);
    if (type === "relationships") {
      const ids = relationshipsOf2(res);
      return ids && { ids };
    }
    throw new Error(`unknown answer type ${JSON.stringify(type)}`);
  }
  var shownAs = (res) => {
    const a = res.tool === "follow_relationships" ? res.answer : undefined;
    if (a && "ranking" in a)
      return "top";
    if (a && (("count" in a) || ("counts" in a)))
      return "count";
    return res.tool === "connection_between" || res.tool === "list_relationships" ? "relationships" : "people";
  };
  var equal = (a, b) => {
    if (a.n !== b.n || a.ids === undefined !== (b.ids === undefined))
      return false;
    const [x, y] = [new Set(a.ids ?? []), new Set(b.ids ?? [])];
    return x.size === y.size && [...x].every((id) => y.has(id));
  };
  var countsOf = (res) => {
    const a = res.tool === "follow_relationships" ? res.answer : undefined;
    return a && "counts" in a ? a.counts : undefined;
  };
  var sameCounts = (a, b) => {
    const ids = Object.keys(a);
    return ids.length === Object.keys(b).length && ids.every((id) => a[id] === b[id]);
  };
  function sameAnswer(a, b) {
    const both = [...new Set([shownAs(a), shownAs(b)])].map((type) => [answerOf(a, type), answerOf(b, type)]).filter(([x, y]) => x && y);
    if (both.length)
      return both.every(([x, y]) => equal(x, y));
    const [x, y] = [countsOf(a), countsOf(b)];
    return !!x && !!y && sameCounts(x, y);
  }
  // src/core/model.ts
  var modelCalls = (response) => response.function_calls.length ? response.function_calls : response.suppressed_calls ?? [];

  // src/core/spelling.ts
  var LETTERS = "abcdefghijklmnopqrstuvwxyz";
  var BESIDE = {
    q: "wa",
    w: "qeas",
    e: "wrsd",
    r: "etdf",
    t: "ryfg",
    y: "tugh",
    u: "yihj",
    i: "uojk",
    o: "ipkl",
    p: "ol",
    a: "qwsz",
    s: "awedzx",
    d: "serfxc",
    f: "drtgcv",
    g: "ftyhvb",
    h: "gyujbn",
    j: "huiknm",
    k: "jiolm",
    l: "kop",
    z: "asx",
    x: "zsdc",
    c: "xdfv",
    v: "cfgb",
    b: "vghn",
    n: "bhjm",
    m: "njk"
  };
  var SLIPS = ["swapped", "doubled", "dropped", "beside"];
  function oneSlipFrom(typed) {
    const out = new Map;
    const add = (word, slip) => {
      if (word !== typed && !out.has(word))
        out.set(word, slip);
    };
    const n = typed.length;
    for (let i = 0;i + 1 < n; i++)
      add(typed.slice(0, i) + typed[i + 1] + typed[i] + typed.slice(i + 2), "swapped");
    for (let i = 1;i < n; i++)
      if (typed[i] === typed[i - 1])
        add(typed.slice(0, i) + typed.slice(i + 1), "doubled");
    for (let i = 1;i <= n; i++)
      for (const c of LETTERS)
        add(typed.slice(0, i) + c + typed.slice(i), "dropped");
    for (let i = 1;i < n; i++)
      for (const c of BESIDE[typed[i]] ?? "")
        add(typed.slice(0, i) + c + typed.slice(i + 1), "beside");
    return out;
  }
  var SHORTEST = 4;
  function listed(kg, word) {
    return isRead(word) || isStopword(word) || !!vocabularyForm(word) || isNameWord(kg, word) || isTitle(word) || storyWords(kg).has(word);
  }
  var ENDINGS = [
    ["s", /[^s]$/],
    ["es", /(?:s|x|z|ch|sh|o)$/],
    ["d", /e$/],
    ["ed", /[^e]$/],
    ["ing", /[^e]$/],
    ["r", /e$/],
    ["rs", /e$/],
    ["er", /[^e]$/],
    ["ers", /[^e]$/],
    ["ly", /[^l]$/]
  ];
  function known(kg, word) {
    if (listed(kg, word) || vocabularyStem(word) && (stem(word) !== word || word.length <= SHORTEST))
      return true;
    return ENDINGS.some(([ending, after]) => {
      const base = word.slice(0, -ending.length);
      return word.endsWith(ending) && base.length >= SHORTEST && after.test(base) && listed(kg, base);
    });
  }
  function meaning(kg, word) {
    const stem = vocabularyForm(word);
    const kind = stem ? toKind(word) : undefined;
    if (stem)
      return `vocabulary ${kind ? kind.label : stem}`;
    if (isRead(word))
      return `rule ${word}`;
    if (isNameWord(kg, word))
      return `name ${word}`;
    return isStopword(word) ? "filler" : undefined;
  }
  var LESS = "less";
  var nameOnly = (kg, word) => meaning(kg, word) === `name ${word}`;
  function bySound(kg, typed, may) {
    const swapped = may.filter((w) => nameOnly(kg, w) && w[0] !== typed[0]);
    if (!swapped.length)
      return may;
    const rivals = nameWordsByVowel(kg, typed).filter((w) => w.length >= SHORTEST && nameOnly(kg, w) && !may.includes(w));
    if (!rivals.length)
      return may;
    const who = resolveName(kg, typed)?.character;
    const meant = who ? [...swapped, ...rivals].filter((w) => bearsWord(kg, who, w)) : [];
    const rest = may.filter((w) => !swapped.includes(w));
    return meant.length === 1 ? [...rest, meant[0]] : [...may, ...rivals];
  }
  function nearWords(kg, typed) {
    const word = typed.toLowerCase();
    if (word.endsWith(LESS) && !known(kg, word)) {
      const base = nearWords(kg, word.slice(0, -LESS.length)).filter((w) => vocabularyForm(w));
      if (base.length)
        return base.map((w) => w + LESS);
    }
    if (word.length < SHORTEST - 1 || !/^[a-z]+$/.test(word) || known(kg, word))
      return [];
    const byMeaning = new Map;
    for (const [candidate, slip] of oneSlipFrom(word)) {
      if (candidate.length < SHORTEST)
        continue;
      const key = meaning(kg, candidate);
      if (!key)
        continue;
      const rank = SLIPS.indexOf(slip);
      const prior = byMeaning.get(key);
      if (!prior || rank < prior.rank)
        byMeaning.set(key, { word: candidate, rank });
    }
    if ([...byMeaning.keys()].every((key) => key === "filler"))
      return [];
    return [...byMeaning.values()].sort((a, b) => a.rank - b.rank).map((c) => c.word);
  }
  function strange(kg, typed, capital = false) {
    const word = typed.toLowerCase();
    return /^[a-z]+$/.test(word) && !known(kg, word) && ![...oneSlipFrom(word).keys()].some((c) => known(kg, c) && !(capital && isStopword(c)));
  }
  var JOINS_NAMES = new Set(["and", "or", "vs", "versus", "&"]);
  function respell(kg, question) {
    const first = respellOnce(kg, question);
    if (!first.respelt.length)
      return first;
    const second = respellOnce(kg, first.text);
    return { text: second.text, respelt: [...first.respelt, ...second.respelt], unread: second.unread };
  }
  function respellOnce(kg, question) {
    const mentions = findMentions(kg, question);
    const respelt = [];
    const unread = [];
    const tokens = question.split(/\s+/).filter(Boolean);
    const bare = (k) => (tokens[k] ?? "").replace(/['’]s?(?=\W*$)/, "").replace(/^\W+|\W+$/g, "");
    const named = (word, i) => {
      const [p2, p1, n1, n2] = [bare(i - 2), bare(i - 1), bare(i + 1), bare(i + 2)];
      const ends = /[,;:.?!]\W*$/;
      const before = p1 && (!ends.test(tokens[i - 1]) || isTitle(p1));
      const after = n1 && !ends.test(tokens[i]);
      return !!before && isNameSpan(kg, [p1, word]) || !!after && isNameSpan(kg, [word, n1]) || !!before && !!after && isNameSpan(kg, [p1, word, n1]) || !!before && !!p2 && isNameSpan(kg, [p2, p1, word]) || !!after && !!n2 && isNameSpan(kg, [word, n1, n2]);
    };
    const familyAfter = (i) => {
      const next = mentions.find((m) => m.start === i + 1);
      return next && familyNameAlone(next);
    };
    let i = -1;
    const text = question.replace(/\S+/g, (token) => {
      i++;
      const at = i;
      if (mentions.some((m) => at >= m.start && at < m.end))
        return token;
      const inMention = (k) => mentions.some((m) => k >= m.start && k < m.end);
      const joined = JOINS_NAMES.has(bare(at - 1).toLowerCase()) && inMention(at - 2) || JOINS_NAMES.has(bare(at + 1).toLowerCase()) && inMention(at + 2);
      const starts = at === 0 || /[.?!]\W*$/.test(tokens[at - 1]) && !isTitle(bare(at - 1));
      const possessive = /['’]s?\W*$/.test(token);
      return token.replace(/[A-Za-z]+/g, (run, offset) => {
        const typed = run.toLowerCase();
        let may = nearWords(kg, typed);
        const family = offset === 0 && run.length > 1 && !possessive && !/[,;:.?!]\W*$/.test(token) && !known(kg, typed) ? familyAfter(at) : undefined;
        const firsts = family ? [...new Set(familyMembersNear(kg, typed, family).map((m) => m.first))] : [];
        if (firsts.length === 1) {
          if (!respelt.some((r) => r.typed === typed))
            respelt.push({ typed, read: firsts[0] });
          return /^[A-Z]/.test(run) ? firsts[0][0].toUpperCase() + firsts[0].slice(1) : firsts[0];
        }
        if (!may.length) {
          if (family && !unread.some((u) => u.typed === typed))
            unread.push({ typed, may: firsts });
          return run;
        }
        const withNeighbours = (words) => words.filter((w) => isNameWord(kg, w) && named(w, at));
        let inName = withNeighbours(may);
        if (!inName.length && !isTitle(bare(at - 1)))
          inName = withNeighbours(may = bySound(kg, typed, may));
        if (inName.length === 1)
          may = inName;
        else {
          const marked = joined || possessive && offset === 0 || !starts && /^[A-Z][a-z]/.test(run);
          const names = may.filter((w) => nameOnly(kg, w));
          if (!marked)
            may = may.filter((w) => !names.includes(w));
          if (!may.length) {
            if (!mentions.length && !unread.some((u) => u.typed === typed))
              unread.push({ typed, may: names });
            return run;
          }
        }
        if (may.length > 1) {
          if (!unread.some((u) => u.typed === typed))
            unread.push({ typed, may });
          return run;
        }
        const read = may[0];
        if (!respelt.some((r) => r.typed === typed))
          respelt.push({ typed, read });
        return /^[A-Z]/.test(run) ? read[0].toUpperCase() + read.slice(1) : read;
      });
    });
    return { text, respelt, unread };
  }

  // src/core/follow.ts
  var TOOL = "follow_relationships";
  var SHOW_WORDS = {
    list: "list show who whom people names name",
    count: "count many number total",
    rank: "rank ranking ranked most fewest least top more",
    common: "common both share shared sharing overlap mutual",
    none: "none never no without nobody zero"
  };
  var SHOW_BY_WORD = new Map;
  for (const [show, ws] of Object.entries(SHOW_WORDS))
    for (const w of ws.split(" "))
      SHOW_BY_WORD.set(w, show);
  function toShow(v) {
    if (typeof v !== "string")
      return;
    for (const w of words(v)) {
      const hit = SHOW_BY_WORD.get(w);
      if (hit)
        return hit;
    }
    return;
  }
  var EVERYONE = new Set(["everyone", "everybody", "anyone", "anybody", "all", "any", "characters", "people", "cast"]);
  function parts(v, seps) {
    if (Array.isArray(v))
      return v.filter((x) => typeof x === "string").map((x) => x.trim()).filter(Boolean);
    if (typeof v !== "string")
      return [];
    const out = [];
    let depth = 0;
    let cur = "";
    const toks = v.split(/(\(|\)|\s+|,|;|>|→|&)/);
    for (const t of toks) {
      if (t === "(")
        depth++;
      if (t === ")")
        depth = Math.max(0, depth - 1);
      if (depth === 0 && seps.test(t)) {
        out.push(cur);
        cur = "";
      } else
        cur += t;
    }
    out.push(cur);
    return out.map((x) => x.trim()).filter(Boolean);
  }
  function startOf(kg, v, seasons, notes) {
    const byDegree = (cs) => [...cs].sort((a, b) => degree(kg, b.id) - degree(kg, a.id) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const onScreen = (cs) => byDegree(cs.filter((c) => during(seasons, c.seasons)));
    const whole = Array.isArray(v) ? undefined : typeof v === "string" ? v.trim() : "";
    if (whole === "" || whole !== undefined && words(whole).length > 0 && words(whole).every((w) => EVERYONE.has(w) || w === "the")) {
      return { members: onScreen(kg.characters), said: "everyone", everyone: true };
    }
    const groups = new Set([...Object.keys(SCHEMA.groups), ...kg.characters.map((c) => c.group)]);
    const asGroup = (g) => ({ members: onScreen(kg.characters.filter((c) => c.group === g)), said: g, group: g });
    if (whole !== undefined) {
      if (kg.byId.has(whole))
        return { members: [kg.byId.get(whole)], said: kg.byId.get(whole).name };
      if (groups.has(whole.toLowerCase()))
        return asGroup(whole.toLowerCase());
    }
    const named = parts(v, /^(,|;|&|and)$/i);
    if (named.length === 1) {
      const m = resolveName(kg, named[0]);
      if (!(m && m.score >= 0.7)) {
        const g = toGroup(named[0], groups);
        if (g)
          return asGroup(g);
      }
    }
    const members = [];
    for (const name of named) {
      const c = kg.byId.get(name) ?? resolveName(kg, name)?.character;
      if (!c)
        return name;
      const m = kg.byId.has(name) ? undefined : resolveName(kg, name);
      if (m?.alternatives.length)
        notes.push(`"${name}" was read as ${c.name}. It could also mean: ${m.alternatives.map((a) => `${a.name} (${a.id})`).join(", ")}.`);
      if (!members.includes(c))
        members.push(c);
    }
    return { members, said: members.map((c) => c.name).join(", ") };
  }
  function stepsOf(v) {
    const out = [];
    for (const word of parts(v, /^(,|;|>|→|then)$/i)) {
      const kind = toKind(word);
      if (kind === undefined)
        return word;
      out.push({ kind, label: kind ? kind.label : "any" });
    }
    return out;
  }
  function follow(kg, members, steps, seasons, notes) {
    const cache = new Map;
    const step = (id, i) => {
      const key = `${i} ${id}`;
      let hops = cache.get(key);
      if (hops)
        return hops;
      const c = kg.byId.get(id);
      const said = [];
      const { rels, found } = tiesOf(kg, c, steps[i].kind, seasons, said, true);
      for (const n of said)
        notes.add(n);
      const other = (r) => r.source === id ? r.target : r.source;
      const sorted = [...rels].sort((a, b) => typeOrder(a.type) - typeOrder(b.type) || degree(kg, other(b)) - degree(kg, other(a)));
      hops = [
        ...sorted.map((r) => [other(r), { to: other(r), via: [r.id] }]),
        ...found.map((f) => [f.other.id, { to: f.other.id, via: f.via.map((r) => r.id), inferred: f.label }])
      ];
      cache.set(key, hops);
      return hops;
    };
    const sets = new Map;
    const back = new Map;
    for (const c of members) {
      let frontier = new Map([[c.id, []]]);
      for (let i = 0;i < steps.length; i++) {
        const next = new Map;
        for (const [id, path] of frontier)
          for (const [to, hop] of step(id, i))
            if (!next.has(to))
              next.set(to, [...path, hop]);
        frontier = next;
      }
      const own = frontier.get(c.id);
      if (own?.length)
        back.set(c, own);
      frontier.delete(c.id);
      sets.set(c, frontier);
    }
    return { sets, back };
  }
  var RANKED = 10;
  var byName = (a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  var listed2 = (xs, max = 6) => xs.length <= max ? xs.join(", ") : `${xs.slice(0, max).join(", ")} and ${xs.length - max} more`;
  function followRelationships(kg, args) {
    const notes = [];
    const misread = [];
    const understood = {};
    const fail = (summary, arg, more = []) => result(TOOL, { ok: false, summary, understood, notes: [...more, ...notes], misread: [...misread, arg] });
    const seasons = seasonArg(args.seasons ?? args.season, notes, misread);
    if (misread.includes("season"))
      misread.splice(misread.indexOf("season"), 1, "seasons");
    const start = startOf(kg, args.start, seasons, notes);
    if (typeof start === "string") {
      const top = [...kg.characters].sort((a, b) => degree(kg, b.id) - degree(kg, a.id)).slice(0, 8);
      return fail(`No character or group matches "${start}".`, "start", [`Try a name, several names, or a group: ${Object.keys(SCHEMA.groups).join(", ")}. Best-connected characters: ${top.map((c) => c.name).join(", ")}.`]);
    }
    understood.start = start.said;
    const given = stepsOf(args.steps);
    if (typeof given === "string") {
      return fail(`"${given}" is not a kind of relationship I recognise.`, "steps", [...kindWordAlone(given) ? [kindWordAlone(given)] : [], "Steps are kind words in order, separated by commas: married, kids, parents, siblings, affair, dating, friends, enemies, victims, killed by, boss, employees, coworkers, family, romantic, work; or any."]);
    }
    let show = "list";
    if (args.show !== undefined && args.show !== null && args.show !== "") {
      const s = toShow(args.show);
      if (s)
        show = s;
      else {
        misread.push("show");
        notes.push(`"${String(args.show)}" is not one of list, count, rank, common, none, so the people are listed.`);
      }
    }
    const steps = !given.length && show !== "list" && show !== "count" ? [{ kind: null, label: "any" }] : given;
    if (steps.length)
      understood.steps = steps.map((s) => s.label).join(" > ");
    understood.show = show;
    if (seasons)
      understood.seasons = saidSeasons(seasons);
    const members = start.members;
    const where = inSeasons(seasons);
    const who = start.everyone ? "character" : start.group ? `${start.group} character` : "character";
    const hit = (id) => charHit(kg.byId.get(id));
    if (!steps.length) {
      const answer = show === "count" ? { count: members.length } : { members: members.map((c) => c.id) };
      return result(TOOL, {
        show,
        summary: `${members.length || "No"} ${who}${members.length === 1 ? "" : "s"}${where}${!start.group && !start.everyone && members.length ? `: ${listed2(members.map((c) => c.name))}` : ""}.`,
        understood,
        characters: members.map(charHit),
        answer,
        notes,
        misread
      });
    }
    if (show === "common" && members.length < 2) {
      return fail("Finding what characters have in common takes two or more of them.", "start");
    }
    const said = new Set;
    const { sets, back } = follow(kg, members, steps, seasons, said);
    if (members.length <= 3)
      notes.push(...said);
    const chain = steps.map((s) => s.kind ? s.label : "any relationship").join(" → ");
    const from = start.everyone ? "Every character" : start.group ? `Each ${start.group} character` : listed2(members.map((c) => c.name), 4);
    const size = (c) => sets.get(c).size;
    const groupOf = (c, only) => ({
      start: charHit(c),
      people: [...sets.get(c)].filter(([id]) => !only || only.has(id)).map(([id, path]) => ({ character: hit(id), path }))
    });
    const onPaths = (groups) => {
      const ids = new Set;
      for (const g of groups)
        for (const p of g.people)
          for (const h of p.path)
            for (const r of h.via)
              ids.add(r);
      return [...ids].map((id) => relHit(kg, kg.relById.get(id), seasons));
    };
    const sortedIds = (ids) => [...ids].sort();
    if (show === "common") {
      const first = sets.get(members[0]);
      const common = new Set([...first.keys()].filter((id) => members.every((c) => sets.get(c).has(id))));
      const groups = members.map((c) => groupOf(c, common));
      const names = [...common].map((id) => kg.byId.get(id).name);
      if (!given.length && !start.group && !start.everyone && members.length === 2) {
        notes.push(`This is who ${members[0].name} and ${members[1].name} are each tied to. What ties the two of them to each other is another question: connection_between answers it.`);
      }
      return result(TOOL, {
        show,
        summary: `${from} ${members.length === 2 ? "both" : "all"} reach ${common.size ? plural(common.size, "person").replace("persons", "people") : "no one"} by ${chain}${where}${names.length ? `: ${listed2(names)}` : ""}.`,
        understood,
        groups: common.size ? groups : [],
        relationships: onPaths(groups),
        answer: { common: sortedIds(common) },
        notes,
        misread
      });
    }
    if (show === "none") {
      const none = members.filter((c) => size(c) === 0);
      notes.push("None on record means the graph records nothing of the kind for them, not that it did not happen.");
      return result(TOOL, {
        show,
        summary: `${none.length || "None"} of ${members.length} ${who}${members.length === 1 ? "" : "s"} ${none.length === 1 ? "has" : "have"} no ${chain} on record${where}${none.length && none.length <= 12 ? `: ${listed2(none.map((c) => c.name), 12)}` : ""}.`,
        understood,
        characters: none.map(charHit),
        answer: { none: sortedIds(none.map((c) => c.id)) },
        notes,
        misread
      });
    }
    if (show === "rank") {
      const ranked = members.filter((c) => size(c) > 0).sort((a, b) => size(b) - size(a) || byName(a, b));
      const everything = typeof args.limit === "string" && /^\s*(all|every(thing|one)?)\s*$/i.test(args.limit);
      const limit = everything ? ranked.length : limitArg(args.limit, notes, misread) ?? RANKED;
      if (args.limit !== undefined && args.limit !== null && args.limit !== "" && !misread.includes("limit"))
        understood.limit = everything ? "all" : limit;
      const top = ranked.slice(0, limit);
      const groups = top.map((c) => groupOf(c));
      const least = ranked.length ? size(ranked.at(-1)) : 0;
      const zeros = members.filter((c) => size(c) === 0);
      const tail = !everything || ranked.length < 2 ? "" : ` The fewest: ${listed2(ranked.filter((c) => size(c) === least).map((c) => c.name), 4)} (${least}).${zeros.length && zeros.length <= 4 ? ` None on record: ${zeros.map((c) => c.name).join(", ")}.` : ""}`;
      return result(TOOL, {
        show,
        summary: ranked.length ? `Ranked by ${chain}${where}, most first: ${listed2(top.slice(0, 3).map((c) => `${c.name} (${size(c)})`), 3)}${ranked.length > 3 ? ", …" : ""}. ${ranked.length} of ${members.length} ${who}${members.length === 1 ? "" : "s"} ${ranked.length === 1 ? "has" : "have"} at least one${top.length < ranked.length ? `; the first ${top.length} are listed` : ""}.${tail}` : `No ${who} has any ${chain} on record${where}.`,
        understood,
        tally: top.map((c) => ({ character: charHit(c), count: size(c) })),
        total: ranked.length,
        groups,
        relationships: onPaths(groups),
        answer: { ranking: ranked.map((c) => [c.id, size(c)]) },
        notes,
        misread
      });
    }
    const reaching = members.filter((c) => size(c) > 0);
    const groups = reaching.map((c) => groupOf(c));
    const everyone = new Set(reaching.flatMap((c) => [...sets.get(c).keys()]));
    const people = (n) => n === 1 ? "1 person" : `${n} people`;
    const one = members.length === 1 ? members[0] : undefined;
    if (members.length <= 3) {
      for (const [c, path] of back) {
        const route = [c.name, ...path.map((h) => kg.byId.get(h.to).name)].join(" → ");
        notes.push(`${c.name} is reached too (${route}) and is left out: a result does not include the character it starts from.`);
      }
    }
    const nobody = one && back.has(one) ? `no one else${where}: the steps lead back to ${one.name}` : `no one${where}`;
    const summary = one ? `${one.name} → ${chain} reaches ${size(one) ? `${people(size(one))}${where}: ${listed2([...sets.get(one).keys()].map((id) => kg.byId.get(id).name))}` : nobody}.` : `${from} → ${chain}${where}: ${reaching.length} of ${members.length} reach someone, ${people(everyone.size)} in all.`;
    const answer = show === "count" ? { counts: Object.fromEntries(members.map((c) => [c.id, size(c)])) } : { people: Object.fromEntries(members.map((c) => [c.id, sortedIds(sets.get(c).keys())])) };
    return result(TOOL, {
      show,
      summary,
      understood,
      groups,
      ...show === "count" && !one ? { tally: [...members].sort((a, b) => size(b) - size(a) || byName(a, b)).map((c) => ({ character: charHit(c), count: size(c) })) } : {},
      relationships: onPaths(groups),
      answer,
      notes,
      misread
    });
  }

  // src/core/tools.ts
  var SEASONS = `one ${PERIOD.name} (${PERIOD.first} to ${PERIOD.last}) or several: 3, 1-4, 2 and 3, the first four, the last two, after 5, before 3`;
  var season = {
    type: "integer",
    minimum: PERIOD.first,
    maximum: PERIOD.last,
    description: `${PERIOD.name} number, ${PERIOD.first} to ${PERIOD.last}`,
    wide: { type: "string", description: SEASONS }
  };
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
          second: { type: "string", description: "the second character's name as written in the request" },
          season: { type: "string", needle: false, description: `only what holds between the two in ${SEASONS}. Leave out for everything` },
          kind: { type: "string", needle: false, description: "for a yes-or-no question about one kind of relationship between the two (were they married, did one work for the other): the kind as worded in the request, e.g. married, affair, worked for. Leave out for everything between them" }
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
    },
    {
      name: "follow_relationships",
      description: "Follow kinds of relationship outward from a character, several characters, a group or everyone, and list, count, rank or compare who is reached. Use it for what one lookup cannot answer: the enemies of Bree's husbands (start Bree, steps husband, enemies), who had the most affairs (steps affair, show rank), who Susan and Edie both know (start Susan and Edie, show common), which housewives never had an affair (start housewives, steps affair, show none).",
      parameters: {
        type: "object",
        properties: {
          start: { type: "string", description: "who to start from: a character's name or id, several separated by commas, or a group (housewives, kids, villains). Leave out for everyone" },
          steps: { type: "string", description: "kind words in order, separated by commas, each as relationships_of takes them: husband, enemies, kids, parents, victims, killed by, boss, affair; or any" },
          show: { type: "string", description: "list (default): the people reached. count: how many. rank: the start members by how many, most first. common: the people every start member reaches. none: the start members who reach no one" },
          seasons: { type: "string", description: SEASONS },
          limit: { type: "string", description: "for rank: how many to list, or all. Default 10" }
        }
      },
      needle: false,
      run: (kg, a) => followRelationships(kg, a)
    }
  ];
  var byName2 = new Map(TOOLS.map((t) => [t.name, t]));
  function callTool(kg, call) {
    const tool = byName2.get(call.name);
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
    const res = tool.run(kg, args);
    const read = call.respelt?.length ? [`Read ${call.respelt.map((r) => `"${r.typed}" as ${r.read.split(" or ").map((w) => `"${w}"`).join(" or ")}`).join(", ")}.`] : [];
    if (!call.unread?.length)
      return read.length ? { ...res, notes: [...read, ...res.notes] } : res;
    const each = call.unread.map((u) => `"${u.typed}"${u.may.length ? ` (${u.may.map((w) => `"${w}"`).join(" or ")}?)` : ""}`);
    return { ...res, notes: [`Not understood, and left out of this answer: ${each.join(", ")}. Check the spelling.`, ...read, ...res.notes], misread: [...res.misread, "question"] };
  }

  // src/core/router.ts
  var RULE_WORDS = new Set;
  function declare(list) {
    const ws = [...list].map((w) => w.toLowerCase());
    ws.forEach((w) => RULE_WORDS.add(w));
    reads(ws);
  }
  var LISTING_WORDS = ["cast", "everyone", "everybody", "people", "new", "appear", "appears", "appeared", "introduced", "name", "names"];
  var LISTING = new Set(LISTING_WORDS.map(stem));
  var WHOLE_KIND = new Set(wordList(SCHEMA.questions.whole_kind).map(stem));
  var RULES = { leadingPossessiveSlip: true };
  function fullNames(kg, found, raw, unread) {
    const ends = /[,;:.?!]\W*$/;
    const mentions = [];
    const unknown = [];
    const respelt = [];
    for (const m of found) {
      const family = familyNameAlone(m);
      const before = mentions[mentions.length - 1];
      const word = m.start > 0 ? raw[m.start - 1] : "";
      const after = !family && m.end - m.start === 1 && !m.possessive && !ends.test(raw[m.end - 1]) ? raw[m.end] ?? "" : "";
      const next = norm(after.replace(/['’]s?(?=\W*$)/, ""));
      const capital = /^\W*[A-Z][a-z]/.test(after);
      const asWritten = capital || !/^\W*[A-Z]/.test(raw[m.start]);
      const rest = asWritten && /^[a-z]{3,}$/.test(next) && !JOINS_NAMES.has(next) && !unread.some((u) => u.typed === next) && strange(kg, next, capital);
      const near = rest ? [m.character, ...m.alternatives].flatMap((c) => {
        const f = familyNameNear(kg, c, next);
        return f ? [{ c, ...f }] : [];
      }) : [];
      const theirs = near.find((x) => x.off === Math.min(...near.map((y) => y.off)));
      if (theirs) {
        mentions.push({ ...m, character: theirs.c, alternatives: [], end: m.end + 1, text: `${m.text} ${after}`, possessive: /['’]s?\W*$/.test(after) });
        respelt.push({ typed: next, read: theirs.family });
      } else if (rest)
        unknown.push(norm(`${m.text} ${next}`));
      else if (!family || ends.test(word))
        mentions.push(m);
      else if (before && before.end === m.start && !before.possessive && !familyNameAlone(before)) {
        const whole = { ...before, alternatives: [], end: m.end, text: `${before.text} ${m.text}`, possessive: m.possessive };
        const who = [before.character, ...before.alternatives].find((c) => bears(c, family));
        const near = who || before.end - before.start > 1 ? [] : familyMembersNear(kg, before.text, family);
        mentions.pop();
        if (who)
          mentions.push({ ...whole, character: who });
        else if (near.length === 1) {
          mentions.push({ ...whole, character: near[0].character });
          respelt.push({ typed: norm(before.text), read: near[0].first });
        } else
          unknown.push(norm(whole.text));
      } else if (!unread.some((u) => u.typed === norm(word)))
        mentions.push(m);
    }
    return { mentions, unknown, respelt };
  }
  function properNouns(kg, raw, inMention) {
    return raw.flatMap((token, i) => {
      const word = token.replace(/^\W+|\W+$/g, "").replace(/['’]s?$/, "");
      const starts = i === 0 || /[.?!:;]\W*$/.test(raw[i - 1]) || /^\W*["“‘(]/.test(token);
      if (starts || inMention(i) || !/^[A-Z][a-z]+$/.test(word))
        return [];
      const typed = word.toLowerCase();
      const joined = JOINS_NAMES.has(norm(raw[i - 1] ?? "")) && inMention(i - 2) || JOINS_NAMES.has(norm(raw[i + 1] ?? "")) && inMention(i + 2);
      return strange(kg, typed, true) && !(joined && (resolveName(kg, typed)?.score ?? 0) >= 0.55) ? [typed] : [];
    });
  }
  var BEFORE_A_NAME_THAT_DESCRIBES = new Set(["the", "this", "that", "a", "an"]);
  function withoutDescribing(mentions, raw) {
    const word = (i) => i >= 0 && i < raw.length ? words(raw[i]) : [];
    const plain = (w) => !!w && /^[a-z]+$/.test(w) && !isStopword(w) && !isRead(w) && toKind(w) === undefined && !toGroup(w);
    const others = mentions.filter((m) => {
      const before = word(m.start - 1);
      if (m.possessive || !BEFORE_A_NAME_THAT_DESCRIBES.has(before[before.length - 1] ?? "") || /[,;:.?!]\W*$/.test(raw[m.end - 1]))
        return true;
      return mentions.some((o) => o.start === m.end) || !plain(word(m.end)[0]);
    });
    return others.length ? others : mentions;
  }
  function ownSeasons(question) {
    const body = question.replace(/[\s.,;:!?]+$/, "");
    const cut = Math.max(...[...body.matchAll(/[.,;:!?]\s+/g)].map((m) => m.index + m[0].length), -1);
    if (cut < 0)
      return;
    const [before, own] = [body.slice(0, cut), body.slice(cut)];
    const asks = (t) => words(t).some((w) => ASKS.has(w)) || /\b(can|could|would|will) you\b/i.test(t);
    if (asks(before) || !asks(own))
      return;
    const [scene, asked] = [seasonsInText(before), seasonsInText(own)];
    return scene.seasons?.length && asked.seasons?.length ? asked : undefined;
  }
  var ASKS_WHO = new Set(["who", "whom", "whose", "whoever", "whomever"]);
  var ASKS = new Set(["who", "whom", "whose", "which", "what", "how"]);
  function read(kg, typed) {
    const spelt = respell(kg, typed);
    const question = particlesJoined(ownerPhrasesTurned(unhyphened(spelt.text)));
    const whole = seasonsInText(question);
    const text = groupPhrasesJoined(whole.rest);
    const s = ownSeasons(question) ?? whole;
    const readable = !!s.seasons && s.seasons.length > 0 && s.seasons.every(inPeriod) && !s.unread;
    const season = readable ? s.seasons.length === 1 ? s.seasons[0] : seasonsText(s.seasons) : s.seasons || s.unread ? s.said : looseSeasonWord(text);
    const raw = text.split(/\s+/).filter(Boolean);
    const { mentions: named, unknown, respelt } = fullNames(kg, findMentions(kg, text), raw, spelt.unread);
    const mentions = withoutDescribing(named, raw);
    if (unknown.length)
      spelt.unread = [...spelt.unread, ...unknown.map((typed) => ({ typed, may: [] }))];
    if (respelt.length)
      spelt.respelt = [...spelt.respelt, ...respelt];
    const first = raw[0]?.replace(/[^\w'’]+$/, "") ?? "";
    if (RULES.leadingPossessiveSlip && /['’]s$/i.test(first) && !mentions.some((m) => m.start === 0)) {
      const word = words(first).join(" ");
      const m = nameLike(kg, word) ? resolveName(kg, word) : null;
      if (m && m.score >= 0.55)
        mentions.unshift({ character: m.character, alternatives: m.alternatives, start: 0, end: 1, text: raw[0], possessive: true });
    }
    const inMention = (i) => mentions.some((m) => i >= m.start && i < m.end);
    const outside = properNouns(kg, raw, inMention).filter((w, i, all) => all.indexOf(w) === i && !spelt.unread.some((u) => u.typed.split(" ").includes(w)));
    if (outside.length)
      spelt.unread = [...spelt.unread, ...outside.map((typed) => ({ typed, may: [] }))];
    const content = raw.flatMap((w, i) => inMention(i) ? [] : words(w)).filter((w) => !isStopword(w));
    return {
      season,
      raw,
      mentions,
      people: mentions.filter((m, i) => mentions.findIndex((o) => o.character === m.character) === i),
      content,
      kind: new RegExp(IN_LAW.source, "i").test(text) ? "in-law" : content.find((w) => toKind(w)),
      spelt
    };
  }
  var PASSIVE = new Set(["was", "were", "is", "are", "been", "being", "got", "get", "gets"]);
  var PERFECT = new Set(["have", "has", "had", "having"]);
  function phraseEnd(ws, text, from, to, before) {
    const said = words(text).map(stem);
    for (let k = from;k < ws.length && k < to; k++) {
      const p = rolePhrase(ws, k);
      if (!p || !said.includes(stem(ws[k])) || !ws.slice(k, k + p.length).some((w) => !isStopword(w) && said.includes(stem(w))))
        continue;
      const other = before(k) === false || heldBy(ws, k, p.length);
      const passive = ws[k + p.length] === "by" && ws[k].endsWith("ed") && PASSIVE.has(ws[k - 1] ?? "");
      return other !== passive ? p.other : p.role;
    }
    return;
  }
  function heldBy(ws, k, length) {
    if (!ws[k].endsWith("ing") || !HELD_BY.has(ws[k + length] ?? "") || toKind(ws[k + length + 1] ?? ""))
      return false;
    let j = k - 1;
    while (j >= 0 && k - j <= 4 && (HEADS.has(ws[j]) || QUANTIFIERS.has(ws[j]) || ARTICLES.has(ws[j]) || BIGGEST.has(ws[j]) || BIGGER.has(ws[j]) || SMALLEST.has(ws[j]) || SMALLER.has(ws[j])))
      j--;
    return j >= 0 && PERFECT.has(ws[j]);
  }
  var HELD_BY = new Set(["them", "him", "her", "themselves", "himself", "herself"]);
  function subjectBefore(ws, k) {
    let j = k - 1;
    while (j >= 0 && LIGHT.has(ws[j]))
      j--;
    return j >= 0 && SOMEONE.has(ws[j]) ? j : -1;
  }
  function actAt(ws, text, from = 0) {
    const ends = actEnds(text);
    if (!ends)
      return;
    const said = words(text).filter((w) => !isStopword(w)).map(stem);
    const at = ws.findIndex((w, k) => k >= from && !!w && said.includes(stem(w)));
    return at < 0 ? undefined : { ends, at, end: at + Math.max(phraseLength(ws, at), 1) };
  }
  var mayBePassive = (word) => !word.endsWith("ing") && !/[ai]ble$/.test(word);
  function directed(r, c, kind) {
    if (!kind)
      return kind;
    const named = r.mentions.find((x) => x.character === c);
    if (!named || named.possessive)
      return kind;
    const toks = r.raw.map((w) => words(w).join(" "));
    const object = toks.findIndex((w, i) => i >= named.end && (w === "him" || w === "her" && !toKind(toks[i + 1] ?? "")) && r.raw.slice(named.end - 1, i).some((x) => /[.?!,;:]\W*$/.test(x)));
    const m = object >= 0 ? { start: object, end: object + 1 } : named;
    const end = phraseEnd(toks, kind, 0, toks.length, (k) => m.end <= k && subjectBefore(toks, k) < m.end);
    if (end)
      return end;
    const act = actAt(toks, kind);
    if (!act)
      return kind;
    const at = act.at;
    const before = m.end <= at;
    const by = toks[act.end] === "by";
    const strict = mayBePassive(toks[at]) && !PERFECT.has(toks[at - 1] ?? "") && (PASSIVE.has(toks[at - 1] ?? "") || PASSIVE.has(toks[m.start - 1] ?? "") && m.end === at);
    const passive = by || strict || toks[at].endsWith("ed") && !PERFECT.has(toks[at - 1] ?? "") && (PASSIVE.has(toks[m.start - 1] ?? "") || toks.slice(m.end, at).some((t) => PASSIVE.has(t)));
    const acting = before ? !passive : by;
    return act.ends[acting ? 0 : 1];
  }
  var nameLike = (kg, w) => w.length >= 4 && !isStopword(w) && !toKind(w) && !toGroup(w) && !LISTING.has(stem(w)) && (isNameWord(kg, w) || isNameWord(kg, stem(w)) || !inStory(kg, w));
  var relationshipsOf3 = (r, c, word) => {
    const kind = directed(r, c, word);
    return { name: "relationships_of", arguments: { character: c.name, ...kind ? { kind } : {}, ...r.season !== undefined ? { season: r.season } : {} } };
  };
  var connectionBetween2 = (r, a, b) => ({
    name: "connection_between",
    arguments: { first: a.name, second: b.name, ...r.season !== undefined ? { season: r.season } : {} }
  });
  function tokens(r) {
    const toks = r.raw.map((raw, i) => {
      const bare = raw.replace(/^[^\w]+|[^\w'’]+$/g, "");
      const possessive = /(['’]s|s['’])$/i.test(bare);
      const whole = bare.replace(/['’]s?$/i, "");
      const inMention = r.mentions.some((m) => i >= m.start && i < m.end);
      const less = !inMention && /.less$/i.test(whole) && !toKind(whole) && !!toKind(whole.slice(0, -4));
      const core = less ? whole.slice(0, -4) : whole;
      return { word: words(core).join(" "), core, possessive, inMention, ...less ? { less } : {}, kind: !inMention && (!!toKind(core) || takesKindBefore(core)), comma: /,\W*$/.test(raw), breaks: /[,;:.?!]\W*$/.test(raw) && !r.mentions.some((m) => i >= m.start && i < m.end - 1) };
    });
    const ws = toks.map((t) => t.word);
    for (let i = 0;i < toks.length; i++) {
      const n = phraseLength(ws, i);
      const run = toks.slice(i, i + n);
      if (n < 2 || run.some((t) => t.inMention) || run.slice(0, -1).some((t) => t.possessive || t.comma))
        continue;
      run.forEach((t, k) => {
        t.kind = true;
        if (k < n - 1)
          t.joins = true;
      });
      i += n - 1;
    }
    toks.forEach((t, i) => {
      if (!t.kind || t.joins || !AT_LARGE_TOO.has(t.word))
        return;
      const prev = toks[i - 1];
      if (!(prev && (prev.possessive || OWNERS.has(prev.word))) && toks[i + 1]?.word !== "of")
        t.kind = false;
    });
    return describing(toks);
  }
  var OWNERS = new Set(["their", "his", "her", "whose", "my", "your", "our", "its"]);
  declare(OWNERS);
  var AT_LARGE_TOO = new Set(["people", "person", "persons", "characters", "character", "ones", "folks", "individuals"]);
  var MEANS = new Set(["through", "via", "by"]);
  var ENDED = new Set(["ended", "ends", "ending", "end"]);
  var ENDED_IN = new Set(["in", "with"]);
  var LIVED = new Set(["went", "go", "goes", "going", "gone", "been", "got", "get", "came", "come"]);
  function describing(toks) {
    const plain = (t) => !!t && !t.kind && !t.inMention;
    const clear = (p) => {
      for (let k = p.start;k < p.end; k++) {
        toks[k].kind = false;
        delete toks[k].joins;
      }
    };
    const oneClause = (a, b) => !toks.slice(a, b).some((t) => t.breaks);
    for (let i = 1;i < toks.length; i++) {
      const t = toks[i];
      if (!plain(t) || !toks.slice(0, i).some((x) => x.kind && !x.inMention))
        continue;
      let k = i + 1;
      while (plain(toks[k]) && (ARTICLES.has(toks[k].word) || QUANTIFIERS.has(toks[k].word) || toks[k].word === "of"))
        k++;
      if (!toks[k]?.kind || toks[k].inMention)
        continue;
      const said = phraseAt2(toks, k);
      const acted = t.word === "by" && toks[i - 1].kind ? phrasesOf(toks).find((p) => p.end === i) : undefined;
      if (MEANS.has(t.word) && !LIVED.has(toks[i - 1].word) && !namesPeople(said.text) && !(acted && actEnds(acted.text)))
        clear(said);
      if (t.word !== "as")
        continue;
      const before = phrasesOf(toks).filter((p) => p.end <= i && oneClause(p.end - 1, i)).pop();
      const [a, b] = [before && toKind(before.text), toKind(said.text)];
      if (before && !namesPeople(before.text) && a?.kinds && b?.kinds && String(a.kinds) === String(b.kinds))
        clear(said);
    }
    phrasesOf(toks).forEach((now, n, all) => {
      let j = now.start - 1;
      while (j >= 0 && plain(toks[j]) && ARTICLES.has(toks[j].word))
        j--;
      if (j < 1 || !plain(toks[j]) || !plain(toks[j - 1]) || !ENDED_IN.has(toks[j].word) || !ENDED.has(toks[j - 1].word))
        return;
      const b = toKind(now.text);
      const was = all.slice(0, n).reverse().find((p) => toKind(p.text)?.type === b?.type);
      const a = was && toKind(was.text);
      if (was && a?.kinds && b?.kinds && String(a.kinds) !== String(b.kinds))
        clear(was);
    });
    phrasesOf(toks).forEach((p, n, all) => {
      const tie = tieNamed(toks[p.start].word);
      const rest = toKind(toks.slice(p.start + 1, p.end).map((t) => t.core).join(" "));
      if (tie && p.end > p.start + 1 && rest?.type === tie && rest.kinds)
        clear({ ...p, end: p.start + 1 });
      const type = p.end === p.start + 1 ? tie : undefined;
      if (!type)
        return;
      const [t, noun] = [toks[p.start], toks[p.end]];
      const heads = !!noun && !t.comma && !t.breaks && plain(noun) && /^[a-z]+$/.test(noun.word) && !isStopword(noun.word) && (!isRead(noun.word) || namesAnyKind(noun.word));
      const beside = [all[n - 1], all[n + 1]].some((q) => !!q && toKind(q.text)?.type === type && !!toKind(q.text)?.kinds);
      const to = !!noun && !t.comma && !t.breaks && plain(noun) && PREPOSITIONS.has(noun.word);
      if (!heads && !to && beside)
        clear(p);
    });
    const from = toks.findIndex((t, i) => plain(t) && t.word === "including" && toks.slice(0, i).some((x) => x.kind && !x.inMention));
    if (from >= 0)
      phrasesOf(toks).filter((p) => p.start > from).forEach(clear);
    const phrases = phrasesOf(toks);
    phrases.forEach((verb, n) => {
      const noun = phrases[n + 1];
      if (!noun || verb.end - verb.start !== 1 || !inflected(verb.text) || !namesPeople(noun.text) || noun.possessive || toks[noun.end]?.word === "of")
        return;
      const [a, b] = [toKind(verb.text), toKind(noun.text)];
      if (!a || a.kinds || !b?.kinds || a.type !== b.type || !oneClause(verb.end - 1, noun.start))
        return;
      if (toks.slice(verb.end, noun.start).every((t) => plain(t) && !t.possessive && !PRONOUNS.has(t.word) && !THEY.has(t.word)))
        clear(verb);
    });
    return toks;
  }
  function opening(toks) {
    const plain = (t) => !t.kind && !t.inMention;
    const asks = (t) => plain(t) && QUESTION_WORDS.has(t.word);
    const begins = (i) => {
      let j = i;
      while (j > 0 && !toks[j - 1].breaks && OPENERS.has(toks[j - 1].word))
        j--;
      return j === 0 || toks[j - 1].breaks;
    };
    for (const found of [
      toks.findIndex((t, i) => asks(t) && begins(i)),
      toks.findIndex((t, i) => plain(t) && OPENING_VERBS.has(t.word) && begins(i)),
      toks.findIndex((t) => plain(t) && t.word === "how")
    ])
      if (found >= 0)
        return { at: found, sure: true };
    return { at: toks.findIndex(asks), sure: false };
  }
  var opensAt = (toks) => opening(toks).at;
  function asked(toks, phrases) {
    const { at, sure } = opening(toks);
    const after = sure ? phrases.filter((p) => p.start > at) : [];
    return after.length ? after : phrases;
  }
  var OPENING_VERBS = new Set(["is", "are", "was", "were", "do", "does", "did", "has", "have", "had", "can", "could", "would"]);
  var ONE_TIE = new Set(["relationship", "connection", "tie", "link", "bond"]);
  var BIGGEST = new Set(["greatest", "largest", "biggest", "highest", "longest"]);
  var SMALLEST = new Set(["smallest", "lowest", "shortest"]);
  var BIGGER = new Set(["more", "greater", "larger", "bigger", "higher", "longer"]);
  var SMALLER = new Set(["fewer", "less", "smaller", "lower", "shorter"]);
  var NUMBER = new Set(["number", "count", "total", "amount"]);
  var COLLECTION = new Set(["list", "lists", "tally", "tallies", "roster", "circle", "circles", "collection", "string"]);
  var EVERYONE2 = new Set(["any", "anyone", "anybody", "everyone", "everybody", "all", "every", "the", "other", "others"]);
  var NONE = new Set(["never", "no", "without", "none", "nobody", "zero", "lack", "lacks", "lacked", "lacking", "avoid", "avoids", "avoided", "avoiding"]);
  var KEEPS = new Set(["stay", "stays", "stayed", "staying", "keep", "keeps", "kept", "keeping", "steer", "steers", "steered", "steering"]);
  var AWAY = new Set(["out", "clear"]);
  var isNot = (w) => w === "not" || /n ?t$/.test(w) && AUXILIARY.has(w.replace(/ ?n ?t$/, ""));
  var BEFORE_A_NAME = new Set(["of", "to", "with", "by", "among", "for", "from", "in", "around"]);
  var AHEAD = ["outnumber", "outnumbers", "outnumbered", "outnumbering", "ahead", "top", "tops", "leaderboard"];
  var IN_BOTH = ["overlap", "overlaps", "overlapping", "intersect", "intersects", "intersection", "alike", "twice"];
  var OF_EACH = ["as well as", "at once", "the two of them", "the pair of them", "every one of them", "all of them"];
  var ASKS_PEOPLE = new Set(["who", "whom", "whose", "anyone", "anybody", "everyone", "everybody", "people", "characters", "names"]);
  declare([...AHEAD, ...IN_BOTH, ...OF_EACH.flatMap((p) => p.split(" "))]);
  var COLLECTIVES = new Set(["staff", "payroll", "offspring", "kin", "kinfolk", "kinsfolk"]);
  var SEVERAL = new Set(["three", "four", "five", "six", "3", "4", "5", "6"]);
  function cueOf(toks, named) {
    const people = named.length;
    const opens = opensAt(toks);
    const scene = opens > 0 && named.every((m) => m.start > opens) && (named.length > 0 || toks.some((t, i) => i > opens && t.kind)) ? opens : 0;
    const w = toks.map((t, i) => t.inMention || i < scene ? "" : t.word);
    const has = (...xs) => xs.some((x) => w.includes(x));
    const pair = (a, b) => w.some((x, i) => x === a && w[i + 1] === b);
    const ranks = (best, better) => w.some((x, i) => {
      if (["at", "no", "any"].includes(w[i - 1] ?? ""))
        return false;
      if (best.has(x) || better.has(x)) {
        if (NUMBER.has(w[i + 1] ?? ""))
          return true;
      }
      if (best.has(x) && w.some((y) => NUMBER.has(y) || COLLECTION.has(y)))
        return true;
      if (best.has(x) && toks.some((t, k) => k >= scene && t.kind && COLLECTIVES.has(t.core)))
        return true;
      if (!better.has(x))
        return false;
      const than = w.indexOf("than", i + 1);
      return people >= 2 || people === 0 && than > 0 && EVERYONE2.has(w[than + 1] ?? "");
    });
    const negated = () => {
      if (toks.some((t, i) => i >= scene && !t.inMention && (t.less || !t.kind && NONE.has(t.word))))
        return true;
      if (w.some((x, i) => KEEPS.has(x) && AWAY.has(w[i + 1] ?? "") && w[i + 2] === "of"))
        return true;
      for (let i = scene;i < toks.length; i++) {
        const t = toks[i];
        if (t.kind && !namesPeople(t.core))
          return false;
        if (!t.kind && !t.inMention && isNot(t.word))
          return true;
        if (t.breaks)
          return false;
      }
      return false;
    };
    const nobody = (i) => w[i] === "nobody" || w[i] === "no" && w[i + 1] === "one";
    const unbeaten = w.some((x, i) => nobody(i) && w.slice(i + 1).some((y, k, rest) => (BIGGER.has(y) || SMALLER.has(y)) && rest.indexOf("than", k + 1) > 0) || nobody(i) && w[i + (x === "no" ? 2 : 1)] === "else");
    if (people === 0 && unbeaten)
      return w.some((x) => SMALLER.has(x)) ? { show: "rank", fewest: true } : { show: "rank" };
    if (people === 0 && negated())
      return { show: "none" };
    if (w.some((x, i) => (x === "fewest" || x === "least") && w[i - 1] !== "at") || ranks(SMALLEST, SMALLER))
      return { show: "rank", fewest: true };
    if (w.some((x, i) => x === "most" && w[i - 1] !== "at") || ranks(BIGGEST, BIGGER) || has(...AHEAD))
      return { show: "rank" };
    if (pair("how", "many") || pair("number", "of"))
      return { show: "count" };
    if (people < 2)
      return;
    if (has("both", "common", "mutual", "same", ...IN_BOTH))
      return { show: "common" };
    const asksPeople = !has("how") && w.some((x) => ASKS_PEOPLE.has(x));
    if (has("share", "shares", "shared") && (asksPeople || !w.some((x) => ONE_TIE.has(x))))
      return { show: "common" };
    const said = w.join(" ");
    if (asksPeople && OF_EACH.some((p) => ` ${said} `.includes(` ${p} `)))
      return { show: "common" };
    if (asksPeople && toks.some((t, i) => t.word === "all" && !!toks[i - 1]?.inMention && named.some((m) => m.end === i)))
      return { show: "common" };
    if (w.some((x, i) => x === "each" && w[i + 1] !== "other" || x === "all" && SEVERAL.has(w[i + 1] ?? "")))
      return { show: "common" };
    const before = named.map((m) => toks[m.start - 1]?.word ?? "");
    if (BEFORE_A_NAME.has(before[0]) && before.every((x) => x === before[0]))
      return { show: "common" };
    return;
  }
  function continues(toks, j) {
    const [a, b] = [toks[j - 1], toks[j]];
    if (!a || !b || !a.kind || !b.kind || a.possessive)
      return false;
    if (a.joins)
      return true;
    if (takesKindBefore(b.core))
      return !namesPeople(a.core);
    if (toKind(a.core)?.type !== toKind(b.core)?.type)
      return false;
    return !namesPeople(a.core) && !inflected(b.core);
  }
  var ARTICLES = new Set(["the", "all", "a", "an", "each", "every", "their", "his", "her"]);
  var AUXILIARY = new Set(["is", "are", "was", "were", "be", "been", "being", "do", "does", "did", "has", "have", "had", "having"]);
  var LIGHT = new Set([...AUXILIARY, "ever", "once", "also", "still", "actually", "or", "in", "a", "an", "the", "got", "get", "carry", "carries", "carried", "carrying", "on", "herself", "himself", "themselves"]);
  var HAS = new Set(["has", "have", "had", "having", "made", "make", "makes", "making"]);
  function phraseAt2(toks, i) {
    const run = (from) => {
      let j = from + 1;
      while (j < toks.length && continues(toks, j))
        j++;
      return j;
    };
    const plain = (t) => !!t && !t.kind && !t.inMention;
    const joins = (t) => plain(t) && (t.word === "or" || t.word === "and");
    const typeAt = (k) => toKind(toks.slice(k, run(k)).map((t) => t.core).join(" "))?.type;
    const type = typeAt(i);
    let end = run(i);
    const parts = [toks.slice(i, end)];
    for (;; ) {
      const last = toks[end - 1];
      if (last.possessive)
        break;
      let k = end;
      if (joins(toks[k]))
        k++;
      else if (!last.comma)
        break;
      else if (plain(toks[k]) && toks[k].word && !isStopword(toks[k].word) && joins(toks[k + 1]))
        k += 2;
      const direct = k === end + 1 && toks[end].word === "or";
      for (let n = 0;n < 3 && plain(toks[k]) && LIGHT.has(toks[k].word); n++)
        k++;
      if (!toks[k]?.kind || typeAt(k) !== type && !(direct && k === end + 1))
        break;
      const next = run(k);
      parts.push(toks.slice(k, next));
      end = next;
    }
    const member = !toks[end - 1].possessive && !toks[end - 1].comma && plain(toks[end]) && ["member", "members"].includes(toks[end].word) ? 1 : 0;
    return { start: i, end: end + member, text: parts.map((p) => p.map((t) => t.core).join(" ")).join(" or "), possessive: toks[end + member - 1].possessive, listed: parts.length > 1 };
  }
  function phrasesOf(toks) {
    const out = [];
    for (let i = 0;i < toks.length; i++) {
      if (!toks[i].kind)
        continue;
      const p = phraseAt2(toks, i);
      out.push(p);
      i = p.end - 1;
    }
    return out;
  }
  var PERSON_WORDS = new Set(["people", "person", "persons", "someone", "somebody", "anyone", "anybody", "everyone", "everybody", "whoever", "whomever", "those", "ones", "one"]);
  var SOMEONE = new Set([...PERSON_WORDS, "nobody", "folks", "characters", "character"]);
  var HEADS = new Set([...SOMEONE, "men", "man", "women", "woman", "guys", "guy", "ladies", "lady", "gals", "fellows"]);
  var TOGETHER = new Set(["group", "groups", "bunch", "lot", "lots", "crowd", "set", "batch", "crew", "gang"]);
  var OF_THOSE = new Set(["same", "other", "last", "whole", "entire", "final"]);
  var QUANTIFIERS = new Set(["one", "any", "some", "each", "all", "most", "many", "several", "few", "either", "both"]);
  var RELATIVE = new Set(["who", "whom", "that", "which"]);
  var PREPOSITIONS = new Set(["for", "to", "with", "from", "by", "under"]);
  var PRONOUNS = new Map([["he", "person"], ["she", "person"], ["him", "person"], ["his", "owner"], ["her", "either"]]);
  var HE_WORDS = new Set("husband father dad daddy stepfather son stepson brother grandfather grandpa granddad grandson uncle nephew boyfriend".split(" "));
  var SHE_WORDS = new Set("wife mother mom mum mommy stepmother daughter stepdaughter sister grandmother grandma granny granddaughter aunt niece girlfriend mistress".split(" "));
  var agrees = (kind, pronoun) => {
    const others = ["he", "him", "his"].includes(pronoun) ? SHE_WORDS : HE_WORDS;
    return !words(kind).some((w) => others.has(w));
  };
  var several = (text) => /[^s]s$/.test(words(text).pop() ?? "") || ["children", "people", "men", "women"].includes(words(text).pop() ?? "") || COLLECTIVES.has(words(text).pop() ?? "");
  var THEY = new Map([["they", false], ["them", false], ["their", true], ["theirs", false]]);
  var DEMONSTRATIVES = new Set(["those", "these", "that"]);
  var SOME_OF = new Set(["of", "in", "on", "among", "from"]);
  var QUESTION_WORDS = new Set(["who", "whom", "whose", "which", "what", "how"]);
  var OPENERS = new Set(["so", "but", "and", "then", "or", "ok", "okay", "well", "by", "with", "for", "of", "to", "from", "in", "about", "among"]);
  var SPOKEN_OF = new Set(["people", "person", "persons", "characters", "character", "ones", "folks", "individuals"]);
  function chainAt(toks, at) {
    const steps = [];
    let [s, e, open] = [at.start, at.end, at.possessive];
    const phrases = phrasesOf(toks);
    const plain = (t) => !!t && !t.kind && !t.inMention;
    const head = (i, far) => {
      let j = i - 1;
      let [skipped, verb] = [0, false];
      for (;far && skipped < 5 && j >= 0 && plain(toks[j]) && LIGHT.has(toks[j].word) && !toks[j].comma; skipped++, j--)
        verb ||= AUXILIARY.has(toks[j].word);
      if (far && j >= 1 && plain(toks[j]) && !toks[j].comma && !isStopword(toks[j].word) && !HEADS.has(toks[j].word) && plain(toks[j - 1]) && RELATIVE.has(toks[j - 1].word))
        j--;
      if (j >= 0 && plain(toks[j]) && RELATIVE.has(toks[j].word))
        j--;
      else if (verb)
        return -1;
      if (!(j >= 0 && plain(toks[j]) && HEADS.has(toks[j].word) && !toks[j].comma))
        return -1;
      while (j > 0 && ARTICLES.has(toks[j - 1].word))
        j--;
      return j;
    };
    const subject = (noun, person) => {
      let v = e;
      for (let n = 0;n < 5 && plain(toks[v]) && LIGHT.has(toks[v].word) && !toks[v].comma; n++)
        v++;
      const between = toks.slice(person, noun.start);
      return ARTICLES.has(toks[noun.start - 1]?.word ?? "") && between.every((t) => plain(t) && (ARTICLES.has(t.word) || HEADS.has(t.word) || RELATIVE.has(t.word))) && !toks[e - 1].comma && !!toks[v]?.kind && !namesPeople(phraseAt2(toks, v).text);
    };
    const clauseBefore = () => {
      let j = s - 1;
      while (j >= 0 && plain(toks[j]) && (PREPOSITIONS.has(toks[j].word) || ARTICLES.has(toks[j].word)))
        j--;
      if (j >= 1 && plain(toks[j]) && toks[j].word && !isStopword(toks[j].word) && toks[j - 1].kind)
        j--;
      const said = phrases.find((p) => p.end === j + 1);
      if (!said || said.possessive || toks[j].comma)
        return false;
      const clause = head(said.start, true);
      if (clause < 0)
        return false;
      if (subject(said, clause))
        return false;
      steps.push(sided(toks, said.text, { start: s, end: e }, said.start));
      s = clause;
      return true;
    };
    const after = toks[e]?.kind ? phraseAt2(toks, e) : undefined;
    if (!open && toks[s].inMention && toks[s - 1]?.word === "of" && after && namesPeople(after.text) && !toks[e - 1].comma && !toks.some((t) => !t.inMention && !t.kind && (AUXILIARY.has(t.word) || QUESTION_WORDS.has(t.word))))
      open = true;
    if (open && at.either && clauseBefore())
      open = false;
    for (;; ) {
      if (open) {
        let j = e;
        while (j < toks.length && j < e + 2 && !toks[j].kind && !toks[j].inMention && toks[j].word && !isStopword(toks[j].word))
          j++;
        open = false;
        if (!toks[j]?.kind)
          continue;
        const p = phraseAt2(toks, j);
        steps.push(p.text);
        [e, open] = [p.end, p.possessive];
        continue;
      }
      const helped = plain(toks[s - 1]) && AUXILIARY.has(toks[s - 1].word) && !toks[s - 1].comma && !toks[e - 1].inMention && !PRONOUNS.has(toks[e - 1].word) && !THEY.has(toks[e - 1].word);
      const noun = phrases.find((p) => p.end === (helped ? s - 1 : s) && !p.possessive && !toks[p.end - 1].comma && namesPeople(p.text));
      if (noun) {
        let [j, has] = [e, false];
        for (let n = 0;n < 4 && plain(toks[j]) && (LIGHT.has(toks[j].word) || HAS.has(toks[j].word)) && !toks[j - 1].comma; n++, j++)
          has ||= HAS.has(toks[j].word);
        const verb = toks[j]?.kind && !toks[j - 1].comma ? phraseAt2(toks, j) : undefined;
        const [kn, kv] = [toKind(noun.text), verb ? toKind(verb.text) : undefined];
        if (verb ? !helped && !!kn && !!kv && kn.type === kv.type && String(kn.kinds) === String(kv.kinds) && !namesPeople(verb.text) : has) {
          steps.push(noun.text);
          e = verb ? verb.end : j;
          if (verb && plain(toks[e]) && PREPOSITIONS.has(toks[e].word))
            e++;
          let k = e;
          for (let n = 0;n < 2 && toks[e - 1].comma && plain(toks[k]) && !toks[k].comma; n++)
            k++;
          const more = toks[e - 1].comma && toks[k]?.kind ? toKind(phraseAt2(toks, k).text) : undefined;
          if (more && kn && more.type === kn.type && String(more.kinds) === String(kn.kinds))
            e = phraseAt2(toks, k).end;
          s = noun.start;
          while (s > 0 && ARTICLES.has(toks[s - 1].word))
            s--;
          continue;
        }
      }
      const before = head(s, false);
      if (before >= 0 && !toks[e - 1].comma) {
        let j = e;
        for (let n = 0;n < 5 && plain(toks[j]) && LIGHT.has(toks[j].word) && !toks[j].comma; n++)
          j++;
        const as = phraseOf(NO_TOPIC.there, toks.map((t) => plain(t) ? t.word : ""), j);
        if (as && toks[j + as - 1].word === "as")
          for (j += as;plain(toks[j]) && ARTICLES.has(toks[j].word); )
            j++;
        if (toks[j]?.kind) {
          const p = phraseAt2(toks, j);
          const then = toks[p.end + 1];
          const own = namesPeople(p.text) && toks.slice(e, j).some((t) => BE.has(t.word)) && plain(toks[p.end]) && ["of", "to", "for"].includes(toks[p.end].word) && (!then || toks[p.end].comma || toks[p.end].breaks || plain(then) && !ARTICLES.has(then.word) && !HEADS.has(then.word) && !DEMONSTRATIVES.has(then.word) && !THEY.has(then.word) && !PRONOUNS.has(then.word));
          steps.push((own ? otherEnd2(p.text) : undefined) ?? sided(toks, p.text, { start: s, end: e }, j));
          e = p.end;
          if (plain(toks[e]) && (PREPOSITIONS.has(toks[e].word) || own && toks[e].word === "of"))
            e++;
          s = before;
          continue;
        }
      }
      if (s >= 2 && plain(toks[s - 1]) && toks[s - 1].word === "of" && plain(toks[s - 2]) && QUANTIFIERS.has(toks[s - 2].word) && !toks[s - 2].comma) {
        s -= 2;
        continue;
      }
      if (steps.length && s >= 2 && plain(toks[s - 1]) && ["on", "among", "amongst"].includes(toks[s - 1].word) && plain(toks[s - 2]) && SOMEONE.has(toks[s - 2].word) && !toks[s - 2].comma) {
        s -= 2;
        continue;
      }
      if (clauseBefore())
        continue;
      let j = s - 1;
      while (j >= 0 && ARTICLES.has(toks[j].word))
        j--;
      const owned = toks[j]?.word === "of" ? phrases.find((p) => p.end === j) : undefined;
      if (owned && !owned.possessive) {
        steps.push(owned.text);
        s = owned.start;
        const owner = head(s, true);
        if (owner >= 0 && !subject(owned, owner))
          s = owner;
        else
          while (s > 0 && plain(toks[s - 1]) && ARTICLES.has(toks[s - 1].word) && !toks[s - 1].comma)
            s--;
        continue;
      }
      break;
    }
    const used = new Set;
    for (let k = s;k < e; k++)
      used.add(k);
    return { steps, used };
  }
  var DENIES = new Set(["not", "never"]);
  var counted = (ws, j) => {
    const w = ws[j - 1] ?? "";
    return ["most", "fewest"].includes(w) || BIGGER.has(w) || SMALLER.has(w) || BIGGEST.has(w) || SMALLEST.has(w);
  };
  function sided(toks, text, of, from = 0) {
    const ws = toks.map((t) => t.inMention ? "" : t.word);
    const others = (k) => {
      const j = subjectBefore(ws, k);
      return j >= 0 && counted(ws, j);
    };
    const end = phraseEnd(ws, text, from, from + 8, (k) => of ? of.end <= k && subjectBefore(ws, k) < of.end : others(k) ? false : undefined);
    if (end)
      return end;
    const act = actAt(ws, text, from);
    if (!act)
      return text;
    const at = act.at;
    const by = toks[act.end]?.word === "by";
    if (!of)
      return act.ends[by || mayBePassive(toks[at].word) && PASSIVE.has(toks[at - 1]?.word ?? "") || others(at) ? 1 : 0];
    const someone = subjectBefore(ws, at);
    if (someone >= of.end) {
      const be = ws[someone - 1] === "no" ? someone - 2 : someone - 1;
      const passive = by || mayBePassive(ws[at]) && (PASSIVE.has(ws[at - 1] ?? "") || PASSIVE.has(ws[be] ?? ""));
      return act.ends[passive ? 0 : 1];
    }
    const before = of.end <= at;
    const strict = mayBePassive(toks[at].word) && !PERFECT.has(toks[at - 1]?.word ?? "") && (PASSIVE.has(toks[at - 1]?.word ?? "") || PASSIVE.has(toks[of.start - 1]?.word ?? "") && of.end === at);
    const passive = by || strict || toks[at].word.endsWith("ed") && !PERFECT.has(toks[at - 1]?.word ?? "") && (PASSIVE.has(toks[of.start - 1]?.word ?? "") || toks.slice(of.end, at).some((t) => PASSIVE.has(t.word)));
    return act.ends[(before ? !passive : by) ? 0 : 1];
  }
  function ownRole(toks, p, of) {
    if (!namesPeople(p.text))
      return false;
    const plain = (t) => !!t && !t.inMention && !t.kind;
    const unnamed = (t) => plain(t) && SOMEONE.has(t.word);
    const light = (t) => plain(t) && (LIGHT.has(t.word) || ARTICLES.has(t.word));
    let j = p.start - 1;
    while (j >= 0 && ARTICLES.has(toks[j].word))
      j--;
    if (j >= 0 && plain(toks[j]) && (["as", "for"].includes(toks[j].word) || toks[j].word === "on" && OWNERS.has(toks[j + 1]?.word ?? "")) && of?.end === j)
      return true;
    if (unnamed(toks[j]) && toks[j].possessive)
      return true;
    if (plain(toks[j]) && toks[j].word === "whose" && of && of.end < j && !toks[of.end - 1].possessive && toks.slice(of.end, j).every(light) && !toks.slice(p.end).some((t) => t.kind || t.inMention))
      return true;
    if (plain(toks[j]) && toks[j].word === "whose" && of && of.start >= p.end && toks.slice(p.end, of.start).every(light) && !toks.slice(of.end).some((t) => t.kind || t.inMention))
      return true;
    let k = p.end;
    const after = toks[k]?.word ?? "";
    const is = !!of && of.end <= p.start && !toks[of.end - 1].possessive && toks.slice(of.end, p.start).every((t) => light(t) || plain(t) && DENIES.has(t.word));
    const fronted = toks.findIndex((t, i) => plain(t) && ["to", "of", "for"].includes(t.word) && (i === 0 || toks[i - 1].breaks) && plain(toks[i + 1]) && QUESTION_WORDS.has(toks[i + 1].word));
    if (is && fronted >= 0 && fronted < of.start && !toks.slice(p.end).some((t) => t.kind || t.inMention))
      return true;
    if (!["to", "for", "of"].includes(after))
      return false;
    const rest = toks[k].breaks ? [] : toks.slice(k + 1, toks.findIndex((t, i) => i > k && t.breaks) + 1 || toks.length);
    if (is && rest.every((t) => !t.word || plain(t) && ["in", "during", "on", "at"].includes(t.word)))
      return true;
    let counted = false;
    for (k++;k < toks.length && plain(toks[k]); k++) {
      const w = toks[k].word;
      const size = ["most", "fewest"].includes(w) || BIGGER.has(w) || SMALLER.has(w) || BIGGEST.has(w) || SMALLEST.has(w);
      if (!size && !ARTICLES.has(w) && !QUANTIFIERS.has(w) && !["single", "which", "what", "how"].includes(w) && !(counted && (NUMBER.has(w) || w === "of")))
        break;
      counted ||= size;
    }
    if (!of && counted && unnamed(toks[k]))
      return true;
    const whom = plain(toks[k]) && ["who", "whom"].includes(toks[k].word);
    const head = !!of && k < of.end && toks.slice(k + 1, Math.max(of.start, k + 1)).every((t) => plain(t) && (RELATIVE.has(t.word) || LIGHT.has(t.word) || ARTICLES.has(t.word)));
    if (head && !is)
      return false;
    return after === "of" ? is && (unnamed(toks[k]) || whom) : unnamed(toks[k]) || is && whom;
  }
  function otherEndAsked(toks, m) {
    const said = asked(toks, phrasesOf(toks));
    const sideless = (text) => {
      const k = toKind(text);
      return k?.role && !k.side && k.kinds?.length === 1 ? k.kinds[0] : undefined;
    };
    if (said.length === 1)
      return ownRole(toks, said[0], m) ? { kind: otherEnd2(said[0].text) ?? sideless(said[0].text) } : undefined;
    if (said.length !== 2)
      return;
    for (const [role, others] of [[said[1], said[0]], [said[0], said[1]]]) {
      const other = ownRole(toks, role, m) ? otherEnd2(role.text) : undefined;
      const [ko, ks] = [other ? toKind(other) : undefined, toKind(others.text)];
      if (ko && ks && ko.type === ks.type && String(ko.kinds) === String(ks.kinds) && ko.side === ks.side)
        return { kind: others.text };
    }
    return;
  }
  var FURTHER = new Set(["other", "also", "else", "too"]);
  function restates(toks, a, b) {
    const [ka, kb] = [toKind(a.text), toKind(b.text)];
    if (!ka || !kb || ka.type !== kb.type || String(ka.kinds) !== String(kb.kinds) || ka.must !== kb.must)
      return false;
    if (a.possessive || toks.slice(a.end, b.start).some((t) => t.word === "of" || FURTHER.has(t.word)))
      return false;
    const again = words(a.text).map(stem).join(" ") === words(b.text).map(stem).join(" ");
    return !again && (ka.label === kb.label || !namesPeople(b.text));
  }
  function halves(a, b) {
    const [ka, kb] = [toKind(a), toKind(b)];
    return !!ka?.role && !!kb?.role && ka.role.label !== kb.role.label && ka.type === kb.type && String(ka.kinds) === String(kb.kinds) && ka.side === kb.side && ka.must === kb.must;
  }
  function bareRun(toks, m) {
    if (m.start !== 0 || m.possessive || toks.some((t) => !t.inMention && AUXILIARY.has(t.word)))
      return [];
    const kept = [];
    for (const p of phrasesOf(toks)) {
      const last = kept[kept.length - 1];
      if (p.start < m.end || last && restates(toks, last, p))
        continue;
      if (last && !last.possessive && last.end === p.start && halves(last.text, p.text))
        kept[kept.length - 1] = { ...last, text: `${last.text} or ${p.text}`, end: p.end };
      else
        kept.push(p);
    }
    return kept.map((p) => sided(toks, p.text, { start: 0, end: p.start }, p.start));
  }
  function kindSaid(r) {
    const toks = tokens(r);
    const all = phrasesOf(toks);
    const phrases = asked(toks, all);
    if (r.kind === "in-law") {
      const { at, sure } = opening(toks);
      const from = sure && all.some((p) => p.start > at) ? at : 0;
      const said = toks.slice(from).map((t) => !t.kind && !t.inMention && toKind(t.core) ? "" : t.core).join(" ");
      if (new RegExp(IN_LAW.source, "i").test(said))
        return r.kind;
    }
    const first = phrases[0];
    const listed = (text) => {
      const each = text.split(" or ").map((k) => toKind(k));
      const [one] = each;
      return each.length > 1 && one && each.every((k) => !!k?.kinds && k.type === one.type) ? { ...one, label: text, kinds: [...new Set(each.flatMap((k) => k.kinds))] } : undefined;
    };
    const read = phrases.map((p) => ({ text: p.text, kind: toKind(p.text) ?? listed(p.text) }));
    const distinct = read.filter((x, i) => read.findIndex((o) => o.kind?.label === x.kind?.label) === i);
    if (distinct.length > 1) {
      const all = distinct.map((x) => x.text).join(", ");
      if (distinct.some((x) => !x.kind))
        return all;
      const kinds = distinct;
      const whole = kinds.find((x) => !x.kind.kinds);
      if (whole && kinds.some((x) => x.kind.type !== whole.kind.type))
        return all;
      if (whole)
        return kinds.length === 2 && kinds[1] === whole && toKind(kinds[0].text) ? kinds[0].text : whole.text;
      const [a, b] = kinds;
      if (kinds.length > 2)
        return all;
      const ended = (x, y) => x.kind.kinds.every((k) => y.kind.kinds.some((earlier) => formerOf(earlier).includes(k)));
      if (ended(a, b))
        return a.text;
      if (ended(b, a))
        return b.text;
      const same = String(a.kind.kinds) === String(b.kind.kinds) && String(a.kind.must) === String(b.kind.must);
      const plain = (x) => !x.kind.side && !x.kind.role;
      if (same && plain(a) !== plain(b))
        return plain(a) ? b.text : a.text;
      return all;
    }
    if (first && (first.listed || toks[first.start].joins))
      return first.text;
    const other = !!first && !!r.kind && stem(words(first.text)[0] ?? "") !== stem(r.kind);
    return first && (phrases.length < all.length || !toKind(first.text) || other) ? first.text : r.kind;
  }
  function formCall(kg, r) {
    const toks = tokens(r);
    const cue = cueOf(toks, r.people);
    const call = (start, steps, show) => ({
      name: "follow_relationships",
      arguments: {
        ...start ? { start } : {},
        ...steps.length ? { steps: steps.join(", ") } : {},
        ...show ? { show } : {},
        ...r.season !== undefined ? { seasons: r.season } : {},
        ...cue?.fewest ? { limit: "all" } : {}
      }
    });
    const phrases = phrasesOf(toks);
    const alternative = (used, k) => {
      let j = k - 1;
      if (j >= 0 && ["or", "and"].includes(toks[j].word))
        j--;
      else if (!toks[j]?.comma)
        return false;
      return j >= 0 && toks[j].kind && used.has(j);
    };
    const looseAt = (used, of, lo = 0, hi = toks.length) => {
      const p = phrases.find((x) => x.end > lo && x.start < hi && !used.has(x.start) && !alternative(used, x.start));
      return p && { step: (ownRole(toks, p, of) ? otherEnd2(p.text) : undefined) ?? sided(toks, p.text, of, p.start), start: p.start, end: p.end };
    };
    const loose = (used, of) => looseAt(used, of)?.step;
    const clauseStart = (i) => {
      while (i > 0 && !toks[i - 1].breaks)
        i--;
      return i;
    };
    const hadOne = (said, from) => {
      const between = toks.slice(from, said.start);
      return between.length >= 2 && between.every((t) => !t.kind && !t.inMention && !t.comma && !t.breaks && ["has", "have", "had", "a", "an", "once", "also"].includes(t.word)) && between.some((t) => ["has", "have", "had"].includes(t.word)) && ["a", "an"].includes(between[between.length - 1].word);
    };
    const samePeople = (a, b) => {
      const [ka, kb] = [toKind(a), toKind(b)];
      return !!ka && !!kb && ka.type === kb.type && String(ka.kinds) === String(kb.kinds) && ka.side === kb.side && String(ka.must) === String(kb.must);
    };
    const refersTo = (step, ref) => {
      if (samePeople(step, ref) || takesKindBefore(ref) && toKind(ref) === undefined)
        return true;
      const [ks, kr] = [toKind(step), toKind(ref)];
      return !!ks && !!kr && ks.type === kr.type && !kr.kinds && !!ks.kinds;
    };
    const owners = (p) => p.possessive && /[^s]s$/.test(words(p.text).pop() ?? "");
    const references = (from) => {
      const out = [];
      for (let i = from;i < toks.length; i++) {
        const [t, next] = [toks[i], toks[i + 1]];
        if (t.kind || t.inMention)
          continue;
        if (THEY.has(t.word))
          out.push({ thing: { start: i, end: i + 1, possessive: THEY.get(t.word) } });
        const one = PRONOUNS.get(t.word);
        if (one)
          out.push({ thing: { start: i, end: i + 1, possessive: one !== "person", either: one === "either" }, one: t.word });
        const the = t.word === "the" && next?.kind ? phrases.find((p) => p.start === i + 1) : undefined;
        const further = toks[the?.end ?? 0];
        if (the && (namesPeople(the.text) || owners(the)) && !(further && (further.inMention || !further.kind && (DEMONSTRATIVES.has(further.word) || THEY.has(further.word) || PRONOUNS.has(further.word)))))
          out.push({ thing: { start: i, end: the.end, possessive: the.possessive }, kind: the.text, definite: true });
        if ((t.word === "the" || DEMONSTRATIVES.has(t.word)) && next && !next.kind && !next.inMention && HEADS.has(next.word)) {
          const k = RELATIVE.has(toks[i + 2]?.word ?? "") && !toks[i + 2].kind ? i + 3 : i + 2;
          const did = toks[k]?.word === "they" && !toks[k].kind ? phrases.find((p) => p.start === k + 1) : undefined;
          if (did)
            out.push({ thing: { start: i, end: did.end, possessive: false }, kind: did.text, definite: true, did: true });
        }
        const [some, part] = [toks[i - 2], toks[i - 1]];
        const someOf = !!some && !!part && !some.kind && !some.inMention && (QUANTIFIERS.has(some.word) || PERSON_WORDS.has(some.word)) && SOME_OF.has(part.word);
        if (DEMONSTRATIVES.has(t.word) && someOf) {
          const noun = !t.breaks && !!next && !next.inMention;
          if (!noun)
            out.push({ thing: { start: i, end: i + 1, possessive: false } });
          else if (!next.kind && !HEADS.has(next.word))
            out.push({ thing: { start: i, end: i + 2, possessive: false } });
          if (!noun || !next.kind && !HEADS.has(next.word))
            continue;
        }
        if (!DEMONSTRATIVES.has(t.word) || !next || next.inMention)
          continue;
        const noun = !next.kind && OF_THOSE.has(next.word) ? i + 2 : i + 1;
        if (toks[noun] && !toks[noun].kind && !toks[noun].inMention && (HEADS.has(toks[noun].word) || TOGETHER.has(toks[noun].word)))
          out.push({ thing: { start: i, end: noun + 1, possessive: toks[noun].possessive } });
        const said = toks[noun]?.kind ? phrases.find((p) => p.start === noun) : undefined;
        if (said && (namesPeople(said.text) || owners(said)))
          out.push({ thing: { start: i, end: said.end, possessive: said.possessive }, kind: said.text });
      }
      return out;
    };
    let noOtherEnd = false;
    const stepsOf = (mentions) => {
      const things = mentions.map((m) => ({ start: m.start, end: m.end, possessive: m.possessive, name: true }));
      const named = mentions[0].start;
      const put = toks.some((t, i) => i < named && !t.kind && !t.inMention && QUESTION_WORDS.has(t.word) && clauseStart(i) === clauseStart(named));
      toks.forEach((t, i) => {
        const p = !t.kind && !t.inMention && i > named && !(put && clauseStart(i) > named) ? PRONOUNS.get(t.word) : undefined;
        if (p)
          things.push({ start: i, end: i + 1, possessive: p !== "person", either: p === "either", name: false });
      });
      things.sort((a, b) => a.start - b.start);
      let chain = chainAt(toks, things[0]);
      let from = things[0];
      const meant = (last) => last !== undefined && !!toKind(last)?.kinds && namesPeople(last) && !several(last);
      const stands = (last, pronoun) => meant(last) && agrees(last, toks[pronoun.start].word);
      const scene = (c, pronoun) => {
        const [end, clause] = [Math.max(...chain.used) + 1, clauseStart(pronoun.start)];
        const said = clause > end ? looseAt(new Set([...chain.used, ...c.used]), { start: Math.min(...chain.used), end }, end, clause) : undefined;
        return !!said && hadOne(said, end) && stands(said.step, pronoun) && !samePeople(said.step, c.steps[0]);
      };
      for (const thing of things.slice(1)) {
        const c = chainAt(toks, thing);
        if (c.steps.length && (thing.name || !(stands(chain.steps[chain.steps.length - 1], thing) || scene(c, thing))))
          [chain, from] = [c, thing];
      }
      const open = opening(toks);
      const again = things.find((t) => !t.name && t.start > open.at);
      if (open.sure && again && from.possessive && chain.steps.length && Math.max(...chain.used) < open.at && !meant(chain.steps[chain.steps.length - 1]))
        chain = chainAt(toks, again);
      const steps = [...chain.steps];
      const used = new Set(chain.used);
      const opens = open.at;
      const whose = (() => {
        if (opens < 0)
          return;
        let k = opens + 1;
        if (toks[opens].word !== "whose") {
          while (k < named && !toks[k].kind && !toks[k].inMention && (SPOKEN_OF.has(toks[k].word) || toks[k].word === "else" || toks[k].word === "other"))
            k++;
          if (!["has", "have", "had"].includes(toks[k]?.word ?? "") || !["a", "an"].includes(toks[k + 1]?.word ?? ""))
            return;
          k += 2;
        }
        const p = phrases.find((x) => x.start === k);
        if (!p || p.end > named || p.possessive || inflected(p.text) || used.has(p.start))
          return;
        const then = toks[p.end];
        return toks[opens].word === "whose" || !!then && !then.kind && !then.inMention && RELATIVE.has(then.word) ? p : undefined;
      })();
      if (whose)
        used.add(whose.start);
      const asksFor = (found) => {
        if (!whose)
          return found;
        const other = found.length ? otherEnd2(whose.text) : undefined;
        if (found.length && !other)
          noOtherEnd = true;
        return other ? [...found, other] : [];
      };
      let lo = opens >= 0 && opens < Math.min(...chain.used) ? opens : 0;
      const spellsOut = (list, spanStart) => {
        const whole = toKind(steps[steps.length - 1] ?? "");
        const within = (a, b) => a < b && toks[b - 1].word === "in" && toks.slice(a, b - 1).every((t) => !t.kind && !t.inMention && ["is", "are", "was", "were"].includes(t.word));
        const kinds = list?.step.split(" or ") ?? [];
        const apart = !!list && (list.start > 0 && (toks[list.start - 1].comma || toks[list.start - 1].breaks) || within(list.end, spanStart));
        return !!whole && !whole.kinds && kinds.length > 1 && apart && namesPeople(list.step) && kinds.every((k) => toKind(k)?.type === whole.type);
      };
      for (;; ) {
        const span = { start: Math.min(...chain.used), end: Math.max(...chain.used) + 1 };
        let next;
        for (const ref of references(span.end)) {
          const c = chainAt(toks, ref.thing);
          const starts = Math.min(...c.used);
          const asks = toks.findIndex((t, k) => k >= span.end && k < starts && !t.kind && !t.inMention && QUESTION_WORDS.has(t.word));
          const hi = clauseStart(starts) > span.end ? clauseStart(starts) : asks >= 0 ? asks : starts;
          const before = looseAt(new Set([...used, ...c.used]), span, Math.max(lo, span.end), hi);
          const last = steps[steps.length - 1];
          if (ref.one !== undefined) {
            const then = before ? c.steps[0] ?? looseAt(new Set([...used, ...c.used]), { start: starts, end: Math.max(...c.used) + 1 }, Math.max(lo, hi))?.step : undefined;
            const nearest = !before ? last : hadOne(before, span.end) && !(then && samePeople(before.step, then)) ? before.step : undefined;
            if (!stands(nearest, ref.thing))
              continue;
            next = { chain: c, before };
            break;
          }
          if (ref.kind === undefined) {
            if (!before && last === undefined)
              continue;
            next = { chain: c, before };
            break;
          }
          const same = last !== undefined && samePeople(last, ref.kind) && !(ref.did && before);
          const between = !!before && (ref.definite ? samePeople(before.step, ref.kind) : refersTo(before.step, ref.kind));
          if (!same && !between && !(!ref.definite && last !== undefined && refersTo(last, ref.kind)))
            continue;
          next = { chain: c, before: same ? undefined : between ? before : undefined };
          break;
        }
        if (!next) {
          const last = steps.length || whose ? looseAt(used, span, lo) : undefined;
          if (last && !spellsOut(last, span.start))
            steps.push(last.step);
          return asksFor(steps);
        }
        if (next.before && !spellsOut(next.before, span.start))
          steps.push(next.before.step);
        chain = next.chain;
        steps.push(...chain.steps);
        chain.used.forEach((k) => used.add(k));
        lo = Math.max(chain.steps.length || next.before ? span.end : lo, next.before?.end ?? 0, clauseStart(Math.min(...chain.used)));
      }
    };
    const names = r.people.map((m) => m.character.name).join(", ");
    if (r.people.length >= 2) {
      const used = new Set;
      r.mentions.forEach((m) => {
        for (let k = m.start;k < m.end; k++)
          used.add(k);
      });
      if (!cue) {
        const open = opening(toks);
        if (!open.sure || r.mentions.some((m) => m.possessive))
          return;
        let k = open.at + 1;
        if (toks[open.at].word === "who")
          while (toks[k] && !toks[k].kind && !toks[k].inMention && (["are", "were"].includes(toks[k].word) || ARTICLES.has(toks[k].word)))
            k++;
        else if (toks[open.at].word !== "which")
          return;
        const p = phrases.find((x) => x.start === k);
        if (!p || k === open.at + 1 && toks[open.at].word === "who" || !namesPeople(p.text) || !several(p.text) || p.possessive || inflected(p.text))
          return;
        return call(names, [sided(toks, p.text, undefined, p.start)], "common");
      }
      const together = { start: Math.min(...r.mentions.map((m) => m.start)), end: Math.max(...r.mentions.map((m) => m.end)) };
      const lo = asked(toks, phrases.filter((p) => !used.has(p.start)))[0]?.start ?? 0;
      const step = looseAt(used, cue.show === "common" ? together : undefined, lo)?.step;
      if (cue.show !== "common" && !step)
        return;
      return call(names, step ? [step] : [], cue.show);
    }
    if (r.people.length === 1) {
      const m = r.people[0];
      const steps = stepsOf(r.mentions);
      if (noOtherEnd)
        return { name: "search_story", arguments: { text: r.content.join(" "), ...r.season !== undefined ? { season: r.season } : {} } };
      if (steps.length >= 2)
        return call(m.character.name, steps, cue?.show === "count" ? "count" : undefined);
      const run = bareRun(toks, m);
      if (run.length >= 2)
        return call(m.character.name, run, cue?.show === "count" ? "count" : undefined);
      const own = otherEndAsked(toks, m);
      if (own)
        return own.kind && cue?.show === "count" ? call(m.character.name, [own.kind], "count") : undefined;
      const kind = kindSaid(r);
      if (cue?.show === "count" && kind && !kind.includes(", "))
        return call(m.character.name, [directed(r, m.character, kind) ?? kind], "count");
      return;
    }
    const groups = new Set(kg.characters.map((c) => c.group));
    const pronoun = (i) => {
      let j = i - 1;
      if (toks[j]?.word === "each")
        return ["other", "others"].includes(toks[i].word);
      while (j >= 0 && (EVERYONE2.has(toks[j].word) || toks[j].word === "of"))
        j--;
      return toks[j]?.word === "than";
    };
    const again = (i) => {
      let j = i - 1;
      while (j >= 0 && ARTICLES.has(toks[j].word))
        j--;
      const first = toks[j - 1];
      return j >= 1 && ["and", "or"].includes(toks[j].word) && !!first && !first.inMention && !!toGroup(first.core, groups) && toGroup(first.core, groups) === toGroup(toks[i].core, groups);
    };
    const isGroup = (t, i = toks.indexOf(t)) => !t.inMention && !t.less && !!toGroup(t.core, groups) && !pronoun(i) && !again(i);
    const opens = opensAt(toks);
    const describes = (j) => {
      const t = toks[j];
      if (!t || t.kind || t.inMention || !ARTICLES.has(toks[j - 1]?.word ?? ""))
        return false;
      if (t.possessive && THE_WORK.has(t.word))
        return true;
      return !!t.word && !isStopword(t.word) && !QUESTION_WORDS.has(t.word) && t.word !== "most" && t.word !== "fewest";
    };
    const after = (i, ...ws) => {
      let j = describes(i - 1) ? i - 2 : i - 1;
      while (j >= 0 && ARTICLES.has(toks[j].word))
        j--;
      if (j >= 1 && toks[j].word === "of" && (NUMBER.has(toks[j - 1].word) || COLLECTION.has(toks[j - 1].word)))
        return false;
      return j >= 0 && ws.includes(toks[j].word);
    };
    const lead = toks.findIndex((t) => !ARTICLES.has(t.word) && !["some", "any"].includes(t.word) && !t.less);
    const measures = (j) => {
      while (ARTICLES.has(toks[j]?.word ?? ""))
        j++;
      const w = toks[j]?.word ?? "";
      return !toks[j]?.kind && (w === "most" || w === "fewest" || BIGGER.has(w) || SMALLER.has(w) || BIGGEST.has(w) || SMALLEST.has(w));
    };
    const measured = (i) => !toks[i].possessive && measures(i - 1) && !ARTICLES.has(toks[i - 1].word) || toks[i + 1]?.word === "of" && measures(i + 2);
    const hadBy = (i) => {
      let j = phrases.find((p) => p.start <= i && i < p.end)?.end ?? i + 1;
      if (AUXILIARY.has(toks[j]?.word ?? ""))
        j++;
      while (ARTICLES.has(toks[j]?.word ?? ""))
        j++;
      if (!toks[j] || !isGroup(toks[j], j) || toks[j].possessive)
        return false;
      for (j++;LIGHT.has(toks[j]?.word ?? "") && !HAS.has(toks[j].word); )
        j++;
      return HAS.has(toks[j]?.word ?? "") && !toks[j + 1]?.kind;
    };
    const acts = (i) => {
      if (!["a", "an"].includes(toks[i - 1]?.word ?? "") || toks[i].comma)
        return false;
      let [j, has] = [i + 1, false];
      for (;j < toks.length && !toks[j].kind && !toks[j].inMention && (LIGHT.has(toks[j].word) || HAS.has(toks[j].word)) && !toks[j - 1].comma; j++)
        has ||= HAS.has(toks[j].word);
      return toks[j]?.kind ? !namesPeople(phraseAt2(toks, j).text) : has;
    };
    const inARole = (i) => {
      if (!["a", "an"].includes(toks[i - 1]?.word ?? "") || toks[i].comma)
        return false;
      let j = i + 2;
      while (ARTICLES.has(toks[j]?.word ?? ""))
        j++;
      if (["as", "for"].includes(toks[i + 1]?.word ?? "") && !toks[i + 1].kind && toks[j]?.kind && namesPeople(phraseAt2(toks, j).text))
        return true;
      const role = phrases.find((p) => p.end === i - 2);
      return !!role && ["is", "are", "was", "were", "been"].includes(toks[i - 2]?.word ?? "") && namesPeople(role.text);
    };
    const sign = (i) => {
      const t = toks[i];
      if (!isGroup(t) || t.kind && (measured(i) || hadBy(i)))
        return 0;
      if (!t.kind || t.possessive || after(i, "which", "what", "of", "among"))
        return 2;
      if (acts(i) || inARole(i))
        return 1;
      const next = phrases.find((p) => p.start === i + 1);
      if (i > 0 && !t.comma && next && namesPeople(toks[i + 1].core))
        return 0;
      return i === lead || ["the", "every", "each"].includes(toks[i - 1]?.word ?? "") ? 1 : 0;
    };
    const first = (from, to) => {
      for (const sure of [2, 1])
        for (let i = from;i < to; i++)
          if (sign(i) === sure)
            return i;
      return -1;
    };
    const them = toks.findIndex((t, i) => i > opens && !t.kind && !t.inMention && (t.word === "them" || t.word === "they"));
    let gi = first(opens + 1, toks.length);
    let at = gi;
    if (gi < 0 && them >= 0) {
      for (let i = them - 1;i >= 0 && gi < 0; i--)
        if (isGroup(toks[i]) && !(toks[i].kind && measured(i)))
          gi = i;
      at = gi < 0 ? -1 : them;
    }
    if (gi < 0 && opens > 0)
      at = gi = first(0, opens);
    const group = gi < 0 ? undefined : toGroup(toks[gi].core, groups);
    let thing;
    if (at >= 0) {
      let s = at;
      if (describes(s - 1) && toks[s - 1].possessive)
        s--;
      while (s > 0 && (ARTICLES.has(toks[s - 1].word) || s === at && ["any", "some"].includes(toks[s - 1].word)))
        s--;
      if (s >= 2 && toks[s - 1].word === "of" && QUANTIFIERS.has(toks[s - 2].word) && toks[s - 3]?.word !== "which")
        s -= 2;
      thing = { start: s, end: at + 1, possessive: toks[at].possessive };
    }
    if (thing && ["and", "or"].includes(toks[thing.end]?.word ?? "")) {
      let j = thing.end + 1;
      while (ARTICLES.has(toks[j]?.word ?? ""))
        j++;
      const other = toks[j] && !toks[j].inMention && !toks[j].less && !pronoun(j) ? toGroup(toks[j].core, groups) : undefined;
      if (other && other !== group)
        return;
    }
    const chain = thing ? chainAt(toks, thing) : { steps: [], used: new Set };
    const used = new Set(chain.used);
    if (gi >= 0)
      used.add(phrases.find((p) => p.start <= gi && gi < p.end)?.start ?? gi);
    const span = thing && { start: Math.min(...chain.used), end: Math.max(...chain.used) + 1 };
    const free = phrases.filter((p) => !used.has(p.start) && !alternative(used, p.start));
    const put = free.find((p) => p.start > opens) ?? (chain.steps.length ? undefined : free[0]);
    const home = span ? clauseStart(span.start) : -1;
    const sameKind = (a, b) => {
      const [ka, kb] = [toKind(a), toKind(b)];
      return !!ka && !!kb && ka.type === kb.type && String(ka.kinds) === String(kb.kinds);
    };
    const said = (put && span && clauseStart(put.start) !== home ? free.find((p) => clauseStart(p.start) === home && sameKind(p.text, put.text)) : undefined) ?? put;
    const last = said && (ownRole(toks, said, span) ? otherEnd2(said.text) : sided(toks, said.text, span, said.start));
    if (said && last === undefined)
      return;
    const [stepKind, saidKind] = [toKind(chain.steps[chain.steps.length - 1] ?? ""), said ? toKind(said.text) : undefined];
    const whole = !!stepKind?.kinds && !!saidKind && !saidKind.kinds && stepKind.type === saidKind.type;
    const steps = last && !whole && (cue || chain.steps.length) ? [...chain.steps, last] : chain.steps;
    const anyWord = toks.some((t) => !t.inMention && !t.kind && !!t.word && !isStopword(t.word) && toKind(t.core) === null);
    const who = opens >= 0 && (["who", "whom"].includes(toks[opens].word) || SPOKEN_OF.has(toks[opens + 1]?.word ?? "") || toks[opens].word === "whose" && said?.start === opens + 1);
    const asksFor = (s) => {
      if (describes(s - 1))
        s -= 2;
      while (s > 0 && ARTICLES.has(toks[s - 1].word))
        s--;
      if (s === 0)
        return true;
      const [w, w1, w2] = [toks[s - 1].word, toks[s - 2]?.word, toks[s - 3]?.word];
      if (["which", "what", "among"].includes(w))
        return true;
      if (w !== "of")
        return false;
      if (w1 === "one" && w2 === "which")
        return true;
      return s === 1 || toks[s - 2].breaks || ["which", "who", "whom", "out"].includes(w1);
    };
    const head = !!thing && ["with", "without", "who", "that", "whose"].includes(toks[thing.end]?.word ?? "");
    if (thing && (cue?.show === "rank" || cue?.show === "none") && opens >= 0 && QUESTION_WORDS.has(toks[opens].word) && at > opens && !asksFor(thing.start) && !head)
      return;
    if (cue?.show === "rank" && (steps.length || anyWord))
      return call(group, steps, "rank");
    if (cue?.show === "none" && steps.length)
      return call(group, steps, "none");
    if (cue?.show === "count" && group && steps.length)
      return call(group, steps, "count");
    if (!cue && group && chain.steps.length)
      return call(group, steps);
    if (cue || !group || !thing || !said || !last)
      return;
    const beside = thing.start === at && said.start === thing.end && namesPeople(said.text) && !toks[thing.end - 1].comma;
    const coordinate = toks.slice(said.end, thing.start).every((t) => ["and", "or"].includes(t.word) || ARTICLES.has(t.word)) && said.end <= thing.start && namesPeople(said.text) && !inflected(said.text);
    const joins = toks.slice(thing.end, said.start);
    const coordinateAfter = thing.end <= said.start && joins.some((t) => ["and", "or"].includes(t.word)) && joins.every((t) => ["and", "or", "the", "all"].includes(t.word)) && said.end === said.start + 1 && isGroup(toks[said.start], said.start) && !inflected(said.text);
    const scene = said.start < opens && clauseStart(said.start) !== home;
    const mutual = said.text.split(" ").some((_, i, ws) => phraseOf(NO_TOPIC.pairs, ws, i) > 0);
    const later = opens >= said.end && said.start >= thing.end;
    if (beside || who && (later || !asksFor(thing.start)) && !coordinate && !coordinateAfter && !scene && !mutual)
      return call(group, [last]);
    return;
  }
  var THE_WORK = new Set(["show", "series", "story"]);
  declare([...THE_WORK].filter((w) => w.length > 5));
  var AT_LARGE = new Set([...SPOKEN_OF, "everyone", "everybody", "anyone", "anybody", "cast", "member", "members"]);
  var IS_THERE = [
    "show|shows|showed|showing up",
    "turn|turns|turned|turning up",
    "pop|pops|popped|popping up",
    "come|comes|came|coming up",
    "feature|features|featured|featuring",
    "figure|figures|figured|figuring in|among",
    "is|are|was|were|be|been seen|present|shown|featured|included|involved|listed",
    "part of",
    "member|members of",
    "belong|belongs|belonged|belonging to|among",
    "count|counts|counted|counting as|among",
    "number|numbers|numbered among",
    "is|are|was|were|be|been considered|classed|classified|regarded",
    "is|are|was|were|be|been considered|classed|classified|regarded as",
    "considered|classed|classified|regarded as",
    "make|makes|made|making up",
    "serve|serves|served|serving as",
    "act|acts|acted|acting as",
    "function|functions|functioned|functioning as",
    "fill|fills|filled|filling the|a",
    "play|plays|played|playing the|a",
    "role|roles",
    "role|part of",
    "group of"
  ];
  var WAS_SO = [
    "take|takes|took|taking place",
    "occur|occurs|occurred|occurring",
    "come|comes|came|coming about",
    "exist|exists|existed|existing",
    "on record",
    "on the books",
    "is|are|was|were|be|been recorded|documented|known|found",
    "recorded|documented|found",
    "end|ends|ended|ending up",
    "wind|winds|wound|winding up",
    "as in",
    "namely"
  ];
  var WHOLE_SHOW = [
    "across|over|throughout|through|during the|its|this whole|entire|full series|show|run",
    "whole|entire|full series|show|run",
    "run of",
    "course of",
    "series",
    "throughout",
    "from beginning to end",
    "overall",
    "altogether",
    "in total",
    "at any|some point|time"
  ];
  var SEASONS_TOGETHER = ["at least one", "either one", "either", "any one", "one or the other", "one or both", "inclusive", "inclusively"];
  var IN_PAIRS = ["pair|pairs|pairing|pairings", "couple|couples", "twosome|twosomes", "each other", "one another", "together"];
  var UNNAMED = new Set(["one", "another", "two", "someone", "somebody"]);
  var A_SECOND = new Set(["another", "two", "someone", "somebody"]);
  var BE = new Set(["is", "are", "was", "were", "been"]);
  var THE_LIST = [
    "roster|rosters",
    "lineup|lineups",
    "rundown|rundowns",
    "roll call",
    "tally|tallies",
    "inventory",
    "catalog|catalogue",
    "overview",
    "breakdown",
    "summary",
    "chart|charts",
    "case|cases",
    "instance|instances",
    "example|examples",
    "occurrence|occurrences"
  ];
  var IN_FULL = ["full", "complete", "whole", "entire", "comprehensive", "exhaustive", "combined", "single", "only", "solely", "purely", "strictly", "specifically", "simply"];
  var CARRIES = ["having", "carry|carries|carried|carrying on", "conduct|conducts|conducted|conducting", "engage|engages|engaged|engaging in", "locked in", "caught up in"];
  var NO_TOPIC_ALONE = new Set(["as", "across", "through", "among", "amongst", "into", "within", "if", "than"]);
  var SPEAKER = new Set(["i", "we"]);
  var WILL_OR_SHOULD = new Set(["should", "would", "can", "could", "may", "ll", "m", "re", "d", "am", "are"]);
  declare(WILL_OR_SHOULD);
  var AFTER_A_REQUEST = new Set(["up", "out", "off", "through", "over", "me"]);
  var BEFORE_WHAT_IS_ASKED = new Set(["every", "all", "each", "the", "a", "an", "any"]);
  var spelt = (list) => list.flatMap((p) => p.split(" ").reduce((all, alts) => all.flatMap((a) => alts.split("|").map((w) => [...a, w])), [[]]));
  var NO_TOPIC = {
    there: spelt(IS_THERE),
    so: spelt(WAS_SO),
    whole: spelt(WHOLE_SHOW),
    together: spelt(SEASONS_TOGETHER),
    pairs: spelt(IN_PAIRS),
    list: spelt(THE_LIST),
    full: spelt(IN_FULL),
    carries: spelt(CARRIES)
  };
  var phraseOf = (phrases, ws, i) => Math.max(0, ...phrases.filter((p) => p.every((w, k) => ws[i + k] === w)).map((p) => p.length));
  function askedWords(r, groups) {
    const toks = tokens(r);
    const ws = toks.map((t) => t.word);
    const lists = (t, i) => AT_LARGE.has(t.word) || !isStopword(t.word) && (!!toGroup(t.word, groups) || toKind(t.word) !== undefined) || groupPhraseLength(ws, i) > 0 || phraseLength(ws, i) > 1 || phraseOf(NO_TOPIC.pairs, ws, i) > 0;
    const { at, sure } = opening(toks);
    const opens = at > 0 && (sure || !toks.slice(0, at).some(lists)) && toks.some((t, i) => i >= at && lists(t, i));
    const asked = r.raw.slice(opens ? at : 0);
    const out = asked.flatMap((w) => words(w));
    const owned = new Set;
    let n = 0;
    for (const w of asked) {
      const parts = words(w);
      if (/['\u2019]s?$/.test(w.replace(/[.,;:!?]+$/, "")) && parts.length) {
        owned.add(n + parts.length - 1);
        if (parts[parts.length - 1] === "s" && parts.length > 1)
          owned.add(n + parts.length - 2);
      }
      n += parts.length;
    }
    return Object.assign(out, { owned });
  }
  function listCall(kg, r) {
    const withSeason = (args) => r.season !== undefined ? { ...args, season: r.season } : args;
    const groups = new Set(kg.characters.map((c) => c.group));
    const ws = askedWords(r, groups);
    const owned = ws.owned;
    const named = [];
    const before = (i) => i < ws.length && !isStopword(ws[i]) && (toKind(ws[i]) !== undefined || !!toGroup(ws[i], groups)) && !owned.has(i - 1);
    let listing = false;
    let so = false;
    let pairs = ws.filter((w) => ["who", "whom", "whose"].includes(w)).length > 1 || ws.some((_, i) => phraseOf(NO_TOPIC.pairs, ws, i) > 0) || ws.some((w, i) => i > 1 && w === "by" && ["whom", "who"].includes(ws[i + 1] ?? ""));
    const second = ws.some((w) => A_SECOND.has(w));
    for (let i = 0;i < ws.length; ) {
      const [what, n] = Object.entries(NO_TOPIC).map(([k, ps]) => [k, phraseOf(ps, ws, i)]).reduce((a, b) => b[1] > a[1] ? b : a);
      if (n) {
        if (what === "full" && phraseOf(NO_TOPIC.there, ws, i + n))
          return;
        if (what === "so")
          so = true;
        if (what === "pairs")
          pairs = true;
        i += n;
        continue;
      }
      if (ENDED.has(ws[i]) && ENDED_IN.has(ws[i + 1] ?? "")) {
        let k = i + 2;
        while (ARTICLES.has(ws[k] ?? ""))
          k++;
        const [was, now] = [named[named.length - 1], toKind(ws[k] ?? "")];
        if (was?.kind?.kinds && now?.kinds && was.kind.type === now.type && String(was.kind.kinds) !== String(now.kinds)) {
          named.pop();
          i = k;
          continue;
        }
      }
      if (NO_TOPIC_ALONE.has(ws[i]) || UNNAMED.has(ws[i]) || ws[i] === "else" && UNNAMED.has(ws[i - 1] ?? "")) {
        i++;
        continue;
      }
      if (named.length && SPEAKER.has(ws[i]) && !owned.has(i) && WILL_OR_SHOULD.has(ws[i + 1] ?? "")) {
        if (ws.slice(i + 1).some((w) => !isStopword(w) && (toKind(w) !== undefined || !!toGroup(w, groups))))
          return;
        break;
      }
      const together = groupPhraseLength(ws, i);
      if (together) {
        const text = ws.slice(i, i + together).join(" ");
        named.push({ text, group: toGroup(text, groups), kind: undefined, whole: false, bare: false, next: false });
        i += together;
        continue;
      }
      const phrase = phraseLength(ws, i);
      const run = phrase < 2 && toKind(ws[i]) && ws[i + 1] !== undefined && takesKindBefore(ws[i + 1]) && toKind(`${ws[i]} ${ws[i + 1]}`) ? 2 : phrase;
      const text = ws.slice(i, i + Math.max(run, 1)).join(" ");
      const joined = ["or", "and"].includes(ws[i - 1] ?? "") && !!named.length && named[named.length - 1].bare && named[named.length - 1].end === i - 1;
      const bare = BE.has(ws[i - 1] ?? "") || joined;
      const of = owned.has(i - 1) && A_SECOND.has(ws[ws[i - 1] === "s" ? i - 2 : i - 1] ?? "");
      i += Math.max(run, 1);
      if (run < 2) {
        if (LISTING.has(stem(text)))
          listing = true;
        if (isStopword(text) || LISTING.has(stem(text)) || AT_LARGE.has(text))
          continue;
      }
      const group = run < 2 ? toGroup(text, groups) : undefined;
      const kind = toKind(text);
      if (!group && kind === undefined && ws.slice(0, i - 1).every((w) => isStopword(w) && !QUESTION_WORDS.has(w))) {
        let k = i;
        while (AFTER_A_REQUEST.has(ws[k] ?? ""))
          k++;
        if (BEFORE_WHAT_IS_ASKED.has(ws[k] ?? "")) {
          i = k;
          continue;
        }
      }
      if (!group && kind === undefined)
        return;
      const whole = kind ? text.split(" ").find((w) => WHOLE_KIND.has(stem(w))) : undefined;
      named.push({ text: whole ?? text, group, kind, whole: !!whole, bare, next: before(i), of, end: i });
    }
    const same = (xs) => xs.every((x) => x === xs[0]);
    const two = pairs || second && named.some((n) => n.kind && (!n.group || n.of)) || named.length > 0 && named.every((n) => n.bare && n.whole);
    if (!so && !two && named.every((n) => n.group) && same(named.map((n) => n.group)) && (named.length || listing || r.season !== undefined)) {
      return { name: "list_characters", arguments: withSeason(named.length ? { group: named[0].text } : {}) };
    }
    const kinds = named.flatMap((n) => n.kind ? [n.kind] : []);
    if (!named.length || named.some((n) => n.kind === undefined))
      return;
    if (!kinds.length)
      return r.season !== undefined ? { name: "list_relationships", arguments: withSeason({}) } : undefined;
    const whole = named.find((n) => n.whole);
    const ofAKind = named.some((n, i) => n.kind === null && !!named[i - 1]?.kind?.kinds && named[i - 1].next);
    if (same(kinds.map((k) => `${k.type} ${k.kinds?.join(" ") ?? ""}`))) {
      return whole || two || ofAKind ? { name: "list_relationships", arguments: withSeason({ kind: (whole ?? named.find((n) => n.kind)).text }) } : undefined;
    }
    const said = [...new Set(named.filter((n) => n.kind).map((n) => n.text))].join(" ");
    const ended = kinds.every((k) => k.kinds) ? toKind(said) : undefined;
    if (!ended?.kinds || !named.filter((n) => n.kind?.label === ended.label).every((n) => n.next))
      return;
    return { name: "list_relationships", arguments: withSeason({ kind: said }) };
  }
  declare([
    ...LISTING_WORDS,
    ...PASSIVE,
    ...PERFECT,
    ...OPENING_VERBS,
    ...ONE_TIE,
    ...BIGGEST,
    ...SMALLEST,
    ...BIGGER,
    ...SMALLER,
    ...NUMBER,
    ...COLLECTION,
    ...KEEPS,
    ...AWAY,
    ...EVERYONE2,
    ...NONE,
    ...BEFORE_A_NAME,
    ...SEVERAL,
    ...ARTICLES,
    ...AUXILIARY,
    ...LIGHT,
    ...HAS,
    ...PERSON_WORDS,
    ...SOMEONE,
    ...HEADS,
    ...TOGETHER,
    ...OF_THOSE,
    ...QUANTIFIERS,
    ...RELATIVE,
    ...PREPOSITIONS,
    ...PRONOUNS.keys(),
    ...THEY.keys(),
    ...DEMONSTRATIVES,
    ...QUESTION_WORDS,
    ...OPENERS,
    ...SPOKEN_OF,
    ...FURTHER,
    ..."most fewest least many than both common mutual same share shares shared each other single among with without whose out not children people men women during including".split(" "),
    ...AT_LARGE,
    ...Object.values(NO_TOPIC).flat().filter((p) => p.length === 1).flat(),
    ...NO_TOPIC_ALONE,
    ...AFTER_A_REQUEST,
    ...BEFORE_WHAT_IS_ASKED
  ]);
  var PHRASES_OF_SEVERAL = Object.values(NO_TOPIC).flat().filter((p) => p.length > 1);
  var ONLY_IN_A_PHRASE = new Set(PHRASES_OF_SEVERAL.flat().filter((w) => !isStopword(w) && !RULE_WORDS.has(w)));
  reads(ONLY_IN_A_PHRASE);
  var handOn = (r, calls) => {
    const { respelt, unread } = r.spelt;
    if (!respelt.length && !unread.length)
      return calls;
    return calls.map((c) => ({ ...c, ...unread.length ? { unread } : {}, ...respelt.length ? { respelt } : {} }));
  };
  function byRules(kg, r) {
    const withSeason = (args) => r.season !== undefined ? { ...args, season: r.season } : args;
    const form = formCall(kg, r);
    if (form)
      return [form];
    if (r.people.length >= 2)
      return [connectionBetween2(r, r.people[0].character, r.people[1].character)];
    if (r.people.length === 1) {
      const only = r.people[0];
      const toks = r.raw.map((w) => words(w).join(" "));
      const neighbour = toks[only.start - 1] === "and" ? only.start - 2 : toks[only.end] === "and" ? only.end + 1 : -1;
      const word = toks[neighbour];
      if (word && nameLike(kg, word)) {
        const m = resolveName(kg, word);
        if (m && m.score >= 0.55 && m.character !== only.character) {
          return [neighbour < only.start ? connectionBetween2(r, m.character, only.character) : connectionBetween2(r, only.character, m.character)];
        }
      }
      const own = otherEndAsked(tokens(r), only);
      if (own && !own.kind)
        return [{ name: "search_story", arguments: withSeason({ text: r.content.join(" ") }) }];
      if (own)
        return [{ name: "relationships_of", arguments: withSeason({ character: only.character.name, kind: own.kind }) }];
      return [relationshipsOf3(r, only.character, kindSaid(r))];
    }
    const list = listCall(kg, r);
    if (list)
      return [list];
    if (r.content.length && r.content.length <= 3) {
      const m = resolveName(kg, r.content.join(" "));
      if (m && (m.score >= 0.7 || m.score >= 0.55 && r.content.some((w) => nameLike(kg, w))))
        return [relationshipsOf3(r, m.character, undefined)];
    }
    if (!r.content.length)
      return [];
    return [{ name: "search_story", arguments: withSeason({ text: r.content.join(" ") }) }];
  }
  var READINGS = 16;
  var OF_ANY_KIND = ["kind", "sort", "type", "way", "manner", "whatever", "whatsoever", "somehow"];
  var OF_EACH_ALIKE = ["alike", "equally", "likewise"];
  declare([...OF_ANY_KIND, ...OF_EACH_ALIKE].filter((w) => w !== OF_ANY_KIND[0]));
  var NAMES_NO_KIND = new Set([...OF_ANY_KIND, ...OF_ANY_KIND.map((w) => `${w}s`), ...OF_EACH_ALIKE]);
  function kindNotRead(r, calls) {
    const [call] = calls;
    const every = calls.length === 1 && (call.name === "relationships_of" && !call.arguments.kind || call.name === "follow_relationships" && !call.arguments.steps);
    if (!every)
      return [];
    const toks = tokens(r);
    const { at, sure } = opening(toks);
    const speaker = (t) => t?.word.split(" ")[0] === "i";
    const ofSpeaker = (i) => speaker(toks[i - 1]) || speaker(toks[i - 2]);
    const outside = (i) => ONLY_IN_A_PHRASE.has(toks[i].word) && (!!toks[i - 1]?.inMention || !!toks[i + 1]?.inMention) && !PHRASES_OF_SEVERAL.some((p) => p.some((w, k) => w === toks[i].word && p.every((x, j) => toks[i - k + j]?.word === x)));
    const passed = (t, i) => !t.inMention && /^[a-z]+$/.test(t.word) && !isStopword(t.word) && (!isRead(t.word) || outside(i) || !t.kind && phraseWordOnly(t.word) && !RULE_WORDS.has(t.word)) && !NAMES_NO_KIND.has(t.word) && toKind(t.core) === undefined && !toGroup(t.core) && !ofSpeaker(i);
    const ofPerson = (t) => t.inMention || t.kind || ASKS_WHO.has(t.word) || PRONOUNS.has(t.word) || THEY.has(t.word) || !!toGroup(t.core);
    const bare = call.name === "relationships_of" && sure && !toks.slice(at).some(ofPerson);
    const clause = toks.map((_, i) => toks.slice(0, i).filter((t) => t.breaks).length);
    const named = new Set(bare ? toks.flatMap((t, i) => t.inMention ? [clause[i]] : []) : []);
    const asSuch = (t, i) => (!sure || i >= at) && !t.inMention && !t.kind && namesAnyKind(t.word) && !isStopword(t.word) && !SOMEONE.has(t.word) && !(i > 0 && passed(toks[i - 1], i - 1));
    const owned = (i) => !!toks[i - 1]?.inMention && toks[i - 1].possessive;
    const any = toks.some(asSuch);
    return [...new Set(toks.filter((t, i) => (!sure || i >= at || named.has(clause[i])) && passed(t, i) && (!any || owned(i))).map((t) => t.word))];
  }
  var THE_SPEAKERS = new Set(["my", "our"]);
  function speakersOwn(r) {
    const toks = tokens(r);
    const { at, sure } = opening(toks);
    const person = (t) => !!t && (t.inMention ? /^[a-z]/.test(t.core) : t.kind || !!toGroup(t.core));
    return toks.flatMap((t, i) => THE_SPEAKERS.has(t.word) && !t.inMention && (!sure || i >= at) && person(toks[i + 1]) ? [`${t.word} ${toks[i + 1].word}`] : []);
  }
  function ownedNotRead(r, calls) {
    if (!calls.length || calls[0].name === "search_story")
      return [];
    const toks = tokens(r);
    const { at, sure } = opening(toks);
    const unread = (t) => !t.inMention && !t.kind && /^[a-z]+$/.test(t.word) && !isStopword(t.word) && !isRead(t.word) && toKind(t.core) === undefined && !toGroup(t.core);
    const owner = (t) => !!t && t.inMention && t.possessive && !t.comma && !t.breaks;
    return toks.flatMap((t, i) => (!sure || i >= at) && owner(toks[i - 1]) && unread(t) && (t.possessive || !(toks[i + 1]?.kind || toks[i + 1]?.inMention)) ? [t.word] : []);
  }
  var UNREAD_TO_WEIGH = 3;
  function outweighed(r, calls) {
    if (!calls.length || calls[0].name === "search_story")
      return [];
    const toks = tokens(r);
    const { at, sure } = opening(toks);
    let start = Math.max(at, 0);
    if (!sure)
      while (start > 0 && !toks[start - 1].breaks)
        start--;
    const asked = r.raw.findIndex((w, i) => i >= start && /\?\W*$/.test(w));
    const end = asked >= 0 ? asked + 1 : toks.length;
    const speaker = (t) => t?.word.split(" ")[0] === "i";
    const content = toks.map((t, i) => ({ t, i })).filter(({ t, i }) => i >= start && i < end && !t.inMention && /^[a-z]+$/.test(t.word) && !isStopword(t.word) && !speaker(toks[i - 1]) && !speaker(toks[i - 2]));
    const unread = content.filter(({ t }) => !t.kind && !isRead(t.word) && toKind(t.core) === undefined && !toGroup(t.core));
    const names = r.mentions.filter((m) => m.start >= start && m.start < end).length;
    const read = content.length - unread.length + names;
    return unread.length >= UNREAD_TO_WEIGH && unread.length > read ? unread.map(({ t }) => t.word) : [];
  }
  function wordsNotRead(kg, question) {
    const r = read(kg, question);
    const toks = tokens(r);
    const { at, sure } = opening(toks);
    let start = Math.max(at, 0);
    if (!sure)
      while (start > 0 && !toks[start - 1].breaks)
        start--;
    const asked = r.raw.findIndex((w, i) => i >= start && /\?\W*$/.test(w));
    const end = asked >= 0 ? asked + 1 : toks.length;
    const speaker = (t) => t?.word.split(" ")[0] === "i";
    return toks.filter((t, i) => i >= start && i < end && !t.inMention && /^[a-z]+$/.test(t.word) && !isStopword(t.word) && !speaker(toks[i - 1]) && !speaker(toks[i - 2]) && !t.kind && !isRead(t.word) && toKind(t.core) === undefined && !toGroup(t.core)).map((t) => t.word);
  }
  function ruled(kg, question) {
    const r = read(kg, question);
    const calls = byRules(kg, r);
    const passed = [...new Set([...kindNotRead(r, calls), ...speakersOwn(r), ...ownedNotRead(r, calls), ...outweighed(r, calls)])].filter((w) => !r.spelt.unread.some((u) => u.typed === w));
    if (passed.length)
      r.spelt.unread = [...r.spelt.unread, ...passed.map((typed) => ({ typed, may: [] }))];
    const { unread } = r.spelt;
    if (!unread.length || unread.some((u) => u.may.length < 2) || unread.reduce((n, u) => n * u.may.length, 1) > READINGS)
      return { r, calls };
    let texts = [r.spelt.text];
    for (const u of unread)
      texts = texts.flatMap((t) => u.may.map((w) => t.replace(new RegExp(`\\b${u.typed}\\b`, "gi"), w)));
    const each = texts.map((t) => {
      const reading = read(kg, t);
      return reading.spelt.unread.length ? undefined : JSON.stringify(byRules(kg, reading));
    });
    if (each[0] === undefined || each.some((c) => c !== each[0]))
      return { r, calls };
    const either = unread.map((u) => ({ typed: u.typed, read: u.may.join(" or ") }));
    return { r: { ...r, spelt: { ...r.spelt, respelt: [...r.spelt.respelt, ...either], unread: [] } }, calls: JSON.parse(each[0]) };
  }
  function routeByRules(kg, question) {
    const { r, calls } = ruled(kg, question);
    return handOn(r, calls);
  }

  // src/core/fallback.ts
  var abstains = (res) => !res || !res.ok || res.misread.length > 0 || res.tool === "search_story";
  function asTool(call) {
    const { seasons, ...rest } = call.arguments ?? {};
    const season = seasons === undefined ? {} : { season: seasons };
    switch (call.name) {
      case "follow_relationships":
        return { name: call.name, arguments: { ...rest, ...seasons === undefined ? {} : { seasons } } };
      case "connection_between": {
        const { kind: _asked, ...pair } = rest;
        return { name: call.name, arguments: { ...pair, ...season } };
      }
      default:
        return { name: call.name, arguments: { ...rest, ...season } };
    }
  }
  function rulesThenModel(kg, question, response) {
    const calls = routeByRules(kg, question);
    const rules = { calls, result: calls[0] ? callTool(kg, calls[0]) : undefined };
    const taught = response ? modelCalls(response)[0] : undefined;
    const call = taught && asTool(taught);
    const model = { calls: call ? [call] : [], result: call && callTool(kg, call) };
    if (abstains(rules.result))
      return { from: abstains(model.result) ? "none" : "model", ...model, rules };
    if (abstains(model.result))
      return { from: "rules", ...rules, rules };
    if (sameAnswer(rules.result, model.result))
      return { from: "rules", ...rules, rules, agreed: true };
    const unread = wordsNotRead(kg, question);
    const mistyped = !!(calls[0].respelt?.length || calls[0].unread?.length);
    if (!unread.length || mistyped)
      return { from: "rules", ...rules, rules, other: { from: "model", ...model } };
    return { from: "model", ...model, rules, other: { from: "rules", ...rules }, unread };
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
  // src/web/ask.ts
  var SCRIPT_URL = document.currentScript?.src ?? new URL("web/ask.js", location.href).href;
  var url = (rel) => new URL(rel, SCRIPT_URL).href;
  var EXAMPLES = [
    "Who is Orson?",
    "Who did Gaby have an affair with in season 1?",
    "What happened between Susan and Edie?",
    "Villains of season 6",
    "All the affairs",
    "blackmail",
    "Who killed Bree's husband?",
    "Who had the most affairs?",
    "Which housewives never had an affair?"
  ];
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
  var other;
  var turn = 0;
  var savedFilters;
  var svgEl = () => document.querySelector("#network");
  var idOf = (el) => el.__data__?.id;
  var hitNodes = new Set;
  var hitEdges = new Set;
  var focus;
  var counts = new Map;
  var SVG_NS = "http://www.w3.org/2000/svg";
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
      if (badge.textContent !== String(n))
        badge.textContent = String(n);
    }
    for (const el of svg.querySelectorAll(".link-group")) {
      const id = idOf(el);
      el.classList.toggle("kg-hit", on && !!id && hitEdges.has(id));
      el.classList.toggle("kg-focus", !!focus && !!id && focus.edges.has(id));
    }
  }
  function askedSeasons(res) {
    const said = res.understood.season ?? res.understood.seasons;
    return said === undefined ? undefined : toSeasons(said);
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
    const named = results.flatMap((res) => askedSeasons(res) ?? []);
    if (named.length)
      hook.state.selectedSeasons = new Set(named);
    const { selectedSeasons, selectedNodeTypes, selectedEdgeTypes } = hook.state;
    const needs = [];
    for (const res of results) {
      const set = askedSeasons(res);
      const within = (seasons) => {
        const some = set ? seasons.filter((s) => set.includes(s)) : [];
        return some.length ? some : seasons;
      };
      for (const r of res.relationships) {
        selectedEdgeTypes.add(r.type);
        selectedNodeTypes.add(r.source.group).add(r.target.group);
        needs.push(within(r.seasons), r.source.seasons, r.target.seasons);
      }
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
    counts = new Map(results.flatMap((r) => (r.tally ?? []).map((t) => [t.character.id, t.count])));
    focus = undefined;
    if (!hitNodes.size && !results.some(askedSeasons))
      return paint();
    const redrawn = reveal(results);
    paint();
    fitSoon(redrawn);
  }
  function clearAll() {
    answers = [];
    other = undefined;
    turn++;
    hitNodes = new Set;
    hitEdges = new Set;
    counts = new Map;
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
    worker.postMessage({ type: "load", vendorUrl: url("vendor/cactus/"), modelUrl: url("model/") });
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
    const mine = ++turn;
    other = undefined;
    setBusy(true);
    try {
      const first = rulesThenModel(kg, q);
      const reading = needle === "ready";
      source = { via: "rules", ...reading ? { model: "reading" } : {} };
      answers = run(first.rules.calls);
      if (first.from === "rules") {
        renderAnswers();
        highlight(answers.map((a) => a.result));
      }
      if (reading) {
        try {
          const { response, ms } = await askNeedle(q);
          if (mine !== turn)
            return;
          const read = rulesThenModel(kg, q, response);
          const shown = read.from === "model" ? [{ call: read.calls[0], result: read.result }] : answers;
          source = read.from === "model" ? { via: "model", ms, alone: !read.other } : { via: "rules", ms, ...read.other ? {} : { model: read.agreed ? "same" : "none" } };
          if (read.other) {
            const why = read.unread && `The lookup rules read nothing by ${read.unread.map((w) => `“${w}”`).join(", ")}.`;
            other = { via: read.other.from, answers: read.other.calls.slice(0, 1).map((call) => ({ call, result: read.other.result })), ms, first: read.from === "model" ? "model" : "rules", why };
          }
          if (shown === answers && first.from === "rules")
            return refreshSource();
          answers = shown;
        } catch (err) {
          if (mine !== turn)
            return;
          console.warn("The model failed, using the lookup rules alone:", err);
          source = { via: "rules" };
          if (first.from === "rules")
            return refreshSource();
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
      if (mine === turn)
        setBusy(false);
    }
  }
  function switchReading() {
    if (!other)
      return;
    const now = source.via;
    [answers, other] = [other.answers, { ...other, via: now, answers }];
    source = other.via === "rules" ? { via: "model", ms: other.ms, alone: false } : { via: "rules", ms: other.ms };
    renderAnswers();
    highlight(answers.map((a) => a.result));
  }
  function rerun(index, call) {
    turn++;
    other = undefined;
    setBusy(false);
    if (source.via === "rules" && source.model === "reading")
      source = { via: "rules" };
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
    }), h("span", {}, "Second opinion from an on-device model")), h("div", { class: `kg-needle-status kg-${needle}` }, needle === "off" ? "Off: questions are read by the lookup rules alone. Switching on downloads a 35 MB model once and runs it in this browser. It answers what the lookup rules cannot read and gives a second reading where it reads a question differently; nothing you type leaves your machine." : needleStatus));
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
  var REACHED_ROWS = 60;
  function followRows(res) {
    const groups = res.groups ?? [];
    if (!groups.length && !res.tally?.length)
      return [];
    const rels = new Map(res.relationships.map((r) => [r.id, r]));
    const names = new Map;
    for (const r of res.relationships)
      names.set(r.source.id, r.source.name).set(r.target.id, r.target.name);
    const lit = (paths) => {
      const nodes = new Set;
      const edges = new Set;
      for (const { start, path } of paths) {
        nodes.add(start.id);
        for (const hop of path) {
          nodes.add(hop.to);
          for (const id of hop.via) {
            edges.add(id);
            const r = rels.get(id);
            if (r)
              nodes.add(r.source.id).add(r.target.id);
          }
        }
      }
      return { nodes, edges };
    };
    const hover = (mine) => ({
      tabIndex: 0,
      onmouseenter: () => (focus = mine, paint()),
      onmouseleave: () => (focus = undefined, paint())
    });
    const pathLine = (start, path) => h("div", { class: "kg-path" }, h("span", {}, start.name), ...path.flatMap((hop) => {
      const r = rels.get(hop.via[0] ?? "");
      return [
        h("span", { class: `kg-badge ${hop.inferred ? "kg-badge-inferred" : `kg-type-${r?.type ?? ""}`}`, title: hop.inferred ? "Not recorded as a relationship of its own: it follows from recorded ones" : r?.description }, hop.inferred ? `${hop.inferred}, inferred` : r?.kind ?? r?.type ?? "?"),
        h("span", {}, names.get(hop.to) ?? hop.to)
      ];
    }));
    const reachedRow = (p, paths) => {
      const mine = lit(paths);
      const last = paths[0]?.path.at(-1);
      return h("li", {
        class: "kg-row kg-reached",
        ...hover(mine),
        onclick: () => {
          cancelFit();
          zoomTo(mine.nodes);
          if (paths.length === 1 && last && !last.inferred && last.via[0])
            window.dhGraph?.evidence?.showRelationship(last.via[0]);
        }
      }, h("div", { class: "kg-row-head" }, h("span", { class: "kg-names" }, p.character.name), h("span", { class: "kg-seasons" }, seasonRange(p.character.seasons))), ...paths.map((x) => pathLine(x.start, x.path)));
    };
    let room = REACHED_ROWS;
    const take = (xs) => {
      const some = xs.slice(0, Math.max(0, room));
      room -= some.length;
      return some;
    };
    const rest = (n) => n > 0 ? h("div", { class: "kg-subhead" }, `… and ${n} more`) : null;
    if (res.show === "common") {
      const shared = groups[0]?.people ?? [];
      const shown = take(shared);
      return [
        h("ul", { class: "kg-rows" }, ...shown.map((p) => reachedRow(p, groups.flatMap((g) => {
          const q = g.people.find((x) => x.character.id === p.character.id);
          return q ? [{ start: g.start, path: q.path }] : [];
        })))),
        rest(shared.length - shown.length)
      ];
    }
    if (res.tally) {
      const reached = new Map(groups.map((g) => [g.start.id, g]));
      const shown = take(res.tally);
      return [
        h("ol", { class: "kg-rows kg-tally" }, ...shown.map((t) => {
          const g = reached.get(t.character.id);
          const mine = g ? lit(g.people.map((p) => ({ start: g.start, path: p.path }))) : { nodes: new Set([t.character.id]), edges: new Set };
          const who = g?.people.map((p) => p.character.name) ?? [];
          return h("li", { class: "kg-row", ...hover(mine), onclick: () => (cancelFit(), zoomTo(mine.nodes)) }, h("div", { class: "kg-row-head" }, h("span", { class: "kg-names" }, t.character.name), h("span", { class: "kg-tally-count" }, String(t.count))), who.length ? h("div", { class: "kg-desc" }, who.length > 8 ? `${who.slice(0, 8).join(", ")} and ${who.length - 8} more` : who.join(", ")) : null);
        })),
        rest(res.tally.length - shown.length)
      ];
    }
    const out = [];
    let left = 0;
    for (const g of groups) {
      const shown = take(g.people);
      left += g.people.length - shown.length;
      if (!shown.length)
        continue;
      if (groups.length > 1)
        out.push(h("div", { class: "kg-subhead" }, `From ${g.start.name} · ${g.people.length}`));
      out.push(h("ul", { class: "kg-rows" }, ...shown.map((p) => reachedRow(p, [{ start: g.start, path: p.path }]))));
    }
    out.push(rest(left));
    return out;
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
  var SHOWS = ["list", "count", "rank", "common", "none"];
  var PLACEHOLDERS = { limit: "usual", start: "everyone", steps: "none" };
  function callForm(index, a) {
    const tool = TOOLS.find((t) => t.name === a.call.name) ?? TOOLS[0];
    const read = (form, toolName) => {
      const def = TOOLS.find((t) => t.name === toolName);
      const args = {};
      for (const [name, p] of Object.entries(def.parameters.properties)) {
        const v = form.elements.namedItem(name)?.value.trim();
        if (v)
          args[name] = typeOf(p) === "integer" ? Number(v) : v;
      }
      return { name: toolName, arguments: args };
    };
    const typeOf = (p) => p.wide?.type ?? p.type;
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
        const started = typeof old.start === "string" && !old.group ? old.start.split(/\s*,\s*/) : [];
        const names = [old.character, old.first, old.second, ...started].filter(Boolean);
        const args = {};
        for (const name of Object.keys(next.parameters.properties)) {
          if (name === "character" || name === "first")
            args[name] = names[0];
          else if (name === "second")
            args[name] = names[1];
          else if (name === "start")
            args[name] = names.join(", ") || old.group;
          else if (name === "steps")
            args[name] = old.kind;
          else if (name === "kind")
            args[name] = old.kind ?? (typeof old.steps === "string" ? old.steps.split(/\s*>\s*/)[0] : undefined);
          else if (name === "season" || name === "seasons")
            args[name] = old.season ?? old.seasons;
          else if (old[name] !== undefined)
            args[name] = old[name];
        }
        for (const name of Object.keys(args))
          if (args[name] === undefined)
            delete args[name];
        rerun(index, { name: next.name, arguments: args });
      }
    }, ...TOOLS.map((t) => h("option", { value: t.name, selected: t.name === tool.name }, t.name.replace(/_/g, " ")))));
    for (const [name, p] of Object.entries(tool.parameters.properties)) {
      const understood = a.result.understood[name];
      const given = a.call.arguments[name];
      const value = String(understood ?? given ?? "");
      const title = given !== undefined && understood !== undefined && String(given) !== String(understood) ? `You said “${given}”` : p.description;
      if (name === "show") {
        form.append(h("label", {}, h("span", {}, name), h("select", { name, title, onchange: () => rerun(index, read(form, tool.name)) }, ...SHOWS.map((s) => h("option", { value: s, selected: s === (value || "list") }, s)))));
        continue;
      }
      const numeric = typeOf(p) === "integer";
      form.append(h("label", {}, h("span", {}, name), h("input", {
        name,
        value,
        placeholder: tool.parameters.required?.includes(name) ? "required" : PLACEHOLDERS[name] ?? "any",
        type: numeric ? "number" : "text",
        min: p.minimum,
        max: p.maximum,
        size: numeric ? 3 : name === "steps" ? Math.max(14, Math.min(34, value.length)) : name === "seasons" || name === "season" || name === "limit" ? 5 : 14,
        title
      })));
    }
    form.append(h("button", { type: "submit", class: "kg-go", title: "Run this lookup" }, "↻"));
    return form;
  }
  function sourceLine() {
    const took = (ms) => ms === undefined ? "" : ` (${(ms / 1000).toFixed(1)} s)`;
    if (other) {
      const [mine, theirs] = source.via === "model" ? ["the on-device model's", "the lookup rules'"] : ["the lookup rules'", "the on-device model's"];
      const first = other.first === source.via;
      return h("div", { class: `kg-source${source.via === "model" ? " kg-source-model" : ""}` }, `The lookup rules and the on-device model read this differently${took(other.ms)}. This is ${mine} reading${first ? "" : ", not the one shown first"}. ${first && source.via === "model" && other.why ? `${other.why} ` : ""}`, h("button", { type: "button", class: "kg-switch", onclick: switchReading, title: "Show the other reading of your question" }, `Show ${theirs} reading`));
    }
    if (source.via === "model")
      return h("div", { class: "kg-source kg-source-model" }, `The lookup rules had no answer for this. This one is the on-device model's reading of your question${took(source.ms)}.`);
    const model = source.model === "reading" ? " The on-device model is reading it too…" : source.model === "same" ? ` The on-device model read it the same way${took(source.ms)}.` : source.model === "none" ? ` The on-device model had no answer for this${took(source.ms)}.` : "";
    return h("div", { class: "kg-source" }, `Matched by name and keyword.${model}`);
  }
  function refreshSource() {
    answersBox.querySelector(".kg-source")?.replaceWith(sourceLine());
  }
  function renderAnswers(message) {
    if (message)
      return answersBox.replaceChildren(h("div", { class: "kg-empty" }, message));
    if (!answers.length)
      return answersBox.replaceChildren();
    answersBox.replaceChildren(h("div", { class: "kg-answers-head" }, sourceLine(), h("button", { class: "kg-clear", onclick: clearAll, title: "Clear the result and restore the filters" }, "Clear ✕")), ...answers.map((a, i) => {
      const res = a.result;
      const follows = res.tool === "follow_relationships";
      const list = res.tool === "list_characters" || !res.relationships.length && !res.inferred?.length;
      const more = res.total !== undefined && res.total > (follows ? res.tally?.length ?? 0 : res.relationships.length);
      const rows = res.relationships.length ? h("ul", { class: "kg-rows" }, ...res.relationships.map(relationshipRow)) : null;
      return h("section", { class: "kg-answer" }, h("div", { class: "kg-understood" }, h("span", { class: "kg-label" }, "Understood as"), callForm(i, a)), ...res.notes.map((n) => h("div", { class: "kg-note" }, n)), h("div", { class: `kg-summary${res.ok ? "" : " kg-miss"}` }, more ? res.summary.replace(/ Give a limit of \d+ to see them all\.$/, "") : res.summary), more ? h("button", { type: "button", class: "kg-more", title: "The rest match less well and are listed after these", onclick: () => rerun(i, { name: a.call.name, arguments: { ...a.call.arguments, limit: res.total } }) }, `Show all ${res.total}`) : null, list && res.characters.length ? h("div", { class: "kg-chips" }, ...res.characters.map(characterChip)) : null, ...follows ? followRows(res) : [], follows && rows ? h("details", { class: "kg-paths", open: res.relationships.length <= 4 }, h("summary", {}, `The ${res.relationships.length === 1 ? "relationship" : `${res.relationships.length} relationships`} on ${res.relationships.length === 1 ? "this path" : "these paths"}, with evidence`), rows) : rows, res.related?.length ? h("div", { class: "kg-subhead" }, "Recorded as another kind, but described in those terms") : null, res.related?.length ? h("ul", { class: "kg-rows" }, ...res.related.map(relationshipRow)) : null, res.inferred?.length ? h("ul", { class: "kg-rows" }, ...res.inferred.map(inferredRow)) : null, res.support?.length ? h("div", { class: "kg-subhead" }, "The recorded relationships these follow from") : null, res.support?.length ? h("ul", { class: "kg-rows" }, ...res.support.map(relationshipRow)) : null);
    }));
    answersBox.scrollTop = 0;
  }
  function mount() {
    document.head.append(h("link", { rel: "stylesheet", href: `${url("ask.css")}?v=${"012996e359"}` }));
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
