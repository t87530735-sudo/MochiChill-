import React, {useEffect, useRef, useState} from 'react';
import {RotateCcw, Sparkles, Wind} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {emitVictoryParticles} from '../../utils/particles';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type SlimeFlavorId = 'butter' | 'clear' | 'galaxy' | 'boba';

interface SlimeFlavor {
  id: SlimeFlavorId;
  name: string;
  innerColor: string;
  outerColor: string;
  rimColor: string;
  glossAlpha: number;
  charmColors: string[];
  charmType: 'star' | 'bubble' | 'boba';
}

const SLIME_FLAVORS: SlimeFlavor[] = [
  {
    id: 'butter',
    name: 'Slime Bơ Dâu Mịn',
    innerColor: '#FBCFE8',
    outerColor: '#F472B6',
    rimColor: '#DB2777',
    glossAlpha: 0.45,
    charmColors: ['#FFF', '#FDE047', '#93C5FD'],
    charmType: 'star',
  },
  {
    id: 'clear',
    name: 'Thạch Pha Lê Trong',
    innerColor: '#CFFAFE',
    outerColor: '#22D3EE',
    rimColor: '#0891B2',
    glossAlpha: 0.8,
    charmColors: ['#FFFFFF', '#E0F2FE', '#A5F3FC'],
    charmType: 'bubble',
  },
  {
    id: 'galaxy',
    name: 'Ngân Hà Kim Tuyến',
    innerColor: '#C4B5FD',
    outerColor: '#7C3AED',
    rimColor: '#4C1D95',
    glossAlpha: 0.65,
    charmColors: ['#FDE047', '#F472B6', '#38BDF8', '#FFFFFF'],
    charmType: 'star',
  },
  {
    id: 'boba',
    name: 'Trà Sữa Trân Châu',
    innerColor: '#FEF3C7',
    outerColor: '#EAB308',
    rimColor: '#B45309',
    glossAlpha: 0.5,
    charmColors: ['#3B2314', '#451A03', '#78350F'],
    charmType: 'boba',
  },
];

interface SlimeCharm {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  color: string;
  type: 'star' | 'bubble' | 'boba';
}

interface SlimeDimple {
  x: number;
  y: number;
  r: number;
  life: number;
}

interface AirBubble {
  x: number;
  y: number;
  r: number;
  wobble: number;
}

const NODE_COUNT = 40;
const BASE_RADIUS = 124;
const CENTER_X = 260;
const CENTER_Y = 180;

export const SlimeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [flavorId, setFlavorId] = useState<SlimeFlavorId>('butter');
  const [popCount, setPopCount] = useState(0);
  const [stretchLevel, setStretchLevel] = useState(0);

  const flavorRef = useRef<SlimeFlavor>(SLIME_FLAVORS[0]);
  const offsetsRef = useRef<number[]>(new Array(NODE_COUNT).fill(0));
  const velsRef = useRef<number[]>(new Array(NODE_COUNT).fill(0));
  const angleOffsetsRef = useRef<number[]>(new Array(NODE_COUNT).fill(0));
  const charmsRef = useRef<SlimeCharm[]>([]);
  const dimplesRef = useRef<SlimeDimple[]>([]);
  const bubblesRef = useRef<AirBubble[]>([]);
  const pointerRef = useRef<{
    down: boolean;
    x: number;
    y: number;
    prevX: number;
    prevY: number;
  }>({down: false, x: CENTER_X, y: CENTER_Y, prevX: CENTER_X, prevY: CENTER_Y});
  const lastSoundTimeRef = useRef(0);

  const seedCharmsAndBubbles = (fl: SlimeFlavor) => {
    const charms: SlimeCharm[] = [];
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * (BASE_RADIUS - 22);
      charms.push({
        x: CENTER_X + Math.cos(ang) * dist,
        y: CENTER_Y + Math.sin(ang) * dist,
        vx: 0,
        vy: 0,
        r: fl.charmType === 'boba' ? 6.5 + Math.random() * 2.5 : 3.5 + Math.random() * 3,
        rot: Math.random() * Math.PI * 2,
        color: fl.charmColors[i % fl.charmColors.length],
        type: fl.charmType,
      });
    }
    charmsRef.current = charms;

    const bubbles: AirBubble[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 28 + Math.random() * 64;
      bubbles.push({
        x: CENTER_X + Math.cos(ang) * dist,
        y: CENTER_Y + Math.sin(ang) * dist,
        r: 9 + Math.random() * 7,
        wobble: Math.random() * Math.PI * 2,
      });
    }
    bubblesRef.current = bubbles;
  };

  useEffect(() => {
    const fl = SLIME_FLAVORS.find((f) => f.id === flavorId) || SLIME_FLAVORS[0];
    flavorRef.current = fl;
    seedCharmsAndBubbles(fl);
  }, [flavorId]);

  useEffect(() => {
    let rafId: number;

    const drawStar = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const a2 = a1 + Math.PI / 5;
        ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        ctx.lineTo(Math.cos(a2) * (r * 0.45), Math.sin(a2) * (r * 0.45));
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const fl = flavorRef.current;
          const offsets = offsetsRef.current;
          const vels = velsRef.current;
          const ptr = pointerRef.current;

          // Vật lý đàn hồi vòng biên slime
          let totalDisplacement = 0;
          for (let i = 0; i < NODE_COUNT; i++) {
            const prev = offsets[(i - 1 + NODE_COUNT) % NODE_COUNT];
            const next = offsets[(i + 1) % NODE_COUNT];
            const springForce = -0.14 * offsets[i];
            const neighborForce = 0.25 * ((prev + next) / 2 - offsets[i]);
            vels[i] = (vels[i] + springForce + neighborForce) * 0.87;
          }
          for (let i = 0; i < NODE_COUNT; i++) {
            offsets[i] += vels[i];
            totalDisplacement += Math.abs(offsets[i]);
          }
          setStretchLevel(Math.min(100, Math.round((totalDisplacement / (NODE_COUNT * 18)) * 100)));

          // Tương tác kéo dãn khi giữ tay
          if (ptr.down) {
            const dxPtr = ptr.x - ptr.prevX;
            const dyPtr = ptr.y - ptr.prevY;
            const distFromCenter = Math.hypot(ptr.x - CENTER_X, ptr.y - CENTER_Y);
            const ptrAngle = Math.atan2(ptr.y - CENTER_Y, ptr.x - CENTER_X);

            if (distFromCenter < BASE_RADIUS + 80) {
              for (let i = 0; i < NODE_COUNT; i++) {
                const nodeAngle = (i / NODE_COUNT) * Math.PI * 2;
                let diff = Math.abs(nodeAngle - ptrAngle);
                if (diff > Math.PI) diff = Math.PI * 2 - diff;
                if (diff < 0.9) {
                  const influence = Math.cos((diff / 0.9) * (Math.PI / 2));
                  const radialProj =
                    dxPtr * Math.cos(nodeAngle) + dyPtr * Math.sin(nodeAngle);
                  vels[i] += radialProj * 0.42 * influence;
                  if (distFromCenter > BASE_RADIUS * 0.65) {
                    const targetPull = Math.min(58, (distFromCenter - BASE_RADIUS * 0.55) * 0.55);
                    offsets[i] += (targetPull - offsets[i]) * 0.08 * influence;
                  }
                }
              }

              // Khuấy các hạt charm bên trong theo hướng vuốt
              charmsRef.current.forEach((c) => {
                const d = Math.hypot(c.x - ptr.x, c.y - ptr.y);
                if (d < 85) {
                  const f = (1 - d / 85) * 0.65;
                  c.vx += dxPtr * f + (Math.random() - 0.5) * 0.4;
                  c.vy += dyPtr * f + (Math.random() - 0.5) * 0.4;
                }
              });
            }
            ptr.prevX = ptr.x;
            ptr.prevY = ptr.y;
          }

          // Vẽ nền khay tròn
          ctx.clearRect(0, 0, 520, 360);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 0, 520, 360);

          // Bóng đổ khay thủy tinh
          ctx.beginPath();
          ctx.arc(CENTER_X, CENTER_Y + 6, 152, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(CENTER_X, CENTER_Y, 150, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#CBD5E1';
          ctx.stroke();

          // Tính điểm đường cong kín của khối slime
          const pts: {x: number; y: number}[] = [];
          for (let i = 0; i < NODE_COUNT; i++) {
            const ang = (i / NODE_COUNT) * Math.PI * 2 + angleOffsetsRef.current[i];
            const rad = Math.max(60, Math.min(BASE_RADIUS + 62, BASE_RADIUS + offsets[i]));
            pts.push({
              x: CENTER_X + Math.cos(ang) * rad,
              y: CENTER_Y + Math.sin(ang) * rad,
            });
          }

          // Đổ khối slime mượt bằng quadratic curve
          const traceSlimePath = () => {
            ctx.beginPath();
            for (let i = 0; i < NODE_COUNT; i++) {
              const p0 = pts[i];
              const p1 = pts[(i + 1) % NODE_COUNT];
              const mx = (p0.x + p1.x) / 2;
              const my = (p0.y + p1.y) / 2;
              if (i === 0) {
                const pLast = pts[NODE_COUNT - 1];
                ctx.moveTo((pLast.x + p0.x) / 2, (pLast.y + p0.y) / 2);
              }
              ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
            }
            ctx.closePath();
          };

          // Bóng dưới slime
          ctx.save();
          ctx.translate(0, 6);
          traceSlimePath();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
          ctx.fill();
          ctx.restore();

          traceSlimePath();
          const grad = ctx.createRadialGradient(CENTER_X - 35, CENTER_Y - 40, 20, CENTER_X, CENTER_Y, BASE_RADIUS + 40);
          grad.addColorStop(0, fl.innerColor);
          grad.addColorStop(1, fl.outerColor);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = fl.rimColor;
          ctx.stroke();

          // Clip phần bên trong slime cho charm, vết lõm, bong bóng
          ctx.save();
          traceSlimePath();
          ctx.clip();

          // Cập nhật & vẽ charm
          charmsRef.current.forEach((c) => {
            c.x += c.vx;
            c.y += c.vy;
            c.vx *= 0.92;
            c.vy *= 0.92;
            c.rot += Math.hypot(c.vx, c.vy) * 0.04;
            const d = Math.hypot(c.x - CENTER_X, c.y - CENTER_Y);
            if (d > BASE_RADIUS - 16) {
              const ang = Math.atan2(c.y - CENTER_Y, c.x - CENTER_X);
              c.x = CENTER_X + Math.cos(ang) * (BASE_RADIUS - 16);
              c.y = CENTER_Y + Math.sin(ang) * (BASE_RADIUS - 16);
              c.vx *= -0.4;
              c.vy *= -0.4;
            }

            if (c.type === 'star') {
              drawStar(ctx, c.x, c.y, c.r + 2, c.rot, c.color);
            } else if (c.type === 'boba') {
              ctx.beginPath();
              ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
              ctx.fillStyle = c.color;
              ctx.fill();
              ctx.beginPath();
              ctx.arc(c.x - c.r * 0.3, c.y - c.r * 0.3, c.r * 0.28, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255,255,255,0.45)';
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255,255,255,0.45)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(255,255,255,0.85)';
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
          });

          // Vết lõm ngón tay hồi chậm
          dimplesRef.current = dimplesRef.current.filter((d) => d.life > 0.02);
          dimplesRef.current.forEach((d) => {
            d.life *= 0.955;
            const rad = d.r * (0.65 + d.life * 0.35);
            const dGrad = ctx.createRadialGradient(d.x, d.y, 2, d.x, d.y, rad);
            dGrad.addColorStop(0, `rgba(15, 23, 42, ${0.22 * d.life})`);
            dGrad.addColorStop(0.75, `rgba(15, 23, 42, ${0.08 * d.life})`);
            dGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.beginPath();
            ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
            ctx.fillStyle = dGrad;
            ctx.fill();
          });

          // Bong bóng khí có thể chọc nổ
          bubblesRef.current.forEach((b) => {
            b.wobble += 0.06;
            const rx = b.r + Math.sin(b.wobble) * 0.9;
            const ry = b.r - Math.sin(b.wobble) * 0.9;
            ctx.beginPath();
            ctx.ellipse(b.x, b.y, rx, ry, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(b.x - rx * 0.35, b.y - ry * 0.35, Math.max(2, rx * 0.24), 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
          });

          // Điểm phản chiếu ánh sáng bóng bẩy trên bề mặt slime
          ctx.beginPath();
          ctx.ellipse(CENTER_X - 42, CENTER_Y - 52, 38, 16, -0.45, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${fl.glossAlpha})`;
          ctx.fill();

          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return {x: CENTER_X, y: CENTER_Y};
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 520,
      y: ((clientY - rect.top) / rect.height) * 360,
    };
  };

  const handlePokeAt = (x: number, y: number) => {
    // Kiểm tra chọc trúng bong bóng khí
    const hitIdx = bubblesRef.current.findIndex((b) => Math.hypot(b.x - x, b.y - y) <= b.r + 12);
    if (hitIdx !== -1) {
      const popped = bubblesRef.current[hitIdx];
      bubblesRef.current.splice(hitIdx, 1);
      soundEngine.playSlimeBubble(popped.r > 13);
      soundEngine.vibrate(14);
      setPopCount((c) => {
        const next = c + 1;
        reportGameProgress('slime', 1);
        if (next % 10 === 0) {
          emitVictoryParticles();
          reportGameWin('slime', 1);
        }
        return next;
      });
      // Tạo bong bóng mới sau khi nổ hết
      if (bubblesRef.current.length <= 1) {
        setTimeout(() => {
          for (let i = 0; i < 5; i++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 22 + Math.random() * 72;
            bubblesRef.current.push({
              x: CENTER_X + Math.cos(ang) * dist,
              y: CENTER_Y + Math.sin(ang) * dist,
              r: 9 + Math.random() * 8,
              wobble: Math.random() * Math.PI * 2,
            });
          }
        }, 420);
      }
    } else if (Math.hypot(x - CENTER_X, y - CENTER_Y) <= BASE_RADIUS + 20) {
      // Chọc tạo vết lõm mềm trên bề mặt slime
      dimplesRef.current.push({x, y, r: 26, life: 1});
      const now = Date.now();
      if (now - lastSoundTimeRef.current > 110) {
        lastSoundTimeRef.current = now;
        soundEngine.playSquish(true, 'slime');
        soundEngine.vibrate(10);
        reportGameProgress('slime', 1);
      }
      // Đẩy sóng nhẹ ra viền
      for (let i = 0; i < NODE_COUNT; i++) {
        velsRef.current[i] += 1.6;
      }
    }
  };

  const handleKnead = () => {
    for (let i = 0; i < NODE_COUNT; i++) {
      velsRef.current[i] += (i % 2 === 0 ? 1 : -1) * 8 + 4;
    }
    for (let i = 0; i < 6; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 74;
      bubblesRef.current.push({
        x: CENTER_X + Math.cos(ang) * dist,
        y: CENTER_Y + Math.sin(ang) * dist,
        r: 10 + Math.random() * 8,
        wobble: Math.random() * Math.PI * 2,
      });
    }
    bubblesRef.current = bubblesRef.current.slice(-14);
    soundEngine.playSquish(false, 'slime');
    soundEngine.vibrate([12, 30, 14]);
    reportGameProgress('slime', 1);
  };

  const handleAddGlitter = () => {
    const fl = flavorRef.current;
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * 75;
      charmsRef.current.push({
        x: CENTER_X + Math.cos(ang) * dist,
        y: CENTER_Y + Math.sin(ang) * dist,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        r: fl.charmType === 'boba' ? 6.5 + Math.random() * 2.5 : 3.8 + Math.random() * 3,
        rot: Math.random() * Math.PI * 2,
        color: fl.charmColors[i % fl.charmColors.length],
        type: fl.charmType,
      });
    }
    charmsRef.current = charmsRef.current.slice(-45);
    soundEngine.playWindChime(Math.floor(Math.random() * 6));
  };

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SLIME_FLAVORS.map((fl) => (
          <button
            key={fl.id}
            type="button"
            onClick={() => setFlavorId(fl.id)}
            className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold border transition cursor-pointer ${
              flavorId === fl.id
                ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
            }`}
          >
            {fl.name}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
        <span className="px-3.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-secondary)]">
          Bọt khí đã nổ: <strong className="text-[var(--accent-primary)]">{popCount}</strong>
        </span>
        <span className="px-3.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-secondary)]">
          Độ đàn hồi: <strong className="text-pink-500">{stretchLevel}%</strong>
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={360}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const pos = toCanvasCoords(e.clientX, e.clientY);
          pointerRef.current = {down: true, x: pos.x, y: pos.y, prevX: pos.x, prevY: pos.y};
          handlePokeAt(pos.x, pos.y);
        }}
        onPointerMove={(e) => {
          if (!pointerRef.current.down) return;
          const pos = toCanvasCoords(e.clientX, e.clientY);
          pointerRef.current.x = pos.x;
          pointerRef.current.y = pos.y;
          const now = Date.now();
          if (now - lastSoundTimeRef.current > 220) {
            const moveDist = Math.hypot(pos.x - pointerRef.current.prevX, pos.y - pointerRef.current.prevY);
            if (moveDist > 8) {
              lastSoundTimeRef.current = now;
              soundEngine.playSlimeBubble(false);
            }
          }
        }}
        onPointerUp={() => {
          pointerRef.current.down = false;
        }}
        onPointerCancel={() => {
          pointerRef.current.down = false;
        }}
        className="w-full max-w-[520px] h-auto rounded-[2rem] border-2 border-[var(--border-cartoon)] shadow-md touch-none cursor-grab active:cursor-grabbing"
      />

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={handleKnead}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer"
        >
          <Wind className="w-4 h-4" />
          <span>Nhào phồng Slime</span>
        </button>

        <button
          type="button"
          onClick={handleAddGlitter}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] hover:opacity-85 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>Rắc thêm Topping</span>
        </button>

        <button
          type="button"
          onClick={() => seedCharmsAndBubbles(flavorRef.current)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-secondary)] hover:opacity-85 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Làm mới khay</span>
        </button>
      </div>

      <p className="text-xs text-[var(--text-muted)] text-center">
        Chạm vào bong bóng khí để nghe tiếng nổ lách tách, hoặc kéo vuốt để kéo dãn và xoáy trộn slime.
      </p>
    </div>
  );
};
