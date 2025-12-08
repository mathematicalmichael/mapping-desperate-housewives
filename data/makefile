run:
	./extract_all.sh

clean:
	rm -f *.csv

.PHONY: README.md run
README.md: run
	@echo "# Desperate Housewives Episode Summaries" > README.md
	@./csv_table.sh -v season{1..8}.csv >> README.md
	@echo "\n---\nSource: Wikipedia\n\nCompiled:" >> README.md
	@date >> README.md
