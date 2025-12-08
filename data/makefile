run:
	./extract_all.sh

clean:
	rm -f *.csv

# Extract season-level summaries from HTML files and generate SUMMARIES.md
# This is a prerequisite for extract_citations.py
summaries:
	uv run --with beautifulsoup4 --with lxml extract_summaries.py

# Improved citation finder: uses SUMMARIES.md + HTML episode parsing
# - Includes season-level citations (X.0 format)
# - More sophisticated name token matching
# - Updates index.html in place
# Run 'make summaries' first to generate SUMMARIES.md
citations:
	uv run --with beautifulsoup4 --with lxml extract_citations.py

# Original/first version citation finder (kept for reference)
# - Uses README.md (CSV table) for episode data
# - Only checks episodes, not season summaries
# - Simpler name matching (first names only)
# - Writes to index_updated.html (doesn't update in place)
# Use extract_citations.py instead for better results
citation-finder:
	uv run --with beautifulsoup4 --with lxml citation_finder.py

.PHONY: README.md run summaries citations citation-finder
README.md: run
	@echo "# Desperate Housewives Episode Summaries" > README.md
	@echo "\nSource: Wikipedia; Retrieved: " >> README.md
	@date >> README.md && echo "\n" >> README.md
	@./csv_table.sh -v season{1..8}.csv >> README.md
