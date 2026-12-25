import type { ReactElement } from 'react';
import './AnswerOptions.css';

export interface AnswerOptionsProps {
  options: number[];
  answered: boolean;
  onSelect: (n: number) => void;
  /** Nút số lớn: dùng ở câu nhận biết số, nơi các nút là nội dung chính của màn hình. */
  large?: boolean;
  /** Đáp án đúng đã được chọn (hiện như nút bị ấn xuống, đổi màu); null khi chưa trả lời đúng. */
  selected?: number | null;
}

export function AnswerOptions({
  options,
  answered,
  onSelect,
  large = false,
  selected = null,
}: AnswerOptionsProps): ReactElement {
  return (
    <div
      className={
        large ? 'answer-options answer-options--large' : 'answer-options'
      }
    >
      {options.map((n) => {
        const isSelected = selected === n;
        return (
          <button
            key={n}
            type="button"
            className={
              isSelected ? 'answer-option is-selected' : 'answer-option'
            }
            aria-pressed={isSelected}
            disabled={answered}
            onClick={() => onSelect(n)}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}

export default AnswerOptions;
