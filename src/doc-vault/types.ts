export type ShelfId = 'identity' | 'tax' | 'travel' | 'pdfs';
export type ShelfVariant = 'glass' | 'solid' | 'matte';
export type ShelfCategory = 'ids' | 'tax' | 'pdfs';
export type FolderMode = 'flap' | 'book';
export type FolderLayout = 'spread' | 'row' | 'stack';
export type DocType = 'Aadhaar' | 'PAN' | 'Passport' | 'Driving License' | 'Insurance' | 'PDF' | 'Custom';

export interface VaultDoc {
  id: string;
  title: string;
  docType: DocType;
  shelfId: ShelfId;
  reference: string;
  mimeType: string;
  fileName: string;
  uri?: string;
  accent?: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface Shelf {
  id: ShelfId;
  label: string;
  category: ShelfCategory;
  color: string;
  variant: ShelfVariant;
  subtitle: string;
}
