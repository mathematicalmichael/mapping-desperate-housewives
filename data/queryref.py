"""Reference implementation of the query form: start, steps, seasons, show.

The question answering in ../mcp/ answers chained, set and aggregate questions
("the enemies of Bree's husband", "who had the most affairs in the first four
seasons") with one flat form. This file is a second, independent implementation
of what that form means, written from the specification below and from nothing
in ../mcp/. Its answers are the gold the other implementation is checked
against, and the gold for generated evaluation questions.

The form
    start    one character id, several, a group name, or nothing (everyone)
    steps    zero or more step words, applied in order (STEP_WORDS below)
    seasons  a set of seasons, or nothing (any season)
    show     list | count | rank | common | none

What it means
    A step from a character: the people at the other end of that character's
    relationships that match the step word (its type, its kinds and, for a
    directed kind, the end the character is on) and that hold in at least one
    of the seasons asked for.
    A chain applies the steps in order from each start member separately. Each
    relationship on the way must hold in an asked season; they need not share
    one. A start member's result is the set of people the last step reaches,
    without the start member.
    A group, or everyone, as start means its members who are on screen in at
    least one asked season. Named characters are taken as given.
    A relationship with no kind recorded matches a step word only when the
    word names a whole type, or anything at all.
    A kind may record that another kind has ended: an ex-spouse is a spouse
    of an earlier time. With no seasons asked for, a step over the earlier
    kind takes these too, so "married" reaches everyone the character is or
    has been married to, the ones divorced before the first season included.
    With seasons asked for it does not: who someone was married to in season
    1 is not who they had already divorced.

    list    each start member's result; with no steps, the start members
    count   the size of each start member's result (people, not
            relationships); with no steps, the number of start members
    rank    start members by the size of their result, largest first, empty
            results left out (ties come out in id order here; the order
            within a tie is not part of the meaning)
    common  the people in every start member's result
    none    the start members whose result is empty
    rank, common and none with no steps use the step "any".

Usage
    python3 queryref.py --start bree --steps married,enemies --show list
    python3 queryref.py --start housewife --steps affair --seasons 1-4 --show rank
    python3 queryref.py --random 2000 --seed 1 > forms.jsonl
    python3 queryref.py --compare forms.jsonl answers.jsonl

The last two are how the other implementation is checked (`make -C ../mcp
forms-check`): random forms with this file's answers, the other's answers to
the same forms, and the two set side by side. The order inside a tied ranking
is not compared.
"""
import argparse
import json
import random
import sys

import graphdb

# word -> (type, kinds, side). side is the end the character asked about is
# on: "kids" are the targets of parent records whose source is the character.
STEP_WORDS = {
    "any": (None, None, None),
    "family": ("family", None, None),
    "married": ("family", ["spouse"], None),
    "divorced": ("family", ["ex-spouse"], None),
    "kids": ("family", ["parent"], "source"),
    "parents": ("family", ["parent"], "target"),
    "romantic": ("romantic", None, None),
    "affair": ("romantic", ["affair"], None),
    "dating": ("romantic", ["dating"], None),
    "friends": ("neighbor", ["friend"], None),
    "neighbors": ("neighbor", None, None),
    "enemies": ("antagonistic", None, None),
    "victims": ("antagonistic", ["killer"], "source"),
    "killed by": ("antagonistic", ["killer"], "target"),
    "work": ("employment", None, None),
    "boss": ("employment", ["employer"], "target"),
    "employees": ("employment", ["employer"], "source"),
    "coworkers": ("employment", ["coworker"], None),
}
SHOWS = ("list", "count", "rank", "common", "none")
# kind -> the kinds that record it as ended ("former" in schema.json).
FORMER = {"spouse": ["ex-spouse"]}


def vocabulary_problems():
    """STEP_WORDS restates a little of schema.json so that it stays independent
    of the code under test; this says where the two have drifted apart."""
    kinds = graphdb.SCHEMA["kinds"]
    found = []
    for word, (type_, step_kinds, side) in STEP_WORDS.items():
        if type_ is not None and type_ not in graphdb.TYPES:
            found.append(f"step word {word!r}: unknown type {type_!r}")
        for kind in step_kinds or []:
            if kinds.get(kind, {}).get("type") != type_:
                found.append(f"step word {word!r}: {kind!r} is not a {type_} kind")
            if side and not kinds.get(kind, {}).get("directed"):
                found.append(f"step word {word!r}: {kind!r} has no direction")
    stated = {}
    for kind, spec in kinds.items():
        if spec.get("former"):
            stated.setdefault(spec["former"], []).append(kind)
    if {k: sorted(v) for k, v in stated.items()} != {k: sorted(v) for k, v in FORMER.items()}:
        found.append(f"FORMER is {FORMER!r}, and schema.json says {stated!r}")
    return found


class Graph:
    def __init__(self, graph):
        self.characters = {c["id"]: c for c in graph["characters"]}
        self.edges = {cid: [] for cid in self.characters}
        for r in graph["relationships"]:
            self.edges[r["source"]].append(r)
            if r["target"] != r["source"]:
                self.edges[r["target"]].append(r)

    def members(self, start, seasons):
        """The start set, as a sorted list of character ids."""
        if isinstance(start, (list, tuple)):
            unknown = [s for s in start if s not in self.characters]
            if unknown:
                raise ValueError(f"unknown character id: {', '.join(unknown)}")
            return list(dict.fromkeys(start))
        if start not in (None, "") and start not in graphdb.GROUPS:
            raise ValueError(f"unknown group: {start}")
        return sorted(
            cid for cid, c in self.characters.items()
            if (not start or c["group"] == start) and (not seasons or seasons & set(c["seasons"]))
        )

    def step(self, cid, word, seasons):
        """{other id: relationship id} for one step from one character."""
        type_, kinds, side = STEP_WORDS[word]
        if kinds is not None and not seasons:
            kinds = kinds + [ended for kind in kinds for ended in FORMER.get(kind, [])]
        reached = {}
        for r in self.edges[cid]:
            if seasons and not seasons & set(r["seasons"]):
                continue
            if type_ is not None and r["type"] != type_:
                continue
            if kinds is not None and r.get("kind") not in kinds:
                continue
            if side and r[side] != cid:
                continue
            other = r["target"] if r["source"] == cid else r["source"]
            reached.setdefault(other, r["id"])
        return reached

    def chain(self, cid, steps, seasons):
        """{person: [relationship ids on a path to them]} for one start member."""
        frontier = {cid: []}
        for word in steps:
            reached = {}
            for at in sorted(frontier):
                for other, rid in self.step(at, word, seasons).items():
                    reached.setdefault(other, frontier[at] + [rid])
            frontier = reached
        frontier.pop(cid, None)
        return frontier

    def answer(self, start=None, steps=(), seasons=None, show="list"):
        seasons = set(seasons) if seasons else None
        steps = list(steps)
        for word in steps:
            if word not in STEP_WORDS:
                raise ValueError(f"unknown step word: {word}")
        if show not in SHOWS:
            raise ValueError(f"unknown show: {show}")
        members = self.members(start, seasons)
        if not steps and show == "list":
            return {"members": members}
        if not steps and show == "count":
            return {"count": len(members)}
        if show == "common" and (not isinstance(start, (list, tuple)) or len(members) < 2):
            raise ValueError("common needs two or more named characters")
        steps = steps or ["any"]
        results = {m: self.chain(m, steps, seasons) for m in members}
        if show == "list":
            return {"people": {m: sorted(r) for m, r in results.items()},
                    "paths": {m: {p: r[p] for p in sorted(r)} for m, r in results.items()}}
        if show == "count":
            return {"counts": {m: len(r) for m, r in results.items()}}
        if show == "rank":
            ranked = sorted(((m, len(r)) for m, r in results.items() if r), key=lambda x: (-x[1], x[0]))
            return {"ranking": [list(x) for x in ranked]}
        if show == "common":
            return {"common": sorted(set.intersection(*(set(r) for r in results.values())))}
        return {"none": [m for m in members if not results[m]]}


def parse_seasons(text):
    """"3", "1-4", "2,3,5" -> a sorted list; "" -> None."""
    if not text:
        return None
    out = set()
    for part in text.split(","):
        lo, _, hi = part.partition("-")
        out.update(range(int(lo), int(hi or lo) + 1))
    if not out <= graphdb.PERIODS:
        raise ValueError(f"seasons outside {min(graphdb.PERIODS)}-{max(graphdb.PERIODS)}: {text}")
    return sorted(out)


def random_forms(kg, n, seed):
    """n forms with their answers. Half the named characters are drawn from the
    well-connected ones, so that most answers are not empty."""
    rng = random.Random(seed)
    ids = sorted(kg.characters)
    hubs = [c for c in ids if len(kg.edges[c]) >= 8]
    groups = sorted(graphdb.GROUPS)
    words = sorted(STEP_WORDS)
    periods = sorted(graphdb.PERIODS)

    def character():
        return rng.choice(hubs if rng.random() < 0.5 else ids)

    def seasons():
        roll = rng.random()
        if roll < 0.45:
            return None
        if roll < 0.65:
            return [rng.choice(periods)]
        if roll < 0.9:
            lo = rng.choice(periods)
            return list(range(lo, rng.choice([p for p in periods if p >= lo]) + 1))
        return sorted(rng.sample(periods, 2))

    for _ in range(n):
        show = rng.choices(SHOWS, weights=[45, 15, 15, 15, 10])[0]
        if show == "common":
            start = rng.sample(hubs, rng.choice([2, 2, 3]))
        elif show in ("rank", "none"):
            start = rng.choice(groups + [None])
        else:
            roll = rng.random()
            start = [character()] if roll < 0.6 else rng.sample(ids, 2) if roll < 0.75 else rng.choice(groups + [None])
        steps = [rng.choice(words) for _ in range(rng.choices([0, 1, 2, 3], weights=[8, 52, 32, 8])[0])]
        form = {"start": start, "steps": steps, "seasons": seasons(), "show": show}
        form["gold"] = kg.answer(**form)
        form["gold"].pop("paths", None)
        yield form


def _order_free(answer):
    """An answer with every list sorted, and whether a ranking's numbers fall."""
    if "ranking" in answer:
        numbers = [n for _, n in answer["ranking"]]
        return {"ranking": sorted(map(tuple, answer["ranking"]))}, numbers == sorted(numbers, reverse=True)
    out = {}
    for key, value in answer.items():
        if key == "paths":
            continue
        if isinstance(value, dict):
            out[key] = {k: sorted(v) if isinstance(v, list) else v for k, v in value.items()}
        else:
            out[key] = sorted(value) if isinstance(value, list) else value
    return out, True


def compare(forms_path, answers_path, show=15):
    """Set another implementation's answers beside this one's. `answers_path` has one
    JSON object per form, in the same order: {"answer": ...} in the shapes answer()
    returns, or {"error": ...}. Returns the number of forms that do not agree."""
    with open(forms_path, encoding="utf-8") as f:
        forms = [json.loads(line) for line in f if line.strip()]
    with open(answers_path, encoding="utf-8") as f:
        answers = [json.loads(line) for line in f if line.strip()]
    if len(forms) != len(answers):
        print(f"{len(forms)} forms but {len(answers)} answers")
        return max(len(forms), len(answers))
    agree = {s: 0 for s in SHOWS}
    differ = {s: 0 for s in SHOWS}
    for i, (form, got) in enumerate(zip(forms, answers)):
        if "error" in got:
            verdict = f"error: {got['error']}"
        else:
            gold, _ = _order_free(form["gold"])
            theirs, in_order = _order_free(got["answer"])
            if gold == theirs and in_order:
                agree[form["show"]] += 1
                continue
            verdict = f"reference {json.dumps(gold)[:300]}\n    other     {json.dumps(theirs)[:300]}"
            if not in_order:
                verdict += "\n    the ranking's numbers do not fall"
        differ[form["show"]] += 1
        if sum(differ.values()) <= show:
            print(f"#{i + 1} start={form['start']} steps={form['steps']} seasons={form['seasons']} show={form['show']}\n    {verdict}")
    for s in SHOWS:
        print(f"{s:7} {agree[s]:5} agree, {differ[s]} differ")
    filled = sum(any(any(v.values()) if isinstance(v, dict) else bool(v) for v in form["gold"].values()) for form in forms)
    print(f"{len(forms)} forms, {filled} of them with a non-empty answer")
    return sum(differ.values())


def main():
    if len(sys.argv) == 4 and sys.argv[1] == "--compare":
        sys.exit(1 if compare(sys.argv[2], sys.argv[3]) else 0)
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--start", default="", help="character ids separated by commas, or a group name; empty for everyone")
    ap.add_argument("--steps", default="", help="step words separated by commas: " + ", ".join(STEP_WORDS))
    ap.add_argument("--seasons", default="", help='"3", "1-4" or "2,3,5"; empty for any season')
    ap.add_argument("--show", default="list", choices=SHOWS)
    ap.add_argument("--random", type=int, metavar="N", help="print N random forms with their answers, one JSON object per line")
    ap.add_argument("--seed", type=int, default=1)
    args = ap.parse_args()

    issues = vocabulary_problems()
    for issue in issues:
        print(issue, file=sys.stderr)
    if issues:
        sys.exit(1)
    kg = Graph(graphdb.load())
    if set(kg.characters) & graphdb.GROUPS:
        sys.exit("a character id is also a group name; --start cannot tell them apart")
    if args.random:
        for form in random_forms(kg, args.random, args.seed):
            print(json.dumps(form, ensure_ascii=False))
        return
    start = args.start if args.start in graphdb.GROUPS or not args.start else args.start.split(",")
    steps = [s.strip() for s in args.steps.split(",") if s.strip()]
    try:
        answer = kg.answer(start, steps, parse_seasons(args.seasons), args.show)
    except ValueError as err:
        sys.exit(str(err))
    print(json.dumps(answer, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
