# Helpers used in the tuning study

Small scripts the study of 21 Dec 2026 was run with.
Run them from anywhere; each moves to the repository root itself.
They read and write under `train/out/`, which is not tracked.

| Script | What it does |
| --- | --- |
| `collect.sh` | copies what the Lightning jobs have written (`/teamspace/jobs/<job>/…/train/out/`) into `train/out/`: adapters, logs, scores, cached answers. Then deletes each model file `NAME.cact` whose answers are kept and which `train/score.sh` can build again from its adapter (a 4-bit build, 63.4 MB), to save disk; a file `train/pack.py` wrote is never deleted |
| `keys.ts` | writes `train/out/answers.json`: for each built model, the file `bench.ts` keeps its answers in. Worked out again on each run for the model files that are there, and it says so when a name's file has changed; a name whose model file is gone keeps its entry |
| `fresh_score.sh` | `SET=first\|second\|second10\|kept\|late fresh_score.sh NAME…`: a model on a file of written training questions (`train/fresh.py` writes them), beside the rules. Whether the model trained on them is for the caller to know: `kept` is in no training file |
| `test_score.sh` | `test_score.sh NAME…`: a model on the test split, as typed and with typing errors; totals only. `shipped` is the model in `web/model/`; `SET=test2` scores the second test set and its parts |
| `rescore.sh` | scores every model again from its kept answers, with the rules as they are in this checkout |
| `check_all.sh` | for every model scored on a set, the model as a fallback and as a check on the rules |
| `show.py` | the table `train/table.py` wrote, narrowed to the columns of the unseen and the kept-back training questions (not the test split). No model trained on the kept-back ones. A model whose training file holds batches of the later draws (`closed-p40*`) trained on part of the unseen ones, so which rows the unseen columns mean anything for is for the caller to know |
| `rows.ts` | `rows.ts FILE`: one line per written question with what the rules did; two runs are compared with `diff` to see what a rules change moved |
| `agreed.ts` | `agreed.ts FILE ANSWERS [N]`: questions where the rules and a model give the same wrong answer |
| `paired.ts` | `paired.ts FILE ANSWERS_A ANSWERS_B [--split test]`: on how many questions one model is right and the other is not |
| `arbiter.ts` | `arbiter.ts FILE ANSWERS [dev\|test]`: where the rules and a model both answer and differ, which one is right, by the kind of call each made |
| `flag_examples.ts` | `flag_examples.ts FILE ANSWERS`: a few such disagreements written out, with both answers and the right one |
| `try_cact.ts` | `try_cact.ts MODEL.cact TOOLS.json "question"…`: loads a model file in the browser's engine and prints what it does with each question |
| `silent.ts` | how often the rules answer a message that should get no lookup, by the reason it should get none and by batch, with the same twelve examples on every run |
| `verify_merge.sh` | merges `origin/typos` and runs every check a rules step was held to |

`rows.ts`, `agreed.ts` and `flag_examples.ts` print the wording of questions, so they leave the test split out of whatever file they are given.
`rows.ts` says on standard error how many it left out.
