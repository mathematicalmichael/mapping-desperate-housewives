#!/bin/sh
# A snapshot of the job list's cost column every ten minutes, for the question to Lightning about
# finished jobs whose cost rises hours after they end. Writes train/out/cost_log/jobs_HHMM.csv.
cd "$(dirname "$0")/../.."
mkdir -p train/out/cost_log
for i in $(seq 1 72); do
  t=$(date -u +%H%M)
  lightning job list -o csv > train/out/cost_log/jobs_$t.csv 2>/dev/null
  python3 -c "
import csv,sys
rows=list(csv.DictReader(open('train/out/cost_log/jobs_$t.csv')))
g=sum(float(r['total_cost'] or 0) for r in rows if 'l40s' in r['machine']); c=sum(float(r['total_cost'] or 0) for r in rows if 'cpu' in r['machine'])
print('$t UTC  L40S %.2f  CPU %.2f  total %.2f  running %d' % (g, c, sum(float(r['total_cost'] or 0) for r in rows), sum(1 for r in rows if r['status'] in ('running','pending'))))"
  sleep 600
done
