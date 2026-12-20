# Licence of the text in this folder

The MIT licence in [`../LICENSE.md`](../LICENSE.md) covers the code and what was written
for this project: the characters and relationships in `graph.json`, their descriptions,
and the `claim` and `note` text in the evidence and the reviews.

It does not cover text taken from the two wikis. That text stays under the licence of the
wiki it came from:

| Text | Where it is | Licence |
| --- | --- | --- |
| From English Wikipedia | `corpus/pages/wikipedia/`; sections of `corpus/episodes/` headed `[wikipedia]` or `[wikipedia-article]`; `quote` fields whose `source` is `wikipedia` or `wikipedia-article` | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| From the Desperate Housewives Wiki on Fandom | `corpus/pages/fandom/`; sections of `corpus/episodes/` headed `[fandom]`; `quote` fields whose `source` is `fandom` | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

The `quote` fields are in `graph.json` and in `review/season_*.json`.

**Attribution.** The text was written by the contributors of Wikipedia and of the
Desperate Housewives Wiki. Every corpus file names the page and the revision each section
came from and links to it; the revision history at that link lists the authors.
`sources/sources.lock.json` lists every page and revision used. A quote is attributed
through its `episode`, `source` and `section` fields, which point at the section of the
corpus file it was copied from.

**Changes.** The wiki markup was converted to plain text and the pages were regrouped by
episode. Quotes are excerpts. Nothing was reworded.

If you reuse this text, the same terms apply to you: credit the source, link the licence,
say what you changed, and share what you build on it under the same licence.
