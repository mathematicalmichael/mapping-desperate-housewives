# Reviewing a season

The graph in `data/graph.json` was first drafted by an LLM from memory and from short
episode summaries. Parts of it are wrong: characters placed in seasons they are not in,
relationships that never happened or are mistyped, descriptions that misstate the plot.
Its `cite` lists were produced by matching names in summaries and prove nothing.

A review goes through the graph one season at a time and replaces trust with evidence.
For season N it produces `data/review/season_N.json`: a verdict for every character and
relationship the graph places in season N, each backed by a quote from the episode
corpus, plus the characters and relationships of that season the graph is missing.

**Do not trust the graph, and do not trust your own memory of the show.** A claim counts
only if the corpus says it. If you are sure of something the corpus does not say, the
verdict is `unverified` and the note says what is missing.

## The corpus

`data/corpus/` is plain text built from pinned revisions of Wikipedia and of the
Desperate Housewives Fandom wiki (see `data/sources/README.md`).

- `episodes.json` lists the 180 episodes: id (`S03E07`), title, air date, sources.
- `episodes/S03E07.md` holds everything the sources say about one episode, in sections
  headed `## [source] Section name`: `[wikipedia] Summary`, usually a `[fandom] Summary`,
  often an act-by-act plot (`[fandom] Teaser`, `[fandom] Act I` ... or sections named
  after a character), `[fandom] Cast`, `[fandom] Trivia`, and for a few episodes
  `[wikipedia-article] Plot`. **Evidence may only be quoted from these files.**
- `pages/fandom/` and `pages/wikipedia/` hold every other article: character pages (with
  relatives, first and last appearance, a biography by season), places, the season
  articles. `pages/fandom/Character_appearances.md` is a grid of who appears in which
  episode. Use these pages to find out where to look; they are leads, not evidence.

Detail varies a lot between episodes. Read every episode file of your season in full
before judging anything; searching for a name is not a substitute.

```
python corpus.py sections S03E07        # sections of one episode
python corpus.py find "Art Shepherd" 3  # episodes and sections of season 3 with these words
```

## What "in season N" means

- A **character** is in season N if they appear on screen in it: in person, in a
  flashback, or as a voice (the narrator). Being mentioned is not appearing. A credited
  actor marked `*Absent` or `Archive footage only` in a cast list did not appear in that
  episode.
- A **relationship** is in season N if the sources show it being lived in that season:
  the two interact as what the edge says they are, or a storyline of the season turns on
  the relationship. A marriage that ended, or a relationship with someone who has died,
  belongs to a later season only if that season depicts it (for example in a flashback)
  or builds a storyline on it.

## Verdicts

Give every entry one of:

| verdict | meaning | needs |
| --- | --- | --- |
| `confirmed` | it holds in season N | 1 to 3 pieces of evidence from season N episodes |
| `absent` | you checked and it does not hold in season N | a note saying what you checked |
| `unverified` | plausible, but the corpus does not settle it | a note saying what is missing |

`absent` removes season N from the record. `unverified` keeps it and flags it. Use
`absent` when the sources contradict the claim or cover the season well and never show
it; use `unverified` when the coverage is too thin to tell.

## Evidence

The examples in this file show the format only; their content is made up.

```json
{
  "episode": "S03E07",
  "source": "fandom",
  "section": "Act II",
  "quote": "Carolyn takes the shoppers hostage after learning of her husband's affair with Nora",
  "claim": "Carolyn holds Nora and the others hostage in the supermarket"
}
```

- `quote` is copied word for word from that section of that episode file (15 to 500
  characters; differences in spacing and quote style are ignored). The checker rejects
  anything else.
- The quote must itself show the claim. Two names appearing in the same paragraph is
  not evidence of a relationship; that is the mistake the old `cite` lists made.
- `claim` says in your own words what the quote establishes, with the detail (spoilers
  included) that the short `description` leaves out.
- Prefer plot sections to cast lists. A cast-list line is fine as evidence that a
  character appears, never as evidence of a relationship.
- Choose the episode that establishes the fact. Add a second or third piece only when
  it shows something the first does not, such as how the relationship changes later in
  the season.

## Corrections and additions

Fields of a record that apply to the whole series are changed through `proposed`, with
a note explaining why:

```json
"proposed": {"description": "Married; Rex dies at the end of season 1."},
"note": "Current description says they divorce, but S01E23 ends with Rex's death."
```

- Characters: `name`, `group`, `aliases`. Relationships: `source`, `target`, `type`,
  `kind`, `description`.
- You see one season; other reviewers see the others. Propose a change only where the
  current value is wrong or misleading for what your season shows, and say so in the
  note. Reconciling the seasons is the orchestrator's job.
- `kind` and `aliases` are new fields the graph does not have yet, so filling them in
  needs no note.

**`kind` is required for every relationship you confirm.** It says what the tie is,
more precisely than `type`, and each kind belongs to one type:

| type | kinds |
| --- | --- |
| `family` | `spouse`, `ex-spouse`, `parent`, `sibling`, `in-law`, `other-family` |
| `romantic` | `dating` (includes engaged), `affair` |
| `neighbor` | `friend`, `neighbor` (neighbours and acquaintances who are not friends) |
| `antagonistic` | `rival`, `enemy`, `killer` |
| `employment` | `employer`, `coworker` (includes business partners), `professional` (doctor, therapist, lawyer, teacher, detective and the person they deal with) |

Three kinds have a direction, always source to target: the source is the `parent` of
the target (biological, adoptive or step), the source is the `employer` of the target,
the source is the `killer` of the target. If a record has them the other way round,
propose the swapped `source` and `target` (with a note). If the kind you need does not
go with the record's current `type`, the type is wrong too: propose both.

**`aliases`** are the other names the sources use for a character in your season:
nicknames ("Gaby"), married and maiden names ("Bree Hodge"), forms of address
("Mrs. McCluskey"). List only names that appear in your season's episode files; the
checker verifies that they do.
- `description` is one sentence about the relationship as a whole. Keep it general; the
  specifics go in the evidence claims.
- When a relationship changes its nature (friends who become enemies, a marriage that
  becomes a bitter divorce), that is two relationships with different types, not one
  record with a compromise type.

To add a record the graph lacks, or to place an existing record in your season, add an
entry with verdict `confirmed`. For an existing id nothing more is needed. A new one
needs every field in `proposed`:

```json
{
  "id": "carolprudy",
  "verdict": "confirmed",
  "proposed": {"name": "Carol Prudy", "group": "family"},
  "evidence": [ ... ],
  "note": "Addison's wife; confronts Susan in S02E11."
}
```

- A new character needs `name` and `group`; a new relationship needs `source`,
  `target`, `type`, `kind` and `description`.
- New character id: the full name in lower case with nothing else, e.g. `carolprudy`.
  New relationship id: `source-target-kind`, e.g. `addison-carolprudy-spouse`. Other
  reviewers may propose the same record, and matching ids make that easy to merge.
- Add a character who has a name and matters to a storyline of the season. Skip
  walk-ons. Add a relationship that is a real tie (family, romance, employment, a
  friendship or a conflict that lasts), not two people sharing a scene.
- Look for records the graph has but does not place in your season. Recurring
  characters dropped from a season are a common error.

Allowed values:

- `group`: `housewife` (the leads and the women the show treats as one of them),
  `spouse`, `child`, `family` (other relatives), `romance` (love interests),
  `neighbor`, `antagonist` (a season's villain), `employer` (bosses and business
  contacts), `outsider` (everyone else from outside the lane), `narrator`.
- `type`: `family` (blood, marriage, adoption), `romantic` (dating, affairs, flings),
  `neighbor` (friends, neighbours and other general ties), `antagonistic` (enemies,
  feuds, crimes against each other), `employment` (works for or with). A couple who
  marry are `romantic` until the wedding and `family` (`spouse`) from then on: two
  records.
- `kind`: see the table above.

## Workflow

Run these from `data/`:

```
make review-init SEASON=3     # creates review/season_3.json, one empty entry per record
make review-check SEASON=3    # validates it; run often, it must end with 0 problems
```

`review-init` fills in `current` for each entry: the graph's present values, for your
reference. Leave `current` untouched. Fill in `verdict`, `evidence`, `note` and, where
needed, `proposed`; append entries for additions.

Change nothing but your own `review/season_N.json`. If the corpus or the tools are
wrong or missing something, say so in your report instead of editing them.

## Merging the reviews

`base.json` is the graph as it was when the reviews were made; `current` in every
entry refers to it, and `make review-check` checks the reviews against it.

```
make review-merge             # rebuilds graph.json from base.json and the reviews
```

For each record the merge keeps the seasons that were confirmed (with their evidence)
or left unverified, removes the ones found absent, and takes the proposed fields. It
prints every change. What the seasons disagree on is settled in `decisions.json`: the
id to use when a record was proposed under two, the kind or description when seasons
differ, a season's entry that belongs to another record. `merge_reviews.py` documents
the format. The merge rebuilds `graph.json` from scratch, so a correction made
straight in `graph.json` is lost the next time it runs; put it in a review or in
`decisions.json` instead if the merge is ever run again.
