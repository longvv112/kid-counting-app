import { useEffect, useRef } from "react";
import type { ReactElement } from "react";
import { ALL_QUIZ_TYPES } from "../logic/quizTypes";
import type { QuizType } from "../logic/quizTypes";

export interface ParentScreenProps {
  enabledTypes: readonly QuizType[];
  onChange: (next: QuizType[]) => void;
  onDone: () => void;
}

// Màn hình dành cho người lớn: được phép hiển thị chữ tiếng Việt.
const OPTIONS: Record<QuizType, { icon: string; label: string }> = {
  count: { icon: "🔢", label: "Đếm đồ vật" },
  listen: { icon: "👂", label: "Nghe và chọn" },
  compare: { icon: "⚖️", label: "So sánh" },
  match: { icon: "🔗", label: "Ghép số" },
};

const MIN_ONE_TEXT = "Cần bật ít nhất một loại câu đố";

export function ParentScreen({ enabledTypes, onChange, onDone }: ParentScreenProps): ReactElement {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const onlyOne = enabledTypes.length === 1;

  const handleToggle = (type: QuizType, on: boolean): void => {
    const next = on
      ? ALL_QUIZ_TYPES.filter((t) => t === type || enabledTypes.includes(t))
      : enabledTypes.filter((t) => t !== type);
    // Phòng thủ: không bao giờ để rỗng (công tắc cuối đã bị khoá).
    if (next.length === 0) return;
    onChange(next);
  };

  return (
    <section className="parent-screen" aria-labelledby="parent-title">
      <header className="parent-bar">
        <h1 id="parent-title" ref={headingRef} tabIndex={-1}>
          Khu vực phụ huynh
        </h1>
        <button type="button" className="control-button parent-done" onClick={onDone}>
          Xong
        </button>
      </header>

      <div className="parent-content">
        <fieldset className="quiz-type-filter">
          <legend>Loại câu đố</legend>
          {ALL_QUIZ_TYPES.map((type) => {
            const on = enabledTypes.includes(type);
            const option = OPTIONS[type];
            return (
              <label key={type} className="quiz-type-switch">
                <input
                  type="checkbox"
                  role="switch"
                  checked={on}
                  disabled={on && onlyOne}
                  onChange={(e) => handleToggle(type, e.target.checked)}
                />
                <span className="quiz-type-icon" aria-hidden="true">
                  {option.icon}
                </span>
                <span>{option.label}</span>
              </label>
            );
          })}
          <p className="quiz-type-note" role="status">
            {onlyOne ? MIN_ONE_TEXT : ""}
          </p>
        </fieldset>
      </div>
    </section>
  );
}

export default ParentScreen;
