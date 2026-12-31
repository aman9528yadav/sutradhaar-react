import type { RefObject } from 'react';
import type { ViewShotRef } from 'react-native-view-shot';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';

export type ShareQrResult = 'shared' | 'unavailable' | 'failed';

export async function copyQrText(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareQrPng(
  viewShotRef: RefObject<ViewShotRef | null>,
  dialogTitle = 'Share QR code'
): Promise<ShareQrResult> {
  try {
    if (!viewShotRef.current?.capture) return 'failed';
    if (!(await Sharing.isAvailableAsync())) return 'unavailable';

    const uri = await viewShotRef.current.capture();
    await Sharing.shareAsync(uri, {
      mimeType: 'image/png',
      dialogTitle,
      UTI: 'public.png',
    });
    return 'shared';
  } catch {
    return 'failed';
  }
}
