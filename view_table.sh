#!/bin/bash
# Extract HTML episode table to CSV using Unix basics only
# Usage: ./view_table.sh file.html > output.csv

if [ -n "$1" ]; then
  INPUT="$1"
else
  INPUT="-"
fi

cat "$INPUT" | \
  sed 's/<tr[^>]*class="vevent[^>]*>/\n<EPISODE>/g' | \
  sed 's/<tr[^>]*class="expand-child[^>]*>/\n<DESC>/g' | \
  awk -f extract_episodes.awk
