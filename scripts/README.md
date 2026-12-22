# Scripts

Two checks that sit outside `make check`: one drives the page in a browser, the other lists oddities in the graph for a person to read.

| Script | What it does |
| --- | --- |
| `browser_test.py` | opens the page in headless Chromium and clicks through the graph, the evidence panel, the Ask panel and the on-device model's switch |
| `graph_audit.py` | lists records in `data/graph.json` that the validator accepts and a reader may want to look at |

## browser_test.py

```bash
uv run scripts/browser_test.py                       # serves this checkout itself, on a free port
uv run scripts/browser_test.py --base http://localhost:8000
uv run scripts/browser_test.py --model               # also switch the on-device model on and ask it
uv run scripts/browser_test.py --shots /some/folder  # keep a screenshot of each stage
```

It ends with `BROWSER_OK`, or with a list of what failed and exit status 1.
`uv` fetches Playwright the first time; nothing is installed into the repository.

What it checks:

- The graph draws exactly the characters and relationships `data/graph.json` holds for season 1, for all seasons and for seasons 3 to 4.
- A tooltip appears on a character.
- A click on a relationship shows its evidence, a click on a character shows that character, a tie in the character's panel opens that relationship, and Escape closes the panel.
- The Ask panel answers a plain question, a count, a set, a chain, a question about a season the show does not have, and a question that is not about the show; a click on an answer's row opens its evidence; Clear gives the visitor's own seasons back.
- The on-device model's switch is off when the page opens.
- With `--model`: the model loads, and the panel says so when the model read a question the same way as the rules.
  A question the rules cannot read is answered by the model and marked as its reading.
  Where the two read a question differently, the rules' answer shows first with a button for the other, the button shows the model's reading and brings the rules' back, and a word the rules read nothing by puts the model's reading first.
  A question that is not about the show still gets no answer.
- The page says so when `data/graph.json` cannot be fetched.
- The page logged no errors.

### Setting Chromium up, once

```bash
uv run --with playwright playwright install chromium-headless-shell
```

On a machine where Chromium's system libraries are missing and there is no root access, they can be unpacked into the home directory instead.
This is what was needed on Ubuntu 24.04:

```bash
mkdir -p ~/.cache/chromium-libs/debs && cd ~/.cache/chromium-libs/debs
apt-get download libnss3 libnspr4 libasound2t64 libatk-bridge2.0-0t64 libatspi2.0-0t64 libatk1.0-0t64
for d in *.deb; do dpkg -x "$d" ..; done
export LD_LIBRARY_PATH=~/.cache/chromium-libs/usr/lib/x86_64-linux-gnu
```

`ldd` on the `chrome-headless-shell` binary that Playwright installed lists any library still missing.

## graph_audit.py

```bash
python3 scripts/graph_audit.py                 # data/graph.json
python3 scripts/graph_audit.py some/graph.json
```

Each heading is followed by the records it found:

- relationships with no `kind`;
- the same pair and kind recorded more than once;
- a pair whose spouse, dating, ex-spouse and affair records share seasons;
- an id whose last word disagrees with the record's type or kind (`betty-bree-friends` has the kind `neighbor`);
- descriptions that name a season;
- characters with no relationship;
- a relationship in seasons where one of its two characters does not appear;
- parent records that point from a child to an adult.

Nothing it prints is an error by itself.
Most entries are true of the show: a couple who dated, married and divorced have three records whose seasons touch.
The list is for going through after a merge of reviews or a round of edits.
