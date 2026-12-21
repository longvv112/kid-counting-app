import { useEffect } from 'react';
import { preloadAnimations } from '../logic/emojiAnimations';
import { preloadStillImages } from '../logic/emojiSets';
import { preloadNumberAudio } from '../logic/speechService';
import { loadMatchQuiz, loadMissingQuiz } from '../components/matchQuizLoader';

function whenIdle(task: () => void, fallbackDelay: number): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(task, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(task, fallbackDelay);
  return () => window.clearTimeout(id);
}

/**
 * Sau khi App hiển thị màn hình đầu tiên, tải ngầm:
 * - mọi ảnh tĩnh emoji, 10 file đọc số (giải mã sẵn) và chunk các câu kéo thả;
 * - Lottie_Player và mọi Emoji_Animation.
 */
export function useAnimationPreload(): void {
  useEffect(
    () =>
      whenIdle(() => {
        preloadStillImages();
        void preloadNumberAudio();
        // Lỗi tải thì React.lazy sẽ thử lại khi câu "Ghép số" xuất hiện.
        loadMatchQuiz().catch(() => undefined);
        loadMissingQuiz().catch(() => undefined);
      }, 200),
    []
  );

  useEffect(() => whenIdle(() => void preloadAnimations(), 500), []);
}
