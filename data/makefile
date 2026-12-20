run:
	./extract_all.sh

clean:
	rm -f *.csv

# Validate graph.json (unique ids, relationship endpoints exist) and rewrite
# it in the canonical layout. Run this after editing graph.json by hand.
check:
	python3 graphdb.py

# Extract season-level summaries from HTML files and generate SUMMARIES.md
# This is a prerequisite for extract_citations.py
summaries:
	uv run --with beautifulsoup4 --with lxml extract_summaries.py

# Citation finder: uses SUMMARIES.md + HTML episode parsing
# - Includes season-level citations (X.0 format)
# - Name token matching on both characters of a relationship
# - Updates graph.json in place
# Run 'make summaries' first to generate SUMMARIES.md
citations:
	uv run --with beautifulsoup4 --with lxml extract_citations.py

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

.PHONY: README.md run clean check summaries citations
.PHONY: sources-lock sources corpus review-init review-check review-status review-merge
README.md: run
	@echo "# Desperate Housewives Episode Summaries" > README.md
	@echo "\nSource: Wikipedia; Retrieved: " >> README.md
	@date >> README.md && echo "\n" >> README.md
	@./csv_table.sh -v season{1..8}.csv >> README.md
