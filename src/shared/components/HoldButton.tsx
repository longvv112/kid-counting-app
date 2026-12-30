import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactElement,
  ReactNode,
  Ref,
} from 'react';

export interface HoldButtonProps {
  /** Gọi đúng một lần khi giữ đủ `holdMs` (hoặc khi bấm, nếu `holdMs` ≤ 0). */
  onHold: () => void;
  /**
   * Thời gian phải giữ (ms), mặc định 3 giây. ≤ 0: nút hoạt động như nút bấm thường (chạm là chạy);
   * dùng cho nút vừa phải giữ để mở, vừa bấm thường để đóng (nút ☰).
   */
  holdMs?: number;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
  'aria-label': string;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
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
  ref,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  'aria-controls': ariaControls,
  children,
}: HoldButtonProps): ReactElement {
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const onHoldRef = useRef(onHold);
  onHoldRef.current = onHold;
  // Vừa giữ đủ lâu xong: lần click ngay sau khi nhả tay (nếu có) phải bị bỏ qua, nếu không nút đổi
  // sang chế độ bấm thường (holdMs ≤ 0) sẽ nhận click đó và chạy lần nữa (mở rồi đóng ngay).
  const heldRef = useRef(false);
  const instant = holdMs <= 0;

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
        heldRef.current = true;
        onHoldRef.current();
      } else {
        setProgress(p);
      }
    }, TICK_MS);
  }, [holdMs]);

  useEffect(() => clearTimer, []);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>): void => {
    heldRef.current = false;
    if (instant) return;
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
    if (instant) {
      // Vừa giữ phím đủ lâu để mở xong mà vẫn đang giữ: bỏ qua các lần lặp phím, nếu không nút
      // bấm thường sẽ bật/tắt liên tục.
      if (e.repeat) e.preventDefault();
      else heldRef.current = false;
      return;
    }
    e.preventDefault();
    if (!e.repeat) {
      heldRef.current = false;
      startHold();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (instant) return;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    cancelHold();
  };

  const handleClick = (): void => {
    if (!instant) return;
    if (heldRef.current) {
      heldRef.current = false;
      return;
    }
    onHoldRef.current();
  };

  const style = {
    '--hold': `${Math.round(progress * 360)}deg`,
  } as CSSProperties;

  return (
    <button
      ref={ref}
      type="button"
      className={className}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      style={style}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onLostPointerCapture={cancelHold}
      onBlur={cancelHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onClick={handleClick}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

export default HoldButton;
