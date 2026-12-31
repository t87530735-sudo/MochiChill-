import React, {useState, useEffect, useRef} from 'react';
import {ArrowDown, ArrowUp, RotateCcw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameWin} from '../../utils/gameProgress';

type CrushItemId = 'soda' | 'jelly' | 'rubber-ball' | 'crystal' | 'cookie' | 'duck';

interface CrushItem {
  id: CrushItemId;
  label: string;
  soundType: 'metal' | 'jelly' | 'crystal' | 'duck' | 'cookie';
  maxTons: number;
}

const ITEMS: CrushItem[] = [
  {id: 'soda', label: 'Lon Nước Ngọt', soundType: 'metal', maxTons: 35},
  {id: 'jelly', label: 'Thạch Cầu Vồng', soundType: 'jelly', maxTons: 12},
  {id: 'rubber-ball', label: 'Bóng Cao Su', soundType: 'metal', maxTons: 85},
  {id: 'crystal', label: 'Khối Pha Lê', soundType: 'crystal', maxTons: 110},
  {id: 'cookie', label: 'Bánh Quy Kem', soundType: 'cookie', maxTons: 18},
  {id: 'duck', label: 'Vịt Cao Su', soundType: 'duck', maxTons: 25},
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  rot: number;
}

export const HydraulicPressGame: React.FC = () => {
  const [itemId, setItemId] = useState<CrushItemId>('soda');
  const [pressDepth, setPressDepth] = useState(0); // 0..1
  const [pressSpeed, setPressSpeed] = useState(1.2);
  const [isPressing, setIsPressing] = useState(false);
  const [crushed, setCrushed] = useState(false);
  const [ballLaunched, setBallLaunched] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const depthRef = useRef(0);
  const pressingRef = useRef(false);
  const liftingRef = useRef(false);
  const crushedRef = useRef(false);
  const speedRef = useRef(1.2);
  const itemRef = useRef<CrushItemId>('soda');
  const particlesRef = useRef<Particle[]>([]);
  const flyingBallRef = useRef({active: false, x: 170, y: 215, vx: 0, vy: 0});
  const lastSoundRef = useRef(0);

  useEffect(() => {
    speedRef.current = pressSpeed;
  }, [pressSpeed]);

  useEffect(() => {
    itemRef.current = itemId;
  }, [itemId]);

  useEffect(() => {
    let rafId: number;
    const render = () => {
      if (pressingRef.current && depthRef.current < 1) {
        depthRef.current = Math.min(1, depthRef.current + 0.012 * speedRef.current);
        setPressDepth(depthRef.current);

        const now = performance.now();
        if (now - lastSoundRef.current > 105) {
          soundEngine.playHydraulicHum(depthRef.current);
          lastSoundRef.current = now;
        }

        if (depthRef.current >= 0.78 && !crushedRef.current) {
          crushedRef.current = true;
          setCrushed(true);
          const meta = ITEMS.find((i) => i.id === itemRef.current)!;
          soundEngine.playHydraulicEffect(meta.soundType);
          soundEngine.vibrate([25, 20, 40]);
          reportGameWin('hydraulic', 1);

          const pColor =
            itemRef.current === 'crystal'
              ? '#BAE6FD'
              : itemRef.current === 'soda'
                ? '#FFFFFF'
                : itemRef.current === 'cookie'
                  ? '#FEF3C7'
                  : itemRef.current === 'jelly'
                    ? '#6EE7B7'
                    : '#FDE047';

          for (let i = 0; i < 26; i++) {
            const angle = Math.PI + (Math.random() - 0.5) * Math.PI;
            particlesRef.current.push({
              x: 170 + (Math.random() - 0.5) * 44,
              y: 235,
              vx: Math.cos(angle) * (2.5 + Math.random() * 5.5),
              vy: -Math.random() * 6,
              color: pColor,
              size: 3 + Math.random() * 5.5,
              life: 1,
              rot: Math.random() * Math.PI,
            });
          }

          if (itemRef.current === 'rubber-ball') {
            setBallLaunched(true);
            flyingBallRef.current = {
              active: true,
              x: 170,
              y: 215,
              vx: (Math.random() > 0.5 ? 1 : -1) * 7.5,
              vy: -9.5,
            };
          }
        }
      } else if (liftingRef.current && depthRef.current > 0) {
        depthRef.current = Math.max(0, depthRef.current - 0.028);
        setPressDepth(depthRef.current);
        if (depthRef.current === 0) liftingRef.current = false;
      }

      // Cập nhật vật lý bóng cao su bắn nảy
      const fb = flyingBallRef.current;
      if (fb.active) {
        fb.x += fb.vx;
        fb.y += fb.vy;
        fb.vy += 0.42;
        if (fb.x < 48 || fb.x > 292) {
          fb.vx *= -0.82;
          fb.x = Math.max(48, Math.min(292, fb.x));
          soundEngine.playPop(3);
        }
        if (fb.y > 224) {
          fb.y = 224;
          fb.vy = -Math.abs(fb.vy) * 0.78;
          fb.vx *= 0.9;
          if (Math.abs(fb.vy) > 1.5) soundEngine.playPop(1);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) drawScene(ctx);
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const drawScene = (ctx: CanvasRenderingContext2D) => {
    const W = 340;
    const H = 290;
    ctx.clearRect(0, 0, W, H);

    // Khung thép
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, 10, 22, 260);
    ctx.fillRect(302, 10, 22, 260);
    ctx.fillStyle = '#334155';
    ctx.fillRect(10, 0, 320, 26);

    // Bàn thép
    ctx.fillStyle = '#64748B';
    ctx.fillRect(10, 252, 320, 34);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 252, 320, 34);

    const depth = depthRef.current;
    const contactRatio = Math.max(0, (depth - 0.25) / 0.75);
    const scaleY = Math.max(0.14, 1 - contactRatio * 0.86);
    const scaleX = 1 + contactRatio * 0.5;

    ctx.save();
    ctx.translate(170, 252);
    ctx.scale(scaleX, scaleY);

    const curItem = itemRef.current;
    if (curItem === 'soda') {
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-28, -90, 56, 90, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-26, -92, 52, 8);
      ctx.fillRect(-26, -6, 52, 6);
    } else if (curItem === 'jelly') {
      const grad = ctx.createLinearGradient(-40, -76, 40, 0);
      grad.addColorStop(0, '#F472B6');
      grad.addColorStop(0.5, '#FACC15');
      grad.addColorStop(1, '#34D399');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-40, -76, 80, 76, 16);
      ctx.fill();
      ctx.stroke();
    } else if (curItem === 'rubber-ball') {
      if (!flyingBallRef.current.active) {
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -40, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (curItem === 'crystal') {
      if (!crushedRef.current) {
        ctx.fillStyle = '#BAE6FD';
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -92);
        ctx.lineTo(36, -46);
        ctx.lineTo(24, 0);
        ctx.lineTo(-24, 0);
        ctx.lineTo(-36, -46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (curItem === 'cookie') {
      ctx.fillStyle = '#451A03';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3.5;
      ctx.fillRect(-42, -52, 84, 18);
      ctx.fillStyle = '#FFFBEB';
      ctx.fillRect(-40, -34, 80, 16);
      ctx.fillStyle = '#451A03';
      ctx.fillRect(-42, -18, 84, 18);
    } else {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -24, 38, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -56, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.ellipse(32, -52, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Bóng cao su đang nảy tự do sau khi bị nén bật
    if (curItem === 'rubber-ball' && flyingBallRef.current.active) {
      const fb = flyingBallRef.current;
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(fb.x, fb.y, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Hạt văng ra
    particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
    particlesRef.current.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.life -= 0.022;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Piston
    const pistonY = 26 + depth * 124;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(148, 26, 44, pistonY - 26);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(148, 26, 44, pistonY - 26);

    ctx.fillStyle = '#6366F1';
    ctx.beginPath();
    ctx.roundRect(96, pistonY, 148, 28, 6);
    ctx.fill();
    ctx.stroke();
  };

  const resetTable = (nextItem?: CrushItemId) => {
    if (nextItem) setItemId(nextItem);
    depthRef.current = 0;
    crushedRef.current = false;
    pressingRef.current = false;
    liftingRef.current = false;
    particlesRef.current = [];
    flyingBallRef.current = {active: false, x: 170, y: 215, vx: 0, vy: 0};
    setPressDepth(0);
    setCrushed(false);
    setIsPressing(false);
    setBallLaunched(false);
  };

  const currentItemMeta = ITEMS.find((i) => i.id === itemId)!;
  const currentTons = Math.round(Math.max(0, (pressDepth - 0.2) / 0.8) * currentItemMeta.maxTons);
  const needleAngle = -110 + (currentTons / 120) * 220;

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
        {ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => resetTable(item.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              itemId === item.id
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col md:flex-row items-center justify-center gap-5 w-full">
        <div className="flex flex-col items-center gap-2 rounded-3xl bg-[var(--bg-elevated)] border-2 border-[var(--border-cartoon)] p-4">
          <svg viewBox="0 0 120 100" className="w-28 h-24">
            <path d="M18 80 A48 48 0 1 1 102 80" fill="none" stroke="#CBD5E1" strokeWidth="10" strokeLinecap="round" />
            <path d="M76 34 A48 48 0 0 1 102 80" fill="none" stroke="#F43F5E" strokeWidth="10" strokeLinecap="round" />
            <g transform={`translate(60, 68) rotate(${needleAngle})`}>
              <line x1="0" y1="4" x2="0" y2="-38" stroke="#F43F5E" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="0" cy="0" r="6" fill="#334155" />
            </g>
          </svg>
          <div className="text-center">
            <p className="text-lg font-extrabold font-display text-[var(--text-primary)] tabular-nums">
              {currentTons} Tấn
            </p>
            <p className="text-[11px] font-bold text-[var(--text-muted)]">Áp suất thủy lực</p>
          </div>
        </div>

        <div className="relative rounded-3xl bg-[var(--bg-elevated)] border-2 border-[var(--border-cartoon)] p-2">
          <canvas ref={canvasRef} width={340} height={290} className="w-[310px] sm:w-[340px] h-auto block" />
          {ballLaunched && (
            <div className="pointer-events-none absolute top-6 inset-x-8 text-center rounded-xl bg-sky-500 px-3 py-1 text-xs font-bold text-white shadow">
              Bóng cao su đàn hồi bật tung khỏi máy ép!
            </div>
          )}
        </div>
      </div>

      <div className="w-full max-w-xs flex items-center gap-3 text-xs font-bold text-[var(--text-secondary)]">
        <span>Tốc độ ép</span>
        <input
          type="range"
          min={0.6}
          max={2.4}
          step={0.2}
          value={pressSpeed}
          onChange={(e) => setPressSpeed(Number(e.target.value))}
          className="flex-1 accent-indigo-500 cursor-pointer"
        />
        <span className="tabular-nums">{pressSpeed.toFixed(1)}x</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          disabled={pressDepth >= 1}
          onPointerDown={() => {
            liftingRef.current = false;
            pressingRef.current = true;
            setIsPressing(true);
          }}
          onPointerUp={() => {
            pressingRef.current = false;
            setIsPressing(false);
          }}
          onPointerLeave={() => {
            pressingRef.current = false;
            setIsPressing(false);
          }}
          className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer touch-none disabled:opacity-50"
        >
          <ArrowDown className={`w-4 h-4 ${isPressing ? 'animate-bounce' : ''}`} />
          <span>{pressDepth >= 1 ? 'Đã ép sát bàn!' : crushed ? 'Tiếp tục giữ ép bẹp' : 'Giữ để ép xuống'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            pressingRef.current = false;
            liftingRef.current = true;
          }}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
          <span>Nâng piston</span>
        </button>

        <button
          type="button"
          onClick={() => resetTable()}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Dọn bàn &amp; Đặt lại</span>
        </button>
      </div>
    </div>
  );
};
