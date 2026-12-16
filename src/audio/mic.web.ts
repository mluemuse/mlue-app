/** Web fallback for the microphone (browser preview only): getUserMedia + ScriptProcessor. */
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

export async function startMic(onChunk: (samples: Float32Array, sampleRate: number) => void): Promise<MicHandle> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch {
    throw new MicError('mic-permission-denied', 'Microphone permission was not granted.');
  }
  const ctx = new AudioContext();
  const src = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(2048, 1, 1);
  proc.onaudioprocess = (e) => onChunk(new Float32Array(e.inputBuffer.getChannelData(0)), ctx.sampleRate);
  src.connect(proc);
  proc.connect(ctx.destination);
  return {
    sampleRate: ctx.sampleRate,
    stop: async () => {
      proc.disconnect();
      src.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      await ctx.close();
    },
  };
}
