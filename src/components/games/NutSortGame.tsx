import React, {useState, useCallback} from 'react';
import {RotateCcw, Undo2, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

interface NutColor {
  id: string;
  hex: string;
  borderHex: string;
}

const NUT_COLORS: NutColor[] = [
  {id: 'red', hex: '#F43F5E', borderHex: '#BE123C'},
  {id: 'blue', hex: '#3B82F6', borderHex: '#1D4ED8'},
  {id: 'gold', hex: '#F59E0B', borderHex: '#B45309'},
  {id: 'green', hex: '#10B981', borderHex: '#047857'},
  {id: 'purple', hex: '#A855F7', borderHex: '#7E22CE'},
];

const BOLT_CAPACITY = 4;

function generateNutLevel(level: number): string[][] {
  const colorCount = Math.min(5, 3 + Math.floor((level - 1) / 2));
  const pool: string[] = [];
  for (let i = 0; i < colorCount; i++) {
    for (let k = 0; k < BOLT_CAPACITY; k++) pool.push(NUT_COLORS[i].id);
  }

  for (let attempt = 0; attempt < 12; attempt++) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const bolts: string[][] = [];
    for (let b = 0; b < colorCount; b++) {
      bolts.push(pool.slice(b * BOLT_CAPACITY, (b + 1) * BOLT_CAPACITY));
    }
    if (!bolts.some((b) => b.every((c) => c === b[0]))) {
      bolts.push([], []);
      return bolts;
    }
  }

  const fallback: string[][] = [];
  for (let b = 0; b < colorCount; b++) {
    fallback.push(pool.slice(b * BOLT_CAPACITY, (b + 1) * BOLT_CAPACITY));
  }
  fallback.push([], []);
  return fallback;
}

function isBoltDone(bolt: string[]): boolean {
  return bolt.length === BOLT_CAPACITY && bolt.every((c) => c === bolt[0]);
}

export const NutSortGame: React.FC = () => {
  const [level, setLevel] = useState(1);
  const [bolts, setBolts] = useState<string[][]>(() => generateNutLevel(1));
  const [history, setHistory] = useState<string[][][]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const resetLevel = useCallback((lvl: number) => {
    setLevel(lvl);
    setBolts(generateNutLevel(lvl));
    setHistory([]);
    setSelectedIdx(null);
    setMoves(0);
    setWon(false);
  }, []);

  const handleBoltClick = (idx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (won) return;

    if (selectedIdx === null) {
      if (bolts[idx].length === 0) return;
      setSelectedIdx(idx);
      soundEngine.playScrewTurn(true);
      soundEngine.vibrate(8);
      return;
    }

    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }

    const from = bolts[selectedIdx];
    const to = bolts[idx];
    const topColor = from[from.length - 1];
    const validTarget = to.length < BOLT_CAPACITY && (to.length === 0 || to[to.length - 1] === topColor);

    if (!validTarget) {
      if (to.length > 0) {
        setSelectedIdx(idx);
        soundEngine.playScrewTurn(true);
      } else {
        setSelectedIdx(null);
      }
      return;
    }

    const next = bolts.map((b) => [...b]);
    let moved = 0;
    while (
      next[selectedIdx].length > 0 &&
      next[selectedIdx][next[selectedIdx].length - 1] === topColor &&
      next[idx].length < BOLT_CAPACITY
    ) {
      next[idx].push(next[selectedIdx].pop()!);
      moved++;
    }

    if (moved > 0) {
      setHistory((h) => [...h.slice(-20), bolts]);
      setBolts(next);
      setMoves((m) => m + 1);
      setSelectedIdx(null);
      soundEngine.playScrewTurn(false);
      soundEngine.vibrate(14);
      reportGameProgress('nut-sort', 1);

      if (next.every((b) => b.length === 0 || isBoltDone(b))) {
        setWon(true);
        soundEngine.playCelebrate();
        reportGameWin('nut-sort', 3, e.clientX, e.clientY);
      }
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || won) return;
    setBolts(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setSelectedIdx(null);
    soundEngine.playPop(2);
  };

  return (
    <div className="w-full max-w-2xl flex flex-col items-center gap-6">
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-bold text-[var(--text-secondary)] tabular-nums">
          Màn {level} · Số lượt vặn: {moves}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0 || won}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] disabled:opacity-45 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Hoàn tác</span>
          </button>
          <button
            type="button"
            onClick={() => resetLevel(level)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Xếp lại</span>
          </button>
        </div>
      </div>

      {/* Bệ gỗ giữ các trục bu-lông */}
      <div className="w-full rounded-3xl bg-amber-50/80 dark:bg-slate-800/70 border-2 border-[var(--border-cartoon)] px-4 py-8 flex flex-wrap items-end justify-center gap-5 sm:gap-7 min-h-[270px]">
        {bolts.map((bolt, bIdx) => {
          const isSelected = selectedIdx === bIdx;
          const done = isBoltDone(bolt);
          return (
            <button
              key={bIdx}
              type="button"
              onClick={(e) => handleBoltClick(bIdx, e)}
              aria-label={`Trục ốc vít ${bIdx + 1}`}
              className={`relative w-16 sm:w-20 h-44 flex flex-col-reverse items-center justify-start pb-3 cursor-pointer transition-transform ${
                isSelected ? '-translate-y-2' : 'hover:-translate-y-0.5'
              }`}
            >
              {/* Đế kim loại */}
              <div className="w-16 sm:w-20 h-3.5 rounded-lg bg-slate-500 border-2 border-slate-700 shadow-xs z-10" />

              {/* Trục ren dọc */}
              <div
                aria-hidden="true"
                className="absolute bottom-3 w-4 h-36 rounded-t-md bg-gradient-to-r from-slate-300 via-slate-100 to-slate-400 border-2 border-slate-600 z-0"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(170deg, rgba(71,85,105,0.22) 0px, rgba(71,85,105,0.22) 3px, transparent 3px, transparent 7px)',
                }}
              />

              {/* Các đai ốc màu */}
              <div className="relative z-10 flex flex-col-reverse items-center gap-1 w-full">
                {bolt.map((cid, nIdx) => {
                  const color = NUT_COLORS.find((c) => c.id === cid) ?? NUT_COLORS[0];
                  const isTopFloating = isSelected && nIdx === bolt.length - 1;
                  return (
                    <div
                      key={nIdx}
                      style={{
                        backgroundColor: color.hex,
                        borderColor: color.borderHex,
                      }}
                      className={`w-14 sm:w-16 h-6 rounded-lg border-[2.5px] shadow-xs flex items-center justify-around transition-transform ${
                        isTopFloating ? '-translate-y-4 ring-4 ring-amber-300/60 scale-105' : ''
                      }`}
                    >
                      <span className="w-px h-3.5 bg-white/45" />
                      <span className="w-3 h-3 rounded-full bg-slate-900/20" />
                      <span className="w-px h-3.5 bg-white/45" />
                    </div>
                  );
                })}
              </div>

              {done && (
                <span className="absolute -top-5 text-emerald-500">
                  <Sparkles className="w-4 h-4" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {won ? (
        <div className="w-full rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">
              Tuyệt vời! Hoàn thành màn {level}!
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              Tất cả đai ốc đã vào đúng trục sau {moves} lượt vặn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => resetLevel(level + 1)}
            className="cartoon-btn-primary rounded-xl px-5 py-2 text-xs font-bold cursor-pointer"
          >
            Màn tiếp theo →
          </button>
        </div>
      ) : (
        <p className="text-xs text-[var(--text-muted)] text-center">
          Chạm trục để tháo đai ốc trên cùng, rồi chạm trục trống hoặc trục có đai ốc cùng màu để vặn vào.
        </p>
      )}
    </div>
  );
};
