"""One row for each tuned model that has been scored: train/out/runs.csv, and a table on screen.

    python3 train/table.py [--bench DIR]

Reads what train/score.sh wrote for each model (train/out/fit.NAME.txt and
train/out/bench.NAME.dev.txt). With --bench the bench files are read from DIR: the place
to put scores worked out again from kept answers after the rules have changed, so that
every row is against the same rules. The columns:

  seen, held     of 380 training questions each, how many got the labelled call exactly:
                 "seen" were trained on, "held" were held back by the trainer
  quiet          of the held-back messages that should get no call ("what's the weather"),
                 how many the model made none on
  correct, abstained, wrong
                 the model alone on the 960 written dev questions, in percent
  +rules         the "rules>tuned" rows of train/bench.ts: correct and wrong in percent
                 (the rules alone are the first row). Up to v0.2.0 that was the rules
                 first and the model only where the rules abstain; since v0.3.0 it is the
                 reading the Ask panel shows first, which is the model's on some questions
                 both answer. Files scored before and after are not to be mixed in one table:
                 train/helpers/rescore.sh scores every model again with one bench.ts
  agree          of the dev questions both answer, the share on which they give the same
  words, names   the same dev questions with typing errors (eval/typos.py): two ordinary
                 words misspelt, or one word of a name. Correct and wrong in percent, for
                 the model alone and for the "rules>tuned" row (see +rules)
  unseen         written questions of the second draw of training forms (train/fresh.py),
                 which no rule was fitted to: the model alone, and the "rules>tuned" row
                 (see +rules). A model trained on the first draw alone has seen none of
                 them; one whose training file holds batches of the later draws
                 (closed-p40*) trained on part of them, and for it "kept back" is the
                 column to read
  kept back      the two batches of the second draw (b16, b17) that are in no training file
                 at all, so that a model trained on the later draws can be scored on them
  swapped        seen and held again, with every name in the question changed to one from
                 outside the show (train/swap.py)
"""
import csv
import glob
import os
import re
import sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
BENCH = sys.argv[sys.argv.index("--bench") + 1] if "--bench" in sys.argv else OUT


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
rules_seen = {}  # for each set, every figure the score files give for the rules alone
rules_typos = {}
rules_unseen = [None] * 3
rules_kept = [None] * 3
for path in sorted(glob.glob(os.path.join(BENCH, "bench.*.dev.txt")), key=os.path.getmtime):
    name = os.path.basename(path)[len("bench."):-len(".dev.txt")]
    if name.endswith((".typos-words", ".typos-names", ".unseen", ".kept")) or name.startswith("rules."):
        continue
    bench = open(path, encoding="utf-8").read()
    fit_path = os.path.join(OUT, f"fit.{name}.txt")
    fit = open(fit_path, encoding="utf-8").read() if os.path.exists(fit_path) else ""
    tuned, both = way(bench, "tuned"), way(bench, "rules>tuned")
    if tuned[0] is None:
        continue
    if way(bench, "rules")[0] is not None:
        rules = way(bench, "rules")
        rules_seen.setdefault("dev", set()).add(tuple(rules))
    m = re.search(r"both answer: (\d+)\. Same answer: (\d+)", bench)
    agree = round(100 * int(m.group(2)) / int(m.group(1)), 1) if m else None
    typos = []
    for kind in ("typos-words", "typos-names"):
        other = os.path.join(BENCH, f"bench.{name}.{kind}.dev.txt")
        text = open(other, encoding="utf-8").read() if os.path.exists(other) else ""
        alone, beside, plain = way(text, "tuned"), way(text, "rules>tuned"), way(text, "rules")
        typos += [alone[0], alone[2], beside[0], beside[2]]
        if plain[0] is not None:
            rules_typos[kind] = [plain[0], plain[2], plain[0], plain[2]]
            rules_seen.setdefault(kind, set()).add(tuple(plain))
    unseen_path = os.path.join(BENCH, f"bench.{name}.unseen.dev.txt")
    unseen_text = open(unseen_path, encoding="utf-8").read() if os.path.exists(unseen_path) else ""
    unseen = [*way(unseen_text, "tuned"), way(unseen_text, "rules>tuned")[0], way(unseen_text, "rules>tuned")[2]]
    if way(unseen_text, "rules")[0] is not None:
        rules_unseen = way(unseen_text, "rules")
        rules_seen.setdefault("unseen", set()).add(tuple(rules_unseen))
    # The kept-back set has two file names: train/score.sh's, and train/helpers/fresh_score.sh's with SET=kept.
    kept_path = os.path.join(BENCH, f"bench.{name}.kept.dev.txt")
    if not os.path.exists(kept_path):
        kept_path = os.path.join(BENCH, f"bench.{name}.fresh-kept.txt")
    kept_text = open(kept_path, encoding="utf-8").read() if os.path.exists(kept_path) else ""
    kept = [*way(kept_text, "tuned"), way(kept_text, "rules>tuned")[0], way(kept_text, "rules>tuned")[2]]
    if way(kept_text, "rules")[0] is not None:
        rules_kept = way(kept_text, "rules")
        rules_seen.setdefault("kept", set()).add(tuple(rules_kept))
    swap_path = os.path.join(OUT, f"fit.{name}.swap.txt")
    swap = open(swap_path, encoding="utf-8").read() if os.path.exists(swap_path) else ""
    rows.append([name, exact(fit, "seen"), exact(fit, "held"), quiet(fit, "held"), *tuned, both[0], both[2], agree, *typos,
                 exact(swap, "seen"), exact(swap, "held"), *unseen, *kept])

# The first row is the rules alone, read from the newest score file of each set. If the files do not all give
# the rules the same figures they were scored against different rules, and the rows are not to be compared.
mixed = sorted(k for k, v in rules_seen.items() if len(v) > 1)
if mixed:
    print(f"The score files give the rules alone more than one set of figures on: {', '.join(mixed)}. They were scored "
          "against different rules; train/helpers/rescore.sh scores every model again with the rules of this checkout.", file=sys.stderr)

head = ["model", "seen", "held", "quiet", "correct", "abstained", "wrong", "+rules correct", "+rules wrong", "agree",
        "words correct", "words wrong", "words +rules correct", "words +rules wrong",
        "names correct", "names wrong", "names +rules correct", "names +rules wrong", "swapped seen", "swapped held",
        "unseen correct", "unseen abstained", "unseen wrong", "unseen +rules correct", "unseen +rules wrong",
        "kept correct", "kept abstained", "kept wrong", "kept +rules correct", "kept +rules wrong"]
if rules:
    rows.insert(0, ["(rules alone)", "", "", "", *rules, rules[0], rules[2], "",
                    *rules_typos.get("typos-words", [None] * 4), *rules_typos.get("typos-names", [None] * 4), None, None, *rules_unseen, rules_unseen[0], rules_unseen[2], *rules_kept, rules_kept[0], rules_kept[2]])
with open(os.path.join(OUT, "runs.csv"), "w", newline="", encoding="utf-8") as f:
    csv.writer(f).writerows([head, *rows])
width = max([len(r[0]) for r in rows] + [5])
print(f"{'':<{width}}  {'training file':<17}  {'dev as written':<45}  {'two words misspelt':<22}  {'a name misspelt':<22}  swapped     unseen questions                       kept back")
print(f"{'model':<{width}}  seen  held  quiet  correct  abst  wrong  +rules c  +rules w  agree  alone c/w   +rules c/w  alone c/w   +rules c/w  seen  held  correct  abst  wrong  +rules c/w  correct  abst  wrong  +rules c/w")
for r in rows:
    cell = lambda v, w: f"{'' if v is None else v:>{w}}"  # noqa: E731
    pair = lambda a, b: f"{'' if a is None else f'{a:.0f}/{b:.0f}':>10}"  # noqa: E731
    print(f"{r[0]:<{width}}  {cell(r[1], 4)}  {cell(r[2], 4)}  {cell(r[3], 5)}  {cell(r[4], 7)}  {cell(r[5], 4)}  {cell(r[6], 5)}  {cell(r[7], 8)}  {cell(r[8], 8)}  {cell(r[9], 5)}"
          f"  {pair(r[10], r[11])}  {pair(r[12], r[13])}  {pair(r[14], r[15])}  {pair(r[16], r[17])}  {cell(r[18], 4)}  {cell(r[19], 4)}  {cell(r[20], 7)}  {cell(r[21], 4)}  {cell(r[22], 5)}  {pair(r[23], r[24])}  {cell(r[25], 7)}  {cell(r[26], 4)}  {cell(r[27], 5)}  {pair(r[28], r[29])}")
