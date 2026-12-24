import { useEffect } from 'react';

/** Các phần tử có hiệu ứng nút bị ấn xuống. */
const PRESSABLE =
  '.answer-option, .control-button, .nav-button, .number-button, .parent-button, .done-next-button, .counting-object';

/** Giữ hiệu ứng ấn tối thiểu chừng này để cú chạm nhanh vẫn thấy nút lún xuống. */
const MIN_PRESS_MS = 120;

/**
 * Gắn thuộc tính `data-pressed` cho nút đang được ấn, thay cho `:active`.
 * `:active` có thể bị kẹt sau khi chạm (Firefox, một số trình duyệt di động), làm nút trông như
 * vẫn đang ấn. Ở đây thuộc tính luôn được gỡ khi nhả tay, hủy chạm, nhả phím hoặc cửa sổ mất focus.
 * Dùng data attribute thay vì class để React không xóa mất khi render lại className.
 * Gọi một lần trong App.
 */
export function usePressFeedback(): void {
  useEffect(() => {
    let pressed: Element | null = null;
    let pressedAt = 0;
    let timer: number | undefined;

    const clear = (): void => {
      window.clearTimeout(timer);
      timer = undefined;
      pressed?.removeAttribute('data-pressed');
      pressed = null;
    };

    const press = (el: Element | null): void => {
      clear();
      if (!el || el.matches(":disabled, [aria-disabled='true']")) return;
      pressed = el;
      pressedAt = performance.now();
      el.setAttribute('data-pressed', '');
    };

    const release = (): void => {
      if (!pressed || timer !== undefined) return;
      const remaining = MIN_PRESS_MS - (performance.now() - pressedAt);
      if (remaining <= 0) clear();
      else timer = window.setTimeout(clear, remaining);
    };

    const onPointerDown = (e: PointerEvent): void => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      press(e.target instanceof Element ? e.target.closest(PRESSABLE) : null);
    };

    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
      const focused = document.activeElement;
      press(focused instanceof Element ? focused.closest(PRESSABLE) : null);
    };

    const onKeyUp = (e: KeyboardEvent): void => {
      if (e.key === 'Enter' || e.key === ' ') release();
    };

    // Capture để vẫn nhận được khi component con gọi stopPropagation.
    const capture: AddEventListenerOptions = { capture: true };
    document.addEventListener('pointerdown', onPointerDown, capture);
    window.addEventListener('pointerup', release, capture);
    window.addEventListener('pointercancel', release, capture);
    document.addEventListener('keydown', onKeyDown, capture);
    document.addEventListener('keyup', onKeyUp, capture);
    window.addEventListener('blur', clear);

    return () => {
      clear();
      document.removeEventListener('pointerdown', onPointerDown, capture);
      window.removeEventListener('pointerup', release, capture);
      window.removeEventListener('pointercancel', release, capture);
      document.removeEventListener('keydown', onKeyDown, capture);
      document.removeEventListener('keyup', onKeyUp, capture);
      window.removeEventListener('blur', clear);
    };
  }, []);
}
