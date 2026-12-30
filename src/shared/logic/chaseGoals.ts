// Các mức "số câu đúng cần đạt mỗi lượt" mà phụ huynh chọn ở màn Cài đặt cho trò cô bé quàng khăn
// đỏ (pages/quiz/chase). Nằm ở shared để settingsStorage kiểm tra giá trị đã lưu.

/** Bé cần trả lời đúng ngay lần đầu chừng này câu để cô bé về nhà (câu sai làm lượt chơi dài thêm). */
export const CHASE_GOALS = [6, 10, 20, 30, 40] as const;

export const DEFAULT_CHASE_GOAL = 10;

/** Giá trị đã lưu không hợp lệ thì dùng mặc định. */
export function normalizeChaseGoal(v: unknown): number {
  return typeof v === 'number' && (CHASE_GOALS as readonly number[]).includes(v)
    ? v
    : DEFAULT_CHASE_GOAL;
}

/**
 * Ước tính số phút của một lượt chơi ở mức `goal`: bé đúng ngay lần đầu khoảng 75% nên thực tế làm
 * khoảng 1,14 × goal câu, mỗi câu khoảng 26 giây (gồm cả thời gian của các lần sai). Mức 6, 10,
 * 20, 30, 40 câu cho 3, 5, 10, 15, 20 phút.
 */
export function chaseEstimateMinutes(goal: number): number {
  return Math.round(goal * 0.5);
}
