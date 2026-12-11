import { Suspense, useEffect, useReducer, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { AnswerOptions } from './AnswerOptions';
import { Confetti } from './Confetti';
import { CountingObjects } from './CountingObjects';
import { ListenGroups } from './ListenGroups';
import { LazyMatchQuiz } from './matchQuizLoader';
import { NumberHint } from './NumberHint';
import { useSound } from '../hooks/useSound';
import { useSpeech } from '../hooks/useSpeech';
import { EMOJI_TYPES, getEmojiById } from '../logic/emojiSets';
import { clampNumber } from '../logic/numberData';
import {
  correctValue,
  createQuizState,
  quizReducer,
} from '../logic/quizEngine';
import { ALL_QUIZ_TYPES } from '../logic/quizTypes';
import type { QuizType } from '../logic/quizTypes';

// Không hiện biểu tượng đúng/sai: kết quả chỉ báo bằng âm thanh, pháo giấy (khi đúng)
// và nút ▶ sang câu tiếp theo.

export interface QuizScreenProps {
  /** Enabled_Quiz_Types; câu đầu tiên và mỗi câu sau dùng giá trị tại thời điểm tạo câu. */
  enabledTypes?: readonly QuizType[];
}

export function QuizScreen({
  enabledTypes = ALL_QUIZ_TYPES,
}: QuizScreenProps): ReactElement {
  // Mỗi lần mount tạo state mới nên bộ đếm luôn bắt đầu từ 0.
  const [state, dispatch] = useReducer(
    quizReducer,
    enabledTypes,
    createQuizState
  );
  const { play } = useSound();
  const {
    speak,
    speakPrompt,
    speakCountPrompt,
    speakMatchPrompt,
    cancel,
    unsupported,
    notice,
  } = useSpeech();
  // Câu hỏi đang hiện Number_Hint do lỗi audio.
  const [hintKey, setHintKey] = useState<string | null>(null);

  // Giá trị đã được kiểm tra: luôn là số nguyên trong 1..10.
  const n = clampNumber(state.currentNumber);
  const emoji = getEmojiById(state.emojiId) ?? EMOJI_TYPES[0];

  const questionKey = `${state.currentNumber}-${state.emojiId}`;
  const questionKeyRef = useRef(questionKey);
  questionKeyRef.current = questionKey;
  const isListen = state.type === 'listen';
  // Listen/Compare: Group vừa chọn đúng phát hoạt hình (các Group luôn khác số lượng).
  const celebrateCount = state.answered ? correctValue(state) : null;
  const isCompare = state.type === 'compare';
  const isMatch = state.type === 'match';
  const matchEmojis = state.groupEmojiIds.map(
    (id) => getEmojiById(id) ?? EMOJI_TYPES[0]
  );
  const hintVisible = isListen && (unsupported || hintKey === questionKey);

  // Count: tự đọc "Có bao nhiêu <đồ vật>?"; Listen: tự đọc số; Compare: tự phát Prompt_Audio;
  // Match: tự đọc câu hướng dẫn. Dừng khi sang câu khác, đổi loại hoặc rời màn hình.
  // Listen: "blocked" và "cancelled" không làm gì; chỉ "failed" mới hiện Number_Hint.
  // Count, Compare và Match: bỏ qua kết quả (thiếu file thì im lặng).
  useEffect(() => {
    let cancelled = false;
    if (state.type === 'count') {
      void speakCountPrompt(state.emojiId);
    } else if (state.type === 'match') {
      void speakMatchPrompt();
    } else if (state.type === 'listen') {
      void speak(n).then((outcome) => {
        if (!cancelled && outcome === 'failed') setHintKey(questionKey);
      });
    } else if (state.direction) {
      void speakPrompt(state.direction);
    }
    return () => {
      cancelled = true;
      cancel();
    };
    // speak, speakPrompt, speakCountPrompt, speakMatchPrompt, cancel có identity ổn định;
    // n, emojiId và direction suy ra từ questionKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.type, questionKey]);

  const handleReplay = (): void => {
    if (state.type === 'count') {
      void speakCountPrompt(state.emojiId);
      return;
    }
    if (state.type === 'match') {
      void speakMatchPrompt();
      return;
    }
    if (state.type === 'compare') {
      if (state.direction) void speakPrompt(state.direction);
      return;
    }
    const key = questionKey;
    void speak(n).then((outcome) => {
      if (outcome === 'failed' && questionKeyRef.current === key)
        setHintKey(key);
    });
  };

  const handleSelect = (value: number): void => {
    if (state.answered) return;
    // Đúng/sai được quyết định từ state hiện tại của lần render này.
    const isCorrect = value === correctValue(state);
    cancel();
    play(isCorrect ? 'correct' : 'incorrect');
    dispatch({ type: 'answer', value });
  };

  // Match: nhấc thẻ thì đọc số trên thẻ.
  const handleCardLift = (value: number): void => {
    void speak(value);
  };

  // Match: mỗi thẻ ghép đúng +1 đúng (đọc số), mỗi lần thả vào nhóm sai +1 sai.
  const handleCardDrop = (group: number, value: number): void => {
    if (state.answered || state.matched[group]) return;
    const isCorrect = state.groups[group] === value;
    play(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) void speak(value);
    else cancel();
    dispatch({ type: 'match', group, value });
  };

  const handleObjectPress = (): void => {
    play('press');
  };

  const handleNext = (): void => {
    dispatch({ type: 'next', enabled: enabledTypes });
  };

  const style = { '--screen-bg': `var(--num-bg-${n})` } as CSSProperties;

  return (
    <section className="screen quiz-screen" style={style}>
      <div className="quiz-score">
        <span
          className="quiz-score-item"
          role="img"
          aria-label={`Số lần chọn đúng: ${state.correctCount}`}
        >
          <span aria-hidden="true">✅</span>
          <span className="quiz-score-value" aria-hidden="true">
            {state.correctCount}
          </span>
        </span>
        <span
          className="quiz-score-item"
          role="img"
          aria-label={`Số lần chọn sai: ${state.wrongCount}`}
        >
          <span aria-hidden="true">❌</span>
          <span className="quiz-score-value" aria-hidden="true">
            {state.wrongCount}
          </span>
        </span>
      </div>

      {isListen ? (
        <>
          <div className="listen-top">
            <button
              type="button"
              className="control-button speak-button"
              aria-label="Nghe lại số"
              onClick={handleReplay}
            >
              <span aria-hidden="true">🔊</span>
            </button>
            {hintVisible && <NumberHint value={n} />}
          </div>
          <ListenGroups
            key={questionKey}
            groups={state.groups}
            emoji={emoji}
            answered={state.answered}
            onSelect={handleSelect}
            celebrateCount={celebrateCount}
          />
        </>
      ) : isMatch ? (
        <>
          <div className="compare-top">
            <span className="visually-hidden">Kéo số vào nhóm đúng</span>
            <button
              type="button"
              className="control-button speak-button"
              aria-label="Nghe lại câu hỏi"
              onClick={handleReplay}
            >
              <span aria-hidden="true">🔊</span>
            </button>
          </div>
          <Suspense fallback={null}>
            <LazyMatchQuiz
              key={questionKey}
              groups={state.groups}
              emojis={matchEmojis}
              cards={state.options}
              matched={state.matched}
              onCardLift={handleCardLift}
              onCardDrop={handleCardDrop}
            />
          </Suspense>
        </>
      ) : isCompare ? (
        <>
          <div className="compare-top">
            {state.direction && (
              <span className="visually-hidden">
                {state.direction === 'more'
                  ? 'Bên nào nhiều hơn?'
                  : 'Bên nào ít hơn?'}
              </span>
            )}
            <button
              type="button"
              className="control-button speak-button"
              aria-label="Nghe lại câu hỏi"
              onClick={handleReplay}
            >
              <span aria-hidden="true">🔊</span>
            </button>
          </div>
          <ListenGroups
            key={questionKey}
            layout="pair"
            celebrateCount={celebrateCount}
            groups={state.groups}
            emoji={emoji}
            answered={state.answered}
            onSelect={handleSelect}
          />
        </>
      ) : (
        <>
          <div className="count-top">
            <span className="visually-hidden">{`Có bao nhiêu ${emoji.label}?`}</span>
            <button
              type="button"
              className="control-button speak-button"
              aria-label="Nghe lại câu hỏi"
              onClick={handleReplay}
            >
              <span aria-hidden="true">🔊</span>
            </button>
          </div>
          {/* key theo câu hỏi: câu mới bắt đầu lượt đếm mới, không giữ lựa chọn cũ. */}
          <CountingObjects
            key={questionKey}
            count={n}
            emoji={emoji}
            onPress={handleObjectPress}
            celebrate={state.answered}
            placements={state.scene}
          />

          <AnswerOptions
            options={state.options}
            answered={state.answered}
            onSelect={handleSelect}
          />
        </>
      )}

      {state.answered && (
        <button
          type="button"
          className="control-button next-question-button"
          aria-label="Câu tiếp theo"
          onClick={handleNext}
        >
          <span aria-hidden="true">▶</span>
        </button>
      )}

      {(isListen || isCompare || isMatch) && unsupported && (
        <div className="notice" role="status" aria-live="polite">
          <span role="img" aria-label={notice ?? undefined}>
            ⚠️
          </span>
        </div>
      )}

      {state.feedback === 'correct' && <Confetti key={state.correctCount} />}
    </section>
  );
}

export default QuizScreen;
