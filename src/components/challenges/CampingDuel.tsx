import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Flame, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {getCachedTextureImage} from '../../data/textures';

interface CampingDuelProps {
  active: boolean;
  onScoreChange: (score: number) => void;
}

interface Firefly {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

interface Ember {
  x: number;
  y: number;
  vy: number;
  vx: number;
  alpha: number;
  r: number;
}

export const CampingDuel: React.FC<CampingDuelProps> = ({active, onScoreChange}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [warmth, setWarmth] = useState(72);
  const [mallowHeat, setMallowHeat] = useState(0); // 0..100, golden 55..88

  const scoreRef = useRef(0);
  const warmthRef = useRef(72);
  const mallowRef = useRef(0);
  const firefliesRef = useRef<Firefly[]>([]);
  const embersRef = useRef<Ember[]>([]);
  const nextFlyId = useRef(1);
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

  const stokeFire = useCallback(() => {
    if (!activeRef.current) return;
    warmthRef.current = Math.min(100, warmthRef.current + 22);
    setWarmth(Math.round(warmthRef.current));
    for (let i = 0; i < 14; i++) {
      embersRef.current.push({
        x: 248 + (Math.random() - 0.5) * 32,
        y: 248,
        vx: (Math.random() - 0.5) * 1.8,
        vy: -1.8 - Math.random() * 2.4,
        alpha: 1,
        r: 2 + Math.random() * 2.5,
      });
    }
    addScore(2);
    soundEngine.playWoodCarve();
    soundEngine.vibrate(10);
  }, [addScore]);

  const toastMarshmallow = useCallback(() => {
    if (!activeRef.current) return;
    const h = mallowRef.current;
    if (h >= 50 && h <= 90) {
      addScore(5);
      soundEngine.playCelebrate();
    } else if (h >= 25) {
      addScore(2);
      soundEngine.playPop(4, false);
    } else {
      addScore(1);
      soundEngine.playUiTap(1.0);
    }
    mallowRef.current = 0;
    setMallowHeat(0);
    soundEngine.vibrate(12);
  }, [addScore]);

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

    const skyImg = getCachedTextureImage('nightSky');
    const grassImg = getCachedTextureImage('meadowGrass');

    // Seed twinkling stars
    const stars = Array.from({length: 34}, (_, i) => ({
      x: (i * 73) % W,
      y: 16 + ((i * 41) % 130),
      r: (i % 3) * 0.6 + 0.8,
    }));

    // Initial fireflies
    firefliesRef.current = Array.from({length: 5}, () => ({
      id: nextFlyId.current++,
      x: 50 + Math.random() * 380,
      y: 70 + Math.random() * 140,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.5,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;

      if (activeRef.current) {
        warmthRef.current = Math.max(18, warmthRef.current - 0.14);
        mallowRef.current = Math.min(100, mallowRef.current + (0.35 + warmthRef.current * 0.008));
        if (frame % 6 === 0) {
          setWarmth(Math.round(warmthRef.current));
          setMallowHeat(Math.round(mallowRef.current));
        }

        if (firefliesRef.current.length < 6 && frame % 40 === 0) {
          firefliesRef.current.push({
            id: nextFlyId.current++,
            x: 36 + Math.random() * 408,
            y: 54 + Math.random() * 155,
            vx: (Math.random() - 0.5) * 0.9,
            vy: (Math.random() - 0.5) * 0.55,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }

      // Real photographed Milky Way starry sky (top 65% crop avoids desert horizon)
      if (skyImg.complete && skyImg.naturalWidth > 0) {
        ctx.drawImage(skyImg, 0, 0, skyImg.naturalWidth, skyImg.naturalHeight * 0.65, 0, 0, W, 240);
        const haze = ctx.createLinearGradient(0, 0, 0, 240);
        haze.addColorStop(0, 'rgba(2, 6, 23, 0.25)');
        haze.addColorStop(1, 'rgba(15, 23, 42, 0.68)');
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, W, 240);
      } else {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#0F172A');
        sky.addColorStop(0.55, '#1E293B');
        sky.addColorStop(1, '#312E59');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
      }

      // Stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = 0.4 + Math.sin(frame * 0.05 + i) * 0.35;
        ctx.fillStyle = `rgba(254, 249, 195, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crescent moon
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(412, 54, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141E33';
      ctx.beginPath();
      ctx.arc(420, 48, 20, 0, Math.PI * 2);
      ctx.fill();

      // Pine forest silhouettes
      const drawPine = (px: number, py: number, s: number, color: string) => {
        ctx.fillStyle = color;
        for (let t = 0; t < 3; t++) {
          ctx.beginPath();
          ctx.moveTo(px, py - (52 + t * 18) * s);
          ctx.lineTo(px - (24 + t * 10) * s, py - t * 10 * s);
          ctx.lineTo(px + (24 + t * 10) * s, py - t * 10 * s);
          ctx.closePath();
          ctx.fill();
        }
      };
      drawPine(44, 246, 1.0, '#132A24');
      drawPine(102, 242, 0.85, '#17362D');
      drawPine(384, 246, 0.9, '#17362D');
      drawPine(438, 248, 1.05, '#132A24');

      // Night-lit real meadowGrass campsite ground
      if (grassImg.complete && grassImg.naturalWidth > 0) {
        ctx.drawImage(grassImg, 0, 232, W, H - 232);
        ctx.fillStyle = 'rgba(7, 22, 16, 0.72)';
        ctx.fillRect(0, 232, W, H - 232);
      } else {
        const ground = ctx.createLinearGradient(0, 232, 0, H);
        ground.addColorStop(0, '#1E3F31');
        ground.addColorStop(1, '#12261D');
        ctx.fillStyle = ground;
        ctx.fillRect(0, 232, W, H - 232);
      }

      // Warm campfire light pool on ground
      const wFactor = warmthRef.current / 100;
      const fireGlow = ctx.createRadialGradient(248, 256, 12, 248, 256, 125 + wFactor * 80);
      fireGlow.addColorStop(0, `rgba(251, 146, 60, ${0.42 * wFactor})`);
      fireGlow.addColorStop(0.55, `rgba(234, 88, 12, ${0.18 * wFactor})`);
      fireGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = fireGlow;
      ctx.fillRect(0, 100, W, 230);

      // Cozy Canvas A-Frame Tent on the left
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.moveTo(114, 152);
      ctx.lineTo(44, 258);
      ctx.lineTo(182, 258);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.moveTo(114, 166);
      ctx.lineTo(82, 258);
      ctx.lineTo(146, 258);
      ctx.closePath();
      ctx.fill();
      // Warm lantern shadow inside tent
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.beginPath();
      ctx.arc(114, 224, 16, 0, Math.PI * 2);
      ctx.fill();

      // Campfire stone ring
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#64748B' : '#475569';
        ctx.beginPath();
        ctx.ellipse(216 + i * 13, 266 + (i % 2) * 3, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crossed firewood logs
      ctx.strokeStyle = '#5C3A21';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(222, 260);
      ctx.lineTo(274, 248);
      ctx.moveTo(274, 260);
      ctx.lineTo(222, 248);
      ctx.stroke();

      // Flickering realistic flame
      const fScale = 0.55 + wFactor * 0.72 + Math.sin(frame * 0.28) * 0.08;
      ctx.save();
      ctx.translate(248, 250);
      ctx.scale(fScale, fScale);
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.quadraticCurveTo(26, -16, 20, 6);
      ctx.quadraticCurveTo(0, 14, -20, 6);
      ctx.quadraticCurveTo(-26, -16, 0, -52);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(14, -10, 10, 4);
      ctx.quadraticCurveTo(0, 10, -10, 4);
      ctx.quadraticCurveTo(-14, -10, 0, -34);
      ctx.fill();
      ctx.restore();

      // Bamboo marshmallow skewer sticking toward fire
      const mh = mallowRef.current;
      const mColor =
        mh < 35 ? '#FFFFFF' : mh < 55 ? '#FEF3C7' : mh <= 88 ? '#D97706' : '#451A03';
      ctx.strokeStyle = '#A16207';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(352, 274);
      ctx.lineTo(274, 214);
      ctx.stroke();
      ctx.fillStyle = mColor;
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(262, 202, 22, 16, 6);
      ctx.fill();
      ctx.stroke();
      if (mh >= 50 && mh <= 88) {
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('Vàng ngon!', 244, 190);
      }

      // Rising sparks & embers
      for (let i = embersRef.current.length - 1; i >= 0; i--) {
        const em = embersRef.current[i];
        em.x += em.vx + Math.sin(frame * 0.1 + i) * 0.4;
        em.y += em.vy;
        em.alpha -= 0.02;
        if (em.alpha <= 0) {
          embersRef.current.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(253, 224, 71, ${em.alpha})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing interactive fireflies
      for (const f of firefliesRef.current) {
        f.x += f.vx;
        f.y += f.vy + Math.sin(frame * 0.06 + f.phase) * 0.3;
        if (f.x < 24 || f.x > W - 24) f.vx *= -1;
        if (f.y < 36 || f.y > 218) f.vy *= -1;
        const glow = 0.5 + Math.sin(frame * 0.12 + f.phase) * 0.45;
        const fg = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, 18);
        fg.addColorStop(0, `rgba(254, 240, 138, ${glow})`);
        fg.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(f.x, f.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 480;
    const y = ((e.clientY - rect.top) / rect.height) * 330;

    // Check firefly tap
    const flies = firefliesRef.current;
    for (let i = flies.length - 1; i >= 0; i--) {
      if (Math.hypot(flies[i].x - x, flies[i].y - y) < 30) {
        flies.splice(i, 1);
        addScore(2);
        soundEngine.playWindChime(Math.floor(Math.random() * 5));
        soundEngine.vibrate(10);
        return;
      }
    }
    // Check marshmallow tap
    if (Math.hypot(x - 273, y - 210) < 38) {
      toastMarshmallow();
      return;
    }
    // Check campfire tap
    if (Math.hypot(x - 248, y - 248) < 46) {
      stokeFire();
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full select-none">
      <div className="relative w-full max-w-[500px] p-1.5 rounded-[2rem] bg-gradient-to-b from-slate-700 via-indigo-950 to-slate-950 shadow-[0_18px_38px_-10px_rgba(30,27,75,0.55),inset_0_1px_1px_rgba(255,255,255,0.22)]">
        <div className="relative rounded-[1.6rem] overflow-hidden bg-[#0F172A] ring-1 ring-amber-200/20">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasClick}
            className="w-full aspect-[480/330] block cursor-pointer touch-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_32px_rgba(2,6,23,0.45)]"
          />
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-bold">
            <span className="px-3 py-1 rounded-xl bg-slate-950/60 text-amber-50 backdrop-blur-md ring-1 ring-white/15">
              Bắt đom đóm (+2) · Canh kẹo vàng (+5)
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-gradient-to-b from-orange-400 to-orange-600 text-white shadow-sm tabular-nums ring-1 ring-amber-200/50">
              Lửa {warmth}%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full max-w-[500px]">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            stokeFire();
          }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-orange-500 to-orange-700 hover:from-orange-400 hover:to-orange-600 text-white py-3.5 px-4 text-xs sm:text-sm font-extrabold cursor-pointer active:scale-95 active:translate-y-0.5 transition shadow-[0_6px_0_#9a3412,0_10px_18px_rgba(234,88,12,0.3)] ring-1 ring-orange-200/50"
        >
          <Flame className="w-4 h-4" />
          <span>Châm củi giữ lửa (+2)</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            toastMarshmallow();
          }}
          className={`flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 text-xs sm:text-sm font-extrabold cursor-pointer active:scale-95 active:translate-y-0.5 transition ${
            mallowHeat >= 50 && mallowHeat <= 88
              ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 shadow-[0_6px_0_#b45309,0_10px_18px_rgba(245,158,11,0.35)] ring-1 ring-amber-100/80'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-cartoon)] shadow-[0_4px_0_rgba(15,23,42,0.12)]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span className="tabular-nums">
            Lấy kẹo ({mallowHeat}%{mallowHeat >= 50 && mallowHeat <= 88 ? ' Vàng!' : ''})
          </span>
        </button>
      </div>
    </div>
  );
};
