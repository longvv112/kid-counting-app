import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import type { AnimationItem } from 'lottie-web';
import {
  acquireSlot,
  createAnimation,
  isAnimationReady,
  releaseSlot,
  requestAnimation,
} from '../logic/emojiAnimations';
import type { EmojiType } from '../logic/emojiSets';

export interface EmojiFigureProps {
  emoji: EmojiType;
  /** Mỗi lần giá trị tăng (và khác 0), phát Emoji_Animation một lần từ khung đầu. */
  playSignal?: number;
}

/** true khi một sự kiện có thể phát hoạt hình ngay; dùng để quyết định có cần Press_Bounce. */
export function canAnimate(id: string): boolean {
  if (isAnimationReady(id)) return true;
  requestAnimation(id);
  return false;
}

/**
 * Hình một Counting_Object: ảnh tĩnh Noto Emoji; khi nhận tín hiệu thì phát hoạt hình Lottie
 * một lần rồi trở về ảnh tĩnh. Nếu ảnh lỗi hoặc thiếu thì hiện ký tự emoji.
 * Ẩn với trình đọc màn hình: nút chứa nó đã có Accessible_Name.
 */
export function EmojiFigure({
  emoji,
  playSignal = 0,
}: EmojiFigureProps): ReactElement {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const animRef = useRef<AnimationItem | null>(null);
  const showGlyph = !emoji.still || failedSrc === emoji.still;

  // Huỷ instance đang phát và nhả slot.
  const stop = (): void => {
    const anim = animRef.current;
    if (!anim) return;
    animRef.current = null;
    try {
      anim.destroy();
    } catch {
      /* ignore */
    }
    releaseSlot();
  };

  useEffect(() => {
    if (playSignal === 0) return;
    if (!canAnimate(emoji.id)) return;
    const container = containerRef.current;
    if (!container) return;

    // Đang phát thì phát lại từ đầu, giữ nguyên slot; chưa phát thì xin slot mới.
    if (animRef.current) {
      try {
        animRef.current.destroy();
      } catch {
        /* ignore */
      }
      animRef.current = null;
    } else if (!acquireSlot()) {
      return;
    }

    const anim = createAnimation(emoji.id, container);
    if (!anim) {
      releaseSlot();
      setPlaying(false);
      return;
    }
    animRef.current = anim;
    anim.addEventListener('DOMLoaded', () => {
      if (animRef.current === anim) setPlaying(true);
    });
    anim.addEventListener('complete', () => {
      if (animRef.current !== anim) return;
      stop();
      setPlaying(false);
    });
    // Chỉ chạy khi tín hiệu đổi; đổi emoji được xử lý ở effect bên dưới.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playSignal]);

  // Đổi loại emoji hoặc unmount: dừng ngay và nhả slot.
  useEffect(() => {
    return () => {
      stop();
    };
  }, [emoji.id]);

  return (
    <span className="emoji-figure" aria-hidden="true">
      {showGlyph ? (
        <span
          className="emoji-glyph"
          style={{ visibility: playing ? 'hidden' : 'visible' }}
        >
          {emoji.char}
        </span>
      ) : (
        <img
          src={emoji.still}
          alt=""
          draggable={false}
          style={{ visibility: playing ? 'hidden' : 'visible' }}
          onError={() => setFailedSrc(emoji.still)}
        />
      )}
      <span ref={containerRef} className="emoji-anim" />
    </span>
  );
}

export default EmojiFigure;
