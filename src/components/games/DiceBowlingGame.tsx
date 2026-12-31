import React, {useState, useRef, useEffect, useCallback} from 'react';
import {Dices, RotateCcw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type SubMode = 'dice' | 'bowling';
type DiceTheme = 'classic' | 'jade' | 'wood' | 'neon';

interface DiceBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  val: number;
}

interface Pin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fallen: boolean;
  angle: number;
}

const DICE_THEMES: Record<
  DiceTheme,
  {label: string; fill: string; border: string; pip: string; onePip: string}
> = {
  classic: {label: 'Trắng cổ điển', fill: '#FFFFFF', border: '#334155', pip: '#1E293B', onePip: '#F43F5E'},
  jade: {label: 'Ngọc bích', fill: '#A7F3D0', border: '#065F46', pip: '#064E3B', onePip: '#059669'},
  wood: {label: 'Gỗ tự nhiên', fill: '#FDE68A', border: '#78350F', pip: '#451A03', onePip: '#B45309'},
  neon: {label: 'Neon đêm', fill: '#0F172A', border: '#22D3EE', pip: '#22D3EE', onePip: '#F472B6'},
};

const PIP_COORDS: Record<number, Array<[number, number]>> = {
  1: [[0, 0]],
  2: [
    [-12, -12],
    [12, 12],
  ],
  3: [
    [-12, -12],
    [0, 0],
    [12, 12],
  ],
  4: [
    [-12, -12],
    [12, -12],
    [-12, 12],
    [12, 12],
  ],
  5: [
    [-12, -12],
    [12, -12],
    [0, 0],
    [-12, 12],
    [12, 12],
  ],
  6: [
    [-12, -14],
    [12, -14],
    [-12, 0],
    [12, 0],
    [-12, 14],
    [12, 14],
  ],
};

function createPins(): Pin[] {
  const pins: Pin[] = [];
  const startY = 66;
  const rows = [4, 3, 2, 1];
  rows.forEach((count, rIdx) => {
    const y = startY + rIdx * 23;
    const totalW = (count - 1) * 24;
    for (let c = 0; c < count; c++) {
      pins.push({
        x: 150 - totalW / 2 + c * 24,
        y,
        vx: 0,
        vy: 0,
        fallen: false,
        angle: 0,
      });
    }
  });
  return pins;
}

export const DiceBowlingGame: React.FC = () => {
  const [subMode, setSubMode] = useState<SubMode>('dice');

  const [diceCount, setDiceCount] = useState<1 | 2 | 3 | 4>(2);
  const [diceTheme, setDiceTheme] = useState<DiceTheme>('classic');
  const [diceSum, setDiceSum] = useState(7);
  const diceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const diceBodiesRef = useRef<DiceBody[]>([]);
  const diceThemeRef = useRef<DiceTheme>('classic');

  const bowlCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [knockedCount, setKnockedCount] = useState(0);
  const [throwNum, setThrowNum] = useState<1 | 2>(1);
  const [throwBanner, setThrowBanner] = useState<string | null>(null);
  const pinsRef = useRef<Pin[]>(createPins());
  const ballRef = useRef({x: 150, y: 310, vx: 0, vy: 0, active: false});
  const slingshotRef = useRef<{dragging: boolean; px: number; py: number}>({dragging: false, px: 150, py: 310});
  const strikePlayedRef = useRef(false);
  const throwNumRef = useRef<1 | 2>(1);

  useEffect(() => {
    diceThemeRef.current = diceTheme;
  }, [diceTheme]);

  const tossDice = useCallback((count: number) => {
    const bodies: DiceBody[] = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 6;
      bodies.push({
        x: 90 + (i % 2) * 140 + (Math.random() - 0.5) * 30,
        y: 80 + Math.floor(i / 2) * 80,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        angle: Math.random() * Math.PI,
        vAngle: (Math.random() - 0.5) * 0.45,
        val: 1 + Math.floor(Math.random() * 6),
      });
    }
    diceBodiesRef.current = bodies;
    soundEngine.playDiceClack(0.9);
    soundEngine.vibrate(16);
    reportGameProgress('dice-bowling', 1);
  }, []);

  useEffect(() => {
    tossDice(diceCount);
  }, [diceCount, tossDice]);

  useEffect(() => {
    if (subMode !== 'dice') return;
    let rafId: number;
    const W = 340;
    const H = 240;
    const half = 25;

    const render = () => {
      const bodies = diceBodiesRef.current;
      let moving = false;

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 0.15) {
          moving = true;
          b.x += b.vx;
          b.y += b.vy;
          b.angle += b.vAngle;
          b.vx *= 0.965;
          b.vy *= 0.965;
          b.vAngle *= 0.95;

          if (spd > 1.4 && Math.random() < 0.14) {
            b.val = 1 + Math.floor(Math.random() * 6);
          }

          if (b.x < half + 12) {
            b.x = half + 12;
            b.vx = Math.abs(b.vx) * 0.78;
            soundEngine.playDiceClack(spd / 12);
          } else if (b.x > W - half - 12) {
            b.x = W - half - 12;
            b.vx = -Math.abs(b.vx) * 0.78;
            soundEngine.playDiceClack(spd / 12);
          }
          if (b.y < half + 12) {
            b.y = half + 12;
            b.vy = Math.abs(b.vy) * 0.78;
            soundEngine.playDiceClack(spd / 12);
          } else if (b.y > H - half - 12) {
            b.y = H - half - 12;
            b.vy = -Math.abs(b.vy) * 0.78;
            soundEngine.playDiceClack(spd / 12);
          }
        } else {
          b.vx = 0;
          b.vy = 0;
          b.vAngle = 0;
        }
      }

      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = half * 2.15;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) / 2;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const dvx = a.vx - b.vx;
            const dvy = a.vy - b.vy;
            const imp = dvx * nx + dvy * ny;
            if (imp > 0) {
              a.vx -= imp * nx * 0.85;
              a.vy -= imp * ny * 0.85;
              b.vx += imp * nx * 0.85;
              b.vy += imp * ny * 0.85;
              soundEngine.playDiceClack(0.6);
            }
          }
        }
      }

      if (!moving && bodies.length > 0) {
        setDiceSum(bodies.reduce((s, d) => s + d.val, 0));
      }

      const canvas = diceCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, W, H);
          ctx.fillStyle = '#065F46';
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 14;
          ctx.strokeRect(0, 0, W, H);

          const th = DICE_THEMES[diceThemeRef.current];
          bodies.forEach((d) => {
            ctx.save();
            ctx.translate(d.x, d.y);
            ctx.rotate(d.angle);
            ctx.fillStyle = th.fill;
            ctx.strokeStyle = th.border;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.roundRect(-half, -half, half * 2, half * 2, 10);
            ctx.fill();
            ctx.stroke();

            PIP_COORDS[d.val].forEach(([px, py]) => {
              ctx.fillStyle = d.val === 1 ? th.onePip : th.pip;
              ctx.beginPath();
              ctx.arc(px, py, d.val === 1 ? 6 : 4.2, 0, Math.PI * 2);
              ctx.fill();
            });
            ctx.restore();
          });
        }
      }

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [subMode]);

  const resetBowling = useCallback(() => {
    pinsRef.current = createPins();
    ballRef.current = {x: 150, y: 310, vx: 0, vy: 0, active: false};
    slingshotRef.current = {dragging: false, px: 150, py: 310};
    strikePlayedRef.current = false;
    throwNumRef.current = 1;
    setThrowNum(1);
    setKnockedCount(0);
    setThrowBanner(null);
  }, []);

  useEffect(() => {
    if (subMode !== 'bowling') return;
    let rafId: number;

    const render = () => {
      const ball = ballRef.current;
      const pins = pinsRef.current;

      if (ball.active) {
        ball.x += ball.vx;
        ball.y += ball.vy;

        if (ball.x < 46 || ball.x > 254) {
          ball.vx *= -0.7;
          ball.x = Math.max(46, Math.min(254, ball.x));
        }

        let newFallen = 0;
        pins.forEach((p) => {
          const dx = p.x - ball.x;
          const dy = p.y - ball.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 23) {
            if (!p.fallen) {
              p.fallen = true;
              newFallen++;
            }
            const nx = dx / (dist || 1);
            const ny = dy / (dist || 1);
            p.vx += nx * 4.6 + ball.vx * 0.35;
            p.vy += ny * 4.6 + ball.vy * 0.35;
          }
        });

        for (let i = 0; i < pins.length; i++) {
          if (!pins[i].fallen) continue;
          for (let j = 0; j < pins.length; j++) {
            if (i === j || pins[j].fallen) continue;
            const dx = pins[j].x - pins[i].x;
            const dy = pins[j].y - pins[i].y;
            if (Math.hypot(dx, dy) < 22 && Math.hypot(pins[i].vx, pins[i].vy) > 1.0) {
              pins[j].fallen = true;
              pins[j].vx = dx * 0.25;
              pins[j].vy = dy * 0.25;
              newFallen++;
            }
          }
        }

        if (newFallen > 0 && !strikePlayedRef.current) {
          strikePlayedRef.current = true;
          soundEngine.playPinStrike(newFallen + 4);
          soundEngine.vibrate([22, 20, 32]);
        }

        const totalDown = pins.filter((p) => p.fallen).length;
        setKnockedCount(totalDown);

        if (ball.y < -24) {
          ball.active = false;
          if (totalDown === 10) {
            setThrowBanner(
              throwNumRef.current === 1
                ? 'STRIKE! Hạ gục toàn bộ 10 pin ngay lượt 1!'
                : 'SPARE! Dọn sạch 10 pin ở lượt 2!',
            );
            soundEngine.playCelebrate();
            reportGameWin('dice-bowling', 1);
          } else if (throwNumRef.current === 1) {
            reportGameProgress('dice-bowling', 1);
            throwNumRef.current = 2;
            setThrowNum(2);
            setThrowBanner(`Đổ ${totalDown}/10 pin — Kéo ném lượt 2 để ăn SPARE!`);
            ball.x = 150;
            ball.y = 310;
            ball.vx = 0;
            ball.vy = 0;
            strikePlayedRef.current = false;
          } else {
            setThrowBanner(`Kết thúc ván: Đổ ${totalDown}/10 pin · Nhấn Xếp lại 10 pin!`);
          }
        }
      }

      pins.forEach((p) => {
        if (p.fallen) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.92;
          p.vy *= 0.92;
          p.angle = Math.min(Math.PI / 2, p.angle + 0.18);
        }
      });

      const canvas = bowlCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, 300, 360);
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(0, 0, 300, 360);

          ctx.fillStyle = '#64748B';
          ctx.fillRect(14, 0, 18, 360);
          ctx.fillRect(268, 0, 18, 360);

          const laneGrad = ctx.createLinearGradient(0, 0, 0, 360);
          laneGrad.addColorStop(0, '#F59E0B');
          laneGrad.addColorStop(1, '#FDE68A');
          ctx.fillStyle = laneGrad;
          ctx.fillRect(32, 0, 236, 360);

          ctx.strokeStyle = 'rgba(146, 64, 14, 0.16)';
          ctx.lineWidth = 2;
          for (let lx = 56; lx < 268; lx += 24) {
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, 360);
            ctx.stroke();
          }

          if (slingshotRef.current.dragging && !ball.active) {
            const dx = 150 - slingshotRef.current.px;
            const dy = 310 - slingshotRef.current.py;
            ctx.save();
            ctx.setLineDash([6, 6]);
            ctx.strokeStyle = '#F43F5E';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(slingshotRef.current.px, slingshotRef.current.py);
            ctx.lineTo(150 + dx * 3, 310 + dy * 3);
            ctx.stroke();
            ctx.restore();
          }

          pins.forEach((p) => {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#F43F5E';
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });

          const drawX = slingshotRef.current.dragging ? slingshotRef.current.px : ball.x;
          const drawY = slingshotRef.current.dragging ? slingshotRef.current.py : ball.y;
          if (drawY > -24 && (knockedCount < 10 || ball.active)) {
            ctx.beginPath();
            ctx.arc(drawX, drawY, 16, 0, Math.PI * 2);
            ctx.fillStyle = '#38BDF8';
            ctx.fill();
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#334155';
            ctx.stroke();
            ctx.fillStyle = '#0369A1';
            ctx.beginPath();
            ctx.arc(drawX - 4, drawY - 4, 2.3, 0, Math.PI * 2);
            ctx.arc(drawX + 3, drawY - 5, 2.3, 0, Math.PI * 2);
            ctx.arc(drawX, drawY + 1, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [subMode, knockedCount]);

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
        <button
          type="button"
          onClick={() => setSubMode('dice')}
          className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            subMode === 'dice' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
          }`}
        >
          Tung Xúc Xắc (1–4 viên)
        </button>
        <button
          type="button"
          onClick={() => setSubMode('bowling')}
          className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            subMode === 'bowling' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
          }`}
        >
          Bowling Mini 2.5D
        </button>
      </div>

      {subMode === 'dice' && (
        <div className="flex flex-col items-center gap-4 w-full max-w-md">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {([1, 2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setDiceCount(cnt)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  diceCount === cnt
                    ? 'bg-[var(--accent-primary)] text-white border-transparent'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
                }`}
              >
                {cnt} viên
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
            {(Object.keys(DICE_THEMES) as DiceTheme[]).map((dt) => (
              <button
                key={dt}
                type="button"
                onClick={() => setDiceTheme(dt)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                  diceTheme === dt ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
                }`}
              >
                {DICE_THEMES[dt].label}
              </button>
            ))}
          </div>

          <canvas
            ref={diceCanvasRef}
            width={340}
            height={240}
            onClick={() => tossDice(diceCount)}
            className="w-[320px] sm:w-[340px] h-auto rounded-3xl shadow-md cursor-pointer touch-none"
          />

          <div className="flex items-center gap-4">
            <div className="px-4 py-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-sm font-bold tabular-nums">
              Tổng điểm: {diceSum}
            </div>
            <button
              type="button"
              onClick={() => tossDice(diceCount)}
              className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Dices className="w-4 h-4" />
              <span>Lắc &amp; Tung</span>
            </button>
          </div>
        </div>
      )}

      {subMode === 'bowling' && (
        <div className="flex flex-col items-center gap-4 w-full max-w-md">
          <div className="flex items-center justify-between w-full px-2 text-sm font-bold">
            <span className="text-[var(--text-secondary)] tabular-nums">
              Lượt {throwNum}/2 · Pin đổ: {knockedCount}/10
            </span>
            <button
              type="button"
              onClick={resetBowling}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xếp lại 10 pin</span>
            </button>
          </div>

          <div className="relative">
            <canvas
              ref={bowlCanvasRef}
              width={300}
              height={360}
              onPointerDown={(e) => {
                if (ballRef.current.active || knockedCount === 10 || (throwNum === 2 && throwBanner?.includes('Kết thúc'))) return;
                setThrowBanner(null);
                e.currentTarget.setPointerCapture(e.pointerId);
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 300;
                const y = ((e.clientY - rect.top) / rect.height) * 360;
                slingshotRef.current = {dragging: true, px: Math.max(50, Math.min(250, x)), py: Math.max(260, Math.min(345, y))};
              }}
              onPointerMove={(e) => {
                if (!slingshotRef.current.dragging) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 300;
                const y = ((e.clientY - rect.top) / rect.height) * 360;
                slingshotRef.current.px = Math.max(46, Math.min(254, x));
                slingshotRef.current.py = Math.max(270, Math.min(350, y));
              }}
              onPointerUp={() => {
                if (!slingshotRef.current.dragging) return;
                const dx = 150 - slingshotRef.current.px;
                const dy = 310 - slingshotRef.current.py;
                slingshotRef.current.dragging = false;
                const pullDist = Math.hypot(dx, dy);
                if (pullDist < 8) {
                  ballRef.current = {x: 150, y: 310, vx: 0, vy: -8.5, active: true};
                } else {
                  const speed = Math.min(12.5, Math.max(5.5, pullDist * 0.22));
                  const angle = Math.atan2(dy, dx);
                  ballRef.current = {
                    x: slingshotRef.current.px,
                    y: slingshotRef.current.py,
                    vx: Math.cos(angle) * speed,
                    vy: -Math.abs(Math.sin(angle) * speed) - 2,
                    active: true,
                  };
                }
                soundEngine.playBowlingRoll();
                soundEngine.vibrate(18);
              }}
              className="rounded-3xl border-4 border-slate-700 shadow-md touch-none cursor-grab active:cursor-grabbing"
            />
            {throwBanner && (
              <div className="pointer-events-none absolute inset-x-3 top-3 rounded-2xl bg-rose-500 px-3 py-1.5 text-center text-xs font-bold text-white shadow">
                {throwBanner}
              </div>
            )}
          </div>

          <p className="text-xs text-[var(--text-muted)] text-center">
            Kéo quả bóng ra phía sau để căn hướng &amp; lực, sau đó thả tay để ném!
          </p>
        </div>
      )}
    </div>
  );
};
