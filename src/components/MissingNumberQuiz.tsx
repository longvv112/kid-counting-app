import type { ReactElement } from 'react';
import {
  DragDropProvider,
  useDragOperation,
  useDroppable,
} from '@dnd-kit/react';
import { NumberCard, SENSORS, isCardData } from './dragShared';

export interface MissingNumberQuizProps {
  /** Dãy số liên tiếp (5 số), gồm cả số còn thiếu. */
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

interface SlotProps {
  missing: number;
  filled: boolean;
}

/** Ô trống của toa tàu. Điền đúng rồi thì không nhận thẻ nữa. */
function MissingSlot({ missing, filled }: SlotProps): ReactElement {
  const { ref, isDropTarget } = useDroppable({
    id: 'missing-slot',
    disabled: filled,
  });
  // Có thẻ đang được kéo: viền ô chuyển sang nét liền.
  const { source } = useDragOperation();
  const active = !filled && source != null;
  const className = [
    'train-car',
    'train-slot',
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
      role="group"
      aria-label={filled ? `Số ${missing}` : 'Ô trống'}
    >
      {/* Dấu ? cho thấy toa này đang thiếu số. */}
      <span aria-hidden="true">{filled ? missing : '?'}</span>
    </div>
  );
}

/**
 * Câu "Điền số còn thiếu": một đoàn tàu 5 toa mang số liên tiếp, một toa để trống.
 * Trẻ kéo thẻ số đúng vào toa trống; thả sai thì thẻ quay về chỗ cũ.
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
        <div className="train" aria-label="Đoàn tàu số">
          {sequence.map((value) =>
            value === missing ? (
              <MissingSlot key={value} missing={missing} filled={answered} />
            ) : (
              <div key={value} className="train-car" aria-label={`Số ${value}`}>
                <span aria-hidden="true">{value}</span>
              </div>
            )
          )}
        </div>

        <div className="match-cards">
          {/* Mỗi thẻ có một ô cố định để các thẻ khác không dịch chuyển khi một thẻ được điền. */}
          {cards.map((value) => (
            <div key={value} className="match-card-slot">
              {answered && value === missing ? null : (
                <NumberCard value={value} />
              )}
            </div>
          ))}
        </div>
      </div>
    </DragDropProvider>
  );
}

export default MissingNumberQuiz;
