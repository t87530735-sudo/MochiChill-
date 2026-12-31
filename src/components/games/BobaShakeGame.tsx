import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Droplets, RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

interface BobaPearl {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface IceCube {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  va: number;
}

export const BobaShakeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bobaCount, setBobaCount] = useState(0);
  const [iceCount, setIceCount] = useState(0);
  const [milkPct, setMilkPct] = useState(0);
  const [syrupLevel, setSyrupLevel] = useState(0);
  const [sips, setSips] = useState(0);
  const [shaking, setShaking] = useState(false);

  const bobasRef = useRef<BobaPearl[]>([]);
  const icesRef = useRef<IceCube[]>([]);
  const milkRef = useRef(0);
  const syrupRef = useRef(0);
  const shakeOffsetRef = useRef({x: 0, rot: 0, energy: 0});
  const mixFactorRef = useRef(0);
  const strawBobaRef = useRef<{y: number; active: boolean}>({y: 350, active: false});
  const lastClinkRef = useRef(0);

  const addBoba = useCallback(() => {
    const startX = 210 + (Math.random() - 0.5) * 80;
    for (let i = 0; i < 6; i++) {
      if (bobasRef.current.length >= 42) break;
      bobasRef.current.push({
        x: startX + (Math.random() - 0.5) * 34,
        y: 80 - i * 16,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.5 + Math.random() * 1.5,
        r: 9 + Math.random() * 1.5,
      });
    }
    setBobaCount(bobasRef.current.length);
    soundEngine.playPop(3, false);
    reportGameProgress('boba-shake', 1);
  }, []);

  const addIce = useCallback(() => {
    for (let i = 0; i < 2; i++) {
      if (icesRef.current.length >= 8) break;
      icesRef.current.push({
        x: 210 + (Math.random() - 0.5) * 70,
        y: 62 - i * 28,
        vx: (Math.random() - 0.5) * 1.2,
        vy: 1.2,
        size: 28 + Math.random() * 5,
        angle: (Math.random() - 0.5) * 0.6,
        va: (Math.random() - 0.5) * 0.04,
      });
    }
    setIceCount(icesRef.current.length);
    soundEngine.playIceClink(0.85);
    reportGameProgress('boba-shake', 1);
  }, []);

  const drizzleSyrup = useCallback(() => {
    syrupRef.current = Math.min(1, syrupRef.current + 0.35);
    setSyrupLevel(Math.round(syrupRef.current * 100));
    soundEngine.playSquish(true, 'slime');
    reportGameProgress('boba-shake', 1);
  }, []);

  const pourMilk = useCallback(() => {
    milkRef.current = Math.min(1, milkRef.current + 0.34);
    setMilkPct(Math.round(milkRef.current * 100));
    soundEngine.playWaterPour();
    reportGameProgress('boba-shake', 1);
  }, []);

  const shakeCup = useCallback(() => {
    shakeOffsetRef.current.energy = 1;
    setShaking(true);
    soundEngine.playIceClink(1.0);
    soundEngine.vibrate([12, 18, 12]);
    for (const b of bobasRef.current) {
      b.vx += (Math.random() - 0.5) * 12;
      b.vy -= 5 + Math.random() * 8;
    }
    for (const ice of icesRef.current) {
      ice.vx += (Math.random() - 0.5) * 8;
      ice.vy -= 3 + Math.random() * 5;
      ice.va += (Math.random() - 0.5) * 0.25;
    }
    mixFactorRef.current = Math.min(1, mixFactorRef.current + 0.45);
    reportGameProgress('boba-shake', 2);
    setTimeout(() => setShaking(false), 600);
  }, []);

  const takeSip = useCallback(() => {
    if (milkRef.current <= 0.05) return;
    milkRef.current = Math.max(0, milkRef.current - 0.16);
    setMilkPct(Math.round(milkRef.current * 100));
    if (bobasRef.current.length > 0) {
      bobasRef.current.pop();
      setBobaCount(bobasRef.current.length);
      strawBobaRef.current = {y: 340, active: true};
    }
    soundEngine.playDrinkSip();
    soundEngine.vibrate(14);
    setSips((prev) => {
      const next = prev + 1;
      reportGameProgress('boba-shake', 1);
      if (milkRef.current <= 0.05) {
        soundEngine.playCelebrate();
        reportGameWin('boba-shake', 0);
      }
      return next;
    });
  }, []);

  const resetCup = useCallback(() => {
    bobasRef.current = [];
    icesRef.current = [];
    milkRef.current = 0;
    syrupRef.current = 0;
    mixFactorRef.current = 0;
    setBobaCount(0);
    setIceCount(0);
    setMilkPct(0);
    setSyrupLevel(0);
    setSips(0);
    soundEngine.playUiTap(1.0);
  }, []);

  useEffect(() => {
    // Seed a cute starter layer so the cup feels immediately alive
    addBoba();
    pourMilk();
    drizzleSyrup();
    addIce();
  }, [addBoba, addIce, drizzleSyrup, pourMilk]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 420;
    const H = 420;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cupTopY = 104;
    const cupBotY = 368;
    const topHalfW = 92;
    const botHalfW = 68;
    const cx = W / 2;

    const halfWidthAtY = (y: number) => {
      const t = Math.max(0, Math.min(1, (y - cupTopY) / (cupBotY - cupTopY)));
      return topHalfW + (botHalfW - topHalfW) * t;
    };

    const drawCupPath = (context: CanvasRenderingContext2D) => {
      context.beginPath();
      context.moveTo(cx - topHalfW, cupTopY);
      context.lineTo(cx - botHalfW, cupBotY - 12);
      context.quadraticCurveTo(cx - botHalfW, cupBotY, cx - botHalfW + 14, cupBotY);
      context.lineTo(cx + botHalfW - 14, cupBotY);
      context.quadraticCurveTo(cx + botHalfW, cupBotY, cx + botHalfW, cupBotY - 12);
      context.lineTo(cx + topHalfW, cupTopY);
      context.closePath();
    };

    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;

      // Cafe studio marble background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#FDF8F2');
      bg.addColorStop(0.75, '#EFE6D9');
      bg.addColorStop(1, '#DFD2C0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Soft table horizon
      ctx.fillStyle = '#E5D8C5';
      ctx.fillRect(0, cupBotY - 16, W, H - (cupBotY - 16));
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(0, cupBotY - 16, W, 2);

      // Shake decay
      const sh = shakeOffsetRef.current;
      sh.energy *= 0.9;
      sh.x = Math.sin(frame * 0.9) * sh.energy * 16;
      sh.rot = Math.sin(frame * 0.9) * sh.energy * 0.08;

      ctx.save();
      ctx.translate(cx + sh.x, cupBotY);
      ctx.rotate(sh.rot);
      ctx.translate(-cx, -cupBotY);

      // Contact shadow
      ctx.fillStyle = 'rgba(80, 56, 36, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cupBotY + 6, botHalfW + 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wide pastel straw behind glass front
      ctx.save();
      ctx.translate(cx + 22, cupTopY - 68);
      ctx.rotate(0.11);
      const strawGrad = ctx.createLinearGradient(-10, 0, 10, 0);
      strawGrad.addColorStop(0, '#1D1C22');
      strawGrad.addColorStop(0.35, '#4A4652');
      strawGrad.addColorStop(1, '#1A191F');
      ctx.fillStyle = strawGrad;
      ctx.beginPath();
      ctx.roundRect(-9, 0, 18, 326, 4);
      ctx.fill();
      if (strawBobaRef.current.active) {
        strawBobaRef.current.y -= 14;
        ctx.fillStyle = '#0D0A09';
        ctx.beginPath();
        ctx.arc(0, strawBobaRef.current.y - 40, 7, 0, Math.PI * 2);
        ctx.fill();
        if (strawBobaRef.current.y < 10) strawBobaRef.current.active = false;
      }
      ctx.restore();

      // Physics update for pearls & ice
      const liqLevel = milkRef.current;
      const liqSurfaceY = cupBotY - liqLevel * (cupBotY - cupTopY - 22);
      const bobas = bobasRef.current;
      const ices = icesRef.current;

      for (const b of bobas) {
        b.vy += 0.42;
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.985;
        b.vy *= 0.985;

        const hw = halfWidthAtY(b.y) - b.r - 4;
        if (b.x < cx - hw) {
          b.x = cx - hw;
          b.vx = Math.abs(b.vx) * 0.55;
        } else if (b.x > cx + hw) {
          b.x = cx + hw;
          b.vx = -Math.abs(b.vx) * 0.55;
        }
        if (b.y > cupBotY - b.r - 4) {
          b.y = cupBotY - b.r - 4;
          b.vy = -Math.abs(b.vy) * 0.25;
          b.vx *= 0.85;
        }
      }
      // Simple boba-to-boba separation
      for (let i = 0; i < bobas.length; i++) {
        for (let j = i + 1; j < bobas.length; j++) {
          const a = bobas[i];
          const b = bobas[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          const minD = a.r + b.r;
          if (d > 0.01 && d < minD) {
            const nx = dx / d;
            const ny = dy / d;
            const ov = (minD - d) * 0.5;
            a.x -= nx * ov;
            a.y -= ny * ov;
            b.x += nx * ov;
            b.y += ny * ov;
            a.vx -= nx * 0.08;
            b.vx += nx * 0.08;
          }
        }
      }

      for (const ice of ices) {
        const inLiquid = liqLevel > 0.1 && ice.y > liqSurfaceY;
        ice.vy += inLiquid ? -0.18 : 0.36;
        ice.x += ice.vx;
        ice.y += ice.vy;
        ice.angle += ice.va;
        ice.vx *= inLiquid ? 0.92 : 0.985;
        ice.vy *= inLiquid ? 0.88 : 0.985;
        ice.va *= 0.94;

        const hw = halfWidthAtY(ice.y) - ice.size * 0.58;
        if (ice.x < cx - hw) {
          ice.x = cx - hw;
          if (Math.abs(ice.vx) > 2 && performance.now() - lastClinkRef.current > 180) {
            soundEngine.playIceClink(0.45);
            lastClinkRef.current = performance.now();
          }
          ice.vx = Math.abs(ice.vx) * 0.5;
        } else if (ice.x > cx + hw) {
          ice.x = cx + hw;
          ice.vx = -Math.abs(ice.vx) * 0.5;
        }
        if (ice.y > cupBotY - ice.size * 0.6) {
          ice.y = cupBotY - ice.size * 0.6;
          ice.vy = -Math.abs(ice.vy) * 0.3;
        }
        if (inLiquid && ice.y < liqSurfaceY + 8) {
          ice.vy += 0.24;
        }
      }

      // Clip interior of clear glass
      ctx.save();
      drawCupPath(ctx);
      ctx.clip();

      // Liquid milk/tea layer
      if (liqLevel > 0.01) {
        const mix = mixFactorRef.current;
        const rTop = Math.round(252 - mix * 28);
        const gTop = Math.round(248 - mix * 54);
        const bTop = Math.round(238 - mix * 84);
        const rBot = Math.round(238 - mix * 52);
        const gBot = Math.round(220 - mix * 88);
        const bBot = Math.round(192 - mix * 116);

        const liqGrad = ctx.createLinearGradient(0, liqSurfaceY, 0, cupBotY);
        liqGrad.addColorStop(0, `rgb(${rTop},${gTop},${bTop})`);
        liqGrad.addColorStop(1, `rgb(${rBot},${gBot},${bBot})`);
        ctx.fillStyle = liqGrad;
        ctx.beginPath();
        ctx.moveTo(cx - topHalfW - 4, liqSurfaceY + Math.sin(frame * 0.08) * 3);
        ctx.quadraticCurveTo(
          cx,
          liqSurfaceY - Math.sin(frame * 0.08) * 4 + sh.x * 0.4,
          cx + topHalfW + 4,
          liqSurfaceY - Math.sin(frame * 0.08) * 3,
        );
        ctx.lineTo(cx + topHalfW + 4, cupBotY + 4);
        ctx.lineTo(cx - topHalfW - 4, cupBotY + 4);
        ctx.closePath();
        ctx.fill();

        // Creamy meniscus highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - topHalfW, liqSurfaceY + Math.sin(frame * 0.08) * 3);
        ctx.quadraticCurveTo(cx, liqSurfaceY + sh.x * 0.4, cx + topHalfW, liqSurfaceY - Math.sin(frame * 0.08) * 3);
        ctx.stroke();
      }

      // Brown sugar tiger stripes clinging to inner glass walls
      if (syrupRef.current > 0.05) {
        const sAlpha = Math.min(0.82, syrupRef.current * (1 - mixFactorRef.current * 0.45));
        ctx.strokeStyle = `rgba(92, 42, 16, ${sAlpha})`;
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const sx = cx - 64 + i * 25;
          ctx.lineWidth = 8 + (i % 2) * 4;
          ctx.beginPath();
          ctx.moveTo(sx, cupBotY - 12);
          ctx.bezierCurveTo(
            sx + (i % 2 === 0 ? -12 : 12),
            cupBotY - 75,
            sx + (i % 2 === 0 ? 10 : -10),
            cupBotY - 135,
            sx + (i % 2 === 0 ? -6 : 6),
            cupBotY - 185 * syrupRef.current,
          );
          ctx.stroke();
        }
      }

      // Translucent ice cubes
      for (const ice of ices) {
        ctx.save();
        ctx.translate(ice.x, ice.y);
        ctx.rotate(ice.angle);
        const hs = ice.size / 2;
        ctx.fillStyle = 'rgba(232, 247, 255, 0.56)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-hs, -hs, ice.size, ice.size, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.roundRect(-hs + 4, -hs + 4, ice.size * 0.35, ice.size * 0.16, 3);
        ctx.fill();
        ctx.restore();
      }

      // Glossy black tapioca boba pearls
      for (const b of bobas) {
        const bgPearl = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r);
        bgPearl.addColorStop(0, '#5B3420');
        bgPearl.addColorStop(0.55, '#24140D');
        bgPearl.addColorStop(1, '#0F0805');
        ctx.fillStyle = bgPearl;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.34, b.y - b.r * 0.34, b.r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Specular glass reflections on front
      const glLeft = ctx.createLinearGradient(cx - topHalfW, 0, cx - topHalfW + 30, 0);
      glLeft.addColorStop(0, 'rgba(255,255,255,0.55)');
      glLeft.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glLeft;
      ctx.fillRect(cx - topHalfW + 10, cupTopY + 8, 22, cupBotY - cupTopY - 22);

      const glRight = ctx.createLinearGradient(cx + topHalfW - 24, 0, cx + topHalfW, 0);
      glRight.addColorStop(0, 'rgba(255,255,255,0)');
      glRight.addColorStop(1, 'rgba(255,255,255,0.38)');
      ctx.fillStyle = glRight;
      ctx.fillRect(cx + topHalfW - 28, cupTopY + 8, 16, cupBotY - cupTopY - 24);

      ctx.restore();

      // Thick glass rim outline
      drawCupPath(ctx);
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 130, 112, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Top glass ellipse rim
      ctx.beginPath();
      ctx.ellipse(cx, cupTopY, topHalfW, 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-xl select-none">
      <div className="relative w-full max-w-[420px] rounded-3xl overflow-hidden border border-[var(--border-cartoon)] shadow-lg bg-[#EFE6D9]">
        <canvas
          ref={canvasRef}
          onClick={takeSip}
          className={`w-full aspect-square block cursor-pointer transition-transform ${shaking ? 'scale-[1.02]' : ''}`}
          title="Chạm vào ly để hút một ngụm trà sữa"
        />
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-slate-700">
          <span className="px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-sm tabular-nums">
            Trân châu: {bobaCount} · Đá: {iceCount}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-sm tabular-nums">
            Sữa: {milkPct}% · Đã hút: {sips}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full max-w-[440px]">
        <button
          type="button"
          onClick={addBoba}
          className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-soft)] cursor-pointer transition"
        >
          + Thêm trân châu
        </button>
        <button
          type="button"
          onClick={addIce}
          className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-soft)] cursor-pointer transition"
        >
          + Thêm đá viên
        </button>
        <button
          type="button"
          onClick={drizzleSyrup}
          className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-soft)] cursor-pointer transition"
        >
          Rưới đường đen ({syrupLevel}%)
        </button>
        <button
          type="button"
          onClick={pourMilk}
          className="inline-flex items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-soft)] cursor-pointer transition"
        >
          <Droplets className="w-3.5 h-3.5 text-amber-600" />
          <span>Rót sữa tươi</span>
        </button>
        <button
          type="button"
          onClick={shakeCup}
          className="inline-flex items-center justify-center gap-1 rounded-2xl cartoon-btn-primary px-3 py-2.5 text-xs font-semibold cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Lắc đều ly</span>
        </button>
        <button
          type="button"
          onClick={takeSip}
          disabled={milkPct <= 0}
          className="inline-flex items-center justify-center gap-1 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-40 transition"
        >
          <span>Hút 1 ngụm</span>
        </button>
      </div>

      <button
        type="button"
        onClick={resetCup}
        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Làm ly mới</span>
      </button>
    </div>
  );
};
