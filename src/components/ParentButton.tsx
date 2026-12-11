import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactElement,
  Ref,
} from "react";

export interface ParentButtonProps {
  /** Gọi đúng một lần khi giữ đủ Hold_Duration. */
  onOpen: () => void;
  ref?: Ref<HTMLButtonElement>;
}

const HOLD_MS = 3000;
const TICK_MS = 100;

/**
 * Nút ⚙️ mở khu vực phụ huynh sau khi giữ liên tục 3 giây (chuột, chạm, bút hoặc Enter/Space).
 * Chỉ để tránh trẻ chạm nhầm, không phải bảo mật. Chạm ngắn không làm gì.
 * Vòng tiến trình cập nhật bằng JS mỗi 100 ms (không dùng CSS animation).
 */
export function ParentButton({ onOpen, ref }: ParentButtonProps): ReactElement {
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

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
      const p = Math.min(1, (performance.now() - startRef.current) / HOLD_MS);
      if (p >= 1) {
        clearTimer();
        setProgress(0);
        onOpenRef.current();
      } else {
        setProgress(p);
      }
    }, TICK_MS);
  }, []);

  useEffect(() => clearTimer, []);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>): void => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    // Trình duyệt tự capture con trỏ cảm ứng; nhả ra để pointerleave báo khi ngón tay trượt ra ngoài.
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    startHold();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) startHold();
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    cancelHold();
  };

  const style = { "--hold": `${Math.round(progress * 360)}deg` } as CSSProperties;

  return (
    <button
      ref={ref}
      type="button"
      className="parent-button"
      aria-label="Khu vực phụ huynh"
      style={style}
      onPointerDown={handlePointerDown}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onBlur={cancelHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="parent-button-icon" aria-hidden="true">
        ⚙️
      </span>
    </button>
  );
}

export default ParentButton;
