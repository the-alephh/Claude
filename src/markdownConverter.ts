import TurndownService from 'turndown';
import { writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { EvernoteNote, ConversionOptions, Resource } from './types.js';
import { existsSync } from 'fs';

export class MarkdownConverter {
  private turndownService: TurndownService;

  constructor() {
    this.turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
    });

    // Add custom rules for better conversion
    this.addCustomRules();
  }

  private addCustomRules(): void {
    // Handle Evernote-specific HTML elements
    this.turndownService.addRule('enMedia', {
      filter: (node) => {
        return node.nodeName === 'EN-MEDIA';
      },
      replacement: (content, node) => {
        const element = node as any;
        const type = element.getAttribute?.('type');
        const hash = element.getAttribute?.('hash');

        if (type?.startsWith('image/')) {
          // Will be replaced with actual image path later
          return `![image](attachment:${hash})`;
        } else {
          // For other attachments
          return `[attachment](attachment:${hash})`;
        }
      },
    });

    // Handle Evernote checkboxes
    this.turndownService.addRule('enTodo', {
      filter: (node) => {
        return node.nodeName === 'EN-TODO';
      },
      replacement: (content, node) => {
        const element = node as any;
        const checked = element.getAttribute?.('checked') === 'true';
        return checked ? '- [x] ' : '- [ ] ';
      },
    });
  }

  async convertNotes(notes: EvernoteNote[], options: ConversionOptions): Promise<void> {
    // Create output directory
    await this.ensureDir(options.outputDir);

    if (options.extractAttachments) {
      await this.ensureDir(options.attachmentsDir);
    }

    for (const note of notes) {
      await this.convertNote(note, options);
    }
  }

  private async convertNote(note: EvernoteNote, options: ConversionOptions): Promise<void> {
    // Extract and save attachments first
    const attachmentMap = new Map<string, string>();
    if (options.extractAttachments && note.resources) {
      for (const resource of note.resources) {
        const attachmentPath = await this.saveAttachment(
          resource,
          note.title,
          options.attachmentsDir
        );
        if (resource.hash) {
          attachmentMap.set(resource.hash, attachmentPath);
        }
      }
    }

    // Convert HTML content to Markdown
    let markdown = this.htmlToMarkdown(note.content);

    // Replace attachment placeholders with actual paths
    for (const [hash, path] of attachmentMap.entries()) {
      const relativePath = path.replace(options.outputDir + '/', '');
      markdown = markdown.replace(
        new RegExp(`attachment:${hash}`, 'g'),
        relativePath
      );
    }

    // Build frontmatter
    let frontmatter = '---\n';
    if (options.preserveCreatedDate) {
      frontmatter += `created: ${note.created.toISOString()}\n`;
      frontmatter += `updated: ${note.updated.toISOString()}\n`;
    }
    if (options.preserveTags && note.tags.length > 0) {
      frontmatter += `tags: [${note.tags.map(t => `"${t}"`).join(', ')}]\n`;
    }
    if (note.attributes?.sourceUrl) {
      frontmatter += `source: ${note.attributes.sourceUrl}\n`;
    }
    frontmatter += '---\n\n';

    // Combine frontmatter and content
    const fullContent = frontmatter + `# ${note.title}\n\n` + markdown;

    // Generate safe filename
    const fileName = this.sanitizeFileName(note.title) + '.md';
    const filePath = join(options.outputDir, fileName);

    // Save the markdown file
    await writeFile(filePath, fullContent, 'utf-8');
    console.log(`✓ Converted: ${note.title}`);
  }

  private htmlToMarkdown(html: string): string {
    // Clean up the HTML
    let cleanHtml = html;

    // Remove XML declaration and doctype
    cleanHtml = cleanHtml.replace(/<\?xml[^?]*\?>/g, '');
    cleanHtml = cleanHtml.replace(/<!DOCTYPE[^>]*>/g, '');

    // Evernote wraps content in <en-note> tags
    cleanHtml = cleanHtml.replace(/<en-note[^>]*>/g, '');
    cleanHtml = cleanHtml.replace(/<\/en-note>/g, '');

    // Convert to markdown
    return this.turndownService.turndown(cleanHtml);
  }

  private async saveAttachment(
    resource: Resource,
    noteTitle: string,
    attachmentsDir: string
  ): Promise<string> {
    // Determine file extension from MIME type
    const ext = this.getExtensionFromMime(resource.mime);
    const fileName = resource.fileName || `${this.sanitizeFileName(noteTitle)}_${Date.now()}${ext}`;

    // Create a subdirectory for this note's attachments
    const noteAttachmentDir = join(attachmentsDir, this.sanitizeFileName(noteTitle));
    await this.ensureDir(noteAttachmentDir);

    const filePath = join(noteAttachmentDir, fileName);

    // Decode base64 and save
    const buffer = Buffer.from(resource.data, 'base64');
    await writeFile(filePath, buffer);

    return filePath;
  }

  private getExtensionFromMime(mime: string): string {
    const mimeMap: Record<string, string> = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/gif': '.gif',
      'image/svg+xml': '.svg',
      'image/webp': '.webp',
      'application/pdf': '.pdf',
      'application/zip': '.zip',
      'text/plain': '.txt',
      'text/html': '.html',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    };

    return mimeMap[mime] || '';
  }

  private sanitizeFileName(name: string): string {
    // Remove or replace invalid filename characters
    return name
      .replace(/[<>:"/\\|?*]/g, '-')
      .replace(/\s+/g, '_')
      .replace(/_{2,}/g, '_')
      .replace(/^\.+/, '')
      .substring(0, 200); // Limit length
  }

  private async ensureDir(dir: string): Promise<void> {
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true });
    }
  }
}
