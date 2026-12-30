import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { HoldButton } from '../../../shared/components/HoldButton';
import { useSound } from '../../../shared/hooks/useSound';
import { cancelSpeech } from '../../../shared/logic/speechService';
import { ChaseHouse } from './ChaseHouse';
import { RedHood } from './RedHood';
import { Wolf } from './Wolf';
import './HomeOverlay.css';

/**
 * Chờ bao lâu (ms) sau khi cô bé về tới nhà thì hiện màn nghỉ ngơi: đủ cho cô bé trượt tới sát
 * cửa trên đường chạy (450 ms) rồi màn tối dần lên (500 ms). Pháo hoa bay phía trên màn này.
 */
const SHOW_DELAY_MS = 800;
/**
 * Chờ bao lâu (ms) sau khi màn nghỉ ngơi hiện thì cửa nhà mở. Cô bé nhảy vào nhà từ mốc 1100 ms
 * (animation home-enter trong HomeOverlay.css, kéo dài 700 ms); chỉnh hai số này cho cửa mở đúng
 * lúc cô bé nhảy vào.
 */
const DOOR_OPEN_MS = 1000;

/**
 * Màn kết thúc lượt chơi khi cô bé về tới nhà bà: trời tối dịu, chó sói ngủ say, cô bé cười đứng
 * cạnh nhà rồi nhảy vào nhà khi cửa mở. Phủ kín toàn bộ app (kể cả menu) cho bé nghỉ ngơi; nút 🔄
 * (giữ 3 giây, dành cho bố mẹ) tải lại trang để chơi lại từ đầu. Dựng vào document.body và giữ
 * focus bên trong.
 */
export function HomeOverlay(): ReactElement | null {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setShow(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  return show ? <HomeScene /> : null;
}

function HomeScene(): ReactElement {
  const { play } = useSound();
  const rootRef = useRef<HTMLDivElement>(null);
  const playedRef = useRef(false);

  useEffect(() => {
    cancelSpeech();
    if (!playedRef.current) {
      playedRef.current = true;
      play('home');
    }
    rootRef.current?.querySelector('button')?.focus();
  }, [play]);

  // Chỉ có một nút: giữ Tab ở lại đây, không chạy xuống phía sau.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Tab') {
      event.preventDefault();
      rootRef.current?.querySelector('button')?.focus();
    }
  };

  return createPortal(
    <div
      ref={rootRef}
      className="home-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Hết lượt chơi, cô bé đã về nhà"
      onKeyDown={handleKeyDown}
    >
      <div className="home-stage" aria-hidden="true">
        <span className="home-moon">🌙</span>
        <div className="home-wolf">
          <Wolf />
        </div>
        <span className="home-zzz">💤</span>
        <div className="home-girl">
          <RedHood />
        </div>
        <ChaseHouse className="home-house" open openDelayMs={DOOR_OPEN_MS} />
      </div>

      <HoldButton
        className="control-button home-restart"
        aria-label="Giữ 3 giây để chơi lại (dành cho bố mẹ)"
        onHold={() => window.location.reload()}
      >
        <span aria-hidden="true">🔄</span>
      </HoldButton>
    </div>,
    document.body
  );
}

export default HomeOverlay;
