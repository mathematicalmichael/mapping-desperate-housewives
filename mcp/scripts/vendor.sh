#!/usr/bin/env bash
# Download the Needle 3 weights and the Cactus WebAssembly engine into web/vendor/cactus
# at pinned revisions and verify their checksums. The files are committed (the site has
# no build step); run this to refresh or to check them. See web/vendor/cactus/README.md.
set -euo pipefail

dest="$(cd "$(dirname "$0")/../.." && pwd)/web/vendor/cactus"
engine_rev=d5ad8824d2f5305114f9b2eceb1e7c682b4edfc1   # huggingface.co/Cactus-Compute/cactus
engine_dir=releases/4.2.2/wasm
model_rev=c95d25b4efa1e9601e785d92438e4ade0dbddbf8    # huggingface.co/Cactus-Compute/needle3

mkdir -p "$dest"
fetch() { [ -f "$dest/$2" ] || curl -fsSL "$1" -o "$dest/$2"; }
fetch "https://huggingface.co/Cactus-Compute/cactus/resolve/$engine_rev/$engine_dir/cactus.js" cactus.js
fetch "https://huggingface.co/Cactus-Compute/cactus/resolve/$engine_rev/$engine_dir/cactus.wasm" cactus.wasm
fetch "https://huggingface.co/Cactus-Compute/cactus/resolve/$engine_rev/$engine_dir/cactus.h" cactus.h
fetch "https://huggingface.co/Cactus-Compute/needle3/resolve/$model_rev/needle3.cact" needle3.cact
# The Apache-2.0 text, which has to travel with the files it covers.
fetch "https://huggingface.co/Cactus-Compute/needle3/resolve/$model_rev/LICENSE" LICENSE

(cd "$dest" && sha256sum --check SHA256SUMS)
