import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement, RefObject } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LearnScreen } from './components/LearnScreen';
import { NavBar } from './components/NavBar';
import type { Screen } from './components/NavBar';
import { ParentButton } from './components/ParentButton';
import { ParentScreen } from './components/ParentScreen';
import { QuizScreen } from './components/QuizScreen';
import { useAnimationPreload } from './hooks/useAnimationPreload';
import { useAudioUnlock } from './hooks/useAudioUnlock';
import { useEnabledQuizTypes } from './hooks/useEnabledQuizTypes';
import { useLastLearnNumber } from './hooks/useLastLearnNumber';
import type { QuizType } from './logic/quizTypes';

const OPEN_ERROR_TEXT = 'Không thể mở màn hình này';

/** Báo màn hình đã mount thành công (không render được nếu anh em của nó ném lỗi). */
function ScreenReady({ onReady }: { onReady: () => void }): null {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

interface ChildShellProps {
  screen: Screen;
  onSelect: (next: Screen) => void;
  openFailed: boolean;
  onScreenError: () => void;
  onReady: () => void;
  learnNumber: number;
  onLearnNumberChange: (n: number) => void;
  enabledQuizTypes: readonly QuizType[];
  onOpenParent: () => void;
  parentButtonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Header + màn hình con (Learn_Screen hoặc Quiz_Screen) ở Root_Route "/".
 * Khai báo ở cấp module để không bị tạo lại (và remount) mỗi lần App render.
 */
function ChildShell({
  screen,
  onSelect,
  openFailed,
  onScreenError,
  onReady,
  learnNumber,
  onLearnNumberChange,
  enabledQuizTypes,
  onOpenParent,
  parentButtonRef,
}: ChildShellProps): ReactElement {
  return (
    <div className="app">
      <header className="app-header">
        <NavBar screen={screen} onSelect={onSelect} />
        <ParentButton ref={parentButtonRef} onOpen={onOpenParent} />
      </header>
      {openFailed && (
        <p className="app-error" role="alert" aria-label={OPEN_ERROR_TEXT}>
          <span aria-hidden="true">⚠️</span>
        </p>
      )}
      <main className="app-main">
        <ErrorBoundary key={screen} onError={onScreenError}>
          {screen === 'learn' ? (
            <LearnScreen
              number={learnNumber}
              onNumberChange={onLearnNumberChange}
            />
          ) : (
            <QuizScreen enabledTypes={enabledQuizTypes} />
          )}
          <ScreenReady onReady={onReady} />
        </ErrorBoundary>
      </main>
    </div>
  );
}

export function App(): ReactElement {
  useAudioUnlock();
  // Tải ngầm ảnh, giọng đọc số và hoạt hình emoji sau màn hình đầu tiên.
  useAnimationPreload();

  // State dùng chung nằm trên <Routes> nên được giữ khi đổi route.
  const [screen, setScreen] = useState<Screen>('learn');
  const [learnNumber, setLearnNumber] = useLastLearnNumber();
  const [enabledQuizTypes, setEnabledQuizTypes] = useEnabledQuizTypes();
  const [openFailed, setOpenFailed] = useState(false);
  // Màn hình gần nhất đã mount thành công; dùng để giữ màn hình cũ khi màn hình mới lỗi (5.6).
  const lastGoodRef = useRef<Screen | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const parentButtonRef = useRef<HTMLButtonElement | null>(null);
  // Đặt khi rời Parent_Screen bằng nút "Xong"; effect bên dưới đưa focus về ⚙️ rồi xoá cờ.
  const returnFocusRef = useRef(false);

  const openParent = useCallback((): void => {
    navigate('/parent', { state: { fromChild: true } });
  }, [navigate]);

  const leaveParent = useCallback((): void => {
    returnFocusRef.current = true;
    const state = location.state as { fromChild?: boolean } | null;
    // Mở qua ⚙️: lùi lịch sử để "Xong" và nút Back của trình duyệt về cùng một chỗ.
    // Mở thẳng bằng URL: về "/" (màn học, giá trị mặc định của `screen`).
    if (state?.fromChild) navigate(-1);
    else navigate('/', { replace: true });
  }, [location.state, navigate]);

  useEffect(() => {
    if (location.pathname === '/' && returnFocusRef.current) {
      returnFocusRef.current = false;
      parentButtonRef.current?.focus();
    }
  }, [location.pathname]);

  const handleSelect = useCallback(
    (next: Screen): void => {
      // Chọn lại tab đang active: không đổi gì, nên không remount.
      if (next === screen) return;
      setOpenFailed(false);
      setScreen(next);
    },
    [screen]
  );

  const handleScreenError = useCallback((): void => {
    setOpenFailed(true);
    if (lastGoodRef.current !== null) setScreen(lastGoodRef.current);
  }, []);

  const handleReady = useCallback((): void => {
    lastGoodRef.current = screen;
  }, [screen]);

  return (
    <Routes>
      <Route
        path="/"
        element={
          <ChildShell
            screen={screen}
            onSelect={handleSelect}
            openFailed={openFailed}
            onScreenError={handleScreenError}
            onReady={handleReady}
            learnNumber={learnNumber}
            onLearnNumberChange={setLearnNumber}
            enabledQuizTypes={enabledQuizTypes}
            onOpenParent={openParent}
            parentButtonRef={parentButtonRef}
          />
        }
      />
      <Route
        path="/parent"
        element={
          <div className="app">
            <ParentScreen
              enabledTypes={enabledQuizTypes}
              onChange={setEnabledQuizTypes}
              onDone={leaveParent}
            />
          </div>
        }
      />
      {/* Đường dẫn lạ: về "/" và hiện Learn_Screen, không báo lỗi. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
