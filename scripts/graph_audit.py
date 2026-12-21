"""Consistency checks on a merged graph that the validator does not make.

    python3 scripts/graph_audit.py [GRAPH.json]      (data/graph.json when no file is named)

Each heading is followed by the records it found. Nothing here is an error by itself: the lists are
for a reader to go through, and most entries are true of the show (a couple who dated, married and
divorced have three records whose seasons touch).
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

path = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "data" / "graph.json"
g = json.load(open(path, encoding="utf-8"))
chars = {c["id"]: c for c in g["characters"]}
rels = g["relationships"]

print("== relationships without kind")
for r in rels:
    if "kind" not in r:
        print(f"  {r['id']} type={r['type']} seasons={r['seasons']} status={r['status']}")

print("== same pair, same kind, more than one record")
pairs = defaultdict(list)
for r in rels:
    pairs[(frozenset((r["source"], r["target"])), r.get("kind"))].append(r)
for (pair, kind), rs in pairs.items():
    if len(rs) > 1:
        print(f"  {sorted(pair)} {kind}: " + ", ".join(f"{r['id']}{r['seasons']}" for r in rs))

print("== same pair: spouse / dating / ex-spouse / affair season overlap")
bypair = defaultdict(list)
for r in rels:
    bypair[frozenset((r["source"], r["target"]))].append(r)
for pair, rs in bypair.items():
    couple = [r for r in rs if r.get("kind") in ("spouse", "dating", "ex-spouse", "affair")]
    if len(couple) > 1:
        print(f"  {sorted(pair)}: " + "; ".join(f"{r['id']} {r['kind']}{r['seasons']}" for r in couple))

print("== id suffix disagrees with type or kind")
words = {"family": "family", "romantic": "romantic", "antagonistic": "antagonistic", "employment": "employment",
         "neighbor": "neighbor", "neighbors": "neighbor"}
kinds = {"spouse", "ex-spouse", "parent", "sibling", "in-law", "other-family", "dating", "affair", "friend",
         "rival", "enemy", "killer", "employer", "coworker", "professional"}
for r in rels:
    rid = r["id"]
    for k in sorted(kinds, key=len, reverse=True):
        if rid.endswith("-" + k):
            if r.get("kind") != k:
                print(f"  {rid}: kind={r.get('kind')} type={r['type']}")
            break
    else:
        last = rid.rsplit("-", 1)[-1]
        if last in words and words[last] != r["type"]:
            print(f"  {rid}: type={r['type']} kind={r.get('kind')}")
        elif last in ("friends",) and r.get("kind") != "friend":
            print(f"  {rid}: kind={r.get('kind')}")
        elif last in ("marriage", "married") and r.get("kind") != "spouse":
            print(f"  {rid}: kind={r.get('kind')}")

print("== descriptions naming a season")
for r in rels:
    if re.search(r"\bS\d\b|[Ss]eason \d|season (one|two|three|four|five|six|seven|eight)|final season|finale", r["description"]):
        print(f"  {r['id']} {r['seasons']}: {r['description']}")

print("== characters with no relationship")
linked = {r["source"] for r in rels} | {r["target"] for r in rels}
for c in g["characters"]:
    if c["id"] not in linked:
        print(f"  {c['id']} ({c['name']}) {c['seasons']} {c['group']}")

print("== relationship seasons outside both characters' seasons entirely")
for r in rels:
    for end in ("source", "target"):
        if not set(r["seasons"]) & set(chars[r[end]]["seasons"]):
            print(f"  {r['id']}: {r[end]} {chars[r[end]]['seasons']} vs {r['seasons']}")

print("== groups")
count = defaultdict(int)
for c in g["characters"]:
    count[c["group"]] += 1
print("  " + ", ".join(f"{k}={v}" for k, v in sorted(count.items())))
count = defaultdict(int)
for r in rels:
    count[(r["type"], r.get("kind"))] += 1
print("  " + ", ".join(f"{t}/{k}={v}" for (t, k), v in sorted(count.items(), key=str)))
print("== directed kinds whose source is younger-looking (child group) than target")
for r in rels:
    if r.get("kind") == "parent" and chars[r["source"]]["group"] == "child" and chars[r["target"]]["group"] != "child":
        print(f"  {r['id']}: {r['source']} -> {r['target']}")
