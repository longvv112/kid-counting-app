import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactElement,
  ReactNode,
} from 'react';

export interface HoldButtonProps {
  /** Gọi đúng một lần khi giữ đủ `holdMs`. */
  onHold: () => void;
  holdMs?: number;
  className?: string;
  'aria-label': string;
  children: ReactNode;
}

const TICK_MS = 50;
/** Trượt ra ngoài nút quá chừng này thì hủy giữ (cho phép ngón tay rung nhẹ). */
const MOVE_TOLERANCE_PX = 12;

/**
 * Nút chỉ chạy khi giữ liên tục `holdMs` (chuột, chạm, bút hoặc Enter/Space); chạm ngắn không làm
 * gì. Tiến trình giữ đưa ra CSS qua biến --hold (0deg..360deg) để vẽ vòng/nền đầy dần.
 * Capture con trỏ và kiểm tra tọa độ thay cho pointerleave: Firefox có thể bắn pointerleave khi
 * nút lún xuống (đổi layout) dù con trỏ không rời đi, làm hủy giữ.
 */
export function HoldButton({
  onHold,
  holdMs = 3000,
  className,
  'aria-label': ariaLabel,
  children,
}: HoldButtonProps): ReactElement {
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const onHoldRef = useRef(onHold);
  onHoldRef.current = onHold;

  const clearTimer = (): void => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const cancelHold = useCallback((): void => {
    clearTimer();
    setProgress(0);
  }, []);

  const startHold = useCallback((): void => {
    if (timerRef.current !== null) return;
    startRef.current = performance.now();
    setProgress(0);
    timerRef.current = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - startRef.current) / holdMs);
      if (p >= 1) {
        clearTimer();
        setProgress(0);
        onHoldRef.current();
      } else {
        setProgress(p);
      }
    }, TICK_MS);
  }, [holdMs]);

  useEffect(() => clearTimer, []);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Không capture được thì vẫn giữ bình thường.
    }
    startHold();
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>): void => {
    if (timerRef.current === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const outside =
      e.clientX < rect.left - MOVE_TOLERANCE_PX ||
      e.clientX > rect.right + MOVE_TOLERANCE_PX ||
      e.clientY < rect.top - MOVE_TOLERANCE_PX ||
      e.clientY > rect.bottom + MOVE_TOLERANCE_PX;
    if (outside) cancelHold();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) startHold();
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    cancelHold();
  };

  const style = {
    '--hold': `${Math.round(progress * 360)}deg`,
  } as CSSProperties;

  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      style={style}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onLostPointerCapture={cancelHold}
      onBlur={cancelHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

export default HoldButton;
