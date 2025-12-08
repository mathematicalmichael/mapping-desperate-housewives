BEGIN {
  # Parse CSV properly
}
{
  # Parse CSV respecting quotes
  line = $0
  fields[1] = ""
  field_count = 0
  in_quotes = 0
  current_field = ""
  i = 1
  
  while (i <= length(line)) {
    char = substr(line, i, 1)
    
    if (char == "\"" && substr(line, i + 1, 1) == "\"") {
      # Escaped quote ""
      current_field = current_field "\""
      i += 2
    } else if (char == "\"") {
      # Quote toggle
      in_quotes = !in_quotes
      i++
    } else if (char == "," && !in_quotes) {
      # Field separator (only when not in quotes)
      field_count++
      fields[field_count] = current_field
      current_field = ""
      i++
    } else {
      current_field = current_field char
      i++
    }
  }
  # Add last field
  field_count++
  fields[field_count] = current_field
  
  # Remove surrounding quotes
  for (i = 1; i <= field_count; i++) {
    if (length(fields[i]) >= 2 && substr(fields[i], 1, 1) == "\"" && substr(fields[i], length(fields[i]), 1) == "\"") {
      fields[i] = substr(fields[i], 2, length(fields[i]) - 2)
    }
    gsub(/""/, "\"", fields[i])
  }
  
  # Print: Episode(1), Season(2), Title(3), Date(6+7)
  if (NR == 1) {
    printf "%-7s | %-6s | %-40s | %s\n", "Episode", "Season", "Title", "Date"
    print "--------|--------|----------------------------------------|----------------"
  } else {
    # Combine date fields (field 6 + field 7) since date has comma
    date = fields[6]
    if (field_count >= 7 && fields[7] ~ /^ [0-9]{4}$/) {
      date = date "," fields[7]
    }
    
    title = fields[3]
    if (length(title) > 40) title = substr(title, 1, 37) "..."
    
    printf "%-7s | %-6s | %-40s | %s\n", fields[1], fields[2], title, date
  }
}
