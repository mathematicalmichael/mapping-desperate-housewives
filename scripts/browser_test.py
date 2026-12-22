#!/usr/bin/env -S uv run --quiet --script
# /// script
# requires-python = ">=3.9"
# dependencies = ["playwright"]
# ///
"""Click through the page in headless Chromium and check what a visitor would see.

    uv run scripts/browser_test.py                       # serves this checkout itself, on a free port
    uv run scripts/browser_test.py --base http://localhost:8000
    uv run scripts/browser_test.py --model               # also switch the on-device model on and ask it
    uv run scripts/browser_test.py --shots /some/folder  # keep a screenshot of each stage

Checked: the graph drawn against data/graph.json, the tooltip, the evidence panel, the Ask panel,
the on-device model's switch (off by default; with --model, loaded and asked), the message shown
when data/graph.json cannot be fetched, and that the page logged no errors.
Ends with BROWSER_OK, or a list of what failed and exit status 1.
See scripts/README.md for the one-time set-up of Chromium.
"""
import argparse
import json
import socket
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--base", help="the address of a server already showing the page; without it, this checkout is served")
ap.add_argument("--model", action="store_true", help="switch the on-device model on and ask it (loads the model file)")
ap.add_argument("--shots", help="a folder for screenshots")
args = ap.parse_args()

graph = json.loads((REPO / "data" / "graph.json").read_text())
failed = []


def check(what, ok, detail=""):
    print(f"  {'ok  ' if ok else 'FAIL'} {what}" + (f": {detail}" if detail else ""))
    if not ok:
        failed.append(what)


def expected(seasons):
    """How many characters and relationships the graph draws for a set of seasons."""
    nodes = {c["id"] for c in graph["characters"] if set(c["seasons"]) & seasons}
    links = [r for r in graph["relationships"] if set(r["seasons"]) & seasons and r["source"] in nodes and r["target"] in nodes]
    return len(nodes), len(links)


def shot(page, name):
    if args.shots:
        Path(args.shots).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f"{args.shots}/{name}.png")


def ask(page, question):
    """Ask, and wait until the panel is done: its button is off for as long as a reading is awaited."""
    page.fill(".kg-input", question)
    page.click(".kg-ask-btn")
    page.wait_for_function("!document.querySelector('.kg-ask-btn').disabled", timeout=180000)
    page.wait_for_timeout(1000)
    return " | ".join(t for t in page.locator(".kg-answers").inner_text().split("\n") if t.strip())


def seen(page):
    """The summary line and the first rows of the answer on show, for the printout."""
    lines = page.locator(".kg-summary").all_inner_texts() + page.locator(".kg-row-head").all_inner_texts()[:3] + page.locator(".kg-note").all_inner_texts()[:1]
    return " | ".join(" ".join(t.split()) for t in lines)[:150] or "(no answer shown)"


def click_data(page, selector, ident):
    """Click the drawn element that carries a given id from the graph."""
    page.evaluate(
        """([selector, ident]) => {
          const g = [...document.querySelectorAll(selector)].find(g => g.__data__.id === ident);
          (g.querySelector('path') || g).dispatchEvent(new MouseEvent('click', {bubbles: true}));
        }""",
        [selector, ident],
    )


server = None
base = args.base
if not base:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    server = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", str(REPO)],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f"http://127.0.0.1:{port}"
    time.sleep(1)
base = base.rstrip("/")

try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1400, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

        print("The graph")
        for query, seasons in (("", {1}), ("?seasons=all", set(range(1, 9))), ("?seasons=3-4", {3, 4})):
            page.goto(base + "/" + query)
            page.wait_for_selector("g.node")
            drawn = (page.locator("g.node").count(), page.locator(".link-group").count())
            check(f"{query or 'default (season 1)'} draws what data/graph.json holds", drawn == expected(seasons), f"drawn {drawn}, expected {expected(seasons)}")
        page.goto(base + "/")
        page.wait_for_selector("g.node")
        page.wait_for_timeout(2500)
        page.locator("g.node", has_text="Susan Mayer").locator("circle").hover(force=True)
        tip = " ".join(page.locator("#tooltip").inner_text().split())
        check("a tooltip on Susan Mayer", "Susan Mayer" in tip, tip[:80])
        shot(page, "graph")

        print("The evidence panel")
        rel = next(r for r in graph["relationships"] if r.get("evidence") and 1 in r["seasons"])
        click_data(page, ".link-group", rel["id"])
        page.wait_for_selector(".evidence-panel:not([hidden]) .evidence-item", timeout=5000)
        check(f"a click on {rel['id']} shows its evidence", rel["evidence"][0]["quote"][:40] in page.locator(".evidence-panel").inner_text())
        shot(page, "evidence_relationship")
        click_data(page, "g.node", "susan")
        page.wait_for_function("document.querySelector('.evidence-panel h3').textContent === 'Susan Mayer'", timeout=5000)
        check("a click on a character shows that character", True)
        page.locator(".evidence-ties .tie").first.click()
        page.wait_for_function("/[↔→]/.test(document.querySelector('.evidence-panel h3').textContent)", timeout=5000)
        check("a tie in the character's panel opens that relationship", True)
        page.keyboard.press("Escape")
        check("Escape closes the panel", page.locator(".evidence-panel").is_hidden())

        print("The Ask panel")
        page.wait_for_selector(".kg-input")
        before = page.evaluate("[...window.dhGraph.state.selectedSeasons].sort()")
        text = ask(page, "who killed Martha Huber")
        check("who killed Martha Huber", page.locator(".kg-row").count() >= 1 and "Paul Young" in text, seen(page))
        page.locator(".kg-row").first.click()
        page.wait_for_selector(".evidence-panel:not([hidden]) .evidence-item", timeout=5000)
        check("a click on an answer's row opens its evidence", "Martha Huber" in page.locator(".evidence-panel h3").inner_text())
        page.keyboard.press("Escape")
        shot(page, "ask")
        text = ask(page, "how many kids does Lynette have")
        check("a count: how many kids does Lynette have", page.locator(".kg-tally-count").count() >= 1 or any(ch.isdigit() for ch in text), seen(page))
        text = ask(page, "who did both Susan and Edie date")
        check("a set: who did both Susan and Edie date", page.locator(".kg-row").count() >= 1, seen(page))
        text = ask(page, "the enemies of Bree's husband")
        check("a chain: the enemies of Bree's husband", page.locator(".kg-row").count() >= 1, seen(page))
        text = ask(page, "bree's relationships in season 9")
        notes = " ".join(page.locator(".kg-note").all_inner_texts())
        check("a season the show does not have is pointed out in a note", "9" in notes, " ".join(notes.split())[:150])
        text = ask(page, "what is the capital of France")
        check("a question that is not about the show gets no answer", page.locator(".kg-row").count() == 0, seen(page))
        page.click(".kg-clear")
        page.wait_for_timeout(800)
        check("Clear gives the visitor's own seasons back", page.evaluate("[...window.dhGraph.state.selectedSeasons].sort()") == before)

        print("The on-device model")
        box = page.locator(".kg-needle input[type=checkbox]")
        check("the switch is off when the page opens", not box.is_checked())
        if args.model:
            started = time.time()
            box.check()
            page.wait_for_selector(".kg-needle-status.kg-ready", timeout=240000)
            print(f"  ready in {time.time() - started:.0f} s: {page.locator('.kg-needle-status').inner_text()[:100]}")
            marked = lambda: page.locator(".kg-source-model").count()
            button = lambda: page.locator(".kg-switch").count()
            source = lambda: " ".join(" ".join(page.locator(".kg-source").all_inner_texts()).split())[:170]
            # The questions below are this script's own wording, not taken from a set that is scored.
            text = ask(page, "who killed Martha Huber")
            check("a question both read the same way keeps the rules' answer and says so",
                  "Paul Young" in text and "the same way" in source() and not marked() and not button(), source())
            ask(page, "does brie have any enemies")
            check("a question the rules cannot read is answered by the model, and marked so",
                  marked() == 1 and not button() and page.locator(".kg-row").count() >= 1, source())
            ask(page, "edie britt enemies rivals")
            first = seen(page)
            check("where the two read a question differently, the rules' reading shows first with a button for the other",
                  button() == 1 and not marked() and "differently" in source(), source())
            shot(page, "model_two_readings")
            page.click(".kg-switch")
            page.wait_for_timeout(500)
            check("the button shows the model's reading, marked so", marked() == 1 and button() == 1 and seen(page) != first, seen(page))
            page.click(".kg-switch")
            page.wait_for_timeout(500)
            check("and pressed again it brings the rules' reading back", not marked() and seen(page) == first)
            ask(page, "Who employed the companions of Tom Scavo?")
            check("a word the rules read nothing by puts the model's reading first, and the line names the word",
                  marked() == 1 and button() == 1 and "companions" in source(), source())
            shot(page, "model_first")
            ask(page, "what is the capital of France")
            check("a question that is not about the show still gets no answer", page.locator(".kg-row").count() == 0, seen(page))
        else:
            print("  (not loaded; --model switches it on and asks it)")

        print("When data/graph.json cannot be fetched")
        seen = list(errors)
        page.route("**/data/graph.json", lambda route: route.fulfill(status=404, body="nope"))
        page.goto(base + "/")
        page.wait_for_function("document.getElementById('status-bar').textContent.length > 0", timeout=10000)
        message = page.locator("#status-bar").inner_text()
        check("the page says so", "graph.json" in message or "404" in message, message[:120])

        print("Errors logged by the page")
        check("none before the missing-file step", not seen, "; ".join(seen)[:300])
        browser.close()
finally:
    if server:
        server.terminate()

if failed:
    print(f"\n{len(failed)} failed:\n  " + "\n  ".join(failed))
    sys.exit(1)
print("\nBROWSER" + "_OK")
