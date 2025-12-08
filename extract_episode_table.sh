#!/bin/bash
# Extract episode table from Desperate Housewives HTML files using sed

# Usage: ./extract_episode_table.sh <input_file> [output_file]

INPUT_FILE="$1"
OUTPUT_FILE="${2:-${INPUT_FILE%.html}_table.html}"

if [ ! -f "$INPUT_FILE" ]; then
    echo "Error: File '$INPUT_FILE' not found" >&2
    exit 1
fi

# Extract table using sed range pattern
sed -n '/<table class="wikitable plainrowheaders wikiepisodetable"/,/<\/tbody><\/table>/p' "$INPUT_FILE" > "$OUTPUT_FILE"

# Count episodes by looking for episode row IDs (id="ep1", id="ep2", etc.)
EPISODE_IDS=$(grep -o 'id="ep[0-9]*"' "$OUTPUT_FILE")
EPISODE_COUNT=$(echo "$EPISODE_IDS" | wc -l | tr -d ' ')
FIRST_EP=$(echo "$EPISODE_IDS" | sed 's/id="ep\([0-9]*\)"/\1/' | sort -n | head -1)
LAST_EP=$(echo "$EPISODE_IDS" | sed 's/id="ep\([0-9]*\)"/\1/' | sort -n | tail -1)

echo "Extracted episode table from '$INPUT_FILE' to '$OUTPUT_FILE'"
echo "Lines extracted: $(wc -l < "$OUTPUT_FILE" | tr -d ' ')"
echo "Episodes found: $EPISODE_COUNT (episodes $FIRST_EP-$LAST_EP)"
