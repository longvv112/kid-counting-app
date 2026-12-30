import type { ReactElement } from 'react';
import { DragDropProvider, useDroppable } from '@dnd-kit/react';
import type { EmojiType } from '../../../shared/logic/emojiSets';
import { NumberCard, SENSORS, isCardData } from './dragShared';
import { EmojiFigure } from '../../../shared/components/EmojiFigure';
import './MatchQuiz.css';

export interface MatchQuizProps {
  /** Số lượng đồ vật của từng nhóm (khác nhau). */
  groups: readonly number[];
  /** Loại đồ vật của từng nhóm (khác nhau), cùng thứ tự với `groups`. */
  emojis: readonly EmojiType[];
  /** Các thẻ số theo thứ tự hiển thị. */
  cards: readonly number[];
  /** Nhóm đã được ghép đúng thẻ số. */
  matched: readonly boolean[];
  /** Trẻ thả thẻ số `value` vào nhóm ở vị trí `group` (chỉ nhóm chưa ghép). */
  onCardDrop: (group: number, value: number) => void;
}

interface GroupData {
  group: number;
  [key: string]: unknown;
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
        {/* Ô số của nhóm: dấu ? khi chưa có thẻ. */}
        <span className="match-slot" aria-hidden="true">
          {done ? count : '?'}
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

/**
 * Câu "Ghép số": 3 nhóm đồ vật và 3 thẻ số. Trẻ kéo từng thẻ vào nhóm có đúng số lượng;
 * thẻ ghép đúng hiện trên ô số của nhóm, chỗ cũ của thẻ để trống.
 */
export function MatchQuiz({
  groups,
  emojis,
  cards,
  matched,
  onCardDrop,
}: MatchQuizProps): ReactElement {
  const matchedValues = new Set(groups.filter((_, i) => matched[i]));

  return (
    <DragDropProvider
      sensors={SENSORS}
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
          {/* Mỗi thẻ có một ô cố định (luôn còn, kể cả khi thẻ đã ghép): kích thước ô không đổi
              nên các thẻ khác không bị đẩy đi khi thư viện kéo thả thêm hoặc bớt phần tử tạm
              lúc thả. */}
          {cards.map((value) => (
            <div key={value} className="match-card-slot">
              {matchedValues.has(value) ? null : <NumberCard value={value} />}
            </div>
          ))}
        </div>
      </div>
    </DragDropProvider>
  );
}

export default MatchQuiz;
