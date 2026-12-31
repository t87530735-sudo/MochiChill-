import React, {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw, Trophy, Undo2} from 'lucide-react';
import {REAL_TEXTURES} from '../../data/textures';
import {soundEngine} from '../../utils/soundEngine';

const SIZE = 4;
const BEST_KEY = 'mochichill_mobile_2048_best';

interface TileEntity {
  id: number;
  value: number;
  r: number;
  c: number;
  isNew?: boolean;
  isMerged?: boolean;
  isDying?: boolean;
}

interface ScorePopup {
  id: number;
  text: string;
}

let tileUid = 1;
const allocId = () => tileUid++;

function spawnRandomTile(tiles: TileEntity[]): TileEntity[] {
  const occupied = new Set(tiles.filter((t) => !t.isDying).map((t) => `${t.r}-${t.c}`));
  const empties: Array<[number, number]> = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (!occupied.has(`${r}-${c}`)) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return tiles;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  return [
    ...tiles,
    {
      id: allocId(),
      value: Math.random() < 0.9 ? 2 : 4,
      r,
      c,
      isNew: true,
    },
  ];
}

function createInitialTiles(): TileEntity[] {
  return spawnRandomTile(spawnRandomTile([]));
}

function canMoveAnyTiles(tiles: TileEntity[]): boolean {
  const grid: number[][] = Array.from({length: SIZE}, () => Array<number>(SIZE).fill(0));
  for (const t of tiles) {
    if (!t.isDying) grid[t.r][t.c] = t.value;
  }
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (grid[r][c] === 0) return true;
      if (c < SIZE - 1 && grid[r][c] === grid[r][c + 1]) return true;
      if (r < SIZE - 1 && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

function slideTiles(
  rawTiles: TileEntity[],
  dir: 'left' | 'right' | 'up' | 'down',
): {tiles: TileEntity[]; gained: number; maxMerged: number; moved: boolean} {
  const alive: TileEntity[] = rawTiles
    .filter((t) => !t.isDying)
    .map((t) => ({...t, isNew: false, isMerged: false, isDying: false}));

  const grid: Array<Array<TileEntity | null>> = Array.from({length: SIZE}, () =>
    Array<TileEntity | null>(SIZE).fill(null),
  );
  for (const t of alive) {
    grid[t.r][t.c] = t;
  }

  const next: TileEntity[] = [];
  let gained = 0;
  let maxMerged = 0;
  let moved = false;

  const coordFor = (lineIdx: number, slotIdx: number): [number, number] => {
    if (dir === 'left') return [lineIdx, slotIdx];
    if (dir === 'right') return [lineIdx, SIZE - 1 - slotIdx];
    if (dir === 'up') return [slotIdx, lineIdx];
    return [SIZE - 1 - slotIdx, lineIdx];
  };

  for (let i = 0; i < SIZE; i++) {
    const line: TileEntity[] = [];
    for (let j = 0; j < SIZE; j++) {
      const [r, c] = coordFor(i, j);
      const t = grid[r][c];
      if (t) line.push(t);
    }

    let targetSlot = 0;
    for (let k = 0; k < line.length; k++) {
      const first = line[k];
      const second = line[k + 1];
      const [tr, tc] = coordFor(i, targetSlot);

      if (second && first.value === second.value) {
        const mergedVal = first.value * 2;
        gained += mergedVal;
        if (mergedVal > maxMerged) maxMerged = mergedVal;
        moved = true;

        // Keep both source tiles sliding smoothly under the newly fused tile
        next.push({...first, r: tr, c: tc, isDying: true});
        next.push({...second, r: tr, c: tc, isDying: true});
        next.push({
          id: allocId(),
          value: mergedVal,
          r: tr,
          c: tc,
          isMerged: true,
        });
        k += 1;
      } else {
        if (first.r !== tr || first.c !== tc) moved = true;
        next.push({...first, r: tr, c: tc});
      }
      targetSlot += 1;
    }
  }

  return {tiles: next, gained, maxMerged, moved};
}

const TILE_STYLE: Record<number, {bg: string; text: string}> = {
  2: {bg: 'linear-gradient(145deg,#FFFDF9,#EFE7DA)', text: '#4B3A2B'},
  4: {bg: 'linear-gradient(145deg,#FEF3DC,#E8D4B2)', text: '#4B3A2B'},
  8: {bg: 'linear-gradient(145deg,#FDB97D,#EA7C36)', text: '#FFFFFF'},
  16: {bg: 'linear-gradient(145deg,#FB923C,#DC5A26)', text: '#FFFFFF'},
  32: {bg: 'linear-gradient(145deg,#F87171,#DC2626)', text: '#FFFFFF'},
  64: {bg: 'linear-gradient(145deg,#EF4444,#991B1B)', text: '#FFFFFF'},
  128: {bg: 'linear-gradient(145deg,#FDE68A,#D97706)', text: '#FFFFFF'},
  256: {bg: 'linear-gradient(145deg,#FCD34D,#B45309)', text: '#FFFFFF'},
  512: {bg: 'linear-gradient(145deg,#34D399,#059669)', text: '#FFFFFF'},
  1024: {bg: 'linear-gradient(145deg,#38BDF8,#0284C7)', text: '#FFFFFF'},
  2048: {bg: 'linear-gradient(145deg,#C084FC,#7C3AED)', text: '#FFFFFF'},
};

const EMPTY_SLOTS = Array.from({length: SIZE * SIZE}, (_, i) => i);

export const Game2048: React.FC = () => {
  const [tiles, setTiles] = useState<TileEntity[]>(createInitialTiles);
  const [prevSnapshot, setPrevSnapshot] = useState<{tiles: TileEntity[]; score: number} | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });
  const [over, setOver] = useState(false);
  const [won, setWon] = useState(false);
  const [boardPulse, setBoardPulse] = useState(false);
  const [popups, setPopups] = useState<ScorePopup[]>([]);

  const touchStartRef = useRef<{x: number; y: number} | null>(null);
  const cleanupTimerRef = useRef<number | null>(null);
  const popupIdRef = useRef(1);

  useEffect(() => {
    return () => {
      if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    };
  }, []);

  const performMove = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (over) return;
      const cleanCurrent = tiles.filter((t) => !t.isDying).map((t) => ({...t, isNew: false, isMerged: false}));
      const res = slideTiles(cleanCurrent, dir);
      if (!res.moved) return;

      setPrevSnapshot({tiles: cleanCurrent, score});
      const withTile = spawnRandomTile(res.tiles);
      const nextScore = score + res.gained;
      setTiles(withTile);
      setScore(nextScore);

      if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = window.setTimeout(() => {
        setTiles((cur) => cur.filter((t) => !t.isDying));
        cleanupTimerRef.current = null;
      }, 160);

      if (res.gained > 0) {
        soundEngine.playPuzzleSnap(true);
        const id = popupIdRef.current++;
        setPopups((prev) => [...prev, {id, text: `+${res.gained}`}]);
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((p) => p.id !== id));
        }, 760);

        if (res.maxMerged >= 128) {
          setBoardPulse(true);
          window.setTimeout(() => setBoardPulse(false), 270);
        }
      } else {
        soundEngine.playUiTap(0.95);
      }

      if (nextScore > best) {
        setBest(nextScore);
        try {
          localStorage.setItem(BEST_KEY, String(nextScore));
        } catch {
          // ignore
        }
      }
      if (!won && withTile.some((t) => !t.isDying && t.value >= 2048)) {
        setWon(true);
        soundEngine.playCelebrate();
      }
      if (!canMoveAnyTiles(withTile)) {
        setOver(true);
      }
    },
    [best, over, score, tiles, won],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        performMove('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        performMove('right');
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        performMove('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        performMove('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [performMove]);

  const reset = () => {
    soundEngine.playUiTap(1.1);
    if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    setTiles(createInitialTiles());
    setPrevSnapshot(null);
    setScore(0);
    setOver(false);
    setWon(false);
    setPopups([]);
    setBoardPulse(false);
  };

  const undo = () => {
    if (!prevSnapshot) return;
    soundEngine.playUiTap(0.9);
    if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    setTiles(prevSnapshot.tiles);
    setScore(prevSnapshot.score);
    setPrevSnapshot(null);
    setOver(false);
  };

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <div className="w-full max-w-[380px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="relative rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Điểm</p>
            <p className="text-lg font-extrabold font-display tabular-nums text-[var(--text-primary)] leading-none mt-0.5">
              {score}
            </p>
            {popups.map((pop) => (
              <span
                key={pop.id}
                className="pointer-events-none absolute -top-2 left-1/2 animate-bb-float-up text-xs font-extrabold text-amber-600 dark:text-amber-300 whitespace-nowrap"
              >
                {pop.text}
              </span>
            ))}
          </div>
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Kỷ lục</p>
              <p className="text-lg font-extrabold font-display tabular-nums text-amber-800 dark:text-amber-200 leading-none mt-0.5">
                {best}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!prevSnapshot}
            onClick={undo}
            title="Hoàn tác 1 bước"
            className="p-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Mới</span>
          </button>
        </div>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Vuốt màn hình, dùng phím mũi tên hoặc WASD để ghép ô đạt <strong>2048</strong>!
      </p>

      <div
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = {x: t.clientX, y: t.clientY};
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) performMove(dx > 0 ? 'right' : 'left');
          else performMove(dy > 0 ? 'down' : 'up');
        }}
        className={`relative p-3 sm:p-4 rounded-3xl border-4 border-[#5C3A21] shadow-[0_18px_40px_rgba(15,23,42,0.32)] touch-none ${
          boardPulse ? 'animate-t2048-board-pulse' : ''
        }`}
        style={{
          backgroundImage: `url(${REAL_TEXTURES.lightOak})`,
          backgroundSize: 'cover',
        }}
      >
        <div className="relative bg-[#3A2616]/65 p-2.5 rounded-2xl">
          {/* Static recessed oak cells */}
          <div className="grid grid-cols-4 gap-2.5">
            {EMPTY_SLOTS.map((slot) => (
              <div
                key={slot}
                style={{
                  background: 'rgba(255,250,242,0.18)',
                  boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.28)',
                }}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl"
              />
            ))}
          </div>

          {/* Smooth sliding GPU-accelerated tiles layer */}
          <div className="absolute inset-2.5 pointer-events-none">
            {tiles.map((tile) => {
              const st = TILE_STYLE[tile.value] || TILE_STYLE[2048];
              const animClass = tile.isNew
                ? 'animate-t2048-spawn'
                : tile.isMerged
                  ? 'animate-t2048-merge'
                  : '';
              const fontSizeClass =
                tile.value >= 1024
                  ? 'text-lg sm:text-xl'
                  : tile.value >= 128
                    ? 'text-xl sm:text-2xl'
                    : 'text-xl sm:text-[26px]';

              return (
                <div
                  key={tile.id}
                  style={{
                    transform: `translate(calc(${tile.c} * (100% + 10px)), calc(${tile.r} * (100% + 10px)))`,
                    transition: 'transform 145ms cubic-bezier(0.22, 1, 0.36, 1)',
                    zIndex: tile.isDying ? 5 : tile.isMerged ? 20 : 10,
                  }}
                  className="absolute top-0 left-0 w-[calc((100%-30px)/4)] h-[calc((100%-30px)/4)] will-change-transform"
                >
                  <div
                    style={{
                      background: st.bg,
                      color: st.text,
                      boxShadow:
                        tile.value >= 128
                          ? 'inset 0 2px 5px rgba(255,255,255,0.55), 0 6px 14px rgba(0,0,0,0.34), 0 0 14px rgba(251,191,36,0.35)'
                          : 'inset 0 2px 4px rgba(255,255,255,0.48), 0 4px 10px rgba(0,0,0,0.28)',
                    }}
                    className={`w-full h-full rounded-xl flex items-center justify-center font-extrabold font-display tabular-nums ${fontSizeClass} ${animClass}`}
                  >
                    {tile.value}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {(over || won) && (
          <div className="absolute inset-0 z-30 rounded-3xl bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-xl font-extrabold font-display text-white">
              {won ? 'Chúc mừng đạt 2048!' : 'Hết nước ghép!'}
            </p>
            <p className="text-sm font-semibold text-amber-300 tabular-nums">Điểm: {score}</p>
            <div className="flex items-center gap-2">
              {won && !over && (
                <button
                  type="button"
                  onClick={() => setWon(false)}
                  className="rounded-full bg-white/20 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Chơi tiếp
                </button>
              )}
              <button
                type="button"
                onClick={reset}
                className="cartoon-btn-primary rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
              >
                Ván mới
              </button>
            </div>
          </div>
        )}
      </div>

      {/* On-screen arrow buttons for easy mobile tap */}
      <div className="grid grid-cols-3 gap-1.5 w-36 sm:hidden">
        <div />
        <button
          type="button"
          onClick={() => performMove('up')}
          className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold active:scale-95"
        >
          ↑
        </button>
        <div />
        <button
          type="button"
          onClick={() => performMove('left')}
          className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold active:scale-95"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => performMove('down')}
          className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold active:scale-95"
        >
          ↓
        </button>
        <button
          type="button"
          onClick={() => performMove('right')}
          className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold active:scale-95"
        >
          →
        </button>
      </div>
    </div>
  );
};
