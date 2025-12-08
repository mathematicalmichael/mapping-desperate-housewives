BEGIN {
  print "Index,Episode,Season,Title,Director,Writer,Date,Viewers,Description"
  ep_idx = 0
  desc_idx = 0
  last_date = ""  # Track last date seen for rowspan handling
  # Season number passed from extract_all.sh (defaults to empty if not provided)
  if (season_num == "") {
    season_num = ""  # Will be extracted from HTML if not provided
  }
  # Month name to number mapping
  month_names["January"] = 1
  month_names["February"] = 2
  month_names["March"] = 3
  month_names["April"] = 4
  month_names["May"] = 5
  month_names["June"] = 6
  month_names["July"] = 7
  month_names["August"] = 8
  month_names["September"] = 9
  month_names["October"] = 10
  month_names["November"] = 11
  month_names["December"] = 12
}

# Convert date from "Month Day, Year" to ISO 8601 "YYYY-MM-DD"
function convert_date(date_str,    month_name, day, year, month_num, iso_date, parts) {
  # Match pattern: "Month Day, Year" (e.g., "October 3, 2004")
  if (match(date_str, /^[A-Za-z]+ [0-9]+, [0-9]{4}$/)) {
    # Extract month name
    if (match(date_str, /^[A-Za-z]+/)) {
      month_name = substr(date_str, RSTART, RLENGTH)
    } else {
      return date_str
    }
    
    # Extract day
    if (match(date_str, /[0-9]+/)) {
      day = substr(date_str, RSTART, RLENGTH)
    } else {
      return date_str
    }
    
    # Extract year (last 4 digits)
    if (match(date_str, /[0-9]{4}$/)) {
      year = substr(date_str, RSTART, RLENGTH)
    } else {
      return date_str
    }
    
    # Convert month name to number
    month_num = month_names[month_name]
    if (month_num == "") {
      return date_str  # Return original if month not found
    }
    
    # Format as YYYY-MM-DD with zero-padding
    iso_date = sprintf("%04d-%02d-%02d", year, month_num, day)
    return iso_date
  }
  return date_str  # Return original if format doesn't match
}

# Quote CSV field (always quote string fields for safety)
function quote_csv_field(field) {
  # Escape quotes by doubling them
  gsub(/"/, "\"\"", field)
  # Always quote string fields
  return "\"" field "\""
}
/^<EPISODE>/ {
  line = substr($0, 9)
  ep_overall = ""
  if (match(line, /id="ep[0-9]+/)) {
    ep_part = substr(line, RSTART, RLENGTH)
    sub(/id="ep/, "", ep_part)
    sub(/".*/, "", ep_part)
    ep_overall = ep_part
  } else {
    # Skip empty episode rows (no id="ep" attribute)
    next
  }
  ep_number = ""  # Episode number within season (can be "23-24" for combined episodes)
  ep_season = ""
  title = ""
  director = ""
  writer = ""
  date = ""
  viewers = ""
  pos = 1
  td_index = 0
  while (pos <= length(line) && td_index < 10) {
    if (match(substr(line, pos), /<td[^>]*>/)) {
      td_start = pos + RSTART + RLENGTH - 1
      if (match(substr(line, td_start), /<\/td>/)) {
        td_end = td_start + RSTART - 1
        td_content = substr(line, td_start, td_end - td_start)
        if (match(td_content, /<a[^>]*>([^<]+)<\/a>/)) {
          td_text = substr(td_content, RSTART, RLENGTH)
          sub(/.*<a[^>]*>/, "", td_text)
          sub(/<\/a>.*/, "", td_text)
        } else {
          td_text = td_content
          # Handle <hr /> tags for combined episodes - convert to dash
          gsub(/<hr[^>]*\/?>/, "-", td_text)
          gsub(/<[^>]+>/, "", td_text)
        }
        gsub(/&amp;/, "&", td_text)
        gsub(/&#160;/, " ", td_text)
        gsub(/&#8202;/, "", td_text)
        gsub(/&lt;/, "<", td_text)
        gsub(/&gt;/, ">", td_text)
        gsub(/&quot;/, "\"", td_text)
        gsub(/&apos;/, "'", td_text)
        gsub(/^[[:space:]]+|[[:space:]]+$/, "", td_text)
        gsub(/^"|"$/, "", td_text)
        # Clean up multiple dashes/spaces
        gsub(/[[:space:]]*-[[:space:]]*/, "-", td_text)
        gsub(/-+/, "-", td_text)
        gsub(/^-|-$/, "", td_text)
        if (td_index == 0) {
          # First field is episode number within season (can be "23-24" for combined)
          ep_number = td_text
          # Season number comes from extract_all.sh via season_num variable
          if (season_num != "") {
            ep_season = season_num
          } else {
            ep_season = ep_number  # Fallback: use episode number if season_num not provided
          }
        } else if (td_index == 1 && length(td_text) > 0) {
          title = td_text
        } else if (td_index == 2 && length(td_text) > 0 && td_text ~ /^[A-Z]/) {
          director = td_text
        } else if (td_index == 3 && length(td_text) > 0 && td_text ~ /^[A-Z]/) {
          writer = td_text
        } else if (td_index == 4 && td_text ~ /[A-Za-z]+ [0-9]+, [0-9]{4}/) {
          if (match(td_text, /[A-Za-z]+ [0-9]+, [0-9]{4}/)) {
            date_raw = substr(td_text, RSTART, RLENGTH)
            date = convert_date(date_raw)
            last_date = date  # Update last date seen
          }
        } else if (td_index == 5 && td_text ~ /^[0-9]+\.[0-9]+/) {
          if (match(td_text, /^[0-9]+\.[0-9]+/)) {
            viewers = substr(td_text, RSTART, RLENGTH)
          }
        }
        td_index++
        pos = td_end + 5
      } else {
        break
      }
    } else {
      break
    }
  }
  # If no date found, use last date (for rowspan cases where date spans multiple rows)
  if (date == "" && last_date != "") {
    date = last_date
  }
  # Only add episode if we have at least a title (skip completely empty rows)
  if (title != "" || ep_overall != "") {
    ep_idx++
    # Quote fields that may contain commas
    ep_number_quoted = quote_csv_field(ep_number)
    title_quoted = quote_csv_field(title)
    director_quoted = quote_csv_field(director)
    writer_quoted = quote_csv_field(writer)
    ep_data[ep_idx] = ep_overall "," ep_number_quoted "," ep_season "," title_quoted "," director_quoted "," writer_quoted "," date "," viewers
  }
}
/^<DESC>/ {
  getline l1
  getline l2
  description = l2
  if (match(description, /<\/div>/)) {
    description = substr(description, 1, RSTART - 1)
  }
  gsub(/<[^>]+>/, "", description)
  gsub(/&amp;/, "&", description)
  gsub(/&#160;/, " ", description)
  gsub(/&#8202;/, "", description)
  gsub(/&lt;/, "<", description)
  gsub(/&gt;/, ">", description)
  gsub(/&quot;/, "\"", description)
  gsub(/&apos;/, "'", description)
  gsub(/[[:space:]]+/, " ", description)
  gsub(/^[[:space:]]+|[[:space:]]+$/, "", description)
  desc_idx++
  if (desc_idx <= ep_idx) {
    ep_line = ep_data[desc_idx]
    # Escape quotes in description (ep_line fields are already properly quoted)
    gsub(/"/, "\"\"", description)
    if (description ~ /,|\n|"/) {
      description = "\"" description "\""
    }
    print ep_line "," description
  }
}
END {
  for (i = desc_idx + 1; i <= ep_idx; i++) {
    ep_line = ep_data[i]
    # ep_line fields are already properly quoted, no need to escape
    print ep_line ","
  }
}
