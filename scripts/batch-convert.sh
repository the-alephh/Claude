#!/bin/bash

# Batch conversion script for multiple ENEX files
# Usage: ./scripts/batch-convert.sh [directory-with-enex-files] [output-directory]

ENEX_DIR="${1:-.}"
OUTPUT_DIR="${2:-./output}"

echo "🚀 Starting batch conversion..."
echo "📂 Source directory: $ENEX_DIR"
echo "📁 Output directory: $OUTPUT_DIR"
echo ""

# Counter for processed files
count=0
total=$(find "$ENEX_DIR" -maxdepth 1 -name "*.enex" | wc -l)

echo "Found $total ENEX files to process"
echo ""

# Process each ENEX file
for file in "$ENEX_DIR"/*.enex; do
  if [ -f "$file" ]; then
    count=$((count + 1))
    echo "[$count/$total] Converting: $(basename "$file")"

    # Run the conversion
    npm run convert -- convert "$file" -o "$OUTPUT_DIR"

    if [ $? -eq 0 ]; then
      echo "✓ Success"
    else
      echo "✗ Failed"
    fi
    echo ""
  fi
done

echo "✅ Batch conversion complete!"
echo "Processed $count files"
echo "Output location: $OUTPUT_DIR"
