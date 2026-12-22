"""A writer's own check of a batch, run in the writer's folder:  python3 check.py

It reads forms.jsonl and questions.jsonl beside it and reports what assemble.py would: a
question that is missing, written twice, too short, the same as another, or that names its
own answer. It cannot tell whether a question means what its form means.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from assemble import load, problems  # noqa: E402  (a copy of eval/assemble.py)

forms = load(os.path.join(HERE, "forms.jsonl"))
path = os.path.join(HERE, "questions.jsonl")
try:
    written = load(path) if os.path.exists(path) else []
except json.JSONDecodeError as e:
    sys.exit(f"questions.jsonl is not one JSON object per line: {e}")
found, seen = problems(forms, written)
for fid, style, what in found[:80]:
    print(f"{fid} {style}: {what}")
if len(found) > 80:
    print(f"... and {len(found) - 80} more")
order = [w.get("form") for w in written]
if order != [f["id"] for f in forms for _ in range(5)] and not found:
    print("the questions are not in the order of forms.jsonl, five to a form")
    found.append(None)
print(f"{len(forms)} forms, {len(seen)} written questions, {len(found)} problems")
sys.exit(1 if found else 0)
