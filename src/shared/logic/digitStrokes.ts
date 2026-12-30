// Nét viết của các chữ số 0..9 theo mẫu chữ số viết tay phổ biến trong vở tập viết lớp 1,
// dùng cho phần tô số (TracePad). Mỗi chữ số nằm trong khung DIGIT_W × DIGIT_H (đơn vị tùy ý,
// y hướng xuống) và gồm một hoặc vài nét theo đúng thứ tự viết. Mỗi nét dựng từ đoạn thẳng
// và cung elip, rồi lấy mẫu thành dãy điểm cách đều nhau.

export interface Point {
  x: number;
  y: number;
}

/** Một nét viết: dãy điểm theo chiều viết, cách nhau khoảng SAMPLE_STEP. */
export type Stroke = Point[];

export interface DigitLayout {
  width: number;
  height: number;
  /** Mọi nét theo thứ tự viết (số 10: các nét của "1" rồi của "0"). */
  strokes: Stroke[];
}

export const DIGIT_W = 100;
export const DIGIT_H = 140;
/** Khoảng cách giữa hai điểm mẫu liên tiếp trên nét. */
const SAMPLE_STEP = 2;
/** Số 10: khoảng cách giữa hai chữ số. */
const TEN_GAP = 10;

type Segment =
  | { kind: 'line'; to: Point }
  // Cung elip tâm (cx, cy), bán trục rx, ry, từ góc `from` tới góc `to` (độ). Góc 0 hướng
  // sang phải, 90 hướng xuống; góc tăng là đi theo chiều kim đồng hồ trên màn hình.
  | {
      kind: 'arc';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      from: number;
      to: number;
    };

const line = (x: number, y: number): Segment => ({
  kind: 'line',
  to: { x, y },
});
const arc = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number
): Segment => ({
  kind: 'arc',
  cx,
  cy,
  rx,
  ry,
  from,
  to,
});

function arcPoint(s: Extract<Segment, { kind: 'arc' }>, deg: number): Point {
  const r = (deg * Math.PI) / 180;
  return { x: s.cx + s.rx * Math.cos(r), y: s.cy + s.ry * Math.sin(r) };
}

/**
 * Dựng một nét từ điểm bắt đầu và các đoạn nối tiếp nhau. Cung bắt đầu tại điểm trên elip
 * ứng với góc `from` (nét tự nối thẳng tới đó nếu chưa đứng sẵn ở điểm này).
 */
function stroke(start: Point | null, ...segments: Segment[]): Stroke {
  const raw: Point[] = [];
  if (start) raw.push(start);
  for (const s of segments) {
    if (s.kind === 'line') {
      raw.push(s.to);
    } else {
      const steps = Math.max(8, Math.ceil(Math.abs(s.to - s.from) / 3));
      for (let i = 0; i <= steps; i++)
        raw.push(arcPoint(s, s.from + ((s.to - s.from) * i) / steps));
    }
  }
  return resample(raw, SAMPLE_STEP);
}

/** Lấy lại mẫu một đường gấp khúc thành các điểm cách đều `step`. */
function resample(points: Point[], step: number): Point[] {
  if (points.length === 0) return [];
  const out: Point[] = [points[0]];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    let d = step - carry;
    while (d <= len) {
      const t = d / len;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      d += step;
    }
    carry = len - (d - step);
  }
  const last = points[points.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > 0.5) out.push(last);
  return out;
}

/** Độ dài của một nét. */
export function strokeLength(s: Stroke): number {
  let len = 0;
  for (let i = 1; i < s.length; i++)
    len += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y);
  return len;
}

// Chiều cao chữ số: từ y = 15 (đỉnh) tới y = 125 (chân).
const DIGITS: Record<number, Stroke[]> = {
  // 0: một nét, bắt đầu ở đỉnh, đi ngược chiều kim đồng hồ (sang trái trước) rồi khép lại.
  0: [stroke(null, arc(50, 70, 32, 55, -90, -450))],
  // 1: nét xiên ngắn đi lên rồi nét thẳng đứng xuống chân.
  1: [stroke({ x: 32, y: 48 }, line(62, 15), line(62, 125))],
  // 2: nét cong trên (từ trái, vòng qua đỉnh sang phải), nét xiên xuống góc trái, nét ngang.
  2: [
    stroke(null, arc(50, 46, 28, 31, 190, 385), line(20, 125), line(82, 125)),
  ],
  // 3: hai nét cong hở bên trái nối liền nhau.
  3: [
    stroke(null, arc(48, 42, 27, 27, 205, 450), arc(48, 97, 31, 28, 270, 518)),
  ],
  // 4: nét xiên từ đỉnh xuống trái rồi nét ngang; sau đó nét thẳng đứng.
  4: [
    stroke({ x: 60, y: 15 }, line(18, 92), line(86, 92)),
    stroke({ x: 66, y: 52 }, line(66, 125)),
  ],
  // 5: nét thẳng xuống và nét cong bụng; sau đó nét ngang trên đỉnh.
  5: [
    stroke({ x: 28, y: 15 }, line(25, 64), arc(50, 91, 31, 34, 218, 500)),
    stroke({ x: 28, y: 15 }, line(80, 15)),
  ],
  // 6: nét cong từ trên bên phải vòng xuống trái, rồi vòng khép ở dưới (ngược chiều kim đồng hồ).
  6: [
    stroke(null, arc(76, 92, 56, 76, 266, 180), arc(50, 93, 30, 31, 180, -180)),
  ],
  // 7: nét ngang trên rồi nét xiên xuống chân; sau đó nét gạch ngang ngắn cắt giữa thân.
  7: [
    stroke({ x: 20, y: 15 }, line(80, 15), line(42, 125)),
    stroke({ x: 44, y: 70 }, line(78, 70)),
  ],
  // 8: một nét: vòng trên ngược chiều kim đồng hồ, vòng dưới theo chiều kim đồng hồ, khép lại ở giữa.
  8: [
    stroke(
      null,
      arc(50, 42, 25, 27, -20, -270),
      arc(50, 97, 30, 28, -90, 270),
      arc(50, 42, 25, 27, 90, -20)
    ),
  ],
  // 9: vòng tròn trên (ngược chiều kim đồng hồ, bắt đầu bên phải), nét thẳng xuống rồi cong
  // sang trái ở chân (móc).
  9: [
    stroke(
      null,
      arc(48, 44, 28, 29, -5, -365),
      line(76, 98),
      arc(52, 98, 24, 27, 0, 130)
    ),
  ],
};

function shift(s: Stroke, dx: number): Stroke {
  return s.map((p) => ({ x: p.x + dx, y: p.y }));
}

/** Bố cục nét của số `n` (0..10). Số 10 là "1" rồi "0" đặt cạnh nhau. */
export function digitLayout(n: number): DigitLayout {
  if (n === 10) {
    const one = DIGITS[1];
    const zero = DIGITS[0].map((s) => shift(s, DIGIT_W + TEN_GAP));
    return {
      width: DIGIT_W * 2 + TEN_GAP,
      height: DIGIT_H,
      strokes: [...one, ...zero],
    };
  }
  const strokes = DIGITS[n] ?? DIGITS[0];
  return { width: DIGIT_W, height: DIGIT_H, strokes };
}

/** Chuỗi lệnh SVG path của một nét. */
export function strokePath(s: Stroke): string {
  return s
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}
