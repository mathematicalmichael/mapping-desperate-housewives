#!/bin/sh
# Copy what the jobs have written so far into train/out (adapters, logs, scores, cached answers).
# Then, to save disk: every model file train/out/NAME.cact whose answers are kept (train/out/answers.json)
# is DELETED, but for closed-e3-l40s*. The adapter NAME.safetensors stays, and train/score.sh builds the model
# file from it again when it is wanted.
cd "$(dirname "$0")/../.."
for d in /teamspace/jobs/*/mapping-desperate-housewives/train/out; do
  for f in "$d"/*.safetensors "$d"/*.log "$d"/fit.*.txt "$d"/bench.*.dev.txt "$d"/bench.*.fresh-*.txt "$d"/bench.*.test.txt "$d"/fit.*.notexact.jsonl; do
    [ -f "$f" ] || continue
    b=$(basename "$f")
    case "$b" in closed-e3.*|cache-test-1.*) continue ;; esac
    if [ ! -f "train/out/$b" ] || [ "$f" -nt "train/out/$b" ]; then cp "$f" "train/out/$b" && chmod 644 "train/out/$b" && echo "copied $b"; fi
  done
  for f in "$d"/cache/*.json; do
    [ -f "$f" ] || continue
    b=$(basename "$f")
    if [ ! -f "train/out/cache/$b" ] || [ "$(stat -c %s "$f")" -gt "$(stat -c %s "train/out/cache/$b")" ]; then cp "$f" "train/out/cache/$b" && chmod 644 "train/out/cache/$b" && echo "copied cache/$b"; fi
  done
done
bun train/helpers/keys.ts > /dev/null 2>&1
python3 - <<'PY'
import json, os
m = json.load(open('train/out/answers.json'))
for name in m:
    p = f'train/out/{name}.cact'
    if os.path.exists(p) and not name.startswith('closed-e3-l40s'): os.remove(p)
PY
