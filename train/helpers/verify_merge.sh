#!/bin/sh
# Merge origin/typos into this branch and run every check the orchestrator runs on a rules step.
cd "$(dirname "$0")/../.."
export PATH="$HOME/.bun/bin:$PATH"
git merge --no-edit origin/typos 2>&1 | tail -2
(cd mcp && echo "-- tsc" && bunx tsc --noEmit 2>&1 | tail -3 && echo "-- tests" && bun test 2>&1 | tail -4 && echo "-- forms-check" && make forms-check 2>&1 | tail -2)
echo "-- make check"; make check 2>&1 | tail -2
echo "-- eval gold"; python3 eval/build_forms.py --check 2>&1 | tail -2; python3 eval/assemble.py --check 2>&1 | tail -2
echo "-- labels closed"; bun train/verify.ts closed 2>&1 | grep -i "total\|all" | tail -2
echo "-- labels closed-typos"; bun train/verify.ts closed-typos 2>&1 | grep -i "total\|all" | tail -2
for split in dev test; do for q in "" typos-words typos-names; do
  echo "-- rules $split ${q:-as typed}"
  bun train/bench.ts --rules-only --split $split ${q:+--questions eval/questions.$q.jsonl} 2>&1 | grep -E "written \(five" | cut -c1-160
done; done
git status --short | head -5
echo VERIFY_FINISHED_$(date +%s)
