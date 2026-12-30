import { useCallback, useState } from 'react';
import {
  readSettings,
  updateSettings,
} from '../../shared/logic/settingsStorage';
import { normalizeQuizTypes } from '../../shared/logic/quizTypes';
import type { QuizType } from '../../shared/logic/quizTypes';

/**
 * Đọc/ghi Enabled_Quiz_Types qua settingsStorage.
 * State trong bộ nhớ đổi trước, nên khi localStorage lỗi phiên hiện tại vẫn đúng.
 */
export function useEnabledQuizTypes(): [
  QuizType[],
  (next: QuizType[]) => void
] {
  const [types, setTypesState] = useState<QuizType[]>(
    () => readSettings().enabledQuizTypes
  );
  const setTypes = useCallback((next: QuizType[]) => {
    const normalized = normalizeQuizTypes(next);
    setTypesState(normalized);
    updateSettings({ enabledQuizTypes: normalized });
  }, []);
  return [types, setTypes];
}
