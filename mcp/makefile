# Query core, MCP server and browser demo for the knowledge graph. Needs Bun (https://bun.sh).

install:
	bun install

# Unit tests, including a check that the committed web bundles are up to date.
test: install
	bun test

typecheck: install
	bunx tsc --noEmit

# Rebuild web/ask.js and web/needle-worker.js from src/. Commit the result.
build: install
	bun scripts/build.ts

# Fetch the Needle 3 weights and engine into web/vendor/cactus and verify checksums.
vendor:
	bash scripts/vendor.sh

# Score the tool definitions: does Needle (and the rule-based router) pick the right
# call for each question in eval/cases.json?
eval: install vendor
	bun eval/run.ts

# The benchmark: answer every question of ../eval/questions.jsonl by the rules, by Needle
# and by both, and count the correct, the abstained and the wrong (eval/bench.ts).
#   make bench                    the dev split, all three ways
#   make bench ARGS="--mode rules --style template --verbose"
#   make bench ARGS="--split test"     final numbers only: totals, no questions
#   make bench JOBS=2             how many processes ask Needle at once (default: cores - 1)
bench: install vendor
	bun eval/bench.ts $(if $(JOBS),--jobs $(JOBS)) $(ARGS)

# Check follow_relationships against the second implementation of the query form,
# ../data/queryref.py (Python, written from the specification alone), on random forms.
# Fails if any form gets a different answer.   make forms-check [N=3000] [SEED=1]
N ?= 3000
SEED ?= 1
forms-check: install
	mkdir -p eval/.cache
	cd ../data && python3 queryref.py --random $(N) --seed $(SEED) > ../mcp/eval/.cache/forms.jsonl
	bun src/cli.ts --forms eval/.cache/forms.jsonl > eval/.cache/answers.jsonl
	cd ../data && python3 queryref.py --compare ../mcp/eval/.cache/forms.jsonl ../mcp/eval/.cache/answers.jsonl

# Start the MCP server on stdio (what an MCP client runs).
server: install
	bun src/server.ts

.PHONY: install test typecheck build vendor eval bench forms-check server
