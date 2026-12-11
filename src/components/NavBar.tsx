import type { ReactElement } from "react";

export type Screen = "learn" | "quiz";

export interface NavBarProps {
  screen: Screen;
  onSelect: (screen: Screen) => void;
}

// Hiện biểu tượng thay chữ (trẻ chưa biết đọc); `label` chỉ dành cho trình đọc màn hình.
const ITEMS: ReadonlyArray<{ id: Screen; label: string; icon: string }> = [
  { id: "learn", label: "Học", icon: "📖" },
  { id: "quiz", label: "Chơi", icon: "🎮" },
];

export function NavBar({ screen, onSelect }: NavBarProps): ReactElement {
  return (
    <nav className="nav-bar" aria-label="Chọn màn hình">
      {ITEMS.map((item) => {
        const active = item.id === screen;
        return (
          <button
            key={item.id}
            type="button"
            className={active ? "nav-button is-active" : "nav-button"}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            onClick={() => {
              // Chọn lại màn hình hiện tại thì không đổi gì (Requirement 5.4).
              if (!active) onSelect(item.id);
            }}
          >
            <span aria-hidden="true">{item.icon}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default NavBar;
