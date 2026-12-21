# Helpers used in the tuning study

Small scripts the study of 21 Dec 2026 was run with.
Run them from anywhere; each moves to the repository root itself.
They read and write under `train/out/`, which is not tracked.

| Script | What it does |
| --- | --- |
| `collect.sh` | copies what the Lightning jobs have written (`/teamspace/jobs/<job>/…/train/out/`) into `train/out/`: adapters, logs, scores, cached answers |
| `keys.ts` | writes `train/out/answers.json`: for each built model, the file `bench.ts` keeps its answers in |
| `fresh_score.sh` | `SET=kept\|second10\|silent\|silentkept fresh_score.sh NAME…`: a model on written training questions it did not train on, beside the rules |
| `test_score.sh` | `test_score.sh NAME…`: a model on the test split, as typed and with typing errors; totals only |
| `rescore.sh` | scores every model again from its kept answers, with the rules as they are in this checkout |
| `check_all.sh` | for every model scored on a set, the model as a fallback and as a check on the rules |
| `show.py` | the table `train/table.py` wrote, narrowed to the held-out sets |
| `rows.ts` | `rows.ts FILE`: one line per written question with what the rules did; two runs are compared with `diff` to see what a rules change moved |
| `agreed.ts` | `agreed.ts FILE ANSWERS [N]`: questions where the rules and a model give the same wrong answer |
| `paired.ts` | `paired.ts FILE ANSWERS_A ANSWERS_B [--split test]`: on how many questions one model is right and the other is not |
| `silent.ts` | how often the rules answer a message that should get no lookup |
| `verify_merge.sh` | merges `origin/typos` and runs every check a rules step was held to |
| `cost_log.sh` | saves `lightning job list` every ten minutes for twelve hours to `train/out/cost_log/` |
| `cost_report.py` | from those snapshots: each job's hours, its cost at the listed rate, what the list bills, and every rise in a finished job's cost |
| `pump.sh` | launched a cloud scoring job for every new adapter; stopped on 21 Dec and kept as a record, not for use |
