# The tuned model the Ask panel loads

`needle3-housewives.cact` is Needle 3 (Cactus Compute, Apache License 2.0) with an adapter trained on this repository's questions merged into its weights.
It is a changed copy of the published model, not the published model: that one stays unmodified in `web/vendor/cactus/needle3.cact`.
`tools.json` holds the five tool definitions the model was trained with; it has to be given exactly these.

| | |
| --- | --- |
| Base | `checkpoints/needle3.safetensors`, the checkpoint of `huggingface.co/Cactus-Compute/needle3` |
| Training file | `closed-p40-typos`: 22,940 written questions and their copies with typing errors, 59,702 examples (sha256 of the file `5adbc3a5…f382106`) |
| Recipe | `LR=3e-3 RANK=64 ALPHA=128 ./train/job.sh closed-p40-typos 2`: 2 epochs, 7,090 steps, 129.5 minutes on one L40S |
| Adapter | `ft-closed-p40-typos-e2-lr30-r64.safetensors`, 31.6 MB, not in the repository (sha256 `07dbdd78…f9ce95bc`) |
| Packing | `train/cactus.sh --python train/pack.py --lora ADAPTER --bits 2 --out web/model/needle3-housewives.cact`: the published file's widths, 2 bits a weight for 115 matrices |
| Size | 35,297,556 bytes |
| sha256 | `d6321ffdba62122e0af9faa94daa6d77104b38ce9af17ef848ee9fb31bb31168` |

On the 732 written questions kept out of every training file (correct / abstained / wrong):

| | |
| --- | --- |
| The rules alone | 95.2 / 2.0 / 2.7 |
| This file alone | 94.7 / 0.1 / 5.2 |
| The rules, and this file where the rules have no answer | 97.0 / 0.0 / 3.0 |

The same adapter packed at 4 bits for the matrices it changes is 44.3 MB and scores 96.3 / 0.0 / 3.7 alone.
`train/README.md` has the study behind these figures.
