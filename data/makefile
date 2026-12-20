# Validate graph.json (ids, endpoints, groups, types and kinds; every quote is
# looked up in the corpus; status must match the evidence) and rewrite it in
# the canonical layout. Run this after editing graph.json by hand.
check:
	python3 graphdb.py

# --- Sources and corpus (see sources/README.md) -----------------------------
# The wikitext parser is pinned so the corpus text, which evidence quotes word
# for word, comes out the same everywhere.
WIKIPARSER = mwparserfromhell==0.7.3

# Pin the latest revision of every wiki page used (the one non-reproducible step).
sources-lock:
	python3 sources/fetch.py lock

# Download exactly the revisions pinned in sources/sources.lock.json.
sources:
	python3 sources/fetch.py fetch

# Rebuild corpus/ (plain text, grouped by episode) from the downloaded pages.
corpus: sources
	uv run --with $(WIKIPARSER) sources/build_corpus.py

# --- Season reviews (see review/README.md) ----------------------------------
# make review-init SEASON=3 / make review-check SEASON=3 / make review-check
review-init:
	python3 review.py init $(SEASON)

review-check:
	python3 review.py check $(SEASON)

review-status:
	python3 review.py status

# Rebuild graph.json from the graph and the season reviews, settling what the
# seasons disagree on with review/decisions.json (see merge_reviews.py).
review-merge:
	python3 merge_reviews.py

.PHONY: check sources-lock sources corpus review-init review-check review-status review-merge
