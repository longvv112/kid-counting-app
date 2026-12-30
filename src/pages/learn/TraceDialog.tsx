import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { Fireworks } from '../../shared/components/Fireworks';
import { TracePad } from '../../shared/components/TracePad';
import { useSound } from '../../shared/hooks/useSound';
import { useSpeech } from '../../shared/hooks/useSpeech';
import { speechDurationMs } from '../../shared/logic/speechService';
import './TraceDialog.css';

export interface TraceDialogProps {
  /** Số đang học (1..10). */
  n: number;
  onClose: () => void;
}

/**
 * Bảng tô số của màn Học, phủ toàn màn hình. Mở ra thì đọc số; ▶ xem bút viết mẫu; tô xong
 * thì đọc số, phát âm đúng và bắn pháo hoa; 🔄 tô lại từ đầu; ✕ hoặc Esc để đóng.
 * Xong một nét phát âm "step"; đi lệch nét chỉ làm nét mờ đi, không có âm sai.
 */
export function TraceDialog({ n, onClose }: TraceDialogProps): ReactElement {
  const { play } = useSound();
  const { speak } = useSpeech();
  // Đổi round để TracePad bắt đầu lại từ đầu.
  const [round, setRound] = useState(0);
  const [demo, setDemo] = useState(false);
  // Số lần tô xong; > 0 thì hiện pháo hoa (key đổi để pháo hoa chạy lại).
  const [celebrate, setCelebrate] = useState(0);
  const timerRef = useRef<number | undefined>(undefined);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    void speak(n);
    return () => window.clearTimeout(timerRef.current);
  }, [n, speak]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    }
  };

  const handleStrokeDone = useCallback((): void => play('step'), [play]);

  // Tô xong: đọc số trước, đọc xong mới phát âm đúng và bắn pháo hoa.
  const handleComplete = useCallback((): void => {
    window.clearTimeout(timerRef.current);
    void speak(n);
    timerRef.current = window.setTimeout(() => {
      play('correct');
      setCelebrate((c) => c + 1);
    }, speechDurationMs(n) + 150);
  }, [n, play, speak]);

  const handleDemo = (): void => {
    if (demo) return;
    window.clearTimeout(timerRef.current);
    play('press');
    setDemo(true);
  };

  const handleAgain = (): void => {
    window.clearTimeout(timerRef.current);
    play('press');
    setDemo(false);
    setRound((r) => r + 1);
  };

  const style = { '--screen-bg': `var(--num-bg-${n})` } as CSSProperties;

  return createPortal(
    <div
      className="trace-dialog"
      role="dialog"
      aria-modal="true"
      aria-label={`Tô số ${n}`}
      onKeyDown={handleKeyDown}
    >
      <div className="trace-panel" style={style}>
        <div className="trace-toolbar">
          <button
            ref={closeRef}
            type="button"
            className="control-button trace-tool"
            aria-label="Đóng"
            onClick={onClose}
          >
            <span aria-hidden="true">✕</span>
          </button>
          <button
            type="button"
            className="control-button trace-tool"
            aria-label="Xem viết mẫu"
            disabled={demo}
            onClick={handleDemo}
          >
            <span aria-hidden="true">▶</span>
          </button>
          <button
            type="button"
            className="control-button trace-tool"
            aria-label="Tô lại"
            onClick={handleAgain}
          >
            <span aria-hidden="true">🔄</span>
          </button>
        </div>

        <TracePad
          key={round}
          n={n}
          demo={demo}
          onDemoEnd={() => setDemo(false)}
          onStrokeDone={handleStrokeDone}
          onComplete={handleComplete}
        />
      </div>

      {celebrate > 0 && <Fireworks key={celebrate} />}
    </div>,
    document.body
  );
}

export default TraceDialog;
