"""Draw the forms of the evaluation set and work out their gold answers.

A form is a question with its wording taken away: who it starts from, which
relationships it follows, which seasons count and what is asked of the result.
This file draws forms that a viewer might plausibly ask, answers each from
data/graph.json, and writes eval/forms.jsonl. The questions themselves are
written afterwards, several per form, by a writer who sees the form's meaning
but not the code that will be scored (see README.md).

The gold answers come from data/queryref.py, the reference implementation of
the query form, for every family that the form covers; for the three that it
does not (pair, characters, relationships) they are a filter over the graph,
written out below.

The draw was made once and is kept: the questions in phrasings/ were written
for these forms, so drawing again would leave them without a form. What is
worked out again, whenever the graph or the meaning of a step changes, is the
gold answer of each form that was drawn (`gold_of`).

    python3 eval/build_forms.py            # work out the gold answers again, in place
    python3 eval/build_forms.py --check    # fail if a gold answer in forms.jsonl is out of date
    python3 eval/build_forms.py --draw     # draw new forms: every question must then be written again
"""
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "data"))

import graphdb  # noqa: E402
import queryref  # noqa: E402

SEED = 20261220
OUT = os.path.join(HERE, "forms.jsonl")
DEV_SHARE = 0.6

# How many forms of each family.
SIZES = {
    "hop": 60, "chain2": 50, "chain3": 10, "count": 30, "rank": 25, "compare": 20,
    "common": 30, "none": 20, "grouplist": 15, "pair": 30, "characters": 15, "relationships": 15,
}

# The tools that can answer a family. A question answered correctly by another
# tool still counts as answered; this is for reporting which tool was chosen.
TOOLS = {
    "hop": ["relationships_of", "follow_relationships"],
    "chain2": ["follow_relationships"], "chain3": ["follow_relationships"],
    "count": ["follow_relationships", "relationships_of"],
    "rank": ["follow_relationships"], "compare": ["follow_relationships"],
    "common": ["follow_relationships"], "none": ["follow_relationships"],
    "grouplist": ["follow_relationships"],
    "pair": ["connection_between"], "characters": ["list_characters"], "relationships": ["list_relationships"],
}

# Step words a viewer would use, each with: its weight when drawing, what it means of a
# subject S, a noun for it, and the template questions for one person and for several.
STEPS = {
    "married": (3, "everyone {S} is or has been married to", "spouses",
                "Who has {X} been married to?", "Who have {S} been married to?", "How many people has {X} been married to?"),
    "divorced": (1.5, "everyone {S} is divorced from (ex-husbands and ex-wives)", "ex-spouses",
                 "Who are {X}'s ex-spouses?", "Who are the ex-spouses of {S}?", "How many ex-spouses does {X} have?"),
    "kids": (3, "the children of {S} (step-children and adopted children included)", "children",
             "Who are {X}'s children?", "Who are the children of {S}?", "How many children does {X} have?"),
    "parents": (2, "the parents of {S} (step-parents and adoptive parents included)", "parents",
                "Who are {X}'s parents?", "Who are the parents of {S}?", "How many parents does {X} have on record?"),
    "romantic": (1.5, "everyone {S} dated or had an affair with (a marriage on its own does not count)", "romantic partners",
                 "Who has {X} been romantically involved with?", "Who have {S} been romantically involved with?",
                 "How many people has {X} been romantically involved with?"),
    "affair": (3, "everyone {S} had an affair with", "affair partners",
               "Who did {X} have an affair with?", "Who did {S} have affairs with?", "How many people did {X} have an affair with?"),
    "dating": (3, "everyone {S} dated (affairs and marriages are not counted)", "dating partners",
               "Who did {X} date?", "Who did {S} date?", "How many people did {X} date?"),
    "friends": (3, "the friends of {S}", "friends",
                "Who are {X}'s friends?", "Who are the friends of {S}?", "How many friends does {X} have?"),
    "enemies": (3, "everyone {S} was in conflict with: enemies, rivals, and anyone who killed or was killed by {S}", "enemies",
                "Who are {X}'s enemies?", "Who are the enemies of {S}?", "How many enemies does {X} have?"),
    "victims": (2.5, "everyone {S} killed", "victims",
                "Who did {X} kill?", "Who did {S} kill?", "How many people did {X} kill?"),
    "killed by": (2, "whoever killed {S}", "killers",
                  "Who killed {X}?", "Who killed {S}?", "How many people killed {X}?"),
    "boss": (2, "everyone {S} worked for", "bosses",
             "Who has {X} worked for?", "Who have {S} worked for?", "How many people has {X} worked for?"),
    "employees": (2, "everyone who worked for {S}", "employees",
                  "Who has worked for {X}?", "Who has worked for {S}?", "How many people have worked for {X}?"),
    "coworkers": (1, "the coworkers and business partners of {S}", "coworkers",
                  "Who are {X}'s coworkers?", "Who are the coworkers of {S}?", "How many coworkers does {X} have?"),
    "family": (1, "the relatives of {S} on record: spouses, ex-spouses, parents, children, siblings, in-laws and other family", "relatives",
               "Who is in {X}'s family?", "Who is in the families of {S}?", "How many relatives does {X} have?"),
    "work": (0.7, "everyone {S} had a work relationship with: bosses, employees, coworkers, and professionals such as doctors, lawyers and teachers",
             "work contacts", "Who has {X} had a work relationship with?", "Who have {S} had a work relationship with?",
             "How many people has {X} had a work relationship with?"),
}
ANY = "everyone {S} has any relationship with"

# The groups a viewer would name, and how.
GROUPS = {"housewife": "the housewives", "child": "the kids", "antagonist": "the villains", "neighbor": "the neighbors"}

# Kinds a viewer asks for in full ("all the affairs").
WHOLE_KINDS = {"affair": "affairs", "spouse": "marriages", "killer": "killings", "dating": "dating relationships",
               "ex-spouse": "divorces", "rival": "rivalries", "coworker": "coworker relationships"}

ORDINAL = {2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven"}


def gold_of(kg, graph, f):
    """The gold answer of a drawn form, from its form alone."""
    q, family = f["form"], f["family"]
    seasons = q.get("seasons")
    asked = set(seasons) if seasons else None

    def name(cid):
        return kg.characters[cid]["name"]

    def people(ids):
        ids = sorted(ids)
        return {"type": "people", "ids": ids, "names": [name(i) for i in ids]}

    def held(r):
        return not asked or asked & set(r["seasons"])

    if family in ("hop", "chain2", "chain3"):
        return people(kg.chain(q["start"][0], q["steps"], asked))
    if family == "count":
        return {"type": "count", "n": len(kg.chain(q["start"][0], q["steps"], asked))}
    if family in ("rank", "compare"):
        rank = kg.answer(q["start"], q["steps"], seasons, "rank")["ranking"]
        top = sorted(m for m, n in rank if n == rank[0][1]) if rank else []
        return {"type": "top", "ids": top, "names": [name(t) for t in top], "n": rank[0][1] if rank else 0}
    if family == "common":
        return people(kg.answer(q["start"], q["steps"], seasons, "common")["common"])
    if family == "none":
        return people(kg.answer(q["start"], q["steps"], seasons, "none")["none"])
    if family == "grouplist":
        return people(set().union(*kg.answer(q["start"], q["steps"], seasons, "list")["people"].values()))
    if family == "pair":
        a, b = q["first"], q["second"]
        between = [r for r in kg.edges[a] if b in (r["source"], r["target"]) and held(r)]
        return {"type": "relationships", "ids": sorted(r["id"] for r in between),
                "kinds": sorted({r.get("kind") or r["type"] for r in between})}
    if family == "characters":
        return people(kg.members(q["group"], asked))
    if family == "relationships":
        return {"type": "relationships", "ids": sorted(r["id"] for r in graph["relationships"] if r.get("kind") == q["kind"] and held(r))}
    raise ValueError(f"no gold for family {family!r}")


def regold(graph, kg):
    """Work out the gold answer of every drawn form again; say which ones moved."""
    with open(OUT, encoding="utf-8") as f:
        forms = [json.loads(line) for line in f]
    moved = []
    for f in forms:
        gold = gold_of(kg, graph, f)
        names = {cid: {"name": kg.characters[cid]["name"], "aliases": kg.characters[cid].get("aliases", [])} for cid in f["names"]}
        if gold != f["gold"] or names != f["names"]:
            moved.append(f["id"])
            f["gold"], f["names"] = gold, names
    if "--check" in sys.argv:
        if moved:
            sys.exit(f"eval/forms.jsonl: {len(moved)} gold answer(s) are not what the graph gives now ({', '.join(moved[:8])}"
                     f"{', ...' if len(moved) > 8 else ''}); run eval/build_forms.py, then eval/assemble.py")
        print(f"{len(forms)} forms, up to date")
        return
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(form, ensure_ascii=False) + "\n" for form in forms))
    print(f"{len(forms)} forms; {len(moved)} gold answer(s) changed{': ' + ', '.join(moved) if moved else ''}")
    for form in forms:
        if form["id"] in moved and form["family"] == "compare" and len(form["gold"]["ids"]) != 1:
            print(f"  {form['id']}: the two are now level, so the answer to \"which has more\" is neither")


def main():
    graph = graphdb.load()
    kg = queryref.Graph(graph)
    if "--draw" not in sys.argv:
        return regold(graph, kg)
    rng = random.Random(SEED)
    chars = kg.characters
    name = lambda cid: chars[cid]["name"]  # noqa: E731
    degree = {cid: len(kg.edges[cid]) for cid in chars}
    known = sorted((c for c in chars if degree[c] >= 3), key=lambda c: (-degree[c], c))
    hubs = known[:12]
    first, last = min(graphdb.PERIODS), max(graphdb.PERIODS)

    def person():
        return rng.choice(hubs) if rng.random() < 0.55 else rng.choice(known)

    def poss(text):
        return text + ("'" if text.endswith("s") else "'s")

    def some_seasons():
        """A set of seasons as a viewer would say one, with the words for it."""
        roll = rng.random()
        if roll < 0.4:
            s = rng.randint(first, last)
            return [s], f"in season {s}"
        if roll < 0.6:
            b = rng.randint(first + 1, last - 1)
            return list(range(first, b + 1)), f"in the first {ORDINAL[b - first + 1]} seasons"
        if roll < 0.75:
            a = rng.randint(first + 2, last - 1)
            return list(range(a, last + 1)), f"from season {a} on"
        if roll < 0.9:
            a = rng.randint(first + 1, last - 2)
            b = rng.randint(a + 1, last - 1)
            return list(range(a, b + 1)), f"in seasons {a} to {b}"
        a, b = sorted(rng.sample(range(first, last + 1), 2))
        if b == a + 1:
            b = min(last, b + 1) if b < last else b
        return sorted({a, b}), f"in seasons {a} and {b}"

    def season_meaning(seasons):
        if not seasons:
            return "Every season counts."
        said = ", ".join(map(str, seasons))
        return f"Only relationships that hold in at least one of these seasons count: {said}." if len(seasons) > 1 \
            else f"Only relationships that hold in season {said} count."

    def step_word(used, options):
        """Draw a step word, favouring the ones drawn least so far."""
        options = [w for w in options if w in STEPS]
        if not options:
            return None
        weights = [STEPS[w][0] / (1 + used.get(w, 0)) for w in options]
        return rng.choices(options, weights=weights)[0]

    def steps_meaning(subject, steps):
        if not steps:
            return ANY.format(S=subject)
        if len(steps) == 1:
            return STEPS[steps[0]][1].format(S=subject)
        lines = []
        for i, w in enumerate(steps):
            s = subject if i == 0 else f"any person from step {i}"
            lines.append(f"Step {i + 1}: {STEPS[w][1].format(S=s)}.")
        return " ".join(lines)

    def noun_phrase(subject, steps):
        """"Bree Van de Kamp's spouses' enemies" for the canonical question."""
        text = subject
        for w in steps:
            text = f"{poss(text)} {STEPS[w][2]}"
        return text

    def names_of(ids):
        return {cid: {"name": name(cid), "aliases": chars[cid].get("aliases", [])} for cid in ids}

    forms = []
    seen = set()
    used = {}

    def add(family, form, meaning, template, gold, mentioned):
        key = json.dumps([family, form], sort_keys=True)
        if key in seen:
            return False
        seen.add(key)
        forms.append({"family": family, "form": form, "meaning": meaning, "template": template,
                      "names": names_of(mentioned), "gold": gold, "tools": TOOLS[family]})
        for w in form.get("steps") or []:
            used[w] = used.get(w, 0) + 1
        return True

    def people_gold(ids):
        ids = sorted(ids)
        return {"type": "people", "ids": ids, "names": [name(i) for i in ids]}

    def with_seasons(share, answer_of, keep):
        """Maybe limit a form to some seasons: only where that changes the answer, and
        where `keep` accepts what is left."""
        if rng.random() >= share:
            return None, ""
        everything = answer_of(None)
        for _ in range(12):
            seasons, said = some_seasons()
            got = answer_of(seasons)
            if got != everything and keep(got):
                return seasons, " " + said
        return None, ""

    def count_of(family):
        return sum(f["family"] == family for f in forms)

    def reach(x, steps, seasons):
        return set(kg.chain(x, steps, set(seasons) if seasons else None))

    # ---- hop: one person, one step ----
    while count_of("hop") < SIZES["hop"]:
        x = person()
        empty_ok = rng.random() < 0.12
        options = [w for w in STEPS if bool(kg.step(x, w, None)) != empty_ok]
        w = step_word(used, options)
        if not w or len(kg.step(x, w, None)) > 15:
            continue
        seasons, said = (None, "") if empty_ok else with_seasons(0.45, lambda s: reach(x, [w], s), lambda got: len(got) > 0 or rng.random() < 0.08)
        form = {"start": [x], "steps": [w], "seasons": seasons, "show": "list"}
        meaning = f"Answer: {steps_meaning(name(x), [w])}. {season_meaning(seasons)}"
        template = STEPS[w][3].format(X=name(x)).rstrip("?") + said + "?"
        add("hop", form, meaning, template, people_gold(reach(x, [w], seasons)), [x])

    # ---- chains: one person, two or three steps ----
    for family, length in (("chain2", 2), ("chain3", 3)):
        tries = 0
        while count_of(family) < SIZES[family] and tries < 20000:
            tries += 1
            x = person()
            steps, frontier = [], {x}
            for _ in range(length):
                options = [w for w in STEPS if w not in ("family", "work") and any(kg.step(p, w, None) for p in frontier)]
                w = step_word(used, options)
                if not w:
                    break
                steps.append(w)
                frontier = {o for p in frontier for o in kg.step(p, w, None)}
            if len(steps) < length:
                continue
            everything = reach(x, steps, None)
            if not 1 <= len(everything) <= 15:
                continue
            seasons, said = with_seasons(0.35, lambda s: reach(x, steps, s), lambda got: len(got) > 0)
            form = {"start": [x], "steps": steps, "seasons": seasons, "show": "list"}
            meaning = (f"Start from {name(x)}. {steps_meaning(name(x), steps)} Answer: the people reached in the last step, "
                       f"not counting {name(x)}. {season_meaning(seasons)}")
            template = STEPS[steps[-1]][4].format(S=noun_phrase(name(x), steps[:-1])).rstrip("?") + said + "?"
            add(family, form, meaning, template, people_gold(reach(x, steps, seasons)), [x])

    # ---- count: one person, one step (most) or two ----
    while count_of("count") < SIZES["count"]:
        x = person()
        two = rng.random() < 0.25
        zero_ok = not two and rng.random() < 0.15
        options = [w for w in STEPS if w not in ("parents", "killed by") and bool(kg.step(x, w, None)) != zero_ok]
        w = step_word(used, options)
        if not w:
            continue
        steps = [w]
        if two:
            mid = set(kg.step(x, w, None))
            w2 = step_word(used, [v for v in STEPS if v not in ("family", "work", "killed by") and any(kg.step(p, v, None) for p in mid)])
            if not w2:
                continue
            steps.append(w2)
        if two and not reach(x, steps, None):
            continue
        seasons, said = (None, "") if zero_ok else with_seasons(0.35, lambda s: len(reach(x, steps, s)), lambda got: got > 0 or rng.random() < 0.1)
        n = len(reach(x, steps, seasons))
        form = {"start": [x], "steps": steps, "seasons": seasons, "show": "count"}
        if two:
            meaning = (f"Start from {name(x)}. {steps_meaning(name(x), steps)} Answer: how many different people are reached in the "
                       f"last step, not counting {name(x)}. {season_meaning(seasons)}")
            template = f"How many different people are {noun_phrase(name(x), steps)}{said}?"
        else:
            meaning = f"Answer: the number of people among {steps_meaning(name(x), steps)}. {season_meaning(seasons)}"
            template = STEPS[w][5].format(X=name(x)).rstrip("?") + said + "?"
        add("count", form, meaning, template, {"type": "count", "n": n}, [x])

    # ---- rank: who in a group, or of everyone, has the most ----
    def ranking(start, steps, seasons):
        return kg.answer(start, steps, seasons, "rank")["ranking"]

    def top_of(rank):
        return sorted(m for m, n in rank if n == rank[0][1]) if rank else []

    tries = 0
    while count_of("rank") < SIZES["rank"] and tries < 20000:
        tries += 1
        group = rng.choice([None, None, *GROUPS])
        w = step_word(used, [v for v in STEPS if v not in ("parents", "killed by", "family", "work")])
        seasons, said = with_seasons(0.3, lambda s: top_of(ranking(group, [w], s)), lambda got: len(got) == 1)
        rank = ranking(group, [w], seasons)
        top = top_of(rank)
        if len(top) != 1 or rank[0][1] < 2:
            continue
        who = GROUPS[group] if group else "all the characters"
        form = {"start": group, "steps": [w], "seasons": seasons, "show": "rank"}
        members = "everyone on record" if not group else f"the characters in the group \"{group}\" ({who})"
        on_screen = "" if not seasons else " Only members who appear in those seasons are compared."
        meaning = (f"Compare {members}. For each one, count {STEPS[w][1].format(S='that character')}. "
                   f"Answer: the one with the highest count. {season_meaning(seasons)}{on_screen}")
        template = (f"Which of {who} has the most {STEPS[w][2]}{said}?" if group else f"Who has the most {STEPS[w][2]}{said}?")
        gold = {"type": "top", "ids": top, "names": [name(t) for t in top], "n": rank[0][1]}
        add("rank", form, meaning, template, gold, [])

    # ---- compare: which of two people has more ----
    tries = 0
    while count_of("compare") < SIZES["compare"] and tries < 20000:
        tries += 1
        a, b = rng.sample(known[:30], 2)
        w = step_word(used, [v for v in STEPS if v not in ("parents", "killed by") and kg.step(a, v, None) and kg.step(b, v, None)])
        if not w:
            continue
        seasons, said = with_seasons(0.25, lambda s: top_of(ranking([a, b], [w], s)), lambda got: len(got) == 1)
        top = top_of(ranking([a, b], [w], seasons))
        if len(top) != 1:
            continue
        form = {"start": [a, b], "steps": [w], "seasons": seasons, "show": "rank"}
        meaning = (f"For {name(a)} and for {name(b)}, count {STEPS[w][1].format(S='that person')}. "
                   f"Answer: which of the two has the higher count. {season_meaning(seasons)}")
        template = f"Who has more {STEPS[w][2]}{said}, {name(a)} or {name(b)}?"
        gold = {"type": "top", "ids": top, "names": [name(top[0])], "n": len(reach(top[0], [w], seasons))}
        add("compare", form, meaning, template, gold, [a, b])

    # ---- common: what two (or three) people share ----
    def common(start, steps, seasons):
        return set(kg.answer(start, steps, seasons, "common")["common"])

    tries = 0
    while count_of("common") < SIZES["common"] and tries < 20000:
        tries += 1
        start = rng.sample(known[:40], 3 if rng.random() < 0.15 else 2)
        empty_ok = rng.random() < 0.1
        anything = rng.random() < 0.2
        w = None if anything else step_word(used, [v for v in STEPS if v not in ("killed by", "parents") and all(kg.step(p, v, None) for p in start)])
        if not anything and not w:
            continue
        steps = [w] if w else []
        everything = common(start, steps, None)
        if bool(everything) == empty_ok or len(everything) > 12:
            continue
        seasons, said = (None, "") if empty_ok else with_seasons(0.3, lambda s: common(start, steps, s), lambda got: len(got) > 0)
        form = {"start": start, "steps": steps, "seasons": seasons, "show": "common"}
        people = " and ".join([", ".join(name(p) for p in start[:-1]), name(start[-1])])
        each = "each of them" if len(start) > 2 else "both of them"
        meaning = (f"For {people} separately, take {steps_meaning('that person', steps)}. "
                   f"Answer: the people who are in the result for {each}. {season_meaning(seasons)}")
        template = (f"Which {STEPS[w][2]} do {people} have in common{said}?" if w
                    else f"Who are {people} {'all' if len(start) > 2 else 'both'} connected to{said}?")
        add("common", form, meaning, template, people_gold(common(start, steps, seasons)), start)

    # ---- none: which members of a group have none ----
    def none_of(group, steps, seasons):
        return kg.answer(group, steps, seasons, "none")["none"]

    tries = 0
    while count_of("none") < SIZES["none"] and tries < 20000:
        tries += 1
        group = rng.choice(list(GROUPS))
        w = step_word(used, [v for v in STEPS if v not in ("killed by", "parents", "family", "work")])
        seasons, said = with_seasons(0.3, lambda s: none_of(group, [w], s), lambda got: 1 <= len(got) <= 12)
        got = none_of(group, [w], seasons)
        size = len(kg.members(group, set(seasons) if seasons else None))
        if not 1 <= len(got) <= 12 or len(got) == size:
            continue
        form = {"start": group, "steps": [w], "seasons": seasons, "show": "none"}
        on_screen = "" if not seasons else " Only members who appear in those seasons are considered."
        meaning = (f"Take the characters in the group \"{group}\" ({GROUPS[group]}). For each one, take "
                   f"{STEPS[w][1].format(S='that character')}. Answer: the members for whom that is no one. {season_meaning(seasons)}{on_screen}")
        template = f"Which of {GROUPS[group]} have no {STEPS[w][2]}{said}?"
        add("none", form, meaning, template, people_gold(got), [])

    # ---- grouplist: one step from every member of a group ----
    tries = 0
    while count_of("grouplist") < SIZES["grouplist"] and tries < 20000:
        tries += 1
        group = rng.choice(list(GROUPS))
        w = step_word(used, [v for v in STEPS if v not in ("family", "work", "friends", "enemies")])

        def union(s):
            return set().union(*kg.answer(group, [w], s, "list")["people"].values())

        if not 1 <= len(union(None)) <= 20:
            continue
        seasons, said = with_seasons(0.3, union, lambda got: len(got) > 0)
        form = {"start": group, "steps": [w], "seasons": seasons, "show": "list"}
        on_screen = "" if not seasons else " Only members who appear in those seasons are taken."
        meaning = (f"Take the characters in the group \"{group}\" ({GROUPS[group]}). Answer: {STEPS[w][1].format(S='any of them')}, "
                   f"all together in one list. {season_meaning(seasons)}{on_screen}")
        template = STEPS[w][4].format(S=GROUPS[group]).rstrip("?") + said + "?"
        add("grouplist", form, meaning, template, people_gold(union(seasons)), [])

    # ---- pair: what is between two people ----
    def between(a, b, seasons):
        return sorted(r["id"] for r in kg.edges[a] if b in (r["source"], r["target"]) and (not seasons or set(seasons) & set(r["seasons"])))

    linked = sorted({tuple(sorted((r["source"], r["target"]))) for r in graph["relationships"] if r["source"] != r["target"]})
    tries = 0
    while count_of("pair") < SIZES["pair"] and tries < 20000:
        tries += 1
        a, b = rng.choice(linked)
        if degree[a] < 3 and degree[b] < 3:
            continue
        if rng.random() < 0.5:
            a, b = b, a
        seasons, said = with_seasons(0.45, lambda s: between(a, b, s), lambda got: len(got) > 0 or rng.random() < 0.2)
        ids = between(a, b, seasons)
        form = {"first": a, "second": b, "seasons": seasons}
        meaning = (f"Answer: every relationship on record directly between {name(a)} and {name(b)}"
                   f"{'' if not seasons else ', keeping only those that hold in the seasons given'}. {season_meaning(seasons)}")
        template = f"How are {name(a)} and {name(b)} connected{said}?"
        kinds = sorted({r.get("kind") or r["type"] for r in kg.edges[a] if r["id"] in ids})
        add("pair", form, meaning, template, {"type": "relationships", "ids": ids, "kinds": kinds}, [a, b])

    # ---- characters: a group, or everyone, in some seasons ----
    tries = 0
    while count_of("characters") < SIZES["characters"] and tries < 20000:
        tries += 1
        group = rng.choice([None, *GROUPS, *GROUPS])
        seasons, said = some_seasons() if (group is None or rng.random() < 0.7) else (None, "")
        said = said and " " + said
        if group is None and len(seasons) > 1:
            continue
        ids = kg.members(group, set(seasons) if seasons else None)
        if not ids:
            continue
        form = {"group": group, "seasons": seasons}
        who = GROUPS[group] if group else "the characters"
        which = f"the characters in the group \"{group}\" ({who})" if group else "every character"
        meaning = f"Answer: {which}{'' if not seasons else ' who appear in at least one of the seasons given'}. " + \
            ("Every season counts." if not seasons else f"Seasons: {', '.join(map(str, seasons))}.")
        template = (f"Who are {who}{said}?" if group else f"Which characters appear{said}?")
        add("characters", form, meaning, template, people_gold(ids), [])

    # ---- relationships: every relationship of a kind ----
    tries = 0
    while count_of("relationships") < SIZES["relationships"] and tries < 20000:
        tries += 1
        kind = rng.choice(list(WHOLE_KINDS))
        seasons, said = some_seasons() if rng.random() < 0.65 else (None, "")
        said = said and " " + said
        ids = sorted(r["id"] for r in graph["relationships"] if r.get("kind") == kind and (not seasons or set(seasons) & set(r["seasons"])))
        if not 1 <= len(ids) <= 45:
            continue
        form = {"kind": kind, "seasons": seasons}
        meaning = (f"Answer: every relationship on record of the kind \"{kind}\" ({WHOLE_KINDS[kind]})"
                   f"{'' if not seasons else ', keeping only those that hold in the seasons given'}. {season_meaning(seasons)}")
        template = f"List all the {WHOLE_KINDS[kind]}{said}."
        add("relationships", form, meaning, template, {"type": "relationships", "ids": ids}, [])

    short = [f for f in SIZES if count_of(f) < SIZES[f]]
    if short:
        sys.exit(f"could not draw enough forms for: {', '.join(short)}")

    # Ids, and the split: by form, so that every wording of one form is on one side.
    numbered = []
    for family in SIZES:
        mine = [f for f in forms if f["family"] == family]
        order = list(range(len(mine)))
        rng.shuffle(order)
        dev = set(order[: round(len(mine) * DEV_SHARE)])
        for i, f in enumerate(mine):
            numbered.append({"id": f"{family}-{i + 1:03d}", "split": "dev" if i in dev else "test", **f})
    text = "".join(json.dumps(f, ensure_ascii=False) + "\n" for f in numbered)

    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text)
    by_split = {s: sum(f["split"] == s for f in numbered) for s in ("dev", "test")}
    empty = sum(1 for f in numbered if not f["gold"].get("ids", True) or f["gold"].get("n") == 0)
    seasoned = sum(1 for f in numbered if f["form"].get("seasons"))
    print(f"{len(numbered)} forms ({by_split['dev']} dev, {by_split['test']} test); {seasoned} limited to seasons; {empty} with an empty answer")


if __name__ == "__main__":
    main()
