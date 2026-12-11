import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, ReactElement } from 'react';
import type { EmojiType } from '../logic/emojiSets';
import type { ScenePlacement } from '../logic/sceneLayout';
import { EmojiFigure, canAnimate } from './EmojiFigure';

export interface CountingObjectsProps {
  count: number;
  emoji: EmojiType;
  /**
   * Gọi khi trẻ nhấn một đối tượng. `order` là thứ tự đếm (1-based) của đối tượng
   * đó: đối tượng nhấn đầu tiên là 1, tiếp theo là 2... Nhấn lại đối tượng đã chọn
   * trả về đúng thứ tự cũ của nó.
   */
  onPress?: (index: number, order: number) => void;
  /**
   * Khi là true (kể cả lúc mount), mọi đối tượng phát Emoji_Animation một lần.
   * Learn_Screen dùng khi đổi số; Count_Quiz dùng khi trả lời đúng.
   */
  celebrate?: boolean;
  /**
   * Count_Quiz: vị trí của từng đối tượng trong tranh (xem logic/sceneLayout.ts).
   * Thiếu hoặc không đủ `count` vị trí thì hiển thị lưới hàng 5 như Learn_Screen.
   */
  placements?: readonly ScenePlacement[];
}

// Thời điểm phát hoạt hình ăn mừng: đối tượng thứ i bắt đầu sau
// CELEBRATE_DELAY_MS + i × CELEBRATE_STEP_MS (10 đối tượng: 50 → 320 ms).
const CELEBRATE_DELAY_MS = 50;
const CELEBRATE_STEP_MS = 30;

interface PressedState {
  index: number;
  nonce: number;
}

/**
 * Lưới đối tượng đếm (hàng 5), hoặc tranh khi có `placements` (Count_Quiz). Các đối tượng đã nhấn giữ trạng thái chọn để trẻ đếm lần lượt;
 * trạng thái chọn bị xoá khi trẻ chạm ra ngoài lưới hoặc focus rời khỏi lưới.
 * Parent đổi `key` của component (số mới, câu hỏi mới) để bắt đầu lượt đếm mới.
 */
export function CountingObjects({
  count,
  emoji,
  onPress,
  celebrate = false,
  placements,
}: CountingObjectsProps): ReactElement {
  const [pressed, setPressed] = useState<PressedState | null>(null);
  // Chỉ số các đối tượng đã chọn, theo thứ tự nhấn.
  const [selected, setSelected] = useState<number[]>([]);
  const gridRef = useRef<HTMLDivElement>(null);

  const total = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const scene = placements && placements.length >= total ? placements : null;
  // Tín hiệu phát hoạt hình cho từng đối tượng; tăng giá trị để phát lại từ đầu.
  const [signals, setSignals] = useState<number[]>(() => Array(total).fill(0));

  // Phát lần lượt từng đối tượng thay vì cùng lúc: tạo tới 10 instance Lottie trong một
  // khung hình chặn luồng chính và làm giật khi đổi số. Đối tượng đầu chờ một chút để
  // màn hình mới kịp vẽ, các đối tượng sau cách nhau CELEBRATE_STEP_MS.
  useEffect(() => {
    if (!celebrate) return;
    const timers = Array.from({ length: total }, (_, i) =>
      window.setTimeout(() => {
        setSignals((prev) => {
          const next = Array.from({ length: total }, (_, j) => prev[j] ?? 0);
          next[i] += 1;
          return next;
        });
      }, CELEBRATE_DELAY_MS + i * CELEBRATE_STEP_MS)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [celebrate, total]);
  // Phòng thủ: emoji có thể thiếu hoặc thiếu `char` (Requirement 1.5).
  const char = (emoji as Partial<EmojiType> | undefined)?.char;
  const label = (emoji as Partial<EmojiType> | undefined)?.label || 'đối tượng';

  const reset = (): void => {
    setSelected((prev) => (prev.length === 0 ? prev : []));
    setPressed(null);
  };

  // Chạm hoặc bấm chuột ra ngoài lưới thì xoá trạng thái chọn. Dùng pointerdown
  // trên document thay vì chỉ dựa vào blur, vì Safari không focus nút khi bấm chuột.
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent): void => {
      const grid = gridRef.current;
      if (
        grid &&
        event.target instanceof Node &&
        !grid.contains(event.target)
      ) {
        reset();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, []);

  // Dùng bàn phím (Tab) chuyển focus sang phần tử ngoài lưới thì cũng xoá.
  const handleBlur = (event: FocusEvent<HTMLDivElement>): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && !event.currentTarget.contains(next)) {
      reset();
    }
  };

  const handlePress = (index: number): void => {
    if (char && canAnimate(emoji.id)) {
      // Có hoạt hình: phát lại từ đầu, không dùng Press_Bounce (Requirement 3.11).
      setPressed(null);
      setSignals((prev) => {
        const next = Array.from({ length: total }, (_, i) => prev[i] ?? 0);
        next[index] += 1;
        return next;
      });
    } else {
      // Chưa có hoạt hình: nảy CSS như trước; nonce tăng để remount.
      setPressed((prev) => ({ index, nonce: (prev?.nonce ?? 0) + 1 }));
    }
    const existing = selected.indexOf(index);
    const order = existing >= 0 ? existing + 1 : selected.length + 1;
    if (existing < 0) setSelected([...selected, index]);
    onPress?.(index, order);
  };

  return (
    <div
      className={scene ? 'scene-frame' : 'counting-grid'}
      ref={gridRef}
      onBlur={handleBlur}
    >
      {Array.from({ length: total }, (_, index) => {
        const isSelected = selected.includes(index);
        const isPressed = pressed !== null && pressed.index === index;
        const place = scene?.[index];
        const className = [
          'counting-object',
          place ? 'scene-object' : '',
          isSelected ? 'is-highlighted' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const content = char ? (
          <span
            key={isPressed ? pressed.nonce : 'idle'}
            className={isPressed ? 'object-emoji bounce' : 'object-emoji'}
            aria-hidden="true"
          >
            <EmojiFigure emoji={emoji} playSignal={signals[index] ?? 0} />
          </span>
        ) : (
          <span
            key={isPressed ? pressed.nonce : 'idle'}
            className={
              isPressed ? 'object-placeholder bounce' : 'object-placeholder'
            }
            aria-hidden="true"
          />
        );
        return (
          <button
            key={index}
            type="button"
            className={className}
            style={
              place
                ? {
                    left: `${place.x}%`,
                    top: `${place.y}%`,
                    width: `${place.size}%`,
                    height: `${place.size}%`,
                  }
                : undefined
            }
            aria-label={`${label} thứ ${index + 1}`}
            aria-pressed={isSelected}
            onClick={() => handlePress(index)}
          >
            {place ? (
              // Chỉ nghiêng hình, không nghiêng nút: nút luôn nằm trọn trong ô của nó.
              // Lớp bọc riêng vì hiệu ứng nảy dùng transform trên .object-emoji.
              <span
                className="scene-tilt"
                style={{ transform: `rotate(${place.rotate}deg)` }}
                aria-hidden="true"
              >
                {content}
              </span>
            ) : (
              content
            )}
          </button>
        );
      })}
    </div>
  );
}

export default CountingObjects;
