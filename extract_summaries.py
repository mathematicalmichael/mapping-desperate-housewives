import os
import re
from bs4 import BeautifulSoup

def is_production_sentence(sentence):
    keywords = [
        "airing", "aired", "premiered", "concluded", "released", "DVD", "box set",
        "rating", "viewer", "watched", "rank", "award", "nomination", "billing",
        "starring", "cast member", "series regular", "guest star", "promoted",
        "executive producer", "writer", "director", "schedule", "time slot",
        "production", "critics", "review", "reception", "Emmy", "Golden Globe",
        "region 1", "region 2", "region 4", "iTunes", "bonus feature", "deleted scene",
        "audio commentary", "box set", "television season", "scripted show",
        "advertiser", "demographic", "competition", "DVR",
        "filming", "filmed", "script", "screenplay", "teleplay", "wrote", "written",
        "showrunner", "broadcast", "network", "channel", "viewership", "audience",
        "nielsen", "rated", "score", "grade", "review", "critic", "producing",
        "casting", "costume", "hairstyling", "art direction", "edited", "editing",
        "show runner", "viewed", "story editor", "editor", "directed", "crew",
        "variety", "entertainment weekly", "hollywood reporter", "rotten tomatoes", "metacritic",
        "tv guide", "usa today", "daily news", "newspaper", "magazine", "salon.com", "ign",
        "digital spy", "associated press", "reuters", "new york times", "los angeles times"
    ]
    
    s_lower = sentence.lower()
    
    # If it's a short sentence with just production keywords, drop it
    for k in keywords:
        if k.lower() in s_lower:
            # Check if it also contains plot words (e.g. character names)? 
            # No, "Teri Hatcher portrayed Susan Mayer" contains "portrayed". 
            # "Starring" is a keyword.
            # We want to keep "Teri Hatcher portrayed Susan Mayer, who is..."
            # But remove "The season had fourteen roles receiving star billing."
            
            # Heuristic: If it contains "portrayed", "played", "role of", "character", "storyline", keep it even if it has keywords?
            # "Part of Susan's storyline were Lainie Kazan..." -> keep.
            # "The season garnered an average of 23.7 million viewers..." -> drop.
            
            plot_indicators = ["portrayed", "played", "role of", "character", "storyline", "story arc", "plot"]
            
            # Special case: Critics reviewing storylines. 
            # "Variety's Brian Lowry gave the season premiere a positive review, opining that the Lynette storyline looked..."
            # Contains "storyline" but is a review.
            review_indicators = ["review", "critic", "variety", "entertainment weekly", "gave", "score", "grade", "ranking", "rated", "opined", "commented"]
            
            is_plot = any(pi in s_lower for pi in plot_indicators)
            is_review = any(ri in s_lower for ri in review_indicators)

            if is_plot and not is_review:
                continue # Probably safe to keep
                
            return True # It's a production sentence
            
    return False

def clean_text(text):
    # Split into sentences (naive but effective enough for this structured text)
    # Handle "Mrs.", "Dr.", etc.
    text = re.sub(r'(?<!\w\.\w.)(?<![A-Z][a-z]\.)(?<=\.|\?)\s', '\n', text)
    sentences = text.split('\n')
    
    cleaned_sentences = []
    for s in sentences:
        if not is_production_sentence(s):
            cleaned_sentences.append(s)
            
    return " ".join(cleaned_sentences)

def extract_season_text(data_dir):
    season_data = []
    
    files = sorted([f for f in os.listdir(data_dir) if f.startswith("Desperate_Housewives_season_") and f.endswith(".html")])
    
    for filename in files:
        try:
            season_num = int(re.search(r'season_(\d+)', filename).group(1))
        except:
            continue
            
        path = os.path.join(data_dir, filename)
        with open(path, 'r', encoding='utf-8') as f:
            soup = BeautifulSoup(f, 'lxml')
            
        # Main content area
        content_div = soup.find('div', class_='mw-parser-output')
        if not content_div:
            content_div = soup.find('div', id='mw-content-text')
            
        if content_div:
            full_text = []
            
            # 1. Extract Intro (everything before the first TOC or H2)
            for element in content_div.children:
                if element.name == 'p':
                    text = element.get_text(" ", strip=True)
                    if text:
                        full_text.append(text)
                elif element.name == 'h2' or (element.name == 'div' and 'toc' in element.get('class', [])):
                    break
                elif element.name == 'table' and 'infobox' in element.get('class', []):
                    continue

            # 2. Extract "Cast" section text
            # Find h2 with id="Cast"
            cast_h2 = content_div.find('h2', id='Cast')
            if not cast_h2:
                # Try searching for span with id="Cast" inside h2
                cast_span = content_div.find('span', id='Cast')
                if cast_span:
                    cast_h2 = cast_span.find_parent('h2')
            
            if cast_h2:
                # Check if h2 is inside a header div (common in newer MediaWiki)
                start_node = cast_h2
                parent = cast_h2.parent
                if parent and parent.name == 'div' and 'mw-heading' in parent.get('class', []):
                    start_node = parent
                
                # Iterate siblings after Cast header until next h2 or header div
                for sibling in start_node.next_siblings:
                    if sibling.name == 'h2':
                        break
                    if sibling.name == 'div' and 'mw-heading' in sibling.get('class', []):
                        # Check if this div contains an h2, if so stop
                        if sibling.find('h2'):
                            break
                    
                    if sibling.name == 'p':
                        text = sibling.get_text(" ", strip=True)
                        if text:
                            full_text.append(text)
                    elif sibling.name == 'ul':
                         # Sometimes cast is in a list
                        text = sibling.get_text(" ", strip=True)
                        if text:
                             full_text.append(text)
            
            # Join and clean
            combined_text = " ".join(full_text)
            # Clean up citations [1] etc - handle spaces like [ 16 ]
            combined_text = re.sub(r'\[\s*\d+\s*\]', '', combined_text)
            
            # Filter production info
            combined_text = clean_text(combined_text)
            
            # Add a newline for readability in the markdown table if needed, or just keep it as one block.
            # Markdown tables can't have newlines in cells unless using <br>.
            # Let's replace multiple spaces with single space
            combined_text = re.sub(r'\s+', ' ', combined_text).strip()
            
            season_data.append({
                'season': season_num,
                'text': combined_text
            })
    
    return season_data

def write_markdown(season_data, output_file):
    with open(output_file, 'w') as f:
        f.write("# Season Summaries\n\n")
        f.write("Summary of season-level plot points and cast descriptions extracted from Wikipedia pages.\n\n")
        f.write("| Season | Summary |\n")
        f.write("| :--- | :--- |\n")
        
        for item in sorted(season_data, key=lambda x: x['season']):
            # Escape pipes in summary to avoid breaking markdown table
            summary = item['text'].replace('|', '\|')
            f.write(f"| {item['season']} | {summary} |\n")

if __name__ == "__main__":
    data_dir = 'data'
    output_file = os.path.join(data_dir, 'SUMMARIES.md')
    
    data = extract_season_text(data_dir)
    write_markdown(data, output_file)
    print(f"Generated {output_file} with {len(data)} summaries.")
