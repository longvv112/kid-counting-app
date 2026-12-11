import { lazy } from "react";

// MatchQuiz kéo theo @dnd-kit (khoảng 100 kB), nên tách thành chunk riêng.
// loadMatchQuiz() được gọi khi máy rảnh sau màn đầu (useAnimationPreload) để chunk
// có sẵn trong cache khi câu "Ghép số" xuất hiện, kể cả khi offline.
let promise: Promise<typeof import("./MatchQuiz")> | null = null;

export function loadMatchQuiz(): Promise<typeof import("./MatchQuiz")> {
  if (!promise) {
    promise = import("./MatchQuiz").catch((err: unknown) => {
      // Cho phép thử lại ở lần gọi sau.
      promise = null;
      throw err;
    });
  }
  return promise;
}

export const LazyMatchQuiz = lazy(() => loadMatchQuiz().then((m) => ({ default: m.MatchQuiz })));
