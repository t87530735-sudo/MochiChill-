import React, {useState, useCallback} from 'react';
import {RotateCcw, Undo2, Sparkles, PlusCircle} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

interface ColorDef {
  id: string;
  label: string;
  hex: string;
  lightHex: string;
}

const LIQUID_COLORS: ColorDef[] = [
  {id: 'rose', label: 'Hồng dâu', hex: '#EC4899', lightHex: '#F9A8D4'},
  {id: 'sky', label: 'Xanh trời', hex: '#0EA5E9', lightHex: '#7DD3FC'},
  {id: 'amber', label: 'Vàng cam', hex: '#F59E0B', lightHex: '#FDE68A'},
  {id: 'emerald', label: 'Xanh lá', hex: '#10B981', lightHex: '#6EE7B7'},
  {id: 'violet', label: 'Tím nho', hex: '#8B5CF6', lightHex: '#C4B5FD'},
  {id: 'coral', label: 'Đỏ san hô', hex: '#F43F5E', lightHex: '#FDA4AF'},
];

const TUBE_CAPACITY = 4;

function generateWaterLevel(level: number): string[][] {
  const colorCount = Math.min(6, 3 + Math.floor((level - 1) / 2));
  const emptyCount = 2;
  const chosen = LIQUID_COLORS.slice(0, colorCount).map((c) => c.id);

  const pool: string[] = [];
  for (const cid of chosen) {
    for (let i = 0; i < TUBE_CAPACITY; i++) pool.push(cid);
  }

  // Xáo trộn có kiểm tra để không bị ống hoàn thành sẵn
  for (let attempt = 0; attempt < 15; attempt++) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const tubes: string[][] = [];
    for (let t = 0; t < colorCount; t++) {
      tubes.push(pool.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY));
    }
    const anyAlreadySolved = tubes.some((tb) => tb.every((c) => c === tb[0]));
    if (!anyAlreadySolved) {
      for (let e = 0; e < emptyCount; e++) tubes.push([]);
      return tubes;
    }
  }

  const fallback: string[][] = [];
  for (let t = 0; t < colorCount; t++) {
    fallback.push(pool.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY));
  }
  for (let e = 0; e < emptyCount; e++) fallback.push([]);
  return fallback;
}

function isTubeComplete(tube: string[]): boolean {
  return tube.length === TUBE_CAPACITY && tube.every((c) => c === tube[0]);
}

function checkSolved(tubes: string[][]): boolean {
  return tubes.every((t) => t.length === 0 || isTubeComplete(t));
}

export const WaterSortGame: React.FC = () => {
  const [level, setLevel] = useState(1);
  const [tubes, setTubes] = useState<string[][]>(() => generateWaterLevel(1));
  const [history, setHistory] = useState<string[][][]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const loadLevel = useCallback((lvl: number) => {
    setLevel(lvl);
    setTubes(generateWaterLevel(lvl));
    setHistory([]);
    setSelectedIdx(null);
    setMoves(0);
    setWon(false);
  }, []);

  const canPour = (from: string[], to: string[]): boolean => {
    if (from.length === 0 || to.length >= TUBE_CAPACITY) return false;
    if (to.length === 0) return true;
    return from[from.length - 1] === to[to.length - 1];
  };

  const handleTubeClick = (idx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (won) return;
    if (selectedIdx === null) {
      if (tubes[idx].length === 0) return;
      setSelectedIdx(idx);
      soundEngine.playPop(idx);
      soundEngine.vibrate(8);
      return;
    }

    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }

    const fromTube = tubes[selectedIdx];
    const toTube = tubes[idx];

    if (!canPour(fromTube, toTube)) {
      // Đổi sang ống mới nếu ống đó có nước
      if (toTube.length > 0) {
        setSelectedIdx(idx);
        soundEngine.playPop(idx);
      } else {
        setSelectedIdx(null);
      }
      return;
    }

    // Rót toàn bộ lớp trên cùng cùng màu sang ống đích còn chỗ
    const colorToPour = fromTube[fromTube.length - 1];
    const nextTubes = tubes.map((t) => [...t]);
    let pouredCount = 0;
    while (
      nextTubes[selectedIdx].length > 0 &&
      nextTubes[selectedIdx][nextTubes[selectedIdx].length - 1] === colorToPour &&
      nextTubes[idx].length < TUBE_CAPACITY
    ) {
      nextTubes[idx].push(nextTubes[selectedIdx].pop()!);
      pouredCount++;
    }

    if (pouredCount > 0) {
      setHistory((h) => [...h.slice(-20), tubes]);
      setTubes(nextTubes);
      setMoves((m) => m + 1);
      setSelectedIdx(null);
      soundEngine.playWaterPour(pouredCount + idx);
      soundEngine.vibrate(12);
      reportGameProgress('water-sort', 1);

      if (checkSolved(nextTubes)) {
        setWon(true);
        soundEngine.playCelebrate();
        reportGameWin('water-sort', 3, e.clientX, e.clientY);
      }
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || won) return;
    const prev = history[history.length - 1];
    setTubes(prev);
    setHistory((h) => h.slice(0, -1));
    setSelectedIdx(null);
    soundEngine.playPop(1);
  };

  const addExtraTube = () => {
    if (tubes.length >= 9 || won) return;
    setHistory((h) => [...h.slice(-20), tubes]);
    setTubes((prev) => [...prev, []]);
    soundEngine.playPuzzleSnap(true);
  };

  return (
    <div className="w-full max-w-2xl flex flex-col items-center gap-6">
      {/* Thanh thông tin & điều khiển */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-bold text-[var(--text-secondary)] tabular-nums">
          Màn {level} · Số lượt rót: {moves}
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            onClick={addExtraTube}
            disabled={tubes.length >= 9 || won}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] disabled:opacity-45 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>+1 Ống trống</span>
          </button>

          <button
            type="button"
            onClick={() => loadLevel(level)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Chơi lại</span>
          </button>
        </div>
      </div>

      {/* Khu vực các ống nghiệm */}
      <div className="w-full rounded-3xl bg-[var(--bg-elevated)] border-2 border-[var(--border-cartoon)] px-4 py-8 flex flex-wrap items-end justify-center gap-4 sm:gap-6 min-h-[290px]">
        {tubes.map((tube, idx) => {
          const isSelected = selectedIdx === idx;
          const solved = isTubeComplete(tube);
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => handleTubeClick(idx, e)}
              aria-label={`Ống nghiệm ${idx + 1}, ${tube.length} lớp màu`}
              className={`relative w-14 sm:w-16 h-44 sm:h-48 rounded-b-3xl rounded-t-lg border-[3px] flex flex-col-reverse justify-start p-1 gap-0.5 transition-transform duration-200 cursor-pointer bg-white/75 dark:bg-slate-900/50 shadow-inner ${
                isSelected
                  ? '-translate-y-4 border-sky-500 ring-4 ring-sky-400/25'
                  : solved
                    ? 'border-emerald-500 ring-2 ring-emerald-400/25'
                    : 'border-slate-500 dark:border-slate-400 hover:-translate-y-1'
              }`}
            >
              {/* Miệng ống nghiệm thủy tinh */}
              <span
                aria-hidden="true"
                className="absolute -top-2 -left-1.5 -right-1.5 h-2.5 rounded-full border-2 border-slate-500 dark:border-slate-400 bg-white/80 dark:bg-slate-700"
              />

              {tube.map((cid, layerIdx) => {
                const c = LIQUID_COLORS.find((item) => item.id === cid) ?? LIQUID_COLORS[0];
                const isBottom = layerIdx === 0;
                const isTop = layerIdx === tube.length - 1;
                return (
                  <div
                    key={layerIdx}
                    style={{
                      backgroundColor: c.hex,
                      height: '23%',
                    }}
                    className={`w-full relative overflow-hidden transition-all ${
                      isBottom ? 'rounded-b-2xl' : 'rounded-xs'
                    } ${isTop ? 'rounded-t-md' : ''}`}
                  >
                    <div
                      style={{backgroundColor: c.lightHex}}
                      className="absolute inset-x-1 top-0.5 h-1.5 rounded-full opacity-60"
                    />
                  </div>
                );
              })}

              {solved && (
                <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-emerald-500">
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
              Hoàn thành màn {level} xuất sắc!
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              Bạn đã phân loại gọn gàng tất cả màu nước trong {moves} lượt.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadLevel(level + 1)}
            className="cartoon-btn-primary rounded-xl px-5 py-2 text-xs font-bold cursor-pointer"
          >
            Màn tiếp theo →
          </button>
        </div>
      ) : (
        <p className="text-xs text-[var(--text-muted)] text-center">
          Chạm vào một ống nghiệm để nhấc lên, rồi chạm ống trống hoặc ống có lớp trên cùng màu để rót vào.
        </p>
      )}
    </div>
  );
};
