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

.PHONY: README.md run clean check summaries citations
README.md: run
	@echo "# Desperate Housewives Episode Summaries" > README.md
	@echo "\nSource: Wikipedia; Retrieved: " >> README.md
	@date >> README.md && echo "\n" >> README.md
	@./csv_table.sh -v season{1..8}.csv >> README.md
