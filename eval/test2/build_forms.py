"""Draw the forms of the second test set, apart from everything asked so far.

The first test split (the `test` rows of ../forms.jsonl) has been scored many times, and
choices were made with its totals in view. This set replaces it as the held-out measure:
new forms, all of them test, with questions written for them by sessions that see nothing
of the code. See README.md.

It is drawn by the first set's own code (../build_forms.py) with another seed, in the same
numbers per family, and then kept apart from every form that has been asked before: the
evaluation forms (../forms.jsonl) and the training forms (../../train/forms.jsonl).

  apart = "form"      nothing asked before is the same question, even in other seasons
                      (for the families about a group or a kind, where there are few things
                      to ask: not the same question in the same seasons, which is how the
                      training forms were kept apart from the first set)
  apart = "seasons"   the same people and relationship were asked before, in other seasons

Every family is drawn "form", except half of `hop`. The training set has asked nearly every
one-step question there is about the main characters, so the one-step questions left are
mostly about minor ones: a `hop` family made only of those would not be what a visitor asks.
Half of it is therefore one-step questions about people asked of before, limited to seasons
they were not asked in. Results are to be reported for the whole set and for the "form"
part alone.

A family takes its forms in the order drawn, with no more empty answers than the first set
has in that family, so that the two sets are made up alike.

    python3 eval/test2/build_forms.py            # work out the gold answers again, in place
    python3 eval/test2/build_forms.py --check    # gold answers up to date, and the set still apart
    python3 eval/test2/build_forms.py --draw     # draw the forms (refused once questions are written)
"""
import glob
import importlib.util
import json
import math
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
sys.path.insert(0, os.path.join(ROOT, "data"))

import graphdb  # noqa: E402
import queryref  # noqa: E402


def by_path(name, *parts):
    """A module of this repository loaded from its file: three of them are called build_forms.py."""
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, *parts))
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


drawn = by_path("eval_build_forms", "eval", "build_forms.py")

SEED = 20270122            # not a seed of the first set (20261220) or of a training draw (20261221 to 20261224)
OUT = os.path.join(HERE, "forms.jsonl")
BATCHES = os.path.join(HERE, "batches")
WRITERS = "abcd"
HOP_BY_SEASONS = 0.5       # the share of `hop` that is "apart by seasons"
OVERDRAW = 6               # the pool is this many times the size wanted, since much of it is left out


def load(path):
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def train_forms():
    """train/build_forms.py, for its notion of two forms asking the same thing."""
    # It imports eval/build_forms.py by name, so that file's folder has to come first.
    sys.path.insert(0, os.path.join(ROOT, "eval"))
    try:
        return by_path("train_build_forms", "train", "build_forms.py")
    finally:
        sys.path.remove(os.path.join(ROOT, "eval"))


def asked_before():
    """Every form asked so far, as (the questions in any seasons, the exact questions)."""
    tf = train_forms()
    earlier = load(os.path.join(ROOT, "eval", "forms.jsonl"))
    earlier += [f for f in load(os.path.join(ROOT, "train", "forms.jsonl")) if f["family"] in drawn.SIZES]
    return tf, {tf.same_question(f, False) for f in earlier}, {tf.same_question(f, True) for f in earlier}


def is_empty(f):
    return not f["gold"].get("ids", True) or f["gold"].get("n") == 0


def apartness(tf, f, any_seasons, exact):
    """"form", "seasons" or None for a form that has been asked before as it stands."""
    if tf.same_question(f, True) in exact:
        return None
    if f["family"] in tf.SMALL or tf.same_question(f, False) not in any_seasons:
        return "form"
    return "seasons"


def draw():
    if glob.glob(os.path.join(HERE, "phrasings", "*.jsonl")):
        sys.exit("eval/test2/phrasings/ holds questions written for the forms as drawn; a new draw would leave them without a form")
    tf, any_seasons, exact = asked_before()
    first = load(os.path.join(ROOT, "eval", "forms.jsonl"))
    sizes = dict(drawn.SIZES)
    with tempfile.TemporaryDirectory() as tmp:
        drawn.SEED, drawn.OUT = SEED, os.path.join(tmp, "forms.jsonl")
        drawn.SIZES = {family: math.ceil(n * OVERDRAW) + 10 for family, n in sizes.items()}
        argv, sys.argv = sys.argv, ["build_forms.py", "--draw"]
        try:
            drawn.main()
        finally:
            sys.argv = argv
        pool = load(drawn.OUT)
    drawn.SIZES = sizes

    forms, short, have = [], [], set()
    for family, n in sizes.items():
        mine = [(f, apartness(tf, f, any_seasons, exact)) for f in pool if f["family"] == family]
        empties = sum(is_empty(f) for f in first if f["family"] == family)
        wanted = {"form": n, "seasons": 0}
        if family == "hop":
            wanted = {"seasons": round(n * HOP_BY_SEASONS)}
            wanted["form"] = n - wanted["seasons"]
        for kind, want in wanted.items():
            # The empty answers allowed are shared out between the two parts of a family.
            allowed = round(empties * want / n)
            taken = []
            for f, apart in mine:
                key = tf.same_question(f, True)   # the pool holds a pair both ways round
                if apart != kind or len(taken) == want or key in have:
                    continue
                if is_empty(f):
                    if allowed == 0:
                        continue
                    allowed -= 1
                have.add(key)
                taken.append({**f, "apart": kind})
            if len(taken) < want:
                short.append(f"{family} ({kind}): {len(taken)} of {want}")
            forms += taken
    if short:
        sys.exit("not enough forms apart from what was asked before: " + "; ".join(short))

    numbered = []
    for family in sizes:
        for i, f in enumerate(f for f in forms if f["family"] == family):
            f = {k: v for k, v in f.items() if k not in ("id", "split")}
            numbered.append({"id": f"t2-{family}-{i + 1:03d}", "split": "test", **f})
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(form, ensure_ascii=False) + "\n" for form in numbered))

    # The writers' batches: each gets its share of every family, in the order of forms.jsonl.
    os.makedirs(BATCHES, exist_ok=True)
    for old in glob.glob(os.path.join(BATCHES, "*.jsonl")):
        os.remove(old)
    for w, writer in enumerate(WRITERS):
        with open(os.path.join(BATCHES, f"{writer}.jsonl"), "w", encoding="utf-8") as f:
            for i, form in enumerate(numbered):
                if i % len(WRITERS) == w:
                    row = {k: form[k] for k in ("id", "meaning", "template", "names", "gold")}
                    f.write(json.dumps(row, ensure_ascii=False) + "\n")
    report(numbered, first)


def report(forms, first):
    print(f"{len(forms)} forms, all of them test; {sum(f['apart'] == 'seasons' for f in forms)} apart by seasons only")
    print(f"{'family':14} forms  limited to seasons  empty answer    (the first set: forms, limited, empty)")
    for family in drawn.SIZES:
        mine, old = [f for f in forms if f["family"] == family], [f for f in first if f["family"] == family]
        limited = lambda fs: sum(bool(f["form"].get("seasons")) for f in fs)  # noqa: E731
        print(f"{family:14} {len(mine):5}  {limited(mine):18}  {sum(map(is_empty, mine)):12}    ({len(old)}, {limited(old)}, {sum(map(is_empty, old))})")


def regold(graph, kg):
    forms = load(OUT)
    moved = []
    for f in forms:
        gold = drawn.gold_of(kg, graph, f)
        names = {cid: {"name": kg.characters[cid]["name"], "aliases": kg.characters[cid].get("aliases", [])} for cid in f["names"]}
        if gold != f["gold"] or names != f["names"]:
            moved.append(f["id"])
            f["gold"], f["names"] = gold, names
    if "--check" in sys.argv:
        problems = []
        if moved:
            problems.append(f"{len(moved)} gold answer(s) are not what the graph gives now ({', '.join(moved[:8])}{', ...' if len(moved) > 8 else ''}); "
                            "run eval/test2/build_forms.py, then eval/assemble.py --set test2")
        tf, any_seasons, exact = asked_before()
        for f in forms:
            if apartness(tf, f, any_seasons, exact) != f["apart"]:
                problems.append(f"{f['id']} is marked apart by {f['apart']} and is {apartness(tf, f, any_seasons, exact) or 'a form asked before'}")
        if len({tf.same_question(f, True) for f in forms}) != len(forms):
            problems.append("two forms ask the same thing")
        if any(f["split"] != "test" for f in forms):
            problems.append("a form is not marked test")
        if problems:
            sys.exit("eval/test2/forms.jsonl: " + "\n  ".join(problems))
        print(f"{len(forms)} forms, up to date, apart from every evaluation and training form")
        return
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(form, ensure_ascii=False) + "\n" for form in forms))
    print(f"{len(forms)} forms; {len(moved)} gold answer(s) changed{': ' + ', '.join(moved) if moved else ''}")


def main():
    if "--draw" in sys.argv:
        return draw()
    graph = graphdb.load()
    regold(graph, queryref.Graph(graph))


if __name__ == "__main__":
    main()
