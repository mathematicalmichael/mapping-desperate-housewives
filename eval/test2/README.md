# The second test set

320 forms and 1,600 written questions that nobody tuning the rules, the training data or the model has read, to replace the `test` split of the first set as the held-out measure.
It has been scored three times, counts have been made from its kept answers without a scoring, and one change was prompted by its totals: the log below has each of them.

## Why a second one

`eval/README.md` says to look at the test split only as numbers, and that once someone has read its questions while changing the system the numbers stop meaning what they say.
Nobody read them to tune by, but eight of the 768 (640 written and 128 stock templates) were seen.
On 20 December 2026, before the set was first scored, the session that had it written checked the writers' work and so saw four stock templates (in a sample and a diff of the forms), three of the first thirty rows of one writer's file, and one reviewer's correction; one of the three rows was printed once more on 21 December, in the log of a scoring job.
That was found on 22 December by searching every session's transcript for the wording of each test question of five words and 24 letters or more; the search printed counts and no question.
That is 702 of the 768: the other 66 are too short to tell from ordinary text and were not searched for, so the eight are a count among the 702.
But the totals were looked at many times: the rules were scored on the test split at 32 commits while they were being tuned, 12 model files were scored on it, and the choice of the model file to ship was made with its totals in view.
Each decision taken with a test score in view leans a little towards what does well on those 640 questions, so after many of them the score on those questions is somewhat higher than it would be on new ones.
How much cannot be found out from the same questions.
This set had been scored against nothing when it was first scored, on 21 December 2026 (the table at the end).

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
The writers and readers were sessions of Claude Fable 5.2, the model that wrote the first set and the training questions.
The readers flagged 9 of the 1,600 questions (5 narrower than the form, 2 wider, 2 with the wrong people), and each was replaced by the reader's correction (`phrasings/reviews/`).

`assemble.py --set test2` checks the questions as it checks the first set's, and also that none is word for word a question of the first set or of the training set.

## A second wording, by other writers

The first set, the training questions and this set were all written by sessions of one model to one brief, so "unseen" here means new things asked and new wordings from the same kind of writer.
To see how much that matters, the same 320 forms were worded a second time by four sessions of another model, Claude Sonnet 5.6, set up the same way and read a second time the same way (5 corrected).
That wording is `questions.by-sonnet.jsonl` (`python3 eval/assemble.py --set test2 --by sonnet`, from `phrasings/by-sonnet/`).

352 of its 1,600 questions are word for word the first wording's question for the same form and style: 157 of the 320 terse ones, 97 plain, 90 casual-names, 8 reworded and none of the chatty ones.
In the short styles two writers given one form often hit on the same words, so it is the chatty and reworded questions that are a second wording in fact.

## What the readers said about the forms

The second readers were asked to say where a form itself looked wrong, and their notes were passed on in general terms, without any question (`phrasings/reviews/*.for-the-drawer.md`).
The forms are kept as drawn; these are things to know when reading the scores.

- **An event, or a tie that holds.** Five `relationships` forms list every relationship of one kind in given seasons, and a reader who knows the show found the answer or the wording off in each.
  In one the kind is a one-time event, and the answer includes a record whose event is earlier than the seasons named.
  In two the answer includes the same record, a relationship that was over before the show begins, as holding in the seasons named.
  In two the kind is the tie between former spouses: the meaning asks for every such tie that holds in the seasons, the template names it by the event of a marriage ending and reads as asking which endings happen in them.
  The questions ask what the meaning says in all five.
  This is a question about the graph and the tools more than about this set: what "in season 3" should mean for an event, and for a tie that ended earlier.
- **A shared name.** One `pair` form names a character whose name two characters of the show share; the form and its five questions carry the same ambiguity.
- **Two seasons that are not next to each other** are given as a plain pair in seven templates, where the meaning is "in at least one of the two". The readers took this as the templates' ordinary wording.

## Results at v0.2.0

The rules as on `main` at `a433371` (unchanged since `v0.2.0`) and the model file in `web/model/` (sha256 `3558b300…`), scored once, on 21 December 2026.
Figures are correct / abstained / wrong, in per cent, on the written questions (the template question of each form is left out, as everywhere).
The files the figures are read from are in `scores/`; they hold totals only.
One line of them is not what the scorer prints today, for two reasons.
When these files were written, "Same answer" and "Different answers" compared the two scored answers as text, so the same people given in another order counted as different answers; and two results counted as the same whenever neither held an answer of the right answer's type.
Since 22 December 2026 the scored answers are compared as sets, and a pair with no answer of the right type is the same only if the two results show the same thing (`sameReading` in `mcp/eval/score.ts`).
Counts from the kept answers, with the rules of each scoring and nothing scored, say what the two move in "Same answer".
The old way of counting, run again, gives the figure in the file for every one of the thirty files, which is the check that the counts are of the same thing.

| Questions | "Same answer" in the file | The same people in another order | No answer of the type, and different things shown | By the rule of today |
| --- | --- | --- | --- | --- |
| The set | 1,441 | +1 | 0 | 1,442 |
| Typing errors in names | 966 | 0 | 0 | 966 |
| Typing errors in words | 1,208 | +1 | -1 | 1,208 |
| The second wording | 1,454 (1,453 in the two later scorings) | +1 | 0 | 1,455 (1,454) |
| Nothing like it asked before (`apart: form`) | 1,309 | +1 | 0 | 1,310 |
| Limited to seasons | 634 | +1 | 0 | 635 |

The four other parts (no season limit, `apart: seasons`, and the two of the first set's test split) do not move.
Each pair that moves to "Same answer" is one both answer rightly, so wherever the third column says +1, "of which correct" would be 1 higher and "the model right in" and "the rules right in" each 1 lower.
No correct, abstained or wrong figure depends on it.
The "Two readings" column further down is the panel's count, and a mend to the panel moved it by one; the note under that table says how.
The rest is what `train/bench.ts` printed, but for the line of each that says where the model's answers are kept, the third from its end: in the first scoring's files the place on the scoring machine was shortened to the place from the repository's root, and in the two folders of later scorings the line was written by hand.

| Questions | The rules alone | The model alone | The rules, and the model where the rules have no answer |
| --- | --- | --- | --- |
| This set, 1,600 | 93.2 / 3.3 / 3.6 | 94.6 / 0.3 / 5.1 | 95.7 / 0.0 / 4.3 |
| The first set's test split, 640 | 95.5 / 1.1 / 3.4 | 92.3 / 1.4 / 6.3 | 96.4 / 0.2 / 3.4 |
| This set, typing errors in words, 1,600 | 89.8 / 5.7 / 4.5 | 81.1 / 5.4 / 13.4 | 93.4 / 0.7 / 5.9 |
| The first set's test split, the same, 639 | 90.9 / 5.0 / 4.1 | 82.8 / 4.7 / 12.5 | 95.0 / 0.5 / 4.5 |
| This set, typing errors in names, 1,138 | 89.3 / 6.0 / 4.7 | 91.7 / 1.9 / 6.3 | 93.8 / 0.4 / 5.8 |
| The first set's test split, the same, 455 | 92.5 / 2.6 / 4.8 | 89.9 / 2.4 / 7.7 | 94.5 / 0.4 / 5.1 |
| This set, the second wording (Sonnet), 1,600 | 93.6 / 3.1 / 3.3 | 95.1 / 0.6 / 4.3 | 95.9 / 0.5 / 3.6 |

The two sets are not made up alike (see "How it was drawn"), so they are compared part by part:

| Part | Set | Questions | The rules alone | The model alone | The rules, then the model |
| --- | --- | --- | --- | --- | --- |
| No season limit | this set | 895 | 94.3 / 1.8 / 3.9 | 93.9 / 0.4 / 5.7 | 95.5 / 0.0 / 4.5 |
| No season limit | first set, test | 490 | 95.1 / 1.2 / 3.7 | 91.0 / 1.6 / 7.3 | 96.1 / 0.2 / 3.7 |
| Limited to seasons | this set | 705 | 91.8 / 5.1 / 3.1 | 95.5 / 0.1 / 4.4 | 95.9 / 0.0 / 4.1 |
| Limited to seasons | first set, test | 150 | 96.7 / 0.7 / 2.7 | 96.7 / 0.7 / 2.7 | 97.3 / 0.0 / 2.7 |
| Nothing like it asked before (`apart: form`) | this set | 1,450 | 93.3 / 3.2 / 3.5 | 94.7 / 0.3 / 5.0 | 95.8 / 0.0 / 4.2 |
| Asked before in other seasons (`apart: seasons`) | this set | 150 | 92.0 / 4.0 / 4.0 | 93.3 / 0.0 / 6.7 | 94.7 / 0.0 / 5.3 |

By style, the rules alone and then with the model, on this set and on the first set's test split:

| Style | The rules, this set | The rules, first test | Rules then model, this set | Rules then model, first test | Rules then model, second wording |
| --- | --- | --- | --- | --- | --- |
| plain | 99.4 / 0.0 / 0.6 | 100.0 / 0.0 / 0.0 | 99.4 / 0.0 / 0.6 | 100.0 / 0.0 / 0.0 | 99.4 / 0.0 / 0.6 |
| terse | 96.6 / 0.9 / 2.5 | 97.7 / 1.6 / 0.8 | 97.2 / 0.0 / 2.8 | 98.4 / 0.8 / 0.8 | 96.6 / 2.2 / 1.3 |
| casual-names | 99.1 / 0.6 / 0.3 | 96.9 / 2.3 / 0.8 | 99.7 / 0.0 / 0.3 | 99.2 / 0.0 / 0.8 | 98.1 / 0.0 / 1.9 |
| chatty | 85.9 / 6.3 / 7.8 | 90.6 / 0.8 / 8.6 | 90.9 / 0.0 / 9.1 | 91.4 / 0.0 / 8.6 | 95.0 / 0.3 / 4.7 |
| reworded | 85.0 / 8.4 / 6.6 | 92.2 / 0.8 / 7.0 | 91.3 / 0.0 / 8.8 | 93.0 / 0.0 / 7.0 | 90.3 / 0.0 / 9.7 |

What the figures say:

- **The system as shipped (the rules, then the model) scores 95.7% here against 96.4% on the first set's test split**, and like for like 95.5% against 96.1% without a season limit and 95.9% against 97.3% with one.
  So the old figure flattered the system by something under one point to a point and a half.
  That is about the size of the noise: questions come five to a form, and a rough allowance is 1.5 points either way on this set and 2 on the old split (an estimate, not worked out from the rows).
- **The rules alone lose more: 95.5% to 93.2%.**
  Nearly all of it is questions they now decline, not wrong answers (1.1% to 3.3% declined, 3.4% to 3.6% wrong), and it is in the chatty and reworded styles and in questions limited to seasons.
  The rules were written against the first set's dev split and judged on its test split, and that is where the flattery was.
- **The model alone scores higher here than on the old test split, 94.6% against 92.3%**, and higher than the rules alone, as it did on the late set.
  Its figure shows no flattery.
- **The model adds more behind the rules here than on the old split**: 2.5 points of correct answers (93.2% to 95.7%) against 0.9 (95.5% to 96.4%), and the questions left unanswered go from 3.3% to 0.0%.
  The price is wrong answers, 3.6% to 4.3%.
- **The second wording, by another model, gives the same picture within a few tenths** (95.9% against 95.7% together), so the result does not rest on one model's way of wording a question.
  Its chatty questions are easier for the rules than the first wording's (92.8% against 85.9%), its reworded ones no easier (83.4% against 85.0%).

## After v0.2.0: the model beside the rules

At `v0.2.0` the model was asked only where the rules had no answer, so a wrong answer from the rules stood.
On this set the rules gave about 57 wrong answers, and for at least 42 of them the model had the right one and was not asked.
Now the model reads every question (`rulesThenModel` in `mcp/src/core/fallback.ts`).
Where the two readings give different answers the Ask panel shows one and switches to the other at a click.
The rules' reading comes first, unless the rules read nothing by some word of the question and saw no typing error in it; then the model's does.

That rule was chosen on dev and on the kept-back and late questions (`train/README.md`), then scored here on 22 December 2026 with the rules at `66cc14c` and the model's answers as kept from the first scoring.
"Shown first" is correct / abstained / wrong for the reading the panel shows first; the last column is how many questions have the right answer in the other reading, a click away.

| Questions | At `v0.2.0` | Shown first now | Two readings | Right in the other |
| --- | --- | --- | --- | --- |
| This set, 1,600 | 95.7 / 0.0 / 4.3 | 96.1 / 0.0 / 3.9 | 102 | 37 |
| This set, the second wording (Sonnet), 1,600 | 95.9 / 0.5 / 3.6 | 96.2 / 0.5 / 3.3 | 94 | 34 |
| This set, typing errors in words, 1,600 | 93.4 / 0.7 / 5.9 | 93.4 / 0.7 / 5.9 | 226 | 44 |
| This set, typing errors in names, 1,138 | 93.8 / 0.4 / 5.8 | 93.8 / 0.4 / 5.8 | 88 | 38 |
| No season limit, 895 | 95.5 / 0.0 / 4.5 | 96.0 / 0.0 / 4.0 | 69 | 24 |
| Limited to seasons, 705 | 95.9 / 0.0 / 4.1 | 96.2 / 0.0 / 3.8 | 33 | 13 |
| The first set's test split, 640 | 96.4 / 0.2 / 3.4 | 95.6 / 0.2 / 4.2 | 53 | 22 |

The table is as scored, and four figures of it are one lower in the panel as it is now.
On one question of the set, which is in both copies with typing errors too, the two readings were each a count asked of several people at once, with the same number for each person in both, and both were wrong.
The panel took the two for different answers and offered the second; since 22 December 2026 it takes them for the same (`sameAnswer` in `mcp/src/core/answer.ts`).
Counts from the kept answers, with nothing scored, say what that moves: "Two readings" is 101 on the set, 225 and 87 on its copies with typing errors, and 68 with no season limit.
The other rows, "Right in the other" and every correct, abstained and wrong figure stay as they are.

What the figures say:

- **Which reading comes first is worth little: 0.4 of a point here** (1,537 questions right at first, against 1,531 with the rules always first).
  That is six questions, inside the noise, and on the first set's test split, which the rules were judged against 32 times, it costs 0.8.
  On the kept-back and late questions it had looked like a point (`train/README.md`); a sign picked on one set of questions shrinks on the next.
- **The second reading is worth a lot more.**
  On 100 of the 102 questions where the two differ, one of them is right (of 101, in the panel as it is now).
  So the right answer is shown first or is one click away on 98.4% of this set, against 95.7% shown and nothing to switch to at `v0.2.0`.
- **Typing errors change nothing**, by construction: a question the rules had to respell stays theirs.
  A first try without that guard lost 2.1 points on the copy with typing errors in words (93.4% to 91.3%), which is how the guard came to be; see the log below.
- **The rules alone are unchanged on this set** (93.2 / 3.3 / 3.6) after the fix to "him" and "her" of 22 December; on the second wording one question moved from right to wrong (93.6% to 93.5%).

## Using it

```
python3 eval/test2/build_forms.py           # work out the gold answers again, after a change to the graph
python3 eval/test2/build_forms.py --check   # gold answers up to date, and every form still apart as marked
python3 eval/assemble.py --set test2        # check phrasings/, write questions.jsonl
python3 eval/typos.py --set test2           # the copies with typing errors
python3 eval/test2/part.py                  # questions.jsonl split into parts, in parts/, for scoring one part
SET=test2 train/helpers/test_score.sh shipped   # the model in web/model/ and the rules, on all of it; then add a row to the table below
make -C mcp bench ARGS="--split test --questions ../eval/test2/questions.jsonl --mode rules"
bun train/bench.ts --weights web/model/needle3-housewives.cact --tools web/model/tools.json --split test --questions eval/test2/questions.jsonl
```

Every row is `test`, so the scorers print totals for it and never a question, a call or an answer.

## The rules for keeping it clean

- Tune on the first set's `dev` split, never on this.
- Score it rarely, for a state that is to be shipped or compared, and write down each time it is scored and why, in the table below.
- Nobody who changes the rules, the training data or the model opens `phrasings/`, `questions*.jsonl` or `parts/` here, nor `forms.jsonl` and `batches/` (a form's template is its question in stock words), nor a file ending `.test.json` in which a scorer keeps a model's answers (its keys are the questions).
- The training forms stay apart from it: `train/build_forms.py` leaves its forms out of any later draw, and `train/assemble.py` refuses a training question that is one of its questions.

| When | What was scored | Why |
| --- | --- | --- |
| 21 Dec 2026, 8:37 PM to 10:29 PM New York time | The rules at `a433371` and the model in `web/model/`: alone and together, on the set, its two copies with typing errors, its parts, and the second wording. One run of `SET=test2 train/helpers/test_score.sh shipped`; totals in `scores/`. | The first scoring: what `v0.2.0` scores on questions nothing was tuned against. No change to the rules, the training data or the model followed from it. |
| 22 Dec 2026, 12:40 AM New York time | The rules at `6ce7e0d` with the model's answers as kept from the first scoring: the same sets, and which reading the panel shows first. Totals in `scores/beside-the-rules-first-try/`. | To confirm a rule for which reading comes first that had been chosen on the kept-back and late questions: the model's where the rules read nothing by a word, or where the model chose another lookup. This set: 96.3 / 0.0 / 3.8. Two things followed. The copy with typing errors in words fell from 93.4% to 91.3%, so a guard was added (a question the rules had to respell stays theirs) and checked on dev's copies with typing errors. And "another lookup" was dropped, because it pointed the other way on dev. Both changes were decided on dev and the kept-back questions, but the first was prompted by this set's totals. |
| 22 Dec 2026, 1:11 AM New York time | The rules at `66cc14c`, the same way. Totals in `scores/beside-the-rules/`. | The rule as it ships: the model's reading first only where the rules read nothing by a word and saw no typing error. This set: 96.1 / 0.0 / 3.9. Nothing was changed after it. |
| 22 Dec 2026, 2:15 PM and 2:27 PM New York time | Not a scoring, but a small count of an outcome. From the kept answers, the questions the rules and the model both answer where neither result holds an answer of the right answer's type, which are questions both answer wrongly; of those, the ones where the two results show different things; and of those, the ones where the two results are equal to the letter: 6, 1 and 0 on the set; 7, 2 and 0 on its copy with typing errors in words and 6, 1 and 0 on its copy with typing errors in names; 1, 0 and 0 on the second wording. | A change to how the scorers tell "the same answer" (see above) could move one line of the files in `scores/`; this says by how much, without a scoring. No row was shown. Nothing was changed after it. |
| 22 Dec 2026, 4:58 PM to 5:00 PM New York time | Not a scoring, but a small count of an outcome, as in the row above. From the kept answers, the questions on which the panel's rule for "the same answer" (`sameAnswer`) gives another verdict after a mend to it than before: 1 on the set, 1 on each of its copies with typing errors, none on the second wording and none on the first set's test split; of the parts, the one is in "no season limit" and in `apart: form`. On each, the two readings are a count asked of several people at once, and they now count as the same. The scorers' rule changes on the same questions. The outcome of the reading shown first changes on none. The model's reading had been shown first on the one in the set, and the rules' on its copies. | The panel offered a second reading that gave each person the same number as the first. The mend was made before the count, from a case in the tests; this says what it moves in the figures above, without a scoring. No row was shown. Nothing was changed after it. |
| 22 Dec 2026, 6:17 PM to 6:21 PM New York time | Not a scoring, but a small count of an outcome, as in the two rows above. From the kept answers, with the rules of each of the three scorings (`a433371`, `6ce7e0d`, `66cc14c`): the questions the rules and the model both answer whose two scored answers are equal as sets and not as text, and how many of those both answer rightly; and "Same answer" by the rule of today. 1 on the set, none on the copy with typing errors in names, 1 on the copy with typing errors in words, 1 on the second wording, 1 on the part with nothing like it asked before and 1 on the part limited to seasons, the same at all three scorings and each one answered rightly by both. "Same answer" as the files were counted came out as the file has it in all thirty files. | The note under "Results at v0.2.0" gave one of the two reasons the tracked "Same answer" line is not today's, the one about results with no answer of the right type. The files were also written while the scored answers were compared as text, and nothing had counted what that moves. No rule, training data or model was changed for it, and no question, call or answer was printed. |
