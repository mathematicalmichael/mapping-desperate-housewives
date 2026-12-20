PORT ?= 8000

# index.html fetches data/graph.json, which browsers refuse to do from a
# file:// page, so view the graph through a local web server.
serve:
	python3 -m http.server $(PORT)

# Validate data/graph.json and rewrite it in the canonical layout.
check:
	$(MAKE) -C data check

.PHONY: serve check
