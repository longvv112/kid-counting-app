import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import type { AnimationItem } from 'lottie-web';
import {
  createAnimation,
  requestAnimation,
} from '../../../shared/logic/emojiAnimations';

// Hoạt hình ngôi nhà 🏠 của Noto Animated Emoji (có cảnh mở cửa): src/assets/emoji/house.json.
const HOUSE_ID = 'house';
// Chờ mặc định (ms) sau khi `open` thì cửa bắt đầu mở. Màn nghỉ ngơi (HomeOverlay) truyền số riêng
// để cửa mở đúng lúc cô bé nhảy vào.
const OPEN_DELAY_MS = 350;
// Dữ liệu hoạt hình được tải ngầm sau màn đầu tiên; nếu lúc dựng chưa có thì thử lại.
const RETRY_MS = 800;
const RETRY_MAX = 12;

export interface ChaseHouseProps {
  /** Cô bé đã về tới nhà: cửa mở ra đón cô bé. Về false thì nhà đóng lại ở khung đầu. */
  open: boolean;
  /** Class của khung ngôi nhà (mặc định là khung trên đường chạy). */
  className?: string;
  /** Chờ bao lâu (ms) sau khi `open` thì cửa bắt đầu mở. */
  openDelayMs?: number;
}

/**
 * Nhà bà ở cuối đường. Dùng hoạt hình Lottie của Noto: đứng yên ở khung đầu tiên (cửa đóng), khi
 * cô bé về tới thì phát một lần (cửa mở). Cần có file src/assets/emoji/house.json; trong lúc
 * hoạt hình chưa tải xong (hoặc không có file) thì chỗ ngôi nhà để trống, không ảnh hưởng phần
 * còn lại.
 */
export function ChaseHouse({
  open,
  className = 'chase-house',
  openDelayMs = OPEN_DELAY_MS,
}: ChaseHouseProps): ReactElement {
  const containerRef = useRef<HTMLSpanElement>(null);
  const animRef = useRef<AnimationItem | null>(null);
  // Đã dựng được hoạt hình: để effect bên dưới phát lại nếu cô bé về nhà trước khi dữ liệu tải xong.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    let tries = 0;

    const create = (): boolean => {
      const container = containerRef.current;
      const anim = container ? createAnimation(HOUSE_ID, container) : null;
      if (!anim) return false;
      // createAnimation tự phát; giữ nhà đứng yên ở khung đầu cho tới khi cô bé về tới.
      anim.goToAndStop(0, true);
      animRef.current = anim;
      setReady(true);
      return true;
    };

    if (!create()) {
      requestAnimation(HOUSE_ID);
      timer = window.setInterval(() => {
        tries += 1;
        if (create() || tries >= RETRY_MAX) window.clearInterval(timer);
      }, RETRY_MS);
    }

    return () => {
      window.clearInterval(timer);
      try {
        animRef.current?.destroy();
      } catch {
        /* ignore */
      }
      animRef.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const anim = animRef.current;
    if (!anim) return;
    if (!open) {
      anim.goToAndStop(0, true);
      return;
    }
    const id = window.setTimeout(() => anim.goToAndPlay(0, true), openDelayMs);
    return () => window.clearTimeout(id);
  }, [open, ready, openDelayMs]);

  return (
    <span className={className} aria-hidden="true">
      <span ref={containerRef} className="chase-house-anim" />
    </span>
  );
}

export default ChaseHouse;
