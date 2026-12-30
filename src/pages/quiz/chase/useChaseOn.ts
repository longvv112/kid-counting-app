import { useCallback, useState } from 'react';
import {
  readSettings,
  updateSettings,
} from '../../../shared/logic/settingsStorage';

/** Bật/tắt trò "cô bé quàng khăn đỏ chạy trốn chó sói", lưu qua settingsStorage. */
export function useChaseOn(): [boolean, (next: boolean) => void] {
  const [chaseOn, setChaseOnState] = useState<boolean>(
    () => readSettings().chaseOn
  );
  const setChaseOn = useCallback((next: boolean) => {
    setChaseOnState(next);
    updateSettings({ chaseOn: next });
  }, []);
  return [chaseOn, setChaseOn];
}
