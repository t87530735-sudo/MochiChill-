import React, {useState, useRef, useEffect} from 'react';
import {RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type SheetSize = 'small' | 'medium' | 'large';
type WrapSkin = 'classic' | 'winter' | 'sakura' | 'gold';

const SIZES: Record<SheetSize, {label: string; count: number; cols: number; bigSound: boolean}> = {
  small: {label: 'Nhỏ giòn (36 bóng)', count: 36, cols: 6, bigSound: false},
  medium: {label: 'Vừa chuẩn (25 bóng)', count: 25, cols: 5, bigSound: false},
  large: {label: 'Bóng lớn Bốp! (16 bóng)', count: 16, cols: 4, bigSound: true},
};

const SKINS: Record<WrapSkin, {label: string; sheetBg: string; border: string; bubble: string; popped: string}> = {
  classic: {
    label: 'Xốp trong',
    sheetBg: 'linear-gradient(135deg, #ECFEFF 0%, #E0F2FE 100%)',
    border: '#67E8F9',
    bubble: 'rgba(255, 255, 255, 0.85)',
    popped: 'rgba(148, 163, 184, 0.25)',
  },
  winter: {
    label: 'Tuyết Noel',
    sheetBg: 'linear-gradient(135deg, #E0F2FE 0%, #FFE4E6 100%)',
    border: '#38BDF8',
    bubble: 'rgba(255, 255, 255, 0.92)',
    popped: 'rgba(56, 189, 248, 0.2)',
  },
  sakura: {
    label: 'Hồng Sakura',
    sheetBg: 'linear-gradient(135deg, #FCE7F3 0%, #FDF2F8 100%)',
    border: '#F472B6',
    bubble: 'rgba(255, 245, 250, 0.9)',
    popped: 'rgba(244, 114, 182, 0.22)',
  },
  gold: {
    label: 'Vàng Lễ Hội',
    sheetBg: 'linear-gradient(135deg, #FEF3C7 0%, #FFEDD5 100%)',
    border: '#F59E0B',
    bubble: 'rgba(255, 251, 235, 0.92)',
    popped: 'rgba(245, 158, 11, 0.22)',
  },
};

export const BubbleWrapGame: React.FC = () => {
  const [size, setSize] = useState<SheetSize>('medium');
  const [skin, setSkin] = useState<WrapSkin>('classic');
  const [autoRefill, setAutoRefill] = useState(false);
  const [popped, setPopped] = useState<Record<number, boolean>>({});
  const [sheetFinished, setSheetFinished] = useState(false);
  const [totalPopped, setTotalPopped] = useState(0);

  const draggingRef = useRef(false);
  const lastIdRef = useRef<number | null>(null);

  const meta = SIZES[size];
  const skinMeta = SKINS[skin];

  const resetSheet = (nextSize?: SheetSize) => {
    if (nextSize) setSize(nextSize);
    setPopped({});
    setSheetFinished(false);
  };

  const popAt = (id: number, clientX?: number, clientY?: number) => {
    setPopped((prev) => {
      if (prev[id]) return prev;
      const next = {...prev, [id]: true};
      soundEngine.playBubbleWrapPop(meta.bigSound);
      soundEngine.vibrate(meta.bigSound ? 22 : 12);
      setTotalPopped((t) => t + 1);
      reportGameProgress('bubble-wrap', 1);

      const doneCount = Object.values(next).filter(Boolean).length;
      if (doneCount >= meta.count) {
        setSheetFinished(true);
        soundEngine.playCelebrate();
        reportGameWin('bubble-wrap', 1, clientX, clientY);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!sheetFinished || !autoRefill) return;
    const timer = setTimeout(() => {
      resetSheet();
    }, 1400);
    return () => clearTimeout(timer);
  }, [sheetFinished, autoRefill]);

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const btn = el?.closest('[data-wrap-id]') as HTMLElement | null;
    if (btn) {
      const id = Number(btn.dataset.wrapId);
      if (!Number.isNaN(id) && lastIdRef.current !== id) {
        lastIdRef.current = id;
        popAt(id, e.clientX, e.clientY);
      }
    }
  };

  const poppedCount = Object.values(popped).filter(Boolean).length;

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
          {(Object.keys(SIZES) as SheetSize[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => resetSheet(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                size === s
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {SIZES[s].label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
          {(Object.keys(SKINS) as WrapSkin[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setSkin(k)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                skin === k
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {SKINS[k].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAutoRefill((v) => !v)}
          className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            autoRefill
              ? 'bg-[var(--accent-primary)] text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          Tự nạp tấm mới: {autoRefill ? 'Bật' : 'Tắt'}
        </button>
      </div>

      {/* Tấm xốp nổ */}
      <div className="relative">
        <div
          onPointerMove={handlePointerMove}
          onPointerUp={() => {
            draggingRef.current = false;
            lastIdRef.current = null;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
            lastIdRef.current = null;
          }}
          onPointerLeave={() => {
            draggingRef.current = false;
            lastIdRef.current = null;
          }}
          style={{
            background: skinMeta.sheetBg,
            borderColor: skinMeta.border,
            gridTemplateColumns: `repeat(${meta.cols}, minmax(0, 1fr))`,
          }}
          className="grid gap-2.5 sm:gap-3 p-5 sm:p-6 rounded-[2rem] border-4 shadow-md touch-none"
        >
          {Array.from({length: meta.count}, (_, idx) => {
            const isPopped = !!popped[idx];
            const btnClass =
              size === 'large'
                ? 'w-14 h-14 sm:w-16 sm:h-16'
                : size === 'medium'
                  ? 'w-11 h-11 sm:w-12 sm:h-12'
                  : 'w-9 h-9 sm:w-10 sm:h-10';

            return (
              <button
                key={idx}
                type="button"
                data-wrap-id={idx}
                aria-label={`Bóng xốp ${idx + 1}`}
                aria-pressed={isPopped}
                onPointerDown={(e) => {
                  e.preventDefault();
                  draggingRef.current = true;
                  lastIdRef.current = idx;
                  popAt(idx, e.clientX, e.clientY);
                }}
                style={{
                  backgroundColor: isPopped ? skinMeta.popped : skinMeta.bubble,
                  borderColor: skinMeta.border,
                  boxShadow: isPopped
                    ? 'inset 0 2px 5px rgba(15, 23, 42, 0.25)'
                    : '0 4px 6px rgba(15, 23, 42, 0.14), inset 0 4px 8px rgba(255,255,255,0.95)',
                }}
                className={`relative ${btnClass} rounded-full border-2 transition-transform duration-100 cursor-pointer ${
                  isPopped ? 'scale-90 opacity-65' : 'hover:scale-105 active:scale-90'
                }`}
              >
                {!isPopped && (
                  <span className="pointer-events-none absolute top-1.5 left-2 w-2.5 h-1.5 rounded-full bg-white -rotate-25" />
                )}
              </button>
            );
          })}
        </div>

        {sheetFinished && (
          <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-lg">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Nổ sạch cả tấm! Cảm giác thật đã tay!</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <span className="text-sm font-bold text-[var(--text-secondary)] tabular-nums">
          Đã nổ: {poppedCount}/{meta.count} · Tổng cộng: {totalPopped}
        </span>
        <button
          type="button"
          onClick={() => resetSheet()}
          className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Trải tấm xốp mới</span>
        </button>
      </div>
    </div>
  );
};
