"""The training questions again, with every name changed to one from outside the show.

    python3 train/swap.py closed      # writes train/out/closed-swap.meta.jsonl, .tools.json
                                      # and heldout.closed-swap.json

A tuned model is told to copy "a name as written in the request" into its call. This asks
whether it learned to do that, or learned the show's names: each name in a question and
in its call is replaced, word for word, by an invented one ("Bree Van de Kamp" becomes
"Odette Van de Marlow", "gaby" becomes another lower-case word), and train/fit.ts is run
on the result:
    bun train/fit.ts --weights train/out/NAME.cact --variant closed-swap
The two groups are the same lines as in heldout.VARIANT.json, so the counts compare line
for line with the fit on the real names. Nothing is trained on these files.
"""
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
NAME_KEYS = {"character", "first", "second", "start"}
# Words of a name that are not the person's own: left as they are.
KEPT = {"van", "de", "del", "la", "von", "dr", "dr.", "mrs", "mrs.", "mr", "mr.", "ms", "ms.", "detective",
        "father", "sister", "reverend", "officer", "sr", "sr.", "jr", "jr.", "baby", "mama", "nurse", "judge"}
POOL = """Odette Marlow Tobias Quill Ingrid Fenwick Lucian Thackeray Mireille Osgood Cormac Hale Yusuf Brandt
Petra Nakamura Anselm Voss Delphine Okafor Rurik Castellan Saoirse Whitlock Emeka Lindqvist Thandiwe Abara
Leopold Varga Marisol Kowalski Hiroshi Dunmore Annika Pemberton Faisal Greaves Ottoline Rask Bartholomew Sorensen
Xiomara Finch Ignatius Halloran Priya Venkataraman Casimir Achterberg Noor Baptiste Evander Mbeki Solveig Arkwright
Dmitri Laurent Oluwaseun Trevelyan Marguerite Ashdown Kwame Iyer Linnea Radcliffe Rafferty Moreau Zainab Holloway
Florian Abernathy Esperanza Kessler Tadeusz Wren Imogen Balogun Matthias Ferreira Chiara Novak Desmond Yilmaz
Aurelia Standish Bjorn Haverford Nadira Lockwood Percival Oyelaran Seraphina Dragomir Callum Estrada Wilhelmina Tanaka
Octavian Brightwater Henrietta Suzuki Lazarus Montague Philippa Engstrom Ambrose Vandermeer Calliope Reinholt
Thaddeus Ibarra Rosalind Achebe Gideon Petrov Mathilde Okonkwo Silas Hartigan Beatrix Lombardi Emrys Calloway
Lucinda Fairweather Augustin Nwosu Cordelia Stavros Jorah Lindholm Ottilie Marchetti Barnaby Kaminski Evangeline Duarte
Phineas Aldridge Clementine Bergstrom Horatio Mwangi Genevieve Zielinski Alaric Thibault Winifred Castellanos
Leander Hoxha Theodora Malmberg Fergus Ansari Isolde Villanueva Montgomery Dlamini Araminta Koval""".split()


def invented(word):
    """The word that stands for this one: the same for every way it is capitalised."""
    plain = re.sub(r"[^a-z]", "", word.lower())
    if not plain or word.lower() in KEPT:
        return word
    new = POOL[int(hashlib.sha256(plain.encode()).hexdigest(), 16) % len(POOL)]
    if word.islower():
        new = new.lower()
    elif word.isupper() and len(word) > 1:
        new = new.upper()
    # punctuation the word carried: a quote mark or a full stop round it
    return re.sub(r"[A-Za-z][A-Za-z\-]*", new, word, count=1)


def swapped(name):
    return " ".join(invented(w) for w in name.split())


def main():
    variant = sys.argv[1] if len(sys.argv) > 1 else "closed"
    with open(os.path.join(OUT, f"{variant}.meta.jsonl"), encoding="utf-8") as f:
        rows = [json.loads(line) for line in f if line.strip()]
    # The words the show's people are called by. An argument made of other words is a
    # group ("the neighbors", "kids") and stays.
    with open(os.path.join(HERE, "..", "data", "graph.json"), encoding="utf-8") as f:
        people = json.load(f)["characters"]
    show = {re.sub(r"[^a-z\-]", "", w.lower()) for c in people for n in [c["name"], *c.get("aliases", [])] for w in n.split()}

    def is_name(value):
        words = [re.sub(r"[^a-z\-]", "", w.lower()) for w in value.split() if w.lower() not in KEPT]
        return bool(words) and all(w in show for w in words)
    clash = sorted(p for p in POOL if p.lower() in show)
    if clash:
        sys.exit(f"these invented names are in the show: {clash}")
    changed = unfound = 0
    for row in rows:
        names = {n for a in row["answers"] for k, v in a["arguments"].items() if k in NAME_KEYS
                 for n in (v if isinstance(v, list) else [v]) if is_name(n)}
        q = row["q"]
        # longest first, so "Bree Van de Kamp" goes before "Bree"
        for name in sorted(names, key=len, reverse=True):
            at = q.lower().find(name.lower())
            if at < 0:
                unfound += 1
                continue
            q = re.sub(re.escape(name), lambda m: swapped(m.group(0)), q, flags=re.I)
        for a in row["answers"]:
            for k, v in a["arguments"].items():
                if k in NAME_KEYS:
                    new = [swapped(n) if n in names else n for n in (v if isinstance(v, list) else [v])]
                    a["arguments"][k] = new if isinstance(v, list) else new[0]
        changed += q != row["q"]
        row["q"] = q
    with open(os.path.join(OUT, f"{variant}-swap.meta.jsonl"), "w", encoding="utf-8") as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    for src, dst in ((f"{variant}.tools.json", f"{variant}-swap.tools.json"),
                     (f"heldout.{variant}.json", f"heldout.{variant}-swap.json")):
        with open(os.path.join(OUT, src), encoding="utf-8") as f, open(os.path.join(OUT, dst), "w", encoding="utf-8") as g:
            g.write(f.read())
    print(f"{variant}-swap: {len(rows)} questions, {changed} with a name changed, {unfound} names not found in their question")


if __name__ == "__main__":
    main()
