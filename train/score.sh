#!/bin/sh
# Score tuned models: does each write the calls it was taught (train/fit.ts), and how do
# its answers compare with the rules' on the dev questions (train/bench.ts).
#
#   train/score.sh NAME [NAME...]      for train/out/NAME.cact, or NAME.safetensors
#
# A model is scored with the tools of the training file its name carries (the longest of
# spans, closed-typos, closed-n50, ...), and with the closed one's if it carries none. An adapter with no model file beside it is built first. Writes
# train/out/fit.NAME.txt, train/out/bench.NAME.dev.txt and the same for the dev questions
# with typing errors (bench.NAME.typos-words.dev.txt, .typos-names.), and keeps the answers
# in train/out/cache/. If train/out/fresh.kept.jsonl is there (python3 train/fresh.py kept:
# the written questions kept out of every training file) it is scored too, into
# bench.NAME.kept.dev.txt. No GPU is needed; on a machine with many cores, as a job:
#   lightning job run --machine CPU_X_16 --reuse-snapshot=false score-1 \
#     "cd mapping-desperate-housewives && ./train/score.sh closed-e12 closed-e12-r64"
# ONLY=swap runs just the fit on the name-swapped copies. The test split is never scored here.
set -e
cd "$(dirname "$0")/.."
export PATH="$HOME/.bun/bin:$PATH"
jobs=${JOBS:-$(($(nproc) > 1 ? $(nproc) - 1 : 1))}
out=train/out
for name in "$@"; do
  variant=closed
  for v in $(ls $out/*.tools.json | xargs -n1 basename | sed 's/\.tools\.json$//' | awk '{print length, $0}' | sort -n | cut -d' ' -f2); do
    case "$name" in *$v*) variant=$v ;; esac
  done
  if [ ! -f "$out/$name.cact" ]; then
    train/cactus.sh build --lora "$out/$name.safetensors" --out "$out/$name.cact" 2>&1 | grep -E "wrote|rror" || true
  fi
  echo "== $name ($variant labelling, $jobs processes) $(date -u +%H:%M:%S)"
  # The same questions with invented names in place of the show's (train/swap.py), if written.
  if [ -f "$out/$variant-swap.meta.jsonl" ]; then
    bun train/fit.ts --weights "$out/$name.cact" --variant "$variant-swap" --jobs "$jobs" > "$out/fit.$name.swap.txt" 2>&1 || echo "fit on swapped names failed for $name"
    echo "-- names swapped"; grep -E "^== |exactly" "$out/fit.$name.swap.txt" || true
  fi
  [ "$ONLY" = swap ] && continue
  bun train/fit.ts --weights "$out/$name.cact" --variant "$variant" --jobs "$jobs" > "$out/fit.$name.txt" 2>&1 || echo "fit failed for $name"
  grep -E "^== |exactly" "$out/fit.$name.txt" || true
  bun train/bench.ts --weights "$out/$name.cact" --tools "$out/$variant.tools.json" --split dev --jobs "$jobs" > "$out/bench.$name.dev.txt" 2>&1 || echo "bench failed for $name"
  grep -E "^== |written \(five|both answer" "$out/bench.$name.dev.txt" || true
  # Two batches of written questions that are kept out of every training file (train/fresh.py).
  if [ -f "$out/fresh.kept.jsonl" ]; then
    bun train/bench.ts --weights "$out/$name.cact" --tools "$out/$variant.tools.json" --jobs "$jobs" --questions "$out/fresh.kept.jsonl" > "$out/bench.$name.kept.dev.txt" 2>&1 || echo "bench on the kept-back questions failed for $name"
    echo "-- kept back"; grep -E "^== |written \(five" "$out/bench.$name.kept.dev.txt" || true
  fi
  for set in typos-words typos-names; do
    bun train/bench.ts --weights "$out/$name.cact" --tools "$out/$variant.tools.json" --split dev --jobs "$jobs" --questions "eval/questions.$set.jsonl" > "$out/bench.$name.$set.dev.txt" 2>&1 || echo "bench on $set failed for $name"
    echo "-- $set"; grep -E "^== |written \(five" "$out/bench.$name.$set.dev.txt" || true
  done
done
echo "done $(date -u +%H:%M:%S)"
