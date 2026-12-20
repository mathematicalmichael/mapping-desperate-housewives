"""Download the wiki pages the knowledge graph is checked against.

Two steps, so that everyone works from exactly the same text:

  python fetch.py lock    ask each wiki which pages exist and what their latest
                          revision is, and write that to sources.lock.json
  python fetch.py fetch   download the wikitext of exactly the revisions named
                          in sources.lock.json into raw/ (skips files it has)

`lock` is the only step whose result depends on the day it is run; commit the
lock file it writes. `fetch` is reproducible from the lock file alone.

Sources (both CC BY-SA, see README.md in this directory):
  wikipedia  the season articles, the episode and character articles
  fandom     every article of desperatehousewives.fandom.com ("Wiksteria Lane")
"""
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
LOCK_PATH = HERE / "sources.lock.json"
RAW_DIR = HERE / "raw"

USER_AGENT = "dh-knowledge-graph/1.0 (wiki source fetcher; python-urllib)"
DELAY_SECONDS = 1.0

SITES = {
    "wikipedia": {
        "api": "https://en.wikipedia.org/w/api.php",
        "page_url": "https://en.wikipedia.org/w/index.php",
        # Explicit titles plus the articles of these categories.
        "titles": [f"Desperate Housewives season {n}" for n in range(1, 9)]
        + ["Desperate Housewives", "List of Desperate Housewives characters"],
        "categories": [
            "Category:Desperate Housewives episodes",
            "Category:Desperate Housewives characters",
        ],
    },
    "fandom": {
        "api": "https://desperatehousewives.fandom.com/api.php",
        "page_url": "https://desperatehousewives.fandom.com/index.php",
        # Every article in the main namespace.
        "all_articles": True,
    },
}


def api(site, **params):
    """One API request, with polite pacing and retries on rate limiting."""
    params.update(format="json", formatversion="2")
    url = SITES[site]["api"] + "?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(6):
        time.sleep(DELAY_SECONDS)
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504):
                raise
            wait = int(error.headers.get("Retry-After") or 0) or 15 * (attempt + 1)
            print(f"  {site}: HTTP {error.code}, waiting {wait}s", file=sys.stderr)
            time.sleep(wait)
    raise RuntimeError(f"{site}: giving up on {url}")


def query_all(site, **params):
    """Run a query to completion, merging the pages of each continuation."""
    pages = {}
    cont = {}
    while True:
        data = api(site, action="query", **params, **cont)
        for page in data.get("query", {}).get("pages", []):
            merged = pages.setdefault(page["pageid"], page)
            if merged is not page:
                for key, value in page.items():
                    if isinstance(value, list):
                        merged.setdefault(key, []).extend(value)
                    else:
                        merged.setdefault(key, value)
        if "continue" not in data:
            return list(pages.values())
        cont = data["continue"]


def chunks(items, size=50):
    for i in range(0, len(items), size):
        yield items[i:i + size]


def lock_entry(page):
    revision = page["revisions"][0]
    return {
        "title": page["title"],
        "pageid": page["pageid"],
        "revid": revision["revid"],
        "timestamp": revision["timestamp"],
        "redirects": sorted(r["title"] for r in page.get("redirects", [])),
    }


def lock_site(site):
    config = SITES[site]
    props = dict(prop="revisions|redirects", rvprop="ids|timestamp", rdlimit="max", rdnamespace="0")
    pages = []
    if config.get("all_articles"):
        pages += query_all(site, generator="allpages", gapnamespace="0",
                           gapfilterredir="nonredirects", gaplimit="50", **props)
    for category in config.get("categories", []):
        pages += query_all(site, generator="categorymembers", gcmtitle=category,
                           gcmnamespace="0", gcmlimit="50", **props)
    for batch in chunks(config.get("titles", [])):
        pages += query_all(site, titles="|".join(batch), redirects="1", **props)

    entries = {}
    for page in pages:
        if page.get("missing") or "revisions" not in page:
            raise RuntimeError(f"{site}: page not found: {page.get('title')}")
        entries[page["pageid"]] = lock_entry(page)
    return sorted(entries.values(), key=lambda e: e["title"])


def cmd_lock():
    lock = {
        "locked_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "sites": {},
    }
    for site in SITES:
        pages = lock_site(site)
        lock["sites"][site] = {
            "api": SITES[site]["api"],
            "page_url": SITES[site]["page_url"],
            "pages": pages,
        }
        print(f"{site}: {len(pages)} pages locked")
    with open(LOCK_PATH, "w", encoding="utf-8") as f:
        json.dump(lock, f, ensure_ascii=False, indent=1)
        f.write("\n")


def raw_path(site, entry):
    return RAW_DIR / site / f"{entry['pageid']}.{entry['revid']}.wikitext"


def cmd_fetch():
    with open(LOCK_PATH, encoding="utf-8") as f:
        lock = json.load(f)
    for site, info in lock["sites"].items():
        (RAW_DIR / site).mkdir(parents=True, exist_ok=True)
        wanted = [e for e in info["pages"] if not raw_path(site, e).exists()]
        by_revid = {e["revid"]: e for e in wanted}
        for batch in chunks(list(by_revid)):
            data = api(site, action="query", revids="|".join(map(str, batch)),
                       prop="revisions", rvprop="ids|content", rvslots="main")
            for page in data["query"]["pages"]:
                for revision in page["revisions"]:
                    entry = by_revid.pop(revision["revid"])
                    text = revision["slots"]["main"]["content"]
                    raw_path(site, entry).write_text(text, encoding="utf-8")
        if by_revid:
            missing = [e["title"] for e in by_revid.values()]
            raise RuntimeError(f"{site}: revisions not returned for {missing}")
        print(f"{site}: {len(info['pages'])} pages present, {len(wanted)} downloaded")


if __name__ == "__main__":
    commands = {"lock": cmd_lock, "fetch": cmd_fetch}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit(__doc__)
    commands[sys.argv[1]]()
