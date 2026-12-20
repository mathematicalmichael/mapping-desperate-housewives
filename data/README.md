# Data

| Path | What it is |
| --- | --- |
| `graph.json` | The graph: characters and relationships, each with its evidence. The page loads this file. The format is described in the [main README](../README.md#data-format). |
| `schema.json` | The vocabulary: groups, relationship types and kinds, which kinds have a direction and how each reads, the season range, and the words people use for all of these. `graphdb.py` validates the graph against it and the query code in `../mcp/` reads the same file. |
| `graphdb.py` | Reads, writes and validates `graph.json` (`make check`): ids, groups, types and kinds, seasons, the evidence quotes, and that two people have one relationship of each kind, stored once. |
| `queryref.py` | A second, independent implementation of the query form (`start`, `steps`, `seasons`, `show`) that `../mcp/` answers. Its docstring is the specification. `make -C ../mcp forms-check` answers random forms with both and reports any difference. `python3 queryref.py --start bree --steps married,enemies --seasons 1-4` answers one. |
| `corpus/` | The sources as plain text: `episodes/S01E01.md` … one file per episode, `episodes.json` (titles, air dates, source URLs), `pages/` (character and other articles). Evidence quotes these files word for word. |
| `corpus.py` | Looks things up in the corpus: `python3 corpus.py find "words" [season]`, `python3 corpus.py sections S03E07`. |
| `sources/` | How the corpus is made: the pinned page revisions (`sources.lock.json`), the downloader and the wikitext-to-text builder. See [`sources/README.md`](sources/README.md). |
| `review/` | The season-by-season review that put the evidence in the graph: the rules ([`review/README.md`](review/README.md)), one file per season, the graph as it was before (`base.json`) and the cross-season decisions (`decisions.json`). |
| `review.py`, `merge_reviews.py` | Check the review files and merge them into `graph.json`. |

```
make check                       # validate graph.json
make sources-lock sources corpus # re-pin the wiki pages, download them, rebuild corpus/
make review-check                # validate the season reviews
make review-merge                # rebuild graph.json from the reviews
```

The text under `corpus/` and the quotes in the evidence come from Wikipedia and the
Desperate Housewives Wiki and are under their Creative Commons Attribution-ShareAlike
licences, not this repository's MIT licence; see [`LICENSE.md`](LICENSE.md).
