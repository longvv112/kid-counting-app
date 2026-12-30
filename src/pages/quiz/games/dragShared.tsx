import type { CSSProperties, ReactElement } from 'react';
import { PointerActivationConstraints } from '@dnd-kit/dom';
import { KeyboardSensor, PointerSensor, useDraggable } from '@dnd-kit/react';
import './dragShared.css';

// Phần kéo thả dùng chung cho các câu đố có thẻ số kéo được (Ghép số, Điền số còn thiếu,
// Chia kẹo).

// Mặc định, PointerSensor chỉ bắt đầu kéo sau khi giữ 250 ms (cảm ứng) hoặc 200 ms / 5 px
// (chuột), để trang vẫn cuộn được. Thẻ có `touch-action: none` nên không cần chờ giữ: bắt đầu
// kéo ngay khi con trỏ hoặc ngón tay di chuyển DRAG_START_PX. Không bắt đầu kéo ngay trong
// sự kiện pointerdown (không có điều kiện nào): trên Firefox cách đó làm cú kéo bị huỷ.
const DRAG_START_PX = 3;

export const SENSORS = [
  PointerSensor.configure({
    activationConstraints: () => [
      new PointerActivationConstraints.Distance({ value: DRAG_START_PX }),
    ],
  }),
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

/**
 * Thẻ số kéo được. Thả ra ngoài ô nhận thì thẻ tự quay về chỗ cũ.
 * `sized`: ô vuông và cỡ chữ to dần theo giá trị (Điền số còn thiếu).
 */
export function NumberCard({
  value,
  sized = false,
}: {
  value: number;
  sized?: boolean;
}): ReactElement {
  const { ref, isDragging } = useDraggable<CardData>({
    id: `card-${value}`,
    data: { value },
  });
  const className = [
    'match-card',
    sized ? 'match-card--sized' : '',
    isDragging ? 'is-dragging' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      ref={ref}
      type="button"
      className={className}
      style={sized ? ({ '--n': value } as CSSProperties) : undefined}
      aria-label={`Số ${value}`}
    >
      {value}
    </button>
  );
}
