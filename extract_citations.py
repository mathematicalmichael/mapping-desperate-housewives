import re
import json
import os
from bs4 import BeautifulSoup

def parse_index_html(file_path):
    with open(file_path, 'r') as f:
        content = f.read()

    relationships = []
    rel_pattern = re.compile(r'const relationships = (\[.*?\]);', re.DOTALL)
    match = rel_pattern.search(content)
    if match:
        rel_block = match.group(1)
        obj_strings = re.findall(r'\{[^{}]+\}', rel_block)
        for obj_str in obj_strings:
            rel = {}
            for key in ['id', 'source', 'target', 'type', 'description']:
                m = re.search(r'\b' + key + r':\s*"([^"]+)"', obj_str)
                if m:
                    rel[key] = m.group(1)
            m_season = re.search(r'seasons:\s*\[([\d,\s]+)\]', obj_str)
            if m_season:
                rel['seasons'] = [int(x.strip()) for x in m_season.group(1).split(',')]
            relationships.append(rel)
            
    char_map = {}
    node_pattern = re.compile(r'const characters = (\[.*?\]);', re.DOTALL)
    match_nodes = node_pattern.search(content)
    if match_nodes:
        node_block = match_nodes.group(1)
        obj_strings = re.findall(r'\{[^{}]+\}', node_block)
        for obj_str in obj_strings:
            n_id = re.search(r'id:\s*"([^"]+)"', obj_str)
            n_name = re.search(r'name:\s*"([^"]+)"', obj_str)
            if n_id and n_name:
                char_map[n_id.group(1)] = n_name.group(1)

    return char_map, relationships, content

def parse_html_episodes(data_dir):
    episodes = [] 
    for filename in os.listdir(data_dir):
        if filename.startswith('Desperate_Housewives_season_') and filename.endswith('.html'):
            try:
                season_num = int(re.search(r'season_(\d+)', filename).group(1))
            except:
                continue
            path = os.path.join(data_dir, filename)
            with open(path, 'r', encoding='utf-8') as f:
                soup = BeautifulSoup(f, 'html.parser')
            tables = soup.find_all('table', class_='wikiepisodetable')
            for table in tables:
                rows = table.find_all('tr', class_='vevent')
                for row in rows:
                    cells = row.find_all(['th', 'td'])
                    if len(cells) < 2: continue
                    try:
                        ep_num_str = cells[1].get_text(strip=True)
                        if '/' in ep_num_str: ep_num = int(ep_num_str.split('/')[0])
                        else: ep_num = int(re.sub(r'\[.*?\]', '', ep_num_str))
                    except ValueError: continue
                    description = ""
                    next_sibling = row.find_next_sibling('tr')
                    if next_sibling and 'expand-child' in next_sibling.get('class', []):
                        desc_cell = next_sibling.find('td', class_='description')
                        if desc_cell: description = desc_cell.get_text(strip=True)
                    if description:
                        episodes.append({'season': season_num, 'episode': ep_num, 'summary': description})
    return episodes

def get_name_tokens(name):
    # Remove titles
    clean_name = re.sub(r'\b(Mrs\.|Mr\.|Ms\.|Dr\.|Father|Sister|Mama|Judge|Detective|Principal)\s+', '', name, flags=re.IGNORECASE).strip()
    clean_name = clean_name.replace('"', '')
    
    parts = clean_name.split()
    if not parts:
        return []
    
    first_name = parts[0]
    tokens = {first_name, clean_name} # Set to avoid duplicates
    
    # Special cases handling
    # If name is "Juanita Solis", tokens={"Juanita", "Juanita Solis"}
    
    return list(tokens)

def find_citations(relationship, char_map, episodes):
    source_id = relationship['source']
    target_id = relationship['target']
    
    source_name = char_map.get(source_id, source_id)
    target_name = char_map.get(target_id, target_id)
    
    source_tokens = get_name_tokens(source_name)
    target_tokens = get_name_tokens(target_name)
    
    # Manual aliases
    if "juanita" in source_id: source_tokens.append("Juanita")
    
    valid_seasons = relationship.get('seasons', [])
    valid_seasons.sort()
    
    citations = []
    
    for season in valid_seasons:
        season_episodes = [e for e in episodes if e['season'] == season]
        season_episodes.sort(key=lambda x: x['episode'])
        
        for ep in season_episodes:
            summary = ep['summary']
            # Source check
            s_match = any(t in summary for t in source_tokens)
            # Target check
            t_match = any(t in summary for t in target_tokens)
            
            if s_match and t_match:
                citations.append(f"{season}.{ep['episode']:02d}")
                
    if not citations:
        return ["0.0"]
    return citations

def update_index_html(input_file, char_map, relationships, episodes):
    with open(input_file, 'r') as f:
        lines = f.readlines()
    output_lines = []
    current_rel_id = None
    
    for line in lines:
        m_id = re.search(r'id:\s*"([^"]+)"', line)
        if m_id:
            current_rel_id = m_id.group(1)
        if 'cite:' in line:
            continue
        if 'description:' in line and current_rel_id:
            rel = next((r for r in relationships if r['id'] == current_rel_id), None)
            if rel:
                cites = find_citations(rel, char_map, episodes)
                cite_str = ', '.join([f'"{c}"' for c in cites])
                indent = line[:line.find('description')]
                output_lines.append(f'{indent}cite: [{cite_str}],\n')
            output_lines.append(line)
            current_rel_id = None
        else:
            output_lines.append(line)
            
    with open(input_file, 'w') as f:
        f.writelines(output_lines)

if __name__ == "__main__":
    char_map, relationships, _ = parse_index_html('index.html')
    episodes = parse_html_episodes('data')
    update_index_html('index.html', char_map, relationships, episodes)

