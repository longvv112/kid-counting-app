import { isValidNumber, MIN_NUMBER } from './numberData';
import { ALL_QUIZ_TYPES, normalizeQuizTypes } from './quizTypes';
import type { QuizType } from './quizTypes';

export interface PersistedSettings {
  lastLearnNumber: number; // 1..10
  enabledQuizTypes: QuizType[]; // ít nhất 1 loại, theo thứ tự ALL_QUIZ_TYPES
  soundOn: boolean; // false: tắt toàn bộ âm thanh (hiệu ứng và giọng đọc)
}

export const SETTINGS_KEY = 'kids-counting-app:settings';

function defaultSettings(): PersistedSettings {
  return {
    lastLearnNumber: MIN_NUMBER,
    enabledQuizTypes: [...ALL_QUIZ_TYPES],
    soundOn: true,
  };
}

/**
 * Đọc và kiểm tra từng trường độc lập; trường thiếu hoặc không hợp lệ dùng mặc định.
 * Mọi lỗi (localStorage bị chặn, JSON hỏng) đều bị nuốt.
 */
export function readSettings(): PersistedSettings {
  const result = defaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return result;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return result;
    }
    const obj = parsed as Record<string, unknown>;
    if (
      typeof obj.lastLearnNumber === 'number' &&
      isValidNumber(obj.lastLearnNumber)
    ) {
      result.lastLearnNumber = obj.lastLearnNumber;
    }
    result.enabledQuizTypes = normalizeQuizTypes(obj.enabledQuizTypes);
    if (typeof obj.soundOn === 'boolean') result.soundOn = obj.soundOn;
  } catch {
    // localStorage bị chặn hoặc JSON hỏng: dùng mặc định.
  }
  return result;
}

/**
 * Đọc, gộp patch, ghi lại (read-modify-write), nên ghi một trường không làm mất trường kia.
 * Trả về false nếu không ghi được; không throw.
 */
export function updateSettings(patch: Partial<PersistedSettings>): boolean {
  try {
    const merged: PersistedSettings = { ...readSettings() };
    if (
      patch.lastLearnNumber !== undefined &&
      isValidNumber(patch.lastLearnNumber)
    ) {
      merged.lastLearnNumber = patch.lastLearnNumber;
    }
    if (patch.enabledQuizTypes !== undefined) {
      merged.enabledQuizTypes = normalizeQuizTypes(patch.enabledQuizTypes);
    }
    if (typeof patch.soundOn === 'boolean') merged.soundOn = patch.soundOn;
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
    return true;
  } catch {
    return false;
  }
}
