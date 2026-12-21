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
SCHEMA_PATH = Path(__file__).resolve().parent / "schema.json"

# What the graph may contain is stated once, in schema.json: the query code in
# mcp/ reads the same file. Change the vocabulary there, not here.
with open(SCHEMA_PATH, encoding="utf-8") as _f:
    SCHEMA = json.load(_f)

GROUPS = set(SCHEMA["groups"])
TYPES = set(SCHEMA["types"])
# kind refines type: kind -> the type it goes with.
KINDS = {kind: spec["type"] for kind, spec in SCHEMA["kinds"].items()}
# A directed kind reads from source to target (here the source is the parent,
# the employer or the killer of the target). Two people have at most one
# relationship of each kind, and it is stored once: the reverse reading
# ("child of", "works for", "killed by") is never a record of its own. Only a
# kind marked both_ways may exist both ways round for one pair (the boss can
# change); the others cannot.
DIRECTED = {kind for kind, spec in SCHEMA["kinds"].items() if spec.get("directed")}
BOTH_WAYS = {kind for kind, spec in SCHEMA["kinds"].items() if spec.get("both_ways")}
# Relationships and characters are dated by a numbered period (here the season).
PERIODS = set(range(SCHEMA["period"]["first"], SCHEMA["period"]["last"] + 1))
EVIDENCE_KEYS = ("episode", "source", "section", "quote", "claim")


def schema_problems(schema=SCHEMA):
    """Problems in schema.json itself (empty when it is sound)."""
    found = []
    period = schema["period"]
    name, first, last = period.get("name"), period.get("first"), period.get("last")
    if not (isinstance(name, str) and name.isascii() and name.isalpha() and name.islower()):
        found.append(f"schema: period name {name!r} must be one word of lower-case letters")
    if not all(type(n) is int for n in (first, last)) or not 0 <= first <= last:
        found.append(f"schema: period range {first!r} to {last!r} must be whole numbers from 0 up, first not after last")
    for key in ("terms", "roles"):
        labels = [entry["label"] for entry in schema[key]]
        for label in sorted({l for l in labels if labels.count(l) > 1}):
            found.append(f"schema: {key} has more than one entry labelled {label!r}")
    types = set(schema["types"])
    for kind, spec in schema["kinds"].items():
        if spec["type"] not in types:
            found.append(f"schema: kind {kind!r} has unknown type {spec['type']!r}")
        if spec.get("directed") and not (spec.get("forward") and spec.get("reverse")):
            found.append(f"schema: directed kind {kind!r} needs a forward and a reverse reading")
        if spec.get("both_ways") and not spec.get("directed"):
            found.append(f"schema: kind {kind!r} is both_ways but not directed")
        former = spec.get("former")
        if former is not None:
            earlier = schema["kinds"].get(former)
            if earlier is None or former == kind:
                found.append(f"schema: kind {kind!r} is the former of {former!r}, which is not another kind")
            elif earlier["type"] != spec["type"] or earlier.get("directed") or spec.get("directed") or earlier.get("former"):
                found.append(f"schema: kind {kind!r} is the former of {former!r}: both must be of one type and undirected, and {former!r} not itself a former kind")
    for term in schema["terms"]:
        if term["type"] not in types:
            found.append(f"schema: term {term['label']!r} has unknown type {term['type']!r}")
        for kind in term.get("kinds", []):
            if schema["kinds"].get(kind, {}).get("type") != term["type"]:
                found.append(f"schema: term {term['label']!r} names kind {kind!r}, which is not a {term['type']} kind")
    # A term may say which end of its kind's record is the subject of its verbs and
    # phrases ("killed", "took the life of": the killer, the record's source). That is
    # said of one directed kind, and each end needs a word to answer with: a role of
    # that kind on each side that no pattern narrows ("victims", "killed by").
    for term in schema["terms"]:
        subject = term.get("subject")
        if subject is None:
            continue
        kinds = term.get("kinds", [])
        if subject not in ("source", "target"):
            found.append(f"schema: term {term['label']!r} has the subject {subject!r}, which must be 'source' or 'target'")
        elif len(kinds) != 1 or not schema["kinds"].get(kinds[0], {}).get("directed"):
            found.append(f"schema: term {term['label']!r} has a subject, so it must name one kind, and a directed one")
        else:
            for side in ("source", "target"):
                if not any(r["kind"] == kinds[0] and r.get("side") == side and not r.get("pattern") for r in schema["roles"]):
                    found.append(f"schema: term {term['label']!r} has a subject, but no role of {kinds[0]!r} on the {side} side without a pattern names that end")
    # A term may list those of its words that name the tie itself and never a person in
    # it ("job", "work", "career"). Each must be one of the term's own words.
    for term in schema["terms"]:
        ties = term.get("ties")
        if ties is None:
            continue
        if not isinstance(ties, str) or not ties.split():
            found.append(f"schema: term {term['label']!r} has ties that are not a list of words in one string")
            continue
        own = set(term["words"].split())
        for word in ties.split():
            if word not in own:
                found.append(f"schema: term {term['label']!r} lists the tie {word!r}, which is not one of its words")
    for role in schema["roles"]:
        spec = schema["kinds"].get(role["kind"])
        if spec is None:
            found.append(f"schema: role {role['label']!r} names unknown kind {role['kind']!r}")
        elif role.get("side") and not spec.get("directed"):
            found.append(f"schema: role {role['label']!r} has a side, but {role['kind']!r} is not directed")
    # A word that takes its kind from the kind word before it ("affair partner") keeps
    # the meaning of its own term when it stands alone, so it must be a word of one.
    term_words = {word for term in schema["terms"] for word in term["words"].split()}
    for word in schema["questions"].get("takes_kind_before", "").split():
        if word not in term_words:
            found.append(f"schema: questions.takes_kind_before has {word!r}, which is not a word of any term")
    # A phrase is a kind, or one end of a kind, said in more than one word ("went out
    # with", "killed by"). It reads as its term or role by way of that entry's first
    # word, and like a word it belongs to one entry only.
    # A group has phrases too ("bad guys"), listed apart in group_phrases under the
    # group's name, and a phrase belongs to one term, role or group.
    seen = {}
    listed = [(f"{key} {entry['label']!r}", entry.get("phrases", [])) for key in ("terms", "roles") for entry in schema[key]]
    for group, phrases in schema.get("group_phrases", {}).items():
        if group not in schema["groups"]:
            found.append(f"schema: group_phrases names {group!r}, which is not a group")
        listed.append((f"group_phrases {group!r}", phrases if isinstance(phrases, list) else [phrases]))
    for where, phrases in listed:
        for phrase in phrases:
            parts = phrase.split() if isinstance(phrase, str) else []
            if len(parts) < 2 or phrase != " ".join(parts) or not all(part.isalpha() and part.islower() for part in parts):
                found.append(f"schema: {where} has the phrase {phrase!r}, which must be two or more lower-case words with one space between")
            elif phrase in seen:
                found.append(f"schema: the phrase {phrase!r} is in {seen[phrase]} and in {where}")
            else:
                seen[phrase] = where
    return found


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
        if c["seasons"] != sorted(set(c["seasons"])) or not set(c["seasons"]) <= PERIODS:
            found.append(f"{where}: seasons must be sorted, unique and within {min(PERIODS)}-{max(PERIODS)}")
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
        if "kind" not in r:
            found.append(f"{where}: has no kind; for type {r['type']!r} it is one of "
                         f"{', '.join(k for k, t in KINDS.items() if t == r['type'])}")
        if "kind" in r and KINDS.get(r["kind"]) != r["type"]:
            found.append(f"{where}: kind {r['kind']!r} does not go with type {r['type']!r}")
        if r["seasons"] != sorted(set(r["seasons"])) or not set(r["seasons"]) <= PERIODS:
            found.append(f"{where}: seasons must be sorted, unique and within {min(PERIODS)}-{max(PERIODS)}")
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
    issues = schema_problems() + problems(graph)
    for issue in issues:
        print(issue, file=sys.stderr)
    print(
        f"{len(graph['characters'])} characters, "
        f"{len(graph['relationships'])} relationships, {len(issues)} problems"
    )
    sys.exit(1 if issues else 0)
