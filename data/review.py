"""Season-by-season factual review of the graph (review/season_N.json).

Each season of the show is reviewed separately. A review file gives a verdict,
with evidence quoted from the corpus, for every character and relationship that
graph.json places in that season, and proposes the ones that are missing.
review/README.md explains the rules; this script creates and checks the files.

    python review.py init N       write review/season_N.json with one empty entry
                                  per record graph.json lists for season N
    python review.py check [N..]  validate review files (all of them by default)
    python review.py status       one line of progress per review file
"""
import json
import sys
from pathlib import Path

import corpus
import graphdb

REVIEW_DIR = Path(__file__).resolve().parent / "review"
# The graph as it was when the reviews were made. Reviews are checked against
# it, and the merge starts from it, so both keep working after graph.json has
# been rewritten from the reviews.
BASE_PATH = REVIEW_DIR / "base.json"

VERDICTS = {
    "confirmed",   # holds in this season; evidence required
    "absent",      # checked, does not hold in this season; note required
    "unverified",  # plausible, but the sources do not settle it; note required
}
GROUPS, TYPES, KINDS = graphdb.GROUPS, graphdb.TYPES, graphdb.KINDS
# *_FIELDS may be proposed by a review; *_REQUIRED must all be given for a new record.
CHARACTER_FIELDS = ("name", "group", "aliases")
CHARACTER_REQUIRED = ("name", "group")
RELATIONSHIP_FIELDS = ("source", "target", "type", "kind", "description")
RELATIONSHIP_REQUIRED = RELATIONSHIP_FIELDS
QUOTE_LENGTH = (15, 500)


def review_path(season):
    return REVIEW_DIR / f"season_{season}.json"


def base_graph():
    return graphdb.load(BASE_PATH if BASE_PATH.exists() else graphdb.GRAPH_PATH)


def current_fields(record, fields):
    return {k: record[k] for k in (*fields, "seasons") if k in record}


def cmd_init(season):
    path = review_path(season)
    if path.exists():
        sys.exit(f"{path} already exists; delete it first if you really mean to start over")
    graph = base_graph()

    def entries(records, fields):
        return [{"id": r["id"], "current": current_fields(r, fields),
                 "verdict": None, "evidence": [], "note": ""}
                for r in records if season in r["seasons"]]

    review = {
        "season": season,
        "characters": entries(graph["characters"], CHARACTER_FIELDS),
        "relationships": entries(graph["relationships"], RELATIONSHIP_FIELDS),
    }
    REVIEW_DIR.mkdir(exist_ok=True)
    save(review, path)
    print(f"{path}: {len(review['characters'])} characters, "
          f"{len(review['relationships'])} relationships to review")


def save(review, path):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(review, f, ensure_ascii=False, indent=2)
        f.write("\n")


def check_evidence(entry, season, where, problems):
    evidence = entry.get("evidence", [])
    if not isinstance(evidence, list):
        problems.append(f"{where}: evidence must be a list")
        return
    for i, item in enumerate(evidence):
        at = f"{where} evidence[{i}]"
        missing = [k for k in ("episode", "source", "section", "quote", "claim") if not item.get(k)]
        if missing:
            problems.append(f"{at}: missing {', '.join(missing)}")
            continue
        extra = set(item) - {"episode", "source", "section", "quote", "claim"}
        if extra:
            problems.append(f"{at}: unexpected keys {sorted(extra)}")
        episode = corpus.episodes().get(item["episode"])
        if episode is None:
            problems.append(f"{at}: unknown episode {item['episode']!r}")
            continue
        if episode["season"] != season:
            problems.append(f"{at}: {item['episode']} is not a season {season} episode")
        if not QUOTE_LENGTH[0] <= len(item["quote"]) <= QUOTE_LENGTH[1]:
            problems.append(f"{at}: quote must be {QUOTE_LENGTH[0]}-{QUOTE_LENGTH[1]} "
                            f"characters, this one is {len(item['quote'])}")
        problem = corpus.quote_problem(item["episode"], item["source"], item["section"], item["quote"])
        if problem:
            problems.append(f"{at}: {problem}")


def season_text(season, _cache={}):
    """All episode text of a season, normalised, for checking that an alias is used."""
    if season not in _cache:
        _cache[season] = " ".join(
            corpus.normalize(text)
            for episode_id, entry in corpus.episodes().items() if entry["season"] == season
            for text in corpus.sections(episode_id).values())
    return _cache[season]


def check_aliases(aliases, season, where, problems):
    if not isinstance(aliases, list) or not all(isinstance(a, str) and a.strip() for a in aliases):
        problems.append(f"{where}: proposed aliases must be a list of names")
        return
    for alias in aliases:
        if corpus.normalize(alias) not in season_text(season):
            problems.append(f"{where}: alias {alias!r} is not used in any season {season} episode file")


def check_entries(review, kind, records, fields, required, allowed, season, known_characters, problems):
    by_id = {r["id"]: r for r in records}
    seen = set()
    for entry in review.get(kind, []):
        entry_id = entry.get("id")
        where = f"{kind} {entry_id!r}"
        if not entry_id or entry_id in seen:
            problems.append(f"{where}: missing or duplicate id")
            continue
        seen.add(entry_id)
        extra = set(entry) - {"id", "current", "verdict", "evidence", "note", "proposed"}
        if extra:
            problems.append(f"{where}: unexpected keys {sorted(extra)}")

        verdict = entry.get("verdict")
        if verdict not in VERDICTS:
            problems.append(f"{where}: verdict must be one of {sorted(VERDICTS)}, not {verdict!r}")
            continue
        check_evidence(entry, season, where, problems)
        if verdict == "confirmed" and not entry.get("evidence"):
            problems.append(f"{where}: confirmed needs at least one piece of evidence")
        if verdict != "confirmed" and not entry.get("note", "").strip():
            problems.append(f"{where}: {verdict} needs a note saying what was checked")

        proposed = entry.get("proposed") or {}
        unknown = set(proposed) - set(fields)
        if unknown:
            problems.append(f"{where}: proposed has unknown fields {sorted(unknown)}")
        for field, value in proposed.items():
            if field in allowed and value not in allowed[field]:
                problems.append(f"{where}: proposed {field} {value!r} is not one of {sorted(allowed[field])}")
        if "aliases" in proposed:
            check_aliases(proposed["aliases"], season, where, problems)

        record = by_id.get(entry_id)
        # Filling in a field the graph does not have yet (kind, aliases) needs no
        # justification; changing a value it has, or adding a record, does.
        changed = [f for f in proposed if record is None or (f in record and record[f] != proposed[f])]
        if changed and not entry.get("note", "").strip():
            problems.append(f"{where}: proposing {', '.join(changed)} needs a note saying why")

        if kind == "relationships":
            merged = {**(record or {}), **proposed}
            if verdict == "confirmed" and not merged.get("kind"):
                problems.append(f"{where}: a confirmed relationship needs proposed kind")
            if merged.get("kind") in KINDS and merged.get("type") in TYPES \
                    and KINDS[merged["kind"]] != merged["type"]:
                problems.append(f"{where}: kind {merged['kind']!r} goes with type "
                                f"{KINDS[merged['kind']]!r}, not {merged['type']!r}")

        if record is None:
            # A record the graph does not have yet: must be fully defined here.
            missing = [f for f in required if not proposed.get(f)]
            if missing:
                problems.append(f"{where}: not in graph.json, so proposed must give {', '.join(missing)}")
            if verdict != "confirmed":
                problems.append(f"{where}: a new record can only be proposed as confirmed")
        elif "current" in entry and entry["current"] != current_fields(record, fields):
            problems.append(f"{where}: 'current' no longer matches graph.json (do not edit it)")

        if kind == "relationships":
            merged = {**(record or {}), **proposed}
            for end in ("source", "target"):
                if merged.get(end) and merged[end] not in known_characters:
                    problems.append(f"{where}: {end} {merged[end]!r} is not a character in graph.json "
                                    f"or proposed in this file")

    for record in records:
        if season in record["seasons"] and record["id"] not in seen:
            problems.append(f"{kind} {record['id']!r}: graph.json lists it for season {season} "
                            f"but the review has no entry for it")


def check_file(path, graph):
    problems = []
    try:
        review = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        return None, [f"not valid JSON: {error}"]
    season = review.get("season")
    if path != review_path(season):
        problems.append(f"file name does not match its season field ({season!r})")
        return review, problems

    known = {c["id"] for c in graph["characters"]}
    known |= {e.get("id") for e in review.get("characters", []) if e.get("verdict") == "confirmed"}
    check_entries(review, "characters", graph["characters"], CHARACTER_FIELDS, CHARACTER_REQUIRED,
                  {"group": GROUPS}, season, known, problems)
    check_entries(review, "relationships", graph["relationships"], RELATIONSHIP_FIELDS,
                  RELATIONSHIP_REQUIRED, {"type": TYPES, "kind": set(KINDS)}, season, known, problems)
    return review, problems


def summary(review, graph):
    """Count verdicts on what the graph lists for the season, and what was added:
    `placed` is a record of the graph put in this season, `new` one it lacks."""
    counts = {}
    for kind in ("characters", "relationships"):
        seasons = {r["id"]: r["seasons"] for r in graph[kind]}
        for entry in review.get(kind, []):
            key = entry.get("verdict") or "todo"
            if entry.get("id") not in seasons:
                key = "new"
            elif review.get("season") not in seasons[entry["id"]]:
                key = "placed"
            counts[key] = counts.get(key, 0) + 1
    return ", ".join(f"{n} {k}" for k, n in sorted(counts.items()))


def paths_for(args):
    if args:
        return [review_path(int(a)) for a in args]
    return sorted(REVIEW_DIR.glob("season_*.json"))


def cmd_check(args):
    graph = base_graph()
    failed = False
    for path in paths_for(args):
        if not path.exists():
            print(f"{path.name}: does not exist")
            failed = True
            continue
        review, problems = check_file(path, graph)
        for problem in problems:
            print(f"{path.name}: {problem}")
        print(f"{path.name}: {len(problems)} problems" + (f" ({summary(review, graph)})" if review else ""))
        failed = failed or bool(problems)
    sys.exit(1 if failed else 0)


def cmd_status(args):
    graph = base_graph()
    for path in paths_for(args):
        review = json.loads(path.read_text(encoding="utf-8"))
        print(f"{path.name}: {summary(review, graph)}")


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 2 and args[0] == "init":
        cmd_init(int(args[1]))
    elif args and args[0] == "check":
        cmd_check(args[1:])
    elif args and args[0] == "status":
        cmd_status(args[1:])
    else:
        sys.exit(__doc__)
