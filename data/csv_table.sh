#!/bin/bash
# Display CSV as a nice table
# Usage: ./csv_table.sh [-v] season1.csv [season2.csv ...] [limit]
#   -v: verbose mode, include description column
#   limit: if provided, only show that many total rows across all files

VERBOSE=false
CSV_FILES=()
LIMIT=""

# Parse arguments
for arg in "$@"; do
    if [[ "$arg" == "-v" ]]; then
        VERBOSE=true
    elif [[ "$arg" =~ ^[0-9]+$ ]]; then
        LIMIT="$arg"
    else
        CSV_FILES+=("$arg")
    fi
done

if [ ${#CSV_FILES[@]} -eq 0 ]; then
    echo "Usage: $0 [-v] <csv_file> [csv_file2 ...] [limit]"
    exit 1
fi

# Pass files as arguments to Python script
python3 - "$VERBOSE" "$LIMIT" "${CSV_FILES[@]}" << 'PYTHON'
import csv
import sys

verbose = sys.argv[1].lower() == "true"
limit_str = sys.argv[2] if len(sys.argv) > 2 else ""
files = sys.argv[3:] if len(sys.argv) > 3 else []
limit = int(limit_str) if limit_str and limit_str.isdigit() else None

# Print header - date is second column
if verbose:
    # For full descriptions, use a reasonable separator width but don't truncate content
    print(f"{'Index':<8} | {'Date':<12} | {'Episode':<10} | {'Season':<6} | {'Title':<45} | {'Description'}")
    print("-" * 8 + " | " + "-" * 12 + " | " + "-" * 10 + " | " + "-" * 6 + " | " + "-" * 45 + " | " + "-" * 50)
else:
    print(f"{'Index':<8} | {'Date':<12} | {'Episode':<10} | {'Season':<6} | {'Title':<45}")
    print("-" * 8 + " | " + "-" * 12 + " | " + "-" * 10 + " | " + "-" * 6 + " | " + "-" * 45)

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
                description = row[8] if len(row) > 8 and row[8] else ""
                
                if verbose:
                    # Print full description without truncation
                    print(f"{index:<8} | {date:<12} | {episode:<10} | {season:<6} | {title:<45} | {description}")
                else:
                    print(f"{index:<8} | {date:<12} | {episode:<10} | {season:<6} | {title:<45}")
                count += 1
                if limit and count >= limit:
                    break
    except FileNotFoundError:
        print(f"Error: File '{filename}' not found", file=sys.stderr)
        continue
    
    if limit and count >= limit:
        break
PYTHON
