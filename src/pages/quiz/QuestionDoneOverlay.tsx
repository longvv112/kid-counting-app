import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { createPortal } from 'react-dom';
import './QuestionDoneOverlay.css';

export interface QuestionDoneOverlayProps {
  /** Bé bấm nút ▶ để sang câu tiếp theo. */
  onNext: () => void;
}

// Thời gian đầu nút ▶ chưa nhận bấm, để cú chạm thứ hai của bé (vừa chọn xong lại gõ tiếp)
// không bỏ qua màn hình kết quả.
const ARM_DELAY_MS = 500;

/**
 * Lớp phủ toàn màn hình hiện khi bé trả lời đúng cả câu: nút ▶ lớn để sang câu tiếp.
 * Không hiện số đúng/sai (chỉ phụ huynh xem ở Parent_Screen).
 * Dựng vào document.body để luôn phủ kín màn hình (kể cả thanh tab và nút ⚙️).
 * Nền mờ để vẫn thấy hoạt hình của đồ vật phía sau; chỉ nút ▶ mới sang câu tiếp.
 */
export function QuestionDoneOverlay({
  onNext,
}: QuestionDoneOverlayProps): ReactElement {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    // Đưa focus vào nút để Enter/Space cũng sang câu tiếp.
    buttonRef.current?.focus();
    const id = window.setTimeout(() => setArmed(true), ARM_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  // Nút ▶ là phần tử duy nhất bấm được: giữ Tab ở lại đây, không chạy xuống phía sau.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Tab') {
      event.preventDefault();
      buttonRef.current?.focus();
    }
  };

  return createPortal(
    <div
      className="done-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Câu hỏi đã xong"
      onKeyDown={handleKeyDown}
    >
      <button
        ref={buttonRef}
        type="button"
        className="done-next-button"
        aria-label="Câu tiếp theo"
        aria-disabled={!armed}
        onClick={() => {
          if (armed) onNext();
        }}
      >
        <span aria-hidden="true">▶</span>
      </button>
    </div>,
    document.body
  );
}

export default QuestionDoneOverlay;
