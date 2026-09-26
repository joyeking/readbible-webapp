export type Testament = 'old' | 'new';

export interface BibleBook {
  name: string;
  value: string;
  total: number;
  type: Testament;
  name_am?: string;
}

export interface BibleVersion {
  name: string;
  value: string;
  label: string;
  lang?: string;
  requiresOfflineFile?: string;
  requiresLicense?: boolean;
  hasWebData?: boolean;
  pinned?: boolean;
  apiSource?: string;
  apiBibleId?: string;
  copyrightStatus?: string;
}

export interface BibleLocation {
  version: string;
  bookValue: string;
  chapter: number;
  verse: number;
}

export interface Verse {
  id?: string;
  book?: string;
  chapter?: number;
  verse: number;
  content: string;
  type?: string;
  order?: number;
  parts?: Array<{ text: string; type?: 'normal' | 'jesus' }>;
}

export interface SavedVerseItem extends BibleLocation {
  key: string;
  label: string;
}

export interface BookmarkItem extends SavedVerseItem {}

export interface HighlightItem extends SavedVerseItem {
  color: string;
}

export interface VerseNoteItem extends SavedVerseItem {
  text: string;
}

export interface ReadingProgress {
  version: string;
  bookValue: string;
  chapter: number;
  verse: number;
  updatedAt?: string;
}

export interface ReaderTab extends BibleLocation {
  id: string;
}
