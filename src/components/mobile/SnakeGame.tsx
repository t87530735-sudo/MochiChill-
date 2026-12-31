import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Play, RotateCcw, Trophy} from 'lucide-react';
import {getCachedTextureImage} from '../../data/textures';
import {soundEngine} from '../../utils/soundEngine';

const GRID = 16;
const CELL = 22;
const SIZE = GRID * CELL;
const BEST_KEY = 'mochichill_mobile_snake_best';

type Pt = {x: number; y: number};
type Dir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

interface JuiceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
}

export const SnakeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [crashShake, setCrashShake] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });

  const runningRef = useRef(false);
  const snakeRef = useRef<Pt[]>([{x: 8, y: 8}, {x: 7, y: 8}, {x: 6, y: 8}]);
  const prevSnakeRef = useRef<Pt[]>([{x: 8, y: 8}, {x: 7, y: 8}, {x: 6, y: 8}]);
  const dirRef = useRef<Dir>('RIGHT');
  const pendingDirRef = useRef<Dir>('RIGHT');
  const appleRef = useRef<Pt>({x: 12, y: 8});
  const appleSpawnTimeRef = useRef(0);
  const touchStartRef = useRef<{x: number; y: number} | null>(null);
  const scoreRef = useRef(0);
  const bestRef = useRef(best);
  const lastStepTimeRef = useRef(0);
  const particlesRef = useRef<JuiceParticle[]>([]);
  const popupsRef = useRef<FloatingText[]>([]);
  const chompRef = useRef(0);

  bestRef.current = best;

  const spawnApple = (snake: Pt[]): Pt => {
    for (let i = 0; i < 200; i++) {
      const p = {x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID)};
      if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p;
    }
    return {x: 0, y: 0};
  };

  const emitAppleJuice = (cx: number, cy: number) => {
    const colors = ['#EF4444', '#FCA5A5', '#FDE047', '#4ADE80', '#FB923C'];
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.35;
      const spd = 48 + Math.random() * 90;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
        color: colors[i % colors.length],
        size: 2.5 + Math.random() * 3.5,
      });
    }
    popupsRef.current.push({
      x: cx,
      y: cy - 8,
      text: '+1',
      life: 0,
      maxLife: 0.72,
    });
  };

  const drawFrame = useCallback((nowMs: number, stepProgress: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grassImg = getCachedTextureImage('meadowGrass');
    if (grassImg && grassImg.complete) {
      ctx.drawImage(grassImg, 0, 0, SIZE, SIZE);
      ctx.fillStyle = 'rgba(20,40,18,0.18)';
      ctx.fillRect(0, 0, SIZE, SIZE);
    } else {
      ctx.fillStyle = '#3F6E2B';
      ctx.fillRect(0, 0, SIZE, SIZE);
    }

    // Subtle checkered lawn sheen
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }
    }

    const tSec = nowMs * 0.001;

    // Breathing glossy red apple with pop-in scale & bobbing shadow
    const ap = appleRef.current;
    const ax = ap.x * CELL + CELL / 2;
    const bob = Math.sin(tSec * 4.2) * 1.9;
    const spawnElapsed = Math.min(1, (nowMs - appleSpawnTimeRef.current) / 220);
    const popScale = spawnElapsed < 1 ? 0.35 + Math.sin(spawnElapsed * Math.PI * 0.72) * 0.82 : 1;
    const breathe = 1 + Math.sin(tSec * 4.2) * 0.055;
    const appleScale = popScale * breathe;
    const ay = ap.y * CELL + CELL / 2 + bob;

    // Soft golden aura pulsing behind apple
    const aura = ctx.createRadialGradient(ax, ay, 4, ax, ay, 18);
    aura.addColorStop(0, 'rgba(253, 224, 71, 0.32)');
    aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(ax, ay, 18, 0, Math.PI * 2);
    ctx.fill();

    // Ground shadow shrinks as apple bobs higher
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(ax, ap.y * CELL + CELL / 2 + 7, 7.2 - bob * 0.45, 3.6 - bob * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(ax, ay);
    ctx.scale(appleScale, appleScale);
    const ag = ctx.createRadialGradient(-3, -3, 1.5, 0, 0, 9);
    ag.addColorStop(0, '#FECACA');
    ag.addColorStop(0.45, '#EF4444');
    ag.addColorStop(1, '#991B1B');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(0, 0, 8.6, 0, Math.PI * 2);
    ctx.fill();

    // Glossy specular dot
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-3.2, -3.5, 2.5, 1.5, -0.6, 0, Math.PI * 2);
    ctx.fill();

    // Stem & leaf sway
    const leafSway = Math.sin(tSec * 3.8) * 0.14;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.quadraticCurveTo(1.5, -9.5, 2.5, -11.5);
    ctx.stroke();
    ctx.save();
    ctx.translate(2, -9.5);
    ctx.rotate(-0.45 + leafSway);
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(3.2, 0, 4.2, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // Compute smoothly interpolated slithering segment centers
    const snake = snakeRef.current;
    const prevSnake = prevSnakeRef.current;
    const progress = Math.max(0, Math.min(1, stepProgress));

    const pts: Array<{x: number; y: number}> = [];
    for (let i = 0; i < snake.length; i++) {
      const cur = snake[i];
      const prv = prevSnake[Math.min(i, prevSnake.length - 1)] || cur;
      let px = (prv.x + (cur.x - prv.x) * progress) * CELL + CELL / 2;
      let py = (prv.y + (cur.y - prv.y) * progress) * CELL + CELL / 2;

      // Subtle living perpendicular sine-wave undulation along body
      if (runningRef.current && i > 0) {
        const refPrev = snake[i - 1];
        const dx = refPrev.x - cur.x;
        const dy = refPrev.y - cur.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const wave = Math.sin(tSec * 9.5 - i * 0.78) * Math.min(2.2, 0.7 + i * 0.14);
        px += nx * wave;
        py += ny * wave;
      }
      pts.push({x: px, y: py});
    }

    // Soft snake contact shadow underneath entire body
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = pts.length - 1; i >= 0; i--) {
      const taper = i === pts.length - 1 ? 0.62 : Math.max(0.7, 1 - (i / Math.max(1, pts.length)) * 0.28);
      const r = (i === 0 ? 10 : 8.8) * taper;
      ctx.beginPath();
      ctx.arc(pts[i].x + 1.5, pts[i].y + 3.5, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth connected body tube underneath overlapping glossy scales
    if (pts.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = 13.5;
      ctx.stroke();
      ctx.restore();
    }

    // Draw glossy overlapping scales from tail to head
    for (let i = pts.length - 1; i >= 0; i--) {
      const {x: cx, y: cy} = pts[i];
      const isHead = i === 0;
      const tailFactor =
        i === pts.length - 1 && pts.length > 2
          ? 0.64
          : Math.max(0.74, 1 - (i / Math.max(1, pts.length)) * 0.22);
      const chompBoost = isHead ? 1 + chompRef.current * 0.16 : 1;
      const r = (isHead ? 10.2 : 8.3) * tailFactor * chompBoost;

      const sg = ctx.createRadialGradient(cx - 2.6, cy - 2.8, 1, cx, cy, r);
      if (isHead) {
        sg.addColorStop(0, '#FEF08A');
        sg.addColorStop(0.55, '#F59E0B');
        sg.addColorStop(1, '#B45309');
      } else {
        sg.addColorStop(0, i % 2 === 0 ? '#DCFCE7' : '#A7F3D0');
        sg.addColorStop(0.55, i % 2 === 0 ? '#22C55E' : '#10B981');
        sg.addColorStop(1, '#14532D');
      }
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Head details: flicking forked red tongue & apple-tracking glossy eyes
      if (isHead) {
        const d = dirRef.current;
        const dirX = d === 'LEFT' ? -1 : d === 'RIGHT' ? 1 : 0;
        const dirY = d === 'UP' ? -1 : d === 'DOWN' ? 1 : 0;
        const perpX = -dirY;
        const perpY = dirX;

        // Periodic flicking forked red tongue
        const tongueCycle = (tSec * 1.45) % 1;
        const tongueOut =
          runningRef.current && tongueCycle > 0.72
            ? Math.sin(((tongueCycle - 0.72) / 0.28) * Math.PI)
            : 0;
        if (tongueOut > 0.05) {
          const baseX = cx + dirX * (r - 1);
          const baseY = cy + dirY * (r - 1);
          const tipLen = 5 + tongueOut * 8;
          const midX = baseX + dirX * tipLen;
          const midY = baseY + dirY * tipLen;
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(baseX, baseY);
          ctx.lineTo(midX, midY);
          ctx.moveTo(midX, midY);
          ctx.lineTo(midX + dirX * 3.5 + perpX * 2.8, midY + dirY * 3.5 + perpY * 2.8);
          ctx.moveTo(midX, midY);
          ctx.lineTo(midX + dirX * 3.5 - perpX * 2.8, midY + dirY * 3.5 - perpY * 2.8);
          ctx.stroke();
        }

        // Subtle pupil tracking toward the apple
        const toAx = ax - cx;
        const toAy = ay - cy;
        const distA = Math.hypot(toAx, toAy) || 1;
        const lookX = (toAx / distA) * 0.9;
        const lookY = (toAy / distA) * 0.9;

        const eyeCenterX = cx + dirX * 3.2;
        const eyeCenterY = cy + dirY * 3.2;
        const e1x = eyeCenterX - perpX * 3.4;
        const e1y = eyeCenterY - perpY * 3.4;
        const e2x = eyeCenterX + perpX * 3.4;
        const e2y = eyeCenterY + perpY * 3.4;

        // White sclera
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(e1x, e1y, 2.7, 0, Math.PI * 2);
        ctx.arc(e2x, e2y, 2.7, 0, Math.PI * 2);
        ctx.fill();

        // Dark glossy pupils
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(e1x + lookX, e1y + lookY, 1.55, 0, Math.PI * 2);
        ctx.arc(e2x + lookX, e2y + lookY, 1.55, 0, Math.PI * 2);
        ctx.fill();

        // Eye glint
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(e1x + lookX - 0.5, e1y + lookY - 0.5, 0.55, 0, Math.PI * 2);
        ctx.arc(e2x + lookX - 0.5, e2y + lookY - 0.5, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw apple juice splash particles
    for (const p of particlesRef.current) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw floating +1 popups
    for (const f of popupsRef.current) {
      const alpha = Math.max(0, 1 - f.life / f.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15,23,42,0.5)';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }, []);

  const setDirection = useCallback((next: Dir) => {
    const cur = dirRef.current;
    if (cur === 'UP' && next === 'DOWN') return;
    if (cur === 'DOWN' && next === 'UP') return;
    if (cur === 'LEFT' && next === 'RIGHT') return;
    if (cur === 'RIGHT' && next === 'LEFT') return;
    pendingDirRef.current = next;
  }, []);

  const startGame = () => {
    soundEngine.playUiTap(1.1);
    const initial = [{x: 8, y: 8}, {x: 7, y: 8}, {x: 6, y: 8}];
    snakeRef.current = initial.map((s) => ({...s}));
    prevSnakeRef.current = initial.map((s) => ({...s}));
    dirRef.current = 'RIGHT';
    pendingDirRef.current = 'RIGHT';
    appleRef.current = spawnApple(initial);
    appleSpawnTimeRef.current = performance.now();
    particlesRef.current = [];
    popupsRef.current = [];
    chompRef.current = 0;
    scoreRef.current = 0;
    lastStepTimeRef.current = performance.now();
    runningRef.current = true;
    setScore(0);
    setGameOver(false);
    setCrashShake(false);
    setRunning(true);
  };

  // Continuous 60fps requestAnimationFrame loop for buttery slithering & particles
  useEffect(() => {
    let raf = 0;
    let prevTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTs) / 1000));
      prevTs = now;

      // Update particles & floating text
      if (particlesRef.current.length > 0) {
        const nextParticles: JuiceParticle[] = [];
        for (const p of particlesRef.current) {
          p.life += dt;
          if (p.life < p.maxLife) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 180 * dt;
            nextParticles.push(p);
          }
        }
        particlesRef.current = nextParticles;
      }

      if (popupsRef.current.length > 0) {
        const nextPopups: FloatingText[] = [];
        for (const f of popupsRef.current) {
          f.life += dt;
          if (f.life < f.maxLife) {
            f.y -= 38 * dt;
            nextPopups.push(f);
          }
        }
        popupsRef.current = nextPopups;
      }

      if (chompRef.current > 0) {
        chompRef.current = Math.max(0, chompRef.current - dt * 5.2);
      }

      const speedMs = Math.max(85, 165 - Math.floor(scoreRef.current / 3) * 8);
      let stepProgress = 1;

      if (runningRef.current) {
        const elapsed = now - lastStepTimeRef.current;
        if (elapsed >= speedMs) {
          lastStepTimeRef.current = now - (elapsed % speedMs);
          prevSnakeRef.current = snakeRef.current.map((s) => ({...s}));
          dirRef.current = pendingDirRef.current;
          const head = {...snakeRef.current[0]};
          if (dirRef.current === 'UP') head.y -= 1;
          else if (dirRef.current === 'DOWN') head.y += 1;
          else if (dirRef.current === 'LEFT') head.x -= 1;
          else head.x += 1;

          if (
            head.x < 0 ||
            head.x >= GRID ||
            head.y < 0 ||
            head.y >= GRID ||
            snakeRef.current.some((s) => s.x === head.x && s.y === head.y)
          ) {
            runningRef.current = false;
            setRunning(false);
            setGameOver(true);
            setCrashShake(true);
            window.setTimeout(() => setCrashShake(false), 360);
            soundEngine.playUiTap(0.5);
          } else {
            const nextSnake = [head, ...snakeRef.current];
            if (head.x === appleRef.current.x && head.y === appleRef.current.y) {
              soundEngine.playCelebrate();
              emitAppleJuice(head.x * CELL + CELL / 2, head.y * CELL + CELL / 2);
              chompRef.current = 1;
              const nextScore = scoreRef.current + 1;
              scoreRef.current = nextScore;
              setScore(nextScore);
              if (nextScore > bestRef.current) {
                setBest(nextScore);
                try {
                  localStorage.setItem(BEST_KEY, String(nextScore));
                } catch {
                  // ignore
                }
              }
              appleRef.current = spawnApple(nextSnake);
              appleSpawnTimeRef.current = now;
            } else {
              nextSnake.pop();
            }
            snakeRef.current = nextSnake;
          }
          stepProgress = (now - lastStepTimeRef.current) / speedMs;
        } else {
          stepProgress = elapsed / speedMs;
        }
      }

      drawFrame(now, stepProgress);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [drawFrame]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!running) return;
      if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        setDirection('UP');
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        setDirection('DOWN');
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        setDirection('LEFT');
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        setDirection('RIGHT');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, setDirection]);

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <div className="w-full max-w-[360px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Táo</p>
            <p className="text-lg font-extrabold font-display tabular-nums text-[var(--text-primary)] leading-none mt-0.5">
              {score}
            </p>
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
        <button
          type="button"
          onClick={startGame}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{running ? 'Chơi lại' : 'Bắt đầu'}</span>
        </button>
      </div>

      <div
        className={`relative rounded-3xl overflow-hidden border-4 border-[#3B5924] shadow-[0_18px_40px_rgba(15,23,42,0.32)] touch-none ${
          crashShake ? 'animate-snake-shake' : ''
        }`}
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
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
          if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 'RIGHT' : 'LEFT');
          else setDirection(dy > 0 ? 'DOWN' : 'UP');
        }}
      >
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="block max-w-full h-auto" />
        {!running && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-xl font-extrabold font-display text-white">
              {gameOver ? `Kết thúc! Ăn được ${score} quả táo` : 'Rắn Săn Mồi Bãi Cỏ'}
            </p>
            <button
              type="button"
              onClick={startGame}
              className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{gameOver ? 'Chơi lại' : 'Bắt đầu'}</span>
            </button>
          </div>
        )}
      </div>

      {/* D-pad for touch phones */}
      <div className="grid grid-cols-3 gap-1.5 w-36">
        <div />
        <button
          type="button"
          onClick={() => setDirection('UP')}
          className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold cursor-pointer active:scale-95"
        >
          ↑
        </button>
        <div />
        <button
          type="button"
          onClick={() => setDirection('LEFT')}
          className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold cursor-pointer active:scale-95"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => setDirection('DOWN')}
          className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold cursor-pointer active:scale-95"
        >
          ↓
        </button>
        <button
          type="button"
          onClick={() => setDirection('RIGHT')}
          className="h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold cursor-pointer active:scale-95"
        >
          →
        </button>
      </div>
    </div>
  );
};
