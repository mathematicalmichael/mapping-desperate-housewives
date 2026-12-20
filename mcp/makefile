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

# Start the MCP server on stdio (what an MCP client runs).
server: install
	bun src/server.ts

.PHONY: install test typecheck build vendor eval server
