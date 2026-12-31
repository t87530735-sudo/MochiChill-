import React, {useRef, useEffect, useState} from 'react';
import {Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';
import {getCachedTextureImage} from '../../data/textures';

interface Rocket {
  x: number;
  y: number;
  targetY: number;
  vy: number;
  color: string;
  is2027: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  size: number;
}

const FIREWORK_COLORS = ['#FBBF24', '#F43F5E', '#38BDF8', '#34D399', '#F472B6', '#FDE047'];

export const Fireworks2027Game: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [launchedCount, setLaunchedCount] = useState(0);

  const worldRef = useRef({
    rockets: [] as Rocket[],
    sparks: [] as Spark[],
    banners: [] as Array<{x: number; y: number; alpha: number}>,
  });

  const launchAt = (x: number, targetY: number, is2027 = false) => {
    const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    worldRef.current.rockets.push({
      x,
      y: 340,
      targetY: Math.max(55, Math.min(220, targetY)),
      vy: -9.2,
      color,
      is2027,
    });
    setLaunchedCount((c) => {
      const next = c + 1;
      reportGameProgress('fireworks-2027', 1);
      if (next % 5 === 0) {
        reportGameWin('fireworks-2027', 2);
      }
      return next;
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Bắn chào mừng khi vừa mở
    launchAt(130, 110, false);
    launchAt(290, 95, true);

    const skyImg = getCachedTextureImage('nightSky');
    let rafId = 0;
    const W = 440;
    const H = 340;
    const flashes: Array<{x: number; y: number; alpha: number; color: string}> = [];

    const tick = () => {
      const w = worldRef.current;
      // Phủ nền bầu trời sao Milky Way thực tế (cắt 65% phần trên để không lộ đường chân trời sa mạc)
      ctx.save();
      ctx.globalAlpha = 0.28;
      if (skyImg.complete && skyImg.naturalWidth > 0) {
        ctx.drawImage(skyImg, 0, 0, skyImg.naturalWidth, skyImg.naturalHeight * 0.65, 0, 0, W, H);
      } else {
        ctx.fillStyle = '#050814';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();

      // Ánh chớp tỏa sáng khi pháo hoa bung nổ
      for (let i = flashes.length - 1; i >= 0; i--) {
        const fl = flashes[i];
        fl.alpha -= 0.045;
        if (fl.alpha <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const fg = ctx.createRadialGradient(fl.x, fl.y, 4, fl.x, fl.y, 110);
        fg.addColorStop(0, `rgba(255, 251, 235, ${fl.alpha * 0.65})`);
        fg.addColorStop(0.5, fl.color);
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fl.alpha * 0.45;
        ctx.fillStyle = fg;
        ctx.fillRect(fl.x - 110, fl.y - 110, 220, 220);
        ctx.restore();
      }

      // Rockets
      const remainingRockets: Rocket[] = [];
      for (const r of w.rockets) {
        r.y += r.vy;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
        ctx.fill();

        if (r.y <= r.targetY) {
          soundEngine.playFireworkBurst();
          flashes.push({x: r.x, y: r.y, alpha: 1, color: r.color});
          const count = r.is2027 ? 56 : 40;
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + Math.random() * 0.15;
            const spd = 1.6 + Math.random() * 4.5;
            w.sparks.push({
              x: r.x,
              y: r.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              alpha: 1,
              color: i % 3 === 0 ? '#FEF08A' : r.color,
              size: 1.8 + Math.random() * 2.4,
            });
          }
          if (r.is2027) {
            w.banners.push({x: r.x, y: r.y, alpha: 1});
          }
        } else {
          remainingRockets.push(r);
        }
      }
      w.rockets = remainingRockets;

      // Glowing bokeh sparks with additive bloom
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of w.sparks) {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.062;
        s.vx *= 0.984;
        s.alpha -= 0.015;
        if (s.alpha > 0) {
          ctx.globalAlpha = Math.max(0, s.alpha * 0.42);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 2.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = Math.max(0, s.alpha);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(s.x, s.y, Math.max(1, s.size * 0.72), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      w.sparks = w.sparks.filter((s) => s.alpha > 0.02);

      // 2027 sky glow text
      for (const b of w.banners) {
        b.alpha -= 0.012;
        if (b.alpha > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, b.alpha);
          ctx.font = '900 30px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FDE047';
          ctx.fillText('2027', b.x, b.y + 8);
          ctx.restore();
        }
      }
      w.banners = w.banners.filter((b) => b.alpha > 0.02);

      // City skyline silhouette
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, H - 36, W, 36);
      [20, 70, 120, 175, 230, 290, 355].forEach((bx, idx) => {
        const bh = 22 + (idx % 3) * 16;
        ctx.fillRect(bx, H - 36 - bh, 38, bh);
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-4">
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
          <Sparkles className="w-4 h-4" />
          <span>Đặc quyền Giải Nhất Cuộc Thi 2027 · Đã bắn: {launchedCount} quả</span>
        </div>

        <button
          type="button"
          onClick={() => {
            launchAt(110, 110, false);
            setTimeout(() => launchAt(220, 90, true), 180);
            setTimeout(() => launchAt(330, 115, false), 360);
          }}
          className="cartoon-btn-primary rounded-xl px-4 py-1.5 text-xs font-bold cursor-pointer"
        >
          Bắn loạt pháo hoa 2027
        </button>
      </div>

      <div className="w-full rounded-[2rem] overflow-hidden border-4 border-amber-400/70 shadow-xl bg-slate-950">
        <canvas
          ref={canvasRef}
          width={440}
          height={340}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 440;
            const y = ((e.clientY - rect.top) / rect.height) * 340;
            launchAt(x, y, Math.random() < 0.35);
          }}
          className="w-full h-auto block cursor-pointer touch-none"
        />
      </div>

      <p className="text-xs text-[var(--text-muted)] text-center">
        Chạm vào bất kỳ điểm nào trên bầu trời đêm để phóng pháo hoa Chào Năm Mới 2027!
      </p>
    </div>
  );
};
