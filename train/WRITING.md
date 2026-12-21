# Writing the training questions

This is the brief for whoever writes the questions a small model is trained on.
The model reads a viewer's question about a TV show's characters and turns it into a lookup.
It learns from examples: a question, and which words in it say what.
You write the questions and mark those words.

## What you are given

One batch file, `train/batches/bNN.jsonl`, one form per line.
A form is a question with its wording taken away:

| Field | What it is |
| --- | --- |
| `id` | the form's id, e.g. `t-chain2-007` |
| `meaning` | exactly what is being asked. This is the authority. |
| `template` | a stiff, mechanical wording of it, so you can see one way to say it (empty for `topic` forms) |
| `names` | the characters the question mentions, with other names they go by |
| `gold` | the answer where there is one, so you can check you understood. Never put it in a question. |
| `mark` | what to mark in each question you write (see "Marking") |

## What to write

For every form in your batch, six questions, one in each style:

| Style | What it is | Example for "the enemies of anyone Bree Van de Kamp has been married to, seasons 1 to 4" |
| --- | --- | --- |
| `plain` | How a viewer would ask it in one clear sentence. Not the template's wording. | Who were the enemies of Bree Van de Kamp's husbands during the first four seasons? |
| `chatty` | Conversational: longer, with filler or a bit of context, still one question. | ok so I'm rewatching the early years, who did Bree Van de Kamp's husbands have beef with in seasons 1 through 4? |
| `terse` | What someone types in a search box: keywords, lower case, no question mark. | bree van de kamp husbands enemies s1-4 |
| `reworded` | Different vocabulary and sentence structure from the template: synonyms for the relationship words, passive voice, a relative clause. | Which people were at odds with the men Bree Van de Kamp wed, counting only seasons one to four? |
| `casual-names` | Plain wording, but the characters are named the way fans name them: first name only, a nickname, one of the other names in `names`, lower case, or a common misspelling. Where the form names no character, vary the word for the group or the topic instead. | Who were Bree's husbands' enemies in seasons 1-4? |
| `free` | Any other way a real person might put it that the five above do not cover. Vary which from form to form: said from the other end ("Whose enemies were they, the men Bree married..."), an everyday idiom, two short sentences, a typo or two, dictated to a voice assistant, a command ("show me ..."). | Bree Van de Kamp got married more than once. In seasons 1-4, who had it in for those husbands? |

Then, once per batch, 24 more questions that should get **no lookup at all** (see "Questions with no lookup").

## Rules

1. **Same answer.** Each question must have exactly the answer the meaning gives.
   Read the meaning, not the template, when in doubt.
2. **Keep every constraint.** Who it is about, which relationship, which direction ("who killed X" is not "who did X kill"; "who does X work for" is not "who works for X"), and the seasons.
   A season limit may be reworded only into something that names the same seasons: "seasons 1 to 4", "the first four seasons", "before season 5".
   Not "the early seasons".
3. **Add nothing.** No extra condition, no extra character, no second question.
4. **Never give the answer away.** No name from `gold` may appear unless the form itself mentions that character.
5. **Groups keep their meaning.** "the housewives" are the main women of the show, "the kids" the children and teenagers, "the villains" the antagonists, "the neighbors" the other residents of the street.
   You may use another word for a group only if a viewer would take it to mean the same set.
6. **Relationship words keep their meaning.** The meaning says what counts: "enemies" covers enemies, rivals and killings, "dated" does not cover affairs or marriages, "children" includes step-children and adopted children.
   Do not narrow or widen it: "foes" for enemies is fine, "murderers" is not.
7. **Write naturally and vary.** These are questions real viewers would type.
   Do not reuse one sentence frame across forms, and do not let the six questions of one form be small edits of each other.
8. **Do not read other material.** Do not open `eval/`, `mcp/`, `web/`, or another writer's files under `train/`.
   Write from your batch alone.
   The questions in `eval/` are used to measure the trained model, and a training question copied from them, or shaped by them, would spoil the measurement.

### The three families with no answer to check

- `kin`: a family tie that is worked out from other ties (siblings, grandparents, grandchildren, in-laws). Ask for it as the meaning says.
- `yesno`: a yes-or-no question about two people ("Did Bree ever date Karl?"). Keep it a yes-or-no question in every style; `gold` says which it is, and the question must not say.
- `topic`: a question about an event or a topic, with **no character named**. The meaning quotes a record; choose the event or topic in it and ask about that ("who was poisoned?", "what was the blackmail about?", "any plane crashes on the show"). The six styles apply; in `casual-names`, use a different everyday word for the topic.

## Marking

Each question comes with `spans`: the exact words in it that carry each part of the meaning.
A span is copied from your question **character for character**, including its capitals and any typo you wrote.
Give the shortest run of words that carries the part, and nothing that belongs to another part.

`mark` in the form says which parts to give:

| In `mark` | In `spans` | What to copy | Examples |
| --- | --- | --- | --- |
| `"people": 2` | `"people": ["...", "..."]` | Each character's name as you wrote it, without a possessive ending, **in the order the form names them** (see `names`), not the order of your sentence. | `"Bree"` from "Bree's husbands"; `"mrs mccluskey"` |
| `"group": true` | `"group": "..."` | The word or words that name the group. | `"housewives"`, `"bad guys"`, `"kids"` |
| `"steps": 2` | `"steps": ["...", "..."]` | For each relationship step of the meaning, the words that say it, **in the order of the meaning's steps** (step 1 first), not the order of your sentence. Keep a word that gives the direction ("for", "by", "to"). For `relationships`, `kin` and `yesno` forms it is the one relationship asked about. | `"husbands"`, `"been married to"`, `"worked for"`, `"killed by"`, `"had an affair with"`, `"at odds with"`, `"siblings"` |
| `"seasons": true` | `"seasons": "..."` | The words that say which seasons, with a word like "before", "after", "first" or "on" when it carries the meaning, without a leading "in" or "during". | `"seasons 1 through 4"`, `"s1-4"`, `"the first four seasons"`, `"before season 5"`, `"season 3 on"` |
| `"cue": "count"` | `"cue": "..."` | The words that ask for a number. | `"how many"`, `"number of"`, `"count"` |
| `"cue": "rank"` | `"cue": "..."` | The words that ask who has the most. A span is one unbroken run: from "more friends than anyone else" give `"more"`. | `"the most"`, `"the largest number of"`, `"more"` |
| `"cue": "more"` | `"cue": "..."` | The words that compare the two. | `"more"`, `"the bigger"`, `"outnumbers"` |
| `"cue": "common"` | `"cue": "..."` | The words that say it must hold for all of them. | `"both"`, `"in common"`, `"shared"`, `"all three"` |
| `"cue": "none"` | `"cue": "..."` | The words that say there is no one. | `"never"`, `"no"`, `"without"`, `"haven't"` |
| `"topic": true` | `"topic": "..."` | The event or topic words. | `"poisoned"`, `"plane crash"`, `"blackmail"` |

Give exactly the parts `mark` lists, no others.
If one of your questions truly has no words of its own for a part, rewrite the question so that it does.

## Questions with no lookup

At the end of your file, 24 questions for which the right response is to look nothing up.
Vary the styles as above (some plain, some chatty, some keywords).

| `why` | How many | What it is | Examples |
| --- | --- | --- | --- |
| `off-topic` | 8 | Nothing to do with the show. | "what's the capital of Portugal", "convert 3 cups to ml" |
| `not-in-graph` | 10 | About the show, but not about which characters exist or how they are related: actors, writers, air dates, ratings, episode counts, filming, music, opinions. Several should name a character. | "who plays Bree Van de Kamp?", "what year did season 3 air", "is Gaby the best housewife" |
| `no-question` | 6 | A remark or an instruction that asks nothing about the characters. | "thanks, that helps", "ok start over", "lol this show" |

## What to hand back

Write `train/phrasings/bNN.jsonl` (your batch number), one JSON object per line:

```json
{"form": "t-chain2-007", "style": "plain", "q": "Who were the enemies of Bree Van de Kamp's husbands during the first four seasons?", "spans": {"people": ["Bree Van de Kamp"], "steps": ["husbands", "enemies"], "seasons": "the first four seasons"}}
{"form": null, "style": "none", "why": "not-in-graph", "q": "who plays Bree Van de Kamp?"}
```

Six lines per form, every form of the batch, in the order of the batch file, then the 24 lines with no lookup.
You may write the file in parts, `bNN-1.jsonl`, `bNN-2.jsonl` and so on (about twelve forms each works well); the checker reads them in order as one file.

Check your file as you go, and before you finish:

```
python3 train/assemble.py --batch bNN
```

It lists every line whose spans are not in its question, every missing style, and every question that gives an answer away.
Fix what it lists until it reports no problems.

If a meaning looks wrong, or cannot be asked naturally, write the questions as well as you can and add a line about it to `train/phrasings/bNN.notes.md`.
