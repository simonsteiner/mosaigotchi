// The microphone of the simulator: how hard someone is blowing, as one
// number. Breath on a microphone is loud broadband noise, so the RMS of the
// raw signal is enough; no pitch or speech detection.

/** Raw RMS rarely passes 0.25 even for a hard blow; this fills 0 to 1. */
const GAIN = 4;

export interface Mic {
  /**
   * Asks for the microphone and wires it to a meter. Never rejects: false
   * when it is refused or missing, and when the browser hands one over
   * that then cannot be wired up. A microphone that was opened is closed
   * again on the way out, so the browser stops showing it as in use and
   * the next try starts from nothing.
   */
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
    // Kept apart from the three above until all of it stands: a try that
    // fails halfway leaves them null.
    let opened: MediaStream | null = null;
    let wired: MediaStreamAudioSourceNode | null = null;
    try {
      // The browser's speech clean-up would file a blow under noise and
      // remove it, so all three are off.
      opened = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      // Any of these can throw after the browser said yes: Firefox does
      // when the microphone's sample rate is not the context's.
      wired = ctx.createMediaStreamSource(opened);
      const meter = ctx.createAnalyser();
      meter.fftSize = 1024;
      // Not connected to the speakers: the page only listens.
      wired.connect(meter);
      samples = new Float32Array(meter.fftSize);
      stream = opened;
      source = wired;
      analyser = meter;
      return true;
    } catch {
      // The tracks first: they are what the browser shows as in use.
      for (const track of opened?.getTracks() ?? []) track.stop();
      wired?.disconnect();
      return false;
    }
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
