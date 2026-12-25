import { useEffect, useId, useRef, useState } from 'react';
import type { ReactElement, RefObject } from 'react';
import './NavBar.css';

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
 * Header chỉ có một nút ☰; bấm để mở/đóng menu gồm Học, Chơi, Cài đặt.
 * Menu đóng khi chọn một mục, chạm ra ngoài menu hoặc bấm Esc.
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
      <button
        ref={toggleRef}
        type="button"
        className={
          open ? 'nav-button nav-toggle is-active' : 'nav-button nav-toggle'
        }
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">☰</span>
      </button>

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
