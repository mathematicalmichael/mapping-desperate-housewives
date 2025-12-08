import re
import json

def parse_readme(path):
    episodes = []
    with open(path, 'r') as f:
        lines = f.readlines()
    
    # Skip header and find data lines
    for line in lines:
        parts = [p.strip() for p in line.split('|')]
        # We need at least 6 parts (or 7 if there is a leading pipe)
        # But actually split('|') will produce n+1 parts for n separators.
        # The line format is: Index | Date | Episode | Season | Title | Description
        # If there are leading/trailing pipes, there are more empty strings.
        
        # Filter out empty strings
        clean_parts = [p for p in parts if p]
        
        if len(clean_parts) < 6:
            continue
            
        # Try to parse Index from the first non-empty part
        try:
            int(clean_parts[0])
        except ValueError:
            continue
            
        try:
            # Indices in clean_parts:
            # 0: Index
            # 1: Date
            # 2: Episode
            # 3: Season
            # 4: Title
            # 5: Description (might be last)
            
            season = clean_parts[3]
            episode_num = clean_parts[2]
            description = clean_parts[5]
            
            # Handle episode ranges like 23-24
            if '-' in episode_num:
                episode_num = episode_num.split('-')[0]
                
            episodes.append({
                'season': int(season),
                'episode': int(episode_num),
                'description': description
            })
        except ValueError:
            continue
            
    return episodes

def parse_index_html(path):
    with open(path, 'r') as f:
        content = f.read()
    
    # Extract characters
    char_match = re.search(r'const characters = (\[.*?\]);', content, re.DOTALL)
    if not char_match:
        print("Could not find characters array")
        return {}, []
    
    # We need to make the JS array valid JSON. 
    # Keys in JS objects might not be quoted.
    char_str = char_match.group(1)
    # Remove comments
    char_str = re.sub(r'//.*', '', char_str)
    # Quote keys
    char_str = re.sub(r'(\s)(\w+):', r'\1"\2":', char_str)
    # Fix trailing commas
    char_str = re.sub(r',(\s*?[\]\}])', r'\1', char_str)
    
    try:
        characters = json.loads(char_str)
    except json.JSONDecodeError as e:
        print(f"JSON Decode Error in characters: {e}")
        # fallback simplistic parsing or manual fix
        return {}, []

    # Extract relationships
    rel_match = re.search(r'const relationships = (\[.*?\]);', content, re.DOTALL)
    if not rel_match:
        print("Could not find relationships array")
        return {}, []

    rel_str = rel_match.group(1)
    rel_str = re.sub(r'//.*', '', rel_str)
    rel_str = re.sub(r'(\s)(\w+):', r'\1"\2":', rel_str)
    rel_str = re.sub(r',(\s*?[\]\}])', r'\1', rel_str)
    
    try:
        relationships = json.loads(rel_str)
    except json.JSONDecodeError as e:
        print(f"JSON Decode Error in relationships: {e}")
        return {}, []

    char_map = {c['id']: c['name'] for c in characters}
    return char_map, relationships

def find_citation(relationship, char_map, episodes):
    source_id = relationship['source']
    target_id = relationship['target']
    
    source_name = char_map.get(source_id, source_id)
    target_name = char_map.get(target_id, target_id)
    
    # Split names to get first names (most common in summaries)
    source_first = source_name.split()[0]
    target_first = target_name.split()[0]
    
    # Special cases for names that might be distinct
    # e.g. "Mrs. McCluskey" -> "McCluskey"
    if "McCluskey" in source_name: source_first = "McCluskey"
    if "McCluskey" in target_name: target_first = "McCluskey"
    
    valid_seasons = relationship.get('seasons', [])
    valid_seasons.sort()
    
    citations = []
    
    for season in valid_seasons:
        season_episodes = [e for e in episodes if e['season'] == season]
        season_episodes.sort(key=lambda x: x['episode'])
        
        for ep in season_episodes:
            desc = ep['description']
            
            # Check if both names are in the description
            # Simple case-insensitive check
            if source_first.lower() in desc.lower() and target_first.lower() in desc.lower():
                citations.append(f"{season}.{ep['episode']:02d}")
            
    if not citations:
        return ["0.0"]
    return citations

def main():
    episodes = parse_readme('README.md')
    char_map, relationships = parse_index_html('../index.html')
    print(f"Loaded {len(char_map)} characters and {len(relationships)} relationships")
    print(f"Loaded {len(episodes)} episodes")
    
    updates = []
    
    for rel in relationships:
        cite = find_citation(rel, char_map, episodes)
        updates.append((rel['id'], cite))
        # print(f"Rel: {rel['id']} ({char_map.get(rel['source'])} - {char_map.get(rel['target'])}) -> {cite}")

    process_file_with_updates(updates)

def process_file_with_updates(updates):
    # Map id to citation
    cite_map = {u[0]: u[1] for u in updates}
    
    with open('../index.html', 'r') as f:
        lines = f.readlines()
        
    new_lines = []
    in_relationships = False
    current_rel_id = None
    
    # Regex to find id: "..."
    id_pattern = re.compile(r'id:\s*"([^"]+)"')
    
    for line in lines:
        if 'const relationships = [' in line:
            in_relationships = True
        
        if in_relationships:
            # Check for end of relationships
            if line.strip() == '];':
                in_relationships = False
                
            match = id_pattern.search(line)
            if match:
                current_rel_id = match.group(1)
            
            # We insert cite before description, or at the end of the object if description is last.
            # Usually description is the last field before }.
            # Let's insert it before `description:`
            if current_rel_id and 'description:' in line:
                # If cite line already exists (from previous run), skip it to avoid duplicates
                # But wait, we are reading the file that HAS citations now.
                # The script reads 'index.html'. The user might have accepted the previous change.
                # So 'index.html' currently has `cite: "X.YY",` lines.
                # We need to REMOVE the old cite line if it exists or overwrite it.
                pass
            
            # Detecting and replacing existing cite line would be better.
            if 'cite:' in line:
                 # Skip existing cite lines, we will re-insert them fresh before description
                 continue
                 
            if current_rel_id and 'description:' in line:
                cite_list = cite_map.get(current_rel_id, ["0.0"])
                # Format list as JSON string: ["1.01", "1.04"]
                cite_str = json.dumps(cite_list)
                
                # Calculate indentation
                indent = line[:line.find('description:')]
                new_lines.append(f'{indent}cite: {cite_str},\n')
                current_rel_id = None # Reset so we don't add it multiple times
                
        new_lines.append(line)
        
    with open('../index_updated.html', 'w') as f:
        f.writelines(new_lines)

if __name__ == "__main__":
    main()
