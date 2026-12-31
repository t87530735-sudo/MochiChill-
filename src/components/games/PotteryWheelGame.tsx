import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Flame, RotateCcw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

interface TargetShape {
  id: 'vase' | 'cup' | 'pot' | 'bowl';
  label: string;
  radii: number[]; // 18 slices from top to bottom
}

interface GlazePreset {
  id: 'raw' | 'celadon' | 'blush' | 'cream' | 'battrang';
  label: string;
  dark: string;
  mid: string;
  light: string;
  rim: string;
}

const SLICE_COUNT = 18;

const TARGET_SHAPES: TargetShape[] = [
  {
    id: 'vase',
    label: 'Bình Hoa Cổ Thon',
    radii: [34, 30, 32, 42, 60, 76, 86, 88, 84, 76, 66, 56, 50, 48, 52, 58, 60, 56],
  },
  {
    id: 'cup',
    label: 'Tách Trà Gốm',
    radii: [64, 62, 60, 58, 58, 60, 62, 64, 66, 66, 64, 62, 58, 54, 50, 46, 44, 42],
  },
  {
    id: 'pot',
    label: 'Chậu Sen Đá',
    radii: [78, 80, 78, 76, 74, 72, 70, 68, 66, 64, 62, 60, 58, 56, 54, 52, 52, 54],
  },
  {
    id: 'bowl',
    label: 'Bát Mochi Tròn',
    radii: [92, 90, 88, 84, 80, 76, 72, 68, 64, 60, 56, 52, 48, 44, 42, 40, 42, 44],
  },
];

const GLAZES: GlazePreset[] = [
  {id: 'raw', label: 'Đất Sét Mộc', dark: '#6E4735', mid: '#A86D52', light: '#D19A7C', rim: '#8E5840'},
  {id: 'celadon', label: 'Men Ngọc Celadon', dark: '#4A6E61', mid: '#7FA99B', light: '#CBE0D6', rim: '#618B7D'},
  {id: 'blush', label: 'Hồng Đào Pastel', dark: '#996069', mid: '#E3A4AE', light: '#FCE2E6', rim: '#C2808A'},
  {id: 'cream', label: 'Gốm Kem Sữa', dark: '#998977', mid: '#DFD2C0', light: '#FAF4EC', rim: '#BBA995'},
  {id: 'battrang', label: 'Lam Bát Tràng', dark: '#1E3A5F', mid: '#3B6EA5', light: '#BFD7ED', rim: '#2A5282'},
];

export const PotteryWheelGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [targetIdx, setTargetIdx] = useState(0);
  const [glazeId, setGlazeId] = useState<GlazePreset['id']>('raw');
  const [fired, setFired] = useState(false);
  const [matchPct, setMatchPct] = useState(0);

  const radiiRef = useRef<number[]>(Array(SLICE_COUNT).fill(68));
  const targetRef = useRef<TargetShape>(TARGET_SHAPES[0]);
  const glazeRef = useRef<GlazePreset>(GLAZES[0]);
  const firedRef = useRef(false);
  const pointerRef = useRef({down: false, x: 0, y: 0});
  const lastSoundRef = useRef(0);
  const wonRef = useRef(false);

  const computeMatch = useCallback(() => {
    const cur = radiiRef.current;
    const tgt = targetRef.current.radii;
    let totalErr = 0;
    for (let i = 0; i < SLICE_COUNT; i++) {
      totalErr += Math.abs(cur[i] - tgt[i]);
    }
    const avgErr = totalErr / SLICE_COUNT;
    const pct = Math.max(0, Math.min(100, Math.round(100 - avgErr * 2.1)));
    setMatchPct(pct);
    if (pct >= 88 && !wonRef.current) {
      wonRef.current = true;
      soundEngine.playCelebrate();
      reportGameWin('pottery-wheel', 0);
    }
  }, []);

  useEffect(() => {
    targetRef.current = TARGET_SHAPES[targetIdx];
    wonRef.current = false;
    computeMatch();
  }, [targetIdx, computeMatch]);

  useEffect(() => {
    glazeRef.current = GLAZES.find((g) => g.id === glazeId) ?? GLAZES[0];
  }, [glazeId]);

  useEffect(() => {
    firedRef.current = fired;
  }, [fired]);

  const resetClay = () => {
    radiiRef.current = Array(SLICE_COUNT).fill(68);
    setFired(false);
    firedRef.current = false;
    wonRef.current = false;
    setGlazeId('raw');
    computeMatch();
    soundEngine.playUiTap(1.0);
  };

  const fireKiln = () => {
    setFired(true);
    firedRef.current = true;
    soundEngine.playCelebrate();
    soundEngine.vibrate([12, 24, 12]);
    reportGameProgress('pottery-wheel', 3);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 440;
    const H = 390;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = W / 2;
    const topY = 76;
    const botY = 304;
    const sliceH = (botY - topY) / (SLICE_COUNT - 1);

    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;
      const glaze = glazeRef.current;
      const isFired = firedRef.current;
      const radii = radiiRef.current;
      const tgt = targetRef.current.radii;

      // Warm ceramic studio backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, isFired ? '#3D2B24' : '#F3EDE4');
      bg.addColorStop(0.7, isFired ? '#543528' : '#E7DCCB');
      bg.addColorStop(1, isFired ? '#2D1F19' : '#D5C6B2');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Soft warm kiln halo when fired
      if (isFired) {
        const halo = ctx.createRadialGradient(cx, (topY + botY) / 2, 20, cx, (topY + botY) / 2, 180);
        halo.addColorStop(0, 'rgba(255, 196, 120, 0.35)');
        halo.addColorStop(1, 'rgba(255, 196, 120, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, H);
      }

      // Electric potter's wheel splash pan
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(cx, botY + 26, 148, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spinning aluminum wheel head
      const wheelGrad = ctx.createLinearGradient(cx - 122, botY, cx + 122, botY);
      wheelGrad.addColorStop(0, '#94A3B8');
      wheelGrad.addColorStop(0.5, '#E2E8F0');
      wheelGrad.addColorStop(1, '#64748B');
      ctx.fillStyle = wheelGrad;
      ctx.beginPath();
      ctx.ellipse(cx, botY + 8, 122, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dashed target silhouette guide
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = isFired ? 'rgba(255,255,255,0.2)' : 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < SLICE_COUNT; i++) {
        const y = topY + i * sliceH;
        const x = cx - tgt[i];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < SLICE_COUNT; i++) {
        const y = topY + i * sliceH;
        const x = cx + tgt[i];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Sculpted clay vessel with horizontal 3D cylindrical lighting
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - radii[0], topY);
      for (let i = 1; i < SLICE_COUNT; i++) {
        const y = topY + i * sliceH;
        const prevY = y - sliceH;
        const midY = (prevY + y) / 2;
        ctx.quadraticCurveTo(cx - radii[i - 1], prevY, cx - (radii[i - 1] + radii[i]) / 2, midY);
      }
      ctx.lineTo(cx - radii[SLICE_COUNT - 1], botY);
      ctx.quadraticCurveTo(cx, botY + 18, cx + radii[SLICE_COUNT - 1], botY);
      for (let i = SLICE_COUNT - 2; i >= 0; i--) {
        const y = topY + i * sliceH;
        const nextY = y + sliceH;
        const midY = (nextY + y) / 2;
        ctx.quadraticCurveTo(cx + radii[i + 1], nextY, cx + (radii[i + 1] + radii[i]) / 2, midY);
      }
      ctx.closePath();

      const clayGrad = ctx.createLinearGradient(cx - 95, 0, cx + 95, 0);
      clayGrad.addColorStop(0, glaze.dark);
      clayGrad.addColorStop(0.28, glaze.mid);
      clayGrad.addColorStop(0.52, glaze.light);
      clayGrad.addColorStop(0.76, glaze.mid);
      clayGrad.addColorStop(1, glaze.dark);
      ctx.fillStyle = clayGrad;
      ctx.fill();

      // Clip interior for spinning wheel throw-rings & glossy highlight
      ctx.clip();
      const scroll = isFired ? 0 : (frame * 1.4) % 14;
      ctx.strokeStyle = isFired ? 'rgba(255,255,255,0.08)' : 'rgba(50, 28, 18, 0.14)';
      ctx.lineWidth = 1.6;
      for (let y = topY - 14; y < botY + 18; y += 14) {
        const yy = y + scroll;
        ctx.beginPath();
        ctx.moveTo(cx - 110, yy);
        ctx.quadraticCurveTo(cx, yy + 9, cx + 110, yy);
        ctx.stroke();
      }

      // Vertical lacquer reflection when glazed/fired
      if (glaze.id !== 'raw' || isFired) {
        const shine = ctx.createLinearGradient(cx - 42, 0, cx - 12, 0);
        shine.addColorStop(0, 'rgba(255,255,255,0)');
        shine.addColorStop(0.5, isFired ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.22)');
        shine.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = shine;
        ctx.fillRect(cx - 48, topY, 40, botY - topY);
      }

      ctx.restore();

      // Vessel opening lip ellipse
      ctx.fillStyle = glaze.rim;
      ctx.beginPath();
      ctx.ellipse(cx, topY, radii[0], 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = glaze.dark;
      ctx.beginPath();
      ctx.ellipse(cx, topY + 1, Math.max(8, radii[0] - 8), 7, 0, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const sculptAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (firedRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 440;
    const y = ((e.clientY - rect.top) / rect.height) * 390;

    const topY = 76;
    const botY = 304;
    const sliceH = (botY - topY) / (SLICE_COUNT - 1);
    const idx = Math.round((y - topY) / sliceH);
    if (idx < 0 || idx >= SLICE_COUNT) return;

    const targetR = Math.max(22, Math.min(108, Math.abs(x - 220)));
    const cur = radiiRef.current;
    for (let i = Math.max(0, idx - 2); i <= Math.min(SLICE_COUNT - 1, idx + 2); i++) {
      const weight = 1 - Math.abs(i - idx) * 0.32;
      cur[i] = cur[i] + (targetR - cur[i]) * weight * 0.36;
    }

    const now = performance.now();
    if (now - lastSoundRef.current > 80) {
      soundEngine.playClayWheel(0.6);
      lastSoundRef.current = now;
      reportGameProgress('pottery-wheel', 1);
    }
    computeMatch();
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-2xl select-none">
      {/* Chọn khuôn bình */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {TARGET_SHAPES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setTargetIdx(idx);
              soundEngine.playUiTap(1.0);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition whitespace-nowrap ${
              targetIdx === idx
                ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] border-transparent'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-cartoon)] hover:text-[var(--text-primary)]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Bàn xoay gốm Canvas */}
      <div className="relative w-full max-w-[440px] rounded-3xl overflow-hidden border border-[var(--border-cartoon)] shadow-lg bg-[#E7DCCB]">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            pointerRef.current.down = true;
            sculptAt(e);
          }}
          onPointerMove={(e) => {
            if (pointerRef.current.down) sculptAt(e);
          }}
          onPointerUp={() => {
            pointerRef.current.down = false;
          }}
          onPointerCancel={() => {
            pointerRef.current.down = false;
          }}
          onPointerLeave={() => {
            pointerRef.current.down = false;
          }}
          className="w-full aspect-[440/390] touch-none cursor-ew-resize block"
        />
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-xs font-semibold">
          <span className="px-3 py-1 rounded-full bg-white/85 text-slate-800 backdrop-blur-sm tabular-nums">
            Độ khớp dáng: {matchPct}%
          </span>
          <span className="px-3 py-1 rounded-full bg-white/85 text-slate-800 backdrop-blur-sm">
            {fired ? 'Đã nung bóng' : 'Kéo 2 bên thành để nặn'}
          </span>
        </div>
      </div>

      {/* Chọn men sứ Bát Tràng */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {GLAZES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              setGlazeId(g.id);
              soundEngine.playUiTap(1.05);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition whitespace-nowrap ${
              glazeId === g.id
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <span style={{backgroundColor: g.mid}} className="w-3 h-3 rounded-full border border-black/15" />
            <span>{g.label}</span>
          </button>
        ))}
      </div>

      {/* Thao tác nung & làm mới */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={fireKiln}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer"
        >
          <Flame className="w-4 h-4" />
          <span>{fired ? 'Đã nung trong lò' : 'Nung gốm bóng'}</span>
        </button>

        <button
          type="button"
          onClick={resetClay}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:opacity-85 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Nặn cục đất mới</span>
        </button>
      </div>
    </div>
  );
};
