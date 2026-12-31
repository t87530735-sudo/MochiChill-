import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Trophy} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';

const BEST_KEY = 'mochichill_mobile_pacman_best';

// 15 x 15 classic compact arcade maze: # wall, . pellet, o power pellet, P pac start, G ghost pen, ' ' empty
const BASE_MAP = [
  '###############',
  '#o...........o#',
  '#.##.#####.##.#',
  '#.#.........#.#',
  '#.#.### ###.#.#',
  '#.....#G#.....#',
  '###.#.#G#.#.###',
  '#...#.. ..#...#',
  '###.#.###.#.###',
  '#......P......#',
  '#.##.#####.##.#',
  '#..#...#...#..#',
  '##.#.#.#.#.#.##',
  '#o...#...#...o#',
  '###############',
];

const ROWS = BASE_MAP.length;
const COLS = BASE_MAP[0].length;
const CELL = 26;
const W = COLS * CELL;
const H = ROWS * CELL;

type Dir = 'up' | 'down' | 'left' | 'right';
const DIR_VEC: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

interface Ghost {
  x: number;
  y: number;
  dir: Dir;
  color: string;
  startX: number;
  startY: number;
}

interface PacState {
  pellets: Set<string>;
  powers: Set<string>;
  px: number;
  py: number;
  dir: Dir;
  nextDir: Dir;
  ghosts: Ghost[];
  score: number;
  lives: number;
  level: number;
  frightenedTimer: number;
  tick: number;
  gameOver: boolean;
  wonFlash: number;
}

function isWall(cx: number, cy: number): boolean {
  if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) return true;
  return BASE_MAP[cy][cx] === '#';
}

function initState(level = 1, keepScore = 0, keepLives = 3): PacState {
  const pellets = new Set<string>();
  const powers = new Set<string>();
  let px = 7;
  let py = 9;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = BASE_MAP[r][c];
      if (ch === '.') pellets.add(`${c},${r}`);
      else if (ch === 'o') powers.add(`${c},${r}`);
      else if (ch === 'P') {
        px = c;
        py = r;
      }
    }
  }
  const ghostConfigs = [
    {x: 7, y: 5, color: '#EF4444', dir: 'up' as Dir},
    {x: 7, y: 6, color: '#F472B6', dir: 'down' as Dir},
    {x: 6, y: 7, color: '#38BDF8', dir: 'left' as Dir},
    {x: 8, y: 7, color: '#FB923C', dir: 'right' as Dir},
  ];
  return {
    pellets,
    powers,
    px,
    py,
    dir: 'left',
    nextDir: 'left',
    ghosts: ghostConfigs.map((g) => ({...g, startX: g.x, startY: g.y})),
    score: keepScore,
    lives: keepLives,
    level,
    frightenedTimer: 0,
    tick: 0,
    gameOver: false,
    wonFlash: 0,
  };
}

export const PacmanGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<PacState>(initState());
  const touchStartRef = useRef<{x: number; y: number} | null>(null);

  const [hud, setHud] = useState({score: 0, lives: 3, level: 1, gameOver: false, frightened: 0});
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });

  const saveBest = useCallback((next: number) => {
    setBest((prev) => {
      if (next > prev) {
        try {
          localStorage.setItem(BEST_KEY, String(next));
        } catch {
          // ignore
        }
        return next;
      }
      return prev;
    });
  }, []);

  const setDir = useCallback((d: Dir) => {
    stateRef.current.nextDir = d;
  }, []);

  const resetGame = () => {
    soundEngine.playUiTap(1.1);
    stateRef.current = initState(1, 0, 3);
    setHud({score: 0, lives: 3, level: 1, gameOver: false, frightened: 0});
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (k === 'arrowup' || k === 'w') setDir('up');
      else if (k === 'arrowdown' || k === 's') setDir('down');
      else if (k === 'arrowleft' || k === 'a') setDir('left');
      else if (k === 'arrowright' || k === 'd') setDir('right');
    };
    window.addEventListener('keydown', onKeyDown, {passive: false});
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setDir]);

  // Game loop (smooth grid step every ~190ms, rendered continuously)
  useEffect(() => {
    const stepMs = 195;
    const iv = window.setInterval(() => {
      const st = stateRef.current;
      if (st.gameOver) return;
      st.tick += 1;

      if (st.frightenedTimer > 0) {
        st.frightenedTimer = Math.max(0, st.frightenedTimer - 1);
      }

      // Move Pac-Man
      const [ndx, ndy] = DIR_VEC[st.nextDir];
      if (!isWall(st.px + ndx, st.py + ndy)) {
        st.dir = st.nextDir;
      }
      const [dx, dy] = DIR_VEC[st.dir];
      if (!isWall(st.px + dx, st.py + dy)) {
        st.px += dx;
        st.py += dy;
      }

      // Eat pellet or power pellet
      const key = `${st.px},${st.py}`;
      if (st.pellets.has(key)) {
        st.pellets.delete(key);
        st.score += 10;
        soundEngine.playUiTap(1.22);
      } else if (st.powers.has(key)) {
        st.powers.delete(key);
        st.score += 50;
        st.frightenedTimer = 32;
        soundEngine.playCelebrate();
      }

      // Check level clear
      if (st.pellets.size === 0 && st.powers.size === 0) {
        soundEngine.playCelebrate();
        const nextLevel = st.level + 1;
        stateRef.current = initState(nextLevel, st.score + 200, Math.min(5, st.lives + 1));
        saveBest(stateRef.current.score);
        setHud({
          score: stateRef.current.score,
          lives: stateRef.current.lives,
          level: nextLevel,
          gameOver: false,
          frightened: 0,
        });
        return;
      }

      // Move ghosts (slightly slower when frightened or level 1)
      const ghostMoveEvery = st.frightenedTimer > 0 ? 2 : 1;
      if (st.tick % ghostMoveEvery === 0) {
        const opp: Record<Dir, Dir> = {up: 'down', down: 'up', left: 'right', right: 'left'};
        for (const g of st.ghosts) {
          const choices: Dir[] = (['up', 'down', 'left', 'right'] as Dir[]).filter(
            (d) => !isWall(g.x + DIR_VEC[d][0], g.y + DIR_VEC[d][1]),
          );
          const forward = choices.filter((d) => d !== opp[g.dir]);
          const pool = forward.length > 0 ? forward : choices;
          if (pool.length === 0) continue;

          // Score each direction: chase when normal, flee when frightened
          let chosen = pool[Math.floor(Math.random() * pool.length)];
          if (Math.random() < (st.frightenedTimer > 0 ? 0.72 : 0.62)) {
            pool.sort((a, b) => {
              const da = Math.hypot(g.x + DIR_VEC[a][0] - st.px, g.y + DIR_VEC[a][1] - st.py);
              const db = Math.hypot(g.x + DIR_VEC[b][0] - st.px, g.y + DIR_VEC[b][1] - st.py);
              return st.frightenedTimer > 0 ? db - da : da - db;
            });
            chosen = pool[0];
          }
          g.dir = chosen;
          g.x += DIR_VEC[chosen][0];
          g.y += DIR_VEC[chosen][1];
        }
      }

      // Check collisions
      for (const g of st.ghosts) {
        if (g.x === st.px && g.y === st.py) {
          if (st.frightenedTimer > 0) {
            st.score += 200;
            g.x = g.startX;
            g.y = g.startY;
            soundEngine.playCelebrate();
          } else {
            st.lives -= 1;
            soundEngine.playUiTap(0.55);
            if (st.lives <= 0) {
              st.gameOver = true;
            } else {
              st.px = 7;
              st.py = 9;
              st.dir = 'left';
              st.nextDir = 'left';
              st.ghosts.forEach((gh) => {
                gh.x = gh.startX;
                gh.y = gh.startY;
              });
            }
            break;
          }
        }
      }

      saveBest(st.score);
      setHud({
        score: st.score,
        lives: st.lives,
        level: st.level,
        gameOver: st.gameOver,
        frightened: st.frightenedTimer,
      });
    }, stepMs);

    return () => window.clearInterval(iv);
  }, [saveBest]);

  // Smooth Canvas Renderer
  useEffect(() => {
    let raf = 0;
    const render = (time: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const st = stateRef.current;

      ctx.fillStyle = '#070B1A';
      ctx.fillRect(0, 0, W, H);

      // Neon blue maze walls
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (BASE_MAP[r][c] === '#') {
            ctx.fillStyle = '#1D4ED8';
            ctx.beginPath();
            ctx.roundRect(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4, 6);
            ctx.fill();
            ctx.strokeStyle = '#60A5FA';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
      }

      // Pellets
      ctx.fillStyle = '#FDE68A';
      for (const k of st.pellets) {
        const [c, r] = k.split(',').map(Number);
        ctx.beginPath();
        ctx.arc((c + 0.5) * CELL, (r + 0.5) * CELL, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pulsing Power Pellets
      const pulse = 5.2 + Math.sin(time / 140) * 1.4;
      ctx.fillStyle = '#FEF08A';
      for (const k of st.powers) {
        const [c, r] = k.split(',').map(Number);
        ctx.beginPath();
        ctx.arc((c + 0.5) * CELL, (r + 0.5) * CELL, pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pac-Man animated chomp
      const mouth = 0.08 + Math.abs(Math.sin(time / 100)) * 0.65;
      const rotMap: Record<Dir, number> = {
        right: 0,
        down: Math.PI / 2,
        left: Math.PI,
        up: -Math.PI / 2,
      };
      ctx.save();
      ctx.translate((st.px + 0.5) * CELL, (st.py + 0.5) * CELL);
      ctx.rotate(rotMap[st.dir]);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, CELL * 0.42, mouth, Math.PI * 2 - mouth);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Ghosts
      for (const g of st.ghosts) {
        const gx = (g.x + 0.5) * CELL;
        const gy = (g.y + 0.5) * CELL;
        const isScared = st.frightenedTimer > 0;
        const blinkWhite = isScared && st.frightenedTimer < 8 && Math.floor(time / 150) % 2 === 0;

        ctx.fillStyle = isScared ? (blinkWhite ? '#F8FAFC' : '#2563EB') : g.color;
        ctx.beginPath();
        ctx.arc(gx, gy - 2, CELL * 0.36, Math.PI, 0, false);
        ctx.lineTo(gx + CELL * 0.36, gy + CELL * 0.34);
        ctx.lineTo(gx + CELL * 0.14, gy + CELL * 0.22);
        ctx.lineTo(gx, gy + CELL * 0.34);
        ctx.lineTo(gx - CELL * 0.14, gy + CELL * 0.22);
        ctx.lineTo(gx - CELL * 0.36, gy + CELL * 0.34);
        ctx.closePath();
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(gx - 3.5, gy - 3, 2.6, 0, Math.PI * 2);
        ctx.arc(gx + 3.5, gy - 3, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isScared ? '#FEF08A' : '#0F172A';
        ctx.beginPath();
        ctx.arc(gx - 3.2, gy - 3, 1.3, 0, Math.PI * 2);
        ctx.arc(gx + 3.8, gy - 3, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <div className="w-full max-w-[400px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5">
            <p className="text-[9px] font-bold uppercase text-[var(--text-muted)]">Điểm</p>
            <p className="text-base font-extrabold tabular-nums text-[var(--text-primary)] leading-none">{hud.score}</p>
          </div>
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-1.5 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-base font-extrabold tabular-nums text-amber-800 dark:text-amber-200 leading-none">{best}</span>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-2.5 py-1.5 text-xs font-extrabold text-rose-500">
            {'❤️'.repeat(Math.max(0, hud.lives))} · Lv.{hud.level}
          </div>
        </div>
        <button
          type="button"
          onClick={resetGame}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Chơi lại</span>
        </button>
      </div>

      <div
        className="relative rounded-3xl overflow-hidden border-4 border-blue-900 bg-[#070B1A] shadow-2xl touch-none"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = {x: t.clientX, y: t.clientY};
        }}
        onTouchEnd={(e) => {
          const start = touchStartRef.current;
          if (!start || !e.changedTouches[0]) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          if (Math.hypot(dx, dy) > 18) {
            if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 'right' : 'left');
            else setDir(dy > 0 ? 'down' : 'up');
          }
          touchStartRef.current = null;
        }}
      >
        <canvas ref={canvasRef} width={W} height={H} className="w-full max-w-[390px] h-auto block" />
        {hud.gameOver && (
          <div className="absolute inset-0 bg-slate-950/78 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <p className="text-xl font-extrabold text-yellow-300">Hết lượt rồi!</p>
            <p className="text-sm font-semibold text-white">Điểm: {hud.score} · Kỷ lục: {best}</p>
            <button type="button" onClick={resetGame} className="cartoon-btn-primary rounded-full px-6 py-2 text-sm font-bold cursor-pointer">
              Chơi lại ngay
            </button>
          </div>
        )}
      </div>

      {/* Mobile D-Pad */}
      <div className="grid grid-cols-3 gap-1.5 sm:hidden">
        <div />
        <button type="button" onClick={() => setDir('up')} aria-label="Lên" className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center active:scale-95">
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button type="button" onClick={() => setDir('left')} aria-label="Trái" className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center active:scale-95">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => setDir('down')} aria-label="Xuống" className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center active:scale-95">
          <ArrowDown className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => setDir('right')} aria-label="Phải" className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center active:scale-95">
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
      <p className="text-[11px] text-[var(--text-muted)] text-center">
        Ăn viên sáng lớn để săn ma xanh ghi điểm x200! Dùng mũi tên / WASD hoặc vuốt màn hình.
      </p>
    </div>
  );
};
