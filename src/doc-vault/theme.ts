export interface VaultTheme {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  rose: string;
  roseSoft: string;
  amber: string;
  overlay: string;
}

export function getVaultTheme(isDark: boolean): VaultTheme {
  if (isDark) {
    return {
      bg: '#0b0c10',
      surface: '#111318',
      surfaceAlt: '#181b22',
      border: '#272b35',
      text: '#f4f4f5',
      muted: '#94a3b8',
      accent: '#3b82f6',
      accentSoft: 'rgba(59,130,246,0.16)',
      rose: '#fb7185',
      roseSoft: 'rgba(244,63,94,0.15)',
      amber: '#f59e0b',
      overlay: 'rgba(0,0,0,0.68)',
    };
  }
  return {
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceAlt: '#f1f5f9',
    border: '#e2e8f0',
    text: '#0f172a',
    muted: '#64748b',
    accent: '#2563eb',
    accentSoft: 'rgba(37,99,235,0.10)',
    rose: '#e11d48',
    roseSoft: '#fff1f2',
    amber: '#d97706',
    overlay: 'rgba(15,23,42,0.55)',
  };
}
