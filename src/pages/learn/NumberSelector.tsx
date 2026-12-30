import type { ReactElement } from 'react';
import { MAX_NUMBER, MIN_NUMBER } from '../../shared/logic/numberData';
import './NumberSelector.css';

export interface NumberSelectorProps {
  current: number;
  onSelect: (n: number) => void;
}

const NUMBERS: number[] = Array.from(
  { length: MAX_NUMBER - MIN_NUMBER + 1 },
  (_, i) => MIN_NUMBER + i
);

export function NumberSelector({
  current,
  onSelect,
}: NumberSelectorProps): ReactElement {
  return (
    <div className="number-selector" role="group" aria-label="Chọn số">
      {NUMBERS.map((n) => {
        const active = n === current;
        return (
          <button
            key={n}
            type="button"
            className={active ? 'number-button is-current' : 'number-button'}
            aria-current={active ? 'true' : undefined}
            onClick={() => onSelect(n)}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}

export default NumberSelector;
