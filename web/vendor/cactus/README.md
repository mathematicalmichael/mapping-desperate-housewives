# Vendored: Needle 3 and the Cactus WebAssembly engine

Third-party files, unmodified, from [Cactus Compute](https://cactuscompute.com/needle). They are
committed because the site is served by GitHub Pages with no build step.

Licence: Apache License 2.0, for both the model and the engine. [`LICENSE`](LICENSE) is the
licence text as the model repository ships it. The engine's Hugging Face repository
declares the same licence and ships no licence file; its source repository
(`github.com/cactus-compute/cactus`) carries the same text. Neither ships a `NOTICE` file
at these revisions (checked 2026-12-20), so there is none to pass on.

The Ask panel loads the engine from here (`cactus.js`, `cactus.wasm`).
It does not load `needle3.cact`: the weights it runs are a tuned copy, [`../../model/needle3-housewives.cact`](../../model/), described in the README beside them.
The published weights stay here unmodified because the tuned copy is made from them (`train/pack.py` reads this file) and the eval in `mcp/eval/` measures them.

| File | What it is | Source |
| --- | --- | --- |
| `needle3.cact` | Needle 3 weights, 20 layers, 35 MB | `huggingface.co/Cactus-Compute/needle3` at `c95d25b4efa1e9601e785d92438e4ade0dbddbf8` |
| `cactus.wasm`, `cactus.js` | Engine 4.2.2 and its loader (single-threaded, so no cross-origin isolation headers are needed) | `huggingface.co/Cactus-Compute/cactus` at `d5ad8824d2f5305114f9b2eceb1e7c682b4edfc1`, `releases/4.2.2/wasm/` |
| `cactus.h` | The engine's C API, kept for reference | same |
| `LICENSE` | Apache License 2.0 | `huggingface.co/Cactus-Compute/needle3` at the revision above |

`make -C mcp vendor` re-downloads anything missing and checks every file against `SHA256SUMS`.

To update: change the revisions in `mcp/scripts/vendor.sh`, delete the old files, run the
target, replace `SHA256SUMS` with the new checksums, and bump `CACHE` in
`mcp/src/web/worker.ts` so browsers drop their cached copy.
A new engine or new published weights also mean packing the tuned copy again (`web/model/README.md`).
