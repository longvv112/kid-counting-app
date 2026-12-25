import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import type { ScoreCount } from '../quiz/useQuizScore';
import { ALL_QUIZ_TYPES } from '../../shared/logic/quizTypes';
import type { QuizType } from '../../shared/logic/quizTypes';
import './ParentScreen.css';

export interface ParentScreenProps {
  enabledTypes: readonly QuizType[];
  onChange: (next: QuizType[]) => void;
  /** false: tắt toàn bộ âm thanh (hiệu ứng và giọng đọc). */
  soundOn: boolean;
  onSoundChange: (next: boolean) => void;
  /**
   * Số lần bé chọn đúng và sai của từng loại câu đố và tổng, kể từ khi mở app
   * (hoặc từ lần đặt lại gần nhất).
   */
  scores: Record<QuizType, ScoreCount>;
  total: ScoreCount;
  onResetScore: () => void;
  onDone: () => void;
}

// Màn hình dành cho người lớn: được phép hiển thị chữ tiếng Việt.
const OPTIONS: Record<QuizType, { icon: string; label: string }> = {
  count: { icon: '🔢', label: 'Đếm đồ vật' },
  listen: { icon: '👂', label: 'Nhận biết số' },
  match: { icon: '🔗', label: 'Ghép số' },
  missing: { icon: '🚂', label: 'Điền số còn thiếu' },
  balloon: { icon: '🎈', label: 'Bắt bóng số' },
  memory: { icon: '🃏', label: 'Lật thẻ' },
  share: { icon: '🍬', label: 'Chia kẹo' },
};

const MIN_ONE_TEXT = 'Cần bật ít nhất một loại câu đố';

export function ParentScreen({
  enabledTypes,
  onChange,
  soundOn,
  onSoundChange,
  scores,
  total,
  onResetScore,
  onDone,
}: ParentScreenProps): ReactElement {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const onlyOne = enabledTypes.length === 1;

  const handleToggle = (type: QuizType, on: boolean): void => {
    const next = on
      ? ALL_QUIZ_TYPES.filter((t) => t === type || enabledTypes.includes(t))
      : enabledTypes.filter((t) => t !== type);
    // Phòng thủ: không bao giờ để rỗng (công tắc cuối đã bị khoá).
    if (next.length === 0) return;
    onChange(next);
  };

  return (
    <section className="parent-screen" aria-labelledby="parent-title">
      <header className="parent-bar">
        <h1 id="parent-title" ref={headingRef} tabIndex={-1}>
          Khu vực phụ huynh
        </h1>
        <button
          type="button"
          className="control-button parent-done"
          onClick={onDone}
        >
          Xong
        </button>
      </header>

      <div className="parent-content">
        <section className="parent-score" aria-labelledby="parent-score-title">
          <h2 id="parent-score-title">Kết quả</h2>
          <table className="parent-score-table">
            <thead>
              <tr>
                <th scope="col">Loại câu đố</th>
                <th scope="col">
                  <span aria-hidden="true">✅</span> Đúng
                </th>
                <th scope="col">
                  <span aria-hidden="true">❌</span> Sai
                </th>
              </tr>
            </thead>
            <tbody>
              {ALL_QUIZ_TYPES.map((type) => {
                const s = scores[type];
                return (
                  <tr key={type}>
                    <th scope="row">
                      <span className="quiz-type-icon" aria-hidden="true">
                        {OPTIONS[type].icon}
                      </span>{' '}
                      {OPTIONS[type].label}
                    </th>
                    <td>{s.correct}</td>
                    <td>{s.wrong}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Tổng</th>
                <td>{total.correct}</td>
                <td>{total.wrong}</td>
              </tr>
            </tfoot>
          </table>
          <button
            type="button"
            className="control-button parent-score-reset"
            onClick={onResetScore}
          >
            Đặt lại
          </button>
        </section>

        <fieldset className="quiz-type-filter">
          <legend>Âm thanh</legend>
          <label className="quiz-type-switch">
            <input
              type="checkbox"
              role="switch"
              checked={soundOn}
              onChange={(e) => onSoundChange(e.target.checked)}
            />
            <span className="quiz-type-icon" aria-hidden="true">
              {soundOn ? '🔊' : '🔇'}
            </span>
            <span>Giọng đọc và hiệu ứng âm thanh</span>
          </label>
        </fieldset>

        <fieldset className="quiz-type-filter">
          <legend>Loại câu đố</legend>
          {ALL_QUIZ_TYPES.map((type) => {
            const on = enabledTypes.includes(type);
            const option = OPTIONS[type];
            return (
              <label key={type} className="quiz-type-switch">
                <input
                  type="checkbox"
                  role="switch"
                  checked={on}
                  disabled={on && onlyOne}
                  onChange={(e) => handleToggle(type, e.target.checked)}
                />
                <span className="quiz-type-icon" aria-hidden="true">
                  {option.icon}
                </span>
                <span>{option.label}</span>
              </label>
            );
          })}
          <p className="quiz-type-note" role="status">
            {onlyOne ? MIN_ONE_TEXT : ''}
          </p>
        </fieldset>
      </div>
    </section>
  );
}

export default ParentScreen;
