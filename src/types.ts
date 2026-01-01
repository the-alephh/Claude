export interface EvernoteNote {
  title: string;
  content: string;
  created: Date;
  updated: Date;
  tags: string[];
  attributes?: {
    author?: string;
    source?: string;
    sourceUrl?: string;
    latitude?: number;
    longitude?: number;
  };
  resources?: Resource[];
}

export interface Resource {
  data: string; // base64 encoded
  mime: string;
  width?: number;
  height?: number;
  fileName?: string;
  hash?: string;
}

export interface ConversionOptions {
  outputDir: string;
  preserveCreatedDate: boolean;
  preserveTags: boolean;
  extractAttachments: boolean;
  attachmentsDir: string;
}
