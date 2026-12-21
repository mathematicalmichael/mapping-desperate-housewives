#!/bin/sh
# Collect what the training jobs have saved, send every new adapter to a scoring job on a
# 16-core machine, and stop with the results table as soon as new scores have come back.
# It launches one cloud job for each adapter with nobody watching: 67 of them on 21 Dec.
# Stopped that day when the bill was read; score on the Studio instead (fresh_score.sh, test_score.sh).
cd "$(dirname "$0")/../.."
sent=train/out/pump.sent; touch $sent
n=$(cat train/out/pump.n 2>/dev/null || echo 1)
for i in $(seq 1 480); do
  train/helpers/collect.sh | grep "copied bench\..*typos-names" | sed "s/^/$(date -u +%H:%M:%S) /" || true
  new=""
  for f in train/out/*.safetensors; do
    name=$(basename "$f" .safetensors)
    case "$name" in closed-e3-*|tiny-*|micro*) continue ;; esac
    [ -f "train/out/bench.$name.dev.txt" ] && continue
    grep -qx "$name" $sent && continue
    new="$new $name"
  done
  for name in $new; do
    echo "$name" >> $sent
    echo "$(date -u +%H:%M:%S) scoring job score-c$n: $name"
    lightning job run --machine CPU_X_16 --reuse-snapshot=false "score-c$n" "cd mapping-desperate-housewives && ./train/score.sh $name" > /dev/null 2>&1 || echo "launch failed"
    n=$((n + 1)); echo $n > train/out/pump.n
  done
  sleep 60
done
echo "$(date -u +%H:%M:%S) nothing new in 90 minutes"; echo 'PUMP'_EVENT_$1
