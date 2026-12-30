import { useCallback, useEffect, useReducer, useRef } from 'react';
import { chaseReducer, createChaseState } from './chaseLogic';
import type { ChaseState } from './chaseLogic';

export interface ChaseControls {
  /** Phụ huynh có bật trò này không. Tắt thì mọi sự kiện bị bỏ qua. */
  enabled: boolean;
  state: ChaseState;
  /** Bé chọn sai một lần. */
  wrong: () => void;
  /** Câu hiện tại đã xong (có thể gọi nhiều lần: chỉ tính một lần cho mỗi câu). */
  done: () => void;
  /** Sang câu khác (▶, bỏ qua, hoặc câu bị đổi). */
  next: () => void;
}

/**
 * Trạng thái trò "cô bé quàng khăn đỏ chạy trốn chó sói". Gọi trong App (trên <Routes>) nên
 * giữ nguyên khi bé đổi màn hình. Chỉ nằm trong bộ nhớ: tải lại trang thì chơi lại từ đầu.
 * `goal` là số câu đúng cần đạt phụ huynh chọn; đổi `goal` (hoặc bật/tắt trò) thì bắt đầu lượt mới.
 * Các hàm trả về có identity ổn định (đọc `enabled` qua ref).
 */
export function useChase(enabled: boolean, goal: number): ChaseControls {
  const [state, dispatch] = useReducer(chaseReducer, goal, createChaseState);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  // Đổi mức hoặc bật/tắt trò: xóa lượt đang chơi, bắt đầu lượt mới với độ dài tương ứng.
  useEffect(() => {
    dispatch({ type: 'restart', goal });
  }, [enabled, goal]);

  const wrong = useCallback((): void => {
    if (enabledRef.current) dispatch({ type: 'wrong' });
  }, []);
  const done = useCallback((): void => {
    if (enabledRef.current) dispatch({ type: 'done' });
  }, []);
  const next = useCallback((): void => {
    if (enabledRef.current) dispatch({ type: 'next' });
  }, []);

  return { enabled, state, wrong, done, next };
}
