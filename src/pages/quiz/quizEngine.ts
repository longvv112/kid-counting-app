import { MAX_NUMBER, MIN_NUMBER } from '../../shared/logic/numberData';
import {
  pickDistinctEmojis,
  pickQuizEmoji,
} from '../../shared/logic/emojiSets';
import { ALL_QUIZ_TYPES } from '../../shared/logic/quizTypes';
import type { QuizType } from '../../shared/logic/quizTypes';
import { generateScenePlacements } from '../../shared/logic/sceneLayout';
import type { ScenePlacement } from '../../shared/logic/sceneLayout';

export type { QuizType } from '../../shared/logic/quizTypes';

export interface QuizState {
  type: QuizType; // loại câu hỏi hiện tại
  // Số câu đã hoàn thành; chỉ dùng làm key để pháo hoa chạy lại ở mỗi câu.
  // Thống kê đúng/sai cho phụ huynh nằm ở App (useQuizScore).
  doneCount: number;
  currentNumber: number; // 1..10; số đúng của câu hỏi (Share: tổng số kẹo)
  emojiId: string; // id của EmojiType dùng cho câu hỏi hiện tại (Match: loại của nhóm đầu)
  options: number[]; // Count/Listen/Balloon: 3 đáp án khác nhau chứa currentNumber; Match/Missing: 3 thẻ số theo thứ tự hiển thị; loại khác: []
  groups: number[]; // Match: 3 số lượng khác nhau chứa currentNumber; Missing: dãy 4 số liên tiếp chứa currentNumber; Memory: bộ bài 6 thẻ (3 cặp số, đã xáo); Share: số kẹo mỗi bạn gấu cần [trái, phải]; loại khác: []
  scene: ScenePlacement[]; // Count: currentNumber vị trí trong tranh; loại khác: []
  groupEmojiIds: string[]; // Match: loại đồ vật của từng nhóm (khác nhau); loại khác: []
  matched: boolean[]; // Match: nhóm đã được ghép đúng thẻ số; Memory: thẻ đã ghép xong (biến mất), cùng thứ tự với groups; loại khác: []
  answered: boolean; // đã hoàn thành câu (trả lời đúng, ghép đủ, chia đủ); chọn sai không khoá đáp án nào
  // Túi xáo trộn: các loại còn lại của lượt hiện tại (chưa gồm câu này), rút lần lượt từ đầu.
  typeBag: QuizType[];
}

export type QuizAction =
  | { type: 'answer'; value: number }
  // Match: thả thẻ số `value` vào nhóm ở vị trí `group`.
  | { type: 'match'; group: number; value: number }
  // Memory: lật được hai thẻ ở vị trí `a` và `b` trong bộ bài (chỉ gửi khi hai thẻ giống nhau).
  | { type: 'memory'; a: number; b: number }
  | { type: 'next'; enabled: readonly QuizType[] }
  // Bỏ câu hiện tại (kể cả chưa xong), tạo câu mới; dùng khi loại câu hiện tại vừa bị tắt.
  | { type: 'reset'; enabled: readonly QuizType[] };

const OPTION_COUNT = 3;
// Share: số kẹo tối đa mỗi bạn gấu cần (hai bạn khác số nhau, tổng tối đa 9).
const SHARE_MAX = 5;
// Missing: số lượng số trong dãy (gồm cả số còn thiếu).
const MISSING_LENGTH = 4;

/** Chọn số nguyên ngẫu nhiên trong [0, size), an toàn với rng trả về 1 hoặc giá trị lạ. */
function randomIndex(size: number, rng: () => number): number {
  const r = rng();
  const i = Math.floor(r * size) || 0;
  return Math.min(size - 1, Math.max(0, i));
}

/** Số ngẫu nhiên 1..10, khác excludeNumber nếu có. */
function generateQuestionNumber(
  excludeNumber: number | null,
  rng: () => number
): number {
  const candidates: number[] = [];
  for (let n = MIN_NUMBER; n <= MAX_NUMBER; n++) {
    if (n !== excludeNumber) candidates.push(n);
  }
  return candidates[randomIndex(candidates.length, rng)];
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

/** Đúng 3 đáp án: số đúng + 2 số sai khác nhau, thứ tự ngẫu nhiên. */
function generateAnswerOptions(
  correctNumber: number,
  rng: () => number
): number[] {
  const wrong: number[] = [];
  for (let n = MIN_NUMBER; n <= MAX_NUMBER; n++) {
    if (n !== correctNumber) wrong.push(n);
  }
  const options = [correctNumber];
  while (options.length < OPTION_COUNT && wrong.length > 0) {
    options.push(wrong.splice(randomIndex(wrong.length, rng), 1)[0]);
  }
  return shuffle(options, rng);
}

/**
 * Chọn loại câu theo túi xáo trộn: mỗi lượt gồm mọi loại đang bật, xáo ngẫu nhiên, rút lần lượt.
 * Hết lượt thì xáo lượt mới; loại đầu lượt mới khác loại của câu vừa làm, nên không bao giờ có
 * hai câu liền nhau cùng loại (khi bật từ 2 loại). Loại vừa bị tắt được bỏ khỏi túi; loại vừa
 * được bật sẽ có mặt từ lượt sau. Rỗng thì trả "count".
 */
function drawQuizType(
  prev: QuizState | null,
  enabled: readonly QuizType[],
  rng: () => number
): { type: QuizType; typeBag: QuizType[] } {
  if (enabled.length === 0) return { type: 'count', typeBag: [] };
  let bag = (prev?.typeBag ?? []).filter((t) => enabled.includes(t));
  if (bag.length === 0) {
    bag = shuffle(enabled, rng);
    const last = prev?.type;
    if (bag.length > 1 && bag[0] === last) {
      // Đổi loại đầu với một vị trí ngẫu nhiên khác để không lặp câu vừa làm.
      const j = 1 + randomIndex(bag.length - 1, rng);
      [bag[0], bag[j]] = [bag[j], bag[0]];
    }
  }
  return { type: bag[0], typeBag: bag.slice(1) };
}

/** Giá trị đáp án đúng của câu hiện tại. */
export function correctValue(state: QuizState): number {
  return state.currentNumber;
}

/**
 * Thứ tự gọi rng cố định: loại (chỉ khi xáo lượt mới), số, emoji, rồi đáp án/nhóm;
 * Count gọi thêm vị trí trong tranh sau cùng. Match: loại, số, 3 emoji, nhóm, thứ tự thẻ.
 * Missing: loại, số, emoji, vị trí số thiếu trong dãy, 2 thẻ nhiễu, thứ tự thẻ.
 * Balloon: loại, số, emoji, 3 số trên 3 quả bóng.
 * Memory: loại, số, emoji, 3 số, thứ tự bộ bài.
 * Share: loại, số (không dùng), emoji, số kẹo bạn gấu trái, số kẹo bạn gấu phải.
 */
function buildQuestion(
  prev: QuizState | null,
  doneCount: number,
  enabled: readonly QuizType[],
  rng: () => number
): QuizState {
  const { type, typeBag } = drawQuizType(prev, enabled, rng);
  const currentNumber = generateQuestionNumber(
    prev?.currentNumber ?? null,
    rng
  );
  // Phần chung của mọi loại câu; từng loại ghi đè trường riêng.
  const base: QuizState = {
    type,
    typeBag,
    doneCount,
    currentNumber,
    emojiId: '',
    options: [],
    groups: [],
    scene: [],
    groupEmojiIds: [],
    matched: [],
    answered: false,
  };

  if (type === 'match') {
    // 3 nhóm, mỗi nhóm một loại đồ vật khác nhau và một số lượng khác nhau;
    // thẻ số được xáo riêng để không thẳng hàng với nhóm tương ứng.
    const emojis = pickDistinctEmojis(OPTION_COUNT, prev?.emojiId ?? null, rng);
    const groups = generateAnswerOptions(currentNumber, rng);
    return {
      ...base,
      emojiId: emojis[0]?.id ?? '',
      options: shuffle(groups, rng),
      groups,
      groupEmojiIds: emojis.map((e) => e.id),
      matched: groups.map(() => false),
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
      ...base,
      currentNumber: left + right,
      emojiId,
      groups: [left, right],
    };
  }

  if (type === 'memory') {
    // 3 số khác nhau (gồm currentNumber), mỗi số hai thẻ, xáo trộn thành bộ bài 6 thẻ.
    const numbers = generateAnswerOptions(currentNumber, rng);
    const deck = shuffle([...numbers, ...numbers], rng);
    return { ...base, emojiId, groups: deck, matched: deck.map(() => false) };
  }

  if (type === 'missing') {
    // Dãy MISSING_LENGTH số liên tiếp trong 1..10 chứa currentNumber (số còn thiếu) ở vị trí
    // ngẫu nhiên; 2 thẻ nhiễu lấy từ các số nằm ngoài dãy, nên không trùng số đang hiện.
    // Vị trí hợp lệ: số đầu dãy >= MIN_NUMBER và số cuối dãy <= MAX_NUMBER.
    const lo = Math.max(0, currentNumber - (MAX_NUMBER - MISSING_LENGTH + 1));
    const hi = Math.min(MISSING_LENGTH - 1, currentNumber - MIN_NUMBER);
    const position = lo + randomIndex(hi - lo + 1, rng);
    const start = currentNumber - position;
    const sequence = Array.from(
      { length: MISSING_LENGTH },
      (_, i) => start + i
    );
    const outside: number[] = [];
    for (let k = MIN_NUMBER; k <= MAX_NUMBER; k++) {
      if (!sequence.includes(k)) outside.push(k);
    }
    const cards = [currentNumber];
    while (cards.length < OPTION_COUNT && outside.length > 0) {
      cards.push(outside.splice(randomIndex(outside.length, rng), 1)[0]);
    }
    return { ...base, emojiId, options: shuffle(cards, rng), groups: sequence };
  }

  // Count, Listen (nhận biết số) và Balloon (bắt bóng số) cùng dùng 3 chữ số làm đáp án.
  const options = generateAnswerOptions(currentNumber, rng);
  const scene =
    type === 'count' ? generateScenePlacements(currentNumber, rng) : [];
  return { ...base, emojiId, options, scene };
}

export function createQuizState(
  enabled: readonly QuizType[] = ALL_QUIZ_TYPES,
  rng: () => number = Math.random
): QuizState {
  return buildQuestion(null, 0, enabled, rng);
}

/** Hoàn thành câu: đánh dấu xong và tăng doneCount (pháo hoa chạy lại ở câu mới). */
function complete(state: QuizState, patch: Partial<QuizState> = {}): QuizState {
  return { ...state, ...patch, answered: true, doneCount: state.doneCount + 1 };
}

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case 'answer': {
      // Match và Memory trả lời bằng action riêng.
      if (state.answered || state.type === 'match' || state.type === 'memory')
        return state;
      // Sai: không đổi gì, mọi đáp án vẫn chọn được (không đánh dấu đáp án sai).
      return action.value === correctValue(state) ? complete(state) : state;
    }
    case 'match': {
      if (state.type !== 'match' || state.answered) return state;
      const { group, value } = action;
      if (group < 0 || group >= state.groups.length || state.matched[group])
        return state;
      // Sai: thẻ quay về chỗ cũ, state không đổi.
      if (state.groups[group] !== value) return state;
      const matched = state.matched.map((m, i) => m || i === group);
      return matched.every(Boolean)
        ? complete(state, { matched })
        : { ...state, matched };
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
      const matched = state.matched.map((m, i) => m || i === a || i === b);
      return matched.every(Boolean)
        ? complete(state, { matched })
        : { ...state, matched };
    }
    case 'next': {
      if (!state.answered) return state;
      return buildQuestion(state, state.doneCount, action.enabled, Math.random);
    }
    case 'reset': {
      return buildQuestion(state, state.doneCount, action.enabled, Math.random);
    }
    default:
      return state;
  }
}
