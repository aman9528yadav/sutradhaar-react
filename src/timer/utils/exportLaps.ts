import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { formatStopwatch, LapRecord } from './timeFormat';

export async function copyLapsToClipboard(
  laps: LapRecord[],
  elapsedMs: number,
  showToast: (msg: string) => void
) {
  if (laps.length === 0 && elapsedMs === 0) return;
  const ordered = [...laps].reverse();
  const text = [
    `Sutradhaar Stopwatch — Total ${formatStopwatch(elapsedMs).full}`,
    ...ordered.map(
      (l) =>
        `Lap ${String(l.num).padStart(2, '0')}${l.note ? ` [${l.note}]` : ''}: ${
          formatStopwatch(l.lapMs).full
        } (Split ${formatStopwatch(l.splitMs).full})`
    ),
  ].join('\n');

  try {
    await Clipboard.setStringAsync(text);
    showToast('Lap summary copied');
  } catch {
    showToast('Could not copy to clipboard');
  }
}

export async function exportLapsCsv(
  laps: LapRecord[],
  elapsedMs: number,
  showToast: (msg: string) => void
) {
  if (laps.length === 0 && elapsedMs === 0) return;
  const ordered = [...laps].reverse();
  const csv =
    'Lap,Label,LapTime,SplitTime,DeltaMs\n' +
    ordered
      .map(
        (l) =>
          `${l.num},"${(l.note || '').replace(/"/g, '""')}",${formatStopwatch(l.lapMs).full},${
            formatStopwatch(l.splitMs).full
          },${l.deltaMs}`
      )
      .join('\n');

  try {
    const cacheDir = (FileSystem as any).cacheDirectory || (FileSystem as any).documentDirectory || '';
    const fileUri = `${cacheDir}sutradhaar-laps-${Date.now()}.csv`;
    await (FileSystem as any).writeAsStringAsync(fileUri, csv, {
      encoding: (FileSystem as any).EncodingType?.UTF8 || 'utf8',
    });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: 'Export Sutradhaar Laps CSV',
      });
    } else {
      showToast('CSV saved to cache');
    }
  } catch {
    showToast('CSV export failed');
  }
}

export async function shareLapsText(
  laps: LapRecord[],
  elapsedMs: number,
  showToast: (msg: string) => void
) {
  if (laps.length === 0 && elapsedMs === 0) return;
  const ordered = [...laps].reverse();
  const text = [
    `Sutradhaar Stopwatch — Total ${formatStopwatch(elapsedMs).full}`,
    ...ordered.map(
      (l) =>
        `Lap ${String(l.num).padStart(2, '0')}${l.note ? ` [${l.note}]` : ''}: ${
          formatStopwatch(l.lapMs).full
        }`
    ),
  ].join('\n');

  try {
    await Share.share({
      title: 'Sutradhaar Stopwatch Laps',
      message: text,
    });
  } catch {
    await copyLapsToClipboard(laps, elapsedMs, showToast);
  }
}
