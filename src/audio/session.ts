import { AudioManager } from 'react-native-audio-api';

let configured = false;

/**
 * One audio session for the whole app: play and record at the same time and keep
 * sound on the loudspeaker (not the earpiece) on iPhone. Call before creating audio.
 */
export function configureAudioSession(): void {
  if (configured) return;
  AudioManager.setSystemOptions({
    ios: { category: 'playAndRecord', mode: 'measurement', options: ['defaultToSpeaker', 'allowBluetoothA2DP'] },
  });
  configured = true;
}
