import { useCallback, useState } from 'react';
import { readSettings, updateSettings } from '../logic/settingsStorage';
import { setMuted } from '../logic/soundService';

/**
 * Bật/tắt toàn bộ âm thanh (hiệu ứng và giọng đọc), lưu qua settingsStorage.
 * Cờ tắt tiếng được đặt ngay khi đọc cài đặt (trong lần render đầu của App), trước khi effect
 * của màn hình con kịp đọc câu hỏi. Gọi một lần trong App.
 */
export function useSoundOn(): [boolean, (next: boolean) => void] {
  const [soundOn, setSoundOnState] = useState<boolean>(() => {
    const on = readSettings().soundOn;
    setMuted(!on);
    return on;
  });
  const setSoundOn = useCallback((next: boolean) => {
    setMuted(!next);
    setSoundOnState(next);
    updateSettings({ soundOn: next });
  }, []);
  return [soundOn, setSoundOn];
}
