import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactElement } from 'react';
import { digitLayout, strokeLength, strokePath } from '../logic/digitStrokes';
import type { Point } from '../logic/digitStrokes';
import { TraceEngine } from '../logic/traceEngine';
import './TracePad.css';

export interface TracePadProps {
  /** Số cần tô (1..10; 0 cũng có nét). Đổi số thì nên đổi `key` để bắt đầu lại. */
  n: number;
  /** Đang chạy bút viết mẫu: bé chưa tô được. Đổi từ false sang true để chạy lại mẫu. */
  demo?: boolean;
  /** Bút viết mẫu đã viết xong mọi nét. */
  onDemoEnd?: () => void;
  /** Xong một nét (chưa xong cả số). */
  onStrokeDone?: (stroke: number) => void;
  /** Đi lệch nét: nét đó mờ đi, bé tô lại. Không tính sai. */
  onRetry?: () => void;
  /** Xong cả số. */
  onComplete?: () => void;
}

// Khoảng trống quanh chữ số để nét dày không bị cắt.
const PAD = 14;
// Tốc độ bút viết mẫu (đơn vị khung chữ số mỗi giây) và nghỉ giữa hai nét.
const DEMO_SPEED = 150;
const DEMO_GAP_S = 0.35;
// Thời gian nét đi lệch mờ dần rồi biến mất (khớp với CSS .trace-ink--fading).
const FADE_MS = 500;
// Vị trí mũi tên chỉ chiều viết, tính theo số điểm mẫu từ đầu nét (mỗi điểm cách 2 đơn vị).
const ARROW_AT = 14;

/** Mũi tên tam giác tại điểm thứ `i` của nét, quay theo chiều viết. */
function arrowAt(points: Point[], i: number): string | null {
  if (points.length < 4) return null;
  const k = Math.min(points.length - 3, Math.max(2, i));
  const a = points[k - 2];
  const b = points[k + 2];
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const c = points[k];
  const size = 7;
  const tip = {
    x: c.x + Math.cos(angle) * size,
    y: c.y + Math.sin(angle) * size,
  };
  const left = {
    x: c.x + Math.cos(angle + 2.5) * size,
    y: c.y + Math.sin(angle + 2.5) * size,
  };
  const right = {
    x: c.x + Math.cos(angle - 2.5) * size,
    y: c.y + Math.sin(angle - 2.5) * size,
  };
  return `${tip.x},${tip.y} ${left.x},${left.y} ${right.x},${right.y}`;
}

const toPolyline = (pts: Point[]): string =>
  pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/**
 * Bảng tô số theo nét: chữ số mờ làm nền, đường chấm ở giữa nét, chấm xanh đánh số thứ tự nét
 * ở chỗ bắt đầu và mũi tên chỉ chiều viết. Bé tô bằng ngón tay, chuột hoặc bút; nét đúng hiện
 * màu chủ đạo, đi lệch thì nét mờ đi để tô lại. Có chế độ bút viết mẫu (`demo`).
 * Hình gợi ý và nét mực đều vẽ bằng SVG cùng một hệ tọa độ, nên luôn khớp và sắc nét.
 */
export function TracePad({
  n,
  demo = false,
  onDemoEnd,
  onStrokeDone,
  onRetry,
  onComplete,
}: TracePadProps): ReactElement {
  const layout = useMemo(() => digitLayout(n), [n]);
  const engineRef = useRef<TraceEngine | null>(null);
  if (!engineRef.current) engineRef.current = new TraceEngine(layout.strokes);
  const engine = engineRef.current;

  const svgRef = useRef<SVGSVGElement>(null);
  // Nét mực của nét đang tô: mỗi lần đặt tay là một đoạn mới.
  const inkRef = useRef<Point[][]>([]);
  const [, setVersion] = useState(0);
  const rerender = (): void => setVersion((v) => v + 1);
  const frameRef = useRef(0);
  // Các nét đi lệch đang mờ dần.
  const [fading, setFading] = useState<{ id: number; lines: Point[][] }[]>([]);
  const fadeIdRef = useRef(0);
  // Nhắc chấm xanh khi bé đặt tay sai chỗ.
  const [nudge, setNudge] = useState(0);

  const callbacks = useRef({ onDemoEnd, onStrokeDone, onRetry, onComplete });
  callbacks.current = { onDemoEnd, onStrokeDone, onRetry, onComplete };

  // Bút viết mẫu: bắt đầu lại từ đầu (xóa phần đã tô), viết lần lượt từng nét.
  const demoTiming = useMemo(() => {
    let t = 0;
    const items = layout.strokes.map((s) => {
      const dur = strokeLength(s) / DEMO_SPEED;
      const item = { delay: t, dur };
      t += dur + DEMO_GAP_S;
      return item;
    });
    return { items, total: t };
  }, [layout]);

  useEffect(() => {
    if (!demo) return;
    engine.reset();
    inkRef.current = [];
    setFading([]);
    rerender();
    const id = window.setTimeout(
      () => callbacks.current.onDemoEnd?.(),
      demoTiming.total * 1000
    );
    return () => window.clearTimeout(id);
  }, [demo, demoTiming, engine]);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const scheduleRender = (): void => {
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      rerender();
    });
  };

  const toPoint = (e: PointerEvent<SVGSVGElement>): Point | null => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  const fadeOut = (lines: Point[][]): void => {
    const id = ++fadeIdRef.current;
    setFading((prev) => [...prev, { id, lines }]);
    window.setTimeout(
      () => setFading((prev) => prev.filter((f) => f.id !== id)),
      FADE_MS
    );
  };

  const handleEvent = (ev: ReturnType<TraceEngine['move']>): void => {
    // Sang nét mới hoặc tô lại: chấm xanh không nảy lại vì lần đặt tay sai trước đó.
    setNudge(0);
    if (ev.kind === 'off-path') {
      fadeOut(inkRef.current);
      inkRef.current = [];
      rerender();
      callbacks.current.onRetry?.();
    } else if (ev.kind === 'stroke-done') {
      inkRef.current = [];
      rerender();
      if (ev.complete) callbacks.current.onComplete?.();
      else callbacks.current.onStrokeDone?.(ev.stroke);
    }
  };

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>): void => {
    if (demo || engine.done) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = toPoint(e);
    if (!p) return;
    const ev = engine.down(p);
    if (ev.kind === 'miss-start') {
      setNudge((v) => v + 1);
      return;
    }
    if (ev.kind !== 'start') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Không capture được thì vẫn tô bình thường.
    }
    inkRef.current = [...inkRef.current, [p]];
    rerender();
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>): void => {
    if (!engine.state.active) return;
    const p = toPoint(e);
    if (!p) return;
    const lines = inkRef.current;
    lines[lines.length - 1]?.push(p);
    const ev = engine.move(p);
    if (ev.kind === 'none') scheduleRender();
    else handleEvent(ev);
  };

  const handlePointerUp = (): void => {
    engine.up();
  };

  const doneCount = engine.done ? layout.strokes.length : engine.state.stroke;
  const current = engine.done ? null : layout.strokes[engine.state.stroke];
  const anchor = engine.anchor;
  const resuming = engine.state.next > 1;
  const arrow = current && !resuming ? arrowAt(current, ARROW_AT) : null;

  const vbW = layout.width + PAD * 2;
  const vbH = layout.height + PAD * 2;
  const style = {
    '--trace-ratio': vbW / vbH,
    // Số 10 có hai chữ số nên khung rộng gấp đôi.
    '--trace-max': n === 10 ? '520px' : '300px',
  } as CSSProperties;

  return (
    <div className={demo ? 'trace-pad is-demo' : 'trace-pad'} style={style}>
      <svg
        ref={svgRef}
        className="trace-svg"
        viewBox={`${-PAD} ${-PAD} ${vbW} ${vbH}`}
        role="img"
        aria-label={`Tô số ${n}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Chữ số mờ làm nền, đường chấm ở giữa nét. */}
        {layout.strokes.map((s, i) => (
          <path key={`g${i}`} className="trace-guide" d={strokePath(s)} />
        ))}
        {layout.strokes.map((s, i) => (
          <path key={`c${i}`} className="trace-center" d={strokePath(s)} />
        ))}

        {/* Nét đã tô xong: màu chủ đạo, vẽ theo nét mẫu cho gọn. */}
        {!demo &&
          layout.strokes
            .slice(0, doneCount)
            .map((s, i) => (
              <path key={`d${i}`} className="trace-done" d={strokePath(s)} />
            ))}

        {/* Nét đi lệch đang mờ dần. */}
        {fading.map((f) =>
          f.lines.map((line, j) => (
            <polyline
              key={`f${f.id}-${j}`}
              className="trace-ink trace-ink--fading"
              points={toPolyline(line)}
            />
          ))
        )}

        {/* Nét mực của nét đang tô. */}
        {!demo &&
          inkRef.current.map((line, j) => (
            <polyline
              key={`i${j}`}
              className="trace-ink"
              points={toPolyline(line)}
            />
          ))}

        {/* Mũi tên chỉ chiều viết và chấm xanh ở chỗ đặt tay. */}
        {!demo && arrow && <polygon className="trace-arrow" points={arrow} />}
        {!demo && anchor && (
          <g
            key={`a${engine.state.stroke}-${nudge}`}
            className={nudge > 0 ? 'trace-start is-nudged' : 'trace-start'}
            transform={`translate(${anchor.x} ${anchor.y})`}
          >
            <circle r={11} />
            <text dy="0.36em">{engine.state.stroke + 1}</text>
          </g>
        )}

        {/* Bút viết mẫu: mỗi nét tự vẽ ra theo thứ tự. */}
        {demo &&
          layout.strokes.map((s, i) => (
            <path
              key={`m${i}`}
              className="trace-demo"
              d={strokePath(s)}
              pathLength={1}
              style={
                {
                  animationDelay: `${demoTiming.items[i].delay}s`,
                  animationDuration: `${demoTiming.items[i].dur}s`,
                } as CSSProperties
              }
            />
          ))}
      </svg>
    </div>
  );
}

export default TracePad;
