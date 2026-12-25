import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { DragDropProvider, useDraggable, useDroppable } from '@dnd-kit/react';
import { EMOJI_TYPES, getEmojiById } from '../../../shared/logic/emojiSets';
import { SENSORS } from './dragShared';
import { EmojiFigure } from '../../../shared/components/EmojiFigure';
import './ShareQuiz.css';

export interface ShareQuizProps {
  /** Số kẹo mỗi bạn gấu cần, theo thứ tự [trái, phải]. */
  targets: readonly number[];
  /** Đã chia đủ kẹo cho mọi bạn. */
  answered: boolean;
  /**
   * Bé đặt được một viên kẹo lên đĩa `plate`. `count` là số kẹo trên đĩa đó sau khi đặt,
   * `done` cho biết mọi đĩa đã đủ chưa (câu hoàn thành).
   */
  onPlace: (plate: number, count: number, done: boolean) => void;
  /** Bé thả kẹo vào đĩa đã đủ: kẹo quay về đống. */
  onOverflow: (plate: number) => void;
  /** Bé chạm vào bạn gấu ở vị trí `plate`. */
  onBearTap: (plate: number) => void;
}

// Ảnh tĩnh Noto của viên kẹo, file riêng cùng origin (xem src/assets/emoji/NOTICE.md).
const CANDY_URL = Object.values(
  import.meta.glob('../../../assets/emoji/candy.svg', {
    eager: true,
    query: '?no-inline',
    import: 'default',
  }) as Record<string, string>
)[0];
const CANDY_GLYPH = '🍬';

interface CandyData {
  candy: number;
  [key: string]: unknown;
}

interface PlateData {
  plate: number;
  [key: string]: unknown;
}

function isCandyData(v: unknown): v is CandyData {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as CandyData).candy === 'number'
  );
}

function isPlateData(v: unknown): v is PlateData {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as PlateData).plate === 'number'
  );
}

/** Hình viên kẹo: ảnh Noto, lỗi hoặc thiếu ảnh thì hiện ký tự 🍬. */
function CandyImage(): ReactElement {
  const [failed, setFailed] = useState(false);
  if (!CANDY_URL || failed) {
    return (
      <span className="candy-glyph" aria-hidden="true">
        {CANDY_GLYPH}
      </span>
    );
  }
  return (
    <img
      className="candy-img"
      src={CANDY_URL}
      alt=""
      aria-hidden="true"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

/** Viên kẹo trong đống, kéo được. Thả ra ngoài đĩa thì tự quay về chỗ cũ. */
function CandyPiece({ index }: { index: number }): ReactElement {
  const { ref, isDragging } = useDraggable<CandyData>({
    id: `candy-${index}`,
    data: { candy: index },
  });
  return (
    <button
      ref={ref}
      type="button"
      className={isDragging ? 'candy-piece is-dragging' : 'candy-piece'}
      aria-label="Viên kẹo"
    >
      <CandyImage />
    </button>
  );
}

interface BearPlateProps {
  index: number;
  target: number;
  count: number;
  /** Tăng mỗi lần bé thả kẹo vào đĩa đã đủ: bạn gấu lắc đầu. */
  shakeKey: number;
  onBearTap: (plate: number) => void;
}

/** Một bạn gấu: bảng số kẹo cần, hình gấu (chạm để nghe số) và cái đĩa nhận kẹo. */
function BearPlate({
  index,
  target,
  count,
  shakeKey,
  onBearTap,
}: BearPlateProps): ReactElement {
  // Đĩa luôn nhận thả, kể cả khi đã đủ, để biết khi bé thả nhầm vào đĩa đầy.
  const { ref, isDropTarget } = useDroppable<PlateData>({
    id: `plate-${index}`,
    data: { plate: index },
  });
  const bear = getEmojiById('bear') ?? EMOJI_TYPES[0];
  const full = count >= target;

  // Lắc đầu mỗi khi shakeKey tăng. Bật/tắt class thay vì tạo lại hình gấu, để hoạt hình
  // "vui vẻ" của bạn gấu đã đủ kẹo không bị phát lại. Tắt rồi bật ở khung hình sau để
  // hiệu ứng chạy lại được cả khi bé thả nhầm liên tiếp.
  const [shaking, setShaking] = useState(false);
  useEffect(() => {
    if (shakeKey === 0) return;
    setShaking(false);
    const id = window.requestAnimationFrame(() => setShaking(true));
    return () => window.cancelAnimationFrame(id);
  }, [shakeKey]);
  const side = index === 0 ? 'trái' : 'phải';

  return (
    <div
      ref={ref}
      className={[
        'share-bear',
        full ? 'is-full' : '',
        isDropTarget ? 'is-over' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="share-sign" aria-hidden="true">
        {target}
      </span>
      <button
        type="button"
        className="share-bear-button"
        aria-label={`Bạn gấu bên ${side} muốn ${target} viên kẹo, đã có ${count}`}
        onClick={() => onBearTap(index)}
      >
        <span
          className={
            shaking ? 'share-bear-figure is-shaking' : 'share-bear-figure'
          }
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setShaking(false);
          }}
        >
          {/* Đủ kẹo thì bạn gấu vui vẻ (phát hoạt hình một lần). */}
          <EmojiFigure emoji={bear} playSignal={full ? 1 : 0} />
        </span>
      </button>
      <div className="share-plate" aria-hidden="true">
        {Array.from({ length: count }, (_, k) => (
          <span key={k} className="share-plate-candy">
            <CandyImage />
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Câu "Chia kẹo": hai bạn gấu, mỗi bạn cần một số kẹo khác nhau (bảng số trên đầu).
 * Bé kéo từng viên kẹo từ đống vào đĩa của từng bạn. Thả vào đĩa đã đủ thì kẹo quay về
 * và bạn gấu lắc đầu. Mọi đĩa đủ kẹo là xong câu.
 */
export function ShareQuiz({
  targets,
  answered,
  onPlace,
  onOverflow,
  onBearTap,
}: ShareQuizProps): ReactElement {
  const total = targets.reduce((sum, t) => sum + t, 0);
  // Vị trí từng viên kẹo: null là còn trong đống, số là đĩa đang chứa nó.
  const [placement, setPlacement] = useState<(number | null)[]>(() =>
    Array.from({ length: total }, () => null)
  );
  // Số lần lắc đầu của từng bạn gấu (tăng để chạy lại hiệu ứng).
  const [shakes, setShakes] = useState<number[]>(() => targets.map(() => 0));

  const counts = targets.map(
    (_, plate) => placement.filter((p) => p === plate).length
  );
  // Số kẹo còn trong bát (giảm dần khi bé chia).
  const remaining = placement.filter((p) => p === null).length;

  const handleDrop = (candy: number, plate: number): void => {
    if (
      answered ||
      placement[candy] !== null ||
      plate < 0 ||
      plate >= targets.length
    )
      return;
    if (counts[plate] >= targets[plate]) {
      setShakes((prev) => prev.map((s, i) => (i === plate ? s + 1 : s)));
      onOverflow(plate);
      return;
    }
    const next = placement.map((p, i) => (i === candy ? plate : p));
    setPlacement(next);
    const nextCounts = targets.map(
      (_, i) => next.filter((p) => p === i).length
    );
    const done = nextCounts.every((c, i) => c >= targets[i]);
    onPlace(plate, nextCounts[plate], done);
  };

  return (
    <DragDropProvider
      sensors={SENSORS}
      onDragEnd={(event) => {
        // Huỷ (Esc) hoặc thả ra ngoài mọi đĩa: kẹo quay về, không tính sai.
        if (event.canceled) return;
        const candy = event.operation.source?.data;
        const plate = event.operation.target?.data;
        if (!isCandyData(candy) || !isPlateData(plate)) return;
        handleDrop(candy.candy, plate.plate);
      }}
    >
      <div className="share-quiz">
        <div className="share-bears">
          {targets.map((target, i) => (
            <BearPlate
              key={i}
              index={i}
              target={target}
              count={counts[i]}
              shakeKey={shakes[i]}
              onBearTap={onBearTap}
            />
          ))}
        </div>

        {/* Bát kẹo: đống kẹo bên trong, số kẹo còn lại (giảm dần khi chia) in chìm ở đáy bát. */}
        <div className="share-bowl">
          <div className="share-pile" role="group" aria-label="Đống kẹo">
            {/* Mỗi viên kẹo có một ô cố định. Viên đã chia vẫn hiện mờ tại chỗ cũ (không kéo được),
                để bé vẫn thấy tất cả có bao nhiêu viên. */}
            {placement.map((p, i) => (
              <div key={i} className="candy-slot">
                {p === null && !answered ? (
                  <CandyPiece index={i} />
                ) : (
                  <span className="candy-ghost" aria-hidden="true">
                    <CandyImage />
                  </span>
                )}
              </div>
            ))}
          </div>
          {/* Chỉ để nhìn, bé không chạm được. */}
          <span
            className="share-bowl-count"
            role="status"
            aria-label={`Trong bát còn ${remaining} viên kẹo, tất cả có ${total} viên`}
          >
            <span aria-hidden="true">{remaining}</span>
          </span>
        </div>
      </div>
    </DragDropProvider>
  );
}

export default ShareQuiz;
