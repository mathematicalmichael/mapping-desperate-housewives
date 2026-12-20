"""Turn the downloaded wikitext (raw/) into the plain-text corpus (../corpus/).

Output, all derived from the revisions pinned in sources.lock.json:

  ../corpus/episodes.json        index of the 180 episodes and their sources
  ../corpus/episodes/SxxEyy.md   everything the sources say about one episode,
                                 split into sections headed `## [source] Name`
  ../corpus/pages/<site>/*.md    every other article (characters, places, ...)

The episode files are what evidence in graph.json is quoted from, so their
section headings follow a fixed grammar (see corpus.py, which reads them back).
Sources inside an episode file:

  wikipedia          the episode's summary in the season article
  wikipedia-article  the plot section of the episode's own article, if any
  fandom             the episode's page on the Desperate Housewives Fandom wiki
"""
import json
import re
import shutil
import sys
import urllib.parse
from pathlib import Path

import mwparserfromhell as mw
from mwparserfromhell import nodes

HERE = Path(__file__).resolve().parent
LOCK_PATH = HERE / "sources.lock.json"
RAW_DIR = HERE / "raw"
CORPUS_DIR = HERE.parent / "corpus"

# Level-2 sections that carry nothing about the story.
SKIPPED_SECTIONS = {
    "gallery", "navigation", "references", "external links", "reception",
    "ratings", "notes and references", "see also", "home media", "dvd release",
    "footnotes", "bibliography", "further reading",
}
# Level-2 sections whose level-3 children become sections of their own.
SPLIT_SECTIONS = {"plot"}
# Parts of the plot are sections of their own wherever a page nests them (one
# page files its last three acts under "Act III").
ACT_HEADING = re.compile(r"(?i)^(teaser|act [ivx]+|epilogue)$")
# Markup the wikis left unbalanced (a quote template that is never closed, half
# a link) reaches us as plain text. The markup goes, the words stay.
RESIDUE = (
    (re.compile(r"(?i)\{\{\s*quote(?: 2)?\s*(?:\|\s*(?:text\s*=)?)?"), ""),
    (re.compile(r"\|\s*(?:prev|next)\s*=[^|}\n]*\n?"), ""),
    (re.compile(r"\|\s*([^|{}\[\]\n]{1,40}?)\s*\}\}"), " — \\1\n"),  # "...|Mary Alice Young}}"
    (re.compile(r"\|?\]?\}\}|\{\{|\[\[|\]\]|\{C\}?"), ""),
    # Links to the same page on the wiki's other-language editions.
    (re.compile(r"(?m)^(?:cs|de|es|fi|fr|he|hu|it|ja|nl|pl|pt|ro|ru|sv|tr|zh):\S.*$"), ""),
)
# Pages about real people (actors, crew) are not part of the story.
PEOPLE_INFOBOXES = {"infobox cast", "infobox actor", "infobox crew", "infobox person"}

# Legend of the Fandom page "Character appearances" (episode number = cell colour).
APPEARANCE_COLOURS = {
    "#FF0000": "dies",
    "#AAAAAA": "appears-no-lines",
    "#006600": "appears",
    "#006000": "appears",
    "#0267FD": "photo-or-video-only",
    "#0276FD": "photo-or-video-only",
    "#FF8800": "flashback",
    "#AA00FF": "vision-or-dream",
    "#FFF700": "previously-on-footage",
    "#333333": "voice-only",
    "#FFFFFF": "absent",
}

HEADING = "\x00H{level}\x00{title}\x00"


# ---------------------------------------------------------------------------
# wikitext -> text


def template_name(template):
    name = str(template.name).strip().replace("_", " ")
    name = re.sub(r"^template:", "", name, flags=re.I)
    return re.sub(r"\s+", " ", name).lower()


def param(template, *names):
    for name in names:
        if template.has(name, ignore_empty=True):
            return template.get(name).value
    return None


class Renderer:
    """Renders wikicode to plain text. Headings come out as HEADING markers."""

    def __init__(self, episode_labels=None):
        # "3.02" -> '"It Takes Two" (S03E02)', for Fandom's {{ep|3.02}}
        self.episode_labels = episode_labels or {}

    def render(self, code):
        if code is None:
            return ""
        if isinstance(code, str):
            code = mw.parse(code)
        return "".join(self.node(n) for n in code.nodes)

    def inline(self, code):
        """Render a value onto one line (used for infobox fields and titles)."""
        text = self.render(code)
        text = re.sub(r"\s*\n\s*", "; ", text.strip())
        return re.sub(r"[ \t]+", " ", text).strip("; ")

    def node(self, n):
        if isinstance(n, nodes.Text):
            return str(n.value)
        if isinstance(n, nodes.Wikilink):
            return self.wikilink(n)
        if isinstance(n, nodes.Template):
            return self.template(n)
        if isinstance(n, nodes.Tag):
            return self.tag(n)
        if isinstance(n, nodes.Heading):
            title = self.inline(n.title)
            return "\n" + HEADING.format(level=n.level, title=title) + "\n"
        if isinstance(n, nodes.ExternalLink):
            return self.render(n.title) if n.title else ""
        if isinstance(n, nodes.HTMLEntity):
            return n.normalize()
        return ""  # comments, template arguments

    def wikilink(self, n):
        title = str(n.title).strip()
        if re.match(r"(?i)^:?(file|image|category|media)\s*:", title):
            return ""
        if n.text is not None:
            return self.render(n.text)
        return title.lstrip(":")

    def tag(self, n):
        tag = str(n.tag).strip().lower()
        if tag in ("ref", "references", "gallery", "score", "math", "timeline", "imagemap"):
            return ""
        if tag in ("br", "hr"):
            return "\n"
        if tag == "li":
            return "- "
        if tag in ("dd", "dt"):
            return ""
        if tag == "nowiki":
            return str(n.contents) if n.contents is not None else ""
        if tag == "table":
            return "\n" + self.render(n.contents) + "\n"
        if tag == "tr":
            cells = self.render(n.contents).strip().strip("|").strip()
            return cells + "\n" if cells else ""
        if tag in ("td", "th"):
            return self.inline(n.contents) + " | "
        return self.render(n.contents)

    def template(self, t):
        name = template_name(t)

        if name == "ep":  # Fandom: {{ep|3.02}}
            code = self.inline(param(t, "1"))
            return self.episode_labels.get(code, code)
        if name == "e":  # Fandom: {{E|Putting It Together}}
            return '"' + self.inline(param(t, "1")) + '"'

        if name in ("quote", "quote 2", "cquote", "quote box", "blockquote"):
            text = self.render(param(t, "text", "quote", "1")).strip()
            who = self.inline(param(t, "2", "source", "author", "sign"))
            if not text:
                return ""
            quoted = "\n".join("> " + line.strip() for line in text.split("\n") if line.strip())
            return "\n\n" + quoted + (f"\n> — {who}" if who else "") + "\n\n"

        if name.startswith("character appearances"):
            return "\n" + self.appearances(t) + "\n"
        if "infobox" in name or name == "episode":
            return "\n" + self.infobox(t) + "\n"

        if name in ("episode list/sublist", "episode list"):
            numbers, titles = self.episode_row(t)
            number = "/".join(map(str, numbers))
            summary = self.render(param(t, "ShortSummary")).strip()
            return f"\n\nEpisode {number}: {' / '.join(titles)}\n{summary}\n"

        # Small Wikipedia formatting templates.
        if name == "nbsp":
            return " "
        if name in ("'s", "'"):
            return name
        if name in ("small", "sic", "nowrap", "lang", "abbr", "notatypo"):
            return self.render(param(t, "1"))
        if name in ("start date", "end date", "birth date", "death date"):
            parts = [self.inline(param(t, str(i))) for i in (1, 2, 3)]
            return iso_date(parts)
        if name == "marriage":
            who = self.inline(param(t, "1"))
            years = "–".join(x for x in (self.inline(param(t, "2")), self.inline(param(t, "3"))) if x)
            reason = self.inline(param(t, "reason", "end"))
            detail = ", ".join(x for x in (f"m. {years}" if years else "", reason) if x)
            return f"{who} ({detail})" if detail else who
        if name in ("plainlist", "flatlist", "unbulleted list", "ubl", "hlist", "plain list"):
            return "\n".join(self.render(p.value) for p in t.params if not p.showkey) + "\n"
        if name in ("cmain", "crecurring", "cguest", "calso starring", "cspecial guest"):
            return self.inline(param(t, "1")) or name[1:].capitalize()
        if name in ("cnone", "n/a"):
            return "—"
        return ""

    def episode_row(self, t):
        """(numbers within the season, titles) of a Wikipedia episode-table row.

        A double-length episode is a single row, written either as
        `EpisodeNumber2 = 23<hr>24` or as `NumParts = 2` with `_1`/`_2` fields.
        """
        if t.has("NumParts"):
            parts = range(1, int(self.inline(param(t, "NumParts"))) + 1)
            numbers = [self.inline(param(t, f"EpisodeNumber2_{i}", f"EpisodeNumber_{i}")) for i in parts]
            titles = [self.inline(param(t, f"Title_{i}", f"RTitle_{i}")) for i in parts]
        else:
            numbers = self.render(param(t, "EpisodeNumber2", "EpisodeNumber")).split("\n")
            titles = self.render(param(t, "Title", "RTitle")).split("\n")
        numbers = [int(n) for n in re.findall(r"\d+", " ".join(numbers))]
        titles = [x.strip().strip('"“”') for x in titles if x.strip()]
        return numbers, titles

    def appearances(self, t):
        """One row of Fandom's "Character appearances" grid, as one line.

        The wiki encodes each episode as a cell colour; APPEARANCE_COLOURS
        turns the colours of its legend back into words.
        """
        cells = []
        for p in t.params:
            key = str(p.name).strip()
            if key.isdigit():
                colour = self.inline(p.value).upper()
                cells.append(f"{key}={APPEARANCE_COLOURS.get(colour, colour)}")
        return f"{self.inline(param(t, 'char'))}: " + " ".join(cells)

    def infobox(self, t):
        lines = []
        for p in t.params:
            key = str(p.name).strip()
            if re.search(r"(?i)image|caption|colou?r|size|width|imdb|^prev$|^next$", key):
                continue
            value = self.inline(p.value)
            if value:
                lines.append(f"{key}: {value}")
        return "\n".join(lines)


def iso_date(parts):
    try:
        year, month, day = (int(re.sub(r"\D", "", p)) for p in parts)
        return f"{year:04d}-{month:02d}-{day:02d}"
    except ValueError:
        return " ".join(p for p in parts if p)


def tidy(text):
    """Drop leftover markup and normalise whitespace: no trailing spaces, at
    most one blank line."""
    text = text.replace("\xa0", " ").replace("\u200b", "")
    for pattern, replacement in RESIDUE:
        text = pattern.sub(replacement, text)
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]
    text = "\n".join(lines)
    text = re.sub(r"\n- *\n", "\n", text)  # empty bullets
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def split_sections(text):
    """[(level, title, body)] from rendered text; the lead has level 0."""
    parts = re.split(r"\x00H(\d)\x00([^\x00]*)\x00", text)
    sections = [(0, "", parts[0])]
    for i in range(1, len(parts), 3):
        sections.append((int(parts[i]), parts[i + 1].strip(), parts[i + 2]))
    return sections


def story_sections(text):
    """Group rendered text into named sections: [(name, body)].

    Level-2 headings name the sections. Deeper headings stay inside their
    section as `#### Title` lines, except under "Plot", whose direct children
    (Teaser, Act I, ...) become sections of their own.
    """
    out = []
    skipping = False
    splitting = False
    for level, title, body in split_sections(text):
        if level == 0:
            out.append(["Intro", body])
            continue
        if level <= 2:
            skipping = title.lower() in SKIPPED_SECTIONS
            splitting = title.lower() in SPLIT_SECTIONS
            if not skipping:
                out.append([title, body])
        elif skipping:
            continue
        elif (splitting and level == 3) or ACT_HEADING.match(title):
            out.append([title, body])
        else:
            out[-1][1] += f"\n\n#### {title}\n\n{body}"

    merged = {}
    for name, body in out:
        body = tidy(body)
        if body:
            name = re.sub(r"[\[\]\n]", "", name).strip() or "Untitled"
            merged[name] = (merged[name] + "\n\n" + body) if name in merged else body
    return list(merged.items())


# ---------------------------------------------------------------------------
# reading the pinned sources


def load_sources():
    lock = json.loads(LOCK_PATH.read_text(encoding="utf-8"))
    for site, info in lock["sites"].items():
        for page in info["pages"]:
            path = RAW_DIR / site / f"{page['pageid']}.{page['revid']}.wikitext"
            if not path.exists():
                sys.exit(f"missing {path}: run `make sources` first")
            page["site"] = site
            page["wikitext"] = path.read_text(encoding="utf-8")
            page["url"] = info["page_url"] + "?" + urllib.parse.urlencode(
                {"title": page["title"].replace(" ", "_"), "oldid": page["revid"]})
    return lock


def source_ref(page):
    return {"title": page["title"], "revid": page["revid"],
            "timestamp": page["timestamp"], "url": page["url"]}


def episode_id(season, number):
    return f"S{season:02d}E{number:02d}"


def first_infobox(code, wanted):
    for t in code.filter_templates(recursive=False):
        if wanted(template_name(t)):
            return t
    return None


def wikipedia_episodes(lock, renderer):
    """Episodes listed in the eight Wikipedia season articles.

    A double-length episode is one table row on Wikipedia ("23<hr>24"); it
    becomes two episodes here that share the row's summary.
    """
    pages = {p["title"]: p for p in lock["sites"]["wikipedia"]["pages"]}
    episodes = {}
    for season in range(1, 9):
        page = pages[f"Desperate Housewives season {season}"]
        code = mw.parse(page["wikitext"])
        rows = [t for t in code.filter_templates(recursive=True)
                if template_name(t) == "episode list/sublist"]
        for row in rows:
            numbers, titles = renderer.episode_row(row)
            summary = tidy(renderer.render(param(row, "ShortSummary")))
            for i, number in enumerate(numbers):
                note = ""
                if len(numbers) > 1:
                    span = "–".join(episode_id(season, n) for n in (numbers[0], numbers[-1]))
                    note = (f"(Wikipedia summarises {span} together, as one double-length "
                            f"episode; this summary covers both.)\n\n")
                episodes[(season, number)] = {
                    "id": episode_id(season, number),
                    "season": season,
                    "episode": number,
                    "title": titles[i] if len(titles) == len(numbers) else " / ".join(titles),
                    "air_date": renderer.inline(param(row, "OriginalAirDate")),
                    "sources": {"wikipedia": source_ref(page)},
                    "sections": [("wikipedia", "Summary", note + summary)],
                }
    return episodes


def fandom_episode_pages(lock):
    """{(season, number): page} for Fandom pages that carry an episode infobox."""
    found = {}
    for page in lock["sites"]["fandom"]["pages"]:
        code = mw.parse(page["wikitext"])
        box = first_infobox(code, lambda n: n in ("episode", "new infobox episode"))
        if box is None:
            continue
        season = re.sub(r"\D", "", str(param(box, "season", "season_num") or ""))
        number = re.sub(r"\D", "", str(param(box, "number", "ep_num") or ""))
        if not (season and number and 1 <= int(season) <= 8):
            continue
        key = (int(season), int(number))
        page["code"], page["infobox"] = code, box
        if key in found:
            # e.g. "Pilot" and "Unaired Pilot": the wiki's own episode-code
            # redirect ("1.01") says which page is the aired episode.
            code_redirect = f"{key[0]}.{key[1]:02d}"
            claimants = [p for p in (found[key], page) if code_redirect in p["redirects"]]
            if len(claimants) != 1:
                sys.exit(f"two Fandom pages claim {key}: {found[key]['title']}, {page['title']}")
            page = claimants[0]
        found[key] = page
    return found


def fandom_cast(renderer, box):
    """Cast lists kept in the newer Fandom episode infobox."""
    parts = []
    for p in box.params:
        key = str(p.name).strip()
        if re.search(r"(?i)starring|guest|costar", key):
            people = tidy(renderer.render(p.value))
            if people:
                parts.append(f"#### {key}\n\n{people}")
    return "\n\n".join(parts)


def add_fandom(episode, page, renderer):
    episode["sources"]["fandom"] = source_ref(page)
    # The infobox is metadata, not story; only its cast lists are kept (below).
    text = renderer.render(page["code"]).replace(renderer.template(page["infobox"]), "", 1)
    sections = dict(story_sections(text))
    cast = fandom_cast(renderer, page["infobox"])
    if cast:
        sections["Cast"] = (sections["Cast"] + "\n\n" + cast) if "Cast" in sections else cast
    for name, text in sections.items():
        episode["sections"].append(("fandom", name, text))


def add_wikipedia_articles(episodes, lock, renderer):
    """Attach the plot of the few episodes that have their own Wikipedia article."""
    for page in lock["sites"]["wikipedia"]["pages"]:
        code = mw.parse(page["wikitext"])
        box = first_infobox(code, lambda n: n == "infobox television episode")
        if box is None:
            continue
        season = int(re.sub(r"\D", "", str(param(box, "season"))))
        numbers = [int(x) for x in re.findall(r"\d+", str(param(box, "episode")))]
        sections = dict(story_sections(renderer.render(code)))
        plot = sections.get("Plot") or sections.get("Plot summary")
        if not plot:
            # Plot split into sub-sections (Background / Episode ...).
            plot = "\n\n".join(f"#### {k}\n\n{v}" for k, v in sections.items()
                               if k.lower() in ("background", "episode", "synopsis"))
        if not plot:
            sys.exit(f"no plot section found in Wikipedia article {page['title']}")
        page["is_episode_article"] = True
        for number in numbers:
            episode = episodes[(season, number)]
            episode["sources"]["wikipedia-article"] = source_ref(page)
            episode["sections"].append(("wikipedia-article", "Plot", plot))


# ---------------------------------------------------------------------------
# writing the corpus


def write_episode(episode):
    lines = [f"# {episode['id']} · {episode['title']}", "",
             f"Season {episode['season']}, episode {episode['episode']}. "
             f"First aired {episode['air_date']}.", "", "Sources (pinned revisions):", ""]
    for source, ref in episode["sources"].items():
        lines.append(f"- {source}: \"{ref['title']}\", revision {ref['revid']} — {ref['url']}")
    for source, name, text in episode["sections"]:
        # Keep the section grammar unambiguous: no body line may look like a heading.
        text = re.sub(r"(?m)^(#{1,3}) ", r"#### ", text)
        lines += ["", f"## [{source}] {name}", "", text]
    path = CORPUS_DIR / "episodes" / f"{episode['id']}.md"
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def slug(title):
    return re.sub(r"[^A-Za-z0-9.()-]+", "_", title).strip("_")


def write_page(page, renderer, used):
    code = mw.parse(page["wikitext"])
    text = renderer.render(code)
    text = re.sub(r"\x00H(\d)\x00([^\x00]*)\x00", lambda m: "#" * int(m.group(1)) + " " + m.group(2), text)
    text = tidy(text)
    if not text:
        return False
    name = slug(page["title"])
    if name.lower() in used:
        name += f".{page['pageid']}"
    used.add(name.lower())
    head = [f"# {page['title']}", "",
            f"Source: {page['site']}, revision {page['revid']} — {page['url']}"]
    if page["redirects"]:
        head.append("Also known as (redirects): " + "; ".join(page["redirects"]))
    path = CORPUS_DIR / "pages" / page["site"] / f"{name}.md"
    path.write_text("\n".join(head) + "\n\n" + text + "\n", encoding="utf-8")
    return True


def main():
    lock = load_sources()
    plain = Renderer()

    episodes = wikipedia_episodes(lock, plain)
    fandom = fandom_episode_pages(lock)

    labels = {}
    for (season, number), page in fandom.items():
        labels[f"{season}.{number:02d}"] = f'"{page["title"]}" ({episode_id(season, number)})'
    renderer = Renderer(labels)

    for key in sorted(set(fandom) - set(episodes)):
        sys.exit(f"Fandom has an episode Wikipedia does not list: {key} {fandom[key]['title']}")
    for key, episode in sorted(episodes.items()):
        if key in fandom:
            add_fandom(episode, fandom[key], renderer)
        else:
            print(f"warning: no Fandom page for {episode['id']} {episode['title']}", file=sys.stderr)
    add_wikipedia_articles(episodes, lock, renderer)

    if CORPUS_DIR.exists():
        shutil.rmtree(CORPUS_DIR)
    (CORPUS_DIR / "episodes").mkdir(parents=True)
    index = []
    for _, episode in sorted(episodes.items()):
        write_episode(episode)
        index.append({
            "id": episode["id"], "season": episode["season"], "episode": episode["episode"],
            "title": episode["title"], "air_date": episode["air_date"],
            "file": f"episodes/{episode['id']}.md",
            "sections": [f"[{source}] {name}" for source, name, _ in episode["sections"]],
            "sources": episode["sources"],
        })
    with open(CORPUS_DIR / "episodes.json", "w", encoding="utf-8") as f:
        json.dump({"locked_at": lock["locked_at"], "episodes": index}, f, ensure_ascii=False, indent=1)
        f.write("\n")

    episode_pages = {id(p) for p in fandom.values()}
    written = skipped_people = 0
    for site, info in lock["sites"].items():
        (CORPUS_DIR / "pages" / site).mkdir(parents=True)
        used = set()
        for page in info["pages"]:
            if id(page) in episode_pages or page.get("is_episode_article"):
                continue
            box = first_infobox(mw.parse(page["wikitext"]), lambda n: "infobox" in n)
            if box is not None and template_name(box) in PEOPLE_INFOBOXES:
                skipped_people += 1
                continue
            written += write_page(page, renderer, used)

    with_fandom = sum("fandom" in e["sources"] for e in index)
    with_article = sum("wikipedia-article" in e["sources"] for e in index)
    print(f"{len(index)} episodes ({with_fandom} with a Fandom page, {with_article} with a "
          f"Wikipedia article); {written} other pages; {skipped_people} pages about real people skipped")


if __name__ == "__main__":
    main()
