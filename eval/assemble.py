"""Check the written questions and join them to their forms.

    python3 eval/assemble.py            # check eval/phrasings/*.jsonl, write eval/questions.jsonl
                                        # (nothing is written while there is a problem)
    python3 eval/assemble.py --check    # check only; exit 1 on any problem
    python3 eval/assemble.py --set test2 [--check]    # the same for the second test set, eval/test2/
    python3 eval/assemble.py --set test2 --by sonnet  # a second wording of the same forms by other
                                                      # writers: eval/test2/phrasings/by-sonnet/*.jsonl
                                                      # into eval/test2/questions.by-sonnet.jsonl

Every form gets its template as one question (style "template") and one question in each of
the written styles. A question takes its split, family and gold answer from its form.
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STYLES = ["plain", "chatty", "terse", "reworded", "casual-names"]


def load(path):
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def problems(forms, written):
    """What is wrong with the written questions, as (form id, style, what) tuples."""
    by_id = {f["id"]: f for f in forms}
    found = []
    seen = {}
    for w in written:
        fid, style, q = w.get("form"), w.get("style"), (w.get("q") or "").strip()
        if fid not in by_id:
            found.append((fid, style, "no such form"))
            continue
        if style not in STYLES:
            found.append((fid, style, "no such style"))
            continue
        if (fid, style) in seen:
            found.append((fid, style, "written twice"))
        seen[(fid, style)] = q
        if len(q) < 8:
            found.append((fid, style, "empty or too short"))
        form = by_id[fid]
        # The answer must not be in the question. A name the form itself mentions is allowed.
        mentioned = " ".join([n["name"] for n in form["names"].values()] + [a for n in form["names"].values() for a in n["aliases"]]).lower()
        for name in form["gold"].get("names", []):
            for part in [name] + [p for p in name.split() if len(p) > 3]:
                if re.search(rf"\b{re.escape(part.lower())}\b", q.lower()) and part.lower() not in mentioned:
                    found.append((fid, style, f"names the answer: {part}"))
                    break
    for f in forms:
        for style in STYLES:
            if (f["id"], style) not in seen:
                found.append((f["id"], style, "missing"))
    by_q = {}
    for (fid, style), q in seen.items():
        by_q.setdefault(flat(q), []).append(f"{fid}/{style}")
    for q, where in by_q.items():
        if len({w.split("/")[0] for w in where}) > 1:
            found.append((where[0], "", f"same question as {', '.join(where[1:])}"))
    return found, seen


def flat(q):
    """A question with its case, punctuation and spacing taken away, for telling two apart."""
    return " ".join(re.findall(r"[a-z0-9]+", q.lower()))


def asked_before(here):
    """For a later set: every question of the first set and of the training set, flattened."""
    if here == HERE:
        return {}
    earlier = {}
    for path in (os.path.join(HERE, "questions.jsonl"), os.path.join(HERE, "..", "train", "questions.jsonl")):
        for row in load(path):
            earlier.setdefault(flat(row["q"]), os.path.relpath(path, os.path.join(HERE, "..")))
    return earlier


def main():
    here = os.path.join(HERE, sys.argv[sys.argv.index("--set") + 1]) if "--set" in sys.argv else HERE
    forms = load(os.path.join(here, "forms.jsonl"))
    by = sys.argv[sys.argv.index("--by") + 1] if "--by" in sys.argv else None
    phrasings = os.path.join(here, "phrasings", f"by-{by}") if by else os.path.join(here, "phrasings")
    written = [w for path in sorted(glob.glob(os.path.join(phrasings, "*.jsonl"))) for w in load(path)]
    # A second reader went through every question against its form and wrote down the ones
    # that could be read as asking something else, each with a corrected wording
    # (phrasings/reviews/). The correction replaces the question unless the review line
    # says "accept": false.
    fixes = {(r["form"], r["style"]): r["fix"] for path in sorted(glob.glob(os.path.join(phrasings, "reviews", "*.jsonl")))
             for r in load(path) if r.get("fix") and r.get("accept", True)}
    for w in written:
        w["q"] = fixes.get((w.get("form"), w.get("style")), w.get("q"))
    print(f"{len(fixes)} questions replaced by a reviewer's correction")
    found, seen = problems(forms, written)
    earlier = asked_before(here)
    found += [(fid, style, f"a question of {earlier[flat(q)]}") for (fid, style), q in seen.items() if flat(q) in earlier]
    for fid, style, what in found[:60]:
        print(f"{fid} {style}: {what}")
    if len(found) > 60:
        print(f"... and {len(found) - 60} more")
    print(f"{len(forms)} forms, {len(seen)} written questions, {len(found)} problems")
    if by and os.path.exists(os.path.join(here, "questions.jsonl")):
        # Two writers given the same form may hit on the same words. That is no fault, but
        # it is said, since such a question is not a second wording.
        first = {(r["form"], r["style"]): flat(r["q"]) for r in load(os.path.join(here, "questions.jsonl"))}
        same = sum(flat(q) == first.get(key) for key, q in seen.items())
        anywhere = sum(flat(q) in set(first.values()) for q in seen.values())
        print(f"{same} are word for word the set's own question for that form and style; {anywhere} are word for word some question of the set")
    if "--check" in sys.argv:
        sys.exit(1 if found else 0)
    if found:
        # A file with known problems is not written: what is on disk stays the last good one.
        print("nothing written")
        sys.exit(1)
    out = os.path.join(here, f"questions.by-{by}.jsonl" if by else "questions.jsonl")
    with open(out, "w", encoding="utf-8") as f:
        for form in forms:
            for style in ["template"] + STYLES:
                q = form["template"] if style == "template" else seen.get((form["id"], style))
                if not q:
                    continue
                row = {"id": f"{form['id']}/{style}", "form": form["id"], "family": form["family"], "split": form["split"],
                       "style": style, "q": q, "gold": form["gold"], "tools": form["tools"], "asks": form["form"]}
                if "apart" in form:
                    row["apart"] = form["apart"]
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
