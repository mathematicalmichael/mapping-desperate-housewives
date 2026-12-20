# Desperate Housewives Knowledge Graph: Mapping Relationships over Time

An interactive network visualization (knowledge graph) of character relationships from the television series *Desperate Housewives*. A single-page HTML application displays characters as nodes and their relationships as edges, with filtering capabilities by season, character type, and relationship type.

> **Note**: This is a knowledge graph—a structured representation of entities (characters) and their relationships. The graph is continuously refined through community contributions to improve accuracy and completeness.

## Features

- **Interactive Network Graph**: Drag nodes to rearrange the layout
- **Season Filtering**: Filter characters and relationships by specific seasons (1-8)
- **Character Type Filtering**: Show/hide characters by group (housewives, neighbors, spouses, children, etc.)
- **Relationship Type Filtering**: Toggle visibility of different relationship types:
  - **Neighbor / General** (white): General friendships and neighborly relationships
  - **Family** (blue): Family relationships including marriages, parent-child, siblings
  - **Romantic / Affair** (pink, dashed): Romantic relationships and affairs
  - **Antagonistic** (red): Conflicts, rivalries, and hostile relationships
  - **Employment** (purple, dotted): Work-related relationships
- **Hover Tooltips**: View detailed relationship descriptions and season information
- **URL State Management**: Share filtered views via URL parameters
- **Responsive Design**: Works on various screen sizes

## Usage

Visit [https://mathematicalmichael.github.io/mapping-desperate-housewives/](https://mathematicalmichael.github.io/mapping-desperate-housewives/) to view the graph.

To run it locally, serve the repository over HTTP and open [http://localhost:8000](http://localhost:8000):

```bash
make serve   # python3 -m http.server 8000
```

There is no build process. The page loads its data from `data/graph.json`, which browsers refuse to fetch from a `file://` page, so opening `index.html` straight from disk shows an empty graph.

Use the controls in the sidebar to:
- Select seasons to display
- Toggle character groups on/off
- Toggle relationship types on/off

Hover over edges (lines) between characters to see relationship details.

## Contributing

**We welcome and encourage contributions from the community!** This knowledge graph is designed to be easily extended and refined. All graph data lives in a single JSON file, [`data/graph.json`](data/graph.json), separate from the visualization code in `index.html`, making it simple to add new characters, relationships, or improve existing data.

### How You Can Help

The graph benefits greatly from community contributions. Here are ways you can help improve it:

- **Add Missing Characters**: Discovered a character that's not in the graph? Add them!
- **Refine Relationships**: Found relationships that are missing, incorrectly typed, or need better descriptions? Update them!
- **Improve Citations**: Review and refine automated citations—remove false positives, add missing episodes, or verify season-level references
- **Enhance Descriptions**: Add or improve relationship descriptions to make the graph more informative
- **Fix Season Data**: Correct character appearances or relationship timelines (this likely requires the most attention)
- **Report Issues**: Found inconsistencies or errors? Open an issue or submit a fix! This was a vibe-coded weekend project meant to serve as an initial baseline; there are bound to be mistakes (see [notes/](notes/prioritized_suggestions.md) for some context of known issues).

Every contribution, no matter how small, helps make this knowledge graph more accurate and comprehensive. The graph is a living document that improves with each contribution.

### Character Schema

Characters are defined in the `characters` array of `data/graph.json`. Each character object has the following structure (comments are for illustration only; JSON does not allow them):

```jsonc
{
  "id": "unique-id",           // Unique identifier (lowercase, no spaces)
  "name": "Display Name",      // Full name as displayed in the graph
  "seasons": [1, 2, 3],        // Array of season numbers (1-8) the character appears in
  "group": "group-type"        // Character category (see below)
}
```

**Character Groups:**
- `housewife` - Main housewife characters
- `neighbor` - Neighbors and community members
- `spouse` - Spouses and partners
- `child` - Children and young characters
- `romance` - Romantic interests
- `antagonist` - Antagonists and villains
- `family` - Extended family members
- `employer` - Employers and business contacts
- `outsider` - Characters from outside Wisteria Lane
- `narrator` - Narrator (Mary Alice)

### Relationship Schema

Relationships are defined in the `relationships` array of `data/graph.json`. Each relationship object has the following structure:

```jsonc
{
  "id": "unique-relationship-id",       // Unique identifier (e.g., "susan-mike-romantic")
  "source": "character-id",             // Source character ID (must match a character id)
  "target": "character-id",             // Target character ID (must match a character id)
  "type": "relationship-type",          // Relationship type (see below)
  "seasons": [1, 2, 3],                 // Array of season numbers when this relationship exists
  "cite": ["1.0", "1.01", "2.05"],      // Optional: Array of citation references (see below)
  "description": "Optional description" // Optional: Description shown in tooltip
}
```

**Citation Format:**
The `cite` field contains an array of strings referencing where the relationship is documented:
- `"X.0"` - Season-level citation (e.g., `"1.0"` = Season 1 summary/intro)
- `"X.YY"` - Episode-level citation (e.g., `"1.01"` = Season 1, Episode 1)
- `["0.0"]` - Fallback when no citations are found

Citations are automatically generated by analyzing episode summaries and season descriptions from Wikipedia data. They serve as a starting point for human curation and future automated improvements. The automated citation system uses name matching to identify episodes where both characters appear together, but may include false positives or miss relevant episodes. Manual review and refinement of citations is encouraged.

**Relationship Types:**
- `neighbor` - General friendships and neighborly relationships (white, solid line)
- `family` - Family relationships including marriages, parent-child, siblings (blue, solid line)
- `romantic` - Romantic relationships and affairs (pink, dashed line)
- `antagonistic` - Conflicts, rivalries, and hostile relationships (red, solid line)
- `employment` - Work-related relationships (purple, dotted line)

### Adding a New Character

1. Add a new object to the `characters` array:
```json
{"id": "newcharacter", "name": "New Character", "seasons": [1, 2], "group": "neighbor"}
```

2. The character will automatically appear in the graph when their seasons are selected.

### Adding a New Relationship

1. Add a new object to the `relationships` array:
```json
{
  "id": "character1-character2-type",
  "source": "character1",
  "target": "character2",
  "type": "neighbor",
  "seasons": [1, 2, 3],
  "cite": ["1.0", "1.05", "2.12"],
  "description": "Optional description of the relationship"
}
```

2. Ensure both `source` and `target` IDs match existing character IDs.

3. The relationship will automatically appear as an edge in the graph when:
   - The relevant seasons are selected
   - Both characters are visible (based on group filters)
   - The relationship type is enabled

4. **Citations**: Citations can be automatically generated using the scripts in `data/` (see `data/makefile`). Run `make citations` there to update citations for all relationships in `data/graph.json`. Citations are a starting point and should be reviewed and refined manually for accuracy.

### Tips for Contributors

- **Character IDs**: Use lowercase, no spaces. Use underscores or camelCase for multi-word IDs (e.g., `johnrowland`, `marthahuber`).
- **Relationship IDs**: Follow the pattern `source-target-type` (e.g., `susan-mike-romantic`).
- **Seasons**: Use arrays of numbers 1-8. Be accurate about when characters/relationships appear.
- **Descriptions**: Keep descriptions concise but informative. They appear in tooltips.
- **Citations**: Citations are automatically generated but may need manual curation. Use `"X.0"` for season-level references and `"X.YY"` for specific episodes. The automated system may include false positives or miss relevant episodes, so review and refine as needed.
- **Multiple Relationships**: Characters can have multiple relationships (e.g., both `family` and `antagonistic`).
- **Consistency**: Follow the existing naming conventions and formatting style.

**Important Note on Automated Citations:**
Regenerating citations may remove manual contributions. 
Changes should be made carefully (only stage new entries, discard the other changes). 
A more convenient workflow for handling this could be implemented in the future.

### Example: Adding a Complete Character with Relationships

Add to the `characters` array:

```json
{"id": "example", "name": "Example Person", "seasons": [5, 6], "group": "neighbor"}
```

Add to the `relationships` array:

```json
{
  "id": "susan-example-neighbor",
  "source": "susan",
  "target": "example",
  "type": "neighbor",
  "seasons": [5, 6],
  "cite": ["5.0", "5.03", "6.01"],
  "description": "Susan befriends Example in Season 5."
},
{
  "id": "example-bree-antagonistic",
  "source": "example",
  "target": "bree",
  "type": "antagonistic",
  "seasons": [6],
  "cite": ["6.05", "6.12"],
  "description": "Example and Bree clash over neighborhood issues."
}
```

The graph will automatically update to show these additions when the appropriate seasons are selected.

### Contributing Workflow

1. **Fork the repository** and make your changes to `data/graph.json`
2. **Validate the file** with `make check`, which reports duplicate ids and relationships that point at unknown characters, and rewrites the file in its canonical layout
3. **Test your changes** by running `make serve`, opening [http://localhost:8000](http://localhost:8000) and verifying:
   - Characters appear correctly
   - Relationships display properly
   - Citations are accurate (if you modified them)
   - No JavaScript errors in the console
4. **Submit a pull request** with a clear description of your changes

**Quality Guidelines:**
- Verify character names and spellings against the show
- Ensure relationship types accurately reflect the nature of the relationship
- Include citations when adding new relationships (or verify existing ones); Cmd/Ctrl-F is your friend here for navigating large files
- Keep descriptions concise but informative, try to avoid major spoilers by keeping them relatively vague
- Maintain consistency with existing naming conventions

Thank you for helping build and refine this knowledge graph!

---

## Data

Episode Summaries From Wikipedia are available in [data/README.md](data/README.md). These were used to automate the construction of the graph.
This was done both with a mixture of direct LLM-generated inferences (relationships, characters), and scripts to assist in data ingestion (distilling raw HTML into structured data for inclusion in prompt context).

## Extensions

To adapt this knowledge graph approach to other television shows:

1. **Wikipedia Page Structure**: Adapt the HTML parsing scripts in `data/` to match the target show's Wikipedia episode table structure (class names, table formats may differ).

2. **Data Extraction**: Modify `extract_episodes.awk` and `extract_all.sh` to parse episode data from the show's Wikipedia pages. Update `extract_summaries.py` to extract season summaries based on the page's HTML structure.

3. **Schema Customization**: Adjust character groups and relationship types in `data/graph.json` and `index.html` to match the show's context (e.g., different character categories, show-specific relationship types).

4. **Citation Format**: The citation format (`X.YY` for season.episode) is flexible—adapt episode numbering conventions as needed.

5. **Character/Relationship Extraction**: Use the extracted structured data (CSV, markdown) as context for LLM-assisted character and relationship identification, similar to the original workflow.

The core architecture (one HTML page, one JSON data file, D3.js visualization, filtering system) can be reused with minimal changes. It is relatively agnostic to the names of nodes and edges, though things like the number of seasons and relationship types may require some minor adaptation.

## License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.

