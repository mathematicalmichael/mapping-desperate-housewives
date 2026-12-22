"""Which lines of a training file the trainer holds back, for train/fit.ts.

    train/cactus.sh --python train/heldout.py closed-typos   # writes train/out/heldout.closed-typos.json

The trainer (train/finetune.py, like `cactus finetune`) shuffles the examples with numpy's
default_rng(seed) and holds back the first 5% for validation. This draws the same shuffle
with the trainer's defaults, --seed 0 and --val-split 0.05, which are written here a second
time and not read from it: for a model trained with another seed or share the groups this
names are not the ones it held back. It names two groups of 380 lines of train/out/VARIANT.jsonl: "held", from the ones held
back, and "seen", from the ones trained on.
"""
import json
import os
import sys

import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
variant, seed, share, size = sys.argv[1], 0, 0.05, 380
with open(os.path.join(OUT, f"{variant}.jsonl"), encoding="utf-8") as f:
    n = sum(1 for line in f if line.strip())
order = np.random.default_rng(seed).permutation(n)
held = int(n * share)
with open(os.path.join(OUT, f"heldout.{variant}.json"), "w", encoding="utf-8") as f:
    json.dump({"held": order[:min(size, held)].tolist(), "seen": order[held:held + size].tolist()}, f)
print(f"{variant}: {n} examples, {held} held back; groups of {min(size, held)} and {size}")
