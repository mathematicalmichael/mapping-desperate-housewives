# Evaluation set

Questions about the graph with answers worked out from it, for measuring how well a question
is turned into a lookup and whether the answer that comes back is right.

| File | What it is |
| --- | --- |
| `build_forms.py` | Drew the forms, and works out their gold answers from the graph. |
| `forms.jsonl` | Its output: 320 forms. |
| `WRITING.md` | The brief for writing questions from forms. |
| `phrasings/` | The written questions, one file per writer, with the writers' notes. `phrasings/reviews/` holds what a second reader flagged, each with a corrected wording. |
| `assemble.py` | Checks the written questions and joins them to their forms. |
| `questions.jsonl` | Its output: what a scorer reads. One row per question. |
| `test2/` | The second test set, with a README of its own. |

```
python3 eval/build_forms.py           # work out the gold answers in forms.jsonl again
python3 eval/build_forms.py --check   # are the gold answers still what the graph gives?
python3 eval/assemble.py              # check phrasings/, rewrite questions.jsonl
make -C mcp bench                     # score the question answering in mcp/ on the dev split
make verify                           # from the repository's root: every check that needs no model
```

`make verify` runs the graph's check, the unit tests and the types, the query form against its
second implementation, the `--check` of both evaluation sets and of the training questions.
Nothing else runs them, so run it before a change to the rules, the graph or the sets is merged.

## Forms

A form is a question with its wording taken away: who it starts from, which relationships it
follows, which seasons count, and what is asked of the result. Twelve families:

| Family | Forms | Asks | Gold |
| --- | --- | --- | --- |
| `hop` | 60 | one relationship word from one character: "who did X date" | people |
| `chain2`, `chain3` | 50, 10 | two or three in a row: "the enemies of X's spouses" | people |
| `count` | 30 | how many people, after one step or two | a number |
| `rank` | 25 | who in a group, or of everyone, has the most | the character at the top |
| `compare` | 20 | which of two named characters has more | the one with more |
| `common` | 30 | who two or three characters both reach | people |
| `none` | 20 | which members of a group reach no one: "which housewives never had an affair" | people |
| `grouplist` | 15 | one step from every member of a group: "the housewives' ex-spouses" | people |
| `pair` | 30 | what is between two characters | relationships |
| `characters` | 15 | a group, or everyone, in some seasons | people |
| `relationships` | 15 | every relationship of one kind | relationships |

About a quarter of the forms are limited to some seasons, and only where the limit changes
the answer. About a tenth have an empty answer ("no one"), so that a system which always
finds somebody is caught.

Each form carries a `meaning` (what is asked, in full), a `template` (one mechanical wording
of it), the characters it names with their other names, and the `gold` answer.

## Gold answers

The gold answers are computed from `data/graph.json`, not written by hand. For every family
the query form covers they come from `data/queryref.py`, the reference implementation that
`make -C mcp forms-check` holds the TypeScript to. For `pair`, `characters` and
`relationships` they are a filter over the graph, written out in `build_forms.py`.

The forms were drawn once and are kept, because the questions were written for them.
The gold answers are not kept: `build_forms.py` works each one out again from its form, so a
correction to the graph, or to what a step means, moves the gold and leaves the questions as
they are. `--draw` draws new forms, after which every question has to be written again.

A step means what its `meaning` told the writers. "Married" is everyone a character is or has
been married to, so with no season asked it counts former spouses too, including the ones
divorced before the first season (Karl Mayer for Susan). With a season asked it is who they
were married to then. A list of all the marriages (`relationships`) is the records of kind
`spouse` only, as its meaning says.

So a gold answer is what the graph says, with the graph's own errors and gaps in it. The set
measures agreement with the graph. Used to test what a language model knows about the show,
it measures that only as far as the graph is right.

## Questions

Every form has six wordings. One is its template. Five are written to `WRITING.md`: plain,
chatty, terse, reworded, and with the characters named the way fans name them. They were
written by sessions that were given the forms and the brief and nothing else: not the code
under `mcp/`, not the rules that read questions. A question shaped by the rules that will be
scored on it measures nothing.

Each batch was then read by a different writer against the forms' meanings. They flagged 8 of
the 1,600 questions as open to another reading (for example "appear in seasons 2 and 6",
which can mean both), and `assemble.py` puts their corrected wording in place. The writers'
notes list the places where a natural question and the graph do not line up, such as a family
tie that the graph dates by the seasons it is shown in.

The template wording is scored as a style of its own and kept out of the headline numbers: it
repeats a few stock phrases ("affair partners", "ex-spouses") across many forms, so its score
says more about those phrases than about the families.

## Dev and test

Forms are split 60/40 into `dev` and `test`, by form, so every wording of one form is on one
side. Tune on dev. Look at test only as numbers: the scorer prints aggregates for test and
never a question, a call or an answer. Once someone has read the test questions while
changing the system, the test numbers stop meaning what they say; draw a new split
(`SEED` in `build_forms.py`, then `--draw`) and have new questions written.

The test questions are in more files than `questions.jsonl`. Whoever changes the rules, the
training data or the model reads the test rows of none of these: `questions.jsonl`,
`questions.typos-words.jsonl` and `questions.typos-names.jsonl` (the same questions with
typing errors; about two rows in five are test), `forms.jsonl` (a form's template is its
question in stock words), and the files ending `.test.json` that the scorers keep a model's
answers in (`train/out/cache/`, `mcp/eval/.cache/`), whose keys are the questions. The
whole of `phrasings/` is left unread too: its rows are the questions as written, the
readers' corrections are under `reviews/`, and no row there says which split it is. The scripts under `train/helpers/` that print a question leave the test
rows out.

## The second test set

The test split's totals have been looked at many times since, and a choice was made with them in view.
[`test2/`](test2/README.md) is a second held-out set, drawn apart from every form asked so far and written by sessions that saw none of the earlier questions: 320 forms, all of them test.
It is the measure for final numbers from now on; the test split here is kept as a second, used, one.
At `v0.2.0` the rules and the model together answer 95.7% of it correctly and 4.3% wrongly, against 96.4% and 3.4% on the test split here; its README has the figures part by part.

## What it does not cover

- Family ties that are worked out and not recorded (siblings, grandparents, in-laws): the
  reference implementation does not derive them.
- Searches for an event or a topic ("who was poisoned"): there is no exact answer to compare.
- Questions that cannot be answered from the graph, where the right response is to say so.
- Yes-or-no questions.
