"""One row for each tuned model that has been scored: train/out/runs.csv, and a table on screen.

    python3 train/table.py

Reads what train/score.sh wrote for each model (train/out/fit.NAME.txt and
train/out/bench.NAME.dev.txt). The columns:

  seen, held     of 380 training questions each, how many got the labelled call exactly:
                 "seen" were trained on, "held" were held back by the trainer
  quiet          of the held-back messages that should get no call ("what's the weather"),
                 how many the model made none on
  correct, abstained, wrong
                 the model alone on the 960 written dev questions, in percent
  +rules         the rules first and the model only where the rules abstain: correct and
                 wrong in percent (the rules alone are the first row)
  agree          of the dev questions both answer, the share on which they give the same
"""
import csv
import glob
import os
import re

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")


def exact(text, group):
    m = re.search(rf"== {group} · \d+ questions ==\nthe labelled call exactly: (\d+)", text)
    return int(m.group(1)) if m else None


def quiet(text, group):
    m = re.search(rf"== {group} · \d+ questions ==\n.*\nmessages that should get no call: (\d+); the model made none on (\d+)", text)
    return f"{m.group(2)}/{m.group(1)}" if m else None


def way(text, name):
    m = re.search(rf"== {re.escape(name)} · dev · \d+ questions ==\n.*\nwritten \(five styles\)\s+\d+\s+([\d.]+)%\s+([\d.]+)%\s+([\d.]+)%", text)
    return [float(x) for x in m.groups()] if m else [None] * 3


rows = []
rules = None
for path in sorted(glob.glob(os.path.join(OUT, "bench.*.dev.txt")), key=os.path.getmtime):
    name = os.path.basename(path)[len("bench."):-len(".dev.txt")]
    bench = open(path, encoding="utf-8").read()
    fit_path = os.path.join(OUT, f"fit.{name}.txt")
    fit = open(fit_path, encoding="utf-8").read() if os.path.exists(fit_path) else ""
    tuned, both = way(bench, "tuned"), way(bench, "rules>tuned")
    if tuned[0] is None:
        continue
    rules = rules or way(bench, "rules")
    m = re.search(r"both answer: (\d+)\. Same answer: (\d+)", bench)
    agree = round(100 * int(m.group(2)) / int(m.group(1)), 1) if m else None
    rows.append([name, exact(fit, "seen"), exact(fit, "held"), quiet(fit, "held"), *tuned, both[0], both[2], agree])

head = ["model", "seen", "held", "quiet", "correct", "abstained", "wrong", "+rules correct", "+rules wrong", "agree"]
if rules:
    rows.insert(0, ["(rules alone)", "", "", "", *rules, rules[0], rules[2], ""])
with open(os.path.join(OUT, "runs.csv"), "w", newline="", encoding="utf-8") as f:
    csv.writer(f).writerows([head, *rows])
width = max([len(r[0]) for r in rows] + [5])
print(f"{'model':<{width}}  seen  held  quiet  correct  abst  wrong  +rules c  +rules w  agree")
for r in rows:
    cell = lambda v, w: f"{'' if v is None else v:>{w}}"  # noqa: E731
    print(f"{r[0]:<{width}}  {cell(r[1], 4)}  {cell(r[2], 4)}  {cell(r[3], 5)}  {cell(r[4], 7)}  {cell(r[5], 4)}  {cell(r[6], 5)}  {cell(r[7], 8)}  {cell(r[8], 8)}  {cell(r[9], 5)}")
