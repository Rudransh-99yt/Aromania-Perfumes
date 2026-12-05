interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

let sharedAudioContext: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const win = window as WindowWithWebkitAudio;
  const Ctor = window.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;

  if (!sharedAudioContext) {
    sharedAudioContext = new Ctor();
  }
  return sharedAudioContext;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const durationSec = 0.38;
  const targetLength = Math.floor(ctx.sampleRate * durationSec);

  if (
    cachedNoiseBuffer &&
    cachedNoiseBuffer.sampleRate === ctx.sampleRate &&
    cachedNoiseBuffer.length === targetLength
  ) {
    return cachedNoiseBuffer;
  }

  const buffer = ctx.createBuffer(1, targetLength, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < targetLength; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

/**
 * Synthesizes a 380ms realistic luxury perfume atomizer mist burst ("pssshhh")
 * via native Web Audio API. Resumes AudioContext synchronously inside user click
 * and fails silently when blocked or unavailable.
 */
export function playSpritzSound(muted = false): void {
  if (muted) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    // Trigger resume synchronously inside the click handler gesture
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const duration = 0.38;
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = getNoiseBuffer(ctx);

    // High-pass eliminates low rumble so spray sounds fine & pressurized
    const highPass = ctx.createBiquadFilter();
    highPass.type = "highpass";
    highPass.frequency.setValueAtTime(1950, now);
    highPass.Q.setValueAtTime(0.7, now);

    // Swept resonant air-hiss filter (2400Hz -> 6200Hz) emulates nozzle hiss
    const airSweep = ctx.createBiquadFilter();
    airSweep.type = "bandpass";
    airSweep.Q.setValueAtTime(0.95, now);
    airSweep.frequency.setValueAtTime(2400, now);
    airSweep.frequency.exponentialRampToValueAtTime(6200, now + duration);

    // Crisp 20ms attack + smooth exponential decay to silence
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(0.28, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    noiseSource.connect(highPass);
    highPass.connect(airSweep);
    airSweep.connect(gainNode);
    gainNode.connect(ctx.destination);

    noiseSource.onended = () => {
      try {
        noiseSource.disconnect();
        highPass.disconnect();
        airSweep.disconnect();
        gainNode.disconnect();
      } catch {
        // Ignore already-disconnected audio graph cleanup errors
      }
    };

    noiseSource.start(now);
    noiseSource.stop(now + duration + 0.01);
  } catch {
    // Fail silently if Web Audio API is blocked or unsupported
  }
}
