import { useState } from 'react';
import type { AnimationEvent, CSSProperties, ReactElement } from 'react';

export interface ConfettiProps {
  onDone?: () => void;
}

const PIECE_COUNT = 12;

// Giá trị cố định (không dùng Math.random) để render ổn định.
const PIECES: CSSProperties[] = Array.from({ length: PIECE_COUNT }, (_, i) => {
  const dxSign = i % 2 === 0 ? 1 : -1;
  return {
    '--x': `${Math.round(((i + 0.5) / PIECE_COUNT) * 100)}%`,
    '--dx': `${dxSign * (20 + (i % 4) * 15)}px`,
    '--rot': `${(i % 2 === 0 ? 1 : -1) * (360 + (i % 3) * 120)}deg`,
  } as CSSProperties;
});

export function Confetti({ onDone }: ConfettiProps): ReactElement | null {
  const [done, setDone] = useState(false);

  if (done) return null;

  const handleAnimationEnd = (e: AnimationEvent<HTMLDivElement>): void => {
    // animationend của các hạt nổi bọt lên container; chỉ xử lý của container.
    if (e.target !== e.currentTarget) return;
    setDone(true);
    onDone?.();
  };

  return (
    <div
      className="confetti"
      aria-hidden="true"
      onAnimationEnd={handleAnimationEnd}
    >
      {PIECES.map((style, i) => (
        <span key={i} style={style} />
      ))}
    </div>
  );
}

export default Confetti;
