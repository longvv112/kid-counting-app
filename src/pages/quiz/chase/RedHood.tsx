import type { ReactElement } from 'react';

export interface RedHoodProps {
  /** Mặt sợ hãi (mắt to, miệng tròn): dùng khi sói đuổi kịp. */
  scared?: boolean;
  className?: string;
}

const SKIN = '#ffdcbc';
const CAPE = '#d93a3a';
const DRESS = '#4f8fe0';

/**
 * Cô bé quàng khăn đỏ mặc váy xanh có tạp dề trắng, tự vẽ bằng SVG (khung 48 × 48), co giãn theo
 * khung chứa. Đầu thu nhỏ để chừa chỗ cho thân, váy xòe và đôi chân; giày chạm đáy khung.
 */
export function RedHood({
  scared = false,
  className,
}: RedHoodProps): ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    >
      {/* Đôi chân và giày. */}
      <rect x="19.6" y="41" width="3.2" height="5.2" rx="1.2" fill={SKIN} />
      <rect x="25.2" y="41" width="3.2" height="5.2" rx="1.2" fill={SKIN} />
      <ellipse cx="21.2" cy="46.4" rx="3.1" ry="1.5" fill="#7a3b2e" />
      <ellipse cx="26.8" cy="46.4" rx="3.1" ry="1.5" fill="#7a3b2e" />

      {/* Váy xòe, viền trắng ở gấu váy. */}
      <path d="M17 32 L31 32 L40 43.4 Q24 46.2 8 43.4 Z" fill={DRESS} />
      <path
        d="M8.5 42.2 Q24 45 39.5 42.2"
        fill="none"
        stroke="#fff"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Thân váy. */}
      <path d="M18.4 28 L29.6 28 L31 33 L17 33 Z" fill={DRESS} />
      {/* Tạp dề trắng. */}
      <path d="M21 33 L27 33 L28.4 42.6 Q24 43.6 19.6 42.6 Z" fill="#fff" />

      {/* Tay áo đỏ và đôi bàn tay. */}
      <path
        d="M17.6 30 L14.6 36"
        stroke={CAPE}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M30.4 30 L33.4 36"
        stroke={CAPE}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="14.2" cy="37.2" r="1.9" fill={SKIN} />
      <circle cx="33.8" cy="37.2" r="1.9" fill={SKIN} />

      {/* Áo choàng đỏ ngắn trên vai. */}
      <path
        d="M14.4 29.6 Q24 25.6 33.6 29.6 L31.4 34 Q24 31 16.6 34 Z"
        fill={CAPE}
      />

      {/* Đầu (thu nhỏ 85% quanh đỉnh mũ). */}
      <g transform="translate(24 5) scale(0.85) translate(-24 -5)">
        {/* Mũ trùm đỏ phía sau đầu. */}
        <circle cx="24" cy="20" r="14" fill="#e53935" />
        <path
          d="M24 5.5 Q30.5 3.5 33.5 9.5 Q28.5 7.5 24 8.5 Z"
          fill="#c62828"
        />
        {/* Mặt. */}
        <ellipse cx="24" cy="22.5" rx="10" ry="10.5" fill={SKIN} />
        {/* Má hồng. */}
        <circle cx="17" cy="26" r="2.6" fill="#ff9aa2" opacity="0.7" />
        <circle cx="31" cy="26" r="2.6" fill="#ff9aa2" opacity="0.7" />
        {scared ? (
          <>
            <circle
              cx="20"
              cy="22"
              r="2.4"
              fill="#fff"
              stroke="#3b2a20"
              strokeWidth="0.8"
            />
            <circle
              cx="28"
              cy="22"
              r="2.4"
              fill="#fff"
              stroke="#3b2a20"
              strokeWidth="0.8"
            />
            <circle cx="20" cy="22.4" r="1.2" fill="#3b2a20" />
            <circle cx="28" cy="22.4" r="1.2" fill="#3b2a20" />
            <path
              d="M16.5 17.5 L22 18.8 M31.5 17.5 L26 18.8"
              stroke="#3b2a20"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <ellipse cx="24" cy="28.5" rx="2" ry="2.6" fill="#8b3a3a" />
          </>
        ) : (
          <>
            {/* Mắt cười nhắm lại, cong lên như 😊 của Noto. */}
            <path
              d="M17.7 23 Q20 19.2 22.3 23"
              fill="none"
              stroke="#3b2a20"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M25.7 23 Q28 19.2 30.3 23"
              fill="none"
              stroke="#3b2a20"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M20.6 26.6 Q24 30.6 27.4 26.6"
              fill="none"
              stroke="#3b2a20"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </>
        )}
      </g>
    </svg>
  );
}

export default RedHood;
