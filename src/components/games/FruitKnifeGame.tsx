import React, {useRef, useEffect, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';
import {getCachedTextureImage} from '../../data/textures';

interface FruitDef {
  id: 'orange' | 'lemon' | 'mango' | 'watermelon';
  name: string;
  outerColor: string;
  innerColor: string;
  juiceColor: string;
  targetHits: number;
}

const FRUITS: FruitDef[] = [
  {
    id: 'orange',
    name: 'Cam Tươi',
    outerColor: '#EA580C',
    innerColor: '#FDBA74',
    juiceColor: '#FB923C',
    targetHits: 10,
  },
  {
    id: 'lemon',
    name: 'Chanh Vàng',
    outerColor: '#EAB308',
    innerColor: '#FEF08A',
    juiceColor: '#FACC15',
    targetHits: 10,
  },
  {
    id: 'mango',
    name: 'Xoài Chín',
    outerColor: '#F59E0B',
    innerColor: '#FDE68A',
    juiceColor: '#FBBF24',
    targetHits: 12,
  },
  {
    id: 'watermelon',
    name: 'Dưa Hấu',
    outerColor: '#16A34A',
    innerColor: '#F43F5E',
    juiceColor: '#FB7185',
    targetHits: 12,
  },
];

interface FlyingKnife {
  y: number;
  vy: number;
  active: boolean;
}

interface JuiceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  color: string;
  isWedge: boolean;
  rot: number;
  vrot: number;
}

export const FruitKnifeGame: React.FC = () => {
  const [fruitIdx, setFruitIdx] = useState(0);
  const fruit = FRUITS[fruitIdx];
  const [hits, setHits] = useState(0);
  const [totalSlices, setTotalSlices] = useState(0);
  const [completedRound, setCompletedRound] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    angle: 0,
    scalePulse: 1,
    knives: [] as FlyingKnife[],
    stuckAngles: [] as number[],
    particles: [] as JuiceParticle[],
    hits: 0,
    fruitIdx: 0,
  });

  useEffect(() => {
    stateRef.current.fruitIdx = fruitIdx;
    stateRef.current.hits = 0;
    stateRef.current.stuckAngles = [];
    stateRef.current.knives = [];
    setHits(0);
    setCompletedRound(false);
  }, [fruitIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const boardImg = getCachedTextureImage('walnutWood');
    let rafId = 0;
    const W = 400;
    const H = 360;
    const cx = W / 2;
    const cy = 158;
    const R = 64;

    const tick = () => {
      const s = stateRef.current;
      const f = FRUITS[s.fruitIdx];
      s.angle += 0.032;
      s.scalePulse += (1 - s.scalePulse) * 0.16;

      // Update flying knives
      for (const k of s.knives) {
        if (!k.active) continue;
        k.y += k.vy;
        if (k.y <= cy + R - 6) {
          k.active = false;
          s.scalePulse = 1.15;
          s.stuckAngles.push(Math.PI / 2 - s.angle);
          if (s.stuckAngles.length > 8) s.stuckAngles.shift();

          s.hits += 1;
          setHits(s.hits);
          setTotalSlices((t) => t + 1);
          soundEngine.playFruitSlice();
          soundEngine.vibrate(14);
          reportGameProgress('fruit-knife', 1);

          // Spawn juicy droplets + sliced fruit wedges
          for (let i = 0; i < 16; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 2.2 + Math.random() * 5.2;
            s.particles.push({
              x: cx + Math.cos(a) * 18,
              y: cy + Math.sin(a) * 18,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd - 1.5,
              r: i < 4 ? 14 : 3 + Math.random() * 5,
              alpha: 1,
              color: i < 4 ? f.innerColor : f.juiceColor,
              isWedge: i < 4,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 0.18,
            });
          }

          if (s.hits >= f.targetHits) {
            setCompletedRound(true);
            soundEngine.playCelebrate();
            reportGameWin('fruit-knife', 2);
          }
        }
      }
      s.knives = s.knives.filter((k) => k.active);

      // Update particles
      for (const p of s.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.18;
        p.rot += p.vrot;
        p.alpha -= 0.022;
      }
      s.particles = s.particles.filter((p) => p.alpha > 0.02);

      // Draw real photographed walnut wood cutting board with studio top spotlight
      if (boardImg.complete && boardImg.naturalWidth > 0) {
        ctx.drawImage(boardImg, 0, 0, W, H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#78350F');
        grad.addColorStop(1, '#451A03');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
      const spot = ctx.createRadialGradient(cx, cy - 10, 22, cx, cy, 250);
      spot.addColorStop(0, 'rgba(255, 247, 237, 0.24)');
      spot.addColorStop(0.55, 'rgba(0,0,0,0.08)');
      spot.addColorStop(1, 'rgba(15, 8, 4, 0.6)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, W, H);

      // Soft contact shadow cast onto the wooden board beneath the fruit
      ctx.fillStyle = 'rgba(15, 7, 3, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx + 6, cy + 12, R * 1.03, R * 1.03, 0, 0, Math.PI * 2);
      ctx.fill();

      // Helper for riveted brushed-steel kitchen knife
      const drawChefKnife = (bladeTipY: number, isStuck = false) => {
        const bladeG = ctx.createLinearGradient(-5, 0, 5, 0);
        bladeG.addColorStop(0, '#64748B');
        bladeG.addColorStop(0.4, '#F8FAFC');
        bladeG.addColorStop(0.75, '#CBD5E1');
        bladeG.addColorStop(1, '#475569');
        ctx.fillStyle = bladeG;
        ctx.beginPath();
        ctx.moveTo(0, bladeTipY);
        ctx.lineTo(5.5, bladeTipY + 26);
        ctx.lineTo(-5.5, bladeTipY + 26);
        ctx.closePath();
        ctx.fill();
        if (!isStuck) {
          ctx.fillStyle = '#92400E';
          ctx.fillRect(-6, bladeTipY + 25, 12, 3);
        }
        const handleG = ctx.createLinearGradient(-5, 0, 5, 0);
        handleG.addColorStop(0, '#451A03');
        handleG.addColorStop(0.5, '#B45309');
        handleG.addColorStop(1, '#290E02');
        ctx.fillStyle = handleG;
        ctx.beginPath();
        ctx.roundRect(-5, bladeTipY + 27, 10, 22, 4);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.arc(0, bladeTipY + 34, 1.3, 0, Math.PI * 2);
        ctx.arc(0, bladeTipY + 42, 1.3, 0, Math.PI * 2);
        ctx.fill();
      };

      // Draw stuck knives behind/in fruit
      for (const ang of s.stuckAngles) {
        const worldAng = ang + s.angle;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(worldAng);
        drawChefKnife(R - 18, true);
        ctx.restore();
      }

      // Draw rotating glossy cross-section fruit
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.angle);
      ctx.scale(s.scalePulse, s.scalePulse);

      // Outer peel / rind with 3D lighting
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      const rindG = ctx.createRadialGradient(-R * 0.25, -R * 0.25, R * 0.3, 0, 0, R);
      rindG.addColorStop(0, f.outerColor);
      rindG.addColorStop(1, '#1C0D05');
      ctx.fillStyle = rindG;
      ctx.fill();

      // Pith white rim
      ctx.beginPath();
      ctx.arc(0, 0, R - 6, 0, Math.PI * 2);
      ctx.fillStyle = f.id === 'watermelon' ? '#ECFCCB' : '#FFFBEB';
      ctx.fill();

      // Juicy pulp flesh
      ctx.beginPath();
      ctx.arc(0, 0, R - 10, 0, Math.PI * 2);
      const fleshG = ctx.createRadialGradient(-10, -10, 6, 0, 0, R - 10);
      fleshG.addColorStop(0, '#FFFFFF');
      fleshG.addColorStop(0.24, f.innerColor);
      fleshG.addColorStop(1, f.outerColor);
      ctx.fillStyle = fleshG;
      ctx.fill();

      // Translucent citrus segments / watermelon seed rings
      if (f.id === 'watermelon') {
        ctx.fillStyle = '#1E293B';
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 + 0.2;
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.ellipse(29, 0, 4.2, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 2.6;
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * (R - 11), Math.sin(a) * (R - 11));
          ctx.stroke();
        }
      }

      // Fresh wet sheen highlight across fruit face
      const gloss = ctx.createRadialGradient(-R * 0.3, -R * 0.3, 4, -R * 0.15, -R * 0.15, R * 0.75);
      gloss.addColorStop(0, 'rgba(255,255,255,0.42)');
      gloss.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gloss;
      ctx.beginPath();
      ctx.arc(0, 0, R - 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw flying knives
      for (const k of s.knives) {
        ctx.save();
        ctx.translate(cx, k.y);
        drawChefKnife(-24, false);
        ctx.restore();
      }

      // Waiting knife at bottom
      ctx.save();
      ctx.translate(cx, H - 46);
      drawChefKnife(-22, false);
      ctx.restore();

      // Draw wet juice droplets & sliced wedges with specular dots
      for (const p of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.isWedge) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, p.r, 0, Math.PI * 0.6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = f.outerColor;
          ctx.lineWidth = 3;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.beginPath();
          ctx.arc(-p.r * 0.3, -p.r * 0.3, Math.max(0.8, p.r * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const throwKnife = () => {
    if (completedRound) {
      resetCurrentFruit();
      return;
    }
    stateRef.current.knives.push({
      y: 320,
      vy: -17,
      active: true,
    });
  };

  const resetCurrentFruit = () => {
    stateRef.current.hits = 0;
    stateRef.current.stuckAngles = [];
    stateRef.current.knives = [];
    setHits(0);
    setCompletedRound(false);
  };

  const pct = Math.min(100, Math.round((hits / fruit.targetHits) * 100));

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-4">
      {/* Thanh tiến độ cắt trái cây */}
      <div className="w-full flex items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-2.5">
          <div className="flex-1 h-3 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] overflow-hidden">
            <div
              style={{width: `${pct}%`, backgroundColor: fruit.outerColor}}
              className="h-full rounded-full transition-all duration-150"
            />
          </div>
          <span className="text-xs font-bold text-[var(--text-secondary)] tabular-nums">
            {Math.min(hits, fruit.targetHits)}/{fruit.targetHits} · Tổng: {totalSlices}
          </span>
        </div>

        <button
          type="button"
          onClick={resetCurrentFruit}
          className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Sân khấu gỗ phóng dao */}
      <div className="relative w-full rounded-[2rem] overflow-hidden border-4 border-amber-900/70 shadow-lg">
        <canvas
          ref={canvasRef}
          width={400}
          height={360}
          onPointerDown={throwKnife}
          className="w-full h-auto block cursor-pointer touch-none"
        />

        {completedRound && (
          <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 border-2 border-amber-400 p-3 flex items-center justify-between gap-3 shadow-md">
            <p className="text-xs font-bold text-[var(--text-primary)]">
              Đã chém bung quả {fruit.name}!
            </p>
            <button
              type="button"
              onClick={resetCurrentFruit}
              className="cartoon-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer shrink-0"
            >
              Chém quả mới
            </button>
          </div>
        )}
      </div>

      {/* Khay chọn 4 loại trái cây ở bên dưới (giống ảnh mẫu) */}
      <div className="w-full grid grid-cols-4 gap-2.5 rounded-2xl bg-amber-100/80 dark:bg-slate-800/80 border-2 border-amber-300 dark:border-slate-700 p-2.5">
        {FRUITS.map((f, idx) => {
          const active = idx === fruitIdx;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFruitIdx(idx)}
              className={`rounded-xl p-2 flex flex-col items-center gap-1 border-2 transition cursor-pointer ${
                active
                  ? 'bg-white dark:bg-slate-900 border-amber-500 shadow-xs scale-105'
                  : 'bg-white/60 dark:bg-slate-900/40 border-transparent hover:bg-white'
              }`}
            >
              <span
                style={{backgroundColor: f.outerColor}}
                className="w-7 h-7 rounded-full border-2 border-white shadow-xs flex items-center justify-center"
              >
                <span style={{backgroundColor: f.innerColor}} className="w-3.5 h-3.5 rounded-full" />
              </span>
              <span className="text-[11px] font-bold text-[var(--text-primary)] truncate w-full text-center">
                {f.name}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[var(--text-muted)] text-center">
        Chạm vào bảng gỗ để phóng dao chém trái cây xoay tròn!
      </p>
    </div>
  );
};
