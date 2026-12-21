"""A part of a training file, to see how the result grows with the number of examples.

    python3 train/subset.py closed 50     # writes train/out/closed-n50.jsonl, .meta.jsonl, .tools.json

Takes the first PERCENT of the file's lines. render.py has already shuffled them, so that
is a random part, and a smaller part is contained in a larger one.
"""
import os
import shutil
import sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
variant, percent = sys.argv[1], int(sys.argv[2])
name = f"{variant}-n{percent}"
for ext in ("jsonl", "meta.jsonl"):
    with open(os.path.join(OUT, f"{variant}.{ext}"), encoding="utf-8") as f:
        lines = f.readlines()
    keep = lines[:len(lines) * percent // 100]
    with open(os.path.join(OUT, f"{name}.{ext}"), "w", encoding="utf-8") as f:
        f.writelines(keep)
shutil.copy(os.path.join(OUT, f"{variant}.tools.json"), os.path.join(OUT, f"{name}.tools.json"))
print(f"{name}: {len(keep)} of {len(lines)} examples")
