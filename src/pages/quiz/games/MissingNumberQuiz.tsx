import type { CSSProperties, ReactElement } from 'react';
import {
  DragDropProvider,
  useDragOperation,
  useDroppable,
} from '@dnd-kit/react';
import { NumberCard, SENSORS, isCardData } from './dragShared';
import './MissingNumberQuiz.css';

export interface MissingNumberQuizProps {
  /** Dãy số liên tiếp (4 số), gồm cả số còn thiếu. */
  sequence: readonly number[];
  /** Số còn thiếu trong dãy. */
  missing: number;
  /** Các thẻ số theo thứ tự hiển thị. */
  cards: readonly number[];
  /** Đã điền đúng số còn thiếu. */
  answered: boolean;
  /** Trẻ thả thẻ số `value` vào ô trống. */
  onCardDrop: (value: number) => void;
}

/** Cỡ chữ theo giá trị: CSS đọc biến --n (1..10), số càng lớn chữ càng to. */
function sizeStyle(value: number): CSSProperties {
  return { '--n': value } as CSSProperties;
}

interface SlotProps {
  missing: number;
  filled: boolean;
}

/**
 * Chỗ trống trong dãy số. Dấu ? có cỡ chữ cố định (không theo số đúng, để không lộ đáp án);
 * điền đúng rồi thì hiện số với cỡ chữ của nó và không nhận thẻ nữa.
 */
function MissingSlot({ missing, filled }: SlotProps): ReactElement {
  const { ref, isDropTarget } = useDroppable({
    id: 'missing-slot',
    disabled: filled,
  });
  // Có thẻ đang được kéo: hiện viền nét đứt để bé thấy chỗ cần thả.
  const { source } = useDragOperation();
  const active = !filled && source != null;
  const className = [
    'missing-number',
    'missing-slot',
    filled ? 'is-filled' : '',
    active ? 'is-active' : '',
    isDropTarget ? 'is-over' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={ref}
      className={className}
      style={filled ? sizeStyle(missing) : undefined}
      role="group"
      aria-label={filled ? `Số ${missing}` : 'Ô trống'}
    >
      <span aria-hidden="true">{filled ? missing : '?'}</span>
    </div>
  );
}

/**
 * Câu "Điền số còn thiếu": dãy 4 số liên tiếp, một số bị thiếu. Mỗi số nằm trong một ô vuông,
 * ô và chữ to dần theo giá trị nên bé thấy số sau lớn hơn số trước. Thẻ đáp án cũng như vậy.
 * Trẻ kéo thẻ số đúng vào chỗ trống; thả sai thì thẻ quay về chỗ cũ.
 */
export function MissingNumberQuiz({
  sequence,
  missing,
  cards,
  answered,
  onCardDrop,
}: MissingNumberQuizProps): ReactElement {
  return (
    <DragDropProvider
      sensors={SENSORS}
      onDragEnd={(event) => {
        // Huỷ (Esc) hoặc thả ra ngoài ô trống: thẻ quay về, không tính sai.
        if (event.canceled) return;
        const card = event.operation.source?.data;
        const target = event.operation.target;
        if (!isCardData(card) || target?.id !== 'missing-slot') return;
        onCardDrop(card.value);
      }}
    >
      <div className="missing-quiz">
        <div className="missing-sequence" aria-label="Dãy số">
          {/* Đầu tàu kéo dãy số (chỉ để trang trí). Dùng emoji của hệ thống, không tải hình. */}
          <span className="missing-locomotive" aria-hidden="true">
            🚂
          </span>
          {sequence.map((value) =>
            value === missing ? (
              <MissingSlot key={value} missing={missing} filled={answered} />
            ) : (
              <div
                key={value}
                className="missing-number"
                style={sizeStyle(value)}
                aria-label={`Số ${value}`}
              >
                <span aria-hidden="true">{value}</span>
              </div>
            )
          )}
        </div>

        <div className="match-cards missing-cards">
          {/* Mỗi thẻ có một ô cố định để các thẻ khác không dịch chuyển khi một thẻ được điền. */}
          {cards.map((value) => (
            // --n trên ô giữ: ô luôn rộng bằng thẻ, kể cả khi thẻ đã được kéo đi.
            <div
              key={value}
              className="match-card-slot"
              style={sizeStyle(value)}
            >
              {answered && value === missing ? null : (
                <NumberCard value={value} sized />
              )}
            </div>
          ))}
        </div>
      </div>
    </DragDropProvider>
  );
}

export default MissingNumberQuiz;
