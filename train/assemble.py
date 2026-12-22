"""Check the written training questions and join them to their forms.

    python3 train/assemble.py               # check every batch, write train/questions.jsonl
    python3 train/assemble.py --finished    # the same, leaving out batches of the second draw
                                            # (b16 on) that are not finished yet
    python3 train/assemble.py --batch b03   # check one batch, write nothing
    python3 train/assemble.py --check       # check every batch, write nothing
    python3 train/assemble.py --all         # list every problem, not the first 60

Nothing is written while there is a problem; the exit status is 1 then.

A problem is a line that cannot be trained on as it stands: a style missing, a
marked span that is not in its question, a question that names its own answer,
or one that is also a question of the evaluation set.
"""
import difflib
import glob
import subprocess
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
STYLES = ["plain", "chatty", "terse", "reworded", "casual-names", "free"]
NO_LOOKUP = {"off-topic": 8, "not-in-graph": 10, "no-question": 6}
# The batches written after the last training file was made (see LATE in train/render.py,
# which keeps them out of every training file).
LATE = ("b21", "b22", "b23")


def words(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def flat(text):
    return " ".join(words(text))


def load(path):
    with open(path, encoding="utf-8") as f:
        rows = []
        for n, line in enumerate(f, 1):
            if not line.strip():
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError as e:
                rows.append({"_bad": f"line {n} is not JSON: {e.msg}"})
        return rows


def span_problems(form, row):
    """What is wrong with the spans of one question."""
    q, spans, mark = row.get("q", ""), row.get("spans"), form["mark"]
    if not isinstance(spans, dict):
        return ["no spans"]
    found = []
    extra = set(spans) - set(mark)
    missing = set(mark) - set(spans)
    if extra or missing:
        found.append(f"spans should be {sorted(mark)}, not {sorted(spans)}")
    for part, want in mark.items():
        got = spans.get(part)
        if got is None:
            continue
        if part in ("people", "steps"):
            if not isinstance(got, list) or len(got) != want:
                found.append(f"{part}: {want} wanted")
                continue
            values = got
        else:
            values = [got]
        for v in values:
            if not isinstance(v, str) or not v.strip():
                found.append(f"{part}: empty")
            elif v not in q:
                found.append(f"{part}: {v!r} is not in the question")
            elif v != v.strip() or re.search(r"['’]s$", v):
                found.append(f"{part}: {v!r} should have no possessive ending or outer spaces")
    # A name span should look like the character the form means, in the form's order.
    people = spans.get("people")
    ids = list(form["names"])
    if isinstance(people, list) and len(people) == len(ids):
        for span, cid in zip(people, ids):
            known = [form["names"][cid]["name"], *form["names"][cid]["aliases"]]
            parts = {w for name in known for w in words(name)} | {flat(name) for name in known}
            close = max((difflib.SequenceMatcher(None, w, p).ratio() for w in [flat(span), *words(span)] for p in parts), default=0)
            if close < 0.6:
                found.append(f"people: {span!r} does not look like {known[0]} (the order is the form's)")
    return found


def leak(form, q, common):
    """A name of the answer that the question says, unless the form mentions that character."""
    gold = form["gold"]
    if "names" not in gold:
        return None
    said = set(words(q))
    allowed = {w for n in form["names"].values() for name in [n["name"], *n["aliases"]] for w in words(name)}
    for cid, name in zip(gold["ids"], gold["names"]):
        if cid in form["names"]:
            continue
        for w in words(name):
            if len(w) >= 4 and w in said and w not in allowed and w not in common:
                return w
    return None


def main():
    only = sys.argv[sys.argv.index("--batch") + 1] if "--batch" in sys.argv else None
    forms = {f["id"]: f for f in load(os.path.join(HERE, "forms.jsonl"))}
    with open(os.path.join(ROOT, "data", "schema.json"), encoding="utf-8") as f:
        schema = json.load(f)
    common = set(schema["names"]["common_words"].split()) | {w for g in schema["groups"].values() for w in g.split()}
    held = {flat(r["q"]) for r in load(os.path.join(ROOT, "eval", "questions.jsonl"))}
    # The second test set, once it is written, and any second wording of it (questions.by-*.jsonl).
    for second in glob.glob(os.path.join(ROOT, "eval", "test2", "questions*.jsonl")):
        held |= {flat(r["q"]) for r in load(second)}
    with open(os.path.join(ROOT, "data", "graph.json"), encoding="utf-8") as f:
        cast = json.load(f)["characters"]
    # Every way a character is named: the name, the other names, the first name.
    called = {flat(n) for c in cast for n in [c["name"], *c.get("aliases", []), c["name"].split()[0]]}
    # Not a form of address on its own ("Detective", "Father"), and not an ordinary word.
    common |= set(schema["names"]["titles"].split())
    called = {n for n in called if len(n) >= 4 and n not in common}

    problems, out, seen, dropped = [], [], {}, 0
    # A batch may be written in parts: b03.jsonl, or b03-1.jsonl, b03-2.jsonl, ... read in order.
    parts = {}
    # nNN.jsonl is a file of questions with no lookup only, written to bring them to about
    # one in eight of the whole: it has no forms and may hold any number.
    for path in glob.glob(os.path.join(HERE, "phrasings", "[bn][0-9][0-9]*.jsonl")):
        m = re.fullmatch(r"([bn]\d\d)(?:-(\d+))?\.jsonl", os.path.basename(path))
        if m:
            parts.setdefault(m.group(1), []).append((int(m.group(2) or 0), path))
    if only:
        parts = {b: p for b, p in parts.items() if b == only}
        if not parts:
            sys.exit(f"nothing is written for {only} yet under train/phrasings/")
    # The second draw (b16 on) goes after everything written for the first, so the lines
    # of train/questions.jsonl that were there before it stay where they were. The three
    # late batches go last of all, for the same reason: they were written last. A question
    # with no lookup that one of them shares with an earlier-written batch is then kept
    # in that batch, as it was before they joined.
    paths = sorted(parts, key=lambda b: (b[0] == "b" and int(b[1:]) > 15, b in LATE, b))
    if "--finished" in sys.argv:
        # Leave out the batches of the second draw that are still being written.
        second = [b for b in paths if b[0] == "b" and int(b[1:]) > 15]
        unfinished = [b for b in second if subprocess.run([sys.executable, __file__, "--batch", b], capture_output=True).returncode]
        paths = [b for b in paths if b not in unfinished]
        print(f"left out, not finished: {', '.join(unfinished) or 'none'}")
    for batch in paths:
        extra = batch.startswith("n")
        mine = [] if extra else [f["id"] for f in load(os.path.join(HERE, "batches", f"{batch}.jsonl"))]
        styles = {fid: set() for fid in mine}
        none = {why: 0 for why in NO_LOOKUP}
        for row in [row for _, path in sorted(parts[batch]) for row in load(path)]:
            if "_bad" in row:
                problems.append(f"{batch}: {row['_bad']}")
                continue
            q = row.get("q", "")
            where = f"{batch} {row.get('form') or 'no lookup'} {row.get('style', '?')}"
            if not isinstance(q, str) or not q.strip():
                problems.append(f"{where}: no question")
                continue
            key = flat(q)
            # Writers working apart think of the same small talk ("thanks, that's all"):
            # between batches a question with no lookup is kept once, and counted for both.
            repeat = key in seen and row.get("form") is None and not seen[key].startswith(batch + " ") and "no lookup" in seen[key]
            if key in seen and not repeat:
                problems.append(f"{where}: the same question as {seen[key]}")
            seen.setdefault(key, where)
            if key in held:
                problems.append(f"{where}: this is a question of the evaluation set")
            if row.get("form") is None:
                why = row.get("why")
                if why not in NO_LOOKUP:
                    problems.append(f"{where}: why must be one of {', '.join(NO_LOOKUP)}")
                    continue
                none[why] += 1
                if repeat:
                    dropped += 1
                    continue
                out.append({"id": f"x-{batch}-{sum(none.values()):02d}", "form": None, "family": "none", "style": "none", "why": why, "q": q})
                continue
            fid, style = row["form"], row.get("style")
            if fid not in styles:
                problems.append(f"{where}: not a form of this batch")
                continue
            if style not in STYLES or style in styles[fid]:
                problems.append(f"{where}: each form takes one question in each of {', '.join(STYLES)}")
                continue
            styles[fid].add(style)
            form = forms[fid]
            for p in span_problems(form, row):
                problems.append(f"{where}: {p}")
            name = leak(form, q, common)
            if name:
                problems.append(f"{where}: names the answer: {name}")
            if form["family"] == "topic":
                named = sorted(n for n in called if f" {n} " in f" {key} ")
                if named:
                    problems.append(f"{where}: a topic question names no character, and this one says {named[0]!r}")
            out.append({"id": f"{fid}/{style}", "form": fid, "family": form["family"], "style": style, "q": q, "spans": row.get("spans")})
        for fid in mine:
            lacking = [s for s in STYLES if s not in styles[fid]]
            if lacking:
                problems.append(f"{batch} {fid}: no question yet in {', '.join(lacking)}")
        for why, want in NO_LOOKUP.items():
            if none[why] != want and not extra:
                problems.append(f"{batch}: {none[why]} questions with no lookup of the sort {why}, {want} wanted")

    shown = problems if only or "--all" in sys.argv else problems[:60]
    for p in shown:
        print(p)
    if len(problems) > len(shown):
        print(f"... and {len(problems) - len(shown)} more")
    print(f"{len(paths)} batch(es), {len(out)} questions, {len(problems)} problems" + (f" ({dropped} questions with no lookup were in an earlier batch too, and are kept once)" if dropped else ""))
    if only or "--check" in sys.argv:
        sys.exit(1 if problems else 0)
    if problems:
        sys.exit(1)
    with open(os.path.join(HERE, "questions.jsonl"), "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in out))
    print("wrote train/questions.jsonl")


if __name__ == "__main__":
    main()
