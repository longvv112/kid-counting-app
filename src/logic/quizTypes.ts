export type QuizType =
  | 'count'
  | 'listen'
  | 'match'
  | 'missing'
  | 'balloon'
  | 'memory'
  | 'share';

/** Mọi loại câu đố, theo thứ tự chuẩn (thứ tự hiển thị và thứ tự lưu). */
export const ALL_QUIZ_TYPES: readonly QuizType[] = [
  'count',
  'listen',
  'match',
  'missing',
  'balloon',
  'memory',
  'share',
];

export function isQuizType(v: unknown): v is QuizType {
  return (
    typeof v === 'string' && (ALL_QUIZ_TYPES as readonly string[]).includes(v)
  );
}

/**
 * Chuẩn hoá danh sách loại câu đố (ví dụ dữ liệu đọc từ localStorage):
 * giữ id hợp lệ, bỏ trùng, sắp theo thứ tự ALL_QUIZ_TYPES.
 * Không phải mảng hoặc không còn id hợp lệ nào thì trả về mọi loại.
 */
export function normalizeQuizTypes(v: unknown): QuizType[] {
  if (!Array.isArray(v)) return [...ALL_QUIZ_TYPES];
  const valid = ALL_QUIZ_TYPES.filter((t) => v.includes(t));
  return valid.length > 0 ? valid : [...ALL_QUIZ_TYPES];
}
