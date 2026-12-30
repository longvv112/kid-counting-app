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
import { ErrorBoundary } from './shared/components/ErrorBoundary';
import { LearnScreen } from './pages/learn/LearnScreen';
import { NavBar } from './shared/components/NavBar';
import type { Screen } from './shared/components/NavBar';
import { ParentScreen } from './pages/parent/ParentScreen';
import { QuizScreen } from './pages/quiz/QuizScreen';
import { useAnimationPreload } from './shared/hooks/useAnimationPreload';
import { useAudioUnlock } from './shared/hooks/useAudioUnlock';
import { useEnabledQuizTypes } from './pages/quiz/useEnabledQuizTypes';
import { useLastLearnNumber } from './pages/learn/useLastLearnNumber';
import { usePreventZoom } from './shared/hooks/usePreventZoom';
import { usePressFeedback } from './shared/hooks/usePressFeedback';
import { useQuizScore } from './pages/quiz/useQuizScore';
import { useSoundOn } from './shared/hooks/useSoundOn';
import { createQuizState, quizReducer } from './pages/quiz/quizEngine';
import { CaughtOverlay } from './pages/quiz/chase/CaughtOverlay';
import { HomeOverlay } from './pages/quiz/chase/HomeOverlay';
import { useChase } from './pages/quiz/chase/useChase';
import { useChaseGoal } from './pages/quiz/chase/useChaseGoal';
import { useChaseOn } from './pages/quiz/chase/useChaseOn';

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
  menuButtonRef: RefObject<HTMLButtonElement | null>;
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
  menuButtonRef,
}: ChildLayoutProps): ReactElement {
  return (
    <div className="app">
      {/* Nút ☰ nổi ở góc trên bên trái (không có thanh header chiếm chỗ của nội dung). */}
      <NavBar
        screen={screen}
        onSelect={onSelect}
        onOpenParent={onOpenParent}
        toggleRef={menuButtonRef}
      />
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
  // Trò cô bé quàng khăn đỏ chạy trốn chó sói: phụ huynh bật/tắt; ván chơi chỉ nằm trong bộ nhớ.
  const [chaseOn, setChaseOn] = useChaseOn();
  // Số câu đúng cần đạt mỗi lượt (độ dài lượt chơi) do phụ huynh chọn.
  const [chaseGoal, setChaseGoal] = useChaseGoal();
  const chase = useChase(chaseOn, chaseGoal);
  // Câu hỏi quiz hiện tại; nằm ở đây để rời màn quiz rồi quay lại vẫn là câu đang làm dở.
  const [quizState, quizDispatch] = useReducer(
    quizReducer,
    enabledQuizTypes,
    createQuizState
  );
  // Phụ huynh vừa tắt loại câu đang làm: bỏ câu đó, tạo câu mới từ các loại còn bật.
  const { next: chaseNext } = chase;
  useEffect(() => {
    if (!enabledQuizTypes.includes(quizState.type)) {
      quizDispatch({ type: 'reset', enabled: enabledQuizTypes });
      chaseNext();
    }
  }, [enabledQuizTypes, quizState.type, chaseNext]);
  // Bộ đếm đúng/sai cho phụ huynh; nằm ở đây để giữ khi đổi màn hình và đổi route.
  const score = useQuizScore();
  const [openFailed, setOpenFailed] = useState(false);
  // Màn hình gần nhất đã mount thành công; dùng để giữ màn hình cũ khi màn hình mới lỗi (5.6).
  const lastGoodRef = useRef<Screen | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  // Màn hình của bé đang mở theo route hiện tại (mặc định là màn học khi ở route khác).
  const screen: Screen = screenFromPath(location.pathname) ?? 'learn';
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  // Đặt khi rời Parent_Screen bằng nút "Xong"; effect bên dưới đưa focus về nút menu ☰ rồi xoá cờ.
  const returnFocusRef = useRef(false);

  const openParent = useCallback((): void => {
    navigate('/parent', { state: { fromChild: true } });
  }, [navigate]);

  const leaveParent = useCallback((): void => {
    returnFocusRef.current = true;
    const state = location.state as { fromChild?: boolean } | null;
    // Mở qua mục "Cài đặt" của menu: lùi lịch sử để "Xong" và nút Back của trình duyệt về cùng một chỗ
    // (đúng màn học hoặc quiz bé đang xem). Mở thẳng bằng URL: về màn học.
    if (state?.fromChild) navigate(-1);
    else navigate(DEFAULT_PATH, { replace: true });
  }, [location.state, navigate]);

  useEffect(() => {
    if (screenFromPath(location.pathname) !== null && returnFocusRef.current) {
      returnFocusRef.current = false;
      menuButtonRef.current?.focus();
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
    <>
      <Routes>
        <Route
          element={
            <ChildLayout
              screen={screen}
              onSelect={handleSelect}
              openFailed={openFailed}
              onOpenParent={openParent}
              menuButtonRef={menuButtonRef}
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
                  chase={chase}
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
                chaseOn={chaseOn}
                onChaseChange={setChaseOn}
                chaseGoal={chaseGoal}
                onChaseGoalChange={setChaseGoal}
                chaseSession={
                  chaseOn
                    ? {
                        done: chase.state.questionsDone,
                        firstTry: chase.state.firstTryDone,
                      }
                    : null
                }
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
      {/* Sói bắt được cô bé: phủ kín toàn bộ app cho bé nghỉ ngơi tới khi chơi lại. */}
      {chaseOn && chase.state.caught && <CaughtOverlay />}
      {/* Cô bé về tới nhà bà: kết thúc lượt chơi, cho bé nghỉ ngơi. */}
      {chaseOn && chase.state.reachedHome && <HomeOverlay />}
    </>
  );
}

export default App;
