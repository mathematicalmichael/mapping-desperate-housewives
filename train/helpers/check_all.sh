#!/bin/sh
# For every model with answers on a set, the model as fallback and as a check on the rules.
# usage: check_all.sh second10|kept   (model names from train/out/bench.NAME.fresh-second10.txt or fresh-kept.txt,
# which fresh_score.sh writes; the questions from train/out/fresh.$1.jsonl, which python3 train/fresh.py $1 writes)
cd "$(dirname "$0")/../.."
set_=${1:-second10}
for f in train/out/bench.*.fresh-$set_.txt; do
  name=$(basename "$f" .fresh-$set_.txt | sed 's/^bench\.//')
  u=$(grep -ho "train/out/cache/[a-z0-9]*\.json" "$f" | tail -1)
  [ -n "$u" ] || continue
  echo "== $name"
  bun train/combine.ts --model A=$u --questions train/out/fresh.$set_.jsonl 2>&1 | grep -E "^A: |^R then A|wrongly silent|as a check"
done
echo CHECKALL_DONE_$(date +%s)
