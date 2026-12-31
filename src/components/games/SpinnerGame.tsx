import React, {useState, useRef, useEffect} from 'react';
import {RotateCw, Hand} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress} from '../../utils/gameProgress';

type SpinnerShape = 'tri' | 'gear' | 'star' | 'ring';
type SpinnerTheme = 'chrome' | 'neon' | 'pastel' | 'brass' | 'frost' | 'sakura';

const THEMES: Record<
  SpinnerTheme,
  {label: string; p1: string; p2: string; core: string; glow?: string; metallic: boolean}
> = {
  chrome: {label: 'Kim loại Chrome', p1: '#CBD5E1', p2: '#94A3B8', core: '#F8FAFC', metallic: true},
  neon: {
    label: 'Neon Phát Sáng',
    p1: '#22D3EE',
    p2: '#E879F9',
    core: '#FDE047',
    glow: 'rgba(34, 211, 238, 0.45)',
    metallic: false,
  },
  pastel: {label: 'Pastel Cầu Vồng', p1: '#93C5FD', p2: '#F9A8D4', core: '#FDE68A', metallic: false},
  brass: {label: 'Vàng Đồng Cổ', p1: '#D97706', p2: '#F59E0B', core: '#FEF3C7', metallic: true},
  frost: {
    label: 'Băng Tuyết Noel',
    p1: '#38BDF8',
    p2: '#F43F5E',
    core: '#FFFFFF',
    glow: 'rgba(56, 189, 248, 0.38)',
    metallic: true,
  },
  sakura: {label: 'Hoa Đào Xuân', p1: '#F9A8D4', p2: '#FDE047', core: '#FFF1F2', metallic: false},
};

export const SpinnerGame: React.FC = () => {
  const [shape, setShape] = useState<SpinnerShape>('tri');
  const [theme, setTheme] = useState<SpinnerTheme>('pastel');
  const [angle, setAngle] = useState(0);
  const [trailAngles, setTrailAngles] = useState<number[]>([]);
  const [rpm, setRpm] = useState(0);
  const [bestSpinSec, setBestSpinSec] = useState(0);
  const [currentSpinSec, setCurrentSpinSec] = useState(0);

  const angleRef = useRef(0);
  const velRef = useRef(0);
  const pointerDownRef = useRef(false);
  const movedRef = useRef(false);
  const brakingRef = useRef(false);
  const lastPointerAngleRef = useRef(0);
  const tickAccumRef = useRef(0);
  const spinStartRef = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    let rafId: number;
    const loop = () => {
      // Nếu đang chạm giữ đứng yên hoặc nhấn nút hãm phanh -> giảm tốc từ từ
      if (brakingRef.current || (pointerDownRef.current && !movedRef.current)) {
        velRef.current *= 0.87;
        angleRef.current += velRef.current;
      } else if (!pointerDownRef.current) {
        velRef.current *= 0.991;
        angleRef.current += velRef.current;
      }

      if (Math.abs(velRef.current) < 0.04) {
        velRef.current = 0;
        spinStartRef.current = null;
      } else {
        if (!spinStartRef.current) spinStartRef.current = performance.now();
        const sec = (performance.now() - spinStartRef.current) / 1000;
        setCurrentSpinSec(sec);
        setBestSpinSec((b) => Math.max(b, sec));
      }

      tickAccumRef.current += Math.abs(velRef.current);
      if (tickAccumRef.current >= 55 && Math.abs(velRef.current) > 1.0) {
        tickAccumRef.current = 0;
        soundEngine.playSpinnerTick(
          Math.min(1, Math.abs(velRef.current) / 34),
          THEMES[themeRef.current].metallic,
        );
      }

      const speed = Math.abs(velRef.current);
      if (speed > 10) {
        setTrailAngles([
          (angleRef.current - velRef.current * 0.45) % 360,
          (angleRef.current - velRef.current * 0.9) % 360,
        ]);
      } else {
        setTrailAngles([]);
      }

      setAngle(angleRef.current % 360);
      setRpm(Math.round(speed * 11));
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const getPointerAngle = (clientX: number, clientY: number) => {
    if (!svgRef.current) return 0;
    const rect = svgRef.current.getBoundingClientRect();
    return (
      (Math.atan2(clientY - (rect.top + rect.height / 2), clientX - (rect.left + rect.width / 2)) *
        180) /
      Math.PI
    );
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerDownRef.current = true;
    movedRef.current = false;
    brakingRef.current = false;
    lastPointerAngleRef.current = getPointerAngle(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointerDownRef.current) return;
    const cur = getPointerAngle(e.clientX, e.clientY);
    let delta = cur - lastPointerAngleRef.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    if (Math.abs(delta) > 1.2) {
      movedRef.current = true;
      angleRef.current += delta;
      velRef.current = delta * 1.55;
      if (!spinStartRef.current) spinStartRef.current = performance.now();
    }
    lastPointerAngleRef.current = cur;
  };

  const handlePointerUp = () => {
    if (movedRef.current) reportGameProgress('spinner', 1);
    pointerDownRef.current = false;
    movedRef.current = false;
  };

  const boostSpin = (reverse = false) => {
    const dir = reverse ? (velRef.current >= 0 ? -1 : 1) : velRef.current >= 0 ? 1 : -1;
    velRef.current = dir * Math.min(54, Math.abs(velRef.current) + 26);
    if (!spinStartRef.current) spinStartRef.current = performance.now();
    soundEngine.playSpinnerTick(0.95, THEMES[theme].metallic);
    soundEngine.vibrate(15);
    reportGameProgress('spinner', 1);
  };

  const colors = THEMES[theme];

  const renderBlades = (rotAngle: number, opacity = 1) => (
    <g transform={`rotate(${rotAngle} 110 110)`} opacity={opacity}>
      {shape === 'tri' &&
        [0, 120, 240].map((rot) => (
          <g key={rot} transform={`rotate(${rot} 110 110)`}>
            <rect x="94" y="34" width="32" height="76" rx="16" fill={colors.p1} stroke="#334155" strokeWidth="5" />
            <circle cx="110" cy="40" r="24" fill={colors.p1} stroke="#334155" strokeWidth="5" />
            <circle cx="110" cy="40" r="11" fill={colors.p2} stroke="#334155" strokeWidth="4" />
          </g>
        ))}

      {shape === 'gear' && (
        <>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((rot) => (
            <rect
              key={rot}
              x="97"
              y="16"
              width="26"
              height="26"
              rx="6"
              fill={colors.p2}
              stroke="#334155"
              strokeWidth="4.5"
              transform={`rotate(${rot} 110 110)`}
            />
          ))}
          <circle cx="110" cy="110" r="68" fill={colors.p1} stroke="#334155" strokeWidth="5.5" />
          {[0, 90, 180, 270].map((rot) => (
            <circle
              key={rot}
              cx="110"
              cy="62"
              r="11"
              fill="#FFF"
              stroke="#334155"
              strokeWidth="4"
              transform={`rotate(${rot} 110 110)`}
            />
          ))}
        </>
      )}

      {shape === 'star' &&
        [0, 72, 144, 216, 288].map((rot) => (
          <g key={rot} transform={`rotate(${rot} 110 110)`}>
            <path
              d="M110 16 L126 76 L94 76 Z"
              fill={rot % 144 === 0 ? colors.p1 : colors.p2}
              stroke="#334155"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <circle cx="110" cy="46" r="6.5" fill="#FFF" stroke="#334155" strokeWidth="3.5" />
          </g>
        ))}

      {shape === 'ring' && (
        <>
          <circle cx="110" cy="110" r="78" fill="none" stroke="#334155" strokeWidth="24" />
          <circle cx="110" cy="110" r="78" fill="none" stroke={colors.p1} strokeWidth="15" />
          {[0, 60, 120, 180, 240, 300].map((rot) => (
            <circle
              key={rot}
              cx="110"
              cy="32"
              r="7"
              fill={rot % 120 === 0 ? colors.core : colors.p2}
              stroke="#334155"
              strokeWidth="3"
              transform={`rotate(${rot} 110 110)`}
            />
          ))}
          <line x1="36" y1="110" x2="184" y2="110" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
          <line x1="36" y1="110" x2="184" y2="110" stroke={colors.p2} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </g>
  );

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
          {(
            [
              {id: 'tri', label: '3 Cánh'},
              {id: 'gear', label: 'Bánh Răng'},
              {id: 'star', label: 'Ngôi Sao 5 Cánh'},
              {id: 'ring', label: 'Nhẫn Xoay'},
            ] as {id: SpinnerShape; label: string}[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setShape(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                shape === item.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
          {(Object.keys(THEMES) as SpinnerTheme[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                theme === t
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {THEMES[t].label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`relative flex items-center justify-center w-72 h-72 sm:w-80 sm:h-80 rounded-full border-2 border-dashed border-[var(--border-cartoon)] transition-colors ${
          theme === 'neon' ? 'bg-slate-950' : 'bg-[var(--bg-elevated)]'
        }`}
      >
        {colors.glow && rpm > 80 && (
          <div
            style={{backgroundColor: colors.glow}}
            className="pointer-events-none absolute inset-6 rounded-full blur-xl opacity-70"
          />
        )}

        <svg
          ref={svgRef}
          viewBox="0 0 220 220"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 w-64 h-64 sm:w-72 sm:h-72 touch-none cursor-grab active:cursor-grabbing"
        >
          {trailAngles.map((ta, idx) => (
            <React.Fragment key={idx}>{renderBlades(ta, idx === 0 ? 0.25 : 0.12)}</React.Fragment>
          ))}

          {renderBlades(angle, 1)}

          <circle cx="110" cy="110" r="24" fill={colors.core} stroke="#334155" strokeWidth="5" />
          <circle cx="102" cy="107" r="3" fill="#334155" />
          <circle cx="118" cy="107" r="3" fill="#334155" />
          <path d="M104 116 Q110 121 116 116" fill="none" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
        <div className="px-3.5 py-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] tabular-nums">
          Tốc độ: {rpm} RPM
        </div>
        <div className="px-3.5 py-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] tabular-nums">
          Đang quay: {currentSpinSec.toFixed(1)}s · Kỷ lục: {bestSpinSec.toFixed(1)}s
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => boostSpin(false)}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
          <span>Quay mạnh</span>
        </button>

        <button
          type="button"
          onClick={() => boostSpin(true)}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
        >
          <span>Đảo chiều</span>
        </button>

        <button
          type="button"
          onPointerDown={() => {
            brakingRef.current = true;
          }}
          onPointerUp={() => {
            brakingRef.current = false;
          }}
          onPointerLeave={() => {
            brakingRef.current = false;
          }}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer touch-none"
        >
          <Hand className="w-4 h-4" />
          <span>Giữ để hãm phanh</span>
        </button>
      </div>
    </div>
  );
};
