"""Read, write and sanity-check the knowledge graph database (graph.json).

graph.json is the single source of truth for the graph: index.html fetches it
at load time and the scripts in this directory read and write it through this
module, so the file always keeps the same diff-friendly layout:

- one character per line
- one relationship per block, one field per line

Run `python graphdb.py` (or `make check`) to validate the file and rewrite it
in that canonical layout.
"""
import json
import sys
from pathlib import Path

GRAPH_PATH = Path(__file__).resolve().parent / "graph.json"


def load(path=GRAPH_PATH):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _inline(value):
    return json.dumps(value, ensure_ascii=False)


def dumps(graph):
    extra = set(graph) - {"characters", "relationships"}
    if extra:
        raise ValueError(f"unexpected top-level keys: {sorted(extra)}")

    characters = ",\n".join(f"    {_inline(c)}" for c in graph["characters"])
    relationships = ",\n".join(
        "    {\n"
        + ",\n".join(f"      {_inline(k)}: {_inline(v)}" for k, v in r.items())
        + "\n    }"
        for r in graph["relationships"]
    )
    return (
        "{\n"
        f'  "characters": [\n{characters}\n  ],\n'
        f'  "relationships": [\n{relationships}\n  ]\n'
        "}\n"
    )


def save(graph, path=GRAPH_PATH):
    with open(path, "w", encoding="utf-8") as f:
        f.write(dumps(graph))


def problems(graph):
    """Return a list of structural problems (empty when the graph is sound)."""
    found = []
    seen = set()
    for c in graph["characters"]:
        if c["id"] in seen:
            found.append(f"duplicate character id: {c['id']}")
        seen.add(c["id"])
    character_ids = seen

    seen = set()
    for r in graph["relationships"]:
        if r["id"] in seen:
            found.append(f"duplicate relationship id: {r['id']}")
        seen.add(r["id"])
        for end in ("source", "target"):
            if r[end] not in character_ids:
                found.append(f"{r['id']}: unknown {end} character {r[end]!r}")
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
