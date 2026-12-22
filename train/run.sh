#!/bin/sh
# Train one labelling of the questions, build the model file, and score it on dev.
#
#   train/run.sh closed [epochs] [name]     name defaults to <labelling>-e<epochs>
#
# Writes train/out/<name>.safetensors (the adapter), train/out/<name>.cact (what the
# browser engine loads) and train/out/<name>.log. NO_SCORE=1 leaves the scoring out
# (train/job.sh, on a GPU machine). LR, RANK and ALPHA set the learning rate and the
# adapter's rank and scale; unset, they are the trainer's own (1e-4, 16, 32).
# SAVE_EPOCHS=4,8 also keeps the adapter as it stood after those epochs.
# VARIATION=1 trains the same recipe another time (another start, another order).
# WEIGHT_BITS=published rounds each matrix as the published archive stores it on every
# step, and packs the model file at those widths (35 MB, train/pack.py), not at 4 bits.
# The training is train/finetune.py: the package's, with a step that compiles once
# for each rank and is then loaded from train/jax-cache.
# The test split is not scored here:
#   bun train/bench.ts --weights train/out/<name>.cact --tools train/out/<labelling>.tools.json --split test
# (without --tools the model is given the tools of web/model/, which are the closed labelling's).
set -e
here=$(dirname "$0")
variant=${1:-closed}
epochs=${2:-3}
name=${3:-$variant-e$epochs}
out=$here/out
log=$out/$name.log
[ -f "$out/$variant.jsonl" ] || python3 "$here/render.py"
{
  date
  echo "epochs $epochs  lr ${LR:-default}  rank ${RANK:-default}  alpha ${ALPHA:-default}  weight bits ${WEIGHT_BITS:-4}"
  "$here/cactus.sh" --python "$here/finetune.py" "$out/$variant.jsonl" --epochs "$epochs" --batch-size 16 --max-len 1024 --val-split 0.05 \
    ${LR:+--lr "$LR"} ${RANK:+--lora-rank "$RANK"} ${ALPHA:+--lora-alpha "$ALPHA"} ${SAVE_EPOCHS:+--save-epochs "$SAVE_EPOCHS"} ${VARIATION:+--variation "$VARIATION"} ${WEIGHT_BITS:+--weight-bits "$WEIGHT_BITS"} \
    --out "$out/$name.safetensors"
  if [ "$WEIGHT_BITS" = published ]; then
    "$here/cactus.sh" --python "$here/pack.py" --lora "$out/$name.safetensors" --bits 2 --like "$here/../web/vendor/cactus/needle3.cact" --out "$out/$name.cact"
  else
    "$here/cactus.sh" build --lora "$out/$name.safetensors" --out "$out/$name.cact"
  fi
  ls -l "$out/$name.cact"
  [ -n "$NO_SCORE" ] || bun "$here/bench.ts" --weights "$out/$name.cact" --tools "$out/$variant.tools.json" --split dev
  date
} 2>&1 | tee "$log"
