import { Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties, Dispatch, ReactElement } from 'react';
import { AnswerOptions } from './AnswerOptions';
import { BalloonQuiz } from './games/BalloonQuiz';
import { MEMORY_FREE_MISTAKES, chaseWillFinish } from './chase/chaseLogic';
import { ChaseTrack } from './chase/ChaseTrack';
import type { ChaseControls } from './chase/useChase';
import { CountingObjects } from '../../shared/components/CountingObjects';
import { Fireworks } from '../../shared/components/Fireworks';
import { HoldButton } from '../../shared/components/HoldButton';
import {
  LazyMatchQuiz,
  LazyMissingQuiz,
  LazyShareQuiz,
} from './games/matchQuizLoader';
import { MemoryQuiz } from './games/MemoryQuiz';
import { QuestionDoneOverlay } from './QuestionDoneOverlay';
import { useSound } from '../../shared/hooks/useSound';
import { useSpeech } from '../../shared/hooks/useSpeech';
import { EMOJI_TYPES, getEmojiById } from '../../shared/logic/emojiSets';
import { clampNumber } from '../../shared/logic/numberData';
import { correctValue } from './quizEngine';
import type { QuizAction, QuizState } from './quizEngine';
import { effectDurationMs } from '../../shared/logic/soundService';
import type { SoundEffect } from '../../shared/logic/soundService';
import { speechDurationMs } from '../../shared/logic/speechService';
import { ALL_QUIZ_TYPES } from '../../shared/logic/quizTypes';
import type { QuizType } from '../../shared/logic/quizTypes';
import './QuizScreen.css';

// Không hiện biểu tượng hay số đúng/sai: kết quả chỉ báo bằng âm thanh, pháo giấy (khi đúng)
// và lớp phủ có nút ▶ sang câu tiếp theo. Tổng đúng/sai chỉ hiện ở Parent_Screen.

export interface QuizScreenProps {
  /**
   * Câu hỏi hiện tại. State nằm ở App (không nằm trong màn hình) để rời sang màn khác rồi quay
   * lại vẫn là câu đang làm dở.
   */
  state: QuizState;
  dispatch: Dispatch<QuizAction>;
  /**
   * Trò cô bé quàng khăn đỏ chạy trốn chó sói. State nằm ở App như `state`. Màn này báo mỗi lần
   * chọn sai, khi xong câu và khi đổi câu; màn "hết lượt" do App dựng.
   */
  chase: ChaseControls;
  /** Enabled_Quiz_Types; mỗi câu sau dùng giá trị tại thời điểm tạo câu. */
  enabledTypes?: readonly QuizType[];
  /** Báo mỗi lần chọn đúng hoặc sai, để App cộng vào bộ đếm của phụ huynh. */
  onScore?: (type: QuizType, isCorrect: boolean) => void;
}

export function QuizScreen({
  state,
  dispatch,
  chase,
  enabledTypes = ALL_QUIZ_TYPES,
  onScore,
}: QuizScreenProps): ReactElement {
  const { play } = useSound();
  const {
    speak,
    speakCountPrompt,
    speakMatchPrompt,
    speakSharePrompt,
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
  const isShare = state.type === 'share';
  const matchEmojis = state.groupEmojiIds.map(
    (id) => getEmojiById(id) ?? EMOJI_TYPES[0]
  );

  // Ghi một lần đúng/sai vào thống kê của phụ huynh, theo loại câu đố hiện tại.
  // Mọi lần chọn sai ở cả 7 loại câu đều đi qua đây, nên sói đuổi gần thêm một bước tại chỗ này.
  // `countForChase` = false: lần sai này vẫn ghi vào thống kê nhưng không làm sói tiến (lật thẻ thử).
  const score = (isCorrect: boolean, countForChase = true): void => {
    onScore?.(state.type, isCorrect);
    if (!isCorrect && countForChase) chase.wrong();
  };

  // Hiệu ứng trả lời đúng (pháo giấy, lớp phủ ▶) chỉ hiện sau khi giọng đọc số đọc xong.
  // revealDelayRef: độ trễ (ms) của lần hoàn thành câu sắp tới; 0 khi không đọc số lúc trả lời.
  // revealedKey: câu hỏi đã được phép hiện hiệu ứng.
  const revealDelayRef = useRef(0);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const revealed = state.answered && revealedKey === questionKey;

  useEffect(() => {
    if (!state.answered) return;
    const delay = revealDelayRef.current;
    revealDelayRef.current = 0;
    const id = window.setTimeout(() => setRevealedKey(questionKey), delay);
    return () => window.clearTimeout(id);
  }, [state.answered, questionKey]);

  // Xong câu: cô bé chạy xa sói, cùng lúc với pháo hoa và nút ▶. Màn này có thể dựng lại khi
  // câu đã xong (bé đổi màn rồi quay lại); chase.done chỉ tính một lần cho mỗi câu.
  const { done: chaseDone } = chase;
  useEffect(() => {
    if (revealed) chaseDone();
  }, [revealed, chaseDone]);

  // Sói bắt được cô bé: bỏ giọng đọc và hiệu ứng đang chờ phát (màn "hết lượt" do App dựng).
  useEffect(() => {
    if (chase.state.caught) cancelPendingSpeech();
    // cancelPendingSpeech chỉ dùng ref và hàm cancel có identity ổn định.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chase.state.caught]);

  // Giọng đọc số phải đợi hiệu ứng vừa phát xong, không chồng lên nhau.
  const speakTimerRef = useRef<number | undefined>(undefined);
  const speakAfterEffect = (effect: SoundEffect, value: number): void => {
    window.clearTimeout(speakTimerRef.current);
    speakTimerRef.current = window.setTimeout(
      () => void speak(value),
      effectDurationMs(effect) + 150
    );
  };
  // Hoàn thành cả câu: đọc số trước, đợi đọc xong rồi mới phát hiệu ứng "correct" làm âm kết thúc.
  // Pháo giấy và lớp phủ ▶ cũng chờ tới lúc đó (revealDelayRef), để hiện cùng âm đúng.
  const speakThenCorrect = (value: number): void => {
    window.clearTimeout(speakTimerRef.current);
    void speak(value);
    const delay = speechDurationMs(value) + 150;
    revealDelayRef.current = delay;
    speakTimerRef.current = window.setTimeout(() => play('correct'), delay);
  };
  const cancelPendingSpeech = (): void => {
    window.clearTimeout(speakTimerRef.current);
    cancel();
  };

  // Count: tự đọc "Có bao nhiêu <đồ vật>?"; Listen (nhận biết số) và Balloon (bắt bóng số):
  // tự đọc số; Match và Share: tự đọc câu hướng dẫn; Missing: không đọc gì
  // (đọc dãy số sẽ lộ đáp án), chỉ đọc số khi bé điền đúng.
  // Dừng khi sang câu khác, đổi loại hoặc rời màn hình. Kết quả phát bị bỏ qua:
  // thiếu file thì im lặng, bé vẫn bấm 🔊 để nghe lại.
  useEffect(() => {
    if (state.type === 'count') {
      void speakCountPrompt(state.emojiId);
    } else if (state.type === 'match') {
      void speakMatchPrompt();
    } else if (state.type === 'share') {
      void speakSharePrompt();
    } else if (state.type === 'listen' || state.type === 'balloon') {
      void speak(n);
    }
    return () => {
      window.clearTimeout(speakTimerRef.current);
      cancel();
    };
    // speak, speakCountPrompt, speakMatchPrompt, speakSharePrompt, cancel có identity ổn định;
    // n và emojiId suy ra từ questionKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.type, questionKey]);

  const handleReplay = (): void => {
    if (state.type === 'count') {
      void speakCountPrompt(state.emojiId);
    } else if (state.type === 'match') {
      void speakMatchPrompt();
    } else if (state.type === 'share') {
      void speakSharePrompt();
    } else {
      void speak(n);
    }
  };

  const handleSelect = (value: number): void => {
    if (state.answered) return;
    // Đúng/sai được quyết định từ state hiện tại của lần render này.
    const isCorrect = value === correctValue(state);
    cancelPendingSpeech();
    play(isCorrect ? 'correct' : 'incorrect');
    score(isCorrect);
    dispatch({ type: 'answer', value });
  };

  // Match: mỗi thẻ ghép đúng +1 đúng, mỗi lần thả vào nhóm sai +1 sai.
  // Ghép đúng giữa chừng: hiệu ứng "step" rồi đọc số. Thẻ cuối (hoàn thành câu): đọc số rồi
  // phát "correct" sau cùng.
  const handleCardDrop = (group: number, value: number): void => {
    if (state.answered || state.matched[group]) return;
    const isCorrect = state.groups[group] === value;
    const matchedCount = state.matched.filter(Boolean).length;
    if (!isCorrect) {
      play('incorrect');
      cancelPendingSpeech();
    } else if (matchedCount + 1 >= state.groups.length) {
      speakThenCorrect(value);
    } else {
      play('step');
      speakAfterEffect('step', value);
    }
    score(isCorrect);
    dispatch({ type: 'match', group, value });
  };

  // Missing: thả thẻ số vào ô trống. Đúng thì đọc số rồi phát "correct" sau cùng; sai thì
  // thẻ quay về và tính một lần sai.
  const handleMissingDrop = (value: number): void => {
    if (state.answered) return;
    const isCorrect = value === state.currentNumber;
    if (isCorrect) {
      speakThenCorrect(value);
    } else {
      play('incorrect');
      cancelPendingSpeech();
    }
    score(isCorrect);
    dispatch({ type: 'answer', value });
  };

  // Memory: lật thẻ có tiếng nhẹ. Mỗi cặp giống nhau +1 đúng; mỗi lần lật hai thẻ khác nhau
  // +1 sai và phát âm sai.
  const handleMemoryFlip = (): void => {
    play('press');
  };

  // Lật thẻ: bé phải lật thử mới biết thẻ nào giống nhau, nên MEMORY_FREE_MISTAKES lần lật sai
  // đầu tiên của mỗi câu không làm sói tiến (vẫn có âm sai và vẫn ghi vào thống kê).
  const memoryMismatchRef = useRef(0);
  useEffect(() => {
    memoryMismatchRef.current = 0;
  }, [questionKey]);

  const handleMemoryMismatch = (): void => {
    if (state.answered) return;
    play('incorrect');
    memoryMismatchRef.current += 1;
    score(false, memoryMismatchRef.current > MEMORY_FREE_MISTAKES);
  };

  // Ghép đúng một cặp giữa chừng: hiệu ứng "step" rồi đọc số. Cặp cuối (hoàn thành câu): đọc
  // số rồi phát "correct" sau cùng.
  const handleMemoryPair = (a: number, b: number): void => {
    if (state.answered) return;
    const matchedCount = state.matched.filter(Boolean).length;
    if (matchedCount + 2 >= state.groups.length) {
      speakThenCorrect(state.groups[a]);
    } else {
      play('step');
      speakAfterEffect('step', state.groups[a]);
    }
    score(true);
    dispatch({ type: 'memory', a, b });
  };

  // Share: mỗi viên kẹo đặt được thì hiệu ứng "step" rồi đọc số kẹo đang có trên đĩa đó; viên
  // cuối cùng (mọi đĩa đủ) đọc số rồi phát "correct" sau cùng và tính +1 đúng cho cả câu.
  // Thả vào đĩa đã đủ: âm sai, +1 sai, bạn gấu lắc đầu (ở ShareQuiz).
  const handleSharePlace = (
    _plate: number,
    count: number,
    done: boolean
  ): void => {
    if (state.answered) return;
    if (done) {
      speakThenCorrect(count);
      score(true);
      dispatch({ type: 'answer', value: state.currentNumber });
      return;
    }
    play('step');
    speakAfterEffect('step', count);
  };

  const handleShareOverflow = (): void => {
    if (state.answered) return;
    play('incorrect');
    cancelPendingSpeech();
    score(false);
  };

  // Chạm vào bạn gấu: đọc số kẹo bạn đó cần.
  const handleBearTap = (plate: number): void => {
    const target = state.groups[plate];
    if (target !== undefined) void speak(target);
  };

  const handleObjectPress = (): void => {
    play('press');
  };

  const handleNext = (): void => {
    setRevealedKey(null);
    chase.next();
    dispatch({ type: 'next', enabled: enabledTypes });
  };

  // Bỏ qua câu đang làm: sang câu mới ngay (loại tiếp theo trong túi), không tính đúng hay sai.
  const handleSkip = (): void => {
    if (state.answered) return;
    cancelPendingSpeech();
    revealDelayRef.current = 0;
    setRevealedKey(null);
    play('press');
    chase.next();
    dispatch({ type: 'reset', enabled: enabledTypes });
  };

  const style = { '--screen-bg': `var(--num-bg-${n})` } as CSSProperties;

  return (
    <section className="screen quiz-screen" style={style}>
      {chase.enabled && <ChaseTrack state={chase.state} />}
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
      ) : isShare ? (
        <>
          <div className="compare-top">
            <span className="visually-hidden">Chia kẹo cho các bạn gấu</span>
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
            <LazyShareQuiz
              key={questionKey}
              targets={state.groups}
              answered={state.answered}
              onPlace={handleSharePlace}
              onOverflow={handleShareOverflow}
              onBearTap={handleBearTap}
            />
          </Suspense>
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

      {/* Ẩn khi câu đã xong: lúc đó đã có nút ▶ sang câu tiếp theo. */}
      {!state.answered && (
        // Phải giữ 3 giây mới bỏ qua, để bé không lỡ tay bỏ câu.
        <HoldButton
          className="control-button skip-button"
          aria-label="Giữ 3 giây để bỏ qua câu này"
          onHold={handleSkip}
        >
          <span aria-hidden="true">⏭️</span>
        </HoldButton>
      )}

      {/* Câu cuối của lượt chơi (cô bé về tới nhà): không có nút ▶, màn nghỉ ngơi sẽ hiện sau. */}
      {revealed && !(chase.enabled && chaseWillFinish(chase.state)) && (
        <QuestionDoneOverlay key={questionKey} onNext={handleNext} />
      )}

      {unsupported && (
        <div className="notice" role="status" aria-live="polite">
          <span role="img" aria-label={notice ?? undefined}>
            ⚠️
          </span>
        </div>
      )}

      {revealed && <Fireworks key={state.doneCount} />}
    </section>
  );
}

export default QuizScreen;
