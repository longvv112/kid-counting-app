import { useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import './MemoryQuiz.css';

export interface MemoryQuizProps {
  /** Bộ bài đã xáo: số trên từng thẻ; hai thẻ cùng số là một cặp. */
  cards: readonly number[];
  /** Thẻ đã ghép xong (biến mất), cùng thứ tự với `cards`. */
  matched: readonly boolean[];
  /** Bé lật một thẻ úp (dùng để phát tiếng lật). */
  onFlip?: () => void;
  /** Bé lật được hai thẻ giống nhau ở vị trí `a` và `b`. Gọi sau một nhịp ngắn để bé kịp nhìn. */
  onPair: (a: number, b: number) => void;
  /** Bé lật hai thẻ khác nhau (lật sai). Gọi ngay khi thẻ thứ hai được lật. */
  onMismatch?: () => void;
  /**
   * Nội dung mặt trước của thẻ. Mặc định chỉ hiện số; sau này có thể đổi sang icon
   * hoặc icon kèm số mà không cần sửa logic lật thẻ.
   */
  renderFace?: (value: number) => ReactNode;
}

// Hai thẻ giống nhau: giữ mở một lúc cho bé nhìn rồi mới biến mất.
const MATCH_DELAY_MS = 600;
// Hai thẻ khác nhau: giữ mở đủ lâu để bé nhớ, rồi úp lại.
const MISMATCH_DELAY_MS = 1000;

const defaultFace = (value: number): ReactNode => value;

/**
 * Câu "Lật thẻ": các thẻ úp xếp lưới; bé lật hai thẻ mỗi lượt. Hai thẻ giống nhau thì biến mất
 * (app đọc số); khác nhau thì úp lại. Ghép hết bộ bài là xong câu.
 */
export function MemoryQuiz({
  cards,
  matched,
  onFlip,
  onPair,
  onMismatch,
  renderFace = defaultFace,
}: MemoryQuizProps): ReactElement {
  // Vị trí các thẻ đang mở (tối đa 2) và đang chờ kết quả (khóa, không lật thêm).
  const [open, setOpen] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const handleFlip = (index: number): void => {
    if (locked || matched[index] || open.includes(index)) return;
    onFlip?.();
    const next = [...open, index];
    setOpen(next);
    if (next.length < 2) return;

    setLocked(true);
    const [a, b] = next;
    const same = cards[a] === cards[b];
    if (!same) onMismatch?.();
    timerRef.current = window.setTimeout(
      () => {
        if (same) onPair(a, b);
        setOpen([]);
        setLocked(false);
      },
      same ? MATCH_DELAY_MS : MISMATCH_DELAY_MS
    );
  };

  return (
    <div className="memory-grid">
      {cards.map((value, index) => {
        const gone = matched[index] ?? false;
        const isOpen = open.includes(index);
        const className = [
          'memory-card',
          isOpen ? 'is-open' : '',
          gone ? 'is-gone' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <button
            key={index}
            type="button"
            className={className}
            disabled={gone}
            tabIndex={gone ? -1 : 0}
            aria-hidden={gone}
            aria-label={isOpen ? `Số ${value}` : 'Thẻ úp'}
            onClick={() => handleFlip(index)}
          >
            <span className="memory-card-inner">
              <span
                className="memory-face memory-face--back"
                aria-hidden="true"
              >
                ?
              </span>
              <span
                className="memory-face memory-face--front"
                aria-hidden="true"
              >
                {renderFace(value)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default MemoryQuiz;
