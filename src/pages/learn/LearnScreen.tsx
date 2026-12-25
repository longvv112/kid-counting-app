import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { CountingObjects } from '../../shared/components/CountingObjects';
import { NumberSelector } from './NumberSelector';
import { TraceDialog } from './TraceDialog';
import { useSound } from '../../shared/hooks/useSound';
import { useSpeech } from '../../shared/hooks/useSpeech';
import {
  EMOJI_TYPES,
  getEmojiById,
  pickQuizEmoji,
} from '../../shared/logic/emojiSets';
import {
  MAX_NUMBER,
  MIN_NUMBER,
  clampNumber,
} from '../../shared/logic/numberData';
import './LearnScreen.css';

export interface LearnScreenProps {
  number: number;
  onNumberChange: (n: number) => void;
}

export function LearnScreen({
  number,
  onNumberChange,
}: LearnScreenProps): ReactElement {
  // Giá trị đã được kiểm tra: luôn là số nguyên trong 1..10.
  const n = clampNumber(number);

  const { speak, notice } = useSpeech();
  const { play } = useSound();

  // Đã đổi số ít nhất một lần kể từ khi mở màn học. Lần hiển thị đầu tiên không có
  // hoạt hình; từ lần đổi số đầu tiên, mỗi số mới (mount lại qua key) phát một lần.
  const [hasMoved, setHasMoved] = useState(false);

  // Loại emoji chọn ngẫu nhiên trong mọi loại; mỗi lần đổi số chọn loại mới,
  // luôn khác loại đang hiển thị.
  const [emojiId, setEmojiId] = useState(() => pickQuizEmoji(null).id);
  const emoji = getEmojiById(emojiId) ?? EMOJI_TYPES[0];

  const changeNumber = useCallback(
    (next: number): void => {
      if (next !== n) {
        setHasMoved(true);
        setEmojiId((prev) => pickQuizEmoji(prev).id);
      }
      onNumberChange(next);
    },
    [n, onNumberChange]
  );

  // Tự đọc số khi số đổi (Requirement 3.1). `speak` có identity ổn định nên
  // bật/tắt tiếng hoặc re-render không làm effect chạy lại.
  useEffect(() => {
    speak(n);
  }, [n, speak]);

  const handleObjectPress = useCallback(
    (_index: number, order: number): void => {
      play('press');
      // Đọc thứ tự đếm (một, hai, ba...) theo thứ tự trẻ nhấn, không theo vị trí.
      speak(order);
    },
    [play, speak]
  );

  // Bảng tô số ✏️; đóng thì đưa focus về nút ✏️.
  const [tracing, setTracing] = useState(false);
  const traceButtonRef = useRef<HTMLButtonElement>(null);
  const closeTracing = useCallback((): void => {
    setTracing(false);
    traceButtonRef.current?.focus();
  }, []);

  const handleSpeakClick = (): void => {
    speak(n);
  };

  const style = { '--screen-bg': `var(--num-bg-${n})` } as CSSProperties;

  return (
    <section className="screen learn-screen" style={style}>
      <div key={n} className="number-stage">
        <div className="number-numeral" aria-label={`Số ${n}`}>
          {n}
        </div>
        <CountingObjects
          count={n}
          emoji={emoji}
          onPress={handleObjectPress}
          celebrate={hasMoved}
        />
      </div>

      <div className="learn-controls">
        <button
          type="button"
          className="control-button prev-button"
          aria-label="Số trước"
          disabled={n <= MIN_NUMBER}
          onClick={() => changeNumber(clampNumber(n - 1))}
        >
          ◀
        </button>
        <button
          type="button"
          className="control-button speak-button"
          aria-label="Đọc số"
          onClick={handleSpeakClick}
        >
          🔊
        </button>
        <button
          ref={traceButtonRef}
          type="button"
          className="control-button speak-button"
          aria-label="Tô số"
          onClick={() => {
            play('press');
            setTracing(true);
          }}
        >
          ✏️
        </button>
        <button
          type="button"
          className="control-button next-button"
          aria-label="Số tiếp theo"
          disabled={n >= MAX_NUMBER}
          onClick={() => changeNumber(clampNumber(n + 1))}
        >
          ▶
        </button>
      </div>

      <NumberSelector current={n} onSelect={changeNumber} />

      {tracing && <TraceDialog n={n} onClose={closeTracing} />}

      <div className="notice" role="status" aria-live="polite">
        {notice && (
          <span role="img" aria-label={notice}>
            ⚠️
          </span>
        )}
      </div>
    </section>
  );
}

export default LearnScreen;
