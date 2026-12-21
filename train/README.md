# Training Needle on this graph

Needle is the small model the Ask panel can run in the browser.
Out of the box it answers about one question in eight of the evaluation set correctly.
This folder holds what is needed to tune it: questions to learn from, the call each one should make, and the checks on both.

Nothing here is drawn from the evaluation set (`eval/`).
The forms are drawn apart from it, the writers of the questions were never shown it, and `assemble.py` refuses a question that is also an evaluation question.

## The steps

| Step | Command | What it writes |
| --- | --- | --- |
| Draw the forms | `python3 train/build_forms.py` | `forms.jsonl`: 1,080 things to ask, each with its answer, and `batches/` of 72 |
| Write the questions | writers follow `WRITING.md` | `phrasings/`: six wordings of every form, each with the words that say each part marked |
| Check and join them | `python3 train/assemble.py` | `questions.jsonl` |
| Label them | `python3 train/render.py` | `out/closed.jsonl` and `out/spans.jsonl`: the question, the tools, the call |
| Check the labels | `bun train/verify.ts closed` | how many labelled calls give the form's answer when the tools run them |
| Check the lengths | `train/cactus.sh --python train/lengths.py train/out/closed.jsonl` | how many examples the trainer would drop |
| Train | `train/cactus.sh finetune train/out/closed.jsonl --max-len 1024 --out train/out/closed.safetensors` | the adapter |
| Build | `train/cactus.sh build --lora train/out/closed.safetensors --out train/out/closed.cact` | the model file the browser engine loads |
| Score | `bun train/bench.ts --weights train/out/closed.cact` | correct, abstained and wrong on the evaluation questions, beside the rules |
| Fit | `bun train/fit.ts --weights train/out/closed.cact` | how often the model writes the labelled call, on questions it trained on and on those the trainer held back |

`train/run.sh closed 3` does the last three steps in one go and keeps a log.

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

Every use of `cactus-compute` goes through `train/cactus.sh`, which turns its usage reporting off and refuses to run if it is on.
The environment is managed with `uv` (`train/pyproject.toml`, `train/uv.lock`).
