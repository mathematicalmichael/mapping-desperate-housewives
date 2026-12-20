"""Read, write and sanity-check the knowledge graph database (graph.json).

graph.json is the single source of truth for the graph: index.html fetches it
at load time and the scripts in this directory read and write it through this
module, so the file always keeps the same diff-friendly layout:

- one field per line for each relationship, and for each character that
  carries evidence (a character without evidence stays on one line)
- one piece of evidence per line

Run `python graphdb.py` (or `make check`) to validate the file and rewrite it
in that canonical layout.
"""
import json
import sys
from pathlib import Path

GRAPH_PATH = Path(__file__).resolve().parent / "graph.json"

GROUPS = {"housewife", "neighbor", "spouse", "child", "romance", "antagonist",
          "family", "employer", "outsider", "narrator"}
TYPES = {"neighbor", "family", "romantic", "antagonistic", "employment"}
# kind refines type. parent, employer and killer are directed: the source is
# the parent / employer / killer of the target.
KINDS = {
    "spouse": "family", "ex-spouse": "family", "parent": "family", "sibling": "family",
    "in-law": "family", "other-family": "family",
    "dating": "romantic", "affair": "romantic",
    "friend": "neighbor", "neighbor": "neighbor",
    "rival": "antagonistic", "enemy": "antagonistic", "killer": "antagonistic",
    "employer": "employment", "coworker": "employment", "professional": "employment",
}
# Two people have at most one relationship of each kind, and it is stored once:
# "child of", "works for" and "killed by" are read off the parent, employer and
# killer edges, never stored. Only an employer edge may exist both ways round
# (the boss can change); a parent or a killer cannot.
DIRECTED = {"parent", "employer", "killer"}
BOTH_WAYS = {"employer"}
EVIDENCE_KEYS = ("episode", "source", "section", "quote", "claim")


def load(path=GRAPH_PATH):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _inline(value):
    return json.dumps(value, ensure_ascii=False)


def _block(record, indent="    "):
    lines = []
    for key, value in record.items():
        if key == "evidence" and value:
            items = ",\n".join(f"{indent}    {_inline(item)}" for item in value)
            lines.append(f'{indent}  "evidence": [\n{items}\n{indent}  ]')
        else:
            lines.append(f"{indent}  {_inline(key)}: {_inline(value)}")
    return indent + "{\n" + ",\n".join(lines) + "\n" + indent + "}"


def dumps(graph):
    extra = set(graph) - {"characters", "relationships"}
    if extra:
        raise ValueError(f"unexpected top-level keys: {sorted(extra)}")

    characters = ",\n".join(
        _block(c) if "evidence" in c else f"    {_inline(c)}" for c in graph["characters"])
    relationships = ",\n".join(_block(r) for r in graph["relationships"])
    return (
        "{\n"
        f'  "characters": [\n{characters}\n  ],\n'
        f'  "relationships": [\n{relationships}\n  ]\n'
        "}\n"
    )


def save(graph, path=GRAPH_PATH):
    with open(path, "w", encoding="utf-8") as f:
        f.write(dumps(graph))


def status_of(record):
    """verified: every season has evidence; partial: some do; unverified: none."""
    import corpus

    covered = {corpus.episodes()[e["episode"]]["season"]
               for e in record.get("evidence", []) if e.get("episode") in corpus.episodes()}
    seasons = set(record["seasons"])
    if seasons and seasons <= covered:
        return "verified"
    return "partial" if covered & seasons else "unverified"


def _evidence_problems(record, where):
    import corpus

    found = []
    for i, item in enumerate(record["evidence"]):
        at = f"{where} evidence[{i}]"
        if set(item) != set(EVIDENCE_KEYS) or not all(item.values()):
            found.append(f"{at}: must have exactly {', '.join(EVIDENCE_KEYS)}, all non-empty")
            continue
        problem = corpus.quote_problem(item["episode"], item["source"], item["section"], item["quote"])
        if problem:
            found.append(f"{at}: {problem}")
        elif corpus.episodes()[item["episode"]]["season"] not in record["seasons"]:
            found.append(f"{at}: {item['episode']} is from a season the record is not placed in")
    if record.get("status") != status_of(record):
        found.append(f"{where}: status should be {status_of(record)!r}")
    return found


def problems(graph):
    """Return a list of problems (empty when the graph is sound)."""
    found = []
    seen = set()
    for c in graph["characters"]:
        where = f"character {c['id']}"
        if c["id"] in seen:
            found.append(f"duplicate character id: {c['id']}")
        seen.add(c["id"])
        if c["group"] not in GROUPS:
            found.append(f"{where}: unknown group {c['group']!r}")
        if c["seasons"] != sorted(set(c["seasons"])) or not set(c["seasons"]) <= set(range(1, 9)):
            found.append(f"{where}: seasons must be sorted, unique and within 1-8")
        if "evidence" in c:
            found += _evidence_problems(c, where)
    characters = {c["id"]: c for c in graph["characters"]}

    seen = set()
    of_kind = {}
    for r in graph["relationships"]:
        where = f"relationship {r['id']}"
        if r["id"] in seen:
            found.append(f"duplicate relationship id: {r['id']}")
        seen.add(r["id"])
        if "kind" in r:
            pair = (r["source"], r["target"]) if r["kind"] in BOTH_WAYS else frozenset((r["source"], r["target"]))
            first = of_kind.setdefault((r["kind"], pair), r)
            mirrored = r["kind"] in DIRECTED and first["source"] != r["source"]
            if first is not r and mirrored:
                found.append(f"{where}: {first['id']} records {r['kind']} for these two the other "
                             f"way round; the source is the {r['kind']}, and only one can be right")
            elif first is not r:
                found.append(f"{where}: {first['id']} already records {r['kind']} for these two; "
                             f"add the seasons and evidence there")
        for end in ("source", "target"):
            if r[end] not in characters:
                found.append(f"{r['id']}: unknown {end} character {r[end]!r}")
        if r["type"] not in TYPES:
            found.append(f"{where}: unknown type {r['type']!r}")
        if "kind" in r and KINDS.get(r["kind"]) != r["type"]:
            found.append(f"{where}: kind {r['kind']!r} does not go with type {r['type']!r}")
        if r["seasons"] != sorted(set(r["seasons"])) or not set(r["seasons"]) <= set(range(1, 9)):
            found.append(f"{where}: seasons must be sorted, unique and within 1-8")
        if "evidence" in r:
            found += _evidence_problems(r, where)
    return found


def offscreen(graph):
    """Relationships placed in a season in which one of the two is not on screen.

    Not a problem: a tie to someone dead or gone belongs to a season that
    builds a storyline on it. The web app draws an edge only in seasons where
    both characters appear, so these are listed for whoever wants to check them.
    """
    characters = {c["id"]: c for c in graph["characters"]}
    found = []
    for r in graph["relationships"]:
        for end in ("source", "target"):
            missing = set(r["seasons"]) - set(characters.get(r[end], {}).get("seasons", r["seasons"]))
            if missing:
                found.append(f"{r['id']}: {r[end]} is not on screen in seasons {sorted(missing)}")
    return found


if __name__ == "__main__":
    graph = load()
    save(graph)
    issues = problems(graph)
    for issue in issues:
        print(issue, file=sys.stderr)
    print(
        f"{len(graph['characters'])} characters, "
        f"{len(graph['relationships'])} relationships, {len(issues)} problems"
    )
    sys.exit(1 if issues else 0)
