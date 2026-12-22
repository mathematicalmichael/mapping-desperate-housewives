#!/bin/sh
# Score every model again from its kept answers, with the rules as they are in this checkout.
# The unseen questions are train/out/fresh.second10.jsonl (python3 train/fresh.py second10) and the kept-back
# ones train/out/fresh.kept.jsonl (python3 train/fresh.py kept); a set whose file is not there is left out.
cd "$(dirname "$0")/../.."
mkdir -p train/out/rescored
bun train/helpers/keys.ts > /dev/null   # what it says of a model file that has changed is shown
python3 -c "
import json
for k, v in json.load(open('train/out/answers.json')).items(): print(k, v)" | while read name file; do
  bun train/bench.ts --answers "$file" > "train/out/rescored/bench.$name.dev.txt" 2>&1 || echo "no dev answers for $name"
  # the answers on the unseen questions may be under another key: the file the unseen-set job names
  u=$(grep -ho "train/out/cache/[a-z0-9]*\.json" "train/out/bench.$name.fresh-second10.txt" 2>/dev/null | tail -1); u=${u:-$file}
  if bun train/bench.ts --answers "$u" --questions train/out/fresh.second10.jsonl > "train/out/rescored/bench.$name.unseen.dev.tmp" 2>/dev/null; then mv "train/out/rescored/bench.$name.unseen.dev.tmp" "train/out/rescored/bench.$name.unseen.dev.txt"; else rm -f "train/out/rescored/bench.$name.unseen.dev.tmp"; fi
  for k in "$file" "$u"; do
    if bun train/bench.ts --answers "$k" --questions train/out/fresh.kept.jsonl > "train/out/rescored/bench.$name.kept.dev.tmp" 2>/dev/null; then mv "train/out/rescored/bench.$name.kept.dev.tmp" "train/out/rescored/bench.$name.kept.dev.txt"; break; else rm -f "train/out/rescored/bench.$name.kept.dev.tmp"; fi
  done
  for set in typos-words typos-names; do
    if bun train/bench.ts --answers "$file" --questions "eval/questions.$set.jsonl" > "train/out/rescored/bench.$name.$set.dev.tmp" 2>/dev/null; then mv "train/out/rescored/bench.$name.$set.dev.tmp" "train/out/rescored/bench.$name.$set.dev.txt"; else rm -f "train/out/rescored/bench.$name.$set.dev.tmp"; fi
  done
done
python3 train/table.py --bench train/out/rescored
