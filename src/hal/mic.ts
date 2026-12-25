// The microphone of the simulator: how hard someone is blowing, as one
// number. Breath on a microphone is loud broadband noise, so the RMS of the
// raw signal is enough; no pitch or speech detection.

/** Raw RMS rarely passes 0.25 even for a hard blow; this fills 0 to 1. */
const GAIN = 4;

export interface Mic {
  /** Asks for the microphone; false when refused or missing. */
  enable(): Promise<boolean>;
  on(): boolean;
  /** Loudness right now, 0 to 1; 0 while the microphone is off. */
  level(): number;
  dispose(): void;
}

/** `context` hands out the page's one AudioContext, or null before a tap. */
export function createMic(context: () => AudioContext | null): Mic {
  let stream: MediaStream | null = null;
  let analyser: AnalyserNode | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let samples = new Float32Array(0);

  async function enable(): Promise<boolean> {
    if (analyser) return true;
    const ctx = context();
    if (!ctx || !navigator.mediaDevices?.getUserMedia) return false;
    try {
      // The browser's speech clean-up would file a blow under noise and
      // remove it, so all three are off.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } catch {
      return false;
    }
    source = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    samples = new Float32Array(analyser.fftSize);
    // Not connected to the speakers: the page only listens.
    source.connect(analyser);
    return true;
  }

  function level(): number {
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const v of samples) sum += v * v;
    const rms = Math.sqrt(sum / (samples.length || 1));
    return Math.min(1, rms * GAIN);
  }

  return {
    enable,
    on: () => analyser !== null,
    level,
    dispose() {
      source?.disconnect();
      for (const track of stream?.getTracks() ?? []) track.stop();
      stream = null;
      source = null;
      analyser = null;
    },
  };
}
