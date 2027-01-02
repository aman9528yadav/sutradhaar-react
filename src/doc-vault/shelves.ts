import type { DocType, Shelf, ShelfCategory } from './types';

export const PAGE_SIZE = 6;

export const SHELVES: Shelf[] = [
  { id: 'identity', label: 'Identity & KYC', category: 'ids', color: '#2563eb', variant: 'glass', subtitle: 'Aadhaar, Passport, DL' },
  { id: 'tax', label: 'Tax & PAN', category: 'tax', color: '#0d9488', variant: 'solid', subtitle: 'PAN Card, Tax Filings' },
  { id: 'travel', label: 'Travel & Auto', category: 'ids', color: '#7c3aed', variant: 'glass', subtitle: 'DL, Insurance, Tickets' },
  { id: 'pdfs', label: 'PDFs & Bills', category: 'pdfs', color: '#d97706', variant: 'matte', subtitle: 'Statements, Receipts' },
];

export const DOC_TYPES: DocType[] = ['Aadhaar', 'PAN', 'Passport', 'Driving License', 'Insurance', 'PDF', 'Custom'];

export const CATEGORY_CHIPS: { id: 'all' | ShelfCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ids', label: 'IDs' },
  { id: 'tax', label: 'Tax & PAN' },
  { id: 'pdfs', label: 'PDFs' },
];

const ID_TYPES: DocType[] = ['Aadhaar', 'Passport', 'Driving License', 'Insurance', 'Custom'];

export function matchesCategory(docType: DocType, category: 'all' | ShelfCategory): boolean {
  if (category === 'all') return true;
  if (category === 'ids') return ID_TYPES.includes(docType);
  if (category === 'tax') return docType === 'PAN';
  return docType === 'PDF';
}

export function shelvesForCategory(category: 'all' | ShelfCategory): Shelf[] {
  if (category === 'all') return SHELVES;
  return SHELVES.filter((s) => s.category === category);
}

const PLACEHOLDER_RE = /redacted|\u2022|•/i;

// Masks a reference to •••• •••• <last4>; placeholders stay as-is.
// Never log or report the raw value.
export function maskReference(ref?: string, reveal = false): string {
  const clean = (ref || '').trim();
  if (!clean) return 'No ref';
  if (reveal) return clean;
  if (PLACEHOLDER_RE.test(clean)) return clean;
  return `•••• •••• ${clean.slice(-4)}`;
}
