/**
 * Microphone input via react-native-audio-api's AudioRecorder.
 * Delivers mono Float32 chunks to a callback; no audio is stored or sent anywhere (R18.3).
 */
import { AudioManager, AudioRecorder } from 'react-native-audio-api';
import { configureAudioSession } from './session';

export type AudioErrorCode = 'mic-permission-denied' | 'audio-interrupted' | 'mic-unavailable';

export class MicError extends Error {
  constructor(public readonly code: AudioErrorCode, message: string) {
    super(message);
  }
}

export interface MicHandle {
  sampleRate: number;
  stop: () => Promise<void>;
}

const PREFERRED_RATE = 48000;
const CHUNK = 2048;


export async function startMic(onChunk: (samples: Float32Array, sampleRate: number) => void): Promise<MicHandle> {
  let status = await AudioManager.checkRecordingPermissions();
  if (status !== 'Granted') status = await AudioManager.requestRecordingPermissions();
  if (status !== 'Granted') throw new MicError('mic-permission-denied', 'Microphone permission was not granted.');

  configureAudioSession();
  await AudioManager.setAudioSessionActivity(true);

  // 'unprocessed' = no automatic gain / noise suppression on Android, which would distort loudness.
  const recorder = new AudioRecorder({ androidInputPreset: 'unprocessed' });
  let sampleRate = PREFERRED_RATE;
  recorder.onAudioReady({ sampleRate: PREFERRED_RATE, bufferLength: CHUNK, channelCount: 1 }, (event) => {
    sampleRate = event.buffer.sampleRate;
    onChunk(event.buffer.getChannelData(0), sampleRate);
  });
  const started = await recorder.start();
  if (started.status !== 'success') {
    recorder.clearOnAudioReady();
    throw new MicError('mic-unavailable', `Could not start the microphone: ${'message' in started ? started.message : 'unknown error'}`);
  }
  return {
    get sampleRate() {
      return sampleRate;
    },
    stop: async () => {
      recorder.clearOnAudioReady();
      await recorder.stop();
    },
  };
}
