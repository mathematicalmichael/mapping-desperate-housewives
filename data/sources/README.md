# Sources

The graph is checked against two wikis. Everything here is reproducible from
`sources.lock.json`, which pins the exact revision of every page used.

| Source | What is used | Licence |
| --- | --- | --- |
| [English Wikipedia](https://en.wikipedia.org/wiki/Desperate_Housewives) | the eight season articles (one summary per episode), the 14 episode articles, the character articles | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Desperate Housewives Wiki on Fandom](https://desperatehousewives.fandom.com) ("Wiksteria Lane") | every article: a page per episode (summary, act-by-act plot, cast), character pages, the character appearances grid | [CC BY-SA 3.0](https://www.fandom.com/licensing) |

## Pipeline

Run from `data/`:

```
make sources-lock   # ask both wikis for their latest revisions -> sources/sources.lock.json
make sources        # download exactly the pinned revisions     -> sources/raw/   (not committed)
make corpus         # wikitext -> plain text                    -> corpus/        (committed)
```

- `sources-lock` is the only step whose result depends on when it is run. Run it to
  pick up edits made on the wikis, then rebuild and review the diff of `corpus/`.
  Evidence in the graph quotes the corpus word for word, so after a re-lock run
  `make check` (and `make review-check`) to find quotes the wikis have since
  reworded.
- `sources` and `corpus` are deterministic given the lock file. The wikitext parser is
  pinned in the makefile for the same reason.
- Pages about real people (actors, crew) are downloaded but left out of the corpus.

## Attribution

The text under `data/corpus/` is derived from the pages listed in
`sources.lock.json`, written by the contributors of Wikipedia and of the Desperate
Housewives Wiki, and is redistributed under the same Creative Commons
Attribution-ShareAlike terms as its sources (not under this repository's MIT licence,
which covers the code and the graph's structure). Each corpus file names the page and
revision it came from and links to it; the revision history at that link lists the
authors. The text was converted from wiki markup to plain text and regrouped by
episode; nothing was reworded. The same holds for the quotes copied from the corpus into
the evidence; [`../LICENSE.md`](../LICENSE.md) sets out which text is under which licence.
