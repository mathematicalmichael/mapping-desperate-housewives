# The tuned model the Ask panel loads

`needle3-housewives.cact` is Needle 3 (Cactus Compute, Apache License 2.0) with an adapter trained on this repository's questions merged into its weights.
It is a changed copy of the published model, not the published model: that one stays unmodified in `web/vendor/cactus/needle3.cact`.
`tools.json` holds the five tool definitions the model was trained with; it has to be given exactly these.

| | |
| --- | --- |
| Base | `checkpoints/needle3.safetensors`, the checkpoint of `huggingface.co/Cactus-Compute/needle3` |
| Training file | `closed-p40-typos`: 22,940 questions (22,800 written, 140 made from the cast's names) and the copies with typing errors, 59,702 examples (sha256 of the file `5adbc3a5…f382106`); `python3 train/render.py --bare --more --typos` writes it again byte for byte |
| Recipe | `LR=3e-3 RANK=64 ALPHA=128 WEIGHT_BITS=published ./train/job.sh closed-p40-typos 2`, run at the commit tagged `v0.1.0`: 2 epochs, 7,090 steps, 128.4 minutes on one L40S |
| Rounding in training | on every step each matrix is rounded as this file stores it (2 bits for 115 matrices, 4 bits for the rest), so the adapter learns changes that survive the packing |
| Adapter | `ft-closed-p40-typos-e2-lr30-r64-pub.safetensors`, 31.6 MB, not in the repository (sha256 `af72381b…97ad8b7f6`) |
| Packing | `train/cactus.sh --python train/pack.py --lora ADAPTER --bits 2 --out web/model/needle3-housewives.cact`: the published file's widths, 2 bits a weight for 115 matrices |
| Size | 35,297,556 bytes |
| sha256 | `3558b300ad0173cb6e528e006eebb8e0afcb57f65f2039d646318602dba06873` |

Scores are correct / abstained / wrong, in per cent.
"Kept-back" is 732 written questions kept out of every training file.
"Late" is 1,068 written questions finished after the training file was built, seen by no model and not used to write rules; `train/render.py` keeps them out of every training file.
"Test" is the held-out split of the evaluation set, and the last two rows are its copies with typing errors.
"Second test set" is `eval/test2/`: questions drawn and written after this file was made, scored once at `v0.2.0` and twice more for the fifth column (its README has the log); it is the fairest of these figures, since the test split's totals were in view while the rules and this file were chosen.

| Questions | The rules alone | This file alone | The rules, and this file where the rules have no answer (`v0.2.0`) | Both read it: the reading shown first (now) | Right in the other reading |
| --- | --- | --- | --- | --- | --- |
| Kept-back, 732 | 95.2 / 2.0 / 2.7 | 95.6 / 0.0 / 4.4 | 96.9 / 0.0 / 3.1 | 97.8 / 0.0 / 2.2 | 9 |
| Late, 1,068 | 93.8 / 2.3 / 3.8 | 96.4 / 0.4 / 3.2 | 95.9 / 0.0 / 4.1 | 97.0 / 0.0 / 3.0 | 22 |
| Test, 640 | 95.5 / 1.1 / 3.4 | 92.3 / 1.4 / 6.3 | 96.4 / 0.2 / 3.4 | 95.6 / 0.2 / 4.2 | 22 |
| Second test set, 1,600 | 93.2 / 3.3 / 3.6 | 94.6 / 0.3 / 5.1 | 95.7 / 0.0 / 4.3 | 96.1 / 0.0 / 3.9 | 37 |
| Test, typing errors in words, 639 | 90.9 / 5.0 / 4.1 | 82.8 / 4.7 / 12.5 | 95.0 / 0.5 / 4.5 | 94.5 / 0.5 / 5.0 | 19 |
| Test, typing errors in names, 455 | 92.5 / 2.6 / 4.8 | 89.9 / 2.4 / 7.7 | 94.5 / 0.4 / 5.1 | 94.9 / 0.4 / 4.6 | 14 |

Since 22 December 2026 the panel asks this file about every question, not only the ones the rules hand back (`mcp/README.md`, "The on-device model, beside the rules").
Where its answer differs from the rules' the panel shows one reading and switches to the other at a click; the fifth column scores the one shown first, and the sixth counts the questions whose right answer is the other one.

The same recipe trained with every matrix rounded to 4 bits scores 94.7 / 0.1 / 5.2 on the kept-back questions when packed to this size, and 96.4 / 0.0 / 3.6 as a 63.4 MB file with every matrix at 4 bits.
`train/README.md` has the study behind these figures.
