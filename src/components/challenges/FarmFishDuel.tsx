import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Droplets, Fish, Sprout} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {getCachedTextureImage} from '../../data/textures';

interface FarmFishDuelProps {
  active: boolean;
  onScoreChange: (score: number) => void;
}

interface CropPlot {
  stage: 0 | 1 | 2 | 3; // 0: empty soil, 1: seed, 2: sprout, 3: ripe harvest!
  crop: 'carrot' | 'strawberry' | 'sunflower' | 'cabbage';
  growthTimer: number;
}

interface PondFish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  happyTimer: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

const CROP_KINDS: CropPlot['crop'][] = ['carrot', 'strawberry', 'sunflower', 'cabbage'];

export const FarmFishDuel: React.FC<FarmFishDuelProps> = ({active, onScoreChange}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ripeCount, setRipeCount] = useState(0);

  const scoreRef = useRef(0);
  const plotsRef = useRef<CropPlot[]>([
    {stage: 2, crop: 'carrot', growthTimer: 0},
    {stage: 0, crop: 'strawberry', growthTimer: 0},
    {stage: 1, crop: 'sunflower', growthTimer: 0},
    {stage: 3, crop: 'cabbage', growthTimer: 0},
  ]);
  const fishesRef = useRef<PondFish[]>([
    {x: 335, y: 120, vx: 0.7, vy: 0.35, color: '#F97316', size: 12, happyTimer: 0},
    {x: 405, y: 195, vx: -0.6, vy: 0.45, color: '#FACC15', size: 11, happyTimer: 0},
    {x: 360, y: 248, vx: 0.55, vy: -0.4, color: '#FB7185', size: 10, happyTimer: 0},
  ]);
  const ripplesRef = useRef<Ripple[]>([]);
  const activeRef = useRef(active);
  const onScoreRef = useRef(onScoreChange);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    onScoreRef.current = onScoreChange;
  }, [onScoreChange]);

  const addScore = useCallback((pts: number) => {
    scoreRef.current += pts;
    onScoreRef.current(scoreRef.current);
  }, []);

  const plotCenters = [
    {x: 78, y: 126},
    {x: 184, y: 126},
    {x: 78, y: 238},
    {x: 184, y: 238},
  ];

  const interactPlot = useCallback(
    (idx: number) => {
      if (!activeRef.current) return;
      const p = plotsRef.current[idx];
      if (!p) return;

      if (p.stage === 0) {
        p.stage = 1;
        p.crop = CROP_KINDS[Math.floor(Math.random() * CROP_KINDS.length)];
        addScore(1);
        soundEngine.playPop(2, false);
      } else if (p.stage === 1) {
        p.stage = 2;
        addScore(1);
        soundEngine.playWaterPour();
      } else if (p.stage === 2) {
        p.stage = 3;
        addScore(2);
        soundEngine.playWaterPour();
      } else {
        p.stage = 0;
        addScore(4);
        soundEngine.playCelebrate();
      }
      setRipeCount(plotsRef.current.filter((pl) => pl.stage === 3).length);
      soundEngine.vibrate(10);
    },
    [addScore],
  );

  const feedFish = useCallback(
    (tx?: number, ty?: number) => {
      if (!activeRef.current) return;
      const px = tx ?? 300 + Math.random() * 140;
      const py = ty ?? 96 + Math.random() * 184;
      ripplesRef.current.push({x: px, y: py, r: 4, alpha: 0.9});
      for (const f of fishesRef.current) {
        const dx = px - f.x;
        const dy = py - f.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        f.vx = (dx / d) * 2.4;
        f.vy = (dy / d) * 2.4;
        f.happyTimer = 36;
      }
      addScore(2);
      soundEngine.playWaterRipple(Math.random() * 2 - 1);
      soundEngine.vibrate(10);
    },
    [addScore],
  );

  const handleTendAll = () => {
    if (!activeRef.current) return;
    const ripeIdx = plotsRef.current.findIndex((p) => p.stage === 3);
    if (ripeIdx >= 0) {
      interactPlot(ripeIdx);
      return;
    }
    const growIdx = plotsRef.current.findIndex((p) => p.stage < 3);
    if (growIdx >= 0) interactPlot(growIdx);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 480;
    const H = 330;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const grassImg = getCachedTextureImage('meadowGrass');
    const woodImg = getCachedTextureImage('walnutWood');
    const waterImg = getCachedTextureImage('waterCaustics');
    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;

      if (activeRef.current) {
        let ripe = 0;
        for (const p of plotsRef.current) {
          if (p.stage === 1 || p.stage === 2) {
            p.growthTimer += 1;
            if (p.growthTimer > 155) {
              p.growthTimer = 0;
              p.stage = (p.stage + 1) as CropPlot['stage'];
            }
          }
          if (p.stage === 3) ripe += 1;
        }
        if (frame % 15 === 0) setRipeCount(ripe);
      }

      // Sunlit real meadowGrass farm lawn
      if (grassImg.complete && grassImg.naturalWidth > 0) {
        ctx.drawImage(grassImg, 0, 0, W, H);
        ctx.fillStyle = 'rgba(240, 253, 244, 0.12)';
        ctx.fillRect(0, 0, W, H);
      } else {
        const meadow = ctx.createLinearGradient(0, 0, W, H);
        meadow.addColorStop(0, '#86C96E');
        meadow.addColorStop(1, '#5FA34D');
        ctx.fillStyle = meadow;
        ctx.fillRect(0, 0, W, H);
      }

      // Cute wooden picket fence along top horizon
      ctx.fillStyle = 'rgba(20, 40, 15, 0.28)';
      ctx.fillRect(0, 48, W, 6);
      ctx.fillStyle = '#C7A27A';
      ctx.fillRect(0, 42, W, 7);
      for (let x = 14; x < W; x += 28) {
        ctx.fillStyle = '#F5E6CE';
        ctx.beginPath();
        ctx.roundRect(x, 22, 10, 34, 3);
        ctx.fill();
      }

      // 4 Raised real walnut-wood soil planter boxes (Left side)
      plotsRef.current.forEach((p, idx) => {
        const c = plotCenters[idx];
        const w = 90;
        const h = 88;
        ctx.fillStyle = 'rgba(15, 35, 12, 0.34)';
        ctx.beginPath();
        ctx.roundRect(c.x - w / 2 + 4, c.y - h / 2 + 6, w, h, 14);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(c.x - w / 2, c.y - h / 2, w, h, 14);
        ctx.clip();
        if (woodImg.complete && woodImg.naturalWidth > 0) {
          ctx.drawImage(woodImg, c.x - w / 2, c.y - h / 2, w, h);
        } else {
          ctx.fillStyle = '#925B32';
          ctx.fillRect(c.x - w / 2, c.y - h / 2, w, h);
        }
        ctx.restore();

        ctx.fillStyle = p.stage >= 2 ? '#3F2312' : '#5E3A21';
        ctx.beginPath();
        ctx.roundRect(c.x - w / 2 + 7, c.y - h / 2 + 7, w - 14, h - 14, 9);
        ctx.fill();

        // Soil furrows
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 2;
        for (let fy = -18; fy <= 18; fy += 18) {
          ctx.beginPath();
          ctx.moveTo(c.x - 28, c.y + fy);
          ctx.lineTo(c.x + 28, c.y + fy);
          ctx.stroke();
        }

        if (p.stage === 1) {
          ctx.fillStyle = '#D9B88F';
          ctx.beginPath();
          ctx.arc(c.x - 10, c.y, 4, 0, Math.PI * 2);
          ctx.arc(c.x + 10, c.y - 4, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.stage === 2) {
          ctx.strokeStyle = '#4ADE80';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(c.x, c.y + 12);
          ctx.lineTo(c.x, c.y - 8);
          ctx.stroke();
          ctx.fillStyle = '#86EFAC';
          ctx.beginPath();
          ctx.ellipse(c.x - 10, c.y - 10, 10, 5, -0.4, 0, Math.PI * 2);
          ctx.ellipse(c.x + 10, c.y - 10, 10, 5, 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.stage === 3) {
          // Glowing ripe crop!
          const pulse = 1 + Math.sin(frame * 0.14) * 0.06;
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.scale(pulse, pulse);
          if (p.crop === 'carrot') {
            ctx.fillStyle = '#F97316';
            ctx.beginPath();
            ctx.moveTo(-12, -4);
            ctx.lineTo(12, -4);
            ctx.lineTo(0, 22);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#22C55E';
            ctx.beginPath();
            ctx.arc(-5, -10, 6, 0, Math.PI * 2);
            ctx.arc(5, -10, 6, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.crop === 'strawberry') {
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.arc(0, 4, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(-5, 0, 2, 2);
            ctx.fillRect(4, 5, 2, 2);
            ctx.fillStyle = '#16A34A';
            ctx.beginPath();
            ctx.ellipse(0, -10, 10, 4, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.crop === 'sunflower') {
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI) / 4;
              ctx.fillStyle = '#FACC15';
              ctx.beginPath();
              ctx.ellipse(Math.cos(a) * 14, Math.sin(a) * 14, 7, 4, a, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#78350F';
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#4ADE80';
            ctx.beginPath();
            ctx.arc(0, 2, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#BBF7D0';
            ctx.beginPath();
            ctx.arc(-4, -2, 10, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      });

      // Right side: Stone-edged Koi & Goldfish Pond
      const pondX = 368;
      const pondY = 184;
      const pondRx = 94;
      const pondRy = 114;

      // Pond border stones with natural depth shading
      ctx.fillStyle = 'rgba(15, 35, 12, 0.34)';
      ctx.beginPath();
      ctx.ellipse(pondX + 3, pondY + 5, pondRx + 11, pondRy + 11, 0, 0, Math.PI * 2);
      ctx.fill();

      const stoneGrad = ctx.createRadialGradient(pondX - 24, pondY - 30, 40, pondX, pondY, pondRy + 14);
      stoneGrad.addColorStop(0, '#D6D3D1');
      stoneGrad.addColorStop(0.7, '#78716C');
      stoneGrad.addColorStop(1, '#44403C');
      ctx.fillStyle = stoneGrad;
      ctx.beginPath();
      ctx.ellipse(pondX, pondY, pondRx + 9, pondRy + 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Real waterCaustics macro photo clipped inside pond
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(pondX, pondY, pondRx, pondRy, 0, 0, Math.PI * 2);
      ctx.clip();
      if (waterImg.complete && waterImg.naturalWidth > 0) {
        ctx.drawImage(waterImg, pondX - pondRx, pondY - pondRy, pondRx * 2, pondRy * 2);
        const pSheen = ctx.createRadialGradient(pondX - 24, pondY - 34, 12, pondX, pondY, pondRy);
        pSheen.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
        pSheen.addColorStop(1, 'rgba(7, 89, 133, 0.28)');
        ctx.fillStyle = pSheen;
        ctx.fillRect(pondX - pondRx, pondY - pondRy, pondRx * 2, pondRy * 2);
      } else {
        const water = ctx.createRadialGradient(pondX - 24, pondY - 30, 16, pondX, pondY, pondRy);
        water.addColorStop(0, '#38BDF8');
        water.addColorStop(0.6, '#0284C7');
        water.addColorStop(1, '#075985');
        ctx.fillStyle = water;
        ctx.fillRect(pondX - pondRx, pondY - pondRy, pondRx * 2, pondRy * 2);
      }
      ctx.restore();

      // Lily pad accent
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(312, 128, 16, 0.3, Math.PI * 2 - 0.3);
      ctx.lineTo(312, 128);
      ctx.closePath();
      ctx.fill();

      // Clip interior for fish & ripples
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(pondX, pondY, pondRx - 4, pondRy - 4, 0, 0, Math.PI * 2);
      ctx.clip();

      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i];
        rp.r += 1.4;
        rp.alpha -= 0.024;
        if (rp.alpha <= 0) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(255,255,255,${rp.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const f of fishesRef.current) {
        if (f.happyTimer > 0) f.happyTimer -= 1;
        f.x += f.vx;
        f.y += f.vy;
        const nx = (f.x - pondX) / (pondRx - 20);
        const ny = (f.y - pondY) / (pondRy - 20);
        if (nx * nx + ny * ny > 1) {
          f.vx *= -1;
          f.vy *= -1;
        }
        f.vx *= 0.992;
        f.vy *= 0.992;
        if (Math.hypot(f.vx, f.vy) < 0.45) {
          f.vx += (Math.random() - 0.5) * 0.4;
          f.vy += (Math.random() - 0.5) * 0.4;
        }

        const ang = Math.atan2(f.vy, f.vx);
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(ang);
        const s = f.happyTimer > 0 ? 1.18 : 1;
        ctx.scale(s, s);
        // Tail fin
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.moveTo(-f.size, 0);
        ctx.lineTo(-f.size - 9, -6 + Math.sin(frame * 0.3) * 3);
        ctx.lineTo(-f.size - 9, 6 + Math.sin(frame * 0.3) * 3);
        ctx.closePath();
        ctx.fill();
        // Body
        ctx.beginPath();
        ctx.ellipse(0, 0, f.size, f.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(3, -1.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 480;
    const y = ((e.clientY - rect.top) / rect.height) * 330;

    for (let i = 0; i < plotCenters.length; i++) {
      const c = plotCenters[i];
      if (Math.abs(x - c.x) <= 46 && Math.abs(y - c.y) <= 46) {
        interactPlot(i);
        return;
      }
    }
    if (Math.hypot((x - 368) / 96, (y - 184) / 116) <= 1.05) {
      feedFish(x, y);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full select-none">
      <div className="relative w-full max-w-[500px] p-1.5 rounded-[2rem] bg-gradient-to-b from-amber-600 via-amber-800 to-stone-900 shadow-[0_18px_36px_-10px_rgba(22,101,52,0.42),inset_0_1px_1px_rgba(255,255,255,0.28)]">
        <div className="relative rounded-[1.6rem] overflow-hidden bg-[#5FA34D] ring-1 ring-white/25">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointer}
            className="w-full aspect-[480/330] block cursor-pointer touch-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(254,249,195,0.22),transparent_48%)] shadow-[inset_0_0_24px_rgba(20,83,45,0.2)]"
          />
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-bold">
            <span className="px-3 py-1 rounded-xl bg-slate-950/50 text-white/95 backdrop-blur-md ring-1 ring-white/20">
              Chạm ô đất trồng/hái (+4) · Ao cá (+2)
            </span>
            {ripeCount > 0 && (
              <span className="px-2.5 py-1 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-sm tabular-nums ring-1 ring-emerald-200/60">
                Chín: {ripeCount}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full max-w-[500px]">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            handleTendAll();
          }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 text-white py-3.5 px-4 text-xs sm:text-sm font-extrabold cursor-pointer active:scale-95 active:translate-y-0.5 transition shadow-[0_6px_0_#065f46,0_10px_18px_rgba(5,150,105,0.28)] ring-1 ring-emerald-200/50"
        >
          {ripeCount > 0 ? <Sprout className="w-4 h-4" /> : <Droplets className="w-4 h-4" />}
          <span>{ripeCount > 0 ? 'Thu hoạch ngay (+4)' : 'Trồng & Tưới cây'}</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            feedFish();
          }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-sky-400 to-sky-600 hover:from-sky-300 hover:to-sky-500 text-white py-3.5 px-4 text-xs sm:text-sm font-extrabold cursor-pointer active:scale-95 active:translate-y-0.5 transition shadow-[0_6px_0_#0369a1,0_10px_18px_rgba(3,105,161,0.28)] ring-1 ring-sky-200/50"
        >
          <Fish className="w-4 h-4" />
          <span>Thả cám cho cá (+2)</span>
        </button>
      </div>
    </div>
  );
};
