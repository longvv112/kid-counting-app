import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import {
  Navigate,
  Outlet,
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
import { usePreventZoom } from './hooks/usePreventZoom';
import { usePressFeedback } from './hooks/usePressFeedback';
import { useQuizScore } from './hooks/useQuizScore';
import { useSoundOn } from './hooks/useSoundOn';
import { createQuizState, quizReducer } from './logic/quizEngine';

const OPEN_ERROR_TEXT = 'Không thể mở màn hình này';

// Mỗi màn hình của bé có một route riêng.
const SCREEN_PATH: Record<Screen, string> = {
  learn: '/learn',
  quiz: '/quiz',
};
const DEFAULT_PATH = SCREEN_PATH.learn;

function screenFromPath(pathname: string): Screen | null {
  if (pathname === SCREEN_PATH.learn) return 'learn';
  if (pathname === SCREEN_PATH.quiz) return 'quiz';
  return null;
}

/** Báo màn hình đã mount thành công (không render được nếu anh em của nó ném lỗi). */
function ScreenReady({ onReady }: { onReady: () => void }): null {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

interface ScreenFrameProps {
  screen: Screen;
  onError: () => void;
  onReady: (screen: Screen) => void;
  children: ReactNode;
}

/** Bọc một màn hình của bé bằng ErrorBoundary và báo khi màn hình mount thành công. */
function ScreenFrame({
  screen,
  onError,
  onReady,
  children,
}: ScreenFrameProps): ReactElement {
  const handleReady = useCallback(
    (): void => onReady(screen),
    [onReady, screen]
  );
  return (
    <ErrorBoundary key={screen} onError={onError}>
      {children}
      <ScreenReady onReady={handleReady} />
    </ErrorBoundary>
  );
}

interface ChildLayoutProps {
  screen: Screen;
  onSelect: (next: Screen) => void;
  openFailed: boolean;
  onOpenParent: () => void;
  parentButtonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Header + vùng nội dung dùng chung cho các route của bé (/learn và /quiz).
 * Khai báo ở cấp module để không bị tạo lại (và remount) mỗi lần App render; nhờ là layout route
 * nên header giữ nguyên khi đổi giữa màn học và quiz.
 */
function ChildLayout({
  screen,
  onSelect,
  openFailed,
  onOpenParent,
  parentButtonRef,
}: ChildLayoutProps): ReactElement {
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
        <Outlet />
      </main>
    </div>
  );
}

export function App(): ReactElement {
  useAudioUnlock();
  // Không cho zoom hay các cử chỉ tương tự, tránh bé thao tác nhầm.
  usePreventZoom();
  // Hiệu ứng nút bị ấn bằng data-pressed (không dùng :active vì có thể bị kẹt sau khi chạm).
  usePressFeedback();
  // Tải ngầm ảnh, giọng đọc số và hoạt hình emoji sau màn hình đầu tiên.
  useAnimationPreload();

  // State dùng chung nằm trên <Routes> nên được giữ khi đổi route.
  const [learnNumber, setLearnNumber] = useLastLearnNumber();
  const [enabledQuizTypes, setEnabledQuizTypes] = useEnabledQuizTypes();
  // Phụ huynh bật/tắt tiếng; lưu lại giữa các lần mở app.
  const [soundOn, setSoundOn] = useSoundOn();
  // Câu hỏi quiz hiện tại; nằm ở đây để rời màn quiz rồi quay lại vẫn là câu đang làm dở.
  const [quizState, quizDispatch] = useReducer(
    quizReducer,
    enabledQuizTypes,
    createQuizState
  );
  // Phụ huynh vừa tắt loại câu đang làm: bỏ câu đó, tạo câu mới từ các loại còn bật.
  useEffect(() => {
    if (!enabledQuizTypes.includes(quizState.type)) {
      quizDispatch({ type: 'reset', enabled: enabledQuizTypes });
    }
  }, [enabledQuizTypes, quizState.type]);
  // Bộ đếm đúng/sai cho phụ huynh; nằm ở đây để giữ khi đổi màn hình và đổi route.
  const score = useQuizScore();
  const [openFailed, setOpenFailed] = useState(false);
  // Màn hình gần nhất đã mount thành công; dùng để giữ màn hình cũ khi màn hình mới lỗi (5.6).
  const lastGoodRef = useRef<Screen | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  // Màn hình của bé đang mở theo route hiện tại (mặc định là màn học khi ở route khác).
  const screen: Screen = screenFromPath(location.pathname) ?? 'learn';
  const parentButtonRef = useRef<HTMLButtonElement | null>(null);
  // Đặt khi rời Parent_Screen bằng nút "Xong"; effect bên dưới đưa focus về ⚙️ rồi xoá cờ.
  const returnFocusRef = useRef(false);

  const openParent = useCallback((): void => {
    navigate('/parent', { state: { fromChild: true } });
  }, [navigate]);

  const leaveParent = useCallback((): void => {
    returnFocusRef.current = true;
    const state = location.state as { fromChild?: boolean } | null;
    // Mở qua ⚙️: lùi lịch sử để "Xong" và nút Back của trình duyệt về cùng một chỗ
    // (đúng màn học hoặc quiz bé đang xem). Mở thẳng bằng URL: về màn học.
    if (state?.fromChild) navigate(-1);
    else navigate(DEFAULT_PATH, { replace: true });
  }, [location.state, navigate]);

  useEffect(() => {
    if (screenFromPath(location.pathname) !== null && returnFocusRef.current) {
      returnFocusRef.current = false;
      parentButtonRef.current?.focus();
    }
  }, [location.pathname]);

  const handleSelect = useCallback(
    (next: Screen): void => {
      // Chọn lại tab đang active: không đổi gì, nên không remount.
      if (next === screen) return;
      setOpenFailed(false);
      navigate(SCREEN_PATH[next]);
    },
    [navigate, screen]
  );

  const handleScreenError = useCallback((): void => {
    setOpenFailed(true);
    if (lastGoodRef.current !== null) {
      navigate(SCREEN_PATH[lastGoodRef.current], { replace: true });
    }
  }, [navigate]);

  const handleReady = useCallback((ready: Screen): void => {
    lastGoodRef.current = ready;
  }, []);

  return (
    <Routes>
      <Route
        element={
          <ChildLayout
            screen={screen}
            onSelect={handleSelect}
            openFailed={openFailed}
            onOpenParent={openParent}
            parentButtonRef={parentButtonRef}
          />
        }
      >
        <Route
          path={SCREEN_PATH.learn}
          element={
            <ScreenFrame
              screen="learn"
              onError={handleScreenError}
              onReady={handleReady}
            >
              <LearnScreen
                number={learnNumber}
                onNumberChange={setLearnNumber}
              />
            </ScreenFrame>
          }
        />
        <Route
          path={SCREEN_PATH.quiz}
          element={
            <ScreenFrame
              screen="quiz"
              onError={handleScreenError}
              onReady={handleReady}
            >
              <QuizScreen
                state={quizState}
                dispatch={quizDispatch}
                enabledTypes={enabledQuizTypes}
                onScore={score.record}
              />
            </ScreenFrame>
          }
        />
      </Route>
      <Route
        path="/parent"
        element={
          <div className="app">
            <ParentScreen
              enabledTypes={enabledQuizTypes}
              onChange={setEnabledQuizTypes}
              soundOn={soundOn}
              onSoundChange={setSoundOn}
              scores={score.byType}
              total={score.total}
              onResetScore={score.reset}
              onDone={leaveParent}
            />
          </div>
        }
      />
      {/* "/" và mọi đường dẫn lạ: về màn học, không báo lỗi. */}
      <Route path="*" element={<Navigate to={DEFAULT_PATH} replace />} />
    </Routes>
  );
}

export default App;
