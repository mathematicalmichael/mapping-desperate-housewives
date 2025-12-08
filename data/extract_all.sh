#!/bin/bash
# Extract episode tables from HTML files and convert directly to CSV
# Usage: ./extract_all.sh
# Output: season1.csv, season2.csv, etc.

# Find all season HTML files
for html_file in Desperate_Housewives_season_*.html; do
  if [ ! -f "$html_file" ]; then
    echo "No season HTML files found"
    exit 1
  fi
  
  # Extract season number from filename (e.g., season_1.html -> 1)
  season_num=$(echo "$html_file" | sed -E 's/.*season_([0-9]+)\.html/\1/')
  
  # Output CSV filename
  csv_file="season${season_num}.csv"
  
  echo "Processing $html_file -> $csv_file"
  
  # Extract table and convert to CSV in one pipeline
  cat "$html_file" | \
    sed -n '/<table class="wikitable plainrowheaders wikiepisodetable"/,/<\/tbody><\/table>/p' | \
    sed 's/<tr[^>]*class="vevent[^>]*>/\n<EPISODE>/g' | \
    sed 's/<tr[^>]*class="expand-child[^>]*>/\n<DESC>/g' | \
    awk -v season_num="$season_num" -f extract_episodes.awk | \
    sed 's/&amp;/\&/g' | \
    sed 's/\([^ ]\)\&/\1 \&/g' | \
    sed 's/\&\([^ ]\)/\& \1/g' | \
    sed 's/  */ /g' | \
    sed 's/^ //' | \
    sed 's/ $//' > "$csv_file"
  
  # Count episodes for verification
  episode_count=$(tail -n +2 "$csv_file" | wc -l | tr -d ' ')
  echo "  Extracted $episode_count episodes to $csv_file"
done

echo ""
echo "Done! CSV files created:"
ls -lh season*.csv 2>/dev/null | awk '{print "  " $9 " (" $5 ")"}'

