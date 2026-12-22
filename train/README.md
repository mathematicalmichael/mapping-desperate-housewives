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
`train/helpers/` holds the small scripts the tuning study was run with: scoring on held-out sets and collecting from jobs.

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
On the kept-back and late sets alone, which anyone may score, it is 57 and 15 (`train/helpers/paired.ts`).
Against the 63.4 MB file on the kept-back and late sets it is 16 and 21, which is no difference.
So an adapter trained through the rounding the file will have gets back part of what packing a 4-bit-trained adapter at 2 bits loses, at the published model's size.
Over the five sets packing cost 12.8 points of correct answers in all and 8.9 come back: a third on the test split (0.7 of 2.0), half on the kept-back set (0.9 of 1.7), and all of it on the late set (3.2 of 3.1).
Behind the rules the three files are within a few questions of each other on every set (kept-back 97.0, 97.0 and 96.9 correct), because the model is asked only what the rules cannot read.
That is the model as it was used at `v0.2.0`, only where the rules have no answer: the "R then A" line of `train/combine.ts`, not the "rules>tuned" rows of `train/bench.ts`, which since `v0.3.0` are the reading the panel shows first.
The run took 409 s to set up, 1,260 s to compile its first step and 128.4 minutes for the 7,090 steps on one L40S, the same as the 4-bit run.
The file in `web/model/` is this one.

## The model beside the rules

At `v0.2.0` the model was asked only where the rules had no answer.
A report from outside (21 December 2026) showed what that costs: the rules answered "Bree's husband, who killed him?" wrongly, the model had it right, and the model was never asked.
On the second test set the rules gave about 57 wrong answers, and the model had the right answer for at least 42 of them.

So the model now reads every question (`rulesThenModel` in `mcp/src/core/fallback.ts`), and what is left to decide is which reading to show first when the two give different answers.
`train/bench.ts --rows FILE` writes what there is to decide it by: for each question the two calls, the two outcomes, whether the answers are the same (`null` where one of the two has no answer), and the words of the question the rules read nothing by (`wordsNotRead`).
"The same answer" is one rule for every script that counts it (`sameReading` in `mcp/eval/score.ts`): the two scored answers, in the type of the right answer, are equal; where neither result holds an answer of that type, the two results show the same thing.
The panel cannot know the type of the right answer, so it compares what each result shows (`sameAnswer`).
On the 4,402 questions of dev, its two copies with typing errors, the kept-back and the late set, the two rules agree on every question for the model that ships; `train/bench.ts` says so when they do not.

On the 1,800 kept-back and late questions, which no model was trained on and no rule was written against:

| | Questions | Right |
| --- | --- | --- |
| Only the model answers | 40 | 34 |
| Only the rules answer | 4 | 3 |
| Both, with the same answer | 1,652 | 1,646 |
| Both, with different answers | 104 | the rules 50, the model 50, neither 4 |

Three signs were tried on the 104, and on the 48 such questions of dev, where the rules were tuned question by question:

| Sign | Kept-back and late: questions, model right, rules right | Dev: questions, model right, rules right |
| --- | --- | --- |
| The rules read nothing by some word of the question | 20, 19, 0 | 8, 1, 6 |
| No such word, and the model chose another lookup | 16, 13, 3 | 11, 2, 9 |
| Neither | 68, 18, 47 | 29, 2, 27 |

The second sign points one way on one set and the other way on the other, and was dropped.
The first is kept: the model's reading comes first where the rules read nothing by a word.
A mistyped word is unread too, and with typing errors in the words the rules are the better reader: on dev's copy with such errors the model alone is right 85.5% of the time against the rules' 94.5%, and on the second test set's copy 81.1% against 89.8%.
So a question in which the rules saw a typing error stays theirs.
The need for this was first seen in the second test set's totals, which its log records.

Correct / abstained / wrong for the reading shown first, and how many questions have the right answer in the other reading:

| Questions | The model only where the rules have no answer (`v0.2.0`) | Both read it (now) | Two readings | Right in the other |
| --- | --- | --- | --- | --- |
| Kept-back, 732 | 96.9 / 0.0 / 3.1 | 97.8 / 0.0 / 2.2 | 43 | 9 |
| Late, 1,068 | 95.9 / 0.0 / 4.1 | 97.0 / 0.0 / 3.0 | 61 | 22 |
| Dev, 960 | 99.1 / 0.2 / 0.7 | 98.5 / 0.2 / 1.3 | 48 | 10 |
| Dev, typing errors in words, 959 | 97.1 / 0.4 / 2.5 | 97.0 / 0.4 / 2.6 | 103 | 9 |
| Dev, typing errors in names, 683 | 99.0 / 0.3 / 0.7 | 98.8 / 0.3 / 0.9 | 32 | 4 |
| Second test set, 1,600 | 95.7 / 0.0 / 4.3 | 96.1 / 0.0 / 3.9 | 102 | 37 |

The sign was chosen on the kept-back and late questions, so the point it gains there is the most it could look like.
On the second test set, which had no part in choosing it, it gains 0.4 of a point, which is six questions; on dev it costs 0.6, because there the rules are right even where they read nothing by a word.
What does not depend on the sign is the last column: where the two readings differ, one of them is right in 100 of 104 on the kept-back and late questions and 100 of 102 on the second test set, and the Ask panel switches between them at a click.
One of those 102 was a count asked of several people at once that gave each person the same number in both readings; the panel no longer offers that as a second reading, so there it is 100 of 101 now (`eval/test2/README.md` has the count).
`eval/test2/README.md` has the held-out figures and the log of each time that set was scored.
