import { useCallback, useState } from 'react';
import { normalizeChaseGoal } from '../../../shared/logic/chaseGoals';
import {
  readSettings,
  updateSettings,
} from '../../../shared/logic/settingsStorage';

/** Số câu đúng cần đạt mỗi lượt của trò cô bé quàng khăn đỏ, lưu qua settingsStorage. */
export function useChaseGoal(): [number, (next: number) => void] {
  const [goal, setGoalState] = useState<number>(() => readSettings().chaseGoal);
  const setGoal = useCallback((next: number) => {
    const normalized = normalizeChaseGoal(next);
    setGoalState(normalized);
    updateSettings({ chaseGoal: normalized });
  }, []);
  return [goal, setGoal];
}
