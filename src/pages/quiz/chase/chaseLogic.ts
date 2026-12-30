// Logic thuần của trò "cô bé quàng khăn đỏ chạy trốn chó sói" ở màn Chơi.
//
// Cô bé và chó sói cùng chạy trên một đường dài `max` bước; nhà bà ở bước `max`.
// - Xong câu: cô bé chạy tới DELTA_FIRST_TRY bước nếu chưa sai lần nào trong câu, ngược lại tới
//   DELTA_RETRY bước. Sói đứng yên.
// - Chọn sai: sói tiến thêm DELTA_WRONG bước về phía cô bé. Cô bé đứng yên.
// - Cô bé tới bước `max`: về nhà bà, kết thúc lượt chơi (bé nghỉ ngơi).
// - Sói đuổi kịp cô bé (wolf ≥ girl): bị bắt, kết thúc lượt chơi.
// Sau khi kết thúc chỉ tải lại trang mới chơi lại; không có "ván mới".
//
// Độ dài lượt chơi do phụ huynh chọn bằng "số câu đúng cần đạt" (goal, xem shared/logic/chaseGoals):
// bé đúng ngay lần đầu goal câu liên tiếp thì chạy được goal × DELTA_FIRST_TRY bước và về nhà, nên
// đường dài thêm (goal × DELTA_FIRST_TRY) bước so với chỗ cô bé xuất phát. Câu sai làm bé phải làm
// thêm câu (đúng sau khi sai chỉ được DELTA_RETRY). Khoảng cách xuất phát (start) tăng theo độ dài
// để vài câu sai liên tiếp không kết thúc lượt chơi quá sớm.
//
// Mô phỏng 4.000 lượt cho mỗi bé (mỗi câu 25 giây, mỗi lần sai thêm 3 giây). Thời gian (phút) và tỉ
// lệ bị bắt, bé đúng ngay lần đầu 90% / 75% / 60% / 40% / đoán bừa:
//   goal  6 (đường 18, xuất phát 6):  2,8 / 3,1 / 3,4 / 3,9 (11%) / 2,9 (65%)
//   goal 10 (đường 27, xuất phát 7):  4,5 / 5,1 / 5,7 / 6,4 (9%)  / 4,1 (76%)
//   goal 20 (đường 48, xuất phát 8):  9,0 / 10,0 / 11,2 / 12,7 (9%) / 5,8 (90%)
//   goal 30 (đường 70, xuất phát 10): 13,5 / 15,0 / 16,8 / 19,5 (5%) / 7,9 (93%)
//   goal 40 (đường 92, xuất phát 12): 18,0 / 20,0 / 22,4 / 26,3 (2%) / 9,4 (96%)
// Thời gian mỗi câu 20 hoặc 30 giây thì kết quả thấp hơn hoặc cao hơn khoảng 20%.

/** Sói xuất phát ở đầu đường. */
export const WOLF_START = 0;
/** Cô bé tiến bao nhiêu bước khi câu đúng ngay lần đầu. */
export const DELTA_FIRST_TRY = 2;
/** Cô bé tiến bao nhiêu bước khi câu đúng sau khi đã sai ít nhất một lần. */
export const DELTA_RETRY = 1;
/** Sói tiến bao nhiêu bước mỗi lần bé chọn sai. */
export const DELTA_WRONG = 1;
/** Khoảng cách từ mức này trở xuống thì sói "sắp bắt được" (hiệu ứng run). */
export const DANGER_AT = 3;
/**
 * Câu Lật thẻ: bé phải lật thử mới biết thẻ nào giống nhau, nên mỗi câu được miễn chừng này lần
 * lật sai đầu tiên (không làm sói tiến và vẫn được thưởng đúng ngay lần đầu).
 */
export const MEMORY_FREE_MISTAKES = 2;

/** Khoảng cách xuất phát giữa sói và cô bé theo từng mức goal. */
const START_FOR_GOAL: Readonly<Record<number, number>> = {
  6: 6,
  10: 7,
  20: 8,
  30: 10,
  40: 12,
};
const DEFAULT_START = 7;

export interface ChaseConfig {
  /** Độ dài đường (vị trí nhà bà). */
  max: number;
  /** Vị trí xuất phát của cô bé (cũng là khoảng cách ban đầu tới sói). */
  start: number;
}

/** Độ dài đường và vị trí xuất phát cho mức `goal` câu đúng cần đạt. */
export function chaseConfigFor(goal: number): ChaseConfig {
  const start = START_FOR_GOAL[goal] ?? DEFAULT_START;
  return { max: start + goal * DELTA_FIRST_TRY, start };
}

export interface ChaseState {
  /** Độ dài đường: cô bé về nhà khi tới vị trí này. */
  max: number;
  /** Vị trí cô bé, từ 0 tới `max`. */
  girl: number;
  /** Vị trí sói, từ 0 tới vị trí cô bé. */
  wolf: number;
  /** Số lần sai (được tính) trong câu hiện tại. */
  wrongInQuestion: number;
  /** Câu hiện tại đã được tính điểm: tránh cộng hai lần khi màn Chơi dựng lại. */
  settled: boolean;
  /** Cô bé đã tới nhà bà: hết lượt chơi. */
  reachedHome: boolean;
  /** Sói đã bắt được cô bé: hết lượt chơi. */
  caught: boolean;
  /** Tăng mỗi lần sai / mỗi lần tiến: để giao diện chạy lại hiệu ứng (sói chồm, cô bé nhảy). */
  wrongTick: number;
  gainTick: number;
  /** Số câu đã hoàn thành trong lượt này và số câu trong đó đúng ngay lần đầu (cho màn phụ huynh). */
  questionsDone: number;
  firstTryDone: number;
}

export type ChaseAction =
  | { type: 'wrong' }
  | { type: 'done' }
  | { type: 'next' }
  | { type: 'restart'; goal: number };

/** Trạng thái đầu lượt chơi cho mức `goal`. */
export function createChaseState(goal: number): ChaseState {
  const { max, start } = chaseConfigFor(goal);
  return {
    max,
    girl: start,
    wolf: WOLF_START,
    wrongInQuestion: 0,
    settled: false,
    reachedHome: false,
    caught: false,
    wrongTick: 0,
    gainTick: 0,
    questionsDone: 0,
    firstTryDone: 0,
  };
}

/** Khoảng cách giữa sói và cô bé (số bước). */
export function chaseGap(state: ChaseState): number {
  return state.girl - state.wolf;
}

function gainFor(state: ChaseState): number {
  return state.wrongInQuestion === 0 ? DELTA_FIRST_TRY : DELTA_RETRY;
}

/**
 * Câu hiện tại mà xong thì cô bé về tới nhà (hoặc đã về): giao diện dùng để không hiện nút ▶
 * sang câu kế, vì lượt chơi kết thúc ngay sau câu này.
 */
export function chaseWillFinish(state: ChaseState): boolean {
  if (state.reachedHome) return true;
  if (state.caught || state.settled) return false;
  return state.girl + gainFor(state) >= state.max;
}

export function chaseReducer(
  state: ChaseState,
  action: ChaseAction
): ChaseState {
  switch (action.type) {
    case 'wrong': {
      // Câu đã tính điểm hoặc đã hết lượt: bỏ qua.
      if (state.caught || state.settled) return state;
      const wolf = Math.min(state.girl, state.wolf + DELTA_WRONG);
      return {
        ...state,
        wolf,
        wrongInQuestion: state.wrongInQuestion + 1,
        wrongTick: state.wrongTick + 1,
        caught: wolf >= state.girl,
      };
    }
    case 'done': {
      if (state.caught || state.settled) return state;
      const girl = Math.min(state.max, state.girl + gainFor(state));
      return {
        ...state,
        girl,
        settled: true,
        reachedHome: girl >= state.max,
        gainTick: state.gainTick + 1,
        questionsDone: state.questionsDone + 1,
        firstTryDone:
          state.firstTryDone + (state.wrongInQuestion === 0 ? 1 : 0),
      };
    }
    case 'next': {
      // Hết lượt chơi (bị bắt hoặc về tới nhà): không sang câu kế nữa.
      if (state.caught || state.reachedHome) return state;
      return { ...state, wrongInQuestion: 0, settled: false };
    }
    case 'restart':
      return createChaseState(action.goal);
    default:
      return state;
  }
}
