# Asking the graph questions

Retrieval over `data/graph.json`, so that an agent or a visitor to the site gets answers from the graph and its evidence instead of from a model's memory of the show.

There are three ways in, and they share one piece of code:

```
                      src/core   (TypeScript, no Node or browser APIs)
                      load · names · vocab · search · kin · query · follow · tools · router · render
                         │
        ┌────────────────┼──────────────────────┐
  src/server.ts     src/web/ask.ts          src/cli.ts
  MCP server        Ask panel on the         the same lookups
  (stdio)           graph page               from a shell
  for agents        for visitors
```

The Ask panel does not talk to the MCP server.
GitHub Pages serves static files only, so the page runs the core itself, bundled into `web/ask.js`.
The MCP server is the same core behind the protocol agents speak.
A fix to name matching or to a tool lands in both.

Needs [Bun](https://bun.sh).
From this folder:

```sh
bun install
bun test                                  # unit tests
bun src/cli.ts "who did Gaby have an affair with in season 1?"
bun src/cli.ts --tool connection_between first=Bree second=Orson
bun src/cli.ts --tool follow_relationships start=Bree steps=husband,enemies seasons=1-4
```

## The tools

| Tool | Arguments | Answers |
| --- | --- | --- |
| `relationships_of` | `character`, `kind`?, `season`? | Who one character is connected to: "Lynette's family", "who killed Martha Huber" |
| `connection_between` | `first`, `second`, `kind`?, `season`? | How two characters are connected, directly or through others; with a season, only what holds between them in it; with a kind, a yes-or-no answer: what of that kind holds between them, or that nothing does |
| `list_characters` | `group`?, `season`? | "the kids in season 2", "villains", "everyone in season 4" |
| `list_relationships` | `kind`?, `season`? | Every relationship of a kind, with no character named: "all the affairs", "who got married in season 3" |
| `search_story` | `text`, `season`?, `limit`? | Events and topics: "poisoned", "plane crash", "blackmail" |
| `follow_relationships` | `start`?, `steps`?, `show`?, `seasons`?, `limit`? | What one lookup cannot: "who killed Bree's husband", "who had the most affairs", "who do Susan and Edie both know", "which housewives never had an affair" |

Every argument is free text.
The season is taken under either name, `season` or `seasons`, by every tool: a caller that learnt one name from one tool can use it on the next.
Names can be nicknames, partial or misspelt (`Gaby`, `Mrs. McCluskey`, `orsen`); `kind` and `group` take ordinary words (`affair`, `married`, `dad`, `worked for`, `villains`) that `src/core/vocab.ts` maps onto the graph's vocabulary.
The word tables themselves are data: `../data/schema.json`, which also tells the validator which kinds exist and which have a direction (see "Adapting this to another show" in the main README).
Three things about how a word of that file is read are in the code, because they are about English and not about the show.
A word whose stem is a word the search passes over is read in its own form only: "seeing" is dating, and "see" and "seen" are not.
An adverb that names a whole type says how the word beside it is meant, so "seeing romantically" asks for the type and not for dating alone; an adjective describes, and "a romantic affair" is still the affair.
A word for people at large that the schema also gives a kind ("folks": people, and someone's parents) is the kind only as someone's: after a possessive ("Bree's folks", "their folks") or before "of"; "the folks she worked with" are people.
That file is bound into the browser bundle when it is built, so run `make build` after editing it; the server and the CLI read it when they start.
`--graph` chooses another graph, not another schema.
Each result states how it understood the arguments, lists the matching relationships with their evidence (episode id, source, section, quote), and says so when an argument was not understood or when a relationship has no checked evidence behind it.

### One record, read from either end

The graph stores each fact once.
`parent`, `employer` and `killer` run from source to target, and the inverse is never stored: "child of", "works for" and "killed by" are the same record read from the other end.
The tools do that reading:

| Asked | `kind` | Returns |
| --- | --- | --- |
| who killed Martha Huber | `killed by` | records where she is the target |
| who did Paul kill | `victims` | records where he is the source |
| who does Lynette work for | `boss` | her employers, not the people she employs |
| Susan's kids / Susan's mom | `kids` / `mom` | her children / her parents |

A directed record prints as `Paul Young (killer) → Martha Huber`; every other kind is mutual and prints with `↔`.

A role word usually names what is asked for: "who is Lynette's boss" asks for the boss.
Where the question says the role of the person it names, it asks for the other end, and the rules read that from where the words stand:

| The question | The role is said of the person by | Asks for |
| --- | --- | --- |
| "Lynette is the mother of which characters", "Tom has been an employee of whom", "is Carlos the boss of anyone" | the person, "is", the role, then "of", "to" or "for" and the one asked about | her children, his bosses, his employees |
| "who is Lynette the mother of", "the people Carlos is the boss of" | the same, with the one asked about first and the clause ending at "of" | her children, his employees |
| "whose boss is Carlos" | "whose" before the role and the person after it | his employees |
| "which people have Carlos as their boss" | "as" straight after the person | his employees |
| "who has Carlos for a boss", "who had Carlos on their payroll" | "for" straight after the person, or "on" with an owner word | his employees, his bosses |

"Who is the boss of Carlos" and "who does Carlos have as a boss" are none of these, and ask for his boss as before.
A count or a comparison is of the other end too: "how many people is Carlos the boss of", "who is a parent to more people, Lynette or Bree".
Where the unnamed person after "to" heads the clause the named person is in, the role is said of the one asked about and is a step from those people: "who is a parent to anyone Carlos worked for" asks for the parents of his bosses, as "the parents of anyone Carlos worked for" does.
A role of a kind that has no sides ("wife", "husband", "sister") says which of the two a person is, and the graph does not record that.
Said of the person named, there is nothing to tell apart: "Bree is the wife of whom" and "whose wife has Bree been" ask for her spouses, "whose sister is Bree" for her siblings.
Said of someone the question only reaches ("whose wife did Tom work for"), it cannot be answered and is a search.

### Ties that are inferred, not stored

Siblings, grandparents and in-laws mostly have no record of their own: they follow from the parent and spouse records.
Asked for them (`siblings`, `grandparents`, `grandchildren`, `in-laws`), `relationships_of` works them out (`src/core/kin.ts`), and `connection_between` reports one when nothing is recorded between the two people.
An inferred tie

- is labelled as inferred, apart from the recorded relationships;
- names the records it follows from and returns them, with their evidence;
- gives way to a recorded tie for the same pair;
- says `step-` where a parent record's description says step, `half-sibling` where the records show only one parent is shared, and names adoptive parents;
- for in-laws, carries the seasons of the marriage it rests on (an ex-spouse gives none).

So nobody has to add an edge to the graph only so that a question can be answered.

### Every relationship of a kind

`search_story` ranks and returns its best matches, which is the wrong answer to "find all the affairs".
`list_relationships` filters instead of ranking, so its answer is the whole set, in two groups:

1. **Recorded as that kind.**
   Every relationship whose `kind` is the one asked for: 18 affairs across the show, 2 of them in season 1.
2. **Recorded as another kind, but described in those terms.**
   A marriage "marked by infidelity", or a feud that began when "Karl's affair with Brandi ended their marriage", is about an affair without being one.
   For the kinds that are events as much as ties (marriage, divorce, affair, dating, killing), relationships of any other kind whose description uses the words are listed after the first group, under that heading: 30 more for affairs, 11 of them in season 1.

Both groups are complete; neither is cut to a number.
They are ordered by first season, then by how connected the two people are.
A season alone ("relationships in season 2") lists everything active in that season.

### A question that asks for a list

A question that names no one asks for a list when every word in it that is not filler names a group ("the kids"), a whole kind of relationship ("the affairs"), or only says "list them" ("who appears in season 3").
Any other word makes it a topic, and a topic is searched for: "affairs in the garden" is a search.

Which words count is decided on the question itself, not on what was said before it.

- **What comes before the question opens sets the scene.**
  "For my notes, which teens are in season 2?" asks what "which teens are in season 2?" asks, and "my notes" is no topic.
  A season said there is where the asker is, and is not added to the one the question says for itself: "I gave the first two seasons a miss, so who are the villains from season 3 on?" asks about seasons 3 to 8.
  That holds for every kind of question, where the last clause has the question word or the request and what stands before it has neither; a question that says no season of its own keeps the scene's.
  A question opens at a question word that begins a clause, or at the verb a question begins with ("does", "is", "have").
- **A request opens a question as those verbs do.**
  "I only just got to season 3, so could you tell me who the villains are?" opens at "could".
- **A question word in the middle of a clause opens the question when nothing before it could be what it is said of.**
  "I keep wondering which marriages there were" opens at "which"; in "the kids who were married" the "who" is a relative, and the words after it say something of the kids.
- **A question that names nothing to list leans on the scene.**
  "The neighbors in season 2, who are they?" lists the neighbors, and there every word counts as before.
  What a question can name is a group, a kind of relationship, or people at large ("which characters", "everyone").

A group may be said in more than one word, and then the words together are the group and none of them a topic: "who are the bad guys".
Those phrases are the dataset's, so the schema lists them (`group_phrases`), as it lists the phrases for a kind.
A phrase is read as one word wherever a question is read word by word, so "the other residents of the street" is the neighbors and not the group its first word names alone.

Some phrases name no topic either, and a question made of them and of a group or a kind still asks for a list.
Nothing about where they stand tells them from a topic: "which kids turn up in season 3" and "which kids moved away in season 3" are built alike.
So they are classes of phrases, listed in `router.ts` and matched as whole phrases: "which weddings took place" is a list and "who took the kids" is a search.

| The class | Examples | So |
|---|---|---|
| only that someone is there: verbs of appearing, and phrases of belonging to a group | "show up", "turn up", "pop up", "feature", "are seen", "are present"; "part of", "members of", "belong to", "count as", "are considered", "make up", "serve as", "act as", "fill the ... role", "play the part of", "the group of" | "which teens turn up in season 3" lists the teens |
| only that a relationship was so | "took place", "occurred", "exist", "on record", "on the books", "are recorded", "can be found", "ended up", "as in", "namely" | "which divorces are on record" lists the divorces |
| the whole show | "across the whole series", "over its entire run", "from beginning to end", "overall", "at any point" | no season is meant |
| how the seasons named go together | "in either", "in at least one of them", "in one or the other", "inclusive" | several seasons are read as any one of them already |
| the list itself, or one entry of it | "roster", "lineup", "rundown", "roll call", "tally"; "case", "instance" | "the roster of teens for season 2" lists the teens |
| how much of the list is wanted | "full", "complete", "entire", "combined", "only" | "season 3 only: the teens" lists the teens of season 3 |
| a verb that only carries the noun after it | "having", "carrying on", "engaged in", "locked in" | "who was having a fling in season 2" lists the flings |

"Only" straight before a verb of appearing says more than a list does, so "which teens only show up in season 2" stays a search.
A preposition or conjunction that the search keeps in a topic names none alone: "as", "across", "through", "among", "into", "within", "if".
Not those that set a time ("after", "before", "since"), nor "against" and "over", which can say how things stand ("which marriages are over").
The verb of a request names no topic where it stands first, with no question word before it, and straight before what is asked for: "rattle off the villains", "dig up every feud", "fetch me all the marriages".
That is read from the position, so the verb need not be listed; "who rattled the villains" and "blackmail in season 3" stay searches.
After what is asked for, a clause about what the asker will or should do says nothing of the story and ends the question: "who are the villains I should expect", "the bad guys we'll run into in season 2".
That is read from "I" or "we" with "should", "can", "could", "would", "may", "am", "are" or a shortened verb ("I'm", "we'll", "I'd") straight after; "the villains I think died" says more than a list does and stays a search, as does a clause that names a kind or a group itself.
What a question asks to have listed may be said by a phrase ("who went out with who"), and what stands before such a question is still the scene.

A question that says something was so and names no kind is not a list of characters: "what took place in season 3" stays a search.

Many words name a group and a kind of relationship both: "coworkers", "spouses", "killers".
Such a word is the group, as in "who are the coworkers in season 3", unless the question asks for people two by two, which only a relationship answers.
It does so in these ways:

| The question has | Example | Lists |
|---|---|---|
| a word for pairs, wherever it stands | "pairs of spouses", "which couples were married", "coworkers with each other", "colleagues of one another", "who worked together" | the marriages, the coworker ties |
| "by whom" after what was asked | "which characters were slain, and by whom", "who got hired, and by who" | the killings, the hirings: both people are asked for |
| a phrase of the schema that ends in "the ... of", with the one it is said of before its noun | "who took whose life", "which characters took another's life", "one character taking another character's life" | the same as "took the life of another": the killings |
| a kind word and one that takes its kind from it | "every pair of business partners", "affair partners" | one kind, as a phrase of the schema is |
| a kind word joined by "or" or "and" to one that stands straight after "be" | "which characters were colleagues or coworkers" | the pairs, as "were colleagues" alone |
| a word for an unnamed second person | "one character killing another", "everyone who was somebody's rival", "anyone who dated someone", "which two people were married" | the ties of that kind; of a word that names a group too only as that person's: "somebody's colleague", not "which kids know someone" |
| a kind said of the word for relationships | "the dating relationships", "every sibling relationship" | the ties of that kind; "the kids' relationships" are the kids' own, and a search |
| a word for an ended kind straight before the kind it ends | "ex-spouses", "former husbands and wives" | the ended ties |
| two question words | "who was coworkers with who", "who went out with who" | the ties of that kind |
| the word bare after "be" | "who were coworkers in season 3" | the coworker ties; "who are **the** coworkers" lists the group |
| a word beside it that names the same kind and no group | "killers and victims" | the killings |

The words must name one kind between them, and one group.
A kind said with a reciprocal is said of both people alike, so "who worked together as coworkers" asks for pairs and not for what the group of coworkers has.
"Marriages and divorces" are two kinds and "husbands and wives" two groups, and neither is a list this tool can give in one answer, so both are searches.

### A search says how many it found

`search_story` returns its best matches, at most eight, and counts everything that matched: "Showing the best 8 of 32 relationships that mention "blackmail". Give a limit of 32 to see them all."
A relationship matches when its description, names or quoted evidence contain more than half of the words searched for.
With `limit` the caller gets that many from the top of the ranking, so the ones added come after the ones shown without it; `limit` also takes the word `all`.
The Ask panel puts a "Show all 32" button under the summary.
The matches past the best are weaker: for "blackmail", 14 of the 32 have the word in their description and the other 18 only in a quoted passage.

`limit` is not offered to Needle, which fills in the arguments it is shown and has no words in a question to copy into this one.

### Several seasons

Wherever a tool takes a season it takes a set of them: `3`, `1-4`, `2 and 5`, `the first four seasons`, `the last two`, `after season 5`, `before 3`, `from season 6 on`, `through season 3`, and the short forms `s1-4`, `s2 and s5` and `from s4 on`: a short form stands wherever the long one does.
A relationship counts when it holds in any season of the set, and the result says the set back (`season = 1-4`, "in seasons 1-4").
The phrases are built from the `period` entry of `../data/schema.json` (its name and its first and last number), not written for this show.

| A phrase | Reads as | Examples (of 8 seasons) |
| --- | --- | --- |
| a season by number or by place | that season | "season 3", "s3", "the third season", "the final season" |
| a count from either end | that many | "the first four seasons", "the last two seasons, 7 and 8" |
| two seasons and a word that runs from one to the other | every season between | "seasons 1 to 4", "from the second season to the fifth", "between the fourth and seventh seasons", "season 4 through the end of the show in season 8" |
| a word before a season that makes a range of it | from it or up to it | "after season 5" (6-8), "prior to season 5" (1-4), "since the second season" (2-8), "by the third season" (1-3), "no later than season 5" (1-5); "from season 3" is a range only with "on", "onward" or "to" after it, and alone is season 3 ("the villain from season 3") |
| a word after a season that makes a range of it | from it or up to it | "season 3 or later", "the fourth season onward", "season 5 on" where the sentence ends, "season 6 through the end", "season 2 or earlier" |
| seasons joined by "and", "or" or a comma | each of them | "seasons 2 and 5", "the third and sixth seasons", "the second season or the sixth", "two seasons, 3 and 7" |
| a word before a season that leaves it out | every other season, or the others named | "except season 3" (1-2, 4-8), "all but the first season", "seasons 1 to 4 except season 3" |
| "every", "each", "any" or "all" before the word | no season in particular | "in any season", "taking every season into account" |

"That season" after a phrase with one number in it is that one season, whatever range the phrase made: "I'm up to season 8 ..., who was she seeing that season" is season 8.

Whatever is not understood in a season phrase is said and never dropped: "seasons 1 to 4 and 12" answers for seasons 1-4 with the note `"12" was not understood`, and "the early seasons" answers for every season and says the phrase was not read.
The same goes for a word that makes a range or leaves a season out, when it stands beside a phrase that was read without it: "season 4 through the middle of the show" and "every season except the last" are said back as not understood.
A count of seasons that names none is not a season either: "two seasons", or the slip "two season", is said back as not understood and is not read as season 2, while "season two", "two" alone and "the last two seasons" are read as before.
The count of the seasons there are names them all, which is no limit: "over the eight seasons", "all eight seasons".
A list after the singular is read in words too where the phrase ends ("season one, two or three."), "from" before a list is "in" ("from season 5, 6 or 7"), a range may be said after the season with "and" or "or" ("season 4 and everything after it", "from season 4 and after", "season 3 or earlier"), and "all the season 2 affairs" are those of season 2, not of every season.
A caller that guessed the argument sees it in `misread`.

With a `kind`, `connection_between` answers a yes-or-no question about the two: "were Susan and Mike married" (`kind: married`) lists the marriages recorded between them, and "did Bree have an affair with Karl" lists the affair or says that none is recorded.
The kind is read from either end, so `kind: mother` finds the record whichever of the two is named first, and the answer never falls back to a path through other people.
What else is recorded between the two is counted in a note and not shown.
The rules do not send a kind yet, and Needle is not offered the argument: it is there for a caller that reads the tool list, and for a tuned model's own tool definitions.

`connection_between` takes a season too: "were Susan and Mike married in season 8" lists what holds between the two in season 8 and notes how many relationships in other seasons it left out.
If nothing holds between them in the season but something does in others, it says which seasons and does not fall back to a path through other people.
A path through others, when there is no direct tie at all, uses only relationships of the season.

### Chains, counts, rankings and comparisons

`follow_relationships` is one flat form:

| Argument | Takes | Left out |
| --- | --- | --- |
| `start` | a character (name or id), several separated by commas or "and", or a group (`housewives`, `kids`, `villains`) | everyone |
| `steps` | kind words in order, separated by commas, each as `relationships_of` reads a kind (`husband`, `enemies`, `kids`, `victims`, `killed by`, `boss`), or `any` | no steps |
| `show` | `list`, `count`, `rank`, `common` or `none` | `list` |
| `seasons` | a set of seasons, as above | all seasons |
| `limit` | for `rank`: how many to list, or `all` | 10 |

What it means:

- **A step** from a character is the people at the other end of that character's relationships that the word asks for, on the side it names ("kids" and not parents, "boss" and not employees), holding in at least one season asked for.
  It is what `relationships_of` returns for the same word, inferred ties included and marked, with one difference: a relationship recorded without a kind matches only a word for its whole type (`work`, `family`) or `any`.
  Its description is not searched for the kind.
- **Kind words joined by "or", "and" or a comma** are one step when one filter holds them all, and a kind that was not understood otherwise.
  Two ends of one kind give the kind (`sons or daughters` is children, `husband or wife` is a spouse, `mother or son` is parent and child both ways).
  Two kinds of one type give both (`dated or had an affair`), unless either is one end of a directed kind.
  Words of different types (`friends or enemies`) have no one filter, and the result says the step was not understood.
- **A kind that has ended** counts when no season is asked for.
  The schema can say that one kind records another as ended (`"former": "spouse"` on `ex-spouse`).
  A step over the earlier kind, and `relationships_of` with it, then takes both: who someone has been married to includes who they are divorced from, also from before the first season.
  Each row still says which kind it is, and a note says the ended ones are counted.
  With a season asked for it is who held then, so only the kind itself counts.
  `list_relationships` and `connection_between` do not do this: "all the marriages" is the records of kind `spouse`.
- **A chain** takes the steps in order from each start member separately.
  The result for a start member is the distinct people the last step reaches, without the start member ("Bree's husbands' wives" does not answer Bree); the sets on the way may contain them.
  When `list` or `count` leaves a start member out this way, a note says so and gives the path, and an otherwise empty result reads "reaches no one else: the steps lead back to ...".
  Each person comes with one path, as the ids of the relationships it goes by.
- **A group, or everyone,** means its members who appear in a season asked for.
  Characters given by name are taken as given.
- **`list`** gives the people reached, grouped by start member when there are several.
  **`count`** gives how many distinct people, one number per start member, zeros included.
  **`rank`** orders the start members by that number, largest first, ties by name, zeros left out.
  **`common`** gives the people every start member reaches.
  For two people and no steps it adds a note that names the other reading of such a question, the tie between the two, and the tool that answers it ("what relationship do Bree and Susan share" fits both).
  **`none`** gives the start members who reach no one, and says that this means nothing is recorded, not that it did not happen.
- **With no steps**, `list` gives the start members and `count` how many there are; `rank`, `common` and `none` use `any`.
- A relationship with no evidence stays in and stays flagged as unverified.

The result carries the answer three ways: a sentence, the people and paths for display (`groups`, `tally`), and `answer`, ids and numbers for a program to compare.
From a shell:

```sh
bun src/cli.ts --tool follow_relationships start=housewives steps=affair show=none --json
bun src/cli.ts --forms forms.jsonl     # one {start, steps, seasons, show} per line -> one {"answer": ...} per line
```

`--forms` is how this implementation is checked against an independent one (`../data/queryref.py`, written from the same description and not from this code).
`make forms-check` generates random forms, answers them with both and exits non-zero on any difference, order within a tied rank aside; `N` and `SEED` choose how many and which (`make forms-check N=6000 SEED=77`).
Run it after any change to `src/core/follow.ts` or to the graph.

The rules read a question into the form by a closed set of signs (`formCall` in `src/core/router.ts`):

| Sign in the question | Reading | Example |
| --- | --- | --- |
| a possessive on a kind word, or "of" | a chain | "Bree's husband's enemies", "the kids of Paul's victims" |
| a person word with a kind word in its clause | a step | "the people Bree has been married to", "whoever killed Rex", "someone employed by Gaby" |
| the same, with one verb straight after "who" that only carries the kind word | the same step | "someone who died at the hands of Paul", "anyone who shared a workplace with a colleague of Lynette" |
| a person word, the name, and a phrase of belonging with "as" before the kind word | the same step | "someone Tom counts as a friend", "anyone she regarded as an enemy" |
| a person word joined to the people a step reached by "on" or "among" | still those people | "a colleague of someone on Tom's staff", "anyone among her kids" |
| a kind word that names people straight before the name, and after the name only that the person has them ("has had", "made") or the same kind as a verb | a step: those people are the name's | "the bosses Lynette has had, who were they friends with", "the enemies Paul made", "who is a parent to the kids Bob has", "the spouses Bree divorced" |
| a noun for people in the place of the person word | the same step: the graph records no sex, so the noun narrows nothing | "the men Susan was married to", "the guys Gaby had affairs with", "the folks Paul worked with" |
| "one of", "any of", "some of" before the people a step reached | still those people, and what is said of the one is a step from them | "who dated someone who worked for one of Bree's kids", "whoever killed any of them" |
| a verb beside a chain | one more step, its side taken from word order | "who killed Bree's husband", "who does Gaby's husband work for" |
| a verb after the word that asks, and after the verb "them" or another word for the people reached so far | one more step, and those people are the verb's object | "Susan's dates, who killed them" (their killers), against "Susan's dates, who did they kill" (their victims) |
| a word for some of a group ("any", "anyone", "one", "somebody"), then "of", "in", "on", "among" or "from", then "those", "these" or "that" with whatever noun | the people reached so far, as "them" is | "Take Bree's friends. Who took the life of anyone in that lot?" (their killers), "who hired any of those", "somebody on that list" |
| a person word, then a noun with its article and "of" the name, then a verb | two steps: the noun is the subject of the verb, and the person word its object | "anyone that a child of Bree has dated" (those her children dated), against "anyone who is a child of Bree" |
| a name first, then kind words, and no verb to make a sentence | the kind words are steps in order; a word that says the step before it again in other words is no new step ("victims killed", "employees staff"), but the same word twice is two steps; the two halves of one role side by side are one step, the "or" left out | "tom scavo spouse children", "addison prudy spouses spouses" (the spouses of her spouses), "eli scruggs friends husbands wives" (the husbands or wives of his friends) |
| "of", the name, and a kind word that names people straight after it, with no verb or question word anywhere | the kind word is the name's, as with "'s", and "of" takes the whole of it | "friends of katherine mayfair ex-spouses" (the friends of her ex-spouses), "kids of friends of bob hunter spouses" |
| "he", "she", "him", "his", "her", after the name | the person named, and steps hang on it as on the name | "Besides Carlos himself, who are the parents of his children" |
| "he", "him", "his", "her", after a step that names one person, or after one person the name is said to have in the clause before ("had a", "has a") | that one person, as "them" is the several, and the chain goes on from there; not where the kind word says the other sex ("her" is not a husband), where the kind word says what the one named is ("Gaby is a mom"), or where the pronoun's own step asks for the same people again: there it is the person named | "Bree's husband, who killed him" (his killer, where it was read as his victims before), "Bree had a husband. Who killed him?", "Mike's boss, who is he married to"; against "Bree had a husband. Who killed her?" (Bree's killer) |
| "they", "them", "their", "theirs" after "of", "those people", or the kind of the last step said again ("those bosses", "that killer") | the people reached so far, and the chain goes on from there | "Rick had bosses, so who did those bosses work for", "whoever she dated, who are their kids", "everybody he worked with, how many siblings of theirs are on the show" |
| "those", "these" or "that" with a noun for several people taken together ("group", "bunch", "lot", "crowd", "set", "batch", "crew", "gang"), with or without "last", "whole", "entire", "final", "same" or "other" between | the people reached so far, as "those people" is | "What children does that last group have?", "Who are that bunch's bosses?", "who did that whole lot marry" |
| "the" or a demonstrative, a word for people, and what "they" did, where that is the step just taken | the people that step reached, not the step once more; where a kind was said in between, of the people just reached, that is a step of its own and the words stand for the people it reaches | "they got married, so who did the people they married date" (children, married, date); "Ann dated someone, and that someone dated other people too. Who employed the people they dated?" (dated, dated, boss) |
| the kind of the last step said again as a plural in the possessive, even where the word could be a verb | those people, whose the next kind is | "Susan's dates. Who are the dates' parents?", "then tell me those dates' bosses" |
| a demonstrative with any noun for people ("that someone", "those same guys", "those other people"); with a word that takes its kind from what was said ("had affairs ... those partners") or names the whole type of the step ("had affairs ... those lovers"); and "the" with the kind word of the step just taken ("had coworkers ... the coworkers' kids") | the same | "Lucy worked for somebody. Who did that somebody kill?", "Karl had romances. Those partners had workmates. Give me the workmates' kids." |
| "whose" before a kind word, or "who has a" kind word and then "who" or "that" | the kind is said of the one asked about, so its other end is one more step from the people the rest of the question reaches | "whose kids did Susan work for" (the parents of her bosses), "which characters have a parent who dated Karl" (the children of those he dated); a role with no other end on record ("whose wife did Tom work for") is handed to the search |
| kind words before the question opens | scene-setting, not steps and not the kind asked about | "I lose track of this family, so who are the kids of Tom's wife", "she went through a few jobs, so how many coworkers did she have" |
| a possessive on the name before the question opens, and "he" or "she" after it | scene-setting too: the question is asked of the pronoun | "I can never keep Susan's weddings straight, so how many people has she married" |
| "how many" | `count` | "how many kids does Lynette have" |
| "most", "fewest"; a word of size said of a number; a comparative between two names or against everyone | `rank` | "who had the most affairs", "who has the largest number of friends", "who has more enemies, Bree or Susan", "who dated more people than anyone else" |
| a word of size ("biggest", "largest", "longest", "highest", and the smallest likewise) with a word for the people counted taken together: "list", "circle", "tally", "roster", "collection", "string", or their number | `rank` | "whose list of spouses is the longest", "who has the biggest circle of friends", "the highest affair count"; not "who has the longest marriage" |
| a word of size with a kind word that names several people in the singular ("staff", "payroll", "offspring") | `rank` | "who's got the biggest staff", "whose payroll was the longest" |
| a word that names both a group and a kind, where it is what is measured ("more coworkers", "the most enemies") or a role said of the people measured ("the boss of the most people") | the kind, and for the role its other end | "whoever has more coworkers than everybody else", "who was the boss of the most people" (ranked by employees) |
| "nobody" or "no one" with a comparative and "than", or with "else" | `rank`: a negative with a comparative is the superlative | "nobody had more affairs than this person, who is it", "somebody piled up enemies like nobody else" |
| with no one named, the word that asks comes last and no kind is said after it | the question is in what came before, which is then not scene-setting | "one of the villains has more friends than all the rest. Which one?" |
| a word that says one comes before the other in a count: "outnumber", "ahead", "on top", "tops" | `rank` | "whose friends outnumber the other's, Bree's or Susan's", "Bree versus Susan: who comes out ahead on enemies" |
| with two or more names: "both", "in common", "share" (not of "relationship" or "connection" in the singular after "what", which is the tie between the two), "the same", "each", "all three"; or the same word before each name | `common` | "who do Susan and Edie both know", "who is connected to Susan and to Edie", "who do Susan and Edie share a connection with" |
| with two or more names and none of those words: the question asks for people of a kind in the plural, "which" straight before the kind word or "who are the" kind word (not where one name is whose the other is: "the enemies of Bree's husband Rex") | `common`: what stands between two people is not people, so these are the ones both have | "who are the kids Bree and Rex have together", "which friends do Susan and Edie have" |
| with two or more names, a word that says the same people stand in two places: "overlap", "intersect", "alike", "twice" | `common` | "where do Bree's friends and Edie's friends overlap", "who is linked to Bree and Edie alike", "which names show up twice" |
| with two or more names, in a question that asks for people ("who", "whose", "anyone", "which people") and not "how": a phrase that says it of each one named, "as well as", "at once", "the two of them", "the pair of them", "every one of them", or "all" straight after the names | `common` | "who is tied to Bree as well as Edie", "who do Bree, Susan and Edie all know"; but "how are the two of them connected" is about the pair |
| of a group or of everyone: "never", "no", "without", "nobody", "zero"; a verb that says there is none ("lack", "avoid", "stay out of", "keep out of", "steer clear of"); "not" or "n't" before the kind word; "-less" on it | `none` | "which housewives never had an affair", "which villains didn't kill anyone", "childless villains" |
| a group word, or no name at all | the start set | "the housewives' husbands" |
| a group and one kind said of it, in a question that asks who and not which of the group | the group's people at the other end | "who did the villains kill", "who works for any of the housewives" |
| a group word and then a word that names people, with nothing else | the same | "villains victims" |

Many words name both a group and a kind ("kids", "husbands", "enemies").
Such a word is the group when it is a possessive, follows "which", is what "of" or "among" points at, has "the", "every" or "each" before it ("who did the kids marry", "every villain with no spouse") or leads the question ("kids who never married"); after an article and straight before a word that names people it only describes them ("the family feuds").
"One of the kids" and "any of the kids" are the kids.
"Each housewife" is the housewives ("each" makes a pronoun only of "other"), and so is "some neighbors" at the head of the question; a possessive on a season phrase goes with the phrase ("season 3's villains").
"Who employed the housewives" is a question about the housewives too: a verb form before the group is said of it, and only the word straight after the group can make a describing word of it ("who have the villains dated or had affairs with").
"Whose" with the kind word asks who as "who" does, and the kind is then said of the one asked about: "whose employees have the villains been" asks for their bosses, "everyone whose boss was a housewife" for the housewives' employees.
"The show's villains", "the series' leading women": whose they are in that sense narrows nothing, and the words are passed over as an article is.
A group word that leads the question is what is asked for ("villains who never married") unless the word that asks comes after the kind said of it: "the villains were killed by which characters", "neighbors dated who".
"Any housewife" and "some villain" are the group, as "a housewife" is.
Two group words joined by "and" or "or" are two groups, neither said of the other, whichever comes first: "the villains or the kids" is handed back, and so is a kind asked of the two ("who did the kids and the villains kill", "which kids or villains never married").
After one kind of a type, the word for the whole type adds nothing: "everyone the housewives answered to at a job" asks for their bosses.
"A villain" is the group where it is the subject of a verb: "everybody a villain killed", "whoever a villain has worked for".
It is the group too where a role is said of it: "who had a villain as a former spouse", "who has a villain for a mother or father", "whose husband or wife was a villain"; the question then asks for the other end of that role from the group.
What a group has is the kind, and the group is the one that has it, whichever word could be either: "which kids did the villains have", "every child a villain has" and "the kids the villains have" ask for the villains' children.
A second word for the same group, joined to the first by "and" or "or", says the group again and names nothing of its own: "who did the kids and teens date", "which villains or criminals never married".
With no one named, "them" and "they" stand for the group word said last before them ("the show had scary villains, so which of them killed the most people").
The group is looked for after the word that opens the question first, and the kind asked about is the first one said after that word.
"Romance isn't what they are known for, but which of them ..." opens at "which" (see below for where a question opens).
"Not" and "n't" ask for none only there, before any kind word that is a verb: "who did the housewives date, just dating, not affairs" is a list.
A question whose answer would be members of the group, with no "most", "never" or "how many" to say how, is left to the search ("which villains killed someone"), and so is one where "most" or "never" is asked of someone other than the group ("who never worked for the housewives").

Which end of a directed kind is asked for comes from where the words stand:

- a verb before what it is said of asks who did it ("who killed the villains"), and after it who it was done to ("who did the villains kill"); a passive is the verb in "-ed" after "was", "were", "got" or before "by", and a participle that is not in "-ed" where one of those stands straight before it, or straight before what it is said of with the verb straight after ("were slain", "were the villains slain"); a form in "-ing" and an adjective in "-ble" after one of those are no passive, so "who was Paul responsible for the death of" asks for the people Paul killed, as "who was Paul killing" does;
- which verbs and phrases those are, and which end their subject is, the schema says of a term (`subject`): every verb and phrase of such a term is read so ("slew", "bumped off", "took the life of", "did away with", as "killed" is), and a word that names an end itself ("victims", "employees") is not;
- a verb phrase of such a term that ends in "the ... of" ("took the life of") is read in the other orders English has for it, with the verb's object as the owner of the noun: "who took Rex's life", "who took their lives", "the lives of Bree's friends", "whose life did Paul take", and in the passive with the noun as subject, "someone whose life was taken by Paul", "which people had their lives taken by a friend of Bree". The forms of the verb are the ones the schema lists and the regular ones it leaves out ("taking", and "caused" of "cause the death of": a phrase is listed once for a stem). Each is written in the schema's order before the question is read, wherever it stands (one person, a chain, a listing), so a chain no longer loses the step. A role's phrase ("on the payroll of", "at the hands of") is no verb and is left as typed.
- a verb of such a term that is a verb and its particle ("bump off") is read with the object between the two, where the object is a pronoun or a name: "who bumped them off", "who bumped any of them off", "who bumped Rex off";
- a role's phrase from the schema names that role of whoever comes before it ("who does Bree work for": her boss) and the other end of whoever comes after it ("who works for Bree");
- the phrase's verb in the passive, in "-ed" straight after "was", "is" or their like and with "by" after the phrase, turns that round ("who was worked for by the most people": employees; "who was worked for by Bree": her bosses);
- with "have", the verb in "-ing" and a pronoun for the subject after it, the phrase says what others are to the subject, so the other end is asked for ("who did Bree have working for her", "who had the most people working for them": employees); not with the person named between the two ("who had Bree working for them": her boss);
- a pronoun for the person named ("him", "her"), as an object in a later clause than the name, stands where the person stands for the verb or phrase: "Martha dies on the show. Who's the one that kills her?" asks for her killer, "she ran the firm, so who worked for her" for her employees;
- "whose" straight before the role, after the person and "is", asks for the other end as "the role of whom" does ("Tom was whose boss": his employees); straight after the people spoken of, with nothing between, "whose" says the role is theirs to have ("each villain whose victim count is zero": the villains with no victims);
- a role said of the person inside a clause that ends on "of", "to" or "for" makes the person word the other end ("anyone Lynette was the boss of": her employees, "whoever they were a mother to": their children);
- an unnamed person straight before such a verb, after what is spoken of, is the verb's subject, so what is spoken of is acted on ("which housewives went without anyone employing them": their bosses; "which of the villains did nobody kill": their killers); in the passive that person is the one acted on ("by which of the housewives was no one employed": their employees);
- with no one spoken of, people who are counted straight before the verb or phrase ("more people", "the most people") are its subject, so the one asked about is at the other end ("name the person more people worked for than anybody else", "who did the most people work for": ranked by employees), where "who worked for the most people" ranks by bosses; "nobody" there is no such subject ("nobody worked for more people than which character" says of nobody what it asks of the character);
- that the role is denied changes nothing about whose it is: "which of the housewives was not the boss of anyone" and "was never the boss of anyone" ask about their employees, as "is the boss of no one" does;
- a role said of the person with the people at its other end said as well asks for those people ("how many kids is Lynette a mom to"), and so does the preposition gone to the front ("to how many people is Bree a boss", "of whom is Bree the mother");
- an unnamed person just before such a phrase is the one it is said of, so anyone else is at the other end ("the neighbors nobody worked for", "how many people actually worked for him");
- a role said of the group itself asks for the other end: "who has one of the kids as a parent" and "which housewives are a mother to anyone" are about children, not parents. A role with no other end recorded ("a wife to anyone") is not read.

A question that one of the other five tools answers stays with it: "Bree's husband" is still `relationships_of`.
When a question about one person holds two kind phrases that none of these signs joins, they count as one kind if they say the same thing ("her victims, the people she killed"), if one narrows the other ("which of her husbands did she marry first"), if one is the other ended ("which spouses is she divorced from"), or if one is the whole type and the rest are examples of it ("work ties, such as bosses or doctors").
A word that names the tie itself and never a person (the schema's `ties`: "job", "work", "career") is the scene for a kind of its type said beside it, and no kind or step of its own: "her kids had jobs, so who did they work for" asks for the kids' bosses, "the people he answered to at work" for his bosses, "her work colleagues" for her colleagues.
It stays a kind where it heads a noun nothing else reads, which are people or the ties as such ("work contacts", "work ties"), and where a preposition after it gives it an object ("gave a job to somebody").
A list of several kinds of one type is such an example wherever it stands, set off by punctuation or said to be "in" the whole-type word: "her work life: bosses, underlings, colleagues", "bosses, coworkers, teachers: everyone she knew professionally", "the bosses, staff and colleagues in her working life" all ask for the whole type, and the list is no step from it. The same holds in the middle of a chain, before "they": "everyone she had a job with, bosses and colleagues alike. How many siblings do they have?" is two steps, the work ties and their siblings.
Otherwise both are passed to `relationships_of`, which says it did not understand the kind and filters nothing by it: "which sister is Bree married to" is not answered with Bree's sisters.
A kind word said before the question opens is not one of them: "I adore my sister, so who is Bree married to" asks who Bree is married to.

Nor is a kind word that only says more of the step beside it, in a chain or out of one.
It is read by where it stands:

| The word | Example | Read as |
| --- | --- | --- |
| names no people and follows "through", "via" or "by", once a kind has been said: how that came about | "ex-wives of Carlos through divorce", "the former spouse, by divorce, of someone employed by Katherine", "friends through work" | the ex-wives; employees, then former spouse; the friends |
| follows "including", once a kind has been said: an example of it | "the kids of the housewives, including step-kids and adopted ones", "family to Orson, including spouses and in-laws" | the kids; the family |
| is followed by "ended in" or "ending with" and another kind of its type: what it was before | "which marriages ended in divorce", "a marriage to one of the housewives that ended in divorce" | the divorces; those divorced from a housewife |
| is a verb that names only the type, said with a noun for one kind of that type | "worked alongside as colleagues", "worked with the most coworkers" | the colleagues, the coworkers |
| says the same kind again after "as", when a verb has said it | "who did Tom work for as an employee" | Tom's boss |

"Through his boss" names a person and is a step; so is what someone "went through"; and in "worked with Bree's coworkers" the noun is someone's, which makes it a step from them.
The question opens at the first question word that begins a clause ("..., so who", "by whom"); with none, at a verb that begins a clause the way a question does ("..., does Karl or Tom have more relatives"); then at "how".
A question word anywhere else may be a relative ("the friend who works there") and sets no scene.
The same holds inside one kind argument: words for two different kinds ("sister friends") are not read as either.
A word that takes its kind from the word before it does not say which kind alone: "partners" is not understood, and the note says that "business partners" is one kind and names the other types it could be.
A pronoun is read as the person named only where nothing else could be meant: after a step that names a kind of person ("Bree's husband, who are his enemies") the reading stays with the chain.

### Mistyped words

The rules read a question by the words they know and pass over the rest, which is why "lately" and "I was wondering" do no harm.
A mistyped word is not one of those: in "who is Bree maried to" the word passed over is the question, and the answer would be all of Bree's relationships.
So a word that is one typing error from a word the rules read, and is not itself a word the system knows, is taken to be that word mistyped (`src/core/spelling.ts`).

- Where exactly one such word is near, the question is read with it: "who is Bree maried to in sesaon 3" is read as "married" and "season", and the result notes `Read "maried" as "married", "sesaon" as "season"`.
- Where two with different meanings are near ("kis": kids, kiss; "mos": moms, most), the word is left unread.
  The answer is given to the rest of the question, with the note `Not understood, and left out of this answer: "kis" ("kids" or "kiss"?)`, and a caller is told that the question was misread.
- Two forms of one word are one meaning ("friendd": friend, friends), and the likelier slip is the one read.
- Two readings are a doubt only if they lead to different lookups: "ther" may be "their" or "there", and "who was Bree married to back ther" asks the same either way, so it is answered with the note `Read "ther" as "their" or "there"`.

| | |
|---|---|
| a word the rules read | a word of the vocabulary in `data/schema.json` in one of its forms ("marry", "marries", "married"), a word of one of its phrases, or a word of one of the closed lists the grammar goes by ("which", "most", "never", "through", "season") |
| a word the system knows | one of those, a filler word, a word of a name, a word of the story's own text, or one of those with a regular ending ("worker", "cheaters") |
| one typing error | two neighbouring letters the wrong way round ("mraried"), a letter left out ("maried"), a letter struck twice ("marrried"), or the key beside the one meant ("marrird") |

A word of a character's name can be what was meant too, but names are many and short, and plenty of ordinary words are one letter from one ("pal", "page", "fan").
So a word is read as a word of a name only where the sentence marks it as a name:

- it makes a name with the words beside it: "Carlo Solis", "Lynette Scav", "Mary Alcie Young";
- it has a possessive ending: "Pauul's victims";
- it has a capital inside a sentence: "who has Oron worked for";
- it is joined to a name: "dave and portr".

Of the words it may be, one that makes a name with its neighbours is the one: "Bth Young" is Beth Young, not "both".
Two names that are both near ("Carlo": Carlos, Carol) leave the word unread.
With none of these marks the word is passed over when someone else is named in the question, and said back as not understood when no one is: "how many children does noh have" answers `Not understood, and left out of this answer: "noh" ("noah"?)`.

A family name straight after a first name is the end of one full name, and not a second person.
So what stands before a family name is read against the people who bear it, and a family name is read alone, as the best-known of the family, only where no first name stands before it ("the Scavo kids", "Mrs. Scavo").

| Before the family name | Reads as | Examples |
| --- | --- | --- |
| a first name or nickname of someone who bears it | that person | "Gaby Solis" |
| a word the system does not know, or the first name of someone who does not bear it | the one member of the family whose first name it is one typing error from, or is cut short from; the answer notes the reading | "Tmo Scavo" is Tom Scavo, "Zack Young" is Zach Young, "Dani Van de Kamp" is Danielle, "Eddie Britt" is Edie Britt |
| the same, with no such member or more than one | a name no one known bears: said back as not understood, and the family name is not read alone | "Rex Scavo", "Lynette Solis", "Vanessa Williams" |
| a first name alone, then a word nothing knows, written as the first name is (not in small letters after a capital: "Fay barely"): no word of the vocabulary, the rules, the names or the story, and with a small letter no typing error from one either | the rest of the name. One letter from the person's own family name it is theirs; so it is two letters from it where it is that name spelt by its sound: seven letters or more, the same first letter, the same consonants in the same order, and not one letter from a word of someone else's name; otherwise the name is one no one known bears, said back as not understood, and nothing else in the message is answered | "Eddie Orlofski" is Eddie Orlofsky and "Katherine Mayfare" is Katherine Mayfair; "Dave Williamson", "Tom Scavone" and "Samuel Zellert" are no one known (another surname has other consonants, and Zellert is nearer Zeller than Heller); "Jon Snow's mother", "who killed tim kono", "henry viii's six wives" |

Inside one family the names are few, so here a short name ("Tom") and any one wrong letter ("Zack") are allowed, as they are not elsewhere.

A word with a capital in mid-sentence, where a capital is a choice, that is no word the system knows and no typing error from one (filler words aside) is the name of a person, a place or a work from outside the story: "In Titanic, who was Rose engaged to", "who kills Dumbledore".
It is said back as not understood whatever else was read, because the message is about something the graph does not hold.
The first word of a sentence, a word in small letters and a word joined to a name by "and" that may be a second name ("Bree and Gabi") are left as they were.
The cost is a word that is no name, is not in the story's text and stands before a bare family name: "how do you pronounce Van de Kamp" is said back with "pronounce" not understood (two of the 7,476 questions below; the other is "Vanessa Williams", which was answered for Dave Williams before).

A name between "the" (or "this", "that", "a") and a noun says what the noun is about: "the Applewhite storyline", "that Mayfair mystery", "the Katherine Mayfair scandal".
Where the question names someone else, they are who it asks about, and the name that describes is not one of them: "I just got to the Applewhite storyline, so how do Betty Applewhite and Matthew Applewhite fit together" is about Betty and Matthew, and not about the best-known Applewhite and Betty.
Where it names no one else the name stays, since it is all the question has to go by: "the Monique Polier storyline, who was it she had affairs with".
A noun the question is read by keeps the name as well: "the Scavo kids" are someone's kids, and "the Susan Mayer connection to Mike Delfino" is hers.

The first letter is taken as typed, except that it may have changed places with the second ("hwich").
A name is spelt by its sound as often as a hand slips, so one reading is not a slip of the hand: "orsen" is Rosen with its first two letters the wrong way round and Orson with one vowel written for another.
Where a word is both, makes no name with the words beside it and follows no title, the name resolver says which person is meant, which is the better known: "orsen" and "roson" are both Orson, and "Maxine Orsen" and "Mrs Orsen" are Maxine Rosen.
In this graph those two names are the only pair it applies to.
No word of fewer than four letters is taken to be what was meant: short words have too many neighbours.
A letter that is neither a repeat nor beside the one meant is not a slip of the hand, so "theme" is not "them" and "worded" is not "worked".
A word that is near filler words only is passed over as it was before, mistyped or not: "snow" is not "show".
What this cannot see is a slip that makes another word the system knows: "ben" for "been" is a name, and "season" for "seasons" is a season.

The story's text is the only dictionary there is, so a real word that it does not use and that is one slip from a word the rules read is taken for that word: "chat" for "cheat", "shade" for "share".
On 7,476 questions written without typing errors (`train/questions.jsonl`) that happens in 17, and about 20 more have a real typing error or another spelling in them ("wich", "conection", "counsellor", "Gabriele", "McDermot").
In a further 20 or so, most of them not about the show at all, a word such as "fan" or "page" in a question that names no one is said back as not understood.

A hyphen is a spelling too.
A word of the vocabulary written with a hyphen inside it is that word: "co-workers" is "coworkers", and "boy-friend" is "boyfriend" and not a friend.
Nothing is noted for it, since nothing was mistyped.
A hyphen between two words that are each of the vocabulary stays ("ex-husband"), as does "in-law", and any other hyphen parts two words as it always did.

### A kind that was not read

A question that names someone and says no kind the rules read is answered with every kind of relationship: "tell me about Bree", "who is Susan connected to".
That is right when no kind was said, and wrong when one was said in words the vocabulary lacks: "who did Bree mentor" would list her husbands and enemies too.
So where such an answer is given and the question, from where it opens on, has words that nothing was read by, those words are said back: `Not understood, and left out of this answer: "mentor"`.
A caller sees them in `unread`, and the benchmark counts the answer as abstained.
A question that asks for relationships as such in a word of its own ("whatever the relationship is", "any kind of tie", "who stands in some relationship to Gabrielle and to Felicia") has said its kind, and what else nothing reads is not one.
Two things are still said back there: a word nothing reads that stands straight before that word and says what kind of it ("a frosty relationship"), and what the person named is said to own ("ties to Bree's bakery").
A message answered on the strength of a name and a kind word, while most of what it says was read by nothing, is about something else: "how much does a children's book illustrator like Susan actually earn", "is Susan secretly the villain fan theory".
In the question itself, from the clause that opens it to its question mark, the words nothing reads are counted against what was read (the names, the kind and group words, the words a rule reads); three or more that outnumber what was read are said back, and the message is not answered.
What stands before the question opens or after its question mark is the asker's own scene and is not counted.
What the person named is said to own, where nothing reads it, is not someone of the story either: "who is Bree's actor's mother", "the husband of Lynette's stunt double".
From where the question opens on, the word straight after a name in the possessive is said back when it is itself in the possessive or no kind word follows it, whatever kind was read; before a kind word it describes ("Bree's late husband") and is passed over, and after a comma the name owns nothing ("a friend of Lynette's, considering only season 7").
A person the speaker calls their own is no one of the story: from where the question opens on, a kind word, a group word or a name in small letters straight after "my" or "our" is said back with it ("how do I ask my boss for a raise", "what should we name our baby"), whatever else was read.
What stands before the question opens is passed over as the asker's own scene ("my sister and I are arguing: who ..."), with one exception: where one person is named there and the question itself speaks of no person (no "who", no "she" or "them", no kind word), the clause the name stands in says what is asked.
"If Tom ran a food truck, what would be on it?" says back "ran", "food", "truck"; "I keep thinking about Tom lately. Who is he tied to?" is answered.

| The question | The answer |
| --- | --- |
| names a kind the vocabulary lacks: "who are Bree's bandmates", "who is on speaking terms with Bree and with Susan alike" | every kind, with "bandmates" or "speaking", "terms" said back |
| is about something else: "who plays Susan Mayer", "what colour is Bree's hair" | every kind, with "plays" or "colour", "hair" said back |
| asks for every kind: "who is connected to Bree in any way", "a relationship of some kind with both" | every kind, nothing said back |
| has a kind that was read: "who are Bree's friends at the club" | that kind, nothing said back |

Three classes of words are passed over here as they were before: the words that say "of any kind" ("kind", "sort", "type", "way", "manner", "whatever", "whatsoever", "somehow"), the words that say it holds of each one named ("alike", "equally", "likewise"), and what the speaker says of themselves ("I mean", "I'm wondering").
Words before the question opens set the scene and are not counted.
A word the schema has only inside a phrase is not read where the phrase is not said: "payroll" is read in "on the payroll of Bree" and said back in "on Bree's payroll".
A word the rules read only inside a phrase that names no topic ("took place", "turned up") is not read next to a name outside that phrase: "who took Bree" says "took" back.

When this was added, 601 of the 7,476 training questions then in `train/questions.jsonl` were answered with every kind, and 366 of those had words said back: 143 were labelled with a kind the rules did not read ("pals", "buddies", "offspring", "kin", "befriended"), 202 were not about relationships at all ("who plays Gabrielle Solis"), and 21 did ask for every kind, in words such as "circle" and "contacts", and were the cost.
The kind words in the first group that a dictionary gives as synonyms of a term are in `../data/schema.json` since.

### Size

The text returned to an agent is bounded: three quotes per relationship when up to three match, two when up to six do, one when up to twelve do, and past that one quote for the first eight, a bare line for the next twenty-two and a count of the rest.
Bree's 73 relationships come to about 8,000 characters; adding a kind or a season brings back fewer, each with its evidence.
`list_relationships` and `search_story` do not count the rest: past the thirtieth they give each relationship one short line (people, kind, seasons, id), up to 150 of them, so the list stays whole.
All the affairs come to about 10,000 characters, all the killings to about 12,600, and all 94 relationships that mention "pregnant" to about 12,700.

## The MCP server

```sh
bun src/server.ts [--graph path/to/graph.json]
```

It speaks MCP over stdio and re-reads the graph file when it changes.
To register it with a client, point the client at that command.
Claude Code:

```sh
claude mcp add dh-graph -- bun /absolute/path/to/mcp/src/server.ts
```

Clients configured by JSON (Claude Desktop, Cursor and others):

```json
{ "mcpServers": { "dh-graph": { "command": "bun", "args": ["/absolute/path/to/mcp/src/server.ts"] } } }
```

Results are compact text, sized for a model with a small context window.

## The Ask panel

`index.html` loads `web/ask.js`, which adds the panel.
A typed question becomes one tool call; the call is shown as a form the visitor can correct; the result is listed and lit up on the graph.
Each row quotes one passage; clicking it opens the page's evidence panel (`web/evidence.js`) with everything behind that relationship.
The question is read by lookup rules (`routeByRules` in `src/core/router.ts`), with no model: find the character names, the season and the kind of relationship, and choose the tool from what was found.

For a chain, a ranking or a comparison the form shows the reading as editable fields: who to start from, the steps in order (`family (husband) > antagonistic (killed by)`), and how to show the result, a choice that runs again when changed.
Each person reached is listed with the path that reaches them, and hovering a row lights that path on the graph; for `common` only the overlap is lit, with a path from each start.
A ranking is listed in order with its numbers, the same numbers sit above the nodes on the graph, and "Show all 31" asks for the rest.
The relationships the paths go by follow with their evidence, folded away when there are many.

When a question names seasons, the sidebar's season selection is set to them, so the graph shows the seasons the answer is about.
"Clear" puts back the selection the visitor had.

### The on-device model, beside the rules

The switch under the question box ("Second opinion from an on-device model") loads a tuned copy of [Needle 3](https://cactuscompute.com/needle), a 35 MB tool-calling model, into a Web Worker (`web/needle-worker.js`).
The weights and the tool definitions they were trained with are in `web/model/`, the engine in `web/vendor/cactus/`.
It is off by default: nothing is downloaded until the box is ticked, then the files are kept in the browser's Cache Storage.
Everything runs on the visitor's device.

The rules read every question, and so does the model once it is loaded (`rulesThenModel` in `src/core/fallback.ts`):

1. The rules route the question and their first call is run.
   Where that is an answer it is on the page at once.
2. The model is asked.
   Its first call is taken, a call the engine withheld when that is all there is; it is turned into the tools' own arguments (`asTool`) and run.
3. Where only one of the two is an answer, that one is shown; "no answer" is no call, a call an argument of which was not understood, or a topic search.
   Where neither is, the panel shows what the rules alone show.
4. Where both answer and say the same (`sameAnswer` in `src/core/answer.ts`), the rules' answer stays, and the panel says the model read it the same way.
5. Where both answer and say different things, one reading is shown and a button in the same line switches to the other.
   The rules' reading comes first, unless the rules read nothing by some word of the question (`wordsNotRead`) and saw no typing error in it: then the model's does, and the line names the words.

Step 5 is measured, not reasoned.
On the 1,800 written questions kept out of every training file and not used to write rules, the rules and the model both answered 1,756 and said different things on 104 of them: the rules were right on 50, the model on 50, neither on 4.
Where the rules had read nothing by a word (20 of the 104) the model was right 19 times and the rules never.
A mistyped word is unread too, and there the rules are the better reader, so a question they had to respell stays theirs.
That sign was chosen on these same questions, and on the second test set it is worth much less: 0.4 of a point (`eval/test2/README.md`, `train/README.md`).
What holds everywhere is that where the two differ one of them is nearly always right, which is what the switch is for.

With the switch off or the model still loading the panel is the rules-only panel.
An answer that is the model's is marked as such, in the colour of a caveat.
The model is given `web/model/tools.json` exactly, no system prompt, and may write up to 384 tokens.

`train/bench.ts` scores this same function as "rules>tuned", so what is measured is what the panel shows first, and it prints how often the reading a click away is the right one.
On the 1,600 questions of the second test set (correct / abstained / wrong): the rules alone 93.2 / 3.3 / 3.6, the model alone 94.6 / 0.3 / 5.1, the reading the panel shows first 96.1 / 0.0 / 3.9.
On 101 of them the panel has two readings (102 when it was scored, before two counts that give each person the same number were taken for one answer), and on 37 the right answer is the one a click away.
[`web/model/README.md`](../web/model/README.md) has the model's origin, and `train/README.md` the study behind the figures.

`web/ask.js` and `web/needle-worker.js` are build output and are committed, because the site has no build step.
After changing anything under `src/`, run `make build` and commit the result; a unit test fails if they are stale.

## Designing for Needle

This section is about the published Needle 3, untuned, which the Ask panel loaded before it shipped the tuned copy above.
The panel no longer uses it; the eval below still measures it, and what it taught shaped the tools.

Needle is a router, not a chat model: one request and a list of tool schemas in, tool calls out.
What we learned by measuring it (see the eval below), and what the code does about it:

- **It copies argument values out of the request.**
  It does not translate "cheated on" into an enum value; given a closed list it picked `friend` for "affair".
  So every argument is free text and the mapping to the graph's vocabulary is code.
- **Fewer tools is better.**
  With four tools it chose `list_characters` whenever it was unsure: for 12 of the 22 `hard-dev` questions.
  That tool is no longer offered to it (`needle: false` in `src/core/tools.ts`); the rules recognise "the kids in season 2" exactly.
  The same goes for `list_relationships`: the rules send a question there when it names a kind and no character.
  `follow_relationships`, with five slots, is not offered either: the rules read its questions by a closed set of words, and Needle has not been measured on a form that wide.
  The three definitions Needle is given are unchanged by it, season included: Needle still sees one integer, and the ranges are read by the rules from the question.
- **Its confidence score does not separate right from wrong.**
  The engine withholds calls scored under 0.1, and correct readings were often among them.
  The withheld calls are read too, and each is checked against the question and the graph instead of against the score.
- **It is loose about where a name ends** ("bree's husband orson", "plumber mike") and it sometimes invents one ("who got shot" gave `Gaby`).
  A name argument must consist of words from the question, and the character is looked for inside it.
- **Rewording the tool descriptions moved single answers, not the totals.**
  Five sets of descriptions for the three tools, and a system prompt, gave the hybrid 19 to 21 of 22 on `hard-dev`, each failing a different question.

Alone, the untuned Needle reads far fewer questions correctly than the rules do.
So in the eval's "hybrid" reader the rules come first (`routeWithModel` in `src/core/router.ts`) and Needle's reading is used for the two things lookup cannot decide:

1. **Which of two named people the question is about.**
   "Who did Gaby cheat on Carlos with" names two people; the rules can only pair them.
   If Needle picks one and also picks out the kind of relationship, the question becomes that person's relationships of that kind.
2. **Which misspelt word is a name.**
   Spelling tolerance across a whole sentence is unsafe ("arson" is one letter from Orson).
   Inside a span Needle has marked as a name it is safe, so "who is lynnette married to" resolves.

Anything else Needle says is set aside, with the reason.
`routeWithModel` and the three tool definitions the untuned model is given (`needleTools()`) are kept for the eval only.

## The eval

`eval/cases.json` holds questions with the lookup each should become.
`eval/run.ts` scores three readers against them: the rules, the untuned Needle alone, and the hybrid of the two that the Ask panel used before the tuned model.

```sh
make vendor                                   # once: fetch and verify the model
bun eval/run.ts                               # everything
bun eval/run.ts --split hard-dev --mode hybrid --verbose
bun eval/run.ts --tools my-tools.json         # try other tool definitions on Needle
```

Results on 2026-12-22, against the reviewed graph (228 characters, 558 relationships):

| Split | Questions | Rules | Needle alone | Hybrid |
| --- | --- | --- | --- | --- |
| `dev` (tuned on) | 33 | 33 | 20 | 33 |
| `hard-dev` (tuned on) | 22 | 17 | 5 | 19 |
| `test` (held out at first, read since) | 32 | 30 | 15 | 30 |
| `hard-test` (held out until 22 December 2026) | 24 | 19 | 7 | 23 |
| `answers` | 22 | 22 | 2 | 22 |
| `forms` | 28 | 28 | 0 | 28 |

The hard splits are chatty, misspelt, or name two people while asking about one.
`test` was scored once before its failures were read and has informed fixes since.
`hard-test` was first scored once, after all tuning, on the graph before its review (19, 7 and 23); it was scored again on this graph after the routing learned direction, without tuning on its failures.
On 22 December 2026 its failures were read too, in a check of the scoring scripts, so no split of this set is a held-out measure any more: that is [`../eval/test2/`](../eval/test2/README.md).
Until then no rule had been changed for a `hard-test` failure; one has been since, and is named below.
The sets are small: read a difference of one or two questions as noise, and the four-question gain on `hard-test` as real but not precise.

On 20 December the table read 33, 18, 31 and 19 for the rules on the first four splits, and 33, 20, 31 and 23 for the hybrid.
One case in each then changed, with rules changes that were checked on the benchmark below and not on this set, which nothing ran:
a misspelt first name in a `dev` question was taken for another character's surname, and a misspelt surname in a `hard-test` question was no longer respelt (two faults, both mended on 22 December after the `hard-test` failures had been read, so those two rows read 33 and 19 again);
a `hard-dev` question about weddings in one season is now answered with that season's marriages where the case expects a text search (a judgement);
and a `test` question about someone's rivals is now read as the kind "rival" where the case expects every kind of enmity (a deliberate change, and the case is out of date).
`test/cases.test.ts` now holds the rules' count for each split, so that the next change is noticed when it is made.

The `answers` split checks who comes back as well as how the question was read: "Susan's mom" must include Sophie and not Julie, "who does Lynette work for" her bosses and not her nanny, "Porter's siblings" the four that are only inferred, "find all the affairs" people from every season.
It was written alongside the code it tests, so it is a regression suite, not a measure.
Needle alone scores low on it because it copies "mom" or "work" as the kind and nothing tells it which end of the record is meant.

The `forms` split holds the questions `follow_relationships` and the season ranges were built for: chains, counts, rankings, comparisons, "never", and season phrases on every tool.
It too was written with its code and is a regression suite.
Needle alone scores nothing on it because it is not offered the tool and reads "s1-4" as season 4; in the hybrid the rules' reading of these questions stands.
Adding the sixth tool and the ranges left the other five rows as they were in all three columns, and Needle's cached answers were reused, which they are only when its tool definitions are byte for byte the same.

One rule was measured before it was switched on.
Spelling tolerance is off inside a sentence, so "brie's relationships s1-4" went to text search.
A possessive at the very start of a question is a strong sign that the word is a name, so one slip is now allowed there (`RULES.leadingPossessiveSlip` in `src/core/router.ts`).
`bun eval/run.ts --mode rules --no-leading-slip` scores the rules without it: on the 133 questions of the five older splits the two runs print the same lines, so the rule costs no false match there.
It also gains nothing there, since none of those questions opens with a misspelt possessive; its one gain is the `forms` case that was written for it.
The measurement shows no cost; it is too small to show there is none.

What still fails for the rules and the hybrid alike: "has brie ever fought with her son andrew" (the misspelt name is not recognised, so only Andrew is read), "marry alice young" (read as a question about marriage), "any weddings in season 4" (see above), the `test` question about someone's rivals (its case is out of date, as said above), and "that Applewhite woman" (a surname shared by three characters goes to the best connected, which is now Caleb).

Needle's responses are cached in `eval/.cache` per set of tool definitions, so changing the routing code and re-scoring takes a second.

## The benchmark

The eval above asks whether a question was read as the right lookup.
The benchmark asks what the visitor got: the right answer, an admission that the question was not understood, or an answer that looks fine and is wrong.
Its questions are in `../eval/questions.jsonl`, each with a gold answer computed from the graph by the second implementation (`../eval/build_forms.py`, `../data/queryref.py`) and worded by writers who had not read this code (`../eval/WRITING.md`).

```sh
make bench                                           # the dev split, all three ways
make bench JOBS=2                                    # with two processes asking Needle at once
bun eval/bench.ts --mode rules --family chain2 --verbose
bun eval/bench.ts --style plain,chatty --json out.json
bun eval/bench.ts --split test                       # final numbers only
```

Each question is routed by the rules, by Needle alone and by the hybrid; the first call is run; and the result is read as an answer of the gold's type (`eval/score.ts` says exactly how, tool by tool):

| Gold | The system's answer |
| --- | --- |
| people | the people a chain reaches, has in common or lists; the other end of every relationship and inferred tie `relationships_of` returns; the characters `list_characters` returns |
| count | the number `follow_relationships` gives for its one start member; otherwise the size of the people answer |
| top | everyone tied for first place in a ranking, with their number |
| relationships | the relationships listed; for `connection_between` the direct ones, and none when it reports a path through other people |

Every question then gets one of three outcomes:

- **abstained**: no call, a result that is not ok, an argument the result says it did not understand, or a topic search (no question in the set is one).
  This is decided first: a result that lists the right people and says the season was not read is an abstention.
- **correct**: the answer equals the gold.
  Sets are compared as sets; a top must match in its people and in their number.
- **wrong**: everything else, including a result that holds no answer of the gold's type.
  This is the number to bring down.

The report gives, for each way of routing, the share of each outcome, the mean F1 over the questions whose gold is a set of ids (empty against empty is 1; no answer of the gold's type is 0), and how often the tool called was one the question can be answered with; then the same by family of question and by style of wording.
The last two columns, `n*` and `correct*`, count only the questions whose gold is not empty: an answer of nobody, nothing or zero can be matched by a reading that is wrong and finds nothing, so this is the share of correct answers that had to be found.

Needle answers a question in about two seconds on one core, so the questions not yet in the cache are shared among several processes first.
`--jobs N` (or `make bench JOBS=N`) says how many; the default is one fewer than the machine's cores.
After that a run takes seconds, until the tool definitions Needle is given change.

The `test` split is held out.
For its questions the benchmark prints totals and nothing else, with or without `--verbose`, and writes no question, call or answer to the JSON; Needle's answers to them are cached in a file of their own (`eval/.cache/needle-*.test.json`).
Tune on `dev`, and read `test` for a final number.

## Limits

- **Whether a parent is a birth parent, a step-parent or an adoptive one is in the description, not in a field.**
  The lookup reads it from there ("Stepfather and stepson", "raised Zach as their own") to order and label parents and to call a tie `step-`.
  A description that does not say leaves it unsaid.
- **An inferred tie is as complete as the parent and spouse records.**
  Two people with one parent in common are called half-siblings only where the records rule out a second: a parent of one is the other's step-parent, or each has a further parent the other lacks.
  With one shared parent and nothing more on record they are called siblings, since the other parent may simply be missing.
  Aunts, uncles and cousins are found only where recorded.
- **Which end of a directed record is wanted is read from the sentence** by word order and a few passive markers ("was killed by").
  It is not a parser.
- **A husband, a wife, a gardener is a word in a description.**
  The graph records a spouse or an employer; a role word keeps the records whose description says it, drops those that name the other role and not this one, and keeps those that say neither, with a note.
  Most marriages are described without either word (19 of 32), so "Bree's husband" lists her spouses and says which of them the description does not settle.
  "Bree's wife" gets the same list where a description says "husband and wife".
- **Older data still loads.**
  A graph without `kind`, direction, `aliases` or quoted `evidence` (the file before its review) is read as before: kinds are matched against descriptions, parent and child are told apart where the data allows, nothing is inferred, and relationships show as unverified.
- **A chain is read by the signs in the table above and by nothing else.**
  "The enemies of Bree's husband", "who killed Bree's husband" and "the people Bree has been married to" are followed; a clause on a noun that names no people ("the people who work for the firm Gaby hired") is not.
  A chain that also names its middle ("the enemies of Bree's husband Orson") is still read as a question about two people; the rules answer it, so the on-device model's reading is only a click away and not the one shown.
  A follow-up that changes one slot of the last question is not read.
- **"None" is about the record.**
  "Which housewives never had an affair" lists those with no relationship of kind `affair`; a liaison recorded as dating or as a marriage is not counted, and the result says that none on record does not mean it did not happen.
- **English only**, in the rules and in Needle.

## Layout

```
src/core/      the retrieval: no Node, Bun or DOM APIs (fallback.ts: the rules and the
               tuned model, and which reading comes first)
src/node/      reading graph.json from disk
src/server.ts  MCP server      src/cli.ts  shell front end
src/needle/    wrapper over the Cactus WebAssembly engine
src/web/       Ask panel and its worker (bundled into ../web/)
scripts/       build.ts (bundles), vendor.sh (model download and checksums)
test/          unit tests on an invented graph, plus a few stable facts of the real one
eval/          cases.json, cases.ts and run.ts (was the question read as the right lookup);
               bench.ts and score.ts (was the answer right), needle.ts and
               needle-worker.ts (the model, cached, several at once)
```
