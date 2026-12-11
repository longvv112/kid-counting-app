import type { ReactElement } from "react";

export interface NumberHintProps {
  value: number;
}

export function NumberHint({ value }: NumberHintProps): ReactElement {
  return (
    <div className="number-hint" role="img" aria-label={`Số cần tìm: ${value}`}>
      <span aria-hidden="true">{value}</span>
    </div>
  );
}

export default NumberHint;
