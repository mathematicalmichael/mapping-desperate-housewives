"""Split the second test set's questions into parts that can be scored one at a time.

    python3 eval/test2/part.py      # writes eval/test2/parts/*.jsonl and says how many rows each holds

  apart-form.jsonl      forms that nothing asked before is the same as
  apart-seasons.jsonl   one-step questions about people asked of before, in other seasons
  limited.jsonl         forms limited to seasons
  unlimited.jsonl       forms with no season limit

The scorers print only totals for this set, so a part is scored by giving its file:
    bun train/bench.ts --rules-only --split test --questions eval/test2/parts/limited.jsonl
The same four parts are written for the first set's test split, as first-*.jsonl, so that
the two sets can be compared part by part. Template questions are in each file; the scorers
keep them out of the headline as they do everywhere.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "parts")


def load(path):
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def write(name, rows):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows))
    written = sum(r["style"] != "template" for r in rows)
    print(f"{name:26} {written:5} written questions, {len({r['form'] for r in rows}):4} forms")


def main():
    os.makedirs(OUT, exist_ok=True)
    second = load(os.path.join(HERE, "questions.jsonl"))
    first = [r for r in load(os.path.join(HERE, "..", "questions.jsonl")) if r["split"] == "test"]
    limited = lambda r: bool(r["asks"].get("seasons"))  # noqa: E731
    write("apart-form.jsonl", [r for r in second if r["apart"] == "form"])
    write("apart-seasons.jsonl", [r for r in second if r["apart"] == "seasons"])
    write("limited.jsonl", [r for r in second if limited(r)])
    write("unlimited.jsonl", [r for r in second if not limited(r)])
    write("first-limited.jsonl", [r for r in first if limited(r)])
    write("first-unlimited.jsonl", [r for r in first if not limited(r)])


if __name__ == "__main__":
    main()
