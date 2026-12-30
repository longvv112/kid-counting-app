import type { CSSProperties, ReactElement } from 'react';
import './BalloonQuiz.css';

export interface BalloonQuizProps {
  /** Số trên từng quả bóng (3 số khác nhau, gồm cả số cần bắt). */
  options: readonly number[];
  /** Số bé cần bắt. */
  target: number;
  /** Đã bắt đúng quả bóng. */
  answered: boolean;
  /** Bé chạm quả bóng mang số `value`. */
  onSelect: (value: number) => void;
}

// Mỗi quả bóng nằm trên một làn dọc riêng (% bề rộng sân) nên không chồng lên nhau.
const LANES = [20, 50, 80];
// Thời gian bay hết sân (giây) và độ lệch ban đầu (số âm: bóng đã bay sẵn giữa chừng khi câu
// hỏi hiện ra, nên không phải chờ bóng nào bay vào sân).
const DURATIONS = [8, 10, 9];
const DELAYS = [-2, -5, -7.5];
const COLORS = ['#FF6B6B', '#4DABF7', '#51CF66'];

/**
 * Câu "Bắt bóng số": 3 quả bóng mang số bay lên liên tục trong sân; bé chạm quả bóng mang đúng
 * số vừa nghe. Bóng bay ra khỏi mép trên thì quay lại từ dưới lên, nên luôn bắt được.
 * Chạm sai quả thì bóng vẫn bay tiếp để bé chọn lại; bắt đúng thì các bóng đứng yên và quả đúng nở to rồi mờ đi.
 */
export function BalloonQuiz({
  options,
  target,
  answered,
  onSelect,
}: BalloonQuizProps): ReactElement {
  // Đổi thứ tự tốc độ giữa các câu để quả bóng đúng không lúc nào cũng bay nhanh/chậm như nhau.
  const shift = target % DURATIONS.length;

  return (
    <div
      className={answered ? 'balloon-field is-answered' : 'balloon-field'}
      role="group"
      aria-label="Bóng bay"
    >
      {options.map((value, i) => {
        const popped = answered && value === target;
        const style = {
          '--lane': LANES[i % LANES.length],
          '--dur': `${DURATIONS[(i + shift) % DURATIONS.length]}s`,
          '--delay': `${DELAYS[i % DELAYS.length]}s`,
          '--balloon-color': COLORS[i % COLORS.length],
        } as CSSProperties;
        return (
          <button
            key={value}
            type="button"
            className={popped ? 'balloon is-popped' : 'balloon'}
            style={style}
            disabled={answered}
            aria-label={`Quả bóng số ${value}`}
            onClick={() => onSelect(value)}
          >
            <span aria-hidden="true">{value}</span>
          </button>
        );
      })}
    </div>
  );
}

export default BalloonQuiz;
