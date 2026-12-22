"""The evaluation questions again, with typing errors: a measure of how a way of answering
copes with what people really type.

    python3 eval/typos.py      # writes eval/questions.typos-words.jsonl and eval/questions.typos-names.jsonl
    python3 eval/typos.py --set test2      # the same for the second test set, in eval/test2/

Every question keeps its id, split, style and gold answer; only the text changes.

  typos-words   two words that are not part of a name each get one error
                ("Who was Bree Van de Kamp maried to in seaosn 3?")
  typos-names   one word of a name gets one error ("Who was Bree Van de Kmap married to?")

An error is one of: two neighbouring letters swapped, a letter dropped, a letter doubled,
a letter replaced by a neighbour on the keyboard. The first letter of a word is left
alone, as are words of fewer than four letters and anything with a digit in it. Which
words and which errors is drawn from the question's id, so the files come out the same
every time. Template questions are left out: nobody types those.

Score them with: bun train/bench.ts --weights MODEL.cact --questions eval/questions.typos-words.jsonl
"""
import hashlib
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
NEAR = {"a": "sq", "b": "vn", "c": "xv", "d": "sf", "e": "wr", "f": "dg", "g": "fh", "h": "gj", "i": "uo", "j": "hk",
        "k": "jl", "l": "k", "m": "n", "n": "bm", "o": "ip", "p": "o", "q": "w", "r": "et", "s": "ad", "t": "ry",
        "u": "yi", "v": "cb", "w": "qe", "x": "zc", "y": "tu", "z": "x"}


def err(word, rng):
    """One typing error in a word of four letters or more, never in its first letter."""
    i = rng.randrange(1, len(word))
    kind = rng.choice(["swap", "drop", "double", "near"])
    if kind == "swap" and i + 1 < len(word) and word[i] != word[i + 1]:
        return word[:i] + word[i + 1] + word[i] + word[i + 2:]
    if kind == "double":
        return word[:i] + word[i] + word[i:]
    if kind == "near" and word[i].lower() in NEAR:
        return word[:i] + rng.choice(NEAR[word[i].lower()]) + word[i + 1:]
    return word[:i] + word[i + 1:]


def main():
    with open(os.path.join(HERE, "..", "data", "graph.json"), encoding="utf-8") as f:
        graph = json.load(f)
    name_words = set()
    for c in graph["characters"]:
        for name in [c["name"], *c.get("aliases", [])]:
            name_words.update(w.lower() for w in re.findall(r"[A-Za-z]+", name))
    here = os.path.join(HERE, sys.argv[sys.argv.index("--set") + 1]) if "--set" in sys.argv else HERE
    with open(os.path.join(here, "questions.jsonl"), encoding="utf-8") as f:
        rows = [json.loads(line) for line in f if line.strip()]
    for which in ("words", "names"):
        out, skipped = [], 0
        for row in rows:
            if row["style"] == "template":
                continue
            rng = random.Random(int(hashlib.sha256(f"{which}:{row['id']}".encode()).hexdigest(), 16))
            parts = re.split(r"([A-Za-z]+)", row["q"])
            ok = [i for i, p in enumerate(parts) if i % 2 == 1 and len(p) >= 4 and (p.lower() in name_words) == (which == "names")]
            if not ok:
                skipped += 1
                continue
            for i in rng.sample(ok, min(len(ok), 2 if which == "words" else 1)):
                parts[i] = err(parts[i], rng)
            out.append({**row, "q": "".join(parts)})
        path = os.path.join(here, f"questions.typos-{which}.jsonl")
        with open(path, "w", encoding="utf-8") as f:
            f.write("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in out))
        print(f"typos-{which}: {len(out)} questions ({skipped} had no word to change)")


if __name__ == "__main__":
    main()
