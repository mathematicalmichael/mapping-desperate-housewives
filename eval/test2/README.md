# The second test set

320 forms and 1,600 written questions that nothing has been tuned against, to replace the `test` split of the first set as the held-out measure.

## Why a second one

`eval/README.md` says to look at the test split only as numbers, and that once someone has read its questions while changing the system the numbers stop meaning what they say.
Nobody read them.
But the totals were looked at many times: the rules were scored on the test split at nine commits or more while they were being tuned, at least nine models were scored on it, and a choice between two model files was made with its totals in view.
Each look leaks a little.
This set has had none.

The first set stays as it is.
Its `dev` split is still what rules are tuned on, and its `test` split is kept as a second, used, measure.

## How it was drawn

`build_forms.py --draw` runs the first set's drawing code (`eval/build_forms.py`) with another seed and keeps the forms that are apart from everything asked so far: the 320 evaluation forms and the 3,330 training forms of the same twelve families.
Every form is `test`; there is no dev half, because nothing is to be tuned on this set.
It has the same number of forms in each family as the first set, and no more empty answers in a family than the first set has.

Each form says how far apart it is, in `apart`:

| `apart` | Forms | What it means |
| --- | --- | --- |
| `form` | 290 | nothing asked before is the same question, even in other seasons |
| `seasons` | 30 | the same person and relationship were asked before, in other seasons |

For the five families about a group or a kind (`rank`, `none`, `grouplist`, `characters`, `relationships`) `form` means not the same question in the same seasons, which is how the training forms were kept apart from the first set.

Two things about the questions that were left to draw make this set differ from the first, and both are properties of what had not been asked, not choices:

- **One-step questions about the main characters were nearly all taken.**
  Of the 595 one-step questions with an answer (a character with three or more relationships, and one relationship word), 376 had been asked, and those are the ones about the people a visitor asks about.
  A `hop` family of unasked ones alone would be about minor characters: 17% of them start from one of the twelve most connected characters, against 53% in the first set.
  So half of `hop` (30 forms) is `apart: seasons`: a one-step question about someone asked of before, in seasons that question was never asked in.
  A tuned model has seen other wordings of those 30 with other seasons, so its score on them says less about questions it has never met; report the `form` part too.
- **Every question about a group or a kind with no season limit had been asked.**
  So all 90 forms of those five families are limited to seasons here, against 45 of 90 in the first set.
  In all, 141 of the 320 forms are limited to seasons, against 85 of 320 in the first set (30 of the 128 in its test split).
  A season limit is one more thing to get right, so a score on this set is expected to be lower than on the first set's test split for that reason alone, and the two are not to be compared as wholes: compare within a family, or within "limited to seasons" and "not limited".

## How the questions were written

As for the first set, to the same brief (`WRITING.md` here is `eval/WRITING.md` with the file names changed).
Four writers, 80 forms each (`batches/`), every family in every batch.
Each writer was a session started in a folder holding the brief, its batch and a checker, and nothing else: not the repository, not the code under `mcp/`, not the questions of the first set or of the training set.
Each batch was then read by a session that had not written it, against the forms' meanings, as in the first set.

`assemble.py --set test2` checks the questions as it checks the first set's, and also that none is word for word a question of the first set or of the training set.

## Using it

```
python3 eval/test2/build_forms.py           # work out the gold answers again, after a change to the graph
python3 eval/test2/build_forms.py --check   # gold answers up to date, and every form still apart as marked
python3 eval/assemble.py --set test2        # check phrasings/, write questions.jsonl
python3 eval/typos.py --set test2           # the copies with typing errors
python3 eval/test2/part.py                  # questions.jsonl split into parts, in parts/, for scoring one part
make -C mcp bench ARGS="--split test --questions ../eval/test2/questions.jsonl --mode rules"
bun train/bench.ts --weights web/model/needle3-housewives.cact --tools web/model/tools.json --split test --questions eval/test2/questions.jsonl
```

Every row is `test`, so the scorers print totals for it and never a question, a call or an answer.

## The rules for keeping it clean

- Tune on the first set's `dev` split, never on this.
- Score it rarely, for a state that is to be shipped or compared, and write down each time it is scored and why, in the table below.
- Nobody who changes the rules, the training data or the model opens `phrasings/`, `questions*.jsonl` or `parts/` here.
- The training forms stay apart from it: `train/build_forms.py` leaves its forms out of any later draw, and `train/assemble.py` refuses a training question that is one of its questions.

| When | What was scored | Why |
| --- | --- | --- |
