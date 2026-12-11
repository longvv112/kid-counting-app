// Wrapper around the Web Audio API for short synthesized sound effects.
// Never throws and makes no network requests.

export type SoundEffect = "press" | "correct" | "incorrect";

interface ToneStep {
  freq: number; // Hz
  start: number; // seconds from the moment of playback
  duration: number; // seconds
  type: OscillatorType;
  gain: number; // 0..1, before master gain
}

const MASTER_GAIN = 0.3;
const ATTACK_SECONDS = 0.01;
const END_GAIN = 0.0001; // exponential ramps cannot reach 0

// Total durations: press 0.15 s (<= 500 ms), correct 0.70 s (<= 2 s), incorrect 0.45 s (<= 1 s).
const EFFECTS: Record<SoundEffect, readonly ToneStep[]> = {
  press: [{ freq: 659, start: 0, duration: 0.15, type: "sine", gain: 0.8 }],
  correct: [
    { freq: 523, start: 0, duration: 0.25, type: "triangle", gain: 0.8 },
    { freq: 659, start: 0.15, duration: 0.25, type: "triangle", gain: 0.8 },
    { freq: 784, start: 0.3, duration: 0.25, type: "triangle", gain: 0.8 },
    { freq: 1047, start: 0.45, duration: 0.25, type: "triangle", gain: 0.8 },
  ],
  incorrect: [
    { freq: 349, start: 0, duration: 0.25, type: "sine", gain: 0.4 },
    { freq: 294, start: 0.2, duration: 0.25, type: "sine", gain: 0.4 },
  ],
};

type AudioContextCtor = new () => AudioContext;

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let unlocked = false;

function getAudioContextCtor(): AudioContextCtor | null {
  try {
    if (typeof window === "undefined") return null;
    const w = window as unknown as {
      AudioContext?: AudioContextCtor;
      webkitAudioContext?: AudioContextCtor;
    };
    return w.AudioContext ?? w.webkitAudioContext ?? null;
  } catch {
    return null;
  }
}

function tryResume(ctx: AudioContext): void {
  try {
    if (ctx.state === "suspended") {
      const result = ctx.resume();
      if (result && typeof result.catch === "function") {
        result.catch(() => undefined);
      }
    }
  } catch {
    // ignore
  }
}

export function unlockAudio(): void {
  try {
    if (!audioContext) {
      const Ctor = getAudioContextCtor();
      if (!Ctor) return;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = MASTER_GAIN;
      master.connect(ctx.destination);
      audioContext = ctx;
      masterGain = master;
    }
    tryResume(audioContext);
    unlocked = true;
  } catch {
    // Web Audio unavailable or failed; playEffect will return false.
  }
}

export function isAudioUnlocked(): boolean {
  return unlocked;
}

/**
 * AudioContext dùng chung (cho speechService phát giọng đọc đã giải mã sẵn).
 * Chỉ trả về khi đã mở khoá và đang ở trạng thái "running"; ngược lại trả null.
 */
export function getRunningAudioContext(): AudioContext | null {
  try {
    if (!unlocked || !audioContext) return null;
    tryResume(audioContext);
    return audioContext.state === "running" ? audioContext : null;
  } catch {
    return null;
  }
}

function scheduleStep(ctx: AudioContext, master: GainNode, step: ToneStep): void {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  const t0 = ctx.currentTime + step.start;
  const tEnd = t0 + step.duration;

  osc.type = step.type;
  osc.frequency.setValueAtTime(step.freq, t0);

  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(step.gain, t0 + ATTACK_SECONDS);
  env.gain.exponentialRampToValueAtTime(END_GAIN, tEnd);

  osc.connect(env);
  env.connect(master);

  osc.onended = () => {
    try {
      osc.disconnect();
      env.disconnect();
    } catch {
      // ignore
    }
  };

  osc.start(t0);
  osc.stop(tEnd + 0.02);
}

export function playEffect(effect: SoundEffect): boolean {
  try {
    if (!unlocked || !audioContext || !masterGain) return false;
    const steps = EFFECTS[effect];
    if (!steps) return false;
    tryResume(audioContext);
    for (const step of steps) {
      scheduleStep(audioContext, masterGain, step);
    }
    return true;
  } catch {
    return false;
  }
}
