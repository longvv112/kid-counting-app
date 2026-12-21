import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { createPortal } from 'react-dom';

export interface QuestionDoneOverlayProps {
  /** Tổng số lần chọn đúng và sai từ lúc mở app (hoặc từ lần đặt lại gần nhất). */
  correctTotal: number;
  wrongTotal: number;
  /** Bé bấm nút ▶ để sang câu tiếp theo. */
  onNext: () => void;
}

// Thời gian đầu nút ▶ chưa nhận bấm, để cú chạm thứ hai của bé (vừa chọn xong lại gõ tiếp)
// không bỏ qua màn hình kết quả.
const ARM_DELAY_MS = 500;

/**
 * Lớp phủ toàn màn hình hiện khi bé trả lời đúng cả câu: số lần đúng/sai và nút ▶ lớn.
 * Dựng vào document.body để luôn phủ kín màn hình (kể cả thanh tab và nút ⚙️).
 * Nền mờ để vẫn thấy hoạt hình của đồ vật phía sau; chỉ nút ▶ mới sang câu tiếp.
 */
export function QuestionDoneOverlay({
  correctTotal,
  wrongTotal,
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
      <div className="done-score">
        <span
          className="done-score-item"
          role="img"
          aria-label={`Số lần chọn đúng: ${correctTotal}`}
        >
          <span aria-hidden="true">✅</span>
          <span className="done-score-value" aria-hidden="true">
            {correctTotal}
          </span>
        </span>
        <span
          className="done-score-item"
          role="img"
          aria-label={`Số lần chọn sai: ${wrongTotal}`}
        >
          <span aria-hidden="true">❌</span>
          <span className="done-score-value" aria-hidden="true">
            {wrongTotal}
          </span>
        </span>
      </div>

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
