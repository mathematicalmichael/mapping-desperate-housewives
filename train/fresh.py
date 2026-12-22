"""Written training questions as a benchmark file: questions nothing was fitted to.

    python3 train/fresh.py first            # train/out/fresh.first.jsonl: the first draw (b01-b15)
    python3 train/fresh.py second           # train/out/fresh.second.jsonl: the second draw, every
                                            # batch from b16 on that the checker passes
    python3 train/fresh.py second b29 b30   # only those batches
    python3 train/fresh.py kept             # train/out/fresh.kept.jsonl: b16 and b17, which no
                                            # training file holds
    python3 train/fresh.py late             # train/out/fresh.late.jsonl: b21 to b23, written
                                            # after the last training file was made
    python3 train/fresh.py second10         # train/out/fresh.second10.jsonl: the "unseen" set of
                                            # the tuning study, 3,996 questions: the batches of the
                                            # second draw that were finished when it was first
                                            # scored (b16 to b20, b24 to b28, b30)

The rules were written against the dev split of the evaluation set, and score higher on
it than on the test split. The training questions were written from forms drawn apart
from the evaluation set, by the same brief, and each form carries its worked-out answer,
so they can be scored the same way (train/bench.ts --questions FILE). The rules have
never been fitted to them. A model has, to the ones it was trained on: a model is only
fairly scored on batches it never saw. Families the evaluation set does not have (kin,
yesno, topic) and the questions with no lookup are left out.
"""
import glob
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
FAMILIES = {"hop", "chain2", "chain3", "count", "compare", "common", "pair", "rank", "none", "grouplist", "characters", "relationships"}


def main():
    which = sys.argv[1]
    only = sys.argv[2:]
    name = which
    if which in ("kept", "late", "second10"):
        # kept, late: the same batch names as train/render.py leaves out of every training file.
        which, only = "second", {"kept": ["b16", "b17"], "late": ["b21", "b22", "b23"],
                                 "second10": ["b16", "b17", "b18", "b19", "b20", "b24", "b25", "b26", "b27", "b28", "b30"]}[which]
    with open(os.path.join(HERE, "forms.jsonl"), encoding="utf-8") as f:
        forms = {form["id"]: form for form in map(json.loads, f)}
    parts = {}
    for path in glob.glob(os.path.join(HERE, "phrasings", "b[0-9][0-9]*.jsonl")):
        m = re.fullmatch(r"(b\d\d)(?:-(\d+))?\.jsonl", os.path.basename(path))
        if m and (int(m.group(1)[1:]) > 15) == (which == "second") and (not only or m.group(1) in only):
            parts.setdefault(m.group(1), []).append((int(m.group(2) or 0), path))
    out, used = [], []
    for batch in sorted(parts):
        if subprocess.run([sys.executable, os.path.join(HERE, "assemble.py"), "--batch", batch], capture_output=True).returncode:
            continue  # not finished, or the checker still lists problems
        used.append(batch)
        for _, path in sorted(parts[batch]):
            with open(path, encoding="utf-8") as f:
                for line in f:
                    if not line.strip():
                        continue
                    row = json.loads(line)
                    form = forms.get(row.get("form"))
                    if not form or form["family"] not in FAMILIES:
                        continue
                    out.append({"id": f"{form['id']}/{row['style']}", "form": form["id"], "family": form["family"], "split": "dev",
                                "style": row["style"], "q": row["q"], "gold": form["gold"], "tools": form["tools"], "asks": form["form"],
                                "batch": batch})
    path = os.path.join(HERE, "out", f"fresh.{name}.jsonl")
    with open(path, "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in out))
    print(f"{len(out)} questions from {len(used)} finished batch(es) ({', '.join(used) or 'none'}) in train/out/fresh.{name}.jsonl")


if __name__ == "__main__":
    main()
