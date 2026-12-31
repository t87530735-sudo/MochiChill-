import React, {useState, useRef, useEffect, useCallback} from 'react';
import {RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type SoapSkin = 'mint' | 'sakura' | 'winter' | 'ginger';

const SOAP_SKINS: Record<
  SoapSkin,
  {label: string; base: string; highlight: string; edge: string; curl: string; charmName: string; charmColor: string}
> = {
  mint: {
    label: 'Bạc Hà Mát',
    base: '#6EE7B7',
    highlight: '#D1FAE5',
    edge: '#059669',
    curl: '#A7F3D0',
    charmName: 'Lá Bạc Hà Vàng',
    charmColor: '#FDE047',
  },
  sakura: {
    label: 'Hoa Anh Đào',
    base: '#F9A8D4',
    highlight: '#FCE7F3',
    edge: '#DB2777',
    curl: '#FBCFE8',
    charmName: 'Ngọc Trai Hồng',
    charmColor: '#FFF1F2',
  },
  winter: {
    label: 'Sao Đêm Noel',
    base: '#7DD3FC',
    highlight: '#E0F2FE',
    edge: '#0284C7',
    curl: '#BAE6FD',
    charmName: 'Ngôi Sao Tuyết',
    charmColor: '#FEF08A',
  },
  ginger: {
    label: 'Kẹo Gừng Ấm',
    base: '#FDBA74',
    highlight: '#FFEDD5',
    edge: '#C2410C',
    curl: '#FED7AA',
    charmName: 'Chuông Vàng Lễ Hội',
    charmColor: '#FACC15',
  },
};

interface SoapCurl {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  rot: number;
  vRot: number;
  color: string;
  life: number;
}

const COLS = 7;
const ROWS = 5;
const TOTAL_CELLS = COLS * ROWS;
const W = 340;
const H = 280;

export const SoapCarvingGame: React.FC = () => {
  const [skin, setSkin] = useState<SoapSkin>('sakura');
  const [carvedPct, setCarvedPct] = useState(0);
  const [won, setWon] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cellsRef = useRef<number[]>(Array(TOTAL_CELLS).fill(2)); // 2 = nguyên, 1 = đã bào lớp trên, 0 = sạch sâu
  const curlsRef = useRef<SoapCurl[]>([]);
  const carvingRef = useRef(false);
  const lastSoundRef = useRef(0);
  const wonRef = useRef(false);
  const skinRef = useRef<SoapSkin>('sakura');

  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);

  const resetSoap = useCallback(() => {
    cellsRef.current = Array(TOTAL_CELLS).fill(2);
    curlsRef.current = [];
    wonRef.current = false;
    setCarvedPct(0);
    setWon(false);
  }, []);

  useEffect(() => {
    let rafId: number;
    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sk = SOAP_SKINS[skinRef.current];
      ctx.clearRect(0, 0, W, H);

      // Khay gỗ đặt bánh xà phòng
      ctx.fillStyle = '#F5E6D3';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(18, 24, W - 36, H - 48, 26);
      ctx.fill();
      ctx.stroke();

      // Báu vật ẩn dưới lớp xà phòng
      const cx = W / 2;
      const cy = H / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = sk.charmColor;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 36 : 16;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Các khối vuông xà phòng mịn
      const startX = 48;
      const startY = 48;
      const cellW = (W - 96) / COLS;
      const cellH = (H - 96) / ROWS;

      cellsRef.current.forEach((lvl, idx) => {
        if (lvl <= 0) return;
        const c = idx % COLS;
        const r = Math.floor(idx / COLS);
        const x = startX + c * cellW;
        const y = startY + r * cellH;

        ctx.fillStyle = lvl === 2 ? sk.base : sk.highlight;
        ctx.strokeStyle = sk.edge;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, cellW - 2, cellH - 2, 6);
        ctx.fill();
        ctx.stroke();

        if (lvl === 2) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(x + 5, y + 4, cellW - 10, 4);
        }
      });

      // Dải xà phòng cuộn tròn bay rơi xuống
      curlsRef.current = curlsRef.current.filter((cl) => cl.life > 0);
      curlsRef.current.forEach((cl) => {
        cl.x += cl.vx;
        cl.y += cl.vy;
        cl.vy += 0.28;
        cl.rot += cl.vRot;
        cl.life -= 0.024;

        ctx.save();
        ctx.globalAlpha = Math.max(0, cl.life);
        ctx.translate(cl.x, cl.y);
        ctx.rotate(cl.rot);
        ctx.fillStyle = cl.color;
        ctx.strokeStyle = sk.edge;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-cl.w / 2, -6, cl.w, 12, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const sliceAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || wonRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;

    const startX = 48;
    const startY = 48;
    const cellW = (W - 96) / COLS;
    const cellH = (H - 96) / ROWS;

    let slicedAny = false;
    const sk = SOAP_SKINS[skinRef.current];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c;
        if (cellsRef.current[idx] <= 0) continue;
        const cx = startX + (c + 0.5) * cellW;
        const cy = startY + (r + 0.5) * cellH;
        if (Math.hypot(x - cx, y - cy) < 26) {
          cellsRef.current[idx] -= 1;
          slicedAny = true;
          curlsRef.current.push({
            x: cx,
            y: cy,
            vx: (Math.random() - 0.5) * 4.5,
            vy: -2.2 - Math.random() * 2.5,
            w: 14 + Math.random() * 12,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.25,
            color: sk.curl,
            life: 1,
          });
        }
      }
    }

    if (slicedAny) {
      const now = performance.now();
      if (now - lastSoundRef.current > 60) {
        soundEngine.playSoapSlice(0.65);
        soundEngine.vibrate(7);
        lastSoundRef.current = now;
      }

      const remaining = cellsRef.current.reduce((s, v) => s + v, 0);
      const maxUnits = TOTAL_CELLS * 2;
      const pct = Math.min(100, Math.round(((maxUnits - remaining) / maxUnits) * 100));
      setCarvedPct(pct);

      if (pct >= 88 && !wonRef.current) {
        wonRef.current = true;
        cellsRef.current.fill(0);
        setCarvedPct(100);
        setWon(true);
        soundEngine.playCelebrate();
        reportGameWin('soap-carving', 1, clientX, clientY);
      } else {
        reportGameProgress('soap-carving', 0);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
        {(Object.keys(SOAP_SKINS) as SoapSkin[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setSkin(s);
              resetSoap();
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              skin === s
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {SOAP_SKINS[s].label}
          </button>
        ))}
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            carvingRef.current = true;
            sliceAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (carvingRef.current) sliceAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            carvingRef.current = false;
          }}
          onPointerCancel={() => {
            carvingRef.current = false;
          }}
          className="w-[320px] sm:w-[360px] h-auto rounded-3xl touch-none cursor-crosshair"
        />

        {won && (
          <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-lg">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Tìm thấy {SOAP_SKINS[skin].charmName}! Tuyệt đỉnh ASMR!</span>
          </div>
        )}
      </div>

      <div className="w-full max-w-xs flex items-center gap-3 text-xs font-bold text-[var(--text-secondary)]">
        <span>Đã bào xà phòng</span>
        <div className="flex-1 h-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] overflow-hidden">
          <div style={{width: `${carvedPct}%`}} className="h-full bg-pink-400 rounded-full" />
        </div>
        <span className="tabular-nums w-9 text-right">{carvedPct}%</span>
      </div>

      <button
        type="button"
        onClick={resetSoap}
        className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        <span>Đổi bánh xà phòng mới</span>
      </button>
    </div>
  );
};
