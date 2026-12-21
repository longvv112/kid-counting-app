import type { ReactElement } from 'react';
import { KeyboardSensor, PointerSensor, useDraggable } from '@dnd-kit/react';

// Phần kéo thả dùng chung cho các câu đố có thẻ số kéo được (Ghép số, Điền số còn thiếu).

// Mặc định, PointerSensor chỉ bắt đầu kéo sau khi giữ 250 ms (cảm ứng) hoặc 200 ms / 5 px
// (chuột), để trang vẫn cuộn được. Thẻ số có `touch-action: none` nên không cần chờ:
// trả về undefined nghĩa là bắt đầu kéo ngay khi nhấn hoặc chạm.
export const SENSORS = [
  PointerSensor.configure({ activationConstraints: () => undefined }),
  KeyboardSensor,
];

export interface CardData {
  value: number;
  [key: string]: unknown;
}

export function isCardData(v: unknown): v is CardData {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as CardData).value === 'number'
  );
}

/** Thẻ số kéo được. Thả ra ngoài ô nhận thì thẻ tự quay về chỗ cũ. */
export function NumberCard({ value }: { value: number }): ReactElement {
  const { ref, isDragging } = useDraggable<CardData>({
    id: `card-${value}`,
    data: { value },
  });
  return (
    <button
      ref={ref}
      type="button"
      className={isDragging ? 'match-card is-dragging' : 'match-card'}
      aria-label={`Số ${value}`}
    >
      {value}
    </button>
  );
}
