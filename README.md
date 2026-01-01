# Evernote to Heptabase Migration Tool

A command-line tool to migrate your Evernote notes (ENEX format) to Heptabase (Markdown format).

## Features

- ✅ Converts ENEX (Evernote Export) files to Markdown
- ✅ Preserves note titles, content, tags, and timestamps
- ✅ Extracts and saves attachments and images
- ✅ Handles Evernote-specific elements (checkboxes, media)
- ✅ Generates YAML frontmatter with metadata
- ✅ Compatible with Heptabase's Markdown import

## Prerequisites

- Node.js 18 or higher
- npm or yarn

## Installation

1. Clone or download this repository
2. Install dependencies:

```bash
npm install
```

3. Build the project:

```bash
npm run build
```

## Usage

### Step 1: Export from Evernote

1. Open Evernote
2. Select the notes or notebooks you want to export
3. Right-click and select "Export Notes..."
4. Choose **ENEX format** (.enex)
5. Save the file

**Important Notes:**
- Evernote allows exporting up to 100 notes at a time
- For 2000+ notes, you may need to export multiple ENEX files or entire notebooks
- Maximum ENEX file size: between 300 MB to 2 GB (configurable during export)

### Step 2: Convert ENEX to Markdown

Run the conversion command:

```bash
npm run convert -- convert your-notes.enex
```

Or with custom options:

```bash
npm run convert -- convert your-notes.enex -o ./my-notes -a ./my-notes/files
```

#### Options

- `-o, --output <dir>` - Output directory for Markdown files (default: `./output`)
- `-a, --attachments <dir>` - Directory for attachments (default: `./output/attachments`)
- `--no-dates` - Don't preserve creation/update dates in frontmatter
- `--no-tags` - Don't preserve tags in frontmatter
- `--no-attachments` - Don't extract attachments

#### Example Commands

```bash
# Basic conversion
npm run convert -- convert notes.enex

# Custom output directory
npm run convert -- convert notes.enex -o ./heptabase-notes

# Without dates and tags
npm run convert -- convert notes.enex --no-dates --no-tags

# Get info about an ENEX file without converting
npm run convert -- info notes.enex
```

### Step 3: Import to Heptabase

1. Open Heptabase
2. Click the **import icon** at the bottom of the left sidebar
3. Choose **"Import from Obsidian"** (Heptabase uses the same Markdown import for all sources)
4. Select the Markdown files from your output directory
5. Wait for the import to complete

**Tips for Large Migrations:**
- If you have many notes (2000+), import them in batches of 200-500 at a time
- This prevents overwhelming Heptabase and makes it easier to verify the import
- You can organize notes into folders before importing to maintain structure

## Output Format

Each note is converted to a Markdown file with:

### Frontmatter (YAML metadata)

```yaml
---
created: 2024-01-15T10:30:00.000Z
updated: 2024-01-20T15:45:00.000Z
tags: ["personal", "project", "important"]
source: https://example.com/original-article
---
```

### Content

- Note title as H1 heading
- Converted HTML content to Markdown
- Checkboxes preserved as `- [ ]` and `- [x]`
- Images and attachments linked with relative paths

## What Gets Preserved

| Element | Preserved | Notes |
|---------|-----------|-------|
| Title | ✅ Yes | Becomes H1 heading and filename |
| Content | ✅ Yes | HTML converted to Markdown |
| Tags | ✅ Yes | In frontmatter (optional) |
| Created date | ✅ Yes | In frontmatter (optional) |
| Updated date | ✅ Yes | In frontmatter (optional) |
| Images | ✅ Yes | Extracted and linked |
| Attachments | ✅ Yes | Extracted and linked |
| Checkboxes | ✅ Yes | Converted to Markdown tasks |
| Source URL | ✅ Yes | In frontmatter if available |
| Notebook structure | ❌ No | ENEX doesn't preserve this |
| Note links | ❌ No | Evernote-internal links won't work |

## Handling Multiple ENEX Files

If you have 2000+ notes, you likely have multiple ENEX files. You can:

### Option 1: Convert each file separately

```bash
npm run convert -- convert notebook1.enex -o ./output/notebook1
npm run convert -- convert notebook2.enex -o ./output/notebook2
npm run convert -- convert notebook3.enex -o ./output/notebook3
```

### Option 2: Convert to the same directory

```bash
npm run convert -- convert notebook1.enex -o ./output
npm run convert -- convert notebook2.enex -o ./output
npm run convert -- convert notebook3.enex -o ./output
```

### Option 3: Use a script

Create a bash script to process all ENEX files:

```bash
#!/bin/bash
for file in *.enex; do
  echo "Converting $file..."
  npm run convert -- convert "$file" -o ./output
done
```

## Troubleshooting

### "File not found" error
- Check that the ENEX file path is correct
- Use absolute paths if relative paths don't work

### Out of memory errors
- Split large ENEX files into smaller ones before conversion
- Close other applications to free up memory

### Missing images
- Ensure `--no-attachments` flag is NOT used
- Check the attachments directory for extracted files

### Import issues in Heptabase
- Import in smaller batches (200-500 notes)
- Verify the Markdown files look correct before importing
- Check Heptabase's file size limits

## Project Structure

```
.
├── src/
│   ├── index.ts              # CLI entry point
│   ├── enexParser.ts         # ENEX XML parser
│   ├── markdownConverter.ts  # Markdown converter
│   └── types.ts              # TypeScript interfaces
├── dist/                     # Compiled JavaScript
├── output/                   # Default output directory
├── package.json
├── tsconfig.json
└── README.md
```

## Technical Details

### Dependencies

- **xml2js**: Parses ENEX XML format
- **turndown**: Converts HTML to Markdown
- **commander**: CLI framework
- **fs-extra**: Enhanced file system operations

### Evernote ENEX Format

ENEX is an XML-based format that contains:
- Note metadata (title, dates, tags)
- HTML content wrapped in `<en-note>` tags
- Base64-encoded attachments
- Custom elements like `<en-media>` and `<en-todo>`

### Conversion Process

1. Parse ENEX XML to extract note data
2. Convert HTML content to Markdown using Turndown
3. Extract and decode base64 attachments
4. Generate YAML frontmatter with metadata
5. Save as individual `.md` files with sanitized filenames

## Contributing

Feel free to submit issues or pull requests for improvements!

## License

MIT

## Resources

- [Evernote Export Guide](https://help.evernote.com/hc/en-us/articles/209005557-Export-Notes-and-Notebooks-as-ENEX-or-HTML)
- [Heptabase Import Guide](https://support.heptabase.com/en/articles/10447948-how-to-import-my-notes-from-other-softwares-into-heptabase)
- [Markdown Syntax](https://www.markdownguide.org/basic-syntax/)
