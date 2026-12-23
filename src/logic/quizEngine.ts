import { MAX_NUMBER, MIN_NUMBER } from './numberData';
import { pickDistinctEmojis, pickQuizEmoji } from './emojiSets';
import { ALL_QUIZ_TYPES } from './quizTypes';
import type { QuizType } from './quizTypes';
import { generateScenePlacements } from './sceneLayout';
import type { ScenePlacement } from './sceneLayout';

export type { QuizType } from './quizTypes';

export interface QuizState {
  type: QuizType; // loại câu hỏi hiện tại
  correctCount: number; // >= 0
  wrongCount: number; // >= 0
  currentNumber: number; // 1..10; số đúng của câu hỏi
  emojiId: string; // id của EmojiType dùng cho câu hỏi hiện tại (Match: loại của nhóm đầu)
  options: number[]; // Count/Listen/Balloon: 3 đáp án khác nhau chứa currentNumber; Match/Missing: 3 thẻ số theo thứ tự hiển thị
  groups: number[]; // Match: 3 số lượng khác nhau chứa currentNumber; Missing: dãy 5 số liên tiếp chứa currentNumber; Memory: bộ bài 6 thẻ (3 cặp số, đã xáo); Share: số kẹo mỗi bạn gấu cần [trái, phải]; loại khác: []
  scene: ScenePlacement[]; // Count: currentNumber vị trí trong tranh; loại khác: []
  groupEmojiIds: string[]; // Match: loại đồ vật của từng nhóm (khác nhau); loại khác: []
  matched: boolean[]; // Match: nhóm đã được ghép đúng thẻ số; Memory: thẻ đã ghép xong (biến mất), cùng thứ tự với groups; loại khác: []
  answered: boolean; // đã trả lời đúng (Match: đã ghép đủ); chọn sai không khoá đáp án nào
  // Kết quả lần chọn gần nhất; không hiển thị, chỉ dùng để bật pháo giấy khi đúng.
  feedback: 'correct' | 'incorrect' | null;
}

export type QuizAction =
  | { type: 'answer'; value: number }
  // Match: thả thẻ số `value` vào nhóm ở vị trí `group`.
  | { type: 'match'; group: number; value: number }
  // Memory: lật được hai thẻ ở vị trí `a` và `b` trong bộ bài (chỉ gửi khi hai thẻ giống nhau).
  | { type: 'memory'; a: number; b: number }
  | { type: 'next'; enabled: readonly QuizType[] };

const OPTION_COUNT = 3;
// Share: số kẹo tối đa mỗi bạn gấu cần (hai bạn khác số nhau, tổng tối đa 9).
const SHARE_MAX = 5;

/** Chọn số nguyên ngẫu nhiên trong [0, size), an toàn với rng trả về 1 hoặc giá trị lạ. */
function randomIndex(size: number, rng: () => number): number {
  const r = rng();
  const i = Math.floor(r * size) || 0;
  return Math.min(size - 1, Math.max(0, i));
}

/** Số ngẫu nhiên min..10, khác excludeNumber nếu có. */
export function generateQuestionNumber(
  excludeNumber: number | null,
  rng: () => number = Math.random,
  min: number = MIN_NUMBER
): number {
  const candidates: number[] = [];
  for (let n = min; n <= MAX_NUMBER; n++) {
    if (n !== excludeNumber) candidates.push(n);
  }
  return candidates[randomIndex(candidates.length, rng)];
}

/** Đúng 3 đáp án: số đúng + 2 số sai khác nhau, thứ tự ngẫu nhiên. */
export function generateAnswerOptions(
  correctNumber: number,
  rng: () => number = Math.random
): number[] {
  const wrong: number[] = [];
  for (let n = MIN_NUMBER; n <= MAX_NUMBER; n++) {
    if (n !== correctNumber) wrong.push(n);
  }
  const options = [correctNumber];
  while (options.length < OPTION_COUNT && wrong.length > 0) {
    options.push(wrong.splice(randomIndex(wrong.length, rng), 1)[0]);
  }
  // Fisher-Yates shuffle
  for (let i = options.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1, rng);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

/** Bản sao đã xáo trộn (Fisher-Yates). */
function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1, rng);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Chọn đều một loại trong enabled; rỗng thì trả "count". */
export function generateQuizType(
  enabled: readonly QuizType[] = ALL_QUIZ_TYPES,
  rng: () => number = Math.random
): QuizType {
  if (enabled.length === 0) return 'count';
  return enabled[randomIndex(enabled.length, rng)];
}

/** Giá trị đáp án đúng của câu hiện tại. */
export function correctValue(state: QuizState): number {
  return state.currentNumber;
}

/**
 * Thứ tự gọi rng cố định: loại, số, emoji, rồi đáp án/nhóm;
 * Count gọi thêm vị trí trong tranh sau cùng. Match: loại, số, 3 emoji, nhóm, thứ tự thẻ.
 * Missing: loại, số, emoji, vị trí số thiếu trong dãy, 2 thẻ nhiễu, thứ tự thẻ.
 * Balloon: loại, số, emoji, 3 số trên 3 quả bóng.
 * Memory: loại, số, emoji, 3 số, thứ tự bộ bài.
 * Share: loại, số (không dùng), emoji, số kẹo bạn gấu trái, số kẹo bạn gấu phải.
 */
function buildQuestion(
  prev: QuizState | null,
  correctCount: number,
  wrongCount: number,
  enabled: readonly QuizType[],
  rng: () => number
): QuizState {
  const type = generateQuizType(enabled, rng);
  const currentNumber = generateQuestionNumber(
    prev?.currentNumber ?? null,
    rng
  );
  if (type === 'match') {
    // 3 nhóm, mỗi nhóm một loại đồ vật khác nhau và một số lượng khác nhau;
    // thẻ số được xáo riêng để không thẳng hàng với nhóm tương ứng.
    const emojis = pickDistinctEmojis(OPTION_COUNT, prev?.emojiId ?? null, rng);
    const groups = generateAnswerOptions(currentNumber, rng);
    const cards = shuffle(groups, rng);
    return {
      type,
      correctCount,
      wrongCount,
      currentNumber,
      emojiId: emojis[0]?.id ?? '',
      options: cards,
      groups,
      scene: [],
      groupEmojiIds: emojis.map((e) => e.id),
      matched: groups.map(() => false),
      answered: false,
      feedback: null,
    };
  }
  const emojiId = pickQuizEmoji(prev?.emojiId ?? null, rng).id;
  if (type === 'share') {
    // Hai bạn gấu cần hai số kẹo khác nhau trong 1..5; đống kẹo có đúng bằng tổng.
    // currentNumber là tổng số kẹo: câu hoàn thành khi đặt hết kẹo (action "answer" với giá trị này).
    const left = 1 + randomIndex(SHARE_MAX, rng);
    const others = Array.from({ length: SHARE_MAX }, (_, i) => i + 1).filter(
      (v) => v !== left
    );
    const right = others[randomIndex(others.length, rng)];
    return {
      type,
      correctCount,
      wrongCount,
      currentNumber: left + right,
      emojiId,
      options: [],
      groups: [left, right],
      scene: [],
      groupEmojiIds: [],
      matched: [],
      answered: false,
      feedback: null,
    };
  }
  if (type === 'memory') {
    // 3 số khác nhau (gồm currentNumber), mỗi số hai thẻ, xáo trộn thành bộ bài 6 thẻ.
    const numbers = generateAnswerOptions(currentNumber, rng);
    const deck = shuffle([...numbers, ...numbers], rng);
    return {
      type,
      correctCount,
      wrongCount,
      currentNumber,
      emojiId,
      options: [],
      groups: deck,
      scene: [],
      groupEmojiIds: [],
      matched: deck.map(() => false),
      answered: false,
      feedback: null,
    };
  }
  if (type === 'balloon') {
    // 3 quả bóng mang 3 số khác nhau, trong đó có currentNumber (số bé cần bắt).
    return {
      type,
      correctCount,
      wrongCount,
      currentNumber,
      emojiId,
      options: generateAnswerOptions(currentNumber, rng),
      groups: [],
      scene: [],
      groupEmojiIds: [],
      matched: [],
      answered: false,
      feedback: null,
    };
  }
  if (type === 'missing') {
    // Dãy 5 số liên tiếp trong 1..10 chứa currentNumber (số còn thiếu) ở vị trí ngẫu nhiên;
    // 2 thẻ nhiễu lấy từ các số nằm ngoài dãy, nên không trùng số đang hiện trên tàu.
    const lo = Math.max(0, currentNumber - 6);
    const hi = Math.min(4, currentNumber - 1);
    const position = lo + randomIndex(hi - lo + 1, rng);
    const start = currentNumber - position;
    const sequence = Array.from({ length: 5 }, (_, i) => start + i);
    const outside: number[] = [];
    for (let k = MIN_NUMBER; k <= MAX_NUMBER; k++) {
      if (!sequence.includes(k)) outside.push(k);
    }
    const cards = [currentNumber];
    while (cards.length < OPTION_COUNT && outside.length > 0) {
      cards.push(outside.splice(randomIndex(outside.length, rng), 1)[0]);
    }
    return {
      type,
      correctCount,
      wrongCount,
      currentNumber,
      emojiId,
      options: shuffle(cards, rng),
      groups: sequence,
      scene: [],
      groupEmojiIds: [],
      matched: [],
      answered: false,
      feedback: null,
    };
  }
  // Count và Listen (nhận biết số) cùng dùng 3 chữ số làm đáp án.
  const choices = generateAnswerOptions(currentNumber, rng);
  const scene =
    type === 'count' ? generateScenePlacements(currentNumber, rng) : [];
  return {
    type,
    correctCount,
    wrongCount,
    currentNumber,
    emojiId,
    options: choices,
    groups: [],
    scene,
    groupEmojiIds: [],
    matched: [],
    answered: false,
    feedback: null,
  };
}

export function createQuizState(
  enabled: readonly QuizType[] = ALL_QUIZ_TYPES,
  rng: () => number = Math.random
): QuizState {
  return buildQuestion(null, 0, 0, enabled, rng);
}

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case 'answer': {
      // Match và Memory trả lời bằng action riêng.
      if (state.answered || state.type === 'match' || state.type === 'memory') {
        return state;
      }
      if (action.value === correctValue(state)) {
        return {
          ...state,
          correctCount: state.correctCount + 1,
          answered: true,
          feedback: 'correct',
        };
      }
      // Sai: đặt lại câu trả lời, mọi đáp án vẫn chọn được (không đánh dấu đáp án sai).
      return {
        ...state,
        wrongCount: state.wrongCount + 1,
        feedback: 'incorrect',
      };
    }
    case 'match': {
      if (state.type !== 'match' || state.answered) return state;
      const { group, value } = action;
      if (group < 0 || group >= state.groups.length || state.matched[group])
        return state;
      if (state.groups[group] === value) {
        // Đúng: mỗi thẻ ghép đúng +1; ghép đủ thì kết thúc câu và bật pháo giấy.
        const matched = state.matched.map((m, i) => m || i === group);
        const done = matched.every(Boolean);
        return {
          ...state,
          matched,
          correctCount: state.correctCount + 1,
          answered: done,
          feedback: done ? 'correct' : null,
        };
      }
      // Sai: +1 sai, thẻ quay về chỗ cũ. feedback giữ null để pháo giấy chỉ bật khi ghép đủ.
      return { ...state, wrongCount: state.wrongCount + 1, feedback: null };
    }
    case 'memory': {
      if (state.type !== 'memory' || state.answered) return state;
      const { a, b } = action;
      const size = state.groups.length;
      const valid =
        a !== b &&
        a >= 0 &&
        b >= 0 &&
        a < size &&
        b < size &&
        !state.matched[a] &&
        !state.matched[b] &&
        state.groups[a] === state.groups[b];
      if (!valid) return state;
      // Mỗi cặp ghép đúng +1; ghép hết bộ bài thì kết thúc câu và bật pháo giấy.
      const matched = state.matched.map((m, i) => m || i === a || i === b);
      const done = matched.every(Boolean);
      return {
        ...state,
        matched,
        correctCount: state.correctCount + 1,
        answered: done,
        feedback: done ? 'correct' : null,
      };
    }
    case 'next': {
      if (!state.answered) return state;
      return buildQuestion(
        state,
        state.correctCount,
        state.wrongCount,
        action.enabled,
        Math.random
      );
    }
    default:
      return state;
  }
}
