// Generated from mcp/src by "make -C mcp build". Do not edit.
(() => {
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
  function inLaws(kg, self2, season) {
    const out = [];
    const during = (r) => season === undefined || r.seasons.includes(season);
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
    const found = kin === "sibling" ? siblings(kg, self2) : kin === "in-law" ? inLaws(kg, self2, season) : grand(kg, self2, kin === "grandparent");
    const seen = new Set;
    return found.filter((i) => {
      if (seen.has(i.other.id) || recordedKin(kg, kin, self2.id, i.other.id))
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
  function applyKind(kg, rels, k, self2, notes) {
    const ofType = rels.filter((r) => r.type === k.type);
    if (!k.kinds && !k.pattern)
      return ofType;
    let fine = ofType.filter((r) => r.kind ? k.kinds?.includes(r.kind) && (!k.must || k.must.test(r.description)) : k.pattern?.test(`${r.description} ${r.id}`));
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
  function schema(parameters, forNeedle) {
    const properties = Object.fromEntries(Object.entries(parameters.properties).filter(([, p]) => !(forNeedle && p.needle === false)).map(([name, { needle: _mark, ...p }]) => [name, p]));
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
