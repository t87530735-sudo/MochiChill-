import React, {useState, useRef, useEffect, useCallback} from 'react';
import {Eraser, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';
import {getCachedTextureImage} from '../../data/textures';

type SandTheme = 'kyoto' | 'sakura' | 'snow';
type RakeTool = 'triple' | 'single' | 'stone' | 'flower' | 'pine';

const SAND_THEMES: Record<SandTheme, {label: string; bg: string; grooveDark: string; grooveLight: string}> = {
  kyoto: {label: 'Cát Trắng Kyoto', bg: '#F5EAD8', grooveDark: '#D5BFA0', grooveLight: '#FFFDF8'},
  sakura: {label: 'Cát Hồng Sakura', bg: '#FCE7F3', grooveDark: '#E9B4CE', grooveLight: '#FFF8FC'},
  snow: {label: 'Tuyết Mùa Đông', bg: '#E0F2FE', grooveDark: '#93C5FD', grooveLight: '#FFFFFF'},
};

const W = 540;
const H = 340;

export const ZenSandGame: React.FC = () => {
  const [sandTheme, setSandTheme] = useState<SandTheme>('kyoto');
  const [tool, setTool] = useState<RakeTool>('triple');
  const [strokeCount, setStrokeCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);
  const lastPosRef = useRef<{x: number; y: number} | null>(null);
  const lastSoundRef = useRef(0);

  const paintBaseSand = useCallback((themeKey: SandTheme) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const th = SAND_THEMES[themeKey];
    const sandImg = getCachedTextureImage('zenSand');

    if (sandImg.complete && sandImg.naturalWidth > 0) {
      ctx.drawImage(sandImg, 0, 0, W, H);
      if (themeKey === 'sakura') {
        ctx.fillStyle = 'rgba(249, 168, 212, 0.34)';
        ctx.fillRect(0, 0, W, H);
      } else if (themeKey === 'snow') {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.54)';
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = 'rgba(255, 250, 240, 0.14)';
        ctx.fillRect(0, 0, W, H);
      }
    } else {
      ctx.fillStyle = th.bg;
      ctx.fillRect(0, 0, W, H);
      sandImg.addEventListener(
        'load',
        () => paintBaseSand(themeKey),
        {once: true},
      );
    }

    // Ánh nắng xiên nhẹ từ góc trái trên giống vườn thiền Nhật thật
    const light = ctx.createLinearGradient(0, 0, W, H);
    light.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    light.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    light.addColorStop(1, 'rgba(68, 64, 60, 0.14)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);

    // Gờ cát thẳng nhẹ nhàng ban đầu
    ctx.lineWidth = 1.6;
    for (let y = 18; y < H; y += 16) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(0, y - 1);
      ctx.lineTo(W, y - 1);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(120, 100, 80, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, y + 1);
      ctx.lineTo(W, y + 1);
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    paintBaseSand(sandTheme);
  }, [sandTheme, paintBaseSand]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const drawOrnament = (x: number, y: number, type: 'stone' | 'flower' | 'pine') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.translate(x, y);
    if (type === 'stone') {
      const rot = (Math.random() - 0.5) * 0.6;
      // Bóng đổ xiên trên cát
      ctx.fillStyle = 'rgba(41, 37, 36, 0.34)';
      ctx.beginPath();
      ctx.ellipse(5, 6, 19, 13.5, rot, 0, Math.PI * 2);
      ctx.fill();
      // Đá cuội 3D với bề mặt khoáng tự nhiên
      const sg = ctx.createRadialGradient(-6, -5, 2, 0, 0, 19);
      sg.addColorStop(0, '#94A3B8');
      sg.addColorStop(0.55, '#475569');
      sg.addColorStop(1, '#1E293B');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 13, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(-6, -4, 6, 3, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(74, 124, 89, 0.45)';
      ctx.beginPath();
      ctx.arc(8, 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'flower') {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.fillStyle = '#F9A8D4';
        ctx.strokeStyle = '#BE185D';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 8, 6, 4.5, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#10B981';
      ctx.strokeStyle = '#065F46';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(14, 10);
      ctx.lineTo(-14, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-3, 10, 6, 6);
    }
    ctx.restore();
    soundEngine.playWoodenFish();
    reportGameProgress('zen-sand', 1);
    setStrokeCount((c) => c + 1);
  };

  const rakeLine = (from: {x: number; y: number}, to: {x: number; y: number}) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const th = SAND_THEMES[sandTheme];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const nx = dist > 0.1 ? -dy / dist : 0;
    const ny = dist > 0.1 ? dx / dist : 1;

    const offsets = tool === 'triple' ? [-13, 0, 13] : [0];
    ctx.lineCap = 'round';
    offsets.forEach((off) => {
      ctx.strokeStyle = th.grooveLight;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(from.x + nx * off - 1.5, from.y + ny * off - 1.5);
      ctx.lineTo(to.x + nx * off - 1.5, to.y + ny * off - 1.5);
      ctx.stroke();

      ctx.strokeStyle = th.grooveDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(from.x + nx * off + 1.5, from.y + ny * off + 1.5);
      ctx.lineTo(to.x + nx * off + 1.5, to.y + ny * off + 1.5);
      ctx.stroke();
    });

    const now = performance.now();
    if (now - lastSoundRef.current > 70) {
      soundEngine.playSandRake(Math.min(1, dist / 20));
      lastSoundRef.current = now;
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
          {(Object.keys(SAND_THEMES) as SandTheme[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSandTheme(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                sandTheme === st ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              {SAND_THEMES[st].label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
          {(
            [
              {id: 'triple', label: 'Cào 3 răng'},
              {id: 'single', label: 'Nét đơn'},
              {id: 'stone', label: 'Đá cuội'},
              {id: 'flower', label: 'Hoa đào'},
              {id: 'pine', label: 'Cây thông'},
            ] as {id: RakeTool; label: string}[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                tool === t.id ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full max-w-xl rounded-3xl border-[10px] border-amber-800 shadow-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={(e) => {
            const pos = getCoords(e);
            if (tool === 'stone' || tool === 'flower' || tool === 'pine') {
              drawOrnament(pos.x, pos.y, tool);
              return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            draggingRef.current = true;
            lastPosRef.current = pos;
            setStrokeCount((c) => c + 1);
            reportGameProgress('zen-sand', 1);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current || !lastPosRef.current) return;
            const pos = getCoords(e);
            rakeLine(lastPosRef.current, pos);
            lastPosRef.current = pos;
          }}
          onPointerUp={() => {
            draggingRef.current = false;
            lastPosRef.current = null;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
            lastPosRef.current = null;
          }}
          className="w-full h-auto block touch-none cursor-crosshair"
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            paintBaseSand(sandTheme);
            soundEngine.playSandRake(0.8);
          }}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
        >
          <Eraser className="w-4 h-4" />
          <span>San phẳng mặt cát</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            soundEngine.playCelebrate();
            reportGameWin('zen-sand', 1, e.clientX, e.clientY);
          }}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-5 py-2 text-xs font-bold cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Ngắm tác phẩm ({strokeCount} nét)</span>
        </button>
      </div>
    </div>
  );
};
