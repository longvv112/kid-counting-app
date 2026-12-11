import { MAX_NUMBER, MIN_NUMBER } from "./numberData";
import { pickDistinctEmojis, pickQuizEmoji } from "./emojiSets";
import { ALL_QUIZ_TYPES } from "./quizTypes";
import type { QuizType } from "./quizTypes";
import { generateScenePlacements } from "./sceneLayout";
import type { ScenePlacement } from "./sceneLayout";

export type { QuizType } from "./quizTypes";

export type CompareDirection = "more" | "less";

export interface QuizState {
  type: QuizType; // loại câu hỏi hiện tại
  correctCount: number; // >= 0
  wrongCount: number; // >= 0
  currentNumber: number; // 1..10; Compare: Larger_Count (2..10)
  emojiId: string; // id của EmojiType dùng cho câu hỏi hiện tại (Match: loại của nhóm đầu)
  options: number[]; // Count: 3 đáp án khác nhau chứa currentNumber; Match: 3 thẻ số theo thứ tự hiển thị; Listen/Compare: []
  groups: number[]; // Listen/Match: 3 số lượng khác nhau chứa currentNumber; Compare: 2 Group_Count theo vị trí; Count: []
  direction: CompareDirection | null; // chỉ khác null khi type === "compare"
  scene: ScenePlacement[]; // Count: currentNumber vị trí trong tranh; loại khác: []
  groupEmojiIds: string[]; // Match: loại đồ vật của từng nhóm (khác nhau); loại khác: []
  matched: boolean[]; // Match: nhóm đã được ghép đúng thẻ số; loại khác: []
  answered: boolean; // đã trả lời đúng (Match: đã ghép đủ); chọn sai không khoá đáp án nào
  // Kết quả lần chọn gần nhất; không hiển thị, chỉ dùng để bật pháo giấy khi đúng.
  feedback: "correct" | "incorrect" | null;
}

export type QuizAction =
  | { type: "answer"; value: number }
  // Match: thả thẻ số `value` vào nhóm ở vị trí `group`.
  | { type: "match"; group: number; value: number }
  | { type: "next"; enabled: readonly QuizType[] };

const OPTION_COUNT = 3;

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
  if (enabled.length === 0) return "count";
  return enabled[randomIndex(enabled.length, rng)];
}

/** Giá trị đáp án đúng của câu hiện tại. */
export function correctValue(state: QuizState): number {
  if (state.type === "compare" && state.direction && state.groups.length > 0) {
    return state.direction === "more"
      ? Math.max(...state.groups)
      : Math.min(...state.groups);
  }
  return state.currentNumber;
}

/**
 * Thứ tự gọi rng cố định: loại, số, emoji, rồi đáp án/nhóm (Compare: nhỏ hơn, vị trí, hướng);
 * Count gọi thêm vị trí trong tranh sau cùng. Match: loại, số, 3 emoji, nhóm, thứ tự thẻ.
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
    rng,
    type === "compare" ? 2 : MIN_NUMBER
  );
  if (type === "match") {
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
      emojiId: emojis[0]?.id ?? "",
      options: cards,
      groups,
      direction: null,
      scene: [],
      groupEmojiIds: emojis.map((e) => e.id),
      matched: groups.map(() => false),
      answered: false,
      feedback: null,
    };
  }
  const emojiId = pickQuizEmoji(prev?.emojiId ?? null, rng).id;
  if (type === "compare") {
    const smaller = 1 + randomIndex(currentNumber - 1, rng);
    const largerFirst = randomIndex(2, rng) === 0;
    const direction: CompareDirection = randomIndex(2, rng) === 0 ? "more" : "less";
    return {
      type,
      correctCount,
      wrongCount,
      currentNumber,
      emojiId,
      options: [],
      groups: largerFirst ? [currentNumber, smaller] : [smaller, currentNumber],
      direction,
      scene: [],
      groupEmojiIds: [],
      matched: [],
      answered: false,
      feedback: null,
    };
  }
  const choices = generateAnswerOptions(currentNumber, rng);
  const scene = type === "count" ? generateScenePlacements(currentNumber, rng) : [];
  return {
    type,
    correctCount,
    wrongCount,
    currentNumber,
    emojiId,
    options: type === "count" ? choices : [],
    groups: type === "listen" ? choices : [],
    direction: null,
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
    case "answer": {
      // Match trả lời bằng action "match".
      if (state.answered || state.type === "match") {
        return state;
      }
      if (action.value === correctValue(state)) {
        return {
          ...state,
          correctCount: state.correctCount + 1,
          answered: true,
          feedback: "correct",
        };
      }
      // Sai: đặt lại câu trả lời, mọi đáp án vẫn chọn được (không đánh dấu đáp án sai).
      return {
        ...state,
        wrongCount: state.wrongCount + 1,
        feedback: "incorrect",
      };
    }
    case "match": {
      if (state.type !== "match" || state.answered) return state;
      const { group, value } = action;
      if (group < 0 || group >= state.groups.length || state.matched[group]) return state;
      if (state.groups[group] === value) {
        // Đúng: mỗi thẻ ghép đúng +1; ghép đủ thì kết thúc câu và bật pháo giấy.
        const matched = state.matched.map((m, i) => m || i === group);
        const done = matched.every(Boolean);
        return {
          ...state,
          matched,
          correctCount: state.correctCount + 1,
          answered: done,
          feedback: done ? "correct" : null,
        };
      }
      // Sai: +1 sai, thẻ quay về chỗ cũ. feedback giữ null để pháo giấy chỉ bật khi ghép đủ.
      return { ...state, wrongCount: state.wrongCount + 1, feedback: null };
    }
    case "next": {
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
