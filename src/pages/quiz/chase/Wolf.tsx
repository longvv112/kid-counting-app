import type { ReactElement } from 'react';

export interface WolfProps {
  /** Há miệng (lúc vồ cô bé). */
  open?: boolean;
  className?: string;
}

/**
 * Chó sói, tự vẽ bằng SVG (khung 48 × 48), co giãn theo khung chứa. Hai mắt có class `wolf-eye`
 * để CSS bên ngoài làm hiệu ứng nhắm mắt.
 */
export function Wolf({ open = false, className }: WolfProps): ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    >
      {/* Tai. */}
      <polygon points="7,19 11,3 22,13" fill="#6f747d" />
      <polygon points="41,19 37,3 26,13" fill="#6f747d" />
      <polygon points="10,16 12,7 18,13" fill="#f3a6b0" />
      <polygon points="38,16 36,7 30,13" fill="#f3a6b0" />
      {/* Đầu và mõm. */}
      <ellipse cx="24" cy="26" rx="18" ry="16" fill="#8a8f98" />
      <ellipse cx="24" cy="33" rx="10" ry="8" fill="#d9dce2" />
      {/* Mắt. */}
      <g className="wolf-eye">
        <ellipse cx="17" cy="22" rx="3.2" ry="2.6" fill="#ffe066" />
        <circle cx="17.6" cy="22.3" r="1.3" fill="#2b2d31" />
      </g>
      <g className="wolf-eye">
        <ellipse cx="31" cy="22" rx="3.2" ry="2.6" fill="#ffe066" />
        <circle cx="30.4" cy="22.3" r="1.3" fill="#2b2d31" />
      </g>
      {/* Lông mày dữ. */}
      <path
        d="M12.5 17.5 L20.5 20.5 M35.5 17.5 L27.5 20.5"
        stroke="#2b2d31"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Mũi. */}
      <ellipse cx="24" cy="29" rx="3.4" ry="2.4" fill="#2b2d31" />
      {open ? (
        <>
          <path d="M15.5 33.5 Q24 46 32.5 33.5 Z" fill="#7a1f2b" />
          <polygon points="17.5,33.5 20.5,38 23,33.5" fill="#fff" />
          <polygon points="25,33.5 27.5,38 30.5,33.5" fill="#fff" />
        </>
      ) : (
        <>
          <path
            d="M17.5 34 Q24 38.5 30.5 34"
            fill="none"
            stroke="#2b2d31"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <polygon points="19.5,35.2 21.2,38.2 22.8,36.2" fill="#fff" />
          <polygon points="25.2,36.2 26.8,38.2 28.5,35.2" fill="#fff" />
        </>
      )}
    </svg>
  );
}

export default Wolf;
