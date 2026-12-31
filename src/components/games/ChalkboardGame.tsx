import React, {useState, useRef, useEffect} from 'react';
import {Eraser, Trash2, Download, Pencil} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress} from '../../utils/gameProgress';

type BoardColor = 'green' | 'black';
type StencilMode = 'none' | 'grid' | 'cat' | 'mandala';

const CHALK_COLORS = [
  {name: 'Trắng', hex: '#F8FAFC'},
  {name: 'Vàng ấm', hex: '#FDE68A'},
  {name: 'Hồng phấn', hex: '#F9A8D4'},
  {name: 'Xanh da trời', hex: '#93C5FD'},
  {name: 'Xanh lá mạ', hex: '#86EFAC'},
  {name: 'Cam đào', hex: '#FDBA74'},
  {name: 'Tím nhạt', hex: '#D8B4FE'},
];

const BRUSH_SIZES = [
  {label: 'Mảnh', size: 4},
  {label: 'Vừa', size: 9},
  {label: 'Đậm', size: 16},
];

export const ChalkboardGame: React.FC = () => {
  const [boardColor, setBoardColor] = useState<BoardColor>('green');
  const [chalkColor, setChalkColor] = useState(CHALK_COLORS[0].hex);
  const [brushSize, setBrushSize] = useState(9);
  const [isEraser, setIsEraser] = useState(false);
  const [stencil, setStencil] = useState<StencilMode>('none');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{x: number; y: number} | null>(null);
  const lastSoundRef = useRef(0);

  const paintSlateTexture = (ctx: CanvasRenderingContext2D, colorMode: BoardColor, w: number, h: number) => {
    ctx.fillStyle = colorMode === 'green' ? '#1E4D3B' : '#1D2129';
    ctx.fillRect(0, 0, w, h);

    // Vân bụi phấn tự nhiên nhẹ trên bảng đá
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let i = 0; i < 420; i++) {
      const rx = (i * 97) % w;
      const ry = (i * 53) % h;
      ctx.fillRect(rx, ry, 2, 2);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    paintSlateTexture(ctx, boardColor, canvas.width, canvas.height);
  }, [boardColor]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const drawChalkSegment = (from: {x: number; y: number}, to: {x: number; y: number}) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const speedFactor = Math.min(1, dist / 24);

    if (isEraser) {
      // Giẻ lau bảng để lại vệt bụi phấn mờ tự nhiên
      ctx.save();
      ctx.strokeStyle = boardColor === 'green' ? 'rgba(30, 77, 59, 0.88)' : 'rgba(29, 33, 41, 0.88)';
      ctx.lineWidth = brushSize * 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = brushSize * 2.2;
      ctx.stroke();
      ctx.restore();
      return;
    }

    const steps = Math.max(1, Math.ceil(dist / 2));
    ctx.fillStyle = chalkColor;

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = from.x + (to.x - from.x) * t;
      const cy = from.y + (to.y - from.y) * t;

      const grains = Math.max(6, Math.floor(brushSize * 1.4));
      for (let g = 0; g < grains; g++) {
        const angle = Math.random() * Math.PI * 2;
        const rad = Math.random() * brushSize * 0.65;
        const rx = cx + Math.cos(angle) * rad;
        const ry = cy + Math.sin(angle) * rad;
        ctx.globalAlpha = 0.25 + Math.random() * 0.5;
        ctx.fillRect(rx, ry, 1.8, 1.8);
      }

      // Rơi nhẹ bụi phấn khi vẽ nhanh
      if (speedFactor > 0.35 && Math.random() < 0.16) {
        ctx.globalAlpha = 0.35;
        ctx.fillRect(cx + (Math.random() - 0.5) * 10, cy + 6 + Math.random() * 14, 1.5, 1.5);
      }
    }
    ctx.globalAlpha = 1;

    const now = performance.now();
    if (now - lastSoundRef.current > 75) {
      soundEngine.playChalkStroke(speedFactor);
      lastSoundRef.current = now;
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    paintSlateTexture(ctx, boardColor, canvas.width, canvas.height);
    soundEngine.playPop(0, true);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tranh-bang-phan-relaxhub.png';
    a.click();
  };

  return (
    <div className="flex flex-col items-center gap-4 select-none w-full">
      {/* Thanh công cụ */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
        <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
          <button
            type="button"
            onClick={() => setBoardColor('green')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              boardColor === 'green' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            Bảng Xanh
          </button>
          <button
            type="button"
            onClick={() => setBoardColor('black')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              boardColor === 'black' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            Bảng Đen
          </button>
        </div>

        <div className="flex items-center gap-1.5 rounded-2xl bg-[var(--bg-elevated)] px-2.5 py-1.5 border border-[var(--border-cartoon)]">
          {CHALK_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              title={`Phấn ${c.name}`}
              aria-label={`Phấn màu ${c.name}`}
              onClick={() => {
                setChalkColor(c.hex);
                setIsEraser(false);
              }}
              style={{backgroundColor: c.hex}}
              className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                !isEraser && chalkColor === c.hex ? 'border-slate-800 scale-125' : 'border-slate-500/40'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
          {BRUSH_SIZES.map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={() => setBrushSize(b.size)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                brushSize === b.size ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
          {(
            [
              {id: 'none', label: 'Trống'},
              {id: 'grid', label: 'Kẻ ô'},
              {id: 'cat', label: 'Mẫu Mèo'},
              {id: 'mandala', label: 'Mandala'},
            ] as {id: StencilMode; label: string}[]
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStencil(st.id)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                stencil === st.id ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng phấn kèm lớp hình mẫu mờ (SVG overlay không ảnh hưởng file tải về) */}
      <div className="relative w-full max-w-2xl rounded-3xl border-[10px] border-amber-700 shadow-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={680}
          height={380}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawingRef.current = true;
            const pos = getCoords(e);
            lastPosRef.current = pos;
            drawChalkSegment(pos, pos);
            if (!isEraser) reportGameProgress('chalkboard', 1);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current || !lastPosRef.current) return;
            const pos = getCoords(e);
            drawChalkSegment(lastPosRef.current, pos);
            lastPosRef.current = pos;
          }}
          onPointerUp={() => {
            drawingRef.current = false;
            lastPosRef.current = null;
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
            lastPosRef.current = null;
          }}
          className="w-full h-auto block touch-none cursor-crosshair"
        />

        {stencil !== 'none' && (
          <svg
            viewBox="0 0 680 380"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
          >
            {stencil === 'grid' && (
              <g stroke="#FFFFFF" strokeWidth="1" strokeDasharray="4 4">
                {Array.from({length: 16}, (_, i) => (
                  <line key={`v-${i}`} x1={(i + 1) * 40} y1="0" x2={(i + 1) * 40} y2="380" />
                ))}
                {Array.from({length: 9}, (_, i) => (
                  <line key={`h-${i}`} x1="0" y1={(i + 1) * 40} x2="680" y2={(i + 1) * 40} />
                ))}
              </g>
            )}

            {stencil === 'cat' && (
              <g fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="8 6">
                <path d="M250 140 L230 70 L295 110 Q340 96 385 110 L450 70 L430 140 Q470 190 455 255 Q435 315 340 315 Q245 315 225 255 Q210 190 250 140 Z" />
                <circle cx="295" cy="195" r="14" />
                <circle cx="385" cy="195" r="14" />
                <path d="M322 232 Q340 248 358 232" />
              </g>
            )}

            {stencil === 'mandala' && (
              <g transform="translate(340, 190)" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="6 5">
                <circle cx="0" cy="0" r="35" />
                <circle cx="0" cy="0" r="85" />
                <circle cx="0" cy="0" r="135" />
                {Array.from({length: 12}, (_, i) => (
                  <ellipse
                    key={i}
                    cx="0"
                    cy="-85"
                    rx="24"
                    ry="50"
                    transform={`rotate(${i * 30})`}
                  />
                ))}
              </g>
            )}
          </svg>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setIsEraser(false)}
          className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold border cursor-pointer ${
            !isEraser
              ? 'bg-[var(--accent-primary)] text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Pencil className="w-4 h-4" />
          <span>Cầm Phấn</span>
        </button>

        <button
          type="button"
          onClick={() => setIsEraser(true)}
          className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold border cursor-pointer ${
            isEraser
              ? 'bg-[var(--accent-primary)] text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Eraser className="w-4 h-4" />
          <span>Giẻ Lau Bảng</span>
        </button>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Gõ sạch bụi phấn</span>
        </button>

        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Lưu tranh</span>
        </button>
      </div>
    </div>
  );
};
