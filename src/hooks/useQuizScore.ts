import { useCallback, useState } from 'react';

export interface QuizScore {
  correct: number;
  wrong: number;
  /** Ghi một lần chọn đúng hoặc sai. */
  record: (isCorrect: boolean) => void;
  /** Đưa cả hai số về 0. */
  reset: () => void;
}

/**
 * Bộ đếm đúng/sai của mọi câu đố, dành cho phụ huynh xem ở Parent_Screen.
 * Gọi trong App (trên <Routes>) nên giữ nguyên khi đổi màn hình hoặc đổi route;
 * chỉ nằm trong bộ nhớ, tải lại trang thì về 0.
 */
export function useQuizScore(): QuizScore {
  const [score, setScore] = useState({ correct: 0, wrong: 0 });
  const record = useCallback((isCorrect: boolean): void => {
    setScore((prev) =>
      isCorrect
        ? { ...prev, correct: prev.correct + 1 }
        : { ...prev, wrong: prev.wrong + 1 }
    );
  }, []);
  const reset = useCallback((): void => {
    setScore({ correct: 0, wrong: 0 });
  }, []);
  return { correct: score.correct, wrong: score.wrong, record, reset };
}
