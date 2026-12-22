# Training Needle on this graph

Needle is the small model the Ask panel can run in the browser.
Out of the box it answers about one question in eight of the evaluation set correctly.
This folder holds what is needed to tune it: questions to learn from, the call each one should make, and the checks on both.

Nothing here is drawn from the evaluation set (`eval/`).
The forms are drawn apart from it, the writers of the questions were never shown it, and `assemble.py` refuses a question that is also an evaluation question.

## The steps

| Step | Command | What it writes |
| --- | --- | --- |
| Draw the forms | `python3 train/build_forms.py` | `forms.jsonl`: 3,840 things to ask in four draws, each with its answer, and `batches/` of 72 (of 40 in the fourth draw) |
| Write the questions | writers follow `WRITING.md` | `phrasings/`: six wordings of every form, each with the words that say each part marked |
| Check and join them | `python3 train/assemble.py` | `questions.jsonl` |
| Label them | `python3 train/render.py` | `out/closed.jsonl` and `out/spans.jsonl`: the question, the tools, the call, for the first draw; its options write the larger files (see "The training files") |
| Check the labels | `bun train/verify.ts closed` | how many labelled calls give the form's answer when the tools run them |
| Check the lengths | `train/cactus.sh --python train/lengths.py train/out/closed.jsonl` | how many examples the trainer would drop |
| Train | `train/cactus.sh --python train/finetune.py train/out/closed.jsonl --batch-size 16 --max-len 1024 --val-split 0.05 --out train/out/closed.safetensors` | the adapter |
| Build | `train/cactus.sh build --lora train/out/closed.safetensors --out train/out/closed.cact` | the model file the browser engine loads, at 63.4 MB; `train/pack.py` writes it at 35.3 MB (see "The size of the built file") |
| Score | `bun train/bench.ts --weights train/out/closed.cact` | correct, abstained and wrong on the evaluation questions, beside the rules |
| Fit | `bun train/fit.ts --weights train/out/closed.cact` | how often the model writes the labelled call, on questions it trained on and on those the trainer held back |

`train/run.sh closed 3` trains, builds and scores on the dev split in one go and keeps a log.
`train/job.sh` is the same without the scoring, for a GPU job, and stops if there is no GPU.
`train/helpers/` holds the small scripts the tuning study was run with: scoring on held-out sets, collecting from jobs, the cost log.

## The training files

`render.py` writes one training file for each way of labelling and each set of questions.
The options add files and change none of the others' contents.

| Option | File in `train/out/` | What is in it |
| --- | --- | --- |
| none | `closed.jsonl`, `spans.jsonl` | the first draw (b01 to b15): 7,616 examples |
| `--typos` | `closed-typos.jsonl`, `spans-typos.jsonl` | the same, and each question on a form up to twice more with typing errors in it: 18,754 examples |
| `--bare` | `closed-bare.jsonl` | the first draw without the line that derives the call |
| `--more` | `closed-p40.jsonl` | the first draw and 40 batches of the later draws: 22,940 examples |
| `--more --typos` | `closed-p40-typos.jsonl` | the same with the typing-error copies: 59,702 examples |

The files are shuffled one after another with one generator, so the order of a file depends on which files are written before it.
`python3 train/render.py --bare --more --typos` writes `closed-p40-typos.jsonl` exactly as the model in `web/model/` was trained on it (sha256 `5adbc3a5ec82d35cb5f59bc3b4d9ad482dde2653e1b493e469731dbe9f382106`).
Without `--bare` the file holds the same 59,702 examples in another order.

## What is kept out of training

- The evaluation set: the forms are drawn apart from it, and `assemble.py` reports any question that is word for word one of its questions.
- Batches b16 and b17, the "kept-back" set: 732 questions on the evaluation set's families that no training file has held.
- Batches b21 to b23, the "late" set: 1,068 such questions, written after `closed-p40-typos` was made and first used to score the model trained on it.

`render.py` leaves the five batches out of every file by name (`FRESH` and `LATE`).
`python3 train/fresh.py kept` and `python3 train/fresh.py late` write the two sets as question files that `bench.ts --questions` scores, and `score.sh` scores a model on `out/fresh.kept.jsonl` when it is there.
The questions of all five are in `questions.jsonl` with the rest, so a new training file is only apart from them if it is made by `render.py`.

## Two ways to label a call

A written question such as "Give me a count of everyone Carlos Solis has tied the knot with" has one right call.
There are two ways to write the relationship in it.

- **closed**: the relationship is one of a closed set of words, whatever the question called it: `steps: ["married"]`.
  The model does the reading.
- **spans**: the relationship is the question's own words, copied: `steps: ["tied the knot with"]`.
  The code that runs the call does the reading.

Names and seasons are the question's own words in both, since the code reads those well.
What to do with the people reached (`count`, `rank`, `common`, `none`) is a closed set in both.

`verify.ts` runs every labelled call and compares the result with the form's answer.
That is a ceiling: a model that learnt its labels perfectly would score no higher.

## The Cactus package

Every use of `cactus-compute` goes through `train/cactus.sh`, which turns its usage reporting off in four ways for whatever it runs.
The package's own command line is started through `train/netlog.py`, which refuses to start if the reporting is on.
The environment is managed with `uv` (`train/pyproject.toml`, `train/uv.lock`).

## The size of the built file

The published model file, `web/vendor/cactus/needle3.cact`, is 35.3 MB.
`cactus build --lora` writes a 63.4 MB file for the same model with an adapter merged in.
The adapter is not the reason: it is added into weights the model already has.
The published file stores 115 of its weight matrices at 2 bits a weight and 7 at 4 bits; the local build writes all of them at 4 bits.
`train/pack.py` reads the width of every tensor from the published file and writes the checkpoint at those widths.
With no adapter it gives the published file back: 576 of its 580 tensors byte for byte, the other four differing in 2 to 7 bytes of 3.76 million.

```
train/cactus.sh --python train/pack.py --out train/out/base.w2.cact --compare
train/cactus.sh --python train/pack.py --lora train/out/NAME.safetensors --out train/out/NAME.w2.cact
train/cactus.sh --python train/pack.py --lora train/out/NAME.safetensors --tuned-bits 4 --out train/out/NAME.w24.cact
```

`--tuned-bits 4` keeps 4 bits for the 100 attention matrices the adapter changes and the published 2 bits for the rest.
By default training rounds the weights to 4 bits on every step, so an adapter learns changes that survive 4-bit rounding, not 2-bit; the two adapters in this table were trained that way.
On the 732 written questions kept out of every training file (correct / abstained / wrong, the rules at 95.2 / 2.0 / 2.7):

| Packing | Size | `ft-closed-p10-typos-e4-lr30.e3` | `ft-closed-p40-typos-e2-lr30` |
| --- | --- | --- | --- |
| every matrix at 4 bits (`cactus build`) | 63.4 MB | 94.8 / 0.3 / 4.9 | 95.8 / 0.0 / 4.2 |
| 4 bits for the matrices the adapter changes | 44.3 MB | 94.5 / 0.1 / 5.3 | 96.0 / 0.0 / 4.0 |
| the published widths | 35.3 MB | 88.3 / 1.4 / 10.4 | 91.5 / 0.5 / 7.9 |

A file with those matrices at 3 bits (49.4 MB) loads, but the engine had not finished the 732 questions after 35 minutes, against 14 for the others, so it was not scored.

### Training through the rounding the file will have

`--weight-bits published` (`WEIGHT_BITS=published` for `train/run.sh` and `train/job.sh`) rounds each matrix on every step as the published file stores it, 2 bits for most and 4 for the rest, where the default rounds all of them to 4 bits.
The run then packs its model with `train/pack.py`, at 35.3 MB.
The recipe is the same in both columns: `closed-p40-typos`, rank 64, alpha 128, peak rate 3e-3, 2 epochs.
"Late" is 1,068 written questions finished after that training file was built; "test" is the held-out split of the evaluation set.

| Questions | Rounded to 4 bits in training, packed at 63.4 MB | Rounded to 4 bits in training, packed at 35.3 MB | Rounded to the published widths in training, packed at 35.3 MB |
| --- | --- | --- | --- |
| Kept-back, 732, after one epoch | 93.2 / 0.3 / 6.6 | 87.3 / 1.4 / 11.3 | 92.8 / 0.3 / 7.0 |
| Kept-back, 732 | 96.4 / 0.0 / 3.6 | 94.7 / 0.1 / 5.2 | 95.6 / 0.0 / 4.4 |
| Late, 1,068 | 96.3 / 0.4 / 3.3 | 93.2 / 0.6 / 6.3 | 96.4 / 0.4 / 3.2 |
| Test, 640 | 93.6 / 0.9 / 5.5 | 91.6 / 0.9 / 7.5 | 92.3 / 1.4 / 6.3 |
| Test, typing errors in words, 639 | 84.5 / 3.4 / 12.1 | 79.8 / 5.2 / 15.0 | 82.8 / 4.7 / 12.5 |
| Test, typing errors in names, 455 | 90.1 / 2.2 / 7.7 | 88.8 / 2.2 / 9.0 | 89.9 / 2.4 / 7.7 |

Question by question on the kept-back, late and test sets together, the model trained at the published widths is right where the other 35.3 MB file is wrong on 76 questions, and the reverse on 29.
Against the 63.4 MB file on the kept-back and late sets it is 16 and 21, which is no difference.
So an adapter trained through the rounding the file will have gets back part of what packing a 4-bit-trained adapter at 2 bits loses, at the published model's size.
Over the five sets packing cost 12.8 points of correct answers in all and 8.9 come back: a third on the test split (0.7 of 2.0), half on the kept-back set (0.9 of 1.7), and all of it on the late set (3.2 of 3.1).
Behind the rules the three files are within a few questions of each other on every set (kept-back 97.0, 97.0 and 96.9 correct), because the model is asked only what the rules cannot read.
The run took 409 s to set up, 1,260 s to compile its first step and 128.4 minutes for the 7,090 steps on one L40S, the same as the 4-bit run.
The file in `web/model/` is this one.
