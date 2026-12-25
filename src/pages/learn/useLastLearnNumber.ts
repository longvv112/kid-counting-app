import { useCallback, useState } from 'react';
import {
  readSettings,
  updateSettings,
} from '../../shared/logic/settingsStorage';

/** Đọc/ghi số học cuối cùng qua settingsStorage; an toàn khi localStorage lỗi. */
export function useLastLearnNumber(): [number, (n: number) => void] {
  const [number, setNumberState] = useState<number>(
    () => readSettings().lastLearnNumber
  );
  const setNumber = useCallback((n: number) => {
    setNumberState(n);
    updateSettings({ lastLearnNumber: n });
  }, []);
  return [number, setNumber];
}
