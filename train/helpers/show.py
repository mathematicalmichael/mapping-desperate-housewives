"""The table train/table.py wrote (train/out/runs.csv), narrowed to the columns of the unseen and the kept-back sets. Whether a model in it trained on the unseen set is for the caller to know (train/helpers/README.md)."""
import csv,sys
rows=list(csv.DictReader(open('train/out/runs.csv')))
f=lambda r,k: (r.get(k) or '').rjust(5)
print(f"{'model':32} {'dev c/a/w':>17} {'unseen c/a/w':>17} {'+rules':>11} {'kept c/a/w':>17} {'+rules':>11} {'held':>4} {'swap':>4}")
for r in rows:
    if not (r['unseen correct'] or r['kept correct']) and '(rules' not in r['model']: continue
    print(f"{r['model'][:32]:32} {f(r,'correct')}{f(r,'abstained')}{f(r,'wrong')}   {f(r,'unseen correct')}{f(r,'unseen abstained')}{f(r,'unseen wrong')}  {f(r,'unseen +rules correct')}{f(r,'unseen +rules wrong')}   {f(r,'kept correct')}{f(r,'kept abstained')}{f(r,'kept wrong')}  {f(r,'kept +rules correct')}{f(r,'kept +rules wrong')}  {f(r,'held')}{f(r,'swapped held')}")
