// Kiểm tra nét tô của bé theo các điểm mốc trên nét mẫu (digitStrokes). Logic thuần, không
// phụ thuộc giao diện; tọa độ cùng hệ với DigitLayout.
//
// Quy tắc:
// - Mỗi nét có các điểm mốc cách đều nhau trên nét mẫu. Bé phải chạm gần điểm bắt đầu của nét
//   hiện tại, rồi đi qua lần lượt các điểm mốc theo đúng thứ tự (đi ngược chiều không tính).
// - Nhấc tay giữa chừng thì giữ tiến độ; đặt tay lại gần điểm mốc đã tới để viết tiếp.
// - Đi lệch khỏi nét mẫu quá OFF_PATH thì nét hiện tại bị hủy, bé tô lại nét đó từ đầu.
//   Không tính sai.
// - Đi hết điểm mốc của nét cuối cùng thì xong số.

import type { Point, Stroke } from './digitStrokes';

/** Khoảng cách giữa hai điểm mốc liên tiếp trên nét. */
const CHECKPOINT_STEP = 8;
/** Bán kính quanh điểm mốc được tính là đã đi qua. */
const REACH = 13;
/** Bán kính quanh điểm bắt đầu (hoặc điểm đã tới) để đặt tay bắt đầu hoặc viết tiếp. */
const START_RADIUS = 20;
/** Đi xa nét mẫu hơn chừng này thì hủy nét. Khung chữ số rộng 100. */
const OFF_PATH = 18;
/** Chia nhỏ đoạn di chuyển nhanh để không bỏ sót điểm mốc. */
const MOVE_STEP = 3;

export type TraceEvent =
  | { kind: 'none' }
  /** Bắt đầu hoặc viết tiếp nét hiện tại. */
  | { kind: 'start' }
  /** Đặt tay sai chỗ (không gần điểm bắt đầu): không làm gì, giao diện có thể nhắc chấm xanh. */
  | { kind: 'miss-start' }
  /** Đi lệch: nét hiện tại bị hủy. */
  | { kind: 'off-path' }
  /** Xong nét `stroke`; `complete` là xong cả số. */
  | { kind: 'stroke-done'; stroke: number; complete: boolean };

export interface TraceState {
  /** Nét đang tô (bằng số nét khi đã xong). */
  stroke: number;
  /** Chỉ số điểm mốc tiếp theo cần tới trên nét đang tô. */
  next: number;
  /** Đang đặt tay và tô hợp lệ. */
  active: boolean;
  /** Điểm cuối cùng đã xử lý khi đang tô (để chia nhỏ đoạn di chuyển). */
  last: Point | null;
}

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

export class TraceEngine {
  private readonly strokes: Stroke[];
  private readonly checkpoints: Point[][];
  state: TraceState = { stroke: 0, next: 0, active: false, last: null };

  constructor(strokes: Stroke[]) {
    this.strokes = strokes;
    this.checkpoints = strokes.map((s) => {
      const every = Math.max(1, Math.round(CHECKPOINT_STEP / 2));
      const cps = s.filter((_, i) => i % every === 0);
      const end = s[s.length - 1];
      if (cps[cps.length - 1] !== end) cps.push(end);
      return cps;
    });
  }

  get strokeCount(): number {
    return this.strokes.length;
  }

  get done(): boolean {
    return this.state.stroke >= this.strokes.length;
  }

  /** Tỉ lệ đã đi trên nét hiện tại (0..1), để giao diện vẽ phần đã đúng. */
  get progress(): number {
    if (this.done) return 1;
    const cps = this.checkpoints[this.state.stroke];
    return cps.length <= 1
      ? 0
      : Math.max(0, this.state.next - 1) / (cps.length - 1);
  }

  /** Điểm tay cần đặt để bắt đầu (hoặc viết tiếp) nét hiện tại. */
  get anchor(): Point | null {
    if (this.done) return null;
    const cps = this.checkpoints[this.state.stroke];
    return cps[Math.max(0, this.state.next - 1)];
  }

  reset(): void {
    this.state = { stroke: 0, next: 0, active: false, last: null };
  }

  down(p: Point): TraceEvent {
    const anchor = this.anchor;
    if (!anchor) return { kind: 'none' };
    if (dist(p, anchor) > START_RADIUS) return { kind: 'miss-start' };
    if (this.state.next === 0) this.state.next = 1;
    this.state.active = true;
    this.state.last = p;
    return { kind: 'start' };
  }

  move(p: Point): TraceEvent {
    if (!this.state.active || this.done) return { kind: 'none' };
    const from = this.state.last ?? p;
    const steps = Math.max(1, Math.ceil(dist(from, p) / MOVE_STEP));
    for (let i = 1; i <= steps; i++) {
      const q = {
        x: from.x + ((p.x - from.x) * i) / steps,
        y: from.y + ((p.y - from.y) * i) / steps,
      };
      const ev = this.step(q);
      if (ev.kind !== 'none') return ev;
    }
    return { kind: 'none' };
  }

  /** Nhấc tay: giữ tiến độ của nét hiện tại. */
  up(): void {
    this.state.active = false;
    this.state.last = null;
  }

  private step(q: Point): TraceEvent {
    this.state.last = q;
    const stroke = this.strokes[this.state.stroke];
    let nearest = Infinity;
    for (const s of stroke) nearest = Math.min(nearest, dist(q, s));
    if (nearest > OFF_PATH) {
      this.state = {
        stroke: this.state.stroke,
        next: 0,
        active: false,
        last: null,
      };
      return { kind: 'off-path' };
    }
    const cps = this.checkpoints[this.state.stroke];
    while (
      this.state.next < cps.length &&
      dist(q, cps[this.state.next]) <= REACH
    ) {
      this.state.next += 1;
    }
    if (this.state.next >= cps.length) {
      const finished = this.state.stroke;
      this.state = { stroke: finished + 1, next: 0, active: false, last: null };
      return { kind: 'stroke-done', stroke: finished, complete: this.done };
    }
    return { kind: 'none' };
  }
}
