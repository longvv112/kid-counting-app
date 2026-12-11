import type { ReactElement } from 'react';
import {
  DragDropProvider,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
} from '@dnd-kit/react';
import type { EmojiType } from '../logic/emojiSets';
import { EmojiFigure } from './EmojiFigure';

export interface MatchQuizProps {
  /** Số lượng đồ vật của từng nhóm (khác nhau). */
  groups: readonly number[];
  /** Loại đồ vật của từng nhóm (khác nhau), cùng thứ tự với `groups`. */
  emojis: readonly EmojiType[];
  /** Các thẻ số theo thứ tự hiển thị. */
  cards: readonly number[];
  /** Nhóm đã được ghép đúng thẻ số. */
  matched: readonly boolean[];
  /** Trẻ nhấc thẻ số `value` lên. */
  onCardLift?: (value: number) => void;
  /** Trẻ thả thẻ số `value` vào nhóm ở vị trí `group` (chỉ nhóm chưa ghép). */
  onCardDrop: (group: number, value: number) => void;
}

// Mặc định, PointerSensor chỉ bắt đầu kéo sau khi giữ 250 ms (cảm ứng) hoặc 200 ms / 5 px
// (chuột), để trang vẫn cuộn được. Thẻ số có `touch-action: none` nên không cần chờ:
// trả về undefined nghĩa là bắt đầu kéo ngay khi nhấn hoặc chạm.
const SENSORS = [
  PointerSensor.configure({ activationConstraints: () => undefined }),
  KeyboardSensor,
];

interface CardData {
  value: number;
  [key: string]: unknown;
}

interface GroupData {
  group: number;
  [key: string]: unknown;
}

function isCardData(v: unknown): v is CardData {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as CardData).value === 'number'
  );
}

function isGroupData(v: unknown): v is GroupData {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as GroupData).group === 'number'
  );
}

interface MatchGroupProps {
  index: number;
  count: number;
  emoji: EmojiType | undefined;
  done: boolean;
}

/** Một nhóm đồ vật, là nơi thả thẻ số. Nhóm đã ghép không nhận thẻ nữa. */
function MatchGroup({
  index,
  count,
  emoji,
  done,
}: MatchGroupProps): ReactElement {
  const { ref, isDropTarget } = useDroppable<GroupData>({
    id: `group-${index}`,
    data: { group: index },
    disabled: done,
  });
  const className = [
    'match-group',
    done ? 'is-matched' : '',
    isDropTarget ? 'is-over' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="group-cell">
      <div
        ref={ref}
        className={className}
        role="group"
        aria-label={`Nhóm ${index + 1}: ${emoji?.label ?? 'đồ vật'}${
          done ? `, số ${count}` : ''
        }`}
      >
        <span className="match-slot" aria-hidden="true">
          {done ? count : ''}
        </span>
        <span className="match-grid-wrap">
          <span className="group-grid" aria-hidden="true">
            {emoji &&
              Array.from({ length: count }, (_, k) => (
                <span key={k} className="group-emoji">
                  <EmojiFigure emoji={emoji} playSignal={done ? 1 : 0} />
                </span>
              ))}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Thẻ số kéo được. Thả ra ngoài nhóm thì thẻ tự quay về chỗ cũ. */
function NumberCard({ value }: { value: number }): ReactElement {
  const { ref, isDragging } = useDraggable<CardData>({
    id: `card-${value}`,
    data: { value },
  });
  return (
    <button
      ref={ref}
      type="button"
      className={isDragging ? 'match-card is-dragging' : 'match-card'}
      aria-label={`Số ${value}`}
    >
      {value}
    </button>
  );
}

/**
 * Câu "Ghép số": 3 nhóm đồ vật và 3 thẻ số. Trẻ kéo từng thẻ vào nhóm có đúng số lượng;
 * thẻ ghép đúng hiện trên ô số của nhóm, chỗ cũ của thẻ để trống.
 */
export function MatchQuiz({
  groups,
  emojis,
  cards,
  matched,
  onCardLift,
  onCardDrop,
}: MatchQuizProps): ReactElement {
  const matchedValues = new Set(groups.filter((_, i) => matched[i]));

  return (
    <DragDropProvider
      sensors={SENSORS}
      onDragStart={(event) => {
        const data = event.operation.source?.data;
        if (isCardData(data)) onCardLift?.(data.value);
      }}
      onDragEnd={(event) => {
        // Huỷ (Esc) hoặc thả ra ngoài mọi nhóm: thẻ quay về, không tính sai.
        if (event.canceled) return;
        const card = event.operation.source?.data;
        const target = event.operation.target?.data;
        if (!isCardData(card) || !isGroupData(target)) return;
        onCardDrop(target.group, card.value);
      }}
    >
      <div className="match-quiz">
        <div className="match-groups">
          {groups.map((count, i) => (
            <MatchGroup
              key={i}
              index={i}
              count={count}
              emoji={emojis[i]}
              done={matched[i] ?? false}
            />
          ))}
        </div>

        <div className="match-cards">
          {cards.map((value) =>
            matchedValues.has(value) ? (
              <span
                key={value}
                className="match-card is-placeholder"
                aria-hidden="true"
              />
            ) : (
              <NumberCard key={value} value={value} />
            )
          )}
        </div>
      </div>
    </DragDropProvider>
  );
}

export default MatchQuiz;
