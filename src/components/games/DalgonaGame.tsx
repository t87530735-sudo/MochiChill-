import React, {useState, useRef, useEffect, useCallback} from 'react';
import {RotateCcw, Sparkles, AlertTriangle} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameWin} from '../../utils/gameProgress';

type MoldId = 'circle' | 'triangle' | 'square' | 'heart' | 'star' | 'umbrella';

interface MoldMeta {
  id: MoldId;
  label: string;
  difficulty: string;
  sensitivity: number;
}

const MOLDS: MoldMeta[] = [
  {id: 'circle', label: 'Hình Tròn', difficulty: 'Dễ', sensitivity: 0.85},
  {id: 'triangle', label: 'Tam Giác', difficulty: 'Dễ', sensitivity: 0.9},
  {id: 'square', label: 'Hình Vuông', difficulty: 'Trung bình', sensitivity: 1.05},
  {id: 'heart', label: 'Trái Tim', difficulty: 'Trung bình', sensitivity: 1.1},
  {id: 'star', label: 'Ngôi Sao', difficulty: 'Khó', sensitivity: 1.25},
  {id: 'umbrella', label: 'Cây Dù', difficulty: 'Rất khó', sensitivity: 1.4},
];

const CANVAS_SIZE = 330;
const CX = CANVAS_SIZE / 2;
const CY = CANVAS_SIZE / 2;

function getMoldPoints(mold: MoldId): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const sampleSeg = (x1: number, y1: number, x2: number, y2: number, steps: number) => {
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
    }
  };

  if (mold === 'circle') {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      pts.push([CX + Math.cos(a) * 78, CY + Math.sin(a) * 78]);
    }
  } else if (mold === 'triangle') {
    const p1: [number, number] = [CX, CY - 84];
    const p2: [number, number] = [CX + 78, CY + 62];
    const p3: [number, number] = [CX - 78, CY + 62];
    sampleSeg(...p1, ...p2, 16);
    sampleSeg(...p2, ...p3, 16);
    sampleSeg(...p3, ...p1, 16);
  } else if (mold === 'square') {
    const r = 68;
    sampleSeg(CX - r, CY - r, CX + r, CY - r, 12);
    sampleSeg(CX + r, CY - r, CX + r, CY + r, 12);
    sampleSeg(CX + r, CY + r, CX - r, CY + r, 12);
    sampleSeg(CX - r, CY + r, CX - r, CY - r, 12);
  } else if (mold === 'star') {
    const vertices: Array<[number, number]> = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 86 : 38;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      vertices.push([CX + Math.cos(a) * r, CY + Math.sin(a) * r]);
    }
    for (let i = 0; i < 10; i++) {
      const [x1, y1] = vertices[i];
      const [x2, y2] = vertices[(i + 1) % 10];
      sampleSeg(x1, y1, x2, y2, 6);
    }
  } else if (mold === 'heart') {
    for (let i = 0; i < 50; i++) {
      const t = (i / 50) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([CX + hx * 4.8, CY - 6 + hy * 4.8]);
    }
  } else {
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI + (i / 24) * Math.PI;
      pts.push([CX + Math.cos(a) * 76, CY - 4 + Math.sin(a) * 68]);
    }
    sampleSeg(CX + 76, CY - 4, CX - 76, CY - 4, 14);
    sampleSeg(CX, CY - 4, CX, CY + 72, 10);
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      pts.push([CX - 14 + Math.cos(a) * 14, CY + 72 + Math.sin(a) * 14]);
    }
  }
  return pts;
}

interface Crumb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  rot: number;
}

interface CrackLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const DalgonaGame: React.FC = () => {
  const [mold, setMold] = useState<MoldId>('star');
  // Mặc định bật chế độ Chuẩn (có thể làm vỡ hình kẹo đường và thua)
  const [challengeMode, setChallengeMode] = useState(true);
  const [status, setStatus] = useState<'playing' | 'won' | 'broken'>('playing');
  const [progress, setProgress] = useState(0);
  const [tension, setTension] = useState(0);
  const [needlePos, setNeedlePos] = useState<{x: number; y: number} | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointsRef = useRef<Array<[number, number]>>([]);
  const carvedRef = useRef<boolean[]>([]);
  const crumbsRef = useRef<Crumb[]>([]);
  const cracksRef = useRef<CrackLine[]>([]);
  const shatterPiecesRef = useRef<Crumb[]>([]);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{x: number; y: number} | null>(null);
  const lastScrapeTime = useRef(0);
  const lastCrackTime = useRef(0);
  const tensionRef = useRef(0);
  const statusRef = useRef<'playing' | 'won' | 'broken'>('playing');
  const challengeRef = useRef(challengeMode);

  useEffect(() => {
    challengeRef.current = challengeMode;
  }, [challengeMode]);

  const initMold = useCallback((selectedMold: MoldId) => {
    const pts = getMoldPoints(selectedMold);
    pointsRef.current = pts;
    carvedRef.current = new Array(pts.length).fill(false);
    crumbsRef.current = [];
    cracksRef.current = [];
    shatterPiecesRef.current = [];
    tensionRef.current = 0;
    statusRef.current = 'playing';
    setStatus('playing');
    setProgress(0);
    setTension(0);
  }, []);

  useEffect(() => {
    initMold(mold);
  }, [mold, initMold]);

  useEffect(() => {
    let rafId: number;
    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Đĩa thiếc tròn
      ctx.beginPath();
      ctx.arc(CX, CY, 146, 0, Math.PI * 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#475569';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(CX, CY, 134, 0, Math.PI * 2);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.stroke();

      const curStatus = statusRef.current;

      if (curStatus === 'playing') {
        ctx.beginPath();
        ctx.arc(CX, CY, 122, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(CX - 25, CY - 25, 10, CX, CY, 122);
        grad.addColorStop(0, '#FCD34D');
        grad.addColorStop(1, '#D97706');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#78350F';
        ctx.stroke();

        ctx.fillStyle = 'rgba(146, 64, 14, 0.14)';
        for (let i = 0; i < 24; i++) {
          const rx = CX + Math.cos(i * 2.1) * (28 + (i % 5) * 18);
          const ry = CY + Math.sin(i * 1.7) * (28 + (i % 4) * 20);
          ctx.beginPath();
          ctx.arc(rx, ry, 1.8 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const pts = pointsRef.current;
      const carved = carvedRef.current;
      if (pts.length > 0 && curStatus !== 'broken') {
        if (curStatus === 'won') {
          ctx.save();
          ctx.translate(0, -10);
          ctx.shadowColor = 'rgba(217, 119, 6, 0.45)';
          ctx.shadowBlur = 18;
          if (mold !== 'umbrella') {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.closePath();
            ctx.fillStyle = '#FBBF24';
            ctx.fill();
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#92400E';
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.lineWidth = 11;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#FBBF24';
            ctx.stroke();
          }
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          if (mold !== 'umbrella') ctx.closePath();
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(146, 64, 14, 0.48)';
          ctx.stroke();

          for (let i = 0; i < pts.length; i++) {
            if (carved[i]) {
              ctx.beginPath();
              ctx.arc(pts[i][0], pts[i][1], 5.5, 0, Math.PI * 2);
              ctx.fillStyle = '#FFFBEB';
              ctx.fill();
            }
          }
        }
      }

      // Vết rạn nứt trên kẹo
      if (curStatus === 'playing' && cracksRef.current.length > 0) {
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        cracksRef.current.forEach((cr) => {
          ctx.beginPath();
          ctx.moveTo(cr.x1, cr.y1);
          ctx.lineTo(cr.x2, cr.y2);
          ctx.stroke();
        });
      }

      // Mảnh kẹo vỡ vụn rơi xuống khi thua
      if (curStatus === 'broken') {
        shatterPiecesRef.current.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.34;
          p.rot += 0.09;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-p.size, -p.size * 0.6);
          ctx.lineTo(p.size, -p.size * 0.4);
          ctx.lineTo(0, p.size);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
      }

      // Vụn đường li ti rơi
      crumbsRef.current = crumbsRef.current.filter((c) => c.life > 0);
      crumbsRef.current.forEach((c) => {
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.25;
        c.life -= 0.04;
        ctx.globalAlpha = Math.max(0, c.life);
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (curStatus === 'playing' && !drawingRef.current && tensionRef.current > 0) {
        tensionRef.current = Math.max(0, tensionRef.current - 0.18);
        setTension(Math.round(tensionRef.current));
      }

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [mold]);

  const triggerBreak = () => {
    statusRef.current = 'broken';
    setStatus('broken');
    drawingRef.current = false;
    soundEngine.playSugarShatter();
    soundEngine.playFail();
    soundEngine.vibrate([50, 30, 70]);
    shatterPiecesRef.current = Array.from({length: 18}, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      return {
        x: CX + Math.cos(a) * (12 + Math.random() * 65),
        y: CY + Math.sin(a) * (12 + Math.random() * 65),
        vx: Math.cos(a) * (2.2 + Math.random() * 3.5),
        vy: -3.5 + Math.random() * 2,
        size: 11 + Math.random() * 14,
        life: 1,
        rot: Math.random() * Math.PI,
      };
    });
  };

  const carveAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || statusRef.current !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_SIZE;
    setNeedlePos({x, y});

    const moveDist = lastPosRef.current
      ? Math.hypot(x - lastPosRef.current.x, y - lastPosRef.current.y)
      : 0;
    lastPosRef.current = {x, y};

    const pts = pointsRef.current;
    const carved = carvedRef.current;

    let minDist = Infinity;
    let newlyCarved = 0;

    for (let i = 0; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - x, pts[i][1] - y);
      if (d < minDist) minDist = d;
      if (!carved[i] && d <= 18) {
        carved[i] = true;
        newlyCarved++;
        for (let k = 0; k < 2; k++) {
          crumbsRef.current.push({
            x: pts[i][0],
            y: pts[i][1],
            vx: (Math.random() - 0.5) * 3.5,
            vy: -Math.random() * 2.5,
            size: 2 + Math.random() * 2,
            life: 1,
            rot: 0,
          });
        }
      }
    }

    const moldMeta = MOLDS.find((m) => m.id === mold)!;
    const distFromCenter = Math.hypot(x - CX, y - CY);

    // Chạm lệch ra khỏi rãnh trên mặt kẹo hoặc kéo quá nhanh -> Nứt & Vỡ
    if (distFromCenter < 120 && (minDist > 19 || moveDist > 22)) {
      const penalty = minDist > 30 ? 14 : 7.5;
      const deltaTension = (challengeRef.current ? penalty : 1.2) * moldMeta.sensitivity;
      tensionRef.current = Math.min(100, tensionRef.current + deltaTension);
      setTension(Math.round(tensionRef.current));

      const now = performance.now();
      if (now - lastCrackTime.current > 110) {
        const angle = Math.atan2(CY - y, CX - x) + (Math.random() - 0.5) * 1.4;
        cracksRef.current.push({
          x1: x,
          y1: y,
          x2: x + Math.cos(angle) * (16 + Math.random() * 18),
          y2: y + Math.sin(angle) * (16 + Math.random() * 18),
        });
        soundEngine.playSugarCrack();
        soundEngine.vibrate(20);
        lastCrackTime.current = now;
      }

      if (challengeRef.current && tensionRef.current >= 100) {
        triggerBreak();
        return;
      }
    } else if (newlyCarved > 0) {
      tensionRef.current = Math.max(0, tensionRef.current - 1.5);
      setTension(Math.round(tensionRef.current));
    }

    if (newlyCarved > 0) {
      const now = performance.now();
      if (now - lastScrapeTime.current > 55) {
        soundEngine.playSugarScrape();
        soundEngine.vibrate(6);
        lastScrapeTime.current = now;
      }
      const doneCount = carved.filter(Boolean).length;
      const pct = Math.round((doneCount / pts.length) * 100);
      setProgress(pct);
      if (pct >= 96) {
        carved.fill(true);
        setProgress(100);
        statusRef.current = 'won';
        setStatus('won');
        soundEngine.playSugarCrack();
        soundEngine.playCelebrate();
        soundEngine.vibrate([20, 40, 20]);
        reportGameWin('dalgona', 1);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
        {MOLDS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMold(m.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              mold === m.id
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {m.label} · {m.difficulty}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setChallengeMode(true);
            initMold(mold);
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
            challengeMode
              ? 'bg-rose-500 text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-cartoon)]'
          }`}
        >
          Chế độ Chuẩn (Có thể vỡ &amp; thua)
        </button>
        <button
          type="button"
          onClick={() => {
            setChallengeMode(false);
            initMold(mold);
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
            !challengeMode
              ? 'bg-[var(--accent-primary)] text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-cartoon)]'
          }`}
        >
          Chế độ Thư giãn (Không vỡ)
        </button>
      </div>

      <div className="relative w-full max-w-[330px] aspect-square flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawingRef.current = true;
            lastPosRef.current = null;
            carveAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (drawingRef.current) {
              carveAt(e.clientX, e.clientY);
            } else {
              const rect = e.currentTarget.getBoundingClientRect();
              setNeedlePos({
                x: ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
                y: ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
              });
            }
          }}
          onPointerUp={() => {
            drawingRef.current = false;
            lastPosRef.current = null;
          }}
          onPointerLeave={() => {
            drawingRef.current = false;
            setNeedlePos(null);
          }}
          className="w-full h-full touch-none cursor-crosshair"
        />

        {needlePos && status === 'playing' && (
          <svg
            viewBox="0 0 40 40"
            style={{
              left: `${(needlePos.x / CANVAS_SIZE) * 100}%`,
              top: `calc(${(needlePos.y / CANVAS_SIZE) * 100}% - 34px)`,
            }}
            className="pointer-events-none absolute w-10 h-10 -translate-x-1"
          >
            <line x1="2" y1="36" x2="28" y2="8" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
            <circle cx="30" cy="6" r="5" fill="#F43F5E" stroke="#334155" strokeWidth="2.5" />
          </svg>
        )}

        {status === 'won' && (
          <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-lg">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Hoàn hảo! Hình kẹo đã tách rời nguyên vẹn!</span>
          </div>
        )}

        {status === 'broken' && (
          <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-center gap-1.5 rounded-2xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-lg">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>THUA RỒI! Kẹo bị nứt vỡ vụn mất rồi!</span>
          </div>
        )}
      </div>

      <div className="w-full max-w-sm space-y-2.5 text-xs font-bold text-[var(--text-secondary)]">
        <div className="flex items-center gap-2">
          <span className="w-24">Đã cạo rãnh</span>
          <div className="flex-1 h-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] overflow-hidden">
            <div style={{width: `${progress}%`}} className="h-full bg-amber-500 rounded-full" />
          </div>
          <span className="tabular-nums w-9 text-right">{progress}%</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-24">Nguy cơ vỡ</span>
          <div className="flex-1 h-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] overflow-hidden">
            <div
              style={{width: `${tension}%`}}
              className={`h-full rounded-full ${tension > 60 ? 'bg-rose-500' : 'bg-sky-400'}`}
            />
          </div>
          <span className="tabular-nums w-9 text-right">{tension}%</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => initMold(mold)}
        className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-bold cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        <span>{status === 'broken' ? 'Chơi lại khuôn này' : 'Đổi / Làm mới khuôn kẹo'}</span>
      </button>
    </div>
  );
};
