import type { ReactElement } from 'react';

export interface AnswerOptionsProps {
  options: number[];
  answered: boolean;
  onSelect: (n: number) => void;
}

export function AnswerOptions({
  options,
  answered,
  onSelect,
}: AnswerOptionsProps): ReactElement {
  return (
    <div className="answer-options">
      {options.map((n) => (
        <button
          key={n}
          type="button"
          className="answer-option"
          disabled={answered}
          onClick={() => onSelect(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export default AnswerOptions;
