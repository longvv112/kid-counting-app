export const MIN_NUMBER = 1;
export const MAX_NUMBER = 10;

/** true chỉ với số nguyên trong 1..10. */
export function isValidNumber(n: number): boolean {
  return Number.isInteger(n) && n >= MIN_NUMBER && n <= MAX_NUMBER;
}

/** Giữ số trong 1..10. Số thập phân được làm tròn; NaN trả về MIN_NUMBER. */
export function clampNumber(n: number): number {
  if (typeof n !== "number" || Number.isNaN(n)) return MIN_NUMBER;
  return Math.min(MAX_NUMBER, Math.max(MIN_NUMBER, Math.round(n)));
}
