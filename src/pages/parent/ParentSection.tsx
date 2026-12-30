import type { ReactElement, ReactNode } from 'react';

export interface ParentSectionProps {
  icon: string;
  title: string;
  /** Tóm tắt giá trị hiện tại, hiện ở tiêu đề khi mục đang thu gọn. */
  hint?: string;
  /** Mục mở sẵn khi vào màn hình (sau đó phụ huynh tự đóng/mở). */
  defaultOpen?: boolean;
  children: ReactNode;
}

/**
 * Một mục của màn phụ huynh có thể thu gọn/mở rộng. Dùng thẻ <details>/<summary> của trình duyệt
 * nên bàn phím (Enter, Space) và trình đọc màn hình hoạt động sẵn. Khi thu gọn, tiêu đề hiện
 * thêm một dòng tóm tắt giá trị hiện tại để khỏi phải mở ra xem.
 */
export function ParentSection({
  icon,
  title,
  hint,
  defaultOpen = false,
  children,
}: ParentSectionProps): ReactElement {
  return (
    <details className="parent-section" open={defaultOpen || undefined}>
      <summary className="parent-section-summary">
        <span className="parent-section-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="parent-section-title">{title}</span>
        {hint && <span className="parent-section-hint">{hint}</span>}
      </summary>
      <div className="parent-section-body">{children}</div>
    </details>
  );
}

export default ParentSection;
