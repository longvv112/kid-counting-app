import { lazy } from 'react';

// Các câu đố kéo thả kéo theo @dnd-kit (khoảng 100 kB), nên tách thành chunk riêng.
// loadMatchQuiz(), loadMissingQuiz() và loadShareQuiz() được gọi khi máy rảnh sau màn đầu
// (useAnimationPreload) để chunk có sẵn trong cache khi câu hỏi xuất hiện, kể cả khi offline.
let matchPromise: Promise<typeof import('./MatchQuiz')> | null = null;
let missingPromise: Promise<typeof import('./MissingNumberQuiz')> | null = null;
let sharePromise: Promise<typeof import('./ShareQuiz')> | null = null;

export function loadMatchQuiz(): Promise<typeof import('./MatchQuiz')> {
  if (!matchPromise) {
    matchPromise = import('./MatchQuiz').catch((err: unknown) => {
      // Cho phép thử lại ở lần gọi sau.
      matchPromise = null;
      throw err;
    });
  }
  return matchPromise;
}

export function loadMissingQuiz(): Promise<
  typeof import('./MissingNumberQuiz')
> {
  if (!missingPromise) {
    missingPromise = import('./MissingNumberQuiz').catch((err: unknown) => {
      missingPromise = null;
      throw err;
    });
  }
  return missingPromise;
}

export function loadShareQuiz(): Promise<typeof import('./ShareQuiz')> {
  if (!sharePromise) {
    sharePromise = import('./ShareQuiz').catch((err: unknown) => {
      sharePromise = null;
      throw err;
    });
  }
  return sharePromise;
}

export const LazyMatchQuiz = lazy(() =>
  loadMatchQuiz().then((m) => ({ default: m.MatchQuiz }))
);

export const LazyShareQuiz = lazy(() =>
  loadShareQuiz().then((m) => ({ default: m.ShareQuiz }))
);

export const LazyMissingQuiz = lazy(() =>
  loadMissingQuiz().then((m) => ({ default: m.MissingNumberQuiz }))
);
