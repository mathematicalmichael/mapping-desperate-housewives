run:
	./extract_all.sh

clean:
	rm -f *.csv

.PHONY: README.md
README.md:
	./csv_table.sh -v season{1..8}.csv > README.md
