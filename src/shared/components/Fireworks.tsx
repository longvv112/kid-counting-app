import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import type { AnimationItem } from 'lottie-web';
import {
  createAnimation,
  isAnimationReady,
  requestAnimation,
} from '../logic/emojiAnimations';
import { Confetti } from './Confetti';

// Hoạt hình pháo hoa 🎆 của Noto Animated Emoji: src/assets/emoji/fireworks.json (khoảng 2,1 s).
const FIREWORKS_ID = 'fireworks';

// Ba chùm pháo hoa ở các vị trí khác nhau, nổ lệch nhau một chút cho rộn ràng.
// x, y: tâm chùm, % màn hình; size: cạnh chùm, % cạnh ngắn của màn hình; delay: ms.
const BURSTS = [
  { x: 50, y: 32, size: 70, delay: 0 },
  { x: 22, y: 20, size: 48, delay: 250 },
  { x: 78, y: 24, size: 52, delay: 500 },
];

/**
 * Hiệu ứng khi trả lời đúng: pháo hoa 🎆 (Lottie Noto) phủ lên trên lớp phủ ▶, không chặn chạm.
 * Phát một lần rồi tự ẩn. Nếu hoạt hình chưa tải xong hoặc tải lỗi thì dùng pháo giấy cũ
 * (Confetti) để luôn có hiệu ứng.
 * Không dùng giới hạn "tối đa 10 hoạt hình" của đồ vật: đây là lớp hiệu ứng riêng, chỉ 3 chùm.
 */
export function Fireworks(): ReactElement | null {
  // Quyết định một lần khi hiện: hoạt hình đã sẵn sàng thì dùng pháo hoa, chưa thì pháo giấy.
  const [useLottie] = useState(() => isAnimationReady(FIREWORKS_ID));
  const [done, setDone] = useState(false);
  const containersRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    // Chưa sẵn sàng: xin tải (lại) để lần trả lời đúng sau có pháo hoa.
    if (!useLottie) requestAnimation(FIREWORKS_ID);
  }, [useLottie]);

  useEffect(() => {
    if (!useLottie) return;
    const anims: AnimationItem[] = [];
    const timers: number[] = [];
    let finished = 0;

    BURSTS.forEach((burst, i) => {
      timers.push(
        window.setTimeout(() => {
          const container = containersRef.current[i];
          const anim = container
            ? createAnimation(FIREWORKS_ID, container)
            : null;
          if (!anim) {
            finished += 1;
            if (finished === BURSTS.length) setDone(true);
            return;
          }
          anims.push(anim);
          anim.addEventListener('complete', () => {
            finished += 1;
            if (finished === BURSTS.length) setDone(true);
          });
        }, burst.delay)
      );
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      anims.forEach((anim) => {
        try {
          anim.destroy();
        } catch {
          /* ignore */
        }
      });
    };
  }, [useLottie]);

  if (!useLottie) return <Confetti />;
  if (done) return null;

  return (
    <div className="fireworks" aria-hidden="true">
      {BURSTS.map((burst, i) => (
        <span
          key={i}
          ref={(el) => {
            containersRef.current[i] = el;
          }}
          className="fireworks-burst"
          style={
            {
              '--x': `${burst.x}%`,
              '--y': `${burst.y}%`,
              '--size': `${burst.size}vmin`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export default Fireworks;
