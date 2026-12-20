"""Read the episode corpus (corpus/) and check quotes against it.

The corpus is plain text built from pinned wiki revisions by
sources/build_corpus.py. Each episode file is split into sections headed

    ## [source] Section name

where source is `wikipedia`, `wikipedia-article` or `fandom`. A piece of
evidence in the graph names an episode, a source and a section, and carries a
quote that must appear in that section word for word.

Command line:

    python corpus.py sections S01E02          list the sections of an episode
    python corpus.py find "some words"        which episodes/sections contain it
    python corpus.py find "some words" 3      ... only in season 3
"""
import functools
import json
import re
import sys
from pathlib import Path

CORPUS_DIR = Path(__file__).resolve().parent / "corpus"
SECTION_HEADING = re.compile(r"^## \[([a-z-]+)\] (.+)$", re.M)

_PUNCTUATION = str.maketrans({
    "‘": "'", "’": "'", "“": '"', "”": '"', "–": "-", "—": "-", "\u00a0": " ",
})


def normalize(text):
    """Fold differences that do not change the words: spacing, quote style."""
    text = text.translate(_PUNCTUATION).replace("…", "...")
    return re.sub(r"\s+", " ", text).strip()


@functools.cache
def episodes():
    """{episode id: index entry}, in broadcast order."""
    with open(CORPUS_DIR / "episodes.json", encoding="utf-8") as f:
        return {e["id"]: e for e in json.load(f)["episodes"]}


@functools.cache
def sections(episode_id):
    """{(source, section name): text} for one episode."""
    text = (CORPUS_DIR / episodes()[episode_id]["file"]).read_text(encoding="utf-8")
    parts = SECTION_HEADING.split(text)
    return {(parts[i], parts[i + 1].strip()): parts[i + 2].strip()
            for i in range(1, len(parts), 3)}


def quote_problem(episode_id, source, section, quote):
    """None if the quote is in that section; otherwise a message saying why not."""
    if episode_id not in episodes():
        return f"unknown episode {episode_id!r}"
    found = sections(episode_id)
    if (source, section) not in found:
        names = ", ".join(f"[{s}] {n}" for s, n in found)
        return f"{episode_id} has no section [{source}] {section}; it has: {names}"
    wanted = normalize(quote)
    if wanted in normalize(found[(source, section)]):
        return None
    elsewhere = [f"[{s}] {n}" for (s, n), text in found.items() if wanted in normalize(text)]
    if elsewhere:
        return (f"quote is not in {episode_id} [{source}] {section}, "
                f"but is in {', '.join(elsewhere)}")
    return f"quote not found anywhere in {episode_id}: {quote[:80]!r}"


def find(words, season=None):
    wanted = normalize(words).lower()
    for episode_id, entry in episodes().items():
        if season is not None and entry["season"] != season:
            continue
        for (source, name), text in sections(episode_id).items():
            if wanted in normalize(text).lower():
                yield episode_id, source, name


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 2 and args[0] == "sections":
        for (source, name), text in sections(args[1]).items():
            print(f"[{source}] {name}  ({len(text)} chars)")
    elif len(args) in (2, 3) and args[0] == "find":
        season = int(args[2]) if len(args) == 3 else None
        for episode_id, source, name in find(args[1], season):
            print(f"{episode_id} [{source}] {name}")
    else:
        sys.exit(__doc__)
