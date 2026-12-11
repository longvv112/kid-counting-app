// Plays the recorded Vietnamese audio in src/speech: number readings (1.mp3 .. 10.mp3),
// compare prompts (compare-more/less.mp3), count prompts (count-<emojiId>.mp3)
// and the match instruction (match-prompt.mp3).
// Never throws; playback results are reported through the Promise returned by speak().
//
// Number readings are also decoded ahead of time into AudioBuffers (preloadNumberAudio)
// and played through the shared Web Audio context, which starts almost instantly.
// Until a buffer is ready, or when the context is not running, playback falls back
// to an HTMLAudioElement as before.

import { MAX_NUMBER, MIN_NUMBER, isValidNumber } from './numberData';
import { getRunningAudioContext } from './soundService';

// Vite bundles the files and gives us their URLs, so playback works offline.
const AUDIO_URLS = import.meta.glob('../speech/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function getAudioUrl(n: number): string | null {
  const key = Object.keys(AUDIO_URLS).find((path) =>
    path.endsWith(`/${n}.mp3`)
  );
  return key ? AUDIO_URLS[key] : null;
}

function getPromptUrl(direction: PromptDirection): string | null {
  const key = Object.keys(AUDIO_URLS).find((path) =>
    path.endsWith(`/compare-${direction}.mp3`)
  );
  return key ? AUDIO_URLS[key] : null;
}

export type SpeakOutcome = 'played' | 'blocked' | 'failed' | 'cancelled';

let current: HTMLAudioElement | null = null;
let currentSource: AudioBufferSourceNode | null = null;

// Number readings decoded ahead of time, keyed by number (1..10).
const numberBuffers = new Map<number, AudioBuffer>();
let numberPreload: Promise<void> | null = null;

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

/**
 * Downloads and decodes the 10 number readings in the background (same origin only),
 * so later presses play without delay and work offline. Safe to call many times;
 * runs once. Never rejects; a number that fails keeps the HTMLAudioElement fallback.
 * Decoding uses an OfflineAudioContext, so it does not need a user gesture.
 */
export function preloadNumberAudio(): Promise<void> {
  if (numberPreload) return numberPreload;
  numberPreload = (async () => {
    try {
      const Offline = getOfflineCtor();
      if (!Offline || typeof fetch !== 'function') return;
      const decoder = new Offline(1, 1, 44100);
      for (let n = MIN_NUMBER; n <= MAX_NUMBER; n++) {
        const url = getAudioUrl(n);
        if (!url) continue;
        try {
          const response = await fetch(url);
          if (!response.ok) continue;
          const data = await response.arrayBuffer();
          numberBuffers.set(n, await decoder.decodeAudioData(data));
        } catch {
          // Keep the fallback for this number.
        }
      }
    } catch {
      // Web Audio unavailable: every number keeps the fallback.
    }
  })();
  return numberPreload;
}

/** Plays a decoded buffer; "played" once started. Any error falls back to `fallbackUrl`. */
function playBuffer(
  ctx: AudioContext,
  buffer: AudioBuffer,
  fallbackUrl: string
): Promise<SpeakOutcome> {
  try {
    cancelSpeech();
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(ctx.destination);
    node.onended = () => {
      try {
        node.disconnect();
      } catch {
        /* ignore */
      }
      if (currentSource === node) currentSource = null;
    };
    currentSource = node;
    node.start();
    return Promise.resolve('played');
  } catch {
    currentSource = null;
    return playUrl(fallbackUrl);
  }
}

export function isSpeechSupported(): boolean {
  return typeof Audio !== 'undefined';
}

/**
 * Stops any reading in progress, then plays the recording for `n` (1..10).
 * Never rejects and settles exactly once with:
 * - "played": play() resolved.
 * - "blocked": the browser refused autoplay (NotAllowedError).
 * - "cancelled": replaced/stopped (cancelSpeech(), newer speak()) or AbortError,
 *   including an audio `error` event from an audio that was already replaced.
 * - "failed": unsupported, no file for `n`, constructor threw, audio `error`
 *   event from the current audio, or any other play() rejection.
 * Errors are told apart by DOMException.name, never by message.
 */
export function speak(n: number): Promise<SpeakOutcome> {
  if (!isSpeechSupported() || !isValidNumber(n))
    return Promise.resolve('failed');
  const url = getAudioUrl(n);
  if (!url) return Promise.resolve('failed');
  const buffer = numberBuffers.get(n);
  const ctx = buffer ? getRunningAudioContext() : null;
  if (buffer && ctx) return playBuffer(ctx, buffer, url);
  return playUrl(url);
}

export type PromptDirection = 'more' | 'less';

/**
 * Stops any reading in progress, then plays the question prompt
 * (compare-more.mp3 or compare-less.mp3). Same outcomes as speak().
 */
export function speakPrompt(direction: PromptDirection): Promise<SpeakOutcome> {
  if (!isSpeechSupported()) return Promise.resolve('failed');
  const url = getPromptUrl(direction);
  if (!url) return Promise.resolve('failed');
  return playUrl(url);
}

function getCountPromptUrl(emojiId: string): string | null {
  const key = Object.keys(AUDIO_URLS).find((path) =>
    path.endsWith(`/count-${emojiId}.mp3`)
  );
  return key ? AUDIO_URLS[key] : null;
}

/**
 * Stops any reading in progress, then plays the Count_Quiz question for an emoji type
 * (count-<emojiId>.mp3, e.g. "Có bao nhiêu quả táo?"). Same outcomes as speak();
 * a missing file resolves "failed" without playing anything.
 */
export function speakCountPrompt(emojiId: string): Promise<SpeakOutcome> {
  if (!isSpeechSupported()) return Promise.resolve('failed');
  const url = getCountPromptUrl(emojiId);
  if (!url) return Promise.resolve('failed');
  return playUrl(url);
}

/**
 * Stops any reading in progress, then plays the Match_Quiz instruction (match-prompt.mp3).
 * Same outcomes as speak(); a missing file resolves "failed" without playing anything.
 */
export function speakMatchPrompt(): Promise<SpeakOutcome> {
  if (!isSpeechSupported()) return Promise.resolve('failed');
  const key = Object.keys(AUDIO_URLS).find((path) =>
    path.endsWith('/match-prompt.mp3')
  );
  if (!key) return Promise.resolve('failed');
  return playUrl(AUDIO_URLS[key]);
}

function playUrl(url: string): Promise<SpeakOutcome> {
  return new Promise<SpeakOutcome>((resolve) => {
    let settled = false;
    const settle = (outcome: SpeakOutcome): void => {
      if (settled) return;
      settled = true;
      resolve(outcome);
    };
    try {
      cancelSpeech();
      const audio = new Audio(url);
      current = audio;
      audio.addEventListener('ended', () => {
        if (current === audio) current = null;
      });
      audio.addEventListener('error', () =>
        settle(current !== audio ? 'cancelled' : 'failed')
      );
      audio.play().then(
        () => settle('played'),
        (err: unknown) => {
          const name = err instanceof DOMException ? err.name : '';
          if (current !== audio || name === 'AbortError') settle('cancelled');
          else if (name === 'NotAllowedError') settle('blocked');
          else settle('failed');
        }
      );
    } catch {
      settle('failed');
    }
  });
}

export function cancelSpeech(): void {
  const source = currentSource;
  currentSource = null;
  if (source) {
    try {
      source.stop();
      source.disconnect();
    } catch {
      /* ignore */
    }
  }
  const audio = current;
  current = null;
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
  } catch {
    /* ignore */
  }
}
