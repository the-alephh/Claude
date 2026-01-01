import { parseStringPromise } from 'xml2js';
import { readFile } from 'fs/promises';
import { EvernoteNote, Resource } from './types.js';

export class EnexParser {
  async parse(filePath: string): Promise<EvernoteNote[]> {
    const xmlContent = await readFile(filePath, 'utf-8');
    const result = await parseStringPromise(xmlContent);

    if (!result['en-export'] || !result['en-export'].note) {
      throw new Error('Invalid ENEX file format');
    }

    const notes: EvernoteNote[] = [];

    for (const noteData of result['en-export'].note) {
      const note = this.parseNote(noteData);
      notes.push(note);
    }

    return notes;
  }

  private parseNote(noteData: any): EvernoteNote {
    const title = noteData.title?.[0] || 'Untitled';
    const content = noteData.content?.[0] || '';
    const created = noteData.created?.[0] ? this.parseDate(noteData.created[0]) : new Date();
    const updated = noteData.updated?.[0] ? this.parseDate(noteData.updated[0]) : new Date();
    const tags = noteData.tag || [];

    const note: EvernoteNote = {
      title,
      content,
      created,
      updated,
      tags,
    };

    // Parse attributes if present
    if (noteData['note-attributes']?.[0]) {
      const attrs = noteData['note-attributes'][0];
      note.attributes = {
        author: attrs.author?.[0],
        source: attrs.source?.[0],
        sourceUrl: attrs['source-url']?.[0],
        latitude: attrs.latitude?.[0] ? parseFloat(attrs.latitude[0]) : undefined,
        longitude: attrs.longitude?.[0] ? parseFloat(attrs.longitude[0]) : undefined,
      };
    }

    // Parse resources (attachments/images)
    if (noteData.resource) {
      note.resources = noteData.resource.map((res: any) => this.parseResource(res));
    }

    return note;
  }

  private parseResource(resourceData: any): Resource {
    const resource: Resource = {
      data: resourceData.data?.[0]?._ || '',
      mime: resourceData.mime?.[0] || 'application/octet-stream',
    };

    if (resourceData['resource-attributes']?.[0]) {
      const attrs = resourceData['resource-attributes'][0];
      resource.fileName = attrs['file-name']?.[0];
    }

    if (resourceData.width?.[0]) {
      resource.width = parseInt(resourceData.width[0], 10);
    }

    if (resourceData.height?.[0]) {
      resource.height = parseInt(resourceData.height[0], 10);
    }

    if (resourceData.recognition?.[0]) {
      // Hash is in recognition data
      const recognition = resourceData.recognition[0];
      const hashMatch = recognition.match(/hash="([^"]+)"/);
      if (hashMatch) {
        resource.hash = hashMatch[1];
      }
    }

    return resource;
  }

  private parseDate(dateString: string): Date {
    // Evernote dates are in format: YYYYMMDDTHHmmssZ
    const year = parseInt(dateString.substring(0, 4), 10);
    const month = parseInt(dateString.substring(4, 6), 10) - 1;
    const day = parseInt(dateString.substring(6, 8), 10);
    const hour = parseInt(dateString.substring(9, 11), 10);
    const minute = parseInt(dateString.substring(11, 13), 10);
    const second = parseInt(dateString.substring(13, 15), 10);

    return new Date(Date.UTC(year, month, day, hour, minute, second));
  }
}
