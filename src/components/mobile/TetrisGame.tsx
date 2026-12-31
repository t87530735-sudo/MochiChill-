import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronsDown,
  RotateCcw,
  RotateCw,
  Trophy,
} from 'lucide-react';
import {REAL_TEXTURES} from '../../data/textures';
import {soundEngine} from '../../utils/soundEngine';

const COLS = 10;
const ROWS = 20;
const BEST_KEY = 'mochichill_mobile_tetris_best';

interface PieceDef {
  id: string;
  shape: number[][];
  color: string;
  accent: string;
}

const TETROMINOS: PieceDef[] = [
  {id: 'I', shape: [[1, 1, 1, 1]], color: '#06B6D4', accent: '#67E8F9'},
  {id: 'O', shape: [[1, 1], [1, 1]], color: '#EAB308', accent: '#FEF08A'},
  {id: 'T', shape: [[0, 1, 0], [1, 1, 1]], color: '#A855F7', accent: '#E9D5FF'},
  {id: 'S', shape: [[0, 1, 1], [1, 1, 0]], color: '#22C55E', accent: '#86EFAC'},
  {id: 'Z', shape: [[1, 1, 0], [0, 1, 1]], color: '#EF4444', accent: '#FCA5A5'},
  {id: 'J', shape: [[1, 0, 0], [1, 1, 1]], color: '#3B82F6', accent: '#93C5FD'},
  {id: 'L', shape: [[0, 0, 1], [1, 1, 1]], color: '#F97316', accent: '#FDBA74'},
];

type Cell = {color: string; accent: string} | null;

interface ActivePiece {
  def: PieceDef;
  shape: number[][];
  x: number;
  y: number;
}

function emptyBoard(): Cell[][] {
  return Array.from({length: ROWS}, () => Array<Cell>(COLS).fill(null));
}

function randomDef(): PieceDef {
  return TETROMINOS[Math.floor(Math.random() * TETROMINOS.length)];
}

function rotateMatrix(m: number[][]): number[][] {
  const rows = m.length;
  const cols = m[0].length;
  const out: number[][] = Array.from({length: cols}, () => Array<number>(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out[c][rows - 1 - r] = m[r][c];
    }
  }
  return out;
}

function canFit(board: Cell[][], shape: number[][], x: number, y: number): boolean {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = x + c;
      const ny = y + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
      if (ny >= 0 && board[ny][nx]) return false;
    }
  }
  return true;
}

export const TetrisGame: React.FC = () => {
  const [board, setBoard] = useState<Cell[][]>(emptyBoard);
  const [active, setActive] = useState<ActivePiece>(() => {
    const def = randomDef();
    return {def, shape: def.shape, x: 3, y: 0};
  });
  const [nextDef, setNextDef] = useState<PieceDef>(() => randomDef());
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });

  const level = Math.floor(lines / 8) + 1;
  const boardRef = useRef(board);
  const activeRef = useRef(active);
  const nextRef = useRef(nextDef);
  const overRef = useRef(gameOver);
  boardRef.current = board;
  activeRef.current = active;
  nextRef.current = nextDef;
  overRef.current = gameOver;

  const saveBest = useCallback((val: number) => {
    setBest((prev) => {
      if (val > prev) {
        try {
          localStorage.setItem(BEST_KEY, String(val));
        } catch {
          // ignore
        }
        return val;
      }
      return prev;
    });
  }, []);

  const lockPiece = useCallback(
    (p: ActivePiece) => {
      const nextBoard = boardRef.current.map((r) => [...r]);
      for (let r = 0; r < p.shape.length; r++) {
        for (let c = 0; c < p.shape[r].length; c++) {
          if (!p.shape[r][c]) continue;
          const by = p.y + r;
          const bx = p.x + c;
          if (by >= 0 && by < ROWS && bx >= 0 && bx < COLS) {
            nextBoard[by][bx] = {color: p.def.color, accent: p.def.accent};
          }
        }
      }

      const kept = nextBoard.filter((row) => row.some((c) => c === null));
      const cleared = ROWS - kept.length;
      while (kept.length < ROWS) {
        kept.unshift(Array<Cell>(COLS).fill(null));
      }

      if (cleared > 0) {
        const pts = [0, 100, 300, 500, 800][cleared] || cleared * 250;
        soundEngine.playCelebrate();
        setLines((l) => l + cleared);
        setScore((s) => {
          const next = s + pts * level;
          saveBest(next);
          return next;
        });
      } else {
        soundEngine.playWoodenFish();
      }

      const spawnedDef = nextRef.current;
      const spawned: ActivePiece = {
        def: spawnedDef,
        shape: spawnedDef.shape,
        x: Math.floor((COLS - spawnedDef.shape[0].length) / 2),
        y: 0,
      };
      setBoard(kept);
      setNextDef(randomDef());
      if (!canFit(kept, spawned.shape, spawned.x, spawned.y)) {
        setGameOver(true);
        soundEngine.playUiTap(0.55);
      } else {
        setActive(spawned);
      }
    },
    [level, saveBest],
  );

  const moveHorizontal = useCallback((dx: number) => {
    if (overRef.current) return;
    const p = activeRef.current;
    if (canFit(boardRef.current, p.shape, p.x + dx, p.y)) {
      setActive({...p, x: p.x + dx});
    }
  }, []);

  const rotateActive = useCallback(() => {
    if (overRef.current) return;
    const p = activeRef.current;
    const rot = rotateMatrix(p.shape);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (canFit(boardRef.current, rot, p.x + kick, p.y)) {
        soundEngine.playUiTap(1.12);
        setActive({...p, shape: rot, x: p.x + kick});
        return;
      }
    }
  }, []);

  const softDrop = useCallback(() => {
    if (overRef.current) return;
    const p = activeRef.current;
    if (canFit(boardRef.current, p.shape, p.x, p.y + 1)) {
      setActive({...p, y: p.y + 1});
    } else {
      lockPiece(p);
    }
  }, [lockPiece]);

  const hardDrop = useCallback(() => {
    if (overRef.current) return;
    const p = activeRef.current;
    let ny = p.y;
    while (canFit(boardRef.current, p.shape, p.x, ny + 1)) ny++;
    lockPiece({...p, y: ny});
  }, [lockPiece]);

  useEffect(() => {
    if (gameOver) return;
    const speed = Math.max(140, 720 - (level - 1) * 60);
    const iv = window.setInterval(softDrop, speed);
    return () => window.clearInterval(iv);
  }, [level, gameOver, softDrop]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') moveHorizontal(-1);
      else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') moveHorizontal(1);
      else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') softDrop();
      else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') rotateActive();
      else if (e.key === ' ') hardDrop();
    };
    window.addEventListener('keydown', onKeyDown, {passive: false});
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveHorizontal, softDrop, rotateActive, hardDrop]);

  const resetGame = () => {
    soundEngine.playUiTap(1.1);
    const first = randomDef();
    setBoard(emptyBoard());
    setActive({def: first, shape: first.shape, x: 3, y: 0});
    setNextDef(randomDef());
    setScore(0);
    setLines(0);
    setGameOver(false);
  };

  // Ghost landing row
  let ghostY = active.y;
  while (canFit(board, active.shape, active.x, ghostY + 1)) ghostY++;

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <div className="flex flex-wrap items-start justify-center gap-4">
        {/* Walnut-framed 10x20 board */}
        <div
          className="relative p-2.5 rounded-3xl border-4 border-[#5A3A21] shadow-2xl"
          style={{backgroundImage: `url(${REAL_TEXTURES.walnutWood})`, backgroundSize: 'cover'}}
        >
          <div className="grid grid-cols-10 gap-[2px] bg-slate-950/92 p-1.5 rounded-2xl">
            {Array.from({length: ROWS}).map((_, r) =>
              Array.from({length: COLS}).map((__, c) => {
                let cell = board[r][c];
                let isGhost = false;
                if (!cell) {
                  const ar = r - active.y;
                  const ac = c - active.x;
                  if (ar >= 0 && ar < active.shape.length && ac >= 0 && ac < active.shape[0].length && active.shape[ar][ac]) {
                    cell = {color: active.def.color, accent: active.def.accent};
                  } else {
                    const gr = r - ghostY;
                    if (gr >= 0 && gr < active.shape.length && ac >= 0 && ac < active.shape[0].length && active.shape[gr][ac]) {
                      isGhost = true;
                    }
                  }
                }
                return (
                  <div
                    key={`${r}-${c}`}
                    style={
                      cell
                        ? {
                            background: `linear-gradient(145deg, ${cell.accent}, ${cell.color})`,
                            boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.55)',
                          }
                        : isGhost
                          ? {backgroundColor: `${active.def.color}38`, border: `1px dashed ${active.def.accent}`}
                          : undefined
                    }
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-[4px] ${
                      cell ? 'border border-white/25' : isGhost ? '' : 'bg-white/[0.04]'
                    }`}
                  />
                );
              }),
            )}
          </div>

          {gameOver && (
            <div className="absolute inset-0 rounded-3xl bg-slate-950/80 flex flex-col items-center justify-center gap-3 p-4 text-center">
              <p className="text-xl font-extrabold text-white">Hết chỗ xếp!</p>
              <p className="text-sm font-semibold text-amber-300">Điểm: {score} · Kỷ lục: {best}</p>
              <button type="button" onClick={resetGame} className="cartoon-btn-primary rounded-full px-6 py-2 text-sm font-bold cursor-pointer">
                Chơi lại
              </button>
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="w-32 space-y-3">
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3 text-center space-y-2">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Tiếp theo</p>
            <div className="min-h-[44px] flex items-center justify-center">
              <div
                className="grid gap-1"
                style={{gridTemplateColumns: `repeat(${nextDef.shape[0].length}, 14px)`}}
              >
                {nextDef.shape.map((row, r) =>
                  row.map((v, c) => (
                    <div
                      key={`${r}-${c}`}
                      style={v ? {background: `linear-gradient(145deg, ${nextDef.accent}, ${nextDef.color})`} : undefined}
                      className={`w-3.5 h-3.5 rounded-[3px] ${v ? 'border border-white/30' : ''}`}
                    />
                  )),
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3 space-y-1.5 text-xs font-bold">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Điểm</span>
              <span className="tabular-nums text-[var(--text-primary)]">{score}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Hàng</span>
              <span className="tabular-nums text-[var(--text-primary)]">{lines}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Cấp</span>
              <span className="tabular-nums text-[var(--accent-primary)]">{level}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[var(--border-cartoon)]">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span className="tabular-nums text-amber-600 dark:text-amber-300">{best}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={resetGame}
            className="w-full inline-flex items-center justify-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Chơi lại</span>
          </button>
        </div>
      </div>

      {/* Touch controls */}
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => moveHorizontal(-1)} aria-label="Sang trái" className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center cursor-pointer active:scale-95">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button type="button" onClick={rotateActive} aria-label="Xoay khối" className="w-11 h-11 rounded-xl bg-violet-500 text-white flex items-center justify-center cursor-pointer active:scale-95 shadow">
          <RotateCw className="w-5 h-5" />
        </button>
        <button type="button" onClick={softDrop} aria-label="Hạ xuống" className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center cursor-pointer active:scale-95">
          <ArrowDown className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => moveHorizontal(1)} aria-label="Sang phải" className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center cursor-pointer active:scale-95">
          <ArrowRight className="w-5 h-5" />
        </button>
        <button type="button" onClick={hardDrop} aria-label="Thả nhanh" className="px-3.5 h-11 rounded-xl bg-amber-500 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer active:scale-95 shadow">
          <ChevronsDown className="w-4 h-4" />
          <span>Thả</span>
        </button>
      </div>
      <p className="text-[11px] text-[var(--text-muted)] text-center">
        Phím ←/→ di chuyển · ↑ xoay khối · ↓ hạ nhanh · Space thả ngay.
      </p>
    </div>
  );
};
