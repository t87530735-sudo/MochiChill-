import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {getCachedTextureImage} from '../../data/textures';

interface BoatRaceDuelProps {
  active: boolean;
  onScoreChange: (score: number) => void;
}

interface RiverEntity {
  id: number;
  x: number; // 0..1 across river lane
  y: number; // canvas px
  kind: 'buoy' | 'star' | 'lotus';
  hit?: boolean;
}

interface WakeSplash {
  x: number;
  y: number;
  r: number;
  alpha: number;
  vx: number;
}

export const BoatRaceDuel: React.FC<BoatRaceDuelProps> = ({active, onScoreChange}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rhythmLabel, setRhythmLabel] = useState<'ready' | 'left' | 'right'>('ready');
  const [combo, setCombo] = useState(0);

  const boatRef = useRef({
    laneX: 0.5, // 0.16..0.84
    vx: 0,
    speed: 2.2,
    scroll: 0,
    distance: 0,
    oarLeftAnim: 0,
    oarRightAnim: 0,
    tilt: 0,
    lastSide: '' as '' | 'left' | 'right',
    combo: 0,
    stun: 0,
    bonus: 0,
  });
  const entitiesRef = useRef<RiverEntity[]>([]);
  const splashesRef = useRef<WakeSplash[]>([]);
  const nextEntityIdRef = useRef(1);
  const lastScoreRef = useRef(0);
  const activeRef = useRef(active);
  const onScoreRef = useRef(onScoreChange);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    onScoreRef.current = onScoreChange;
  }, [onScoreChange]);

  const row = useCallback((side: 'left' | 'right') => {
    if (!activeRef.current) return;
    const b = boatRef.current;
    if (b.stun > 0) return;

    const isAlternating = b.lastSide !== side;
    b.lastSide = side;
    b.combo = isAlternating ? Math.min(12, b.combo + 1) : 1;
    setCombo(b.combo);
    setRhythmLabel(side === 'left' ? 'right' : 'left');

    const boost = isAlternating ? 1.55 + b.combo * 0.12 : 0.72;
    b.speed = Math.min(13, b.speed + boost);

    if (side === 'left') {
      b.vx += 0.048;
      b.oarLeftAnim = 1;
      b.tilt = 0.12;
    } else {
      b.vx -= 0.048;
      b.oarRightAnim = 1;
      b.tilt = -0.12;
    }

    const canvasX = 76 + b.laneX * 328;
    for (let i = 0; i < 6; i++) {
      splashesRef.current.push({
        x: canvasX + (side === 'left' ? -24 : 24) + (Math.random() - 0.5) * 10,
        y: 256 + (Math.random() - 0.5) * 10,
        r: 3 + Math.random() * 4,
        alpha: 0.78,
        vx: (side === 'left' ? -1.4 : 1.4) + (Math.random() - 0.5),
      });
    }

    soundEngine.playWaterRipple(side === 'left' ? -1 : 1);
    soundEngine.vibrate(10);
  }, []);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        row('left');
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        row('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, row]);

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

    const waterImg = getCachedTextureImage('waterCaustics');
    const grassImg = getCachedTextureImage('meadowGrass');
    const bankW = 68;
    const riverW = W - bankW * 2;
    let rafId = 0;
    let frame = 0;

    // Seed initial lotus/stars
    entitiesRef.current = [
      {id: nextEntityIdRef.current++, x: 0.25, y: 120, kind: 'star'},
      {id: nextEntityIdRef.current++, x: 0.74, y: 40, kind: 'lotus'},
    ];

    const render = () => {
      frame += 1;
      const b = boatRef.current;

      if (activeRef.current) {
        if (b.stun > 0) b.stun -= 1;
        b.speed = Math.max(1.8, b.speed * 0.968);
        b.vx *= 0.84;
        b.laneX = Math.max(0.14, Math.min(0.86, b.laneX + b.vx * 0.36));
        b.tilt *= 0.86;
        b.oarLeftAnim *= 0.84;
        b.oarRightAnim *= 0.84;

        b.scroll += b.speed;
        b.distance += b.speed * 0.085;

        const totalScore = Math.floor(b.distance) + b.bonus;
        if (totalScore !== lastScoreRef.current) {
          lastScoreRef.current = totalScore;
          onScoreRef.current(totalScore);
        }

        // Spawn river objects
        if (frame % Math.max(26, Math.round(56 - b.speed * 2)) === 0) {
          const roll = Math.random();
          const kind: RiverEntity['kind'] = roll < 0.45 ? 'star' : roll < 0.78 ? 'buoy' : 'lotus';
          entitiesRef.current.push({
            id: nextEntityIdRef.current++,
            x: 0.14 + Math.random() * 0.72,
            y: -26,
            kind,
          });
        }
      }

      // Draw scrolling real meadowGrass riverbanks
      const grassOff = b.scroll % H;
      if (grassImg.complete && grassImg.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, bankW, H);
        ctx.rect(W - bankW, 0, bankW, H);
        ctx.clip();
        ctx.drawImage(grassImg, 0, grassOff - H, W, H);
        ctx.drawImage(grassImg, 0, grassOff, W, H);
        ctx.restore();
      } else {
        ctx.fillStyle = '#4E8040';
        ctx.fillRect(0, 0, bankW, H);
        ctx.fillRect(W - bankW, 0, bankW, H);
      }

      // Sandy wet shoreline bevels separating grass from water
      const shoreLeft = ctx.createLinearGradient(bankW - 14, 0, bankW, 0);
      shoreLeft.addColorStop(0, 'rgba(30, 58, 22, 0)');
      shoreLeft.addColorStop(0.5, 'rgba(199, 178, 142, 0.72)');
      shoreLeft.addColorStop(1, 'rgba(120, 92, 58, 0.85)');
      ctx.fillStyle = shoreLeft;
      ctx.fillRect(bankW - 14, 0, 14, H);

      const shoreRight = ctx.createLinearGradient(W - bankW, 0, W - bankW + 14, 0);
      shoreRight.addColorStop(0, 'rgba(120, 92, 58, 0.85)');
      shoreRight.addColorStop(0.5, 'rgba(199, 178, 142, 0.72)');
      shoreRight.addColorStop(1, 'rgba(30, 58, 22, 0)');
      ctx.fillStyle = shoreRight;
      ctx.fillRect(W - bankW, 0, 14, H);

      // Scrolling bushes along riverbanks
      const bushStep = 64;
      const bushOffset = b.scroll % bushStep;
      for (let y = -bushStep; y < H + bushStep; y += bushStep) {
        const yy = y + bushOffset;
        ctx.fillStyle = 'rgba(20, 50, 20, 0.35)';
        ctx.beginPath();
        ctx.arc(28, yy + 4, 18, 0, Math.PI * 2);
        ctx.arc(W - 24, yy + 32, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3F7A38';
        ctx.beginPath();
        ctx.arc(26, yy, 18, 0, Math.PI * 2);
        ctx.arc(W - 26, yy + 28, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7FB065';
        ctx.beginPath();
        ctx.arc(22, yy - 4, 9, 0, Math.PI * 2);
        ctx.arc(W - 30, yy + 24, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scrolling real waterCaustics river water
      const waterOff = (b.scroll * 1.05) % H;
      if (waterImg.complete && waterImg.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(bankW, 0, riverW, H);
        ctx.clip();
        ctx.drawImage(waterImg, bankW, waterOff - H, riverW, H);
        ctx.drawImage(waterImg, bankW, waterOff, riverW, H);
        ctx.fillStyle = 'rgba(6, 78, 108, 0.22)';
        ctx.fillRect(bankW, 0, riverW, H);
        ctx.restore();
      } else {
        const waterGrad = ctx.createLinearGradient(bankW, 0, W - bankW, 0);
        waterGrad.addColorStop(0, '#0C6E8A');
        waterGrad.addColorStop(0.5, '#1DB0C7');
        waterGrad.addColorStop(1, '#0C6E8A');
        ctx.fillStyle = waterGrad;
        ctx.fillRect(bankW, 0, riverW, H);
      }
      // Subtle depth edge shadows near banks
      const depthL = ctx.createLinearGradient(bankW, 0, bankW + 24, 0);
      depthL.addColorStop(0, 'rgba(6, 40, 56, 0.5)');
      depthL.addColorStop(1, 'rgba(6, 40, 56, 0)');
      ctx.fillStyle = depthL;
      ctx.fillRect(bankW, 0, 24, H);
      const depthR = ctx.createLinearGradient(W - bankW - 24, 0, W - bankW, 0);
      depthR.addColorStop(0, 'rgba(6, 40, 56, 0)');
      depthR.addColorStop(1, 'rgba(6, 40, 56, 0.5)');
      ctx.fillStyle = depthR;
      ctx.fillRect(W - bankW - 24, 0, 24, H);

      // Moving current shimmer lines
      const curStep = 55;
      const curOffset = b.scroll % curStep;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let lane = 0; lane < 4; lane++) {
        const lx = bankW + 46 + lane * 82;
        for (let y = -curStep; y < H + curStep; y += curStep) {
          const yy = y + curOffset + (lane % 2) * 26;
          ctx.beginPath();
          ctx.moveTo(lx + Math.sin(frame * 0.05 + lane) * 4, yy);
          ctx.lineTo(lx + Math.sin(frame * 0.05 + lane) * 4, yy + 20);
          ctx.stroke();
        }
      }

      const bx = bankW + b.laneX * riverW;
      const by = 248;

      // Update & draw entities
      const entities = entitiesRef.current;
      for (let i = entities.length - 1; i >= 0; i--) {
        const ent = entities[i];
        ent.y += b.speed;
        const ex = bankW + ent.x * riverW;

        if (!ent.hit && Math.hypot(ex - bx, ent.y - by) < 30) {
          if (ent.kind === 'star') {
            ent.hit = true;
            b.bonus += 5;
            b.speed = Math.min(14, b.speed + 2.6);
            soundEngine.playCelebrate();
          } else if (ent.kind === 'buoy') {
            ent.hit = true;
            b.speed = 1.6;
            b.combo = 0;
            b.stun = 14;
            setCombo(0);
            soundEngine.playWoodenFish();
          }
        }

        if (ent.y > H + 40 || (ent.hit && ent.kind === 'star')) {
          entities.splice(i, 1);
          continue;
        }

        if (ent.kind === 'lotus') {
          ctx.fillStyle = '#3F9150';
          ctx.beginPath();
          ctx.arc(ex, ent.y, 16, 0.3, Math.PI * 2 - 0.3);
          ctx.lineTo(ex, ent.y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FBCFE8';
          ctx.beginPath();
          ctx.arc(ex - 2, ent.y - 2, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(ex - 2, ent.y - 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (ent.kind === 'buoy') {
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.ellipse(ex + 2, ent.y + 5, 16, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ent.hit ? '#94A3B8' : '#DC2626';
          ctx.beginPath();
          ctx.arc(ex, ent.y, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.arc(ex, ent.y, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (ent.kind === 'star') {
          ctx.save();
          ctx.translate(ex, ent.y);
          ctx.rotate(frame * 0.05);
          ctx.fillStyle = '#FDE047';
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let p = 0; p < 5; p++) {
            const aOuter = (p * Math.PI * 2) / 5 - Math.PI / 2;
            const aInner = aOuter + Math.PI / 5;
            if (p === 0) ctx.moveTo(Math.cos(aOuter) * 14, Math.sin(aOuter) * 14);
            else ctx.lineTo(Math.cos(aOuter) * 14, Math.sin(aOuter) * 14);
            ctx.lineTo(Math.cos(aInner) * 6, Math.sin(aInner) * 6);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Boat wake foam trail
      ctx.strokeStyle = 'rgba(255,255,255,0.46)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by + 26);
      ctx.lineTo(bx - 28 - b.speed * 1.4, by + 72);
      ctx.moveTo(bx + 12, by + 26);
      ctx.lineTo(bx + 28 + b.speed * 1.4, by + 72);
      ctx.stroke();

      // Splashes
      for (let i = splashesRef.current.length - 1; i >= 0; i--) {
        const s = splashesRef.current[i];
        s.x += s.vx;
        s.y += b.speed * 0.65;
        s.r += 0.28;
        s.alpha -= 0.032;
        if (s.alpha <= 0) {
          splashesRef.current.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(255,255,255,${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Realistic Wooden Kayak Boat
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(b.tilt);

      // Boat shadow in water
      ctx.fillStyle = 'rgba(8, 52, 68, 0.34)';
      ctx.beginPath();
      ctx.ellipse(4, 8, 17, 36, 0, 0, Math.PI * 2);
      ctx.fill();

      // Left paddle
      ctx.save();
      ctx.translate(-12, 2);
      ctx.rotate(-0.55 - b.oarLeftAnim * 0.72);
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-32, 0);
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.ellipse(-34, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Right paddle
      ctx.save();
      ctx.translate(12, 2);
      ctx.rotate(0.55 + b.oarRightAnim * 0.72);
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(32, 0);
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.ellipse(34, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Polished mahogany hull
      const hullGrad = ctx.createLinearGradient(-16, 0, 16, 0);
      hullGrad.addColorStop(0, '#92400E');
      hullGrad.addColorStop(0.35, '#D97706');
      hullGrad.addColorStop(0.6, '#F59E0B');
      hullGrad.addColorStop(1, '#78350F');
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.moveTo(0, -36);
      ctx.quadraticCurveTo(20, -10, 15, 22);
      ctx.quadraticCurveTo(8, 34, 0, 34);
      ctx.quadraticCurveTo(-8, 34, -15, 22);
      ctx.quadraticCurveTo(-20, -10, 0, -36);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Interior cockpit
      ctx.fillStyle = '#5C2D12';
      ctx.beginPath();
      ctx.ellipse(0, 4, 10, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute Mochi Cat rower (top-down ears & round head)
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 2, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-7, -3);
      ctx.lineTo(-9, -10);
      ctx.lineTo(-2, -6);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(7, -3);
      ctx.lineTo(9, -10);
      ctx.lineTo(2, -6);
      ctx.fill();
      // Little sailor red bandana
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, 7, 5, 0, Math.PI);
      ctx.fill();

      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 w-full select-none">
      <div className="relative w-full max-w-[500px] p-1.5 rounded-[2rem] bg-gradient-to-b from-amber-700 via-amber-800 to-stone-900 shadow-[0_18px_36px_-10px_rgba(12,74,110,0.45),inset_0_1px_1px_rgba(255,255,255,0.28)]">
        <div className="relative rounded-[1.6rem] overflow-hidden bg-[#0C6E8A] ring-1 ring-white/25">
          <canvas ref={canvasRef} className="w-full aspect-[480/330] block" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.16),transparent_52%)] shadow-[inset_0_0_26px_rgba(8,47,73,0.32)]"
          />
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-bold">
            <span className="px-3 py-1 rounded-xl bg-slate-950/55 text-white/95 backdrop-blur-md ring-1 ring-white/20">
              Luân phiên Trái / Phải · Tránh phao đỏ
            </span>
            {combo >= 2 && (
              <span className="px-2.5 py-1 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 shadow-sm tabular-nums ring-1 ring-amber-200/70">
                Nhịp ×{combo}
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
            row('left');
          }}
          className={`flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 text-sm font-extrabold cursor-pointer transition active:scale-95 active:translate-y-0.5 ${
            rhythmLabel === 'left'
              ? 'bg-gradient-to-b from-sky-400 to-sky-600 text-white shadow-[0_6px_0_#0369a1,0_10px_18px_rgba(3,105,161,0.3)] ring-1 ring-sky-200/60'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-cartoon)] shadow-[0_4px_0_rgba(15,23,42,0.12)]'
          }`}
        >
          <ChevronLeft className="w-5 h-5" />
          <span>Chèo Trái (A)</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            row('right');
          }}
          className={`flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 text-sm font-extrabold cursor-pointer transition active:scale-95 active:translate-y-0.5 ${
            rhythmLabel === 'right'
              ? 'bg-gradient-to-b from-sky-400 to-sky-600 text-white shadow-[0_6px_0_#0369a1,0_10px_18px_rgba(3,105,161,0.3)] ring-1 ring-sky-200/60'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-cartoon)] shadow-[0_4px_0_rgba(15,23,42,0.12)]'
          }`}
        >
          <span>Chèo Phải (D)</span>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
