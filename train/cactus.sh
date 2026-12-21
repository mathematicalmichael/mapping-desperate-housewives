#!/bin/sh
# Every use of the Cactus package goes through this script, so that it reports nothing.
#
# cactus-compute sends a usage event (function name, version, OS, an id kept in
# ~/.cache/cactus/telemetry_id) to its makers on each command and each model call, from
# cactus/_telemetry.py. CACTUS_TELEMETRY=0 turns that off, as does DO_NOT_TRACK; the
# address is also pointed at nothing, in case a later version stops reading the first two.
# huggingface_hub, which downloads the base model, has a switch of its own.
#
# NETLOG=file writes every network address the process connects to into that file.
export CACTUS_TELEMETRY=0
export DO_NOT_TRACK=1
export CACTUS_TELEMETRY_URL=http://127.0.0.1:9/
export HF_HUB_DISABLE_TELEMETRY=1
here=$(dirname "$0")
# cactus.sh --python script.py ...: one of our own scripts that imports the package.
if [ "$1" = "--python" ]; then
  shift
  exec uv run --quiet --frozen --project "$here" python "$@"
fi
exec uv run --quiet --frozen --project "$here" python "$here/netlog.py" "$@"
