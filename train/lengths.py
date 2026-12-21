"""How long is each training example, in the trainer's own tokens, and does the trainer accept it?

The trainer drops an example that is longer than --max-len, and one whose call does not
fit its tools, without stopping. This says how many it would drop, before a run is paid for.

    train/cactus.sh --python train/lengths.py train/out/closed.jsonl     (see cactus.sh)
"""
import sys

from cactus.model.finetune import _encode, read_examples, render_example
from cactus.model.tokenizer import get_tokenizer

path = sys.argv[1]
cap = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
tokenizer = get_tokenizer(16384)
lengths, targets, invalid, n = [], [], 0, 0
import json
with open(path, encoding="utf-8") as f:
    for line in f:
        example = json.loads(line)
        n += 1
        if not render_example(example)[2]:
            invalid += 1
            if invalid <= 5:
                print("does not fit its tools:", example["query"], json.dumps(example["answers"]))
            continue
        ids, mask = _encode(tokenizer, example)
        lengths.append(len(ids))
        targets.append(int(sum(mask)))
lengths.sort()
targets.sort()
at = lambda xs, p: xs[min(len(xs) - 1, int(p * len(xs)))]
print(f"{path}: {n} examples, {invalid} the trainer would drop as not fitting their tools")
print(f"whole example, tokens: shortest {lengths[0]}, median {at(lengths, .5)}, 99% under {at(lengths, .99)}, longest {lengths[-1]}; over {cap}: {sum(1 for x in lengths if x > cap)}")
print(f"what the model writes (reasoning and call), tokens: median {at(targets, .5)}, 99% under {at(targets, .99)}, longest {targets[-1]}")
