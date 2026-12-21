"""For the question to Lightning: each job's billed cost against its run time at the listed rate,
and every change in a finished job's cost between snapshots. Reads train/out/cost_log/."""
import csv, glob, os, datetime
log = 'train/out/cost_log/'
fs = sorted(glob.glob(log + 'jobs_*.csv'))
rows = list(csv.DictReader(open(fs[-1])))
print(f'Snapshot {fs[-1][-8:-4]} UTC, 21 Dec 2026. Listed rate for L40S: $3.54/h.')
print('Hours are from the job being created to the last write to its training log, so they include the wait for a machine.\n')
print(f"{'created':7} {'job':34} {'hours':>6} {'at 3.54/h':>10} {'billed':>8} {'ratio':>6}  status")
exp = bill = 0
for r in sorted(rows, key=lambda r: r['created_at']):
    if 'l40s' not in r['machine']: continue
    logs = glob.glob(f"/teamspace/jobs/{r['name']}/mapping-desperate-housewives/train/out/*.log")
    b = float(r['total_cost'] or 0)
    if not logs: print(f"{r['created_at'][11:16]:7} {r['name']:34} {'':>6} {'':>10} {b:8.2f} {'':>6}  {r['status']} (no log)"); continue
    created = datetime.datetime.fromisoformat(r['created_at'].replace('Z', '+00:00'))
    end = datetime.datetime.fromtimestamp(os.path.getmtime(max(logs, key=os.path.getmtime)), datetime.timezone.utc)
    h = (end - created).total_seconds() / 3600; e = h * 3.54
    if r['status'] != 'running': exp += e; bill += b
    print(f"{r['created_at'][11:16]:7} {r['name']:34} {h:6.2f} {e:10.2f} {b:8.2f} {b / e if e > 0.05 else 0:5.1f}x  {r['status']}")
print(f'\nFinished L40S jobs: {exp:.0f} at the listed rate, {bill:.0f} billed.')
cpu = [r for r in rows if 'cpu-16' in r['machine']]
print(f"CPU_X_16 jobs: {len(cpu)}, billed {sum(float(r['total_cost'] or 0) for r in cpu):.2f} in all.")
print('\nChanges of more than $0.30 in a job\'s cost between one ten-minute snapshot and the next (jobs not running):')
load = lambda f: {r['name']: (float(r['total_cost'] or 0), r['status']) for r in csv.DictReader(open(f))}
prev = load(fs[0])
for f in fs[1:]:
    cur = load(f)
    for n, (c, s) in cur.items():
        d = c - prev.get(n, (0, ''))[0]
        if abs(d) > 0.3 and s not in ('running', 'pending'): print(f'  {f[-8:-4]}  {n:34} {d:+7.2f}  -> {c:7.2f}')
    prev = cur
print('\nTotals by snapshot:')
for f in fs:
    rs = list(csv.DictReader(open(f)))
    print(f"  {f[-8:-4]}  total {sum(float(r['total_cost'] or 0) for r in rs):7.2f}  running or pending {sum(1 for r in rs if r['status'] in ('running', 'pending'))}")

# Each finished L40S job: how long it ran, when it ended, and each later rise in machine-hours.
import re
snaps = []
for f in sorted(glob.glob(log + 'jobs_*.txt')):
    d = {}
    for l in open(f):
        m = re.match(r'\d{4}-\d\d-\d\dT\S+\s+(\S+)\s+([\d.]+)\s', l)
        if m: d[m.group(1)] = float(m.group(2))
    snaps.append((f[-8:-4], d))
for f in fs: snaps.append((f[-8:-4], {r['name']: float(r['total_cost'] or 0) for r in csv.DictReader(open(f))}))
snaps.sort()
print('\nEach finished L40S job: run length (creation to last log write), when it ended, and every rise of more than $2 seen at least 20 minutes after it ended, in hours at $3.54:')
for r in sorted(rows, key=lambda r: r['created_at']):
    n = r['name']
    logs = glob.glob(f"/teamspace/jobs/{n}/mapping-desperate-housewives/train/out/*.log")
    if 'l40s' not in r['machine'] or r['status'] == 'running' or not logs: continue
    e = datetime.datetime.fromtimestamp(os.path.getmtime(max(logs, key=os.path.getmtime)), datetime.timezone.utc)
    run = (e - datetime.datetime.fromisoformat(r['created_at'].replace('Z', '+00:00'))).total_seconds() / 3600
    seq = [(t, d[n]) for t, d in snaps if n in d]; rises = []
    for (t0, a), (t1, b) in zip(seq, seq[1:]):
        at = datetime.datetime(2026, 12, 21, int(t1[:2]), int(t1[2:]), tzinfo=datetime.timezone.utc)
        if b - a > 2 and at > e + datetime.timedelta(minutes=20): rises.append(f'+{(b - a) / 3.54:.2f} h seen {t1} ({(at - e).total_seconds() / 3600:.1f} h after end)')
    print(f"  {n:34} ran {run:4.2f} h, ended {e.strftime('%H:%M')}, billed {seq[-1][1]:6.2f} = {seq[-1][1] / 3.54:4.1f} h | " + ('; '.join(rises) if rises else 'no rise after the end'))
