import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  op: require('../../assets/sounds/op.wav'),
  primary: require('../../assets/sounds/primary.wav'),
  tick: require('../../assets/sounds/tick.wav'),
  'chime-bell': require('../../assets/sounds/chime-bell.wav'),
  'chime-digital': require('../../assets/sounds/chime-digital.wav'),
  'chime-marimba': require('../../assets/sounds/chime-marimba.wav'),
  notif: require('../../assets/sounds/notif.wav'),
} as const;

export type SoundName = keyof typeof SOURCES;

const players: Partial<Record<SoundName, AudioPlayer>> = {};
let modeSet = false;

export function playSound(name: SoundName) {
  try {
    if (!modeSet) {
      modeSet = true;
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    }
    let player = players[name];
    if (!player) {
      player = createAudioPlayer(SOURCES[name]);
      players[name] = player;
    }
    player.seekTo(0);
    player.play();
  } catch {
    // audio is best-effort
  }
}
