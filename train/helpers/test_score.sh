#!/bin/sh
# The held-out test split for named models: totals only. Run rarely, for recipes chosen on dev.
#   train/helpers/test_score.sh NAME ...            train/out/NAME.cact on the test split
#   train/helpers/test_score.sh shipped             the model in web/model/
#   SET=test2 train/helpers/test_score.sh shipped   on the second test set (eval/test2/) and
#                                                   its parts; write the run into the log
#                                                   table of eval/test2/README.md
set -e
cd "$(dirname "$0")/../.."
export PATH="$HOME/.bun/bin:$PATH"
jobs=$(($(nproc) > 1 ? $(nproc) - 1 : 1))
out=train/out
mkdir -p "$out"
dir=eval; tag=test
if [ "$SET" = test2 ]; then dir=eval/test2; tag=test2; fi
for name in "$@"; do
  if [ "$name" = shipped ]; then
    weights=web/model/needle3-housewives.cact; tools=web/model/tools.json; variant="web/model"
  else
    variant=closed
    for v in $(ls $out/*.tools.json | xargs -n1 basename | sed 's/\.tools\.json$//' | grep -v swap | awk '{print length, $0}' | sort -n | cut -d' ' -f2); do
      case "$name" in *$v*) variant=$v ;; esac
    done
    weights=$out/$name.cact; tools=$out/$variant.tools.json
    [ -f "$weights" ] || train/cactus.sh build --lora "$out/$name.safetensors" --out "$weights" 2>&1 | grep -E "wrote|rror" || true
  fi
  echo "== $name ($variant) $(date -u +%H:%M:%S)"
  bun train/bench.ts --weights "$weights" --tools "$tools" --split test --jobs "$jobs" --questions "$dir/questions.jsonl" > "$out/bench.$name.$tag.txt" 2>&1 || echo "bench failed"
  grep -E "^== |written \(five|both answer" "$out/bench.$name.$tag.txt" || true
  for set in typos-words typos-names; do
    bun train/bench.ts --weights "$weights" --tools "$tools" --split test --jobs "$jobs" --questions "$dir/questions.$set.jsonl" > "$out/bench.$name.$set.$tag.txt" 2>&1 || echo "bench on $set failed"
    echo "-- $set"; grep -E "^== |written \(five" "$out/bench.$name.$set.$tag.txt" || true
  done
  if [ "$SET" = test2 ]; then
    # The parts (eval/test2/part.py): the model's answers are kept from the run above,
    # so these only score.
    for part in eval/test2/parts/*.jsonl; do
      p=$(basename "$part" .jsonl)
      bun train/bench.ts --weights "$weights" --tools "$tools" --split test --jobs "$jobs" --questions "$part" > "$out/bench.$name.part-$p.txt" 2>&1 || echo "bench on $p failed"
      echo "-- $p"; grep -E "^== |written \(five" "$out/bench.$name.part-$p.txt" || true
    done
    # The same forms worded again by other writers (eval/assemble.py --set test2 --by NAME).
    for extra in eval/test2/questions.by-*.jsonl; do
      [ -f "$extra" ] || continue
      p=$(basename "$extra" .jsonl | sed 's/^questions\.//')
      bun train/bench.ts --weights "$weights" --tools "$tools" --split test --jobs "$jobs" --questions "$extra" > "$out/bench.$name.$tag.$p.txt" 2>&1 || echo "bench on $p failed"
      echo "-- $p"; grep -E "^== |written \(five" "$out/bench.$name.$tag.$p.txt" || true
    done
  fi
done
echo "done $(date -u +%H:%M:%S)"
