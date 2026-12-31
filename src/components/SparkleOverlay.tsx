import React, {useEffect, useRef} from 'react';
import {
  emitButtonSparkles,
  emitHoverSparkles,
  ParticleBurstEvent,
  subscribeParticles,
} from '../utils/particles';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  rot: number;
  vRot: number;
  shape: 'star' | 'dot' | 'ribbon';
}

const MAX_PARTICLES = 84;

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.36;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export const SparkleOverlay: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const syncSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };

    syncSize();
    window.addEventListener('resize', syncSize);

    const runLoop = () => {
      const list = particlesRef.current;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.985;
        p.rot += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.shape === 'star') {
          drawFourPointStar(ctx, p.size);
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size * 0.7, -p.size * 0.28, p.size * 1.4, p.size * 0.56);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (list.length > 0) {
        rafRef.current = requestAnimationFrame(runLoop);
      } else {
        rafRef.current = null;
      }
    };

    const ensureLoop = () => {
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(runLoop);
      }
    };

    const spawnFromEvent = (ev: ParticleBurstEvent) => {
      const colors = ev.colors && ev.colors.length > 0 ? ev.colors : ['#38BDF8', '#FBBF24', '#F472B6'];
      const list = particlesRef.current;

      if (ev.kind === 'victory') {
        // Pháo sao & hạt lấp lánh mừng chiến thắng
        const count = 46;
        for (let i = 0; i < count; i++) {
          if (list.length >= MAX_PARTICLES) list.shift();
          const angle = -Math.PI + Math.random() * Math.PI * 2;
          const speed = 2.5 + Math.random() * 6.5;
          list.push({
            x: ev.x + (Math.random() - 0.5) * 40,
            y: ev.y + (Math.random() - 0.5) * 24,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 2.4,
            size: 5 + Math.random() * 6,
            color: colors[i % colors.length],
            alpha: 1,
            decay: 0.015 + Math.random() * 0.012,
            gravity: 0.14,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.22,
            shape: i % 3 === 0 ? 'ribbon' : i % 2 === 0 ? 'star' : 'dot',
          });
        }
      } else {
        const count = ev.kind === 'hover' ? 5 : 14;
        const hw = (ev.width || 110) * 0.48;
        const hh = (ev.height || 38) * 0.45;
        for (let i = 0; i < count; i++) {
          if (list.length >= MAX_PARTICLES) list.shift();
          // Phát hạt xung quanh viền nút bấm chính
          const edgeAngle = Math.random() * Math.PI * 2;
          const sx = ev.x + Math.cos(edgeAngle) * hw * (0.65 + Math.random() * 0.45);
          const sy = ev.y + Math.sin(edgeAngle) * hh * (0.65 + Math.random() * 0.45);
          list.push({
            x: sx,
            y: sy,
            vx: Math.cos(edgeAngle) * (ev.kind === 'hover' ? 0.9 : 2.1) + (Math.random() - 0.5) * 0.8,
            vy: Math.sin(edgeAngle) * (ev.kind === 'hover' ? 0.9 : 2.0) - 0.8,
            size: ev.kind === 'hover' ? 4 + Math.random() * 3 : 5 + Math.random() * 4.5,
            color: colors[Math.floor(Math.random() * colors.length)],
            alpha: 0.95,
            decay: ev.kind === 'hover' ? 0.035 : 0.025,
            gravity: 0.04,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.15,
            shape: i % 2 === 0 ? 'star' : 'dot',
          });
        }
      }

      ensureLoop();
    };

    const unsub = subscribeParticles(spawnFromEvent);

    // Tự động gắn hiệu ứng hạt xung quanh mọi nút bấm chính (.cartoon-btn-primary hoặc [data-sparkle])
    let lastHoverTime = 0;
    let lastScrollTime = 0;
    const onScrollMark = () => {
      lastScrollTime = performance.now();
    };
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('.cartoon-btn-primary, [data-sparkle="true"]');
      if (!target) return;
      const rect = target.getBoundingClientRect();
      emitButtonSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width, rect.height);
    };

    const handlePointerOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now();
      if (now - lastScrollTime < 220 || now - lastHoverTime < 180) return;
      const target = (e.target as HTMLElement | null)?.closest('.cartoon-btn-primary');
      if (!target) return;
      lastHoverTime = now;
      const rect = target.getBoundingClientRect();
      emitHoverSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width, rect.height);
    };

    window.addEventListener('scroll', onScrollMark, {passive: true});
    document.addEventListener('click', handleClick, true);
    document.addEventListener('pointerover', handlePointerOver, true);

    return () => {
      unsub();
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('scroll', onScrollMark);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('pointerover', handlePointerOver, true);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
};
