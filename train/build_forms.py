"""Draw the forms that the training questions for Needle are written for.

The evaluation set (../eval) must stay unseen by anything that is trained, so
these forms are drawn apart from it: by the same drawing code with another
seed, and with every form that the evaluation set also holds left out. For the
families about named people (hop, chains, count, compare, common, pair) a form
is left out when the evaluation set asks the same thing in any seasons; for
the families about a group or a kind, where there are few things to ask, only
when it asks exactly the same.

Three families are added that the evaluation set does not have, because the
model should learn them too: family ties that are worked out (kin), yes-or-no
questions about two people (yesno), and questions about an event with no
character named (topic). They have no gold answer; what is trained is the
call, not the answer.

    python3 train/build_forms.py            # writes train/forms.jsonl and train/batches/
    python3 train/build_forms.py --regold   # after a change to the graph: work out the answers
                                            # of the forms already drawn again, and draw nothing
    python3 train/build_forms.py --more     # another draw of the same size, apart from the
                                            # evaluation set and from every draw before it,
                                            # added to train/forms.jsonl: the second has ids
                                            # u-... and batches b16 to b30, the third v-... and
                                            # b31 to b45
    python3 train/build_forms.py --more --only chain3=240,compare=120
                                            # another draw of those families alone, in those
                                            # numbers: more of what a model gets wrong
"""
import json
import math
import os
import random
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(ROOT, "eval"))
sys.path.insert(0, os.path.join(ROOT, "data"))

import build_forms as drawn  # noqa: E402  (eval/build_forms.py)
import graphdb  # noqa: E402
import queryref  # noqa: E402

SEED = 20261221
OUT = os.path.join(HERE, "forms.jsonl")
BATCHES = os.path.join(HERE, "batches")
BATCH_COUNT = 15

# How many forms of each family.
SIZES = {
    "hop": 150, "chain2": 150, "chain3": 60, "count": 90, "compare": 60, "common": 90, "pair": 80,
    "rank": 60, "none": 45, "grouplist": 45, "characters": 40, "relationships": 40,
}
EXTRA = {"kin": 50, "yesno": 60, "topic": 60}
# Families with few things to ask: only an exact match with the evaluation set is left out.
SMALL = {"rank", "none", "grouplist", "characters", "relationships"}

KIN = {
    "siblings": "the brothers and sisters of {X}, half-siblings and step-siblings included",
    "grandparents": "the grandparents of {X}",
    "grandchildren": "the grandchildren of {X}",
    "in-laws": "the relatives of {X} by marriage: the family of a husband or wife, and the husbands and wives of {X}'s own family",
}
# word, a stiff question, and which records between the two count.
YESNO = [
    ("married", "Were {A} and {B} ever married?", lambda r, a, b: r.get("kind") in ("spouse", "ex-spouse")),
    ("dated", "Did {A} and {B} ever date?", lambda r, a, b: r.get("kind") == "dating"),
    ("had an affair", "Did {A} have an affair with {B}?", lambda r, a, b: r.get("kind") == "affair"),
    ("friends", "Are {A} and {B} friends?", lambda r, a, b: r.get("kind") == "friend"),
    ("enemies", "Were {A} and {B} ever enemies?", lambda r, a, b: r["type"] == "antagonistic"),
    ("killed", "Did {A} kill {B}?", lambda r, a, b: r.get("kind") == "killer" and r["source"] == a),
    ("related", "Are {A} and {B} related?", lambda r, a, b: r["type"] == "family"),
]


def same_question(f, with_seasons):
    q = dict(f["form"])
    if not with_seasons:
        q.pop("seasons", None)
    if f["family"] == "pair":
        q["first"], q["second"] = sorted((q["first"], q["second"]))
    return json.dumps([f["family"], q], sort_keys=True)


def marks(f):
    """What a writer marks in each question of this form."""
    q, family = f["form"], f["family"]
    people = {"hop": 1, "chain2": 1, "chain3": 1, "count": 1, "kin": 1, "pair": 2, "yesno": 2}.get(family)
    if family in ("compare", "common"):
        people = len(q["start"])
    steps = len(q.get("steps") or []) if "steps" in q else (1 if family in ("relationships", "kin", "yesno") else 0)
    cue = {"count": "count", "rank": "rank", "compare": "more", "common": "common", "none": "none"}.get(family)
    group = family in ("rank", "none", "grouplist", "characters") and bool(q.get("start") or q.get("group"))
    out = {}
    if people:
        out["people"] = people
    if group:
        out["group"] = True
    if steps:
        out["steps"] = steps
    if q.get("seasons"):
        out["seasons"] = True
    if cue:
        out["cue"] = cue
    if family == "topic":
        out["topic"] = True
    return out


def regold(graph, kg):
    """The questions are written for the forms as drawn, so a change to the graph moves
    the answers and must leave the forms where they are."""
    path = os.path.join(HERE, "forms.jsonl")
    with open(path, encoding="utf-8") as f:
        forms = [json.loads(line) for line in f]
    moved = []
    for form in forms:
        if form["gold"].get("type") == "not worked out":
            continue
        if form["family"] == "yesno":
            a, b, seasons = form["form"]["first"], form["form"]["second"], form["form"]["seasons"]
            counts = next(c for word, _, c in YESNO if word == form["form"]["kind"])
            gold = {"type": "yes or no", "yes": any(
                counts(r, a, b) and b in (r["source"], r["target"]) and (not seasons or set(seasons) & set(r["seasons"]))
                for r in kg.edges[a])}
        else:
            gold = drawn.gold_of(kg, graph, form)
        if gold != form["gold"]:
            moved.append(form["id"])
            form["gold"] = gold
    with open(path, "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(form, ensure_ascii=False) + "\n" for form in forms))
    print(f"{len(forms)} forms; {len(moved)} answer(s) changed{': ' + ', '.join(moved) if moved else ''}")


def main():
    graph = graphdb.load()
    kg = queryref.Graph(graph)
    if "--regold" in sys.argv:
        return regold(graph, kg)
    chars = kg.characters
    more = "--more" in sys.argv
    earlier = []
    if more:
        with open(OUT, encoding="utf-8") as f:
            earlier = [json.loads(line) for line in f]
    draw = len({f["id"][0] for f in earlier})  # 0 for the first draw, 1 for the second, ...
    sizes, extras = SIZES, EXTRA
    if "--only" in sys.argv:
        want = {k: int(v) for k, v in (pair.split("=") for pair in sys.argv[sys.argv.index("--only") + 1].split(","))}
        sizes, extras = {family: want.get(family, 0) for family in SIZES}, {family: 0 for family in EXTRA}
    seed = SEED + draw
    rng = random.Random(seed)

    with open(os.path.join(ROOT, "eval", "forms.jsonl"), encoding="utf-8") as f:
        held = [json.loads(line) for line in f]
    # The second test set (eval/test2/) is held out as well.
    with open(os.path.join(ROOT, "eval", "test2", "forms.jsonl"), encoding="utf-8") as f:
        held += [json.loads(line) for line in f]
    taken = {same_question(f, f["family"] in SMALL) for f in held}
    taken |= {same_question(f, f["family"] in SMALL) for f in earlier if f["family"] in SIZES}

    # Draw with the evaluation set's own code: more than needed, since some are left out.
    with tempfile.TemporaryDirectory() as tmp:
        drawn.SEED, drawn.OUT = seed, os.path.join(tmp, "forms.jsonl")
        drawn.SIZES = {family: math.ceil(n * (1.5 + 1.5 * draw)) + 10 if n else 1 for family, n in sizes.items()}
        argv, sys.argv = sys.argv, ["build_forms.py", "--draw"]
        try:
            drawn.main()
        finally:
            sys.argv = argv
        with open(drawn.OUT, encoding="utf-8") as f:
            pool = [json.loads(line) for line in f]

    forms = []
    for family, n in sizes.items():
        mine = [f for f in pool if f["family"] == family and same_question(f, family in SMALL) not in taken]
        if len(mine) < n:
            print(f"{family}: {len(mine)} forms apart from the evaluation set, {n} wanted", file=sys.stderr)
        forms += mine[:n]

    def names_of(ids):
        return {cid: {"name": chars[cid]["name"], "aliases": chars[cid].get("aliases", [])} for cid in ids}

    def name(cid):
        return chars[cid]["name"]

    degree = {cid: len(kg.edges[cid]) for cid in chars}
    known = sorted((c for c in chars if degree[c] >= 3), key=lambda c: (-degree[c], c))
    first, last = min(graphdb.PERIODS), max(graphdb.PERIODS)

    def extra(family, form, meaning, template, gold, mentioned):
        forms.append({"family": family, "form": form, "meaning": meaning, "template": template,
                      "names": names_of(mentioned), "gold": gold, "tools": []})

    # ---- kin: family ties that follow from the recorded ones ----
    seen = {(f["form"]["start"][0], f["form"]["kin"]) for f in earlier if f["family"] == "kin"}
    while len(seen) < extras["kin"] + sum(f["family"] == "kin" for f in earlier):
        x, word = rng.choice(known[:80]), rng.choice(list(KIN))
        if (x, word) in seen:
            continue
        seen.add((x, word))
        extra("kin", {"start": [x], "kin": word}, f"Answer: {KIN[word].format(X=name(x))}. Every season counts.",
              f"Who are {name(x)}'s {word}?", {"type": "not worked out"}, [x])

    # ---- yesno: is there such a relationship between two people ----
    seen = {(f["form"]["first"], f["form"]["second"], f["form"]["kind"]) for f in earlier if f["family"] == "yesno"}
    while len(seen) < extras["yesno"] + sum(f["family"] == "yesno" for f in earlier):
        word, template, counts = rng.choice(YESNO)
        if rng.random() < 0.5:
            r = rng.choice([r for r in graph["relationships"] if counts(r, r["source"], r["target"]) and r["source"] != r["target"]])
            a, b = r["source"], r["target"]
            if word != "killed" and rng.random() < 0.5:
                a, b = b, a
        else:
            a, b = rng.sample(known[:60], 2)
        seasons = [rng.randint(first, last)] if rng.random() < 0.2 else None
        if (a, b, word) in seen:
            continue
        seen.add((a, b, word))
        yes = any(counts(r, a, b) and b in (r["source"], r["target"]) and (not seasons or set(seasons) & set(r["seasons"])) for r in kg.edges[a])
        said = f" in season {seasons[0]}" if seasons else ""
        meaning = (f"A yes-or-no question: is there, on record, this between {name(a)} and {name(b)}: {word}"
                   f"{' (' + name(a) + ' killed ' + name(b) + ')' if word == 'killed' else ''}? "
                   + (f"Only season {seasons[0]} counts." if seasons else "Every season counts."))
        extra("yesno", {"first": a, "second": b, "kind": word, "seasons": seasons}, meaning,
              template.format(A=name(a), B=name(b)).rstrip("?") + said + "?", {"type": "yes or no", "yes": yes}, [a, b])

    # ---- topic: an event in the story, asked with no character named ----
    used = {f["form"]["record"] for f in earlier if f["family"] == "topic"}
    told = [r for r in graph["relationships"] if len(r.get("description", "")) >= 70 and r["id"] not in used]
    for r in rng.sample(told, extras["topic"]):
        meaning = ("A question about something that happens in the story, asked by the event or the topic alone, with no "
                   f"character named. It is about what this record describes: \"{r['description']}\" Pick the event or topic "
                   "in it (a poisoning, a fire, blackmail, a kidnapping, a secret, a job) and ask who was involved or what happened.")
        extra("topic", {"record": r["id"]}, meaning, "", {"type": "not worked out"}, [])

    # Ids, what to mark, and the batches: each batch gets its share of every family.
    numbered = []
    for family in [*SIZES, *EXTRA]:
        mine = [f for f in forms if f["family"] == family]
        for i, f in enumerate(mine):
            f.pop("split", None)
            f.pop("id", None)
            numbered.append({"id": f"{'tuvw'[draw]}-{family}-{i + 1:03d}", **f, "mark": marks(f)})
    clash = {same_question(f, f["family"] in SMALL) for f in numbered if f["family"] in SIZES} & taken
    if clash:
        sys.exit(f"{len(clash)} forms are also in the evaluation set")

    with open(OUT, "a" if more else "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(form, ensure_ascii=False) + "\n" for form in numbered))
    os.makedirs(BATCHES, exist_ok=True)
    order = list(range(len(numbered)))
    rng.shuffle(order)
    for b in range(BATCH_COUNT):
        mine = sorted(order[b::BATCH_COUNT])
        with open(os.path.join(BATCHES, f"b{b + 1 + BATCH_COUNT * draw:02d}.jsonl"), "w", encoding="utf-8") as f:
            f.write("".join(json.dumps(numbered[i], ensure_ascii=False) + "\n" for i in mine))
    by_family = {}
    for f in numbered:
        by_family[f["family"]] = by_family.get(f["family"], 0) + 1
    print(f"{len(numbered)} forms in {BATCH_COUNT} batches: " + ", ".join(f"{k} {v}" for k, v in by_family.items()))


if __name__ == "__main__":
    main()
