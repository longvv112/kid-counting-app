import { useEffect, useId, useRef, useState } from 'react';
import type { ReactElement, RefObject } from 'react';
import { HoldButton } from './HoldButton';
import './NavBar.css';

/** Giữ nút ☰ bao lâu (ms) thì menu mở. */
const OPEN_HOLD_MS = 3000;

export type Screen = 'learn' | 'quiz';

export interface NavBarProps {
  screen: Screen;
  onSelect: (screen: Screen) => void;
  /** Mở khu vực phụ huynh (mục "Cài đặt"). */
  onOpenParent: () => void;
  /** Nút mở menu; App đưa focus về đây khi rời khu vực phụ huynh. */
  toggleRef: RefObject<HTMLButtonElement | null>;
}

type ItemId = Screen | 'settings';

// Biểu tượng to để trẻ nhận ra; kèm chữ cho người lớn.
const ITEMS: ReadonlyArray<{ id: ItemId; label: string; icon: string }> = [
  { id: 'learn', label: 'Học', icon: '📖' },
  { id: 'quiz', label: 'Chơi', icon: '🎮' },
  { id: 'settings', label: 'Cài đặt', icon: '⚙️' },
];

/**
 * Chỉ có một nút ☰ nổi ở góc: giữ 3 giây để mở menu gồm Học, Chơi, Cài đặt (nút nền đầy dần theo
 * thời gian giữ). Menu đóng khi chạm lại nút ☰, chọn một mục, chạm ra ngoài menu hoặc bấm Esc.
 */
export function NavBar({
  screen,
  onSelect,
  onOpenParent,
  toggleRef,
}: NavBarProps): ReactElement {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent): void => {
      if (!(e.target instanceof Node) || !rootRef.current?.contains(e.target))
        setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, toggleRef]);

  const handleItem = (id: ItemId): void => {
    setOpen(false);
    if (id === 'settings') onOpenParent();
    // Chọn lại màn hình hiện tại thì không đổi gì (Requirement 5.4).
    else if (id !== screen) onSelect(id);
  };

  return (
    <div className="nav-menu-root" ref={rootRef}>
      {/* Phải giữ 3 giây mới mở menu (để bé không tự mở); khi menu đang mở thì chạm một lần là đóng. */}
      <HoldButton
        ref={toggleRef}
        holdMs={open ? 0 : OPEN_HOLD_MS}
        className={
          open ? 'nav-button nav-toggle is-active' : 'nav-button nav-toggle'
        }
        aria-label={open ? 'Đóng menu' : 'Giữ 3 giây để mở menu'}
        aria-expanded={open}
        aria-controls={menuId}
        onHold={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">☰</span>
      </HoldButton>

      {open && (
        <nav id={menuId} className="nav-menu" aria-label="Chọn màn hình">
          {ITEMS.map((item) => {
            const active = item.id === screen;
            return (
              <button
                key={item.id}
                type="button"
                className={
                  active
                    ? 'nav-button nav-menu-item is-active'
                    : 'nav-button nav-menu-item'
                }
                aria-current={active ? 'page' : undefined}
                onClick={() => handleItem(item.id)}
              >
                <span className="nav-menu-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="nav-menu-label">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export default NavBar;
