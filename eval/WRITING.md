# Writing the questions

This is the brief given to whoever writes the questions of the evaluation set: a person, or
a language model that has not read the code being evaluated.

## What you are given

`eval/forms.jsonl`, one form per line. A form is a question with its wording taken away:

| Field | What it is |
| --- | --- |
| `id` | the form's id, e.g. `chain2-007` |
| `meaning` | exactly what is being asked. This is the authority. |
| `template` | a stiff, mechanical wording of it, so you can see one way to say it |
| `names` | the characters the question mentions, with other names they go by |
| `gold` | the answer, so you can check you understood the meaning. Never put it in a question. |

## What to write

For every form in your batch, five questions, one in each style:

| Style | What it is | Example for "the enemies of anyone Bree Van de Kamp has been married to, seasons 1 to 4" |
| --- | --- | --- |
| `plain` | How a viewer would ask it in one clear sentence. Not the template's wording. | Who were the enemies of Bree Van de Kamp's husbands during the first four seasons? |
| `chatty` | Conversational: longer, with filler or a bit of context, still one question. | ok so I'm rewatching the early years, who did Bree Van de Kamp's husbands have beef with in seasons 1 through 4? |
| `terse` | What someone types in a search box: keywords, lower case, no question mark. | bree van de kamp husbands enemies s1-4 |
| `reworded` | Different vocabulary and sentence structure from the template: synonyms for the relationship words, passive voice, a relative clause. | Which people were at odds with the men Bree Van de Kamp wed, counting only seasons one to four? |
| `casual-names` | Plain wording, but the characters are named the way fans name them: first name only, a nickname, one of the other names in `names`, lower case, or a common misspelling. Where the form names no character, vary the word for the group instead. | Who were Bree's husbands' enemies in seasons 1-4? |

## Rules

1. **Same answer.** Each question must have exactly the answer the meaning gives. Read the
   meaning, not the template, when in doubt.
2. **Keep every constraint.** Who it is about, which relationship, which direction ("who killed
   X" is not "who did X kill"; "who does X work for" is not "who works for X"), and the seasons.
   A season limit may be reworded only into something that names the same seasons: "seasons 1
   to 4", "the first four seasons", "before season 5". Not "the early seasons".
3. **Add nothing.** No extra condition, no extra character, no second question.
4. **Never give the answer away.** No name from `gold` may appear unless the form itself
   mentions that character.
5. **Groups keep their meaning.** "the housewives" are the main women of the show, "the kids"
   the children and teenagers, "the villains" the antagonists, "the neighbors" the other
   residents of the street. You may use another word for a group ("the wives", "the bad guys",
   "the children") only if a viewer would take it to mean the same set.
6. **Relationship words keep their meaning.** The meaning says what counts: for instance
   "enemies" covers enemies, rivals and killings, "dated" does not cover affairs or marriages,
   "children" includes step-children and adopted children. Do not narrow or widen it: "foes" or
   "people she clashed with" for enemies is fine, "murderers" is not.
7. **Write naturally.** These are questions real viewers would type. Vary them: do not reuse
   one sentence frame across forms.
8. **Do not read the code under evaluation.** Do not open `mcp/`, `web/`, or the other files in
   `eval/`. Write from the form alone. The point of the set is that its questions were not
   shaped by the rules that will be scored on them.

If a meaning looks wrong, or cannot be asked naturally, write the questions as well as you
can and add a line about it to your notes file.

## What to hand back

One JSON object per line, in the file you were given for your batch:

```json
{"form": "chain2-007", "style": "plain", "q": "Who were the enemies of Bree Van de Kamp's husbands during the first four seasons?"}
```

Five lines per form, every form of the batch, in the order of `forms.jsonl`.
