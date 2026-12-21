import { Suspense, useEffect, useReducer } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { AnswerOptions } from './AnswerOptions';
import { BalloonQuiz } from './BalloonQuiz';
import { Confetti } from './Confetti';
import { CountingObjects } from './CountingObjects';
import { LazyMatchQuiz, LazyMissingQuiz } from './matchQuizLoader';
import { MemoryQuiz } from './MemoryQuiz';
import { QuestionDoneOverlay } from './QuestionDoneOverlay';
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

// Không hiện biểu tượng hay số đúng/sai khi bé chọn: kết quả chỉ báo bằng âm thanh, pháo giấy
// (khi đúng) và lớp phủ có nút ▶ sang câu tiếp theo. Tổng đúng/sai hiện ở lớp phủ và Parent_Screen.

export interface QuizScreenProps {
  /** Enabled_Quiz_Types; câu đầu tiên và mỗi câu sau dùng giá trị tại thời điểm tạo câu. */
  enabledTypes?: readonly QuizType[];
  /** Báo mỗi lần chọn đúng hoặc sai, để App cộng vào bộ đếm của phụ huynh. */
  onScore?: (isCorrect: boolean) => void;
  /** Tổng số lần đúng và sai (từ App), hiện trên lớp phủ khi trả lời đúng cả câu. */
  correctTotal?: number;
  wrongTotal?: number;
}

export function QuizScreen({
  enabledTypes = ALL_QUIZ_TYPES,
  onScore,
  correctTotal = 0,
  wrongTotal = 0,
}: QuizScreenProps): ReactElement {
  // Mỗi lần mount tạo câu hỏi mới. Bộ đếm trong state chỉ còn dùng làm key của pháo giấy.
  const [state, dispatch] = useReducer(
    quizReducer,
    enabledTypes,
    createQuizState
  );
  const { play } = useSound();
  const {
    speak,
    speakCountPrompt,
    speakMatchPrompt,
    cancel,
    unsupported,
    notice,
  } = useSpeech();

  // Giá trị đã được kiểm tra: luôn là số nguyên trong 1..10.
  const n = clampNumber(state.currentNumber);
  const emoji = getEmojiById(state.emojiId) ?? EMOJI_TYPES[0];

  const questionKey = `${state.currentNumber}-${state.emojiId}`;
  // Listen là câu "Nhận biết số": nghe tên số, chọn đúng chữ số trong 3 số.
  const isListen = state.type === 'listen';
  const isMatch = state.type === 'match';
  const isMissing = state.type === 'missing';
  const isBalloon = state.type === 'balloon';
  const isMemory = state.type === 'memory';
  const matchEmojis = state.groupEmojiIds.map(
    (id) => getEmojiById(id) ?? EMOJI_TYPES[0]
  );

  // Count: tự đọc "Có bao nhiêu <đồ vật>?"; Listen (nhận biết số) và Balloon (bắt bóng số):
  // tự đọc số; Match: tự đọc câu hướng dẫn; Missing: không đọc gì
  // (đọc dãy số sẽ lộ đáp án), chỉ đọc số khi bé điền đúng.
  // Dừng khi sang câu khác, đổi loại hoặc rời màn hình. Kết quả phát bị bỏ qua:
  // thiếu file thì im lặng, bé vẫn bấm 🔊 để nghe lại.
  useEffect(() => {
    if (state.type === 'count') {
      void speakCountPrompt(state.emojiId);
    } else if (state.type === 'match') {
      void speakMatchPrompt();
    } else if (state.type === 'listen' || state.type === 'balloon') {
      void speak(n);
    }
    return () => {
      cancel();
    };
    // speak, speakCountPrompt, speakMatchPrompt, cancel có identity ổn định;
    // n và emojiId suy ra từ questionKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.type, questionKey]);

  const handleReplay = (): void => {
    if (state.type === 'count') {
      void speakCountPrompt(state.emojiId);
    } else if (state.type === 'match') {
      void speakMatchPrompt();
    } else {
      void speak(n);
    }
  };

  const handleSelect = (value: number): void => {
    if (state.answered) return;
    // Đúng/sai được quyết định từ state hiện tại của lần render này.
    const isCorrect = value === correctValue(state);
    cancel();
    play(isCorrect ? 'correct' : 'incorrect');
    onScore?.(isCorrect);
    dispatch({ type: 'answer', value });
  };

  // Match: mỗi thẻ ghép đúng +1 đúng (đọc số), mỗi lần thả vào nhóm sai +1 sai.
  const handleCardDrop = (group: number, value: number): void => {
    if (state.answered || state.matched[group]) return;
    const isCorrect = state.groups[group] === value;
    play(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) void speak(value);
    else cancel();
    onScore?.(isCorrect);
    dispatch({ type: 'match', group, value });
  };

  // Missing: thả thẻ số vào ô trống. Đúng thì đọc số, sai thì thẻ quay về và tính một lần sai.
  const handleMissingDrop = (value: number): void => {
    if (state.answered) return;
    const isCorrect = value === state.currentNumber;
    play(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) void speak(value);
    else cancel();
    onScore?.(isCorrect);
    dispatch({ type: 'answer', value });
  };

  // Memory: lật thẻ có tiếng nhẹ. Mỗi cặp giống nhau +1 đúng, tiếng đúng rồi đọc số trên thẻ;
  // mỗi lần lật hai thẻ khác nhau +1 sai (chưa có âm sai, chỉ tính số lần).
  const handleMemoryFlip = (): void => {
    play('press');
  };

  const handleMemoryMismatch = (): void => {
    if (state.answered) return;
    onScore?.(false);
  };

  const handleMemoryPair = (a: number, b: number): void => {
    if (state.answered) return;
    play('correct');
    void speak(state.groups[a]);
    onScore?.(true);
    dispatch({ type: 'memory', a, b });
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
      {isListen ? (
        <>
          <div className="listen-top">
            <span className="visually-hidden">Chọn số vừa nghe</span>
            <button
              type="button"
              className="control-button speak-button"
              aria-label="Nghe lại số"
              onClick={handleReplay}
            >
              <span aria-hidden="true">🔊</span>
            </button>
          </div>
          <AnswerOptions
            key={questionKey}
            large
            options={state.options}
            answered={state.answered}
            selected={state.answered ? state.currentNumber : null}
            onSelect={handleSelect}
          />
        </>
      ) : isBalloon ? (
        <>
          <div className="listen-top">
            <span className="visually-hidden">
              Chạm quả bóng có số vừa nghe
            </span>
            <button
              type="button"
              className="control-button speak-button"
              aria-label="Nghe lại số"
              onClick={handleReplay}
            >
              <span aria-hidden="true">🔊</span>
            </button>
          </div>
          <BalloonQuiz
            key={questionKey}
            options={state.options}
            target={state.currentNumber}
            answered={state.answered}
            onSelect={handleSelect}
          />
        </>
      ) : isMemory ? (
        <>
          <span className="visually-hidden">Lật hai thẻ giống nhau</span>
          <MemoryQuiz
            key={questionKey}
            cards={state.groups}
            matched={state.matched}
            onFlip={handleMemoryFlip}
            onPair={handleMemoryPair}
            onMismatch={handleMemoryMismatch}
          />
        </>
      ) : isMissing ? (
        <>
          <span className="visually-hidden">Kéo số vào ô trống</span>
          <Suspense fallback={null}>
            <LazyMissingQuiz
              key={questionKey}
              sequence={state.groups}
              missing={state.currentNumber}
              cards={state.options}
              answered={state.answered}
              onCardDrop={handleMissingDrop}
            />
          </Suspense>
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
              onCardDrop={handleCardDrop}
            />
          </Suspense>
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
            selected={state.answered ? state.currentNumber : null}
            onSelect={handleSelect}
          />
        </>
      )}

      {state.answered && (
        <QuestionDoneOverlay
          key={questionKey}
          correctTotal={correctTotal}
          wrongTotal={wrongTotal}
          onNext={handleNext}
        />
      )}

      {unsupported && (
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
