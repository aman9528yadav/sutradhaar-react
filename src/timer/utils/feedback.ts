import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { ChimeTone } from './timeFormat';
import { playSound } from '../../utils/sound';

export function triggerHaptic(type: 'light' | 'medium' | 'heavy' | 'success' = 'medium') {
  try {
    if (type === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (type === 'light') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (type === 'heavy') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  } catch {
    // Ignore on unsupported devices
  }
}

export function speakCue(text: string, enabled: boolean) {
  if (!enabled) return;
  try {
    Speech.stop();
    Speech.speak(text, { rate: 1.05, pitch: 1.0 });
  } catch {
    // Ignore
  }
}

export async function playChimeTone(muted: boolean, toneType: ChimeTone = 'bell') {
  if (muted) return;
  playSound(`chime-${toneType}`);
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignore
  }
}

export async function playCountdownTick(muted: boolean) {
  if (muted) return;
  playSound('tick');
  try {
    await Haptics.selectionAsync();
  } catch {
    // Ignore
  }
}
