import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import type { ScoreCount } from '../quiz/useQuizScore';
import { ParentSection } from './ParentSection';
import {
  CHASE_GOALS,
  chaseEstimateMinutes,
} from '../../shared/logic/chaseGoals';
import { ALL_QUIZ_TYPES } from '../../shared/logic/quizTypes';
import type { QuizType } from '../../shared/logic/quizTypes';
import './ParentScreen.css';

export interface ParentScreenProps {
  enabledTypes: readonly QuizType[];
  onChange: (next: QuizType[]) => void;
  /** false: tắt toàn bộ âm thanh (hiệu ứng và giọng đọc). */
  soundOn: boolean;
  onSoundChange: (next: boolean) => void;
  /** false: tắt trò cô bé quàng khăn đỏ chạy trốn chó sói ở màn Chơi. */
  chaseOn: boolean;
  onChaseChange: (next: boolean) => void;
  /** Số câu đúng ngay lần đầu bé cần đạt mỗi lượt (một trong CHASE_GOALS). */
  chaseGoal: number;
  onChaseGoalChange: (next: number) => void;
  /**
   * Lượt chơi hiện tại của trò cô bé quàng khăn đỏ (số câu hoàn thành và số câu đúng ngay lần
   * đầu); null khi trò bị tắt. Khác bảng Kết quả bên dưới: bảng đó đếm từng lần chọn đúng/sai.
   */
  chaseSession: { done: number; firstTry: number } | null;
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
  chaseOn,
  onChaseChange,
  chaseGoal,
  onChaseGoalChange,
  chaseSession,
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
        <ParentSection
          icon="📊"
          title="Kết quả"
          hint={`${total.correct} đúng · ${total.wrong} sai`}
          defaultOpen
        >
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
          {chaseSession && (
            <p className="parent-score-session">
              Lượt chơi này: {chaseSession.done} câu hoàn thành, trong đó{' '}
              {chaseSession.firstTry} câu đúng ngay lần đầu (mục tiêu{' '}
              {chaseGoal} câu).
            </p>
          )}
          <button
            type="button"
            className="control-button parent-score-reset"
            onClick={onResetScore}
          >
            Đặt lại
          </button>
        </ParentSection>

        <ParentSection
          icon={soundOn ? '🔊' : '🔇'}
          title="Âm thanh"
          hint={soundOn ? 'Bật' : 'Tắt'}
        >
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
        </ParentSection>

        <ParentSection
          icon="🐺"
          title="Trò chơi"
          hint={
            chaseOn
              ? `${chaseGoal} câu ≈ ${chaseEstimateMinutes(chaseGoal)} phút`
              : 'Tắt'
          }
        >
          <label className="quiz-type-switch">
            <input
              type="checkbox"
              role="switch"
              checked={chaseOn}
              onChange={(e) => onChaseChange(e.target.checked)}
            />
            <span className="quiz-type-icon" aria-hidden="true">
              🐺
            </span>
            <span>Cô bé quàng khăn đỏ chạy trốn chó sói</span>
          </label>
          <div
            className="chase-goal"
            role="radiogroup"
            aria-label="Số câu đúng cần đạt mỗi lượt"
          >
            {CHASE_GOALS.map((goal) => (
              <label key={goal} className="quiz-type-switch chase-goal-option">
                <input
                  type="radio"
                  name="chase-goal"
                  checked={chaseGoal === goal}
                  disabled={!chaseOn}
                  onChange={() => onChaseGoalChange(goal)}
                />
                <span>
                  {goal} câu{' '}
                  <span className="chase-goal-eta">
                    ≈ {chaseEstimateMinutes(goal)} phút
                  </span>
                </span>
              </label>
            ))}
          </div>
          <p className="quiz-type-note">
            Số câu đúng ngay lần đầu bé cần đạt để cô bé về nhà; mỗi câu sai làm
            lượt chơi dài thêm (đúng sau khi sai cô bé chạy ít hơn, mỗi lần sai
            sói tiến thêm; câu Lật thẻ được miễn 2 lần lật sai đầu). Thời gian
            chỉ là ước tính, khoảng 25 giây mỗi câu. Cô bé về tới nhà hoặc sói
            đuổi kịp thì kết thúc lượt chơi để bé nghỉ ngơi; bố mẹ giữ nút 🔄
            trong 3 giây hoặc tải lại trang để chơi lại.
          </p>
        </ParentSection>

        <ParentSection
          icon="🎯"
          title="Loại câu đố"
          hint={`${enabledTypes.length}/${ALL_QUIZ_TYPES.length} loại`}
        >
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
        </ParentSection>
      </div>
    </section>
  );
}

export default ParentScreen;
