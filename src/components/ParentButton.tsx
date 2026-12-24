import type { ReactElement, Ref } from 'react';

export interface ParentButtonProps {
  /** Gọi khi bấm nút. */
  onOpen: () => void;
  ref?: Ref<HTMLButtonElement>;
}

/** Nút ⚙️ mở khu vực phụ huynh khi bấm. */
export function ParentButton({ onOpen, ref }: ParentButtonProps): ReactElement {
  return (
    <button
      ref={ref}
      type="button"
      className="parent-button"
      aria-label="Khu vực phụ huynh"
      onClick={onOpen}
    >
      <span className="parent-button-icon" aria-hidden="true">
        ⚙️
      </span>
    </button>
  );
}

export default ParentButton;
