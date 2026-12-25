import { useCallback, useState } from 'react';
import { ALL_QUIZ_TYPES } from '../../shared/logic/quizTypes';
import type { QuizType } from '../../shared/logic/quizTypes';

export interface ScoreCount {
  correct: number;
  wrong: number;
}

export interface QuizScore {
  /** Số lần đúng/sai của từng loại câu đố. */
  byType: Record<QuizType, ScoreCount>;
  /** Tổng của mọi loại. */
  total: ScoreCount;
  /** Ghi một lần chọn đúng hoặc sai ở loại câu `type`. */
  record: (type: QuizType, isCorrect: boolean) => void;
  /** Đưa mọi số về 0. */
  reset: () => void;
}

function emptyScores(): Record<QuizType, ScoreCount> {
  return Object.fromEntries(
    ALL_QUIZ_TYPES.map((t) => [t, { correct: 0, wrong: 0 }])
  ) as Record<QuizType, ScoreCount>;
}

/**
 * Bộ đếm đúng/sai theo từng loại câu đố, dành cho phụ huynh xem ở Parent_Screen.
 * Gọi trong App (trên <Routes>) nên giữ nguyên khi đổi màn hình hoặc đổi route;
 * chỉ nằm trong bộ nhớ, tải lại trang thì về 0.
 */
export function useQuizScore(): QuizScore {
  const [byType, setByType] = useState(emptyScores);

  const record = useCallback((type: QuizType, isCorrect: boolean): void => {
    setByType((prev) => {
      const current = prev[type] ?? { correct: 0, wrong: 0 };
      const next = isCorrect
        ? { ...current, correct: current.correct + 1 }
        : { ...current, wrong: current.wrong + 1 };
      return { ...prev, [type]: next };
    });
  }, []);

  const reset = useCallback((): void => {
    setByType(emptyScores());
  }, []);

  const total = Object.values(byType).reduce<ScoreCount>(
    (sum, s) => ({
      correct: sum.correct + s.correct,
      wrong: sum.wrong + s.wrong,
    }),
    { correct: 0, wrong: 0 }
  );

  return { byType, total, record, reset };
}
