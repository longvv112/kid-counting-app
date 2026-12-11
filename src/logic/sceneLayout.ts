// Bố trí đồ vật trong tranh của Count_Quiz: khung vuông chia lưới SCENE_COLUMNS × SCENE_ROWS,
// mỗi đồ vật nằm trọn trong một ô riêng, nên không bao giờ chồng lên nhau.

export interface ScenePlacement {
  x: number; // mép trái của nút, % chiều rộng khung
  y: number; // mép trên của nút, % chiều cao khung
  size: number; // cạnh nút, % cạnh khung (khung vuông nên dùng cho cả rộng và cao)
  rotate: number; // độ nghiêng của hình (không nghiêng nút), độ
}

export const SCENE_COLUMNS = 4;
export const SCENE_ROWS = 4;

// Cạnh nút so với cạnh ô: từ MIN_SIZE đến MAX_SIZE. Phần ô còn thừa dùng để lệch ngẫu nhiên.
const MIN_SIZE = 0.68;
const MAX_SIZE = 0.8;
const MAX_ROTATE = 15;

/** Giá trị ngẫu nhiên trong [0, 1], an toàn với rng trả về NaN hoặc ngoài khoảng. */
function unit(rng: () => number): number {
  const r = rng();
  return Number.isFinite(r) ? Math.min(1, Math.max(0, r)) : 0.5;
}

function round(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Chọn `count` ô khác nhau (tối đa SCENE_COLUMNS × SCENE_ROWS) và đặt một đồ vật trong mỗi ô,
 * với kích thước, độ lệch và độ nghiêng ngẫu nhiên. Mỗi đồ vật gọi rng 5 lần.
 */
export function generateScenePlacements(
  count: number,
  rng: () => number = Math.random,
): ScenePlacement[] {
  const cells = SCENE_COLUMNS * SCENE_ROWS;
  const total = Number.isFinite(count) ? Math.min(cells, Math.max(0, Math.floor(count))) : 0;
  const free = Array.from({ length: cells }, (_, i) => i);
  const result: ScenePlacement[] = [];

  for (let k = 0; k < total; k++) {
    const pick = Math.min(free.length - 1, Math.floor(unit(rng) * free.length));
    const cell = free.splice(pick, 1)[0];
    const col = cell % SCENE_COLUMNS;
    const row = Math.floor(cell / SCENE_COLUMNS);

    const size = MIN_SIZE + (MAX_SIZE - MIN_SIZE) * unit(rng); // theo cạnh ô
    const slack = 1 - size;
    const left = col + slack * unit(rng); // theo đơn vị ô
    const top = row + slack * unit(rng);
    const rotate = (unit(rng) * 2 - 1) * MAX_ROTATE;

    result.push({
      x: round((left / SCENE_COLUMNS) * 100),
      y: round((top / SCENE_ROWS) * 100),
      size: round((size / SCENE_COLUMNS) * 100),
      rotate: round(rotate),
    });
  }
  return result;
}
