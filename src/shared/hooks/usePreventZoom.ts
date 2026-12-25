import { useEffect } from 'react';

/**
 * Chặn các cử chỉ dễ làm bé thao tác nhầm trên điện thoại và máy tính bảng:
 * - zoom bằng hai ngón (Safari bắn sự kiện gesture*, các trình duyệt khác bắn touchmove nhiều ngón);
 * - zoom bằng Ctrl + lăn chuột hoặc chụm hai ngón trên bàn di chuột;
 * - menu giữ lâu (contextmenu) trên thiết bị cảm ứng.
 * Gọi một lần trong App. Phần còn lại (chạm đúp, kéo-để-tải-lại, bôi đen chữ) xử lý trong CSS
 * và thẻ meta viewport, vì chặn chạm đúp bằng JS sẽ làm mất cú chạm thứ hai của bé.
 */
export function usePreventZoom(): void {
  useEffect(() => {
    const prevent = (event: Event): void => {
      event.preventDefault();
    };
    const onTouchMove = (event: TouchEvent): void => {
      if (event.touches.length > 1) event.preventDefault();
    };
    const onWheel = (event: WheelEvent): void => {
      if (event.ctrlKey) event.preventDefault();
    };
    // preventDefault chỉ có tác dụng với listener không thụ động (passive: false).
    const options: AddEventListenerOptions = { passive: false };
    const gestures = ['gesturestart', 'gesturechange', 'gestureend'];

    for (const name of gestures)
      document.addEventListener(name, prevent, options);
    document.addEventListener('touchmove', onTouchMove, options);
    document.addEventListener('wheel', onWheel, options);

    const touchDevice =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (touchDevice) document.addEventListener('contextmenu', prevent);

    return () => {
      for (const name of gestures) document.removeEventListener(name, prevent);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('wheel', onWheel);
      document.removeEventListener('contextmenu', prevent);
    };
  }, []);
}
