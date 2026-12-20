"""Merge the season reviews (review/season_N.json) into graph.json.

    python merge_reviews.py            write graph.json, print what changed
    python merge_reviews.py --dry-run  print only

The merge starts from review/base.json, the graph as it was when the reviews
were made, and rebuilds graph.json from it. Run it again after changing a
review or a decision; anything edited straight into graph.json since the last
merge is overwritten, so make such corrections here first.

For every record, each reviewed season contributes its verdict:

  confirmed   the season is in the record's `seasons`, its evidence is kept
  absent      the season is removed
  unverified  the season stays if the graph had it, with no evidence

A record left with no season is dropped. Fields that describe the record as a
whole (name, group, type, kind, description, source, target) are taken from
the reviews' proposals when the seasons that propose a value agree; `aliases`
are the union of what the seasons found. When seasons disagree, the value must
be settled in review/decisions.json, which also holds the other calls a merge
cannot make by itself:

  {
    "rename":  {"id": "id-to-use-instead"},
    "move":    {"record-id": {"5": "other-record-id"}},
    "absent":  {"record-id": {"5": "reason"}},
    "fields":  {"record-id": {"kind": "friend", "description": "..."}},
    "drop":    {"record-id": "reason"}
  }

`rename` gives a record another id, in the graph and in every review; when the
new id is already taken the two records are folded into one. `move` hands one
season's entry to another record, for a season that judged a tie under the
wrong record (a marriage confirmed on the couple's dating record, say); the
record it leaves loses that season. `absent` overrules one season's verdict.
`fields` sets a value outright. `drop` removes a record. Decisions are keyed
by the final ids, the ones in use after renaming.
"""
import json
import sys
from pathlib import Path

import corpus
import graphdb
import review as review_tool

DECISIONS_PATH = review_tool.REVIEW_DIR / "decisions.json"

FIELDS = {
    "characters": ("name", "aliases", "group"),
    "relationships": ("source", "target", "type", "kind", "description"),
}
ORDER = {
    "characters": ("id", "name", "aliases", "seasons", "group", "status", "evidence"),
    "relationships": ("id", "source", "target", "type", "kind", "seasons", "status",
                      "description", "evidence"),
}


def load_reviews():
    reviews = {}
    for path in sorted(review_tool.REVIEW_DIR.glob("season_*.json")):
        review = json.loads(path.read_text(encoding="utf-8"))
        reviews[review["season"]] = review
    return reviews


def load_decisions():
    decisions = {"rename": {}, "move": {}, "absent": {}, "fields": {}, "drop": {}}
    if DECISIONS_PATH.exists():
        decisions.update(json.loads(DECISIONS_PATH.read_text(encoding="utf-8")))
    return decisions


def merge_kind(kind, graph, reviews, decisions, log):
    rename = decisions["rename"]
    if kind == "relationships":
        # A relationship proposed against a renamed character follows the rename.
        def fix_ends(proposed):
            return {k: rename.get(v, v) if k in ("source", "target") else v
                    for k, v in proposed.items()}
    else:
        def fix_ends(proposed):
            return proposed

    records = {}
    for record in graph[kind]:
        record = fix_ends(dict(record, id=rename.get(record["id"], record["id"])))
        if record["id"] in records:
            kept = records[record["id"]]
            kept["seasons"] = sorted(set(kept["seasons"]) | set(record["seasons"]))
        else:
            records[record["id"]] = record
    order = list(records)
    entries = {}  # id -> {season: entry}
    for season, review in sorted(reviews.items()):
        for entry in review[kind]:
            record_id = rename.get(entry["id"], entry["id"])
            moved_to = decisions["move"].get(record_id, {}).get(str(season))
            if moved_to:
                log("moved", f"{kind} {record_id}: S{season} entry -> {moved_to}")
                record_id = moved_to
            overruled = decisions["absent"].get(record_id, {}).get(str(season))
            if overruled:
                log("overruled", f"{kind} {record_id}: S{season} {entry['verdict']} -> absent ({overruled})")
                entry = {"id": entry["id"], "verdict": "absent", "evidence": [], "note": overruled}
            if record_id not in records and record_id not in entries:
                order.append(record_id)
            if season in entries.setdefault(record_id, {}):
                log("conflict", f"{kind} {record_id}: two season {season} entries after renaming")
            entries[record_id][season] = entry

    merged = []
    for record_id in order:
        base = records.get(record_id)
        by_season = entries.get(record_id, {})
        if record_id in decisions["drop"]:
            log("dropped", f"{kind} {record_id}: {decisions['drop'][record_id]}")
            continue

        seasons = set(base["seasons"]) if base else set()
        evidence = []
        for season in reviews:
            entry = by_season.get(season)
            verdict = entry["verdict"] if entry else "absent"
            if verdict == "confirmed":
                if base and season not in base["seasons"]:
                    log("season added", f"{kind} {record_id}: +S{season}")
                seasons.add(season)
                evidence += entry["evidence"]
            elif verdict == "absent":
                if season in seasons:
                    moved_to = decisions["move"].get(record_id, {}).get(str(season))
                    why = entry["note"] if entry else f"moved to {moved_to}" if moved_to else ""
                    log("season removed", f"{kind} {record_id}: -S{season}" + (f" ({why})" if why else ""))
                seasons.discard(season)
            elif season in seasons:
                log("unverified", f"{kind} {record_id}: S{season} ({entry['note']})")

        if not seasons:
            log("dropped", f"{kind} {record_id}: no season left")
            continue

        record = {"id": record_id}
        for field in FIELDS[kind]:
            proposals = {s: fix_ends(e.get("proposed") or {})[field]
                         for s, e in by_season.items()
                         if field in (e.get("proposed") or {}) and e["verdict"] == "confirmed"}
            decided = decisions["fields"].get(record_id, {})
            if field in decided:
                value = decided[field]
            elif field == "aliases":
                value = list(base.get("aliases", [])) if base else []
                for season in sorted(proposals):
                    value += [a for a in proposals[season] if a not in value]
            else:
                distinct = {json.dumps(v, ensure_ascii=False) for v in proposals.values()}
                value = base.get(field) if base else None
                if len(distinct) == 1:
                    value = next(iter(proposals.values()))
                elif len(distinct) > 1:
                    options = "; ".join(f"S{s}: {v!r}" for s, v in sorted(proposals.items()))
                    log("conflict", f"{kind} {record_id}.{field}: {options}")
                    value = value if value is not None else proposals[min(proposals)]
            if base and field != "aliases" and field in base and base[field] != value:
                log(f"{field} changed", f"{kind} {record_id}: {base[field]!r} -> {value!r}")
            if value not in (None, []):
                record[field] = value

        if base is None:
            log("added", f"{kind} {record_id}: "
                + ", ".join(f"{f}={record.get(f)!r}" for f in FIELDS[kind] if f != "aliases"))
        record["seasons"] = sorted(seasons)
        record["evidence"] = sorted(evidence, key=lambda e: e["episode"])
        record["status"] = graphdb.status_of(record)
        merged.append({k: record[k] for k in ORDER[kind] if k in record})
    return merged


def main(dry_run):
    graph = review_tool.base_graph()
    reviews = load_reviews()
    decisions = load_decisions()
    if not reviews:
        sys.exit("no review files found")

    events = {}

    def log(event, message):
        events.setdefault(event, []).append(message)

    merged = {kind: merge_kind(kind, graph, reviews, decisions, log)
              for kind in ("characters", "relationships")}

    for event in sorted(events):
        print(f"\n== {event} ({len(events[event])})")
        for message in events[event]:
            print("  " + message)

    issues = graphdb.problems(merged)
    print(f"\n== problems in the merged graph ({len(issues)})")
    for issue in issues:
        print("  " + issue)

    notes = graphdb.offscreen(merged)
    print(f"\n== placed in a season where one of the two is not on screen ({len(notes)})")
    for note in notes:
        print("  " + note)

    statuses = {}
    for kind in merged:
        for record in merged[kind]:
            key = (kind, record["status"])
            statuses[key] = statuses.get(key, 0) + 1
    print(f"\nseasons merged: {sorted(reviews)}")
    for kind in merged:
        counts = ", ".join(f"{n} {s}" for (k, s), n in sorted(statuses.items()) if k == kind)
        print(f"{kind}: {len(graph[kind])} -> {len(merged[kind])} ({counts})")

    if not dry_run:
        if events.get("conflict"):
            sys.exit("\nunresolved conflicts: settle them in review/decisions.json, then rerun")
        graphdb.save(merged)
        print("graph.json written")


if __name__ == "__main__":
    main("--dry-run" in sys.argv[1:])
