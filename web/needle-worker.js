// Generated from mcp/src by "make -C mcp build". Do not edit.
(() => {
  // src/core/load.ts
  var degree = (kg, id) => kg.edgesOf.get(id)?.length ?? 0;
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
  function siblings(kg, self2) {
    return siblingTies(kg, self2.id).derived.map((t) => ({
      kin: "sibling",
      label: t.label,
      self: self2,
      other: who(kg, t.other),
      via: t.via,
      basis: t.basis
    }));
  }
  function grand(kg, self2, up) {
    const out = [];
    const near = up ? parentEdges(kg, self2.id) : childEdges(kg, self2.id);
    for (const first of near) {
      const middle = up ? first.source : first.target;
      for (const second of up ? parentEdges(kg, middle) : childEdges(kg, middle)) {
        const other = up ? second.source : second.target;
        if (other === self2.id)
          continue;
        const [upper, lower] = up ? [second, first] : [first, second];
        const step = parentQualifier(upper) === "step" || parentQualifier(lower) === "step";
        const [old, young] = up ? [who(kg, other), self2] : [self2, who(kg, other)];
        out.push({
          kin: up ? "grandparent" : "grandchild",
          label: `${step ? "step-" : ""}${up ? "grandparent" : "grandchild"}`,
          self: self2,
          other: who(kg, other),
          via: [upper, lower],
          basis: `${old.name} is on record as ${asParent(upper)} of ${who(kg, middle).name}, who is on record as ${asParent(lower)} of ${young.name}.`
        });
      }
    }
    return out;
  }
  function inLaws(kg, self2, seasons) {
    const out = [];
    const during = (r) => seasons === undefined || r.seasons.some((s) => seasons.includes(s));
    const add = (label, other, marriage, rest, basis) => {
      if (other === self2.id)
        return;
      out.push({ kin: "in-law", label, self: self2, other: who(kg, other), via: [marriage, ...rest], basis, seasons: marriage.seasons });
    };
    for (const m of spouseEdges(kg, self2.id).filter(during)) {
      const spouse = who(kg, otherEnd(m, self2.id));
      for (const p of parentEdges(kg, spouse.id)) {
        add("parent-in-law", p.source, m, [p], `${self2.name} is on record as married to ${spouse.name}, and ${who(kg, p.source).name} as ${asParent(p)} of ${spouse.name}.`);
      }
      const sib = siblingTies(kg, spouse.id);
      for (const [other, r] of sib.stored)
        add("sibling-in-law", other, m, [r], `${self2.name} is on record as married to ${spouse.name}, and ${who(kg, other).name} as ${spouse.name}'s sibling.`);
      for (const t of sib.derived)
        add("sibling-in-law", t.other, m, t.via, `${self2.name} is on record as married to ${spouse.name}. ${t.basis}`);
    }
    for (const c of childEdges(kg, self2.id)) {
      const child = who(kg, c.target);
      for (const m of spouseEdges(kg, child.id).filter(during)) {
        const other = otherEnd(m, child.id);
        add("child-in-law", other, m, [c], `${self2.name} is on record as ${asParent(c)} of ${child.name}, and ${child.name} as married to ${who(kg, other).name}.`);
      }
    }
    const mine = siblingTies(kg, self2.id);
    const sibs = [
      ...[...mine.stored].map(([id, r]) => [id, [r], `${who(kg, id).name} is on record as ${self2.name}'s sibling`]),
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
  function inferKin(kg, self2, kin, season) {
    const seasons = typeof season === "number" ? [season] : season;
    const found = kin === "sibling" ? siblings(kg, self2) : kin === "in-law" ? inLaws(kg, self2, seasons) : grand(kg, self2, kin === "grandparent");
    const seen = new Set;
    return found.filter((i) => {
      if (seen.has(i.other.id) || recordedKin(kg, kin, self2.id, i.other.id))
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
  var ACTING = SCHEMA.terms.flatMap((t) => {
    if (!t.subject || t.kinds?.length !== 1)
      return [];
    const end = (side) => ROLES.map(([, r]) => r).find((r) => r.kind === t.kinds[0] && r.side === side && !r.pattern)?.label;
    const [acting, actedOn] = [end(t.subject), end(t.subject === "source" ? "target" : "source")];
    return acting && actedOn ? [{ term: t, ends: [acting, actedOn] }] : [];
  });
  var ACT_BY_STEM = new Map(ACTING.flatMap(({ term, ends }) => term.words.split(" ").filter((w) => !ROLE_WORDS.has(w)).map((w) => [stem(w), ends])));
  var ACT_PHRASES = ACTING.flatMap(({ term, ends }) => (term.phrases ?? []).map((p) => ({ stems: words(p).map(stem), ends })));
  var TAKES_KIND_BEFORE = new Set((SCHEMA.questions.takes_kind_before ?? "").split(/\s+/).filter(Boolean).map(stem));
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
  var NOT_IN_AN_OWNER = new Set(["at", "in", "on", "to", "with", "for", "from", "by", "about", "into", "over"]);
  var PARTICLES = new Set(["off", "out", "in", "up", "down", "away", "over"]);
  var PARTICLE_VERBS = SCHEMA.terms.filter((t) => t.subject).flatMap((t) => t.phrases ?? []).map((p) => words(p)).filter((w) => w.length === 2 && PARTICLES.has(w[1]));
  var IN_LAW = /\b(?:(?:step)?(?:mother|father|sister|brother|son|daughter|parents?)[- ]in[- ]laws?|in-?laws?)\b/gi;
  var ANY_WORDS = ["relationship", "relationships", "connection", "connections", "connected", "tie", "ties", "link", "links", "everyone", "all", "any", "people"];
  var ANY_KIND = new Set(ANY_WORDS.map(stem));
  var TIE_WORDS = new Map(SCHEMA.terms.flatMap((t) => wordList(t.ties ?? "").map((w) => [w, t.type])));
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
  var KIND_WORDS = KINDS.flatMap((k) => k.words.split(" "));
  var PLAIN_FORMS = new Set(KIND_WORDS.filter((w) => !/(ed|ings?)$/.test(w)).map(stem));
  var VERB_STEMS = new Set(KIND_WORDS.filter((w) => /(ed|ing)$/.test(w)).map(stem).filter((w) => PLAIN_FORMS.has(w)));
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

  // src/core/types.ts
  var REL_TYPES = TYPES;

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
  function selfIsChild(kg, r, self2) {
    const me = kg.byId.get(self2);
    const them = kg.byId.get(r.source === self2 ? r.target : r.source);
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
  function applyKind(kg, rels, k, self2, notes, strict = false) {
    const ofType = rels.filter((r) => r.type === k.type);
    if (!k.kinds && !k.pattern)
      return ofType;
    let fine = ofType.filter((r) => r.kind ? k.kinds?.includes(r.kind) && (!k.must || k.must.test(r.description)) : !strict && k.pattern?.test(`${r.description} ${r.id}`));
    const worded = fine.length > 0;
    if (k.side)
      fine = fine.filter((r) => !r.kind || (k.side === "source" ? r.source : r.target) === self2);
    const unsure = new Set;
    if (k.side && k.kinds?.includes("parent")) {
      const wantChild = k.side === "target";
      fine = fine.filter((r) => {
        if (r.kind)
          return true;
        const child = selfIsChild(kg, r, self2);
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
  var listed = (xs, max = 6) => xs.length <= max ? xs.join(", ") : `${xs.slice(0, max).join(", ")} and ${xs.length - max} more`;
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
        summary: `${members.length || "No"} ${who}${members.length === 1 ? "" : "s"}${where}${!start.group && !start.everyone && members.length ? `: ${listed(members.map((c) => c.name))}` : ""}.`,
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
    const from = start.everyone ? "Every character" : start.group ? `Each ${start.group} character` : listed(members.map((c) => c.name), 4);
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
        summary: `${from} ${members.length === 2 ? "both" : "all"} reach ${common.size ? plural(common.size, "person").replace("persons", "people") : "no one"} by ${chain}${where}${names.length ? `: ${listed(names)}` : ""}.`,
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
        summary: `${none.length || "None"} of ${members.length} ${who}${members.length === 1 ? "" : "s"} ${none.length === 1 ? "has" : "have"} no ${chain} on record${where}${none.length && none.length <= 12 ? `: ${listed(none.map((c) => c.name), 12)}` : ""}.`,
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
      const tail = !everything || ranked.length < 2 ? "" : ` The fewest: ${listed(ranked.filter((c) => size(c) === least).map((c) => c.name), 4)} (${least}).${zeros.length && zeros.length <= 4 ? ` None on record: ${zeros.map((c) => c.name).join(", ")}.` : ""}`;
      return result(TOOL, {
        show,
        summary: ranked.length ? `Ranked by ${chain}${where}, most first: ${listed(top.slice(0, 3).map((c) => `${c.name} (${size(c)})`), 3)}${ranked.length > 3 ? ", …" : ""}. ${ranked.length} of ${members.length} ${who}${members.length === 1 ? "" : "s"} ${ranked.length === 1 ? "has" : "have"} at least one${top.length < ranked.length ? `; the first ${top.length} are listed` : ""}.${tail}` : `No ${who} has any ${chain} on record${where}.`,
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
    const summary = one ? `${one.name} → ${chain} reaches ${size(one) ? `${people(size(one))}${where}: ${listed([...sets.get(one).keys()].map((id) => kg.byId.get(id).name))}` : nobody}.` : `${from} → ${chain}${where}: ${reaching.length} of ${members.length} reach someone, ${people(everyone.size)} in all.`;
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
  function schema(parameters, forNeedle) {
    const properties = Object.fromEntries(Object.entries(parameters.properties).filter(([, p]) => !(forNeedle && p.needle === false)).map(([name, { needle: _mark, wide, ...p }]) => [name, wide && !forNeedle ? wide : p]));
    return { ...parameters, properties };
  }
  var needleTools = () => TOOLS.filter((t) => t.needle !== false).map(({ name, description, parameters, triggers }) => ({ name, description, parameters: schema(parameters, true), ...triggers ? { triggers } : {} }));

  // src/needle/engine.ts
  var OUT_CAPACITY = 1 << 16;

  class NeedleEngine {
    m;
    out;
    prefixTokens;
    constructor(m, out, prefixTokens) {
      this.m = m;
      this.out = out;
      this.prefixTokens = prefixTokens;
    }
    static async load(createCactus, opts) {
      const m = await createCactus({ wasmBinary: opts.wasmBinary, print: () => {}, printErr: () => {} });
      const lastError = () => String(m.ccall("cactus_last_error", "string", [], []) ?? "unknown error");
      const ptr = m._malloc(opts.model.length);
      m.HEAPU8.set(opts.model, ptr);
      if (m._cactus_load(ptr, BigInt(opts.model.length)) < 0)
        throw new Error(`Needle: could not load the model: ${lastError()}`);
      const prefix = m.ccall("cactus_init", "number", ["string", "string", "string"], [opts.system ?? null, JSON.stringify(opts.tools), null]);
      if (prefix < 0)
        throw new Error(`Needle: could not set up the tools: ${lastError()}`);
      return new NeedleEngine(m, m._malloc(OUT_CAPACITY), prefix);
    }
    complete(question, maxNewTokens = 256) {
      this.m._cactus_reset();
      const n = this.m.ccall("cactus_complete", "number", ["string", "number", "number", "number", "number", "number"], [question, 0, 0, maxNewTokens, this.out, OUT_CAPACITY]);
      const raw = this.m.UTF8ToString(this.out);
      if (n < 0)
        return { function_calls: [], success: false, error: raw || `engine returned ${n}` };
      try {
        const parsed = JSON.parse(raw);
        return { ...parsed, function_calls: Array.isArray(parsed.function_calls) ? parsed.function_calls : [] };
      } catch {
        return { function_calls: [], success: false, error: "engine returned unparseable output" };
      }
    }
  }

  // src/web/worker.ts
  var ctx = self;
  var CACHE = "kg-needle3-cactus-4.2.2";
  async function fetchBytes(url, onProgress) {
    const cache = typeof caches !== "undefined" ? await caches.open(CACHE).catch(() => {
      return;
    }) : undefined;
    const hit = await cache?.match(url);
    if (hit)
      return new Uint8Array(await hit.arrayBuffer());
    const res = await fetch(url);
    if (!res.ok || !res.body)
      throw new Error(`could not download ${url} (HTTP ${res.status})`);
    const total = Number(res.headers.get("content-length")) || 0;
    const chunks = [];
    let loaded = 0;
    const reader = res.body.getReader();
    for (;; ) {
      const { done, value } = await reader.read();
      if (done)
        break;
      chunks.push(value);
      loaded += value.length;
      onProgress(loaded, total);
    }
    const bytes = new Uint8Array(loaded);
    let at = 0;
    for (const c of chunks) {
      bytes.set(c, at);
      at += c.length;
    }
    await cache?.put(url, new Response(bytes, { headers: { "content-type": "application/octet-stream" } })).catch(() => {});
    return bytes;
  }
  var engine;
  async function load(vendorUrl) {
    const t0 = performance.now();
    ctx.importScripts(vendorUrl + "cactus.js");
    if (!ctx.createCactus)
      throw new Error("cactus.js did not define createCactus");
    const sizes = { wasm: 0, model: 0, wasmTotal: 1409412, modelTotal: 35335380 };
    const report = () => ctx.postMessage({ type: "progress", stage: "download", loaded: sizes.wasm + sizes.model, total: sizes.wasmTotal + sizes.modelTotal });
    const [wasmBinary, model] = await Promise.all([
      fetchBytes(vendorUrl + "cactus.wasm", (l, t) => (sizes.wasm = l, t && (sizes.wasmTotal = t), report())),
      fetchBytes(vendorUrl + "needle3.cact", (l, t) => (sizes.model = l, t && (sizes.modelTotal = t), report()))
    ]);
    ctx.postMessage({ type: "progress", stage: "warmup" });
    engine = await NeedleEngine.load(ctx.createCactus, { wasmBinary, model, tools: needleTools() });
    ctx.postMessage({ type: "ready", ms: Math.round(performance.now() - t0) });
  }
  ctx.onmessage = (e) => {
    const msg = e.data;
    if (msg.type === "load") {
      load(msg.vendorUrl).catch((err) => ctx.postMessage({ type: "error", message: String(err?.message ?? err) }));
    } else if (msg.type === "ask") {
      if (!engine)
        return ctx.postMessage({ type: "error", id: msg.id, message: "the model is not loaded yet" });
      try {
        const t0 = performance.now();
        const response = engine.complete(msg.question);
        ctx.postMessage({ type: "answer", id: msg.id, response, ms: Math.round(performance.now() - t0) });
      } catch (err) {
        ctx.postMessage({ type: "error", id: msg.id, message: String(err?.message ?? err) });
      }
    }
  };
})();
