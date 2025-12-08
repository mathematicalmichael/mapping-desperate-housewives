# Desperate Housewives Character Relationship Graph

An interactive network visualization of character relationships from the television series *Desperate Housewives*. This single-file HTML application displays characters as nodes and their relationships as edges, with filtering capabilities by season, character type, and relationship type.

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
Open `index.html` in a modern web browser. No build process or dependencies required.

Use the controls in the sidebar to:
- Select seasons to display
- Toggle character groups on/off
- Toggle relationship types on/off

Hover over edges (lines) between characters to see relationship details.

## Contributing

This project is designed to be easily extended and modified. All data and code are contained in a single `index.html` file, making it simple to add new characters or relationships.

### Character Schema

Characters are defined in the `characters` array. Each character object has the following structure:

```javascript
{
  id: "unique-id",           // Unique identifier (lowercase, no spaces)
  name: "Display Name",      // Full name as displayed in the graph
  seasons: [1,2,3],          // Array of season numbers (1-8) the character appears in
  group: "group-type"        // Character category (see below)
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

Relationships are defined in the `relationships` array. Each relationship object has the following structure:

```javascript
{
  id: "unique-relationship-id",     // Unique identifier (e.g., "susan-mike-romantic")
  source: "character-id",            // Source character ID (must match a character.id)
  target: "character-id",            // Target character ID (must match a character.id)
  type: "relationship-type",        // Relationship type (see below)
  seasons: [1,2,3],                 // Array of season numbers when this relationship exists
  description: "Optional description" // Optional: Description shown in tooltip
}
```

**Relationship Types:**
- `neighbor` - General friendships and neighborly relationships (white, solid line)
- `family` - Family relationships including marriages, parent-child, siblings (blue, solid line)
- `romantic` - Romantic relationships and affairs (pink, dashed line)
- `antagonistic` - Conflicts, rivalries, and hostile relationships (red, solid line)
- `employment` - Work-related relationships (purple, dotted line)

### Adding a New Character

1. Add a new object to the `characters` array:
```javascript
{ id: "newcharacter", name: "New Character", seasons: [1,2], group: "neighbor" }
```

2. The character will automatically appear in the graph when their seasons are selected.

### Adding a New Relationship

1. Add a new object to the `relationships` array:
```javascript
{
  id: "character1-character2-type",
  source: "character1",
  target: "character2",
  type: "neighbor",
  seasons: [1,2,3],
  description: "Optional description of the relationship"
}
```

2. Ensure both `source` and `target` IDs match existing character IDs.

3. The relationship will automatically appear as an edge in the graph when:
   - The relevant seasons are selected
   - Both characters are visible (based on group filters)
   - The relationship type is enabled

### Tips for Contributors

- **Character IDs**: Use lowercase, no spaces. Use underscores or camelCase for multi-word IDs (e.g., `johnrowland`, `marthahuber`).
- **Relationship IDs**: Follow the pattern `source-target-type` (e.g., `susan-mike-romantic`).
- **Seasons**: Use arrays of numbers 1-8. Be accurate about when characters/relationships appear.
- **Descriptions**: Keep descriptions concise but informative. They appear in tooltips.
- **Multiple Relationships**: Characters can have multiple relationships (e.g., both `family` and `antagonistic`).
- **Consistency**: Follow the existing naming conventions and formatting style.

### Example: Adding a Complete Character with Relationships

```javascript
// Add to characters array
{ id: "example", name: "Example Person", seasons: [5,6], group: "neighbor" },

// Add relationships to relationships array
{
  id: "susan-example-neighbor",
  source: "susan",
  target: "example",
  type: "neighbor",
  seasons: [5,6],
  description: "Susan befriends Example in Season 5."
},
{
  id: "example-bree-antagonistic",
  source: "example",
  target: "bree",
  type: "antagonistic",
  seasons: [6],
  description: "Example and Bree clash over neighborhood issues."
}
```

The graph will automatically update to show these additions when the appropriate seasons are selected.

---

## Data

Episode Summaries From Wikipedia are available in [data/README.md](data/README.md). These were used to automate the construction of the graph.


## License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.

