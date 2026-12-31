import React, {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw, Trophy} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';

const BEST_KEY = 'mochichill_mobile_fruit_merge_best';
const W = 400;
const H = 560;
const WALL_L = 18;
const WALL_R = W - 18;
const FLOOR_Y = H - 20;
const DANGER_Y = 104;
const DROP_Y = 58;
const GRAVITY = 880;

interface FruitTier {
  label: string;
  radius: number;
  color: string;
  highlight: string;
  stem: string;
  score: number;
}

const TIERS: FruitTier[] = [
  {label: 'Việt quất', radius: 16, color: '#4F46E5', highlight: '#A5B4FC', stem: '#166534', score: 2},
  {label: 'Nho tím', radius: 21, color: '#7E22CE', highlight: '#E9D5FF', stem: '#166534', score: 4},
  {label: 'Cherry', radius: 26, color: '#E11D48', highlight: '#FECDD3', stem: '#15803D', score: 8},
  {label: 'Quýt', radius: 32, color: '#F97316', highlight: '#FED7AA', stem: '#15803D', score: 16},
  {label: 'Cam', radius: 39, color: '#FB923C', highlight: '#FFEDD5', stem: '#166534', score: 32},
  {label: 'Táo đỏ', radius: 46, color: '#DC2626', highlight: '#FCA5A5', stem: '#166534', score: 64},
  {label: 'Lê vàng', radius: 53, color: '#CA8A04', highlight: '#FEF08A', stem: '#713F12', score: 128},
  {label: 'Đào hồng', radius: 61, color: '#F472B6', highlight: '#FCE7F3', stem: '#15803D', score: 256},
  {label: 'Dứa', radius: 70, color: '#EAB308', highlight: '#FEF9C3', stem: '#15803D', score: 512},
  {label: 'Dưa lưới', radius: 80, color: '#84CC16', highlight: '#ECFCCB', stem: '#3F6212', score: 1024},
  {label: 'Dưa hấu', radius: 92, color: '#15803D', highlight: '#86EFAC', stem: '#14532D', score: 2048},
];

interface FruitBody {
  id: number;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  scalePop: number;
  aboveDangerSec: number;
}

interface Splash {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
}

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

export const FruitMergeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => readBest());
  const [currentTier, setCurrentTier] = useState(0);
  const [nextTier, setNextTier] = useState(1);
  const [gameOver, setGameOver] = useState(false);

  const scoreRef = useRef(0);
  const bestRef = useRef(best);
  const currentTierRef = useRef(0);
  const nextTierRef = useRef(1);
  const aimXRef = useRef(W / 2);
  const dropCooldownRef = useRef(0);
  const idCounterRef = useRef(1);
  const fruitsRef = useRef<FruitBody[]>([]);
  const splashesRef = useRef<Splash[]>([]);
  const gameOverRef = useRef(false);
  const dangerFlashRef = useRef(0);
  const isDraggingRef = useRef(false);

  const randSpawnTier = () => Math.floor(Math.random() * 5);

  const addScore = (pts: number) => {
    scoreRef.current += pts;
    setScore(scoreRef.current);
    if (scoreRef.current > bestRef.current) {
      bestRef.current = scoreRef.current;
      setBest(bestRef.current);
      try {
        localStorage.setItem(BEST_KEY, String(bestRef.current));
      } catch {
        // ignore
      }
    }
  };

  const resetGame = useCallback(() => {
    soundEngine.playUiTap(1.05);
    fruitsRef.current = [];
    splashesRef.current = [];
    scoreRef.current = 0;
    setScore(0);
    gameOverRef.current = false;
    setGameOver(false);
    dangerFlashRef.current = 0;
    dropCooldownRef.current = 0;
    const t1 = randSpawnTier();
    const t2 = randSpawnTier();
    currentTierRef.current = t1;
    nextTierRef.current = t2;
    setCurrentTier(t1);
    setNextTier(t2);
  }, []);

  const spawnSplash = (x: number, y: number, color: string, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 170;
      splashesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        r: 2.5 + Math.random() * 4.5,
        color,
        life: 0,
      });
    }
  };

  const dropFruit = () => {
    if (gameOverRef.current || dropCooldownRef.current > 0) return;
    const tier = currentTierRef.current;
    const r = TIERS[tier].radius;
    const clampedX = Math.max(WALL_L + r, Math.min(WALL_R - r, aimXRef.current));
    fruitsRef.current.push({
      id: idCounterRef.current++,
      tier,
      x: clampedX,
      y: DROP_Y,
      vx: (Math.random() - 0.5) * 8,
      vy: 60,
      r,
      scalePop: 1.08,
      aboveDangerSec: 0,
    });
    soundEngine.playWoodenFish();
    dropCooldownRef.current = 0.42;
    const nt = nextTierRef.current;
    const after = randSpawnTier();
    currentTierRef.current = nt;
    nextTierRef.current = after;
    setCurrentTier(nt);
    setNextTier(after);
  };

  const updateAim = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const r = TIERS[currentTierRef.current].radius;
    aimXRef.current = Math.max(WALL_L + r, Math.min(WALL_R - r, x));
  };

  const drawFruit = (ctx: CanvasRenderingContext2D, x: number, y: number, tierIdx: number, scale = 1) => {
    const t = TIERS[tierIdx];
    const r = t.radius * scale;
    ctx.save();
    ctx.translate(x, y);

    // Subtle ground contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(2, 4, r * 0.96, r * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy radial shading
    const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.12, 0, 0, r);
    grad.addColorStop(0, t.highlight);
    grad.addColorStop(0.55, t.color);
    grad.addColorStop(1, '#1c1917');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Watermelon stripes for top tier
    if (tierIdx === TIERS.length - 1) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(20, 83, 45, 0.55)';
      ctx.lineWidth = 7;
      for (let sx = -r * 0.8; sx <= r * 0.8; sx += 24) {
        ctx.beginPath();
        ctx.moveTo(sx, -r);
        ctx.quadraticCurveTo(sx + 8, 0, sx, r);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Specular shine
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.35, r * 0.25, r * 0.13, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Cute leaf/stem
    ctx.fillStyle = t.stem;
    ctx.beginPath();
    ctx.ellipse(r * 0.12, -r * 0.88, r * 0.18, r * 0.08, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Subtle kawaii smile
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    const eyeOff = Math.max(4, r * 0.22);
    ctx.beginPath();
    ctx.arc(-eyeOff, -r * 0.04, Math.max(1.5, r * 0.06), 0, Math.PI * 2);
    ctx.arc(eyeOff, -r * 0.04, Math.max(1.5, r * 0.06), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.6)';
    ctx.lineWidth = Math.max(1.2, r * 0.045);
    ctx.beginPath();
    ctx.arc(0, r * 0.05, Math.max(3, r * 0.14), 0.15, Math.PI - 0.15);
    ctx.stroke();

    ctx.restore();
  };

  useEffect(() => {
    const tick = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = Math.min(0.032, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      if (dropCooldownRef.current > 0) dropCooldownRef.current = Math.max(0, dropCooldownRef.current - dt);

      const fruits = fruitsRef.current;

      if (!gameOverRef.current) {
        // Gravity + integrate
        for (const f of fruits) {
          f.vy += GRAVITY * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.vx *= 0.994;
          f.scalePop += (1 - f.scalePop) * Math.min(1, dt * 12);
        }

        // Multiple physics solver iterations for rock-solid stacking
        const toMerge: Array<[number, number]> = [];
        const mergedIds = new Set<number>();

        for (let iter = 0; iter < 4; iter++) {
          for (const f of fruits) {
            if (f.x - f.r < WALL_L) {
              f.x = WALL_L + f.r;
              f.vx = Math.abs(f.vx) * 0.35;
            }
            if (f.x + f.r > WALL_R) {
              f.x = WALL_R - f.r;
              f.vx = -Math.abs(f.vx) * 0.35;
            }
            if (f.y + f.r > FLOOR_Y) {
              f.y = FLOOR_Y - f.r;
              if (Math.abs(f.vy) > 40) f.vy = -f.vy * 0.2;
              else f.vy = 0;
              f.vx *= 0.88;
            }
          }

          for (let i = 0; i < fruits.length; i++) {
            const a = fruits[i];
            if (mergedIds.has(a.id)) continue;
            for (let j = i + 1; j < fruits.length; j++) {
              const b = fruits[j];
              if (mergedIds.has(b.id)) continue;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.hypot(dx, dy);
              const minDist = a.r + b.r;

              if (dist < minDist && dist > 0.0001) {
                if (iter === 0 && a.tier === b.tier && a.tier < TIERS.length - 1) {
                  toMerge.push([a.id, b.id]);
                  mergedIds.add(a.id);
                  mergedIds.add(b.id);
                  continue;
                }
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = minDist - dist;
                const totalMass = a.r * a.r + b.r * b.r;
                const wa = (b.r * b.r) / totalMass;
                const wb = (a.r * a.r) / totalMass;

                a.x -= nx * overlap * wa;
                a.y -= ny * overlap * wa;
                b.x += nx * overlap * wb;
                b.y += ny * overlap * wb;

                const rvx = b.vx - a.vx;
                const rvy = b.vy - a.vy;
                const velAlongNormal = rvx * nx + rvy * ny;
                if (velAlongNormal < 0) {
                  const jImpulse = -(1 + 0.18) * velAlongNormal;
                  a.vx -= jImpulse * nx * wa;
                  a.vy -= jImpulse * ny * wa;
                  b.vx += jImpulse * nx * wb;
                  b.vy += jImpulse * ny * wb;
                }
              }
            }
          }
        }

        // Execute merges
        if (toMerge.length > 0) {
          const removeSet = new Set<number>();
          const additions: FruitBody[] = [];
          for (const [idA, idB] of toMerge) {
            const a = fruits.find((f) => f.id === idA);
            const b = fruits.find((f) => f.id === idB);
            if (!a || !b) continue;
            removeSet.add(idA);
            removeSet.add(idB);
            const nextIdx = Math.min(TIERS.length - 1, a.tier + 1);
            const nt = TIERS[nextIdx];
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            additions.push({
              id: idCounterRef.current++,
              tier: nextIdx,
              x: mx,
              y: my,
              vx: (a.vx + b.vx) * 0.25,
              vy: -95,
              r: nt.radius,
              scalePop: 1.24,
              aboveDangerSec: 0,
            });
            addScore(nt.score);
            spawnSplash(mx, my, nt.color, 16);
            if (nextIdx >= 8) soundEngine.playCelebrate();
            else soundEngine.playPuzzleSnap(true);
          }
          fruitsRef.current = [...fruits.filter((f) => !removeSet.has(f.id)), ...additions];
        }

        // Check overflow line
        let anyDanger = false;
        for (const f of fruitsRef.current) {
          if (f.y - f.r < DANGER_Y && Math.abs(f.vy) < 95 && f.y > DROP_Y + 12) {
            f.aboveDangerSec += dt;
            anyDanger = true;
            if (f.aboveDangerSec > 1.8) {
              gameOverRef.current = true;
              setGameOver(true);
              soundEngine.playFail();
              break;
            }
          } else {
            f.aboveDangerSec = Math.max(0, f.aboveDangerSec - dt * 2);
          }
        }
        dangerFlashRef.current = anyDanger ? dangerFlashRef.current + dt * 8 : 0;
      }

      // Splash particles
      splashesRef.current = splashesRef.current.filter((sp) => {
        sp.life += dt;
        sp.vy += 420 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        return sp.life < 0.55;
      });

      // Render wooden crate & fruits
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Cream-warm crate interior
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#FEF3C7');
          bg.addColorStop(1, '#FDE68A');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Wooden walls & floor
          ctx.fillStyle = '#92400E';
          ctx.fillRect(0, 0, WALL_L, H);
          ctx.fillRect(WALL_R, 0, W - WALL_R, H);
          ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

          ctx.fillStyle = '#B45309';
          ctx.fillRect(WALL_L - 4, 0, 4, FLOOR_Y);
          ctx.fillRect(WALL_R, 0, 4, FLOOR_Y);
          ctx.fillRect(0, FLOOR_Y, W, 5);

          // Dashed danger line
          const warnAlpha = dangerFlashRef.current > 0 ? 0.55 + Math.sin(dangerFlashRef.current) * 0.35 : 0.32;
          ctx.save();
          ctx.strokeStyle = `rgba(225, 29, 72, ${warnAlpha})`;
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(WALL_L, DANGER_Y);
          ctx.lineTo(WALL_R, DANGER_Y);
          ctx.stroke();
          ctx.restore();

          // Aim guide & pending fruit (stronger guide while holding & dragging)
          if (!gameOverRef.current && dropCooldownRef.current <= 0.1) {
            const ax = aimXRef.current;
            const holding = isDraggingRef.current;
            ctx.save();
            ctx.strokeStyle = holding
              ? 'rgba(120, 53, 15, 0.58)'
              : 'rgba(120, 53, 15, 0.2)';
            ctx.setLineDash([4, 6]);
            ctx.lineWidth = holding ? 2.6 : 1.8;
            ctx.beginPath();
            ctx.moveTo(ax, DROP_Y);
            ctx.lineTo(ax, FLOOR_Y);
            ctx.stroke();
            ctx.restore();
            drawFruit(ctx, ax, DROP_Y, currentTierRef.current, holding ? 1.05 : 1);
          }

          // Active fruits
          for (const f of fruitsRef.current) {
            drawFruit(ctx, f.x, f.y, f.tier, f.scalePop);
          }

          // Juice splashes
          for (const sp of splashesRef.current) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - sp.life / 0.55);
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3">
      <div className="w-full flex items-center justify-between gap-2 text-xs font-bold">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-sm tabular-nums">
            Điểm: {score}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 tabular-nums">
            <Trophy className="w-3.5 h-3.5" />
            {best}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[11px]">
            Tiếp:
            <span
              className="w-3.5 h-3.5 rounded-full inline-block border border-white/60"
              style={{backgroundColor: TIERS[nextTier].color}}
            />
          </span>
          <button
            type="button"
            onClick={resetGame}
            className="p-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] cursor-pointer"
            title="Chơi lại"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="relative w-full max-w-[380px] rounded-3xl overflow-hidden border-2 border-[var(--border-cartoon)] shadow-xl bg-[#FEF3C7] touch-none select-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full h-auto block cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            if (gameOverRef.current) return;
            isDraggingRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            updateAim(e.clientX);
          }}
          onPointerMove={(e) => {
            if (isDraggingRef.current) {
              updateAim(e.clientX);
            }
          }}
          onPointerUp={(e) => {
            if (!isDraggingRef.current) return;
            isDraggingRef.current = false;
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            updateAim(e.clientX);
            dropFruit();
          }}
          onPointerCancel={() => {
            isDraggingRef.current = false;
          }}
        />
        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-cartoon)] rounded-3xl p-6 text-center max-w-xs w-full space-y-3 shadow-2xl">
              <div className="text-4xl">🍉</div>
              <h3 className="text-lg font-extrabold font-display text-[var(--text-primary)]">Tràn rổ trái cây!</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Điểm lượt này: <strong>{score}</strong> · Kỷ lục: <strong>{best}</strong>
              </p>
              <button
                type="button"
                onClick={resetGame}
                className="cartoon-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Chơi lại
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-[var(--text-muted)]">
        {TIERS.map((t) => (
          <span
            key={t.label}
            className="w-4 h-4 rounded-full border border-white/70 shadow-sm"
            style={{backgroundColor: t.color}}
            title={t.label}
          />
        ))}
        <span className="ml-1">→ Dưa hấu khổng lồ!</span>
      </div>
      <p className="text-[11px] text-[var(--text-muted)] text-center">
        Chạm giữ &amp; kéo trái/phải để canh vị trí — thả tay ra để quả rớt! ({TIERS[currentTier].label})
      </p>
    </div>
  );
};
