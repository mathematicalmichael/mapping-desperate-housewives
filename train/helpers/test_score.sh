#!/bin/sh
# The held-out test split for named models: totals only. Run rarely, for recipes chosen on dev.
set -e
cd "$(dirname "$0")/../.."
export PATH="$HOME/.bun/bin:$PATH"
jobs=$(($(nproc) > 1 ? $(nproc) - 1 : 1))
out=train/out
for name in "$@"; do
  variant=closed
  for v in $(ls $out/*.tools.json | xargs -n1 basename | sed 's/\.tools\.json$//' | grep -v swap | awk '{print length, $0}' | sort -n | cut -d' ' -f2); do
    case "$name" in *$v*) variant=$v ;; esac
  done
  [ -f "$out/$name.cact" ] || train/cactus.sh build --lora "$out/$name.safetensors" --out "$out/$name.cact" 2>&1 | grep -E "wrote|rror" || true
  echo "== $name ($variant) $(date -u +%H:%M:%S)"
  bun train/bench.ts --weights "$out/$name.cact" --tools "$out/$variant.tools.json" --split test --jobs "$jobs" > "$out/bench.$name.test.txt" 2>&1 || echo "bench failed"
  grep -E "^== |written \(five|both answer" "$out/bench.$name.test.txt" || true
  for set in typos-words typos-names; do
    bun train/bench.ts --weights "$out/$name.cact" --tools "$out/$variant.tools.json" --split test --jobs "$jobs" --questions "eval/questions.$set.jsonl" > "$out/bench.$name.$set.test.txt" 2>&1 || echo "bench on $set failed"
    echo "-- $set"; grep -E "^== |written \(five" "$out/bench.$name.$set.test.txt" || true
  done
done
echo "done $(date -u +%H:%M:%S)"
