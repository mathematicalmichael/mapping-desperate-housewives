#!/bin/sh
# Named models on a file of written training questions scored like the evaluation set:
#   SET=first|second|second10|kept|late train/helpers/fresh_score.sh NAME...   (train/out/fresh.$SET.jsonl,
#   which `python3 train/fresh.py $SET` writes; with no SET, second)
# Builds NAME.cact from the adapter if it is not there. Scores are written to train/out/bench.NAME.fresh-$SET.txt.
set -e
cd "$(dirname "$0")/../.."
export PATH="$HOME/.bun/bin:$PATH"
jobs=$(($(nproc) > 1 ? $(nproc) - 1 : 1))
out=train/out
set_=${SET:-second}
for name in "$@"; do
  variant=closed
  for v in $(ls $out/*.tools.json | xargs -n1 basename | sed 's/\.tools\.json$//' | grep -v swap | awk '{print length, $0}' | sort -n | cut -d' ' -f2); do
    case "$name" in *$v*) variant=$v ;; esac
  done
  [ -f "$out/$name.cact" ] || train/cactus.sh build --lora "$out/$name.safetensors" --out "$out/$name.cact" 2>&1 | grep -E "wrote|rror" || true
  echo "== $name ($variant) $(date -u +%H:%M:%S)"
  bun train/bench.ts --weights "$out/$name.cact" --tools "$out/$variant.tools.json" --jobs "$jobs" --questions "$out/fresh.$set_.jsonl" > "$out/bench.$name.fresh-$set_.txt" 2>&1 || echo "bench failed"
  grep -E "^== |written \(five|both answer|kept in" "$out/bench.$name.fresh-$set_.txt" || true
done
echo "done $(date -u +%H:%M:%S)"
