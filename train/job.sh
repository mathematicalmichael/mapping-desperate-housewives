#!/bin/sh
# What a GPU job runs: train one labelling of the questions and build the model file.
#
#   lightning job run --machine L40S --reuse-snapshot=false needle-closed-e3 \
#     "cd mapping-desperate-housewives && ./train/job.sh closed 3"
#
# A job starts in the home folder of a snapshot of the Studio, so the command is written
# from there, and what the job writes comes back under /teamspace/jobs/<job-name>/. This writes train/out/<labelling>-e<epochs>.safetensors
# (the adapter), .cact (the model file the browser engine loads) and .log. It stops at
# once if JAX does not see a GPU, so that no GPU hour is spent training on a CPU.
# Scoring is not done here: it needs no GPU (bun train/bench.ts --weights <the .cact>).
set -e
cd "$(dirname "$0")/.."
export PATH="$HOME/.bun/bin:$PATH"
nvidia-smi --query-gpu=name,memory.total --format=csv || true
backend=$(train/cactus.sh --python -c "import jax; print(jax.default_backend())" 2>/dev/null | tail -1)
echo "JAX backend: $backend"
if [ "$backend" != "gpu" ]; then
  echo "No GPU for JAX: stopping before any training." >&2
  exit 1
fi
NO_SCORE=1 train/run.sh "$@"
