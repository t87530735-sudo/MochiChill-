import React, {useRef, useEffect, useState, useCallback} from 'react';
import {RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';
import {getCachedTextureImage} from '../../data/textures';

interface LatheTemplate {
  id: string;
  name: string;
  targetRadii: (t: number) => number; // t in 0..1 -> normalized radius 0.25..0.95
}

const TEMPLATES: LatheTemplate[] = [
  {
    id: 'vase',
    name: 'Bình Gốm Cổ',
    targetRadii: (t) => 0.48 + 0.32 * Math.sin(t * Math.PI) - 0.14 * Math.sin(t * Math.PI * 2),
  },
  {
    id: 'chess',
    name: 'Quân Tốt Gỗ',
    targetRadii: (t) => {
      if (t < 0.18) return 0.38;
      if (t < 0.45) return 0.62 - Math.abs(t - 0.31) * 1.1;
      if (t < 0.72) return 0.44 + (t - 0.45) * 0.65;
      return 0.78;
    },
  },
  {
    id: 'goblet',
    name: 'Cúp Gỗ Hoàng Gia',
    targetRadii: (t) => {
      if (t < 0.42) return 0.75 - Math.abs(t - 0.18) * 0.9;
      if (t < 0.72) return 0.28;
      return 0.68;
    },
  },
];

interface ShavingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  alpha: number;
}

const SLICES = 48;

export const WoodworkingGame: React.FC = () => {
  const [templateIdx, setTemplateIdx] = useState(0);
  const [matchPct, setMatchPct] = useState(0);
  const [polished, setPolished] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    radii: new Array<number>(SLICES).fill(0.95),
    chiselX: 0.5, // 0..1
    chiselDepth: 0.95, // 0.15..1.0
    isCarving: false,
    shavings: [] as ShavingParticle[],
    spinPhase: 0,
    lastSoundAt: 0,
    templateIdx: 0,
    wonSent: false,
  });

  const resetWood = useCallback((tIdx: number) => {
    stateRef.current.templateIdx = tIdx;
    stateRef.current.radii = new Array<number>(SLICES).fill(0.95);
    stateRef.current.isCarving = false;
    stateRef.current.shavings = [];
    stateRef.current.wonSent = false;
    setMatchPct(0);
    setPolished(false);
  }, []);

  useEffect(() => {
    resetWood(templateIdx);
  }, [templateIdx, resetWood]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const wallImg = getCachedTextureImage('walnutWood');
    const oakImg = getCachedTextureImage('lightOak');
    const W = 440;
    const H = 320;
    const logLeft = 56;
    const logRight = W - 56;
    const logWidth = logRight - logLeft;
    const cy = 128;
    const maxR = 78;

    const computeAccuracy = () => {
      const s = stateRef.current;
      const tpl = TEMPLATES[s.templateIdx];
      let totalDiff = 0;
      for (let i = 0; i < SLICES; i++) {
        const target = tpl.targetRadii(i / (SLICES - 1));
        totalDiff += Math.abs(s.radii[i] - target);
      }
      const avgDiff = totalDiff / SLICES;
      const score = Math.max(0, Math.min(100, Math.round((1 - avgDiff * 2.2) * 100)));
      setMatchPct(score);
      if (score >= 86 && !s.wonSent) {
        s.wonSent = true;
        soundEngine.playCelebrate();
        reportGameWin('woodworking', 3);
      }
    };

    const tick = () => {
      const s = stateRef.current;
      const tpl = TEMPLATES[s.templateIdx];
      s.spinPhase += 0.25;

      // Carve when pointer down
      if (s.isCarving) {
        const centerSlice = Math.round(s.chiselX * (SLICES - 1));
        let carvedAny = false;
        for (let offset = -2; offset <= 2; offset++) {
          const idx = centerSlice + offset;
          if (idx < 0 || idx >= SLICES) continue;
          const falloff = offset === 0 ? 0 : Math.abs(offset) * 0.04;
          const desired = Math.max(0.22, s.chiselDepth + falloff);
          if (s.radii[idx] > desired) {
            s.radii[idx] = Math.max(desired, s.radii[idx] - 0.032);
            carvedAny = true;
          }
        }
        if (carvedAny) {
          const cxPos = logLeft + s.chiselX * logWidth;
          const cyPos = cy + s.chiselDepth * maxR;
          for (let k = 0; k < 2; k++) {
            s.shavings.push({
              x: cxPos + (Math.random() - 0.5) * 12,
              y: cyPos,
              vx: (Math.random() - 0.5) * 4.5,
              vy: 1.5 + Math.random() * 3.5,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 0.25,
              alpha: 1,
            });
          }
          const now = Date.now();
          if (now - s.lastSoundAt > 75) {
            s.lastSoundAt = now;
            soundEngine.playWoodCarve();
            reportGameProgress('woodworking', 1);
            computeAccuracy();
          }
        }
      }

      // Update wood shavings
      for (const sh of s.shavings) {
        sh.x += sh.vx;
        sh.y += sh.vy;
        sh.vy += 0.16;
        sh.rot += sh.vrot;
        sh.alpha -= 0.022;
      }
      s.shavings = s.shavings.filter((sh) => sh.alpha > 0.03);

      // Photorealistic dark walnut workshop wall with warm directional studio lamp
      if (wallImg.complete && wallImg.naturalWidth > 0) {
        ctx.drawImage(wallImg, 0, 0, W, H);
        ctx.fillStyle = 'rgba(20, 12, 8, 0.42)';
        ctx.fillRect(0, 0, W, H);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#3B2314');
        bg.addColorStop(1, '#1C110A');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
      }
      const lamp = ctx.createRadialGradient(W * 0.5, cy - 28, 22, W * 0.5, cy, 290);
      lamp.addColorStop(0, 'rgba(254, 243, 199, 0.28)');
      lamp.addColorStop(0.55, 'rgba(180, 83, 9, 0.08)');
      lamp.addColorStop(1, 'rgba(0, 0, 0, 0.56)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, W, H);

      // Machined brushed-steel lathe chucks left & right
      const drawChuck = (cxLeft: number, w: number) => {
        const mg = ctx.createLinearGradient(cxLeft, cy - 22, cxLeft, cy + 22);
        mg.addColorStop(0, '#475569');
        mg.addColorStop(0.28, '#E2E8F0');
        mg.addColorStop(0.52, '#94A3B8');
        mg.addColorStop(0.8, '#334155');
        mg.addColorStop(1, '#1E293B');
        ctx.fillStyle = mg;
        ctx.fillRect(cxLeft, cy - 19, w, 38);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(cxLeft + (cxLeft < 100 ? w - 6 : 0), cy - 24, 6, 48);
      };
      drawChuck(12, 44);
      drawChuck(W - 56, 44);

      // Drop shadow cast below spinning wood log
      const logShadow = ctx.createRadialGradient(W / 2, cy + maxR + 18, 12, W / 2, cy + maxR + 18, 175);
      logShadow.addColorStop(0, 'rgba(0,0,0,0.45)');
      logShadow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = logShadow;
      ctx.fillRect(36, cy + maxR - 10, W - 72, 56);

      // Draw each spinning carved wood slice with real oak grain overlay
      const sliceW = logWidth / SLICES + 1;
      for (let i = 0; i < SLICES; i++) {
        const rPx = s.radii[i] * maxR;
        const x = logLeft + (i / SLICES) * logWidth;
        const isBark = s.radii[i] > 0.91;

        if (!isBark && oakImg.complete && oakImg.naturalWidth > 0) {
          const srcX = ((i * 11) % Math.max(1, oakImg.naturalWidth - 16));
          const srcY = Math.floor(((s.spinPhase * 24) % Math.max(1, oakImg.naturalHeight - 180)));
          ctx.drawImage(oakImg, srcX, srcY, 16, Math.min(180, oakImg.naturalHeight - srcY), x, cy - rPx, sliceW, rPx * 2);
        }

        const woodGrad = ctx.createLinearGradient(x, cy - rPx, x, cy + rPx);
        if (isBark) {
          woodGrad.addColorStop(0, 'rgba(58,34,18,0.96)');
          woodGrad.addColorStop(0.32, 'rgba(128,82,42,0.96)');
          woodGrad.addColorStop(0.55, 'rgba(92,56,28,0.96)');
          woodGrad.addColorStop(1, 'rgba(34,19,9,0.98)');
        } else {
          const highlight = Math.sin(s.spinPhase + i * 0.25) * 0.05;
          woodGrad.addColorStop(0, 'rgba(69,26,3,0.72)');
          woodGrad.addColorStop(0.28 + highlight, 'rgba(255,251,235,0.44)');
          woodGrad.addColorStop(0.42, 'rgba(217,119,6,0.16)');
          woodGrad.addColorStop(0.75, 'rgba(120,53,15,0.48)');
          woodGrad.addColorStop(1, 'rgba(28,15,5,0.82)');
        }
        ctx.fillStyle = woodGrad;
        ctx.fillRect(x, cy - rPx, sliceW, rPx * 2);

        if (isBark && i % 2 === 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.34)';
          ctx.fillRect(x, cy - rPx + ((i * 17 + Math.floor(s.spinPhase * 8)) % (rPx * 1.4)), sliceW * 0.72, 6);
        }
      }

      // Draw dashed target silhouette guide
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i < SLICES; i++) {
          const x = logLeft + (i / (SLICES - 1)) * logWidth;
          const y = cy + sign * tpl.targetRadii(i / (SLICES - 1)) * maxR;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Draw shavings
      for (const sh of s.shavings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sh.alpha);
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rot);
        const sg = ctx.createLinearGradient(-6, 0, 6, 0);
        sg.addColorStop(0, '#D97706');
        sg.addColorStop(0.5, '#FEF3C7');
        sg.addColorStop(1, '#B45309');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.roundRect(-6, -2, 12, 4.5, 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw realistic brushed steel chisel with brass ferrule & turned hardwood handle
      const toolX = logLeft + s.chiselX * logWidth;
      const toolTopY = s.isCarving ? cy + s.chiselDepth * maxR - 4 : cy + maxR + 10;
      ctx.save();
      // Tool shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(toolX - 4, toolTopY + 4, 15, 96);
      // Steel blade
      const bladeG = ctx.createLinearGradient(toolX - 7, 0, toolX + 7, 0);
      bladeG.addColorStop(0, '#64748B');
      bladeG.addColorStop(0.35, '#F8FAFC');
      bladeG.addColorStop(0.7, '#94A3B8');
      bladeG.addColorStop(1, '#334155');
      ctx.fillStyle = bladeG;
      ctx.fillRect(toolX - 7, toolTopY, 14, 34);
      // Brass ferrule collar
      const brassG = ctx.createLinearGradient(toolX - 9, 0, toolX + 9, 0);
      brassG.addColorStop(0, '#78350F');
      brassG.addColorStop(0.4, '#FDE047');
      brassG.addColorStop(1, '#92400E');
      ctx.fillStyle = brassG;
      ctx.fillRect(toolX - 9, toolTopY + 32, 18, 9);
      // Turned wooden handle
      const handleG = ctx.createLinearGradient(toolX - 12, 0, toolX + 12, 0);
      handleG.addColorStop(0, '#451A03');
      handleG.addColorStop(0.35, '#D97706');
      handleG.addColorStop(0.7, '#92400E');
      handleG.addColorStop(1, '#2B1103');
      ctx.fillStyle = handleG;
      ctx.beginPath();
      ctx.roundRect(toolX - 11.5, toolTopY + 41, 23, 62, 10);
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updateChiselFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;

    const xInLog = Math.max(0, Math.min(1, (normX * 440 - 56) / (440 - 112)));
    const distFromCenter = Math.abs(normY * 320 - 128);
    const depthNorm = Math.max(0.22, Math.min(0.95, distFromCenter / 78));

    stateRef.current.chiselX = xInLog;
    stateRef.current.chiselDepth = depthNorm;
  };

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-4">
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {TEMPLATES.map((tpl, idx) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setTemplateIdx(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                idx === templateIdx
                  ? 'bg-[var(--accent-primary)] text-white border-transparent'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-primary)]'
              }`}
            >
              {tpl.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-secondary)] tabular-nums">
            Khớp mẫu: {matchPct}%
          </span>
          <button
            type="button"
            onClick={() => resetWood(templateIdx)}
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khúc gỗ mới</span>
          </button>
        </div>
      </div>

      <div className="w-full rounded-[2rem] overflow-hidden border-4 border-purple-900/60 shadow-lg">
        <canvas
          ref={canvasRef}
          width={440}
          height={320}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            updateChiselFromPointer(e);
            stateRef.current.isCarving = true;
          }}
          onPointerMove={(e) => {
            updateChiselFromPointer(e);
          }}
          onPointerUp={() => {
            stateRef.current.isCarving = false;
          }}
          onPointerCancel={() => {
            stateRef.current.isCarving = false;
          }}
          className="w-full h-auto block cursor-crosshair touch-none"
        />
      </div>

      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)]">
          Giữ và di chuyển mũi đục dọc theo đường nét đứt màu vàng để tiện ra hình dáng mẫu.
        </p>

        <button
          type="button"
          onClick={(e) => {
            setPolished(true);
            soundEngine.playCelebrate();
            reportGameWin('woodworking', 2, e.clientX, e.clientY);
          }}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{polished ? 'Đã đánh bóng gỗ!' : 'Đánh bóng hoàn tất'}</span>
        </button>
      </div>
    </div>
  );
};
