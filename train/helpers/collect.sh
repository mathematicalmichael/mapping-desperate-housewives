#!/bin/sh
# Copy what the jobs have written so far into train/out (adapters, logs, scores, cached answers).
# Then, to save disk, a model file train/out/NAME.cact is DELETED if its answers are kept
# (train/out/answers.json), its adapter NAME.safetensors is there, and it is the size `cactus build --lora`
# writes (63,437,076 bytes): train/score.sh builds such a file again from the adapter when it is wanted.
# A file that is not the one the kept answers came from (keys.ts says which) is kept until it is scored.
# A file train/pack.py wrote at other bit widths (35 or 44 MB) is never deleted: nothing here builds it again,
# and train/score.sh would put a 4-bit file under its name. closed-e3-l40s* is kept too.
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
# What keys.ts says of a model file that has changed is shown; the names it prints are of files not yet scored.
UNSCORED="$(bun train/helpers/keys.ts --unscored)" || exit 1
UNSCORED="$UNSCORED" python3 - <<'PY'
import json, os
m = json.load(open('train/out/answers.json'))
unscored = set(os.environ['UNSCORED'].split())
for name in m:
    p = f'train/out/{name}.cact'
    built = os.path.exists(p) and os.path.getsize(p) == 63437076 and os.path.exists(f'train/out/{name}.safetensors')
    if built and name not in unscored and not name.startswith('closed-e3-l40s'): os.remove(p)
PY
