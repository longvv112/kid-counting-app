// Tạo biểu tượng PWA đơn giản: số "1 2 3" nhiều màu trên nền hồng, vẽ bằng điểm ảnh.
// Không cần thư viện ảnh: tự ghép file PNG bằng zlib có sẵn của Node (cần Node 22.2 trở lên).
// Chạy: node scripts/generate-icons.mjs   → ghi vào thư mục public/.

import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = [233, 85, 155]; // hồng (trùng --color-primary)
const DIGIT_COLORS = [
  [255, 212, 59], // vàng
  [255, 255, 255], // trắng
  [190, 230, 255], // xanh nhạt (chữ hồng sẽ chìm trên nền hồng)
];
// Đoạn nào sáng của mỗi chữ số (kiểu đèn LED 7 đoạn): a trên, b phải trên, c phải dưới,
// d dưới, e trái dưới, f trái trên, g giữa.
const SEGMENTS = {
  1: ['b', 'c'],
  2: ['a', 'b', 'g', 'e', 'd'],
  3: ['a', 'b', 'g', 'c', 'd'],
};
const SUPERSAMPLE = 4;

/** Điểm (px, py) có nằm trong hình chữ nhật bo tròn (x, y, w, h, bán kính r) không. */
function inRoundRect(px, py, x, y, w, h, r) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + r), x + w - r);
  const cy = Math.min(Math.max(py, y + r), y + h - r);
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

/** Các thanh (hình chữ nhật bo tròn) của một chữ số trong ô (x0, y0, w, h), nét dày t. */
function digitBars(digit, x0, y0, w, h, t) {
  const r = t / 2;
  // Số 1 là một thanh đứng chiếm đúng bề rộng nét, không chừa khoảng trống bên trái.
  if (digit === 1) return [[x0, y0, t, h, r]];
  const bar = {
    a: [x0, y0, w, t],
    g: [x0, y0 + h / 2 - t / 2, w, t],
    d: [x0, y0 + h - t, w, t],
    f: [x0, y0, t, h / 2 + t / 2],
    e: [x0, y0 + h / 2 - t / 2, t, h / 2 + t / 2],
    b: [x0 + w - t, y0, t, h / 2 + t / 2],
    c: [x0 + w - t, y0 + h / 2 - t / 2, t, h / 2 + t / 2],
  };
  return SEGMENTS[digit].map((s) => [...bar[s], r]);
}

/**
 * Vẽ biểu tượng cạnh `size` px.
 * - rounded: nền bo góc, bên ngoài trong suốt (biểu tượng thường).
 * - nền tràn hết ô vuông khi rounded = false (maskable và apple-touch-icon).
 * - content: tỉ lệ chiều rộng dãy chữ số so với cạnh biểu tượng.
 */
function render(size, { rounded, content }) {
  const total = size * SUPERSAMPLE;
  // Số 1 chỉ rộng bằng một nét (t); số 2 và 3 rộng dw; hai khe rộng gap:
  // content = t + 2·dw + 2·gap = 0.26·dw + 2·dw + 0.6·dw = 2.86·dw.
  const dw = content / 2.86;
  const dh = dw * 1.7;
  const t = dw * 0.26;
  const gap = dw * 0.3;
  const startX = 0.5 - content / 2;
  const y0 = 0.5 - dh / 2;
  const cells = [
    { digit: 1, x: startX, w: t },
    { digit: 2, x: startX + t + gap, w: dw },
    { digit: 3, x: startX + t + gap + dw + gap, w: dw },
  ];
  const digits = cells.map(({ digit, x, w }, i) => ({
    color: DIGIT_COLORS[i],
    bars: digitBars(digit, x, y0, w, dh, t),
  }));
  const bgRadius = 0.22;

  const pixels = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const u = (px * SUPERSAMPLE + sx + 0.5) / total;
          const v = (py * SUPERSAMPLE + sy + 0.5) / total;
          let color = null;
          for (const digit of digits) {
            if (
              digit.bars.some(([x, y, w, h, rad]) =>
                inRoundRect(u, v, x, y, w, h, rad)
              )
            ) {
              color = digit.color;
              break;
            }
          }
          if (!color && (!rounded || inRoundRect(u, v, 0, 0, 1, 1, bgRadius)))
            color = BG;
          if (color) {
            r += color[0];
            g += color[1];
            b += color[2];
            a += 1;
          }
        }
      }
      const n = SUPERSAMPLE * SUPERSAMPLE;
      const i = (py * size + px) * 4;
      if (a > 0) {
        pixels[i] = Math.round(r / a);
        pixels[i + 1] = Math.round(g / a);
        pixels[i + 2] = Math.round(b / a);
      }
      pixels[i + 3] = Math.round((a / n) * 255);
    }
  }
  return pixels;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // 8 bit mỗi kênh
  header[9] = 6; // RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // không lọc
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const OUT = new URL('../public/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const icons = [
  // Biểu tượng thường: nền bo góc, chữ số chiếm phần lớn.
  ['pwa-192x192.png', 192, { rounded: true, content: 0.74 }],
  ['pwa-512x512.png', 512, { rounded: true, content: 0.74 }],
  // Maskable: nền tràn hết, chữ số thu nhỏ để nằm trong vùng an toàn (vòng tròn 80%).
  ['maskable-512x512.png', 512, { rounded: false, content: 0.56 }],
  // iOS tự bo góc, nên cần nền đặc (không trong suốt).
  ['apple-touch-icon.png', 180, { rounded: false, content: 0.7 }],
];

for (const [name, size, options] of icons) {
  writeFileSync(new URL(name, OUT), encodePng(size, render(size, options)));
  console.log(`đã tạo public/${name} (${size}x${size})`);
}
