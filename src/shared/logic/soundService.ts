// Wrapper around the Web Audio API for short sound effects.
// "press", "step" and "correct" are always synthesized. "incorrect" plays the recording
// src/speech/incorrect.mp3 once it is decoded (preloadEffectAudio); until then, or if the file
// is missing or fails to decode, it falls back to the synthesized tones.
// Never throws and makes no network requests (the recording is bundled, same origin).

// "step" là hiệu ứng chọn đúng giữa chừng (câu chưa xong): luôn tạo bằng code, ngắn hơn "correct".
// "caught" là tiếng chó sói bắt được cô bé (hết lượt chơi): gầm trầm, vồ hai lần, rồi buồn.
// "home" là tiếng cô bé về tới nhà bà (hết lượt chơi, bé nghỉ ngơi): bốn nốt đi lên, êm và vui.
export type SoundEffect =
  | 'press'
  | 'step'
  | 'correct'
  | 'incorrect'
  | 'caught'
  | 'home';

// Vite bundles the files and gives us their URLs, so playback works offline.
const AUDIO_URLS = import.meta.glob('../../assets/speech/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Hiệu ứng có file ghi âm riêng trong src/speech (<tên>.mp3). */
const RECORDED_EFFECTS: readonly SoundEffect[] = ['incorrect'];

interface ToneStep {
  freq: number; // Hz
  endFreq?: number; // Hz; nếu có thì tần số trượt (theo hàm mũ) từ freq tới endFreq trong duration
  start: number; // seconds from the moment of playback
  duration: number; // seconds
  type: OscillatorType;
  gain: number; // 0..1, before master gain
}

const MASTER_GAIN = 0.3;
const ATTACK_SECONDS = 0.01;
const END_GAIN = 0.0001; // exponential ramps cannot reach 0

// Total durations: press 0.15 s (<= 500 ms), step 0.30 s (<= 500 ms), correct 0.70 s (<= 2 s),
// incorrect 0.45 s (<= 1 s).
const EFFECTS: Record<SoundEffect, readonly ToneStep[]> = {
  press: [{ freq: 659, start: 0, duration: 0.15, type: 'sine', gain: 0.8 }],
  step: [
    { freq: 784, start: 0, duration: 0.15, type: 'triangle', gain: 0.8 },
    { freq: 1047, start: 0.1, duration: 0.2, type: 'triangle', gain: 0.8 },
  ],
  correct: [
    { freq: 523, start: 0, duration: 0.25, type: 'triangle', gain: 0.8 },
    { freq: 659, start: 0.15, duration: 0.25, type: 'triangle', gain: 0.8 },
    { freq: 784, start: 0.3, duration: 0.25, type: 'triangle', gain: 0.8 },
    { freq: 1047, start: 0.45, duration: 0.25, type: 'triangle', gain: 0.8 },
  ],
  incorrect: [
    { freq: 349, start: 0, duration: 0.25, type: 'sine', gain: 0.4 },
    { freq: 294, start: 0.2, duration: 0.25, type: 'sine', gain: 0.4 },
  ],
  home: [
    { freq: 523, start: 0, duration: 0.3, type: 'triangle', gain: 0.7 },
    { freq: 659, start: 0.2, duration: 0.3, type: 'triangle', gain: 0.7 },
    { freq: 784, start: 0.4, duration: 0.3, type: 'triangle', gain: 0.7 },
    { freq: 1047, start: 0.6, duration: 0.8, type: 'triangle', gain: 0.7 },
    { freq: 523, start: 0.6, duration: 0.8, type: 'sine', gain: 0.35 },
  ],
  // Khớp với hoạt ảnh CaughtOverlay: sói chạy tới trong 0,9 s (gầm), vồ ở 0,9 s và 1,1 s,
  // rồi trượt xuống buồn bã ở 1,45 s. Tổng khoảng 2 s.
  caught: [
    {
      freq: 220,
      endFreq: 70,
      start: 0,
      duration: 0.85,
      type: 'sawtooth',
      gain: 0.5,
    },
    {
      freq: 110,
      endFreq: 55,
      start: 0,
      duration: 0.85,
      type: 'square',
      gain: 0.25,
    },
    {
      freq: 130,
      endFreq: 70,
      start: 0.9,
      duration: 0.14,
      type: 'square',
      gain: 0.55,
    },
    {
      freq: 120,
      endFreq: 60,
      start: 1.1,
      duration: 0.14,
      type: 'square',
      gain: 0.55,
    },
    {
      freq: 440,
      endFreq: 165,
      start: 1.45,
      duration: 0.55,
      type: 'triangle',
      gain: 0.4,
    },
  ],
};

type AudioContextCtor = new () => AudioContext;

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let unlocked = false;

// Tắt tiếng (phụ huynh chọn): không phát hiệu ứng lẫn giọng đọc (speechService cũng kiểm tra cờ này).
let muted = false;
const muteListeners = new Set<() => void>();

export function isMuted(): boolean {
  return muted;
}

/** Bật/tắt toàn bộ âm thanh. Khi tắt, dừng ngay âm đang phát. */
export function setMuted(next: boolean): void {
  if (muted === next) return;
  muted = next;
  if (next) {
    stopRecording();
    for (const listener of muteListeners) listener();
  }
}

/** speechService đăng ký để dừng giọng đọc đang phát khi tắt tiếng. */
export function onMute(listener: () => void): void {
  muteListeners.add(listener);
}

function getAudioContextCtor(): AudioContextCtor | null {
  try {
    if (typeof window === 'undefined') return null;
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
    if (ctx.state === 'suspended') {
      const result = ctx.resume();
      if (result && typeof result.catch === 'function') {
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

/**
 * AudioContext dùng chung (cho speechService phát giọng đọc đã giải mã sẵn).
 * Chỉ trả về khi đã mở khoá và đang ở trạng thái "running"; ngược lại trả null.
 */
export function getRunningAudioContext(): AudioContext | null {
  try {
    if (!unlocked || !audioContext) return null;
    tryResume(audioContext);
    return audioContext.state === 'running' ? audioContext : null;
  } catch {
    return null;
  }
}

function scheduleStep(
  ctx: AudioContext,
  master: GainNode,
  step: ToneStep
): void {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  const t0 = ctx.currentTime + step.start;
  const tEnd = t0 + step.duration;

  osc.type = step.type;
  osc.frequency.setValueAtTime(step.freq, t0);
  if (step.endFreq !== undefined)
    osc.frequency.exponentialRampToValueAtTime(step.endFreq, tEnd);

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

// Recordings decoded ahead of time, keyed by effect.
const effectBuffers = new Map<SoundEffect, AudioBuffer>();
let effectPreload: Promise<void> | null = null;
let currentRecording: AudioBufferSourceNode | null = null;

type OfflineCtor = new (
  channels: number,
  length: number,
  sampleRate: number
) => OfflineAudioContext;

function getOfflineCtor(): OfflineCtor | null {
  const w = window as unknown as {
    OfflineAudioContext?: OfflineCtor;
    webkitOfflineAudioContext?: OfflineCtor;
  };
  return w.OfflineAudioContext ?? w.webkitOfflineAudioContext ?? null;
}

function recordingUrl(effect: SoundEffect): string | null {
  const key = Object.keys(AUDIO_URLS).find((path) =>
    path.endsWith(`/${effect}.mp3`)
  );
  return key ? AUDIO_URLS[key] : null;
}

/**
 * Downloads and decodes the effect recordings (RECORDED_EFFECTS) in the background so they play
 * without delay and work offline. Safe to call many times; runs once. Never rejects;
 * an effect whose file is missing or fails keeps the synthesized fallback.
 * Decoding uses an OfflineAudioContext, so it does not need a user gesture.
 */
export function preloadEffectAudio(): Promise<void> {
  if (effectPreload) return effectPreload;
  effectPreload = (async () => {
    try {
      const Offline = getOfflineCtor();
      if (!Offline || typeof fetch !== 'function') return;
      const decoder = new Offline(1, 1, 44100);
      for (const effect of RECORDED_EFFECTS) {
        const url = recordingUrl(effect);
        if (!url) continue;
        try {
          const response = await fetch(url);
          if (!response.ok) continue;
          const data = await response.arrayBuffer();
          effectBuffers.set(effect, await decoder.decodeAudioData(data));
        } catch {
          // Keep the synthesized fallback for this effect.
        }
      }
    } catch {
      // Web Audio unavailable: every effect keeps the synthesized fallback.
    }
  })();
  return effectPreload;
}

/** Plays a decoded recording at full volume; a newer recording replaces the one still playing. */
function stopRecording(): void {
  if (!currentRecording) return;
  try {
    currentRecording.stop();
    currentRecording.disconnect();
  } catch {
    // ignore
  }
  currentRecording = null;
}

function playRecording(ctx: AudioContext, buffer: AudioBuffer): boolean {
  try {
    stopRecording();
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(ctx.destination);
    node.onended = () => {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
      if (currentRecording === node) currentRecording = null;
    };
    currentRecording = node;
    node.start();
    return true;
  } catch {
    currentRecording = null;
    return false;
  }
}

/** Thời lượng (ms) của hiệu ứng: file ghi âm nếu đã sẵn sàng, ngược lại là âm tạo bằng code. */
export function effectDurationMs(effect: SoundEffect): number {
  // Tắt tiếng: không có gì để chờ.
  if (muted) return 0;
  const buffer = effectBuffers.get(effect);
  if (buffer) return buffer.duration * 1000;
  const steps = EFFECTS[effect] ?? [];
  return Math.max(0, ...steps.map((s) => s.start + s.duration)) * 1000;
}

export function playEffect(effect: SoundEffect): boolean {
  try {
    if (muted || !unlocked || !audioContext || !masterGain) return false;
    const steps = EFFECTS[effect];
    if (!steps) return false;
    tryResume(audioContext);
    const recording = effectBuffers.get(effect);
    if (recording && playRecording(audioContext, recording)) return true;
    for (const step of steps) {
      scheduleStep(audioContext, masterGain, step);
    }
    return true;
  } catch {
    return false;
  }
}
