#!/bin/bash
# Display CSV as a nice table
# Usage: ./csv_table.sh season1.csv [season2.csv ...] [limit]
# If limit is provided, only show that many total rows across all files

if [ -z "$1" ]; then
  echo "Usage: $0 <csv_file> [csv_file2 ...] [limit]"
  exit 1
fi

# Separate CSV files from limit (limit is the last argument if it's a number)
CSV_FILES=()
LIMIT=""

for arg in "$@"; do
    if [[ "$arg" =~ ^[0-9]+$ ]]; then
        LIMIT="$arg"
    else
        CSV_FILES+=("$arg")
    fi
done

# Pass files as arguments to Python script
python3 - "$LIMIT" "${CSV_FILES[@]}" << 'PYTHON'
import csv
import sys

limit_str = sys.argv[1] if len(sys.argv) > 1 else ""
files = sys.argv[2:] if len(sys.argv) > 2 else []
limit = int(limit_str) if limit_str and limit_str.isdigit() else None

# Print header once
print(f"{'Index':<8} | {'Episode':<10} | {'Season':<6} | {'Title':<45} | {'Date':<12}")
print("-" * 8 + "-+-" + "-" * 10 + "-+-" + "-" * 6 + "-+-" + "-" * 45 + "-+-" + "-" * 12)

# Process each file
count = 0
for filename in files:
    try:
        with open(filename, 'r') as f:
            reader = csv.reader(f)
            header = next(reader)  # Skip header row
            
            # Print rows from this file
            for row in reader:
                # Skip empty rows
                if not row or (len(row) > 0 and not any(row)) or len(row) < 7:
                    continue
                # Skip rows where index is empty
                if not row[0] or row[0].strip() == "":
                    continue
                index = row[0]
                episode = row[1]  # Can be "23-24" for combined episodes
                season = row[2]
                title = row[3][:45] if len(row[3]) > 45 else row[3]
                date = row[6] if len(row) > 6 and row[6] else ""  # ISO format date (YYYY-MM-DD)
                print(f"{index:<8} | {episode:<10} | {season:<6} | {title:<45} | {date:<12}")
                count += 1
                if limit and count >= limit:
                    break
    except FileNotFoundError:
        print(f"Error: File '{filename}' not found", file=sys.stderr)
        continue
    
    if limit and count >= limit:
        break
PYTHON
