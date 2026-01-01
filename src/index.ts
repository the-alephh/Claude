#!/usr/bin/env node

import { Command } from 'commander';
import { EnexParser } from './enexParser.js';
import { MarkdownConverter } from './markdownConverter.js';
import { ConversionOptions } from './types.js';
import { join } from 'path';
import { existsSync } from 'fs';

const program = new Command();

program
  .name('evernote-to-heptabase')
  .description('Convert Evernote ENEX files to Heptabase-compatible Markdown')
  .version('1.0.0');

program
  .command('convert')
  .description('Convert an ENEX file to Markdown files')
  .argument('<enex-file>', 'Path to the ENEX file')
  .option('-o, --output <dir>', 'Output directory for Markdown files', './output')
  .option('-a, --attachments <dir>', 'Directory for attachments', './output/attachments')
  .option('--no-dates', 'Do not preserve creation/update dates in frontmatter')
  .option('--no-tags', 'Do not preserve tags in frontmatter')
  .option('--no-attachments', 'Do not extract attachments')
  .action(async (enexFile: string, options: any) => {
    try {
      // Validate input file
      if (!existsSync(enexFile)) {
        console.error(`Error: File not found: ${enexFile}`);
        process.exit(1);
      }

      console.log('🚀 Starting Evernote to Heptabase migration...\n');
      console.log(`📂 Input file: ${enexFile}`);
      console.log(`📁 Output directory: ${options.output}\n`);

      // Parse ENEX file
      console.log('📖 Parsing ENEX file...');
      const parser = new EnexParser();
      const notes = await parser.parse(enexFile);
      console.log(`✓ Found ${notes.length} notes\n`);

      // Convert to Markdown
      console.log('✏️  Converting to Markdown...');
      const converter = new MarkdownConverter();

      const conversionOptions: ConversionOptions = {
        outputDir: options.output,
        preserveCreatedDate: options.dates !== false,
        preserveTags: options.tags !== false,
        extractAttachments: options.attachments !== false,
        attachmentsDir: options.attachments || join(options.output, 'attachments'),
      };

      await converter.convertNotes(notes, conversionOptions);

      console.log('\n✅ Migration complete!');
      console.log(`\n📋 Summary:`);
      console.log(`   - Converted ${notes.length} notes`);
      console.log(`   - Output: ${options.output}`);
      console.log('\n🎯 Next steps:');
      console.log('   1. Open Heptabase');
      console.log('   2. Click the import icon in the left sidebar');
      console.log('   3. Choose "Import from Obsidian"');
      console.log(`   4. Select the markdown files from: ${options.output}`);
      console.log('\nNote: Import files in batches if you have many notes.');
    } catch (error) {
      console.error('\n❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('info')
  .description('Display information about an ENEX file without converting')
  .argument('<enex-file>', 'Path to the ENEX file')
  .action(async (enexFile: string) => {
    try {
      if (!existsSync(enexFile)) {
        console.error(`Error: File not found: ${enexFile}`);
        process.exit(1);
      }

      const parser = new EnexParser();
      const notes = await parser.parse(enexFile);

      console.log('\n📊 ENEX File Information\n');
      console.log(`Total notes: ${notes.length}`);

      const totalTags = new Set(notes.flatMap(n => n.tags));
      console.log(`Unique tags: ${totalTags.size}`);

      const notesWithAttachments = notes.filter(n => n.resources && n.resources.length > 0);
      const totalAttachments = notes.reduce((sum, n) => sum + (n.resources?.length || 0), 0);
      console.log(`Notes with attachments: ${notesWithAttachments.length}`);
      console.log(`Total attachments: ${totalAttachments}`);

      if (notes.length > 0) {
        const oldestNote = notes.reduce((min, n) => n.created < min.created ? n : min);
        const newestNote = notes.reduce((max, n) => n.created > max.created ? n : max);

        console.log(`\nDate range:`);
        console.log(`  Oldest: ${oldestNote.created.toISOString()} - "${oldestNote.title}"`);
        console.log(`  Newest: ${newestNote.created.toISOString()} - "${newestNote.title}"`);
      }

      if (totalTags.size > 0) {
        console.log(`\nTags: ${Array.from(totalTags).join(', ')}`);
      }
    } catch (error) {
      console.error('\n❌ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// If no command specified, show help
if (process.argv.length <= 2) {
  program.help();
}

program.parse();
