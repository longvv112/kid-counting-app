import { useEffect, useRef } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { HoldButton } from '../../../shared/components/HoldButton';
import { useSound } from '../../../shared/hooks/useSound';
import { cancelSpeech } from '../../../shared/logic/speechService';
import { RedHood } from './RedHood';
import { Wolf } from './Wolf';
import './CaughtOverlay.css';

/**
 * Màn "hết lượt chơi" khi chó sói bắt được cô bé: sói chạy tới vồ, cô bé biến mất, sói nhắm mắt
 * ngủ, kèm âm thanh. Phủ kín toàn bộ app (kể cả menu và màn Học) cho tới khi chơi lại, để bé nghỉ
 * ngơi. Nút 🔄 phải giữ 3 giây (dành cho bố mẹ, để bé không tự chơi tiếp) và tải lại trang nên chơi
 * lại từ đầu (ván chỉ nằm trong bộ nhớ). Dựng vào document.body và giữ focus bên trong.
 */
export function CaughtOverlay(): ReactElement {
  const { play } = useSound();
  const rootRef = useRef<HTMLDivElement>(null);
  const playedRef = useRef(false);

  useEffect(() => {
    // Dừng giọng đọc đang phát dở, rồi phát tiếng sói (một lần dù effect chạy lại ở chế độ dev).
    cancelSpeech();
    if (!playedRef.current) {
      playedRef.current = true;
      play('caught');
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
      className="caught-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Hết lượt chơi"
      onKeyDown={handleKeyDown}
    >
      <div className="caught-stage" aria-hidden="true">
        <div className="caught-girl">
          <RedHood scared />
        </div>
        <div className="caught-wolf">
          <Wolf open />
        </div>
        <span className="caught-zzz">💤</span>
      </div>

      <HoldButton
        className="control-button caught-restart"
        aria-label="Giữ 3 giây để chơi lại (dành cho bố mẹ)"
        onHold={() => window.location.reload()}
      >
        <span aria-hidden="true">🔄</span>
      </HoldButton>
    </div>,
    document.body
  );
}

export default CaughtOverlay;
