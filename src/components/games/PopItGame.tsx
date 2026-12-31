import React, {useState, useRef, useEffect} from 'react';
import {RotateCw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type PopShape = 'circle' | 'square' | 'heart' | 'cloud' | 'paw' | 'tree';
type ColorMode = 'pastel' | 'rainbow' | 'neon' | 'festive' | 'random';
type PastelHue = 'mint' | 'pink' | 'butter' | 'lavender';

interface BubbleCoord {
  id: number;
  row: number;
  col: number;
}

const RAINBOW_ROWS = [
  {bg: '#FB7185', rim: '#F43F5E', pressed: '#E11D48'},
  {bg: '#FBBF24', rim: '#F59E0B', pressed: '#D97706'},
  {bg: '#34D399', rim: '#10B981', pressed: '#059669'},
  {bg: '#60A5FA', rim: '#3B82F6', pressed: '#2563EB'},
  {bg: '#C084FC', rim: '#A855F7', pressed: '#9333EA'},
  {bg: '#F472B6', rim: '#EC4899', pressed: '#DB2777'},
];

const NEON_ROWS = [
  {bg: '#22D3EE', rim: '#06B6D4', pressed: '#0E7490', glow: '0 0 14px rgba(34,211,238,0.85)'},
  {bg: '#E879F9', rim: '#D946EF', pressed: '#A21CAF', glow: '0 0 14px rgba(232,121,249,0.85)'},
  {bg: '#4ADE80', rim: '#22C55E', pressed: '#15803D', glow: '0 0 14px rgba(74,222,128,0.85)'},
  {bg: '#FACC15', rim: '#EAB308', pressed: '#A16207', glow: '0 0 14px rgba(250,204,21,0.85)'},
];

const PASTEL_PALETTES: Record<PastelHue, {label: string; frame: string; bg: string; rim: string; pressed: string}> = {
  mint: {label: 'Bạc hà', frame: '#D1FAE5', bg: '#6EE7B7', rim: '#34D399', pressed: '#10B981'},
  pink: {label: 'Hồng phấn', frame: '#FCE7F3', bg: '#F9A8D4', rim: '#F472B6', pressed: '#EC4899'},
  butter: {label: 'Vàng bơ', frame: '#FEF9C3', bg: '#FDE047', rim: '#FACC15', pressed: '#EAB308'},
  lavender: {label: 'Oải hương', frame: '#F3E8FF', bg: '#D8B4FE', rim: '#C084FC', pressed: '#A855F7'},
};

const FESTIVE_ROWS = [
  {bg: '#F87171', rim: '#DC2626', pressed: '#B91C1C'},
  {bg: '#34D399', rim: '#059669', pressed: '#047857'},
  {bg: '#FBBF24', rim: '#D97706', pressed: '#B45309'},
  {bg: '#93C5FD', rim: '#2563EB', pressed: '#1D4ED8'},
];

const SHAPE_LAYOUTS: Record<PopShape, {label: string; rows: number[]}> = {
  circle: {label: 'Hình Tròn', rows: [3, 5, 5, 5, 3]},
  square: {label: 'Lưới Lớn 6×6', rows: [6, 6, 6, 6, 6, 6]},
  heart: {label: 'Trái Tim', rows: [4, 5, 5, 3, 1]},
  cloud: {label: 'Đám Mây', rows: [3, 5, 6, 4]},
  paw: {label: 'Chân Mèo', rows: [4, 3, 4, 2]},
  tree: {label: 'Cây Thông Noel', rows: [1, 2, 3, 4, 2]},
};

const RANDOM_COLORS = ['#F472B6', '#60A5FA', '#34D399', '#FBBF24', '#C084FC', '#FB7185'];

export const PopItGame: React.FC = () => {
  const [shape, setShape] = useState<PopShape>('circle');
  const [colorMode, setColorMode] = useState<ColorMode>('rainbow');
  const [pastelHue, setPastelHue] = useState<PastelHue>('mint');
  const [autoRecover, setAutoRecover] = useState(false);
  const [flipping, setFlipping] = useState(false);

  const [popped, setPopped] = useState<Record<number, boolean>>({});
  const [randomMap, setRandomMap] = useState<Record<number, string>>({});
  const [totalPops, setTotalPops] = useState(0);

  const isPointerDown = useRef(false);
  const lastDraggedId = useRef<number | null>(null);
  const autoRecoverRef = useRef(autoRecover);

  useEffect(() => {
    autoRecoverRef.current = autoRecover;
  }, [autoRecover]);

  const rowsLayout = SHAPE_LAYOUTS[shape].rows;
  const bubbles: BubbleCoord[][] = [];
  let runningId = 0;
  rowsLayout.forEach((count, rIdx) => {
    const rowArr: BubbleCoord[] = [];
    for (let c = 0; c < count; c++) {
      rowArr.push({id: runningId++, row: rIdx, col: c});
    }
    bubbles.push(rowArr);
  });

  const toggleBubble = (id: number, rowIdx: number) => {
    setPopped((prev) => {
      const wasPopped = !!prev[id];
      const next = {...prev, [id]: !wasPopped};
      soundEngine.playPop(rowIdx, wasPopped);
      soundEngine.vibrate(14);
      setTotalPops((t) => t + 1);
      reportGameProgress('pop-it', 1);

      const nextCount = Object.values(next).filter(Boolean).length;
      if (!wasPopped && nextCount === runningId) {
        soundEngine.playCelebrate();
        reportGameWin('pop-it', 0);
      }

      if (colorMode === 'random') {
        const picked = RANDOM_COLORS[Math.floor(Math.random() * RANDOM_COLORS.length)];
        setRandomMap((rm) => ({...rm, [id]: picked}));
      }

      if (!wasPopped && autoRecoverRef.current) {
        setTimeout(() => {
          setPopped((cur) => {
            if (!cur[id]) return cur;
            soundEngine.playPop(rowIdx, true);
            return {...cur, [id]: false};
          });
        }, 2800);
      }

      return next;
    });
  };

  // Fix cảm ứng vuốt liên tiếp trên di động bằng elementFromPoint
  const handleContainerPointerMove = (e: React.PointerEvent) => {
    if (!isPointerDown.current) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const btn = el?.closest('[data-bubble-id]') as HTMLElement | null;
    if (btn) {
      const id = Number(btn.dataset.bubbleId);
      const row = Number(btn.dataset.bubbleRow);
      if (!Number.isNaN(id) && lastDraggedId.current !== id) {
        lastDraggedId.current = id;
        toggleBubble(id, row);
      }
    }
  };

  const flipBoard = () => {
    setFlipping(true);
    soundEngine.playCelebrate();
    soundEngine.vibrate([12, 30, 12]);
    setTimeout(() => {
      setPopped({});
      setFlipping(false);
    }, 240);
  };

  const poppedCount = Object.values(popped).filter(Boolean).length;

  const isNeon = colorMode === 'neon';
  const frameBgClass = isNeon
    ? 'bg-slate-950 border-cyan-400'
    : colorMode === 'rainbow' || colorMode === 'random'
      ? 'bg-gradient-to-br from-rose-100 via-amber-50 to-sky-100 dark:from-slate-800 dark:via-slate-800 dark:to-slate-700 border-slate-700 dark:border-slate-500'
      : 'border-slate-700 dark:border-slate-500';

  const frameStyle =
    colorMode === 'pastel' ? {backgroundColor: PASTEL_PALETTES[pastelHue].frame} : undefined;

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
        {(Object.keys(SHAPE_LAYOUTS) as PopShape[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setShape(s);
              setPopped({});
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              shape === s
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {SHAPE_LAYOUTS[s].label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
          {(
            [
              {id: 'rainbow', label: 'Cầu vồng'},
              {id: 'pastel', label: 'Đơn sắc Pastel'},
              {id: 'neon', label: 'Neon Đêm'},
              {id: 'festive', label: 'Lễ Hội Noel'},
              {id: 'random', label: 'Đổi màu ngẫu nhiên'},
            ] as {id: ColorMode; label: string}[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setColorMode(m.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                colorMode === m.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {colorMode === 'pastel' && (
          <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
            {(Object.keys(PASTEL_PALETTES) as PastelHue[]).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setPastelHue(h)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                  pastelHue === h ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
                }`}
              >
                {PASTEL_PALETTES[h].label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setAutoRecover((v) => !v)}
          className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            autoRecover
              ? 'bg-[var(--accent-primary)] text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          Tự hồi phục chậm: {autoRecover ? 'Bật' : 'Tắt'}
        </button>
      </div>

      <div style={{perspective: '900px'}}>
        <div
          onPointerMove={handleContainerPointerMove}
          onPointerUp={() => {
            isPointerDown.current = false;
            lastDraggedId.current = null;
          }}
          onPointerCancel={() => {
            isPointerDown.current = false;
            lastDraggedId.current = null;
          }}
          onPointerLeave={() => {
            isPointerDown.current = false;
            lastDraggedId.current = null;
          }}
          style={{
            ...frameStyle,
            transform: flipping ? 'rotateY(180deg) scale(0.95)' : 'rotateY(0deg) scale(1)',
            boxShadow: isNeon
              ? '0 18px 34px -8px rgba(0,0,0,0.6), inset 0 2px 3px rgba(255,255,255,0.2)'
              : '0 18px 30px -10px rgba(45,55,72,0.28), 0 6px 0 rgba(100,116,139,0.22), inset 0 3px 6px rgba(255,255,255,0.72), inset 0 -4px 8px rgba(15,23,42,0.12)',
          }}
          className={`touch-none border-[3px] p-5 sm:p-7 transition-transform duration-300 ${frameBgClass} ${
            shape === 'circle'
              ? 'rounded-full'
              : shape === 'heart' || shape === 'cloud' || shape === 'paw'
                ? 'rounded-[3rem]'
                : 'rounded-[2rem]'
          }`}
        >
          <div className="flex flex-col items-center gap-2.5 sm:gap-3">
            {bubbles.map((row, rIdx) => (
              <div key={rIdx} className="flex items-center justify-center gap-2.5 sm:gap-3">
                {row.map((bubble) => {
                  const isPressed = !!popped[bubble.id];
                  const neon = NEON_ROWS[rIdx % NEON_ROWS.length];
                  const rainbow = RAINBOW_ROWS[rIdx % RAINBOW_ROWS.length];
                  const festive = FESTIVE_ROWS[rIdx % FESTIVE_ROWS.length];
                  const pastel = PASTEL_PALETTES[pastelHue];

                  const bg =
                    colorMode === 'neon'
                      ? isPressed
                        ? neon.pressed
                        : neon.bg
                      : colorMode === 'festive'
                        ? isPressed
                          ? festive.pressed
                          : festive.bg
                        : colorMode === 'pastel'
                          ? isPressed
                            ? pastel.pressed
                            : pastel.bg
                          : colorMode === 'random' && randomMap[bubble.id]
                            ? randomMap[bubble.id]
                            : isPressed
                              ? rainbow.pressed
                              : rainbow.bg;

                  const rim =
                    colorMode === 'neon'
                      ? neon.rim
                      : colorMode === 'festive'
                        ? festive.rim
                        : colorMode === 'pastel'
                          ? pastel.rim
                          : rainbow.rim;

                  const btnSize = shape === 'square' ? 'w-10 h-10 sm:w-11 sm:h-11' : 'w-12 h-12 sm:w-14 sm:h-14';
                  const domeGradient = isPressed
                    ? `radial-gradient(circle at 62% 72%, rgba(255,255,255,0.22) 0%, ${bg} 50%, rgba(15,23,42,0.28) 100%)`
                    : `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.68) 0%, ${bg} 46%, ${rim} 100%)`;

                  return (
                    <span
                      key={bubble.id}
                      className="rounded-full p-[3px] bg-black/8 dark:bg-black/35 shadow-[inset_0_2px_4px_rgba(15,23,42,0.24)]"
                    >
                      <button
                        type="button"
                        data-bubble-id={bubble.id}
                        data-bubble-row={rIdx}
                        aria-pressed={isPressed}
                        aria-label={`Bong bóng ${bubble.id + 1}`}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          isPointerDown.current = true;
                          lastDraggedId.current = bubble.id;
                          toggleBubble(bubble.id, rIdx);
                        }}
                        style={{
                          backgroundImage: domeGradient,
                          backgroundColor: bg,
                          borderColor: rim,
                          boxShadow: isPressed
                            ? 'inset 0 7px 11px rgba(15,23,42,0.46), inset 0 -2px 4px rgba(255,255,255,0.28)'
                            : isNeon
                              ? `${neon.glow}, inset 0 4px 8px rgba(255,255,255,0.65), inset 0 -5px 8px rgba(15,23,42,0.22)`
                              : '0 4px 7px rgba(15,23,42,0.22), inset 0 -5px 8px rgba(15,23,42,0.16), inset 0 5px 8px rgba(255,255,255,0.68)',
                        }}
                        className={`relative block ${btnSize} rounded-full border cursor-pointer transition-all duration-100 ${
                          isPressed ? 'scale-[0.94] translate-y-[1px]' : 'hover:brightness-105'
                        }`}
                      >
                        {!isPressed && (
                          <span className="pointer-events-none absolute top-1.5 left-2.5 w-3.5 h-2 rounded-full bg-white/65 blur-[0.5px] -rotate-25" />
                        )}
                      </button>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <span className="text-sm font-bold text-[var(--text-secondary)] tabular-nums">
          Đã bấm: {poppedCount}/{runningId} · Tổng pop: {totalPops}
        </span>
        <button
          type="button"
          onClick={flipBoard}
          className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
          <span>Lật mặt bảng</span>
        </button>
      </div>
    </div>
  );
};
