"""Turn the written questions into training examples for Needle.

A written question comes with its form (what is asked) and with the spans of
the question that say each part. An example is the question, the tools the
model is offered, and the call it should make. There are two ways to write
that call, and both are rendered so that they can be trained and compared:

    closed   a relationship is one of a closed set of words (married, kids,
             enemies, ...), whatever the question called it. The model does the
             reading of "the men she wed" as "married".
    spans    a relationship is the question's own words, copied, and the code
             that runs the call reads them.

Names and seasons are the question's own words in both: the code is good at
those. What to do with the result (count, rank, common, none) is a closed set
in both.

    python3 train/render.py            # writes train/out/{closed,spans}.jsonl and .meta.jsonl
    python3 train/render.py --bare     # also train/out/closed-bare.jsonl: the closed examples
                                       # without the line that derives the call ("'the men
                                       # she wed' -> married"), to see what that line is worth.
                                       # The engine always opens a reasoning block, so the
                                       # line is not left out but is a single dash.
    python3 train/render.py --more     # also train/out/closed-pN.jsonl: with the questions of
                                       # the N finished batches of the second draw of forms.
                                       # Five batches are never in it: b16 and b17 (the
                                       # kept-back set) and b21 to b23 (the late set)
    python3 train/render.py --bare --more --typos
                                       # all of them. The files are shuffled one after
                                       # another with one generator, so a file's order
                                       # depends on which are written before it: this is
                                       # the command that wrote closed-p40-typos.jsonl as
                                       # the model in web/model/ was trained on it
    python3 train/render.py --typos    # also train/out/{closed,spans}-typos.jsonl: the same
                                       # examples, and each question on a form twice more
                                       # with typing errors in it (see with_typos below)
"""
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(ROOT, "eval"))
from typos import err  # noqa: E402  (eval/typos.py: one typing error in a word)
OUT = os.path.join(HERE, "out")
SEED = 7

STEP_WORDS = ["married", "divorced", "kids", "parents", "romantic", "affair", "dating", "friends", "neighbors", "enemies",
              "victims", "killed by", "boss", "employees", "coworkers", "family", "work", "any"]
KIN = ["siblings", "grandparents", "grandchildren", "in-laws"]
GROUPS = {"housewife": "housewives", "child": "kids", "antagonist": "villains", "neighbor": "neighbors"}
WHOLE = {"affair": "affairs", "spouse": "marriages", "killer": "killings", "dating": "dating", "ex-spouse": "divorces",
         "rival": "rivalries", "coworker": "coworkers"}
# What a yes-or-no question asks of two people, as the relationship the second is to the first.
YESNO = {"married": "married", "dated": "dating", "had an affair": "affair", "friends": "friends", "enemies": "enemies",
         "killed": "victims", "related": "family"}
SHOWS = ["list", "count", "rank", "common", "none"]
SEASONS = {"type": "string", "description": "the seasons, as worded in the request"}
NAME = "a name as written in the request"


# Batches of the second draw that are kept out of every training file.
FRESH = ("b16", "b17")
# Three more that no training file has held. They were written after the last training
# file was made (closed-p40-typos, which the model in web/model/ was trained on) and were
# first used to score it. Left out by name, that file can be made again as it was, and
# the three stay questions that no model has seen. train/fresh.py writes both sets.
LATE = ("b21", "b22", "b23")


def tools(closed):
    """The five tools the tuned model is offered. Five is the most the engine shows a
    model at once; a sixth would have it choose which five by similarity. The wording is
    short on purpose: the trainer drops an example longer than its limit (1,024 tokens),
    and the definitions are most of every example (train/lengths.py measures it)."""
    if closed:
        kind = {"type": "string", "enum": STEP_WORDS + KIN}
        step = {"type": "string", "enum": STEP_WORDS}
        whole = {"type": "string", "enum": list(WHOLE.values())}
        group = "or a group: housewives, kids, villains, neighbors"
    else:
        kind = {"type": "string", "description": "the relationship, as worded in the request"}
        step = {"type": "string"}
        whole = {"type": "string", "description": "the kind of relationship, as worded in the request"}
        group = "or a group, as worded in the request"
    return [
        {"name": "relationships_of",
         "description": "One named character: who they are, or who one kind of relationship connects them to.",
         "parameters": {"type": "object", "properties": {
             "character": {"type": "string", "description": NAME},
             "kind": kind, "seasons": SEASONS}, "required": ["character"]}},
        {"name": "connection_between",
         "description": "How two named characters are connected, or whether one kind of relationship holds between them.",
         "parameters": {"type": "object", "properties": {
             "first": {"type": "string", "description": NAME},
             "second": {"type": "string", "description": NAME},
             "kind": {**step, "description": "only for a yes-or-no question"},
             "seasons": SEASONS}, "required": ["first", "second"]}},
        {"name": "follow_relationships",
         "description": "Follow relationships from a character, several, a group or everyone, and list, count, rank or compare who is reached.",
         "parameters": {"type": "object", "properties": {
             "start": {"type": "array", "maxItems": 3, "items": {"type": "string"},
                       "description": f"names as written in the request, {group}. Left out for everyone"},
             "steps": {"type": "array", "maxItems": 3, "items": step, "description": "nearest to the start first"},
             "show": {"type": "string", "enum": SHOWS,
                      "description": "count: how many. rank: who has most, or more. common: reached by all. none: who reaches no one"},
             "seasons": SEASONS}}},
        {"name": "list_relationships",
         "description": "Every relationship of one kind, when no character is named.",
         "parameters": {"type": "object", "properties": {"kind": whole, "seasons": SEASONS}, "required": ["kind"]}},
        {"name": "search_story",
         "description": "Search the plot for an event or topic, when no character is named.",
         "parameters": {"type": "object", "properties": {
             "text": {"type": "string", "description": "the topic words copied from the request"}}, "required": ["text"]}},
    ]


WHY = {"off-topic": "not about the show's characters", "not-in-graph": "not about who the characters are or how they are related",
       "no-question": "nothing is asked"}
ABOUT = ["who is {n}", "who is {n}?", "Who was {n}?", "tell me about {n}", "{n}", "who was {n} again", "what's the deal with {n}",
         "describe {n}", "give me the rundown on {n}", "remind me who {n} is", "Tell me about {n}.", "{n} who is that"]


def call_for(form, question, spans, closed):
    """The call a question of this form should make, and the line that derives it."""
    q, family = form["form"], form["family"]
    people = spans.get("people") or []
    said = spans.get("steps") or []
    seasons = spans.get("seasons")
    why = [f"'{p}' -> name" for p in people]
    args = {}

    def steps(words):
        """The steps as the model writes them, with where each came from."""
        out = []
        for span, word in zip(said, words):
            out.append(word if closed else span)
            why.append(f"'{span}' -> {word}" if closed else f"'{span}' -> step")
        return out

    def group():
        span = spans.get("group")
        if not span:
            return None
        word = GROUPS[q.get("start") if "start" in q else q.get("group")]
        why.append(f"'{span}' -> {word}" if closed else f"'{span}' -> group")
        return word if closed else span

    def finish(name):
        if seasons:
            args["seasons"] = seasons
            why.append(f"'{seasons}' -> seasons")
        return [{"name": name, "arguments": args}], "; ".join(why)

    if family in ("hop", "kin"):
        args["character"] = people[0]
        args["kind"] = steps([q["kin"]] if family == "kin" else q["steps"])[0]
        return finish("relationships_of")
    if family in ("pair", "yesno"):
        # The first named is first. Which of them the form calls first matters only for
        # a killing: "did A kill B" is asked of A's victims, "was B killed by A" of who B
        # was killed by.
        turned = question.find(people[0]) > question.find(people[1])
        args["first"], args["second"] = reversed(people) if turned else people
        if family == "yesno":
            word = YESNO[q["kind"]]
            args["kind"] = steps(["killed by" if word == "victims" and turned else word])[0]
        return finish("connection_between")
    if family == "relationships":
        args["kind"] = steps([WHOLE[q["kind"]]])[0]
        return finish("list_relationships")
    if family == "topic":
        args["text"] = spans["topic"]
        return [{"name": "search_story", "arguments": args}], f"'{spans['topic']}' -> topic"
    # Everything else is the query form. Several people are a set: as the question orders them.
    start = sorted(people, key=question.find) or ([group()] if spans.get("group") else [])
    if start:
        args["start"] = start
    if q.get("steps"):
        args["steps"] = steps(q["steps"])
    show = q.get("show", "list")
    if show != "list":
        args["show"] = show
        why.append(f"'{spans.get('cue')}' -> {show}")
    return finish("follow_relationships")


def with_typos(row, which, rng):
    """A question again with typing errors, and its spans changed with it, or None.

    People type "maried" and "Brre", and the evaluation has a set of such questions
    (eval/typos.py), made from the evaluation's own questions, never from these. Here the
    same kinds of error are put into the training questions so that the model meets them:

      words   one or two words outside the names, the seasons and a topic get an error.
              The call does not change; the line that derives it quotes the word as typed
              ("'maried to' -> married").
      names   one word of a name gets an error. The name is copied as typed, as always.

    The spans are pieces of the question, so each is changed where the question was.
    """
    q, spans = row["q"], row["spans"]
    flat = [(key, i, text) for key, value in spans.items() for i, text in enumerate(value if isinstance(value, list) else [value])]
    places = [(key, i, text, q.find(text)) for key, i, text in flat]
    if any(at < 0 for *_, at in places):
        return None
    fixed = [(at, at + len(text)) for key, _, text, at in places if key in ("people", "seasons", "topic")]
    names = [(at, at + len(text)) for key, _, text, at in places if key == "people"]
    inside = lambda m, ranges: any(a <= m.start() and m.end() <= b for a, b in ranges)  # noqa: E731
    words = [m for m in re.finditer(r"[A-Za-z]+", q) if len(m.group()) >= 4]
    ok = [m for m in words if inside(m, names)] if which == "names" else [m for m in words if not inside(m, fixed)]
    if not ok:
        return None
    edits = {m.start(): (m.end(), err(m.group(), rng)) for m in rng.sample(ok, 1 if which == "names" else min(len(ok), rng.choice([1, 2])))}

    def changed(text, offset):
        out, i = [], 0
        while i < len(text):
            if offset + i in edits and edits[offset + i][0] <= offset + len(text):
                end, word = edits[offset + i]
                out.append(word)
                i = end - offset
            else:
                out.append(text[i])
                i += 1
        return "".join(out)

    new = {}
    for key, i, text, at in places:
        value = changed(text, at)
        if isinstance(spans[key], list):
            new.setdefault(key, []).append(value)
        else:
            new[key] = value
    return {**row, "id": f"{row['id']}+{which}", "q": changed(q, 0), "spans": new}


def main():
    rng = random.Random(SEED)
    forms = {}
    with open(os.path.join(HERE, "forms.jsonl"), encoding="utf-8") as f:
        for line in f:
            form = json.loads(line)
            forms[form["id"]] = form
    with open(os.path.join(HERE, "questions.jsonl"), encoding="utf-8") as f:
        rows = [json.loads(line) for line in f]
    with open(os.path.join(ROOT, "data", "graph.json"), encoding="utf-8") as f:
        cast = json.load(f)["characters"]
    # "who is Orson?": one lookup with no kind. Nobody needs to write these.
    about = []
    known = [c for c in cast if c["group"] != "outsider"]
    for i in range(140):
        c = rng.choice(known)
        said = rng.choice([c["name"], c["name"], c["name"].split()[0], *c.get("aliases", [])])
        if rng.random() < 0.3:
            said = said.lower()
        about.append({"id": f"a-{i + 1:03d}", "family": "about", "style": "made", "q": rng.choice(ABOUT).format(n=said),
                      "answers": [{"name": "relationships_of", "arguments": {"character": said}}], "reasoning": f"'{said}' -> name"})

    os.makedirs(OUT, exist_ok=True)
    # The questions of the second draw of forms (ids u-..., batches b16 on) are kept out of
    # the files that were made before it, which stay line for line as they were.
    second = lambda row: row["id"][0] in "uvw" or (row["id"].startswith("x-b") and int(row["id"][3:5]) > 15)  # noqa: E731
    everything, rows = rows, [row for row in rows if not second(row)]
    sets = [("closed", rows), ("spans", rows)]
    if "--typos" in sys.argv:
        trng = random.Random(SEED + 1)
        more = [t for row in rows if row["form"] is not None for which in ("words", "names") if (t := with_typos(row, which, trng))]
        print(f"{len(more)} questions with typing errors added")
        sets += [("closed-typos", rows + more), ("spans-typos", rows + more)]
    # Each file is shuffled with the same generator in turn, so a new one goes last:
    # the files before it then come out as they always have.
    if "--bare" in sys.argv:
        sets += [("closed-bare", rows)]
    if "--more" in sys.argv:
        # Two batches of the second draw are never trained on: train/fresh.py makes a
        # benchmark of them that no model and no rule has seen. The late batches are
        # left out too (see LATE above).
        kept_back = set()
        for batch in FRESH + LATE:
            with open(os.path.join(HERE, "batches", f"{batch}.jsonl"), encoding="utf-8") as f:
                kept_back |= {json.loads(line)["id"] for line in f}
        added = [row for row in everything if row["form"] not in kept_back and row["id"][2:5] not in FRESH + LATE]
        # Named for how many batches of the second draw are in it: closed-p8 has eight.
        batches = len({row["id"][2:5] for row in added if row["id"].startswith("x-b") and int(row["id"][3:5]) > 15})
        sets += [(f"closed-p{batches}", added)]
        if "--typos" in sys.argv:
            # Its own generator, so the typing-error copies made above stay as they were.
            trng = random.Random(SEED + 2)
            sets += [(f"closed-p{batches}-typos", added + [t for row in added if row["form"] is not None
                                                           for which in ("words", "names") if (t := with_typos(row, which, trng))])]
    for variant, rows in sets:
        closed = variant.startswith("closed")
        offered = tools(closed)
        examples, meta = [], []
        for row in rows:
            if row["form"] is None:
                answers, reasoning, form = [], WHY[row["why"]], None
            else:
                form = forms[row["form"]]
                answers, reasoning = call_for(form, row["q"], row["spans"], closed)
            examples.append({"query": row["q"], "tools": offered, "answers": answers, "reasoning": "-" if variant.endswith("-bare") else reasoning})
            meta.append({"id": row["id"], "family": row["family"], "style": row["style"], "q": row["q"], "answers": answers,
                         "gold": form["gold"] if form else None, "tools": form["tools"] if form else [], "form": form["form"] if form else None})
        for a in about:
            examples.append({"query": a["q"], "tools": offered, "answers": a["answers"], "reasoning": "-" if variant.endswith("-bare") else a["reasoning"]})
            meta.append({"id": a["id"], "family": a["family"], "style": a["style"], "q": a["q"], "answers": a["answers"], "gold": None, "tools": []})
        order = list(range(len(examples)))
        rng.shuffle(order)
        for name, items in ((f"{variant}.jsonl", examples), (f"{variant}.meta.jsonl", meta)):
            with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
                f.write("".join(json.dumps(items[i], ensure_ascii=False) + "\n" for i in order))
        with open(os.path.join(OUT, f"{variant}.tools.json"), "w", encoding="utf-8") as f:
            json.dump(offered, f, indent=1)
        calls = sum(1 for e in examples if e["answers"])
        print(f"{variant}: {len(examples)} examples, {calls} with a call, {len(examples) - calls} with none")


if __name__ == "__main__":
    main()
