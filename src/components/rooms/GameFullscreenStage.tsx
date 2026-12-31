import React, {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {Maximize2, Minimize2, RotateCcw, RotateCw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';

export interface GameStageViewContextValue {
  isFullscreen: boolean;
  isCssRotated: boolean;
  isNativeLandscape: boolean;
  toggleFullscreen: () => void;
  enterLandscapeFullscreen: () => void;
  toggleCssRotation: () => void;
  exitFullscreen: () => void;
}

const GameStageViewContext = createContext<GameStageViewContextValue>({
  isFullscreen: false,
  isCssRotated: false,
  isNativeLandscape: false,
  toggleFullscreen: () => {},
  enterLandscapeFullscreen: () => {},
  toggleCssRotation: () => {},
  exitFullscreen: () => {},
});

export function useGameStageView(): GameStageViewContextValue {
  return useContext(GameStageViewContext);
}

export interface GameFullscreenFinishOverlay {
  headline: string;
  reason?: string | null;
  actionLabel: string;
  disabled?: boolean;
  onAction: () => void;
}

interface GameFullscreenStageProps {
  title?: string;
  subtitle?: string;
  preferLandscape?: boolean;
  onRestart?: () => void;
  restartLabel?: string;
  restartDisabled?: boolean;
  finishOverlay?: GameFullscreenFinishOverlay | null;
  children: React.ReactNode;
}

function getFullscreenElement(): Element | null {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

async function requestNativeFullscreen(el: HTMLElement): Promise<boolean> {
  const target = el as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (target.requestFullscreen) {
      await target.requestFullscreen();
      return true;
    }
    if (target.webkitRequestFullscreen) {
      await target.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // Restricted in iframe or iOS Safari — CSS fullscreen fallback handles it
  }
  return false;
}

async function exitNativeFullscreen(): Promise<void> {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  try {
    if (doc.fullscreenElement && doc.exitFullscreen) {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // ignore
  }
}

async function tryLockLandscape(): Promise<boolean> {
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orientation?.lock) {
      await orientation.lock('landscape');
      return true;
    }
  } catch {
    // Not supported or denied — caller falls back to CSS rotation
  }
  return false;
}

function tryUnlockOrientation(): void {
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      unlock?: () => void;
    };
    orientation?.unlock?.();
  } catch {
    // ignore
  }
}

function detectPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth <= 900 ||
    window.matchMedia?.('(pointer: coarse)').matches === true
  );
}

export const GameFullscreenStage: React.FC<GameFullscreenStageProps> = ({
  title,
  subtitle,
  preferLandscape = false,
  onRestart,
  restartLabel = 'Chơi lại',
  restartDisabled = false,
  finishOverlay = null,
  children,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const enteredNativeFsRef = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wantCssRotate, setWantCssRotate] = useState(false);
  const [isPortrait, setIsPortrait] = useState<boolean>(detectPortraitViewport);
  const [isMobile, setIsMobile] = useState<boolean>(detectMobileViewport);

  // Sync viewport orientation changes so physical rotation never double-rotates
  useEffect(() => {
    const update = () => {
      const portrait = detectPortraitViewport();
      setIsPortrait(portrait);
      setIsMobile(detectMobileViewport());
      if (!portrait) {
        // User physically turned phone sideways; remove CSS rotation
        setWantCssRotate(false);
      }
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  // Track native fullscreen exit (e.g., user hits Esc or Android back gesture)
  useEffect(() => {
    const onFsChange = () => {
      const active = getFullscreenElement();
      if (!active && enteredNativeFsRef.current) {
        enteredNativeFsRef.current = false;
        setIsFullscreen(false);
        setWantCssRotate(false);
        tryUnlockOrientation();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const exitFullscreen = useCallback(() => {
    soundEngine.playUiTap(0.92);
    enteredNativeFsRef.current = false;
    setIsFullscreen(false);
    setWantCssRotate(false);
    tryUnlockOrientation();
    void exitNativeFullscreen();
  }, []);

  const enterDesktopFullscreen = useCallback(async () => {
    soundEngine.playUiTap(1.08);
    setIsFullscreen(true);
    setWantCssRotate(false);
    if (stageRef.current) {
      enteredNativeFsRef.current = await requestNativeFullscreen(stageRef.current);
    }
  }, []);

  const enterLandscapeFullscreen = useCallback(async () => {
    soundEngine.playUiTap(1.1);
    setIsFullscreen(true);
    if (stageRef.current) {
      enteredNativeFsRef.current = await requestNativeFullscreen(stageRef.current);
    }
    const locked = await tryLockLandscape();
    // Wait briefly to see if device viewport genuinely switched to landscape
    window.setTimeout(() => {
      if (detectPortraitViewport()) {
        // Either lock failed or sandbox blocked it — rotate smoothly via CSS!
        setWantCssRotate(true);
      } else if (locked) {
        setWantCssRotate(false);
      }
    }, 120);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
      return;
    }
    if (isMobile && (preferLandscape || isPortrait)) {
      void enterLandscapeFullscreen();
    } else {
      void enterDesktopFullscreen();
    }
  }, [isFullscreen, isMobile, isPortrait, preferLandscape, exitFullscreen, enterLandscapeFullscreen, enterDesktopFullscreen]);

  const toggleCssRotation = useCallback(() => {
    soundEngine.playUiTap(1.05);
    if (!isFullscreen) {
      void enterLandscapeFullscreen();
      return;
    }
    setWantCssRotate((prev) => {
      if (!prev && detectPortraitViewport()) return true;
      return false;
    });
  }, [isFullscreen, enterLandscapeFullscreen]);

  // Escape key exits fullscreen & lock body scroll while fullscreen is active
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        exitFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, exitFullscreen]);

  // Unlock orientation if component unmounts while fullscreen
  useEffect(() => {
    return () => {
      tryUnlockOrientation();
      if (getFullscreenElement()) {
        void exitNativeFullscreen();
      }
    };
  }, []);

  const isCssRotated = isFullscreen && wantCssRotate && isPortrait;
  const isNativeLandscape = isFullscreen && !isPortrait;

  const ctxValue: GameStageViewContextValue = {
    isFullscreen,
    isCssRotated,
    isNativeLandscape,
    toggleFullscreen,
    enterLandscapeFullscreen,
    toggleCssRotation,
    exitFullscreen,
  };

  const innerStyle: React.CSSProperties | undefined = isCssRotated
    ? {
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: '100dvh',
        height: '100dvw',
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
      }
    : undefined;

  const useDarkStage = preferLandscape;
  const stageBgClass = useDarkStage
    ? 'bg-slate-950 text-white'
    : 'bg-[var(--bg-canvas)] text-[var(--text-primary)]';
  const topBtnClass = useDarkStage
    ? 'bg-white/12 hover:bg-white/22 border border-white/15 text-white'
    : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)]';
  const subTextClass = useDarkStage ? 'text-white/70' : 'text-[var(--text-secondary)]';

  return (
    <GameStageViewContext.Provider value={ctxValue}>
      <div
        ref={stageRef}
        className={
          isFullscreen
            ? `fixed inset-0 z-[100] flex flex-col overflow-hidden ${stageBgClass}`
            : 'relative space-y-3'
        }
      >
        {isFullscreen ? (
          <div
            style={innerStyle}
            className={
              isCssRotated
                ? `flex flex-col overflow-hidden px-3 py-2 ${stageBgClass}`
                : 'w-full h-full flex flex-col overflow-hidden px-3 sm:px-5 py-2.5 sm:py-3.5'
            }
          >
            {/* Compact fullscreen top bar */}
            <div className="shrink-0 flex items-center justify-between gap-2 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                {title && (
                  <span className="text-xs sm:text-sm font-extrabold font-display truncate">
                    {title}
                  </span>
                )}
                {subtitle && (
                  <span className={`hidden sm:inline text-[11px] font-semibold truncate ${subTextClass}`}>
                    {subtitle}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onRestart && (
                  <button
                    type="button"
                    disabled={restartDisabled}
                    onClick={() => {
                      soundEngine.playUiTap(1.08);
                      onRestart();
                    }}
                    title="Chơi lại ván mới"
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap shadow disabled:opacity-60 disabled:cursor-default"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{restartLabel}</span>
                  </button>
                )}

                {(isPortrait || isCssRotated) && (
                  <button
                    type="button"
                    onClick={toggleCssRotation}
                    title={isCssRotated ? 'Xoay về dọc' : 'Xoay ngang màn hình'}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold cursor-pointer transition whitespace-nowrap ${topBtnClass}`}
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${isCssRotated ? 'text-amber-400' : ''}`} />
                    <span>{isCssRotated ? 'Xoay lại' : 'Xoay ngang'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={exitFullscreen}
                  title="Thu nhỏ (Esc)"
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600/90 hover:bg-rose-500 px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer transition whitespace-nowrap shadow"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Thu nhỏ</span>
                </button>
              </div>
            </div>

            {/* Game viewport filling all remaining space */}
            <div
              className={
                useDarkStage
                  ? 'relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden'
                  : 'relative flex-1 min-h-0 w-full flex items-start justify-center overflow-auto py-1'
              }
            >
              {children}

              {finishOverlay && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
                  <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] text-[var(--text-primary)] border-2 border-amber-400/85 p-5 sm:p-6 text-center space-y-3 shadow-2xl">
                    <h3 className="text-lg font-extrabold font-display leading-snug">
                      {finishOverlay.headline}
                    </h3>
                    {finishOverlay.reason && (
                      <p className="text-xs font-medium text-[var(--text-secondary)]">
                        {finishOverlay.reason}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={finishOverlay.disabled}
                        onClick={() => {
                          soundEngine.playUiTap(1.1);
                          finishOverlay.onAction();
                        }}
                        className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold cursor-pointer disabled:opacity-60"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>{finishOverlay.actionLabel}</span>
                      </button>
                      <button
                        type="button"
                        onClick={exitFullscreen}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Minimize2 className="w-3.5 h-3.5" />
                        <span>Thu nhỏ</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Subtle action bar above game board */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[var(--accent-primary)] truncate">
                {subtitle || title}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Mobile-first Rotate + Fullscreen CTA */}
                <button
                  type="button"
                  onClick={() => void enterLandscapeFullscreen()}
                  className="inline-flex sm:hidden items-center gap-1.5 rounded-full bg-slate-900 text-white px-3 py-1.5 text-[11px] font-extrabold shadow-xs cursor-pointer active:scale-95 transition whitespace-nowrap"
                >
                  <RotateCw className="w-3.5 h-3.5 text-amber-300" />
                  <span>Xoay ngang &amp; Toàn màn hình</span>
                </button>

                {/* Desktop & tablet Fullscreen button */}
                <button
                  type="button"
                  onClick={() => void enterDesktopFullscreen()}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-1.5 text-[11px] font-extrabold text-[var(--text-primary)] cursor-pointer transition whitespace-nowrap"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Toàn màn hình</span>
                </button>

                {/* Extra quick landscape button on tablet/small desktop if portrait */}
                {isPortrait && (
                  <button
                    type="button"
                    onClick={() => void enterLandscapeFullscreen()}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white px-3 py-1.5 text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-amber-300" />
                    <span>Xoay ngang</span>
                  </button>
                )}
              </div>
            </div>

            {children}
          </>
        )}
      </div>
    </GameStageViewContext.Provider>
  );
};
