PORT ?= 8000

# index.html fetches data/graph.json, which browsers refuse to do from a
# file:// page, so view the graph through a local web server.
serve:
	python3 -m http.server $(PORT)

# Validate data/graph.json and rewrite it in the canonical layout.
check:
	$(MAKE) -C data check

# Every check that needs no model: the graph, the unit tests and the types, the query form
# against its second implementation, the gold answers and the written questions of both
# evaluation sets, and the training questions. It prints no question of a held-out split.
# It leaves the tree as it was: it writes the graph in its own layout, installs mcp's
# packages and writes mcp/eval/.cache/, which git ignores. Not run here: `bun train/verify.ts closed`
# (the training labels; it needs train/out/, which `python3 train/render.py` writes) and
# `make -C mcp eval` (the older case set, with the untuned model).
verify: check
	$(MAKE) -C mcp test typecheck forms-check
	python3 eval/build_forms.py --check
	python3 eval/assemble.py --check
	python3 eval/test2/build_forms.py --check
	python3 eval/assemble.py --set test2 --check
	python3 train/assemble.py --check

.PHONY: serve check verify
