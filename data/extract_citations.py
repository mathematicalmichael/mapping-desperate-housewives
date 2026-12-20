import re
import os
from bs4 import BeautifulSoup

import graphdb

def get_season_summaries(data_dir):
    # Read from SUMMARIES.md to ensure consistency with the generated file
    season_data = {} 
    md_path = os.path.join(data_dir, 'SUMMARIES.md')
    
    if os.path.exists(md_path):
        with open(md_path, 'r') as f:
            lines = f.readlines()
        
        for line in lines:
            if line.strip().startswith('|') and not line.strip().startswith('| Season') and not line.strip().startswith('| :---'):
                parts = line.split('|')
                # | Season | Summary | -> ['', ' 1 ', ' Text... ', '']
                if len(parts) >= 3:
                    try:
                        season_num = int(parts[1].strip())
                        text = parts[2].strip().replace(r'\|', '|')
                        season_data[season_num] = text
                    except ValueError:
                        continue
    
    return season_data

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
    clean_name = re.sub(r'\b(Mrs\.|Mr\.|Ms\.|Dr\.|Father|Sister|Mama|Judge|Detective|Principal)\s+', '', name, flags=re.IGNORECASE).strip()
    clean_name = clean_name.replace('"', '')
    
    parts = clean_name.split()
    if not parts:
        return []
    
    first_name = parts[0]
    tokens = {first_name, clean_name}
    return list(tokens)

def find_citations(relationship, char_map, episodes, season_summaries):
    source_id = relationship['source']
    target_id = relationship['target']
    
    source_name = char_map.get(source_id, source_id)
    target_name = char_map.get(target_id, target_id)
    
    source_tokens = get_name_tokens(source_name)
    target_tokens = get_name_tokens(target_name)
    
    if "juanita" in source_id: source_tokens.append("Juanita")
    if "juanita" in target_id: target_tokens.append("Juanita")
    
    valid_seasons = sorted(relationship.get('seasons', []))

    citations = []
    
    for season in valid_seasons:
        # 1. Check Season Summary (Cast/Intro)
        s_summary = season_summaries.get(season, "")
        if s_summary:
            s_match = any(t in s_summary for t in source_tokens)
            t_match = any(t in s_summary for t in target_tokens)
            if s_match and t_match:
                citations.append(f"{season}.0")
        
        # 2. Check Episodes
        season_episodes = [e for e in episodes if e['season'] == season]
        season_episodes.sort(key=lambda x: x['episode'])
        
        for ep in season_episodes:
            summary = ep['summary']
            s_match = any(t in summary for t in source_tokens)
            t_match = any(t in summary for t in target_tokens)
            
            if s_match and t_match:
                citations.append(f"{season}.{ep['episode']:02d}")
                
    if not citations:
        return ["0.0"]
        
    # Deduplicate and sort. "X.0" comes before "X.01"
    # Just sort lexically
    return sorted(list(set(citations)))

def update_graph(graph, episodes, season_summaries):
    char_map = {c['id']: c['name'] for c in graph['characters']}
    for i, rel in enumerate(graph['relationships']):
        cites = find_citations(rel, char_map, episodes, season_summaries)
        # Keep "cite" right before "description", as in the canonical layout.
        updated = {k: v for k, v in rel.items() if k not in ('cite', 'description')}
        updated['cite'] = cites
        if 'description' in rel:
            updated['description'] = rel['description']
        graph['relationships'][i] = updated

if __name__ == "__main__":
    graph = graphdb.load()
    episodes = parse_html_episodes('.')
    season_summaries = get_season_summaries('.')
    update_graph(graph, episodes, season_summaries)
    graphdb.save(graph)
