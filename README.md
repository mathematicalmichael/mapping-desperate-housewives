# Desperate Housewives Knowledge Graph: Mapping Relationships over Time

An interactive network visualization (knowledge graph) of character relationships from the television series *Desperate Housewives*. A single-page HTML application displays characters as nodes and their relationships as edges, with filtering by season, character type, and relationship type.

Every character and relationship in the graph is backed by evidence: passages quoted word for word from episode summaries and synopses, each tied to the episode it describes and to the wiki page it comes from. Click a node or an edge to read them.

## Features

- **Interactive Network Graph**: Drag nodes to rearrange the layout
- **Season Filtering**: Filter characters and relationships by specific seasons (1-8)
- **Character Type Filtering**: Show/hide characters by group (housewives, neighbors, spouses, children, etc.)
- **Relationship Type Filtering**: Toggle visibility of different relationship types:
  - **Neighbor / General** (white): General friendships and neighborly relationships
  - **Family** (blue): Family relationships including marriages, parent-child, siblings
  - **Romantic / Affair** (pink, dashed): Romantic relationships and affairs
  - **Antagonistic** (red): Conflicts, rivalries, and hostile relationships
  - **Employment** (purple, dotted): Work-related relationships
- **Hover Tooltips**: Relationship descriptions and season information
- **Evidence Panel**: Click a character or a relationship to see, season by season, the quoted passages that support it, with the episode and a link to the source
- **Ask Panel**: Type a question ("Who killed Bree's husband?", "Which housewives never had an affair?") and the answer is listed with its evidence and lit up on the graph
- **URL State Management**: Share filtered views via URL parameters
- **Responsive Design**: Works on various screen sizes

## Usage

Visit [https://mathematicalmichael.github.io/mapping-desperate-housewives/](https://mathematicalmichael.github.io/mapping-desperate-housewives/) to view the graph.

To run it locally, serve the repository over HTTP and open [http://localhost:8000](http://localhost:8000):

```bash
make serve   # python3 -m http.server 8000
```

There is no build process. The page loads its data from `data/graph.json`, which browsers refuse to fetch from a `file://` page, so opening `index.html` straight from disk shows an empty graph.

Use the controls in the sidebar to:
- Select seasons to display
- Toggle character groups on/off
- Toggle relationship types on/off

Hover over a character or an edge for a summary; click it for the evidence. Descriptions are kept general, but the evidence quotes plot summaries, so expect spoilers there.

### Asking questions

The Ask panel turns a typed question into a lookup on the graph and shows the lookup as a form you can correct.
Questions are read by lookup rules that run in the page: they find the names, the seasons and the kind of relationship, and where they cannot read a question they say so and do not guess.
Nothing is downloaded for this and nothing you type leaves your machine.

Under the question box is a switch, off by default: "Second opinion from an on-device model".
Switching it on downloads a 35 MB model once and runs it in your browser.
The rules still read every question and their answer is shown at once; the model reads it too.
It answers the questions the rules cannot read, and where the two read a question differently the panel shows one reading, says whose it is, and switches to the other at a click.
On 1,600 written questions that nobody tuning the rules or the model has read ([`eval/test2/`](eval/test2/README.md), whose log names the one change its totals prompted), the rules alone answer 93.2% correctly, leave 3.3% unanswered and get 3.6% wrong; with the model on, the reading shown first is right for 96.1% and wrong for 3.9%, and for a further 2.3% the right answer is the other reading.
The model is a copy of Needle 3 tuned on questions about this graph; [`web/model/README.md`](web/model/README.md) says how it was made, and [`mcp/README.md`](mcp/README.md) how the panel uses it.

## Where the data comes from

All graph data lives in [`data/graph.json`](data/graph.json), separate from the visualization code in `index.html` and `web/`.

The first version of the graph was drafted by an LLM from memory and from short episode summaries, and parts of it were wrong. It has since been reviewed season by season against two sources:

- [English Wikipedia](https://en.wikipedia.org/wiki/Desperate_Housewives): the eight season articles (one summary per episode) and the episode articles
- the [Desperate Housewives Wiki on Fandom](https://desperatehousewives.fandom.com): a page per episode, most with an act-by-act plot and a cast list

Both are downloaded at pinned revisions and converted to plain text, grouped by episode, under [`data/corpus/`](data/corpus/) (see [`data/sources/README.md`](data/sources/README.md) for the pipeline and the licence of that text). For each season a reviewer read every episode file and gave each record a verdict with quoted evidence; a second reviewer audited the result. The reviews are kept in [`data/review/`](data/review/), with the rules they followed in [`data/review/README.md`](data/review/README.md).

What the review could not establish is still in the graph and is marked: a record's `status` is `verified` when every season it is placed in has evidence, `partial` when only some do, and `unverified` when none does.

The limits are those of the sources. They are written by fans and editors, not transcripts, and some episodes are covered thinly, so a true relationship can be missing because no summary mentions it.

## Data format

### Characters

```jsonc
{
  "id": "bree",                       // unique, lowercase, no spaces
  "name": "Bree Van de Kamp",         // name shown in the graph
  "aliases": ["Bree Hodge", "Mrs. Van de Kamp"],   // other names the sources use (optional)
  "seasons": [1, 2, 3, 4, 5, 6, 7, 8],             // seasons the character appears in
  "group": "housewife",               // see below
  "status": "verified",               // verified | partial | unverified
  "evidence": [ ... ]                 // see Evidence
}
```

A character is in a season if they appear on screen in it: in person, in a flashback, or as a voice. Being mentioned does not count.

**Groups:** `housewife` (the leads and the women the show treats as one of them), `spouse`, `child`, `family` (other relatives), `romance` (love interests), `neighbor`, `antagonist` (a season's villain), `employer` (bosses and business contacts), `outsider` (everyone else from outside the lane), `narrator`.

### Relationships

```jsonc
{
  "id": "bree-rex-marriage",          // unique; for new records use source-target-kind
  "source": "bree",                   // character id
  "target": "rex",                    // character id
  "type": "family",                   // decides how the edge is drawn
  "kind": "spouse",                   // what the tie is, more precisely
  "seasons": [1, 2, 5, 8],            // seasons that show the relationship
  "status": "verified",
  "description": "Married for eighteen years, until Rex's death; ...",   // one general sentence
  "evidence": [ ... ]
}
```

A relationship is in a season if the sources show it being lived in that season, or a storyline of the season turns on it. A marriage that has ended, or a tie to someone who has died, belongs to a later season only if that season depicts it (a flashback, say) or builds a storyline on it.

| `type` | `kind` |
| --- | --- |
| `family` (blue) | `spouse`, `ex-spouse`, `parent`, `sibling`, `in-law`, `other-family` |
| `romantic` (pink, dashed) | `dating` (includes engaged), `affair` |
| `neighbor` (white) | `friend`, `neighbor` (neighbours and acquaintances who are not friends) |
| `antagonistic` (red) | `rival`, `enemy`, `killer` |
| `employment` (purple, dotted) | `employer`, `coworker` (includes business partners), `professional` (doctor, lawyer, detective, clergy and the person they deal with) |

The groups, types and kinds, and which kinds have a direction, are stated in one file, [`data/schema.json`](data/schema.json); `make check` and the query code in `mcp/` both read it, and this table describes it.

Three kinds have a direction: the `source` is the `parent`, the `employer` or the `killer` of the `target`. The others read the same both ways.

| `kind` | read from source to target | read from target to source |
| --- | --- | --- |
| `parent` (biological, adoptive or step; the description says which when it is not the plain case) | is a parent of | is a child of |
| `employer` | employs | works for |
| `killer` | killed | was killed by |

Each fact is stored once. Two people have at most one relationship of each kind, and the reverse reading ("child of", "works for", "killed by") is never a record of its own. Only `employer` may exist in both directions for one pair, when the boss changes. `make check` enforces this.

Ties that follow from other records are not added for completeness either: siblings share a parent, a grandparent is a parent's parent, an in-law is a spouse's relative. A `sibling`, `in-law` or `other-family` record is for a pair the show gives a story of their own.

When a relationship changes its nature, it is two records, not one with a compromise type: a couple is `dating` until the wedding and `spouse` from then on; friends who fall out get a `friend` record and an `enemy` record, each with the seasons it holds in.

### Evidence

```jsonc
{
  "episode": "S01E01",                // season and episode; a two-part episode is two ids
  "source": "wikipedia",              // wikipedia | wikipedia-article | fandom
  "section": "Summary",               // section of data/corpus/episodes/S01E01.md
  "quote": "Bree's husband Rex collapses from an allergic reaction at a diner, shortly after asking her for a divorce.",
  "claim": "Rex is Bree's husband; he asks for a divorce in the pilot."
}
```

- `quote` is copied word for word from that section of that episode's file in `data/corpus/episodes/`. `make check` looks every quote up and fails if one is not there.
- `claim` says in plain words what the quote establishes. Details and spoilers belong here, not in `description`.
- `data/corpus/episodes.json` gives each episode's title, air date and the URL of the exact page revision the text was taken from; the evidence panel links to it.

## Contributing

**Contributions are welcome.** The sources are uneven, and anyone who knows the show can spot what is missing or thin.

- **Fix or add a relationship or character**: edit `data/graph.json`, with evidence.
- **Settle an unverified record**: the notes in `data/review/season_N.json` say what would settle each one. Records with `"status": "unverified"` or `"partial"` are the place to start.
- **Report an error**: open an issue, ideally naming the episode.

### Workflow

1. Find the passage. The episode files are plain text, so searching them is enough:
   ```bash
   cd data
   python3 corpus.py find "Art Shepherd" 3   # episodes and sections of season 3 with these words
   python3 corpus.py sections S03E07         # the sections of one episode
   ```
2. Edit `data/graph.json`. A new record needs every field shown above; `seasons` should list only seasons you give evidence for. Follow the existing ids: characters are the full name in lower case (`carolprudy`), relationships are `source-target-kind` (`addison-carolprudy-spouse`).
3. Run `make check`. It validates ids, endpoints, groups, types and kinds, looks up every quote in the corpus, checks that `status` matches the evidence, and rewrites the file in its canonical layout.
4. Run `make serve`, open [http://localhost:8000](http://localhost:8000), and click your record to see it as a reader will.
   `uv run scripts/browser_test.py` does the clicking for the whole page in a headless browser; see [`scripts/README.md`](scripts/README.md).
5. Open a pull request.

**Guidelines**

- A quote must itself show the claim. Two names in the same paragraph is not evidence of a relationship.
- Prefer plot sections to cast lists. A cast-list line shows that a character appears, never what two people are to each other.
- If you are sure of something the corpus does not say, add the record with the seasons you believe and no evidence for them; it will show as unverified, which is honest. Do not paraphrase a quote to make it fit.
- Keep `description` to one general sentence.

### Updating the sources

The wikis keep being edited. `make -C data sources-lock` pins their latest revisions, `make -C data corpus` rebuilds the text, and `make check` then lists every quote that has since been reworded at the source. See [`data/sources/README.md`](data/sources/README.md).

## Adapting this to another show

The page (`index.html`, `web/`) knows nothing about the show beyond the number of seasons and the lists of groups and types. To build the same kind of graph for another series:

1. **Sources**: list the wiki pages to use in `data/sources/fetch.py` (it speaks the MediaWiki API, so Wikipedia and any Fandom wiki work) and adjust `data/sources/build_corpus.py` to the templates those pages use for episode tables and infoboxes.
2. **First draft**: any list of characters and relationships in the `graph.json` shape will do as a starting point, however rough.
3. **Review**: `data/review/README.md` is the brief a reviewer (a person or an LLM) works from, one season at a time; `make review-check` verifies their quotes and `make review-merge` folds the reviews into the graph.
4. **Vocabulary**: rewrite [`data/schema.json`](data/schema.json). It holds everything the validator and the question answering in `mcp/` know about the dataset:

   | Key | What it states |
   | --- | --- |
   | `period` | what relationships are dated by, and its range (here `season`, 1 to 8) |
   | `groups`, `group_phrases` | the character groups, each with the words people use for it ("kids", "villains"); `group_phrases`, under the group's name, where a group is said in more than one word ("bad guys") |
   | `types`, `kinds` | the relationship types and the kinds within each; for a directed kind, how it reads in each direction; for a kind that records another as ended (`"former": "spouse"` on `ex-spouse`), which one |
   | `terms`, `roles` | the words that ask for a kind ("affair", "married to") or for one end of it ("dad", "boss"), with the wording to look for in descriptions; `phrases`, where a kind or an end of one is said in more than one word ("went out with", "at odds with"; for a role, as it is said of the person who has it: "works for", "killed by"); `subject`, on a term of one directed kind, the end of the record that is the subject of the term's verbs and phrases (`"source"` for "killed" and "took the life of", which are said of the killer); `ties`, on a term, those of its words that name the tie itself and never a person in it ("job", "work", "career": "her kids had jobs" speaks of no one the kids are tied to) |
   | `names`, `search` | forms of address ("Mrs."), names that are also ordinary words, synonyms for the search |
   | `questions` | how some words behave in a question: `whole_kind`, the words that on their own ask for every relationship of their kind ("affairs"); `takes_kind_before`, the words that take their kind from the kind word before them ("affair partner", "business partner") and alone are not understood, with a note that says which kinds they could be |

   What stays in code: the colours and line styles of the types in `index.html`, the examples in the tool descriptions (`mcp/src/core/tools.ts`), the family reasoning (step-parents, half-siblings, in-laws) in `mcp/src/core/kin.ts` and `query.ts`, and the two spellings a word list cannot hold ("ex-husband", "in-law") in `mcp/src/core/vocab.ts`.
   The argument names `season` and `seasons`, the `seasons` field of the graph and some notes keep the word "season" whatever `period.name` is.

   After editing the file, run `make check` and then `make -C mcp build test`. The page reads the schema from the built bundle (`web/ask.js`), so a change reaches it only after the build; the MCP server reads the file when it starts.

## License

The code and the graph (characters, relationships, descriptions) are under the [MIT License](LICENSE.md).

The text taken from Wikipedia and the Desperate Housewives Wiki is not: the corpus under `data/corpus/` and the quotes in the evidence stay under those wikis' Creative Commons Attribution-ShareAlike licences. [`data/LICENSE.md`](data/LICENSE.md) says which text is under which licence and how it is attributed.

The files under [`web/vendor/cactus/`](web/vendor/cactus/) are third-party and unmodified: the Needle 3 model and the Cactus WebAssembly engine, from Cactus Compute, under the Apache License 2.0. The licence text is in [`web/vendor/cactus/LICENSE`](web/vendor/cactus/LICENSE) and their origin in the README beside it.

The model the Ask panel loads, [`web/model/needle3-housewives.cact`](web/model/), is a changed copy of that Needle 3 model, under the same licence: an adapter trained on this repository's questions is merged into its weights.
[`web/model/README.md`](web/model/README.md) states what was changed and how.
