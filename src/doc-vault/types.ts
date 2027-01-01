export interface VaultDoc {
  id: string;
  title: string;
  docType: string;
  shelfId: string;
  reference: string;
  mimeType: string;
  fileName: string;
  uri?: string;
  accent?: string;
  createdAt: string;
}
