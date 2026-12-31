import React, {useState, useRef} from 'react';
import {RotateCcw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

const TOTAL_TEETH = 12;

function pickBadTooth() {
  return Math.floor(Math.random() * TOTAL_TEETH);
}

export const CrocodileGame: React.FC = () => {
  const [badTooth, setBadTooth] = useState<number>(() => pickBadTooth());
  const [pressedTeeth, setPressedTeeth] = useState<boolean[]>(() => Array(TOTAL_TEETH).fill(false));
  const [snapped, setSnapped] = useState(false);
  const [twoPlayerMode, setTwoPlayerMode] = useState(false);
  const [turnPlayer, setTurnPlayer] = useState<1 | 2>(1);
  const [safeClicks, setSafeClicks] = useState(0);
  const [eyeOffset, setEyeOffset] = useState<{dx: number; dy: number}>({dx: 0, dy: 0});
  const svgRef = useRef<SVGSVGElement | null>(null);

  const resetRound = () => {
    setBadTooth(pickBadTooth());
    setPressedTeeth(Array(TOTAL_TEETH).fill(false));
    setSnapped(false);
    setTurnPlayer(1);
    setSafeClicks(0);
    soundEngine.playPop(2);
  };

  const handleToothPress = (index: number) => {
    if (snapped || pressedTeeth[index]) return;

    const next = [...pressedTeeth];
    next[index] = true;
    setPressedTeeth(next);

    if (index === badTooth) {
      setSnapped(true);
      soundEngine.playCrocSnap();
      soundEngine.vibrate([35, 25, 45]);
    } else {
      soundEngine.playToothClick();
      soundEngine.vibrate(14);
      const nextSafe = safeClicks + 1;
      setSafeClicks(nextSafe);
      if (nextSafe >= TOTAL_TEETH - 1) {
        soundEngine.playCelebrate();
        reportGameWin('crocodile', 1);
      } else {
        reportGameProgress('crocodile', 1);
      }
      if (twoPlayerMode) {
        setTurnPlayer((p) => (p === 1 ? 2 : 1));
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current || snapped) return;
    const rect = svgRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setEyeOffset({
      dx: Math.max(-5, Math.min(5, nx * 5.5)),
      dy: Math.max(-4, Math.min(4, ny * 4.5)),
    });
  };

  // 12 chiếc răng xếp vòng cung hàm dưới
  const teethLayout = [
    {x: 48, y: 178, rot: -18},
    {x: 68, y: 196, rot: -14},
    {x: 90, y: 210, rot: -10},
    {x: 112, y: 220, rot: -7},
    {x: 135, y: 226, rot: -4},
    {x: 158, y: 230, rot: -1},
    {x: 182, y: 230, rot: 1},
    {x: 205, y: 226, rot: 4},
    {x: 228, y: 220, rot: 7},
    {x: 250, y: 210, rot: 10},
    {x: 272, y: 196, rot: 14},
    {x: 292, y: 178, rot: 18},
  ];

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      {/* Chế độ chơi */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
          <button
            type="button"
            onClick={() => {
              setTwoPlayerMode(false);
              resetRound();
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              !twoPlayerMode ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            1 Người thử vận may
          </button>
          <button
            type="button"
            onClick={() => {
              setTwoPlayerMode(true);
              resetRound();
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              twoPlayerMode ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            Luân phiên 2 người
          </button>
        </div>

        <div className="px-3.5 py-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-xs font-bold text-[var(--text-primary)] tabular-nums">
          {snapped
            ? twoPlayerMode
              ? `Haha! Người chơi ${turnPlayer} trúng răng nhạy rồi!`
              : 'Hihi! Cá sấu sập hàm trúng bạn rồi!'
            : twoPlayerMode
              ? `Lượt Người chơi ${turnPlayer} · An toàn: ${safeClicks}`
              : `Đã bấm an toàn: ${safeClicks}/${TOTAL_TEETH - 1}`}
        </div>
      </div>

      {/* Cá sấu hoạt hình mắt liếc theo con trỏ */}
      <div className={`relative w-full max-w-sm transition-transform duration-150 ${snapped ? 'scale-[1.03]' : ''}`}>
        <svg
          ref={svgRef}
          viewBox="0 0 340 310"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setEyeOffset({dx: 0, dy: 0})}
          className="w-full h-auto drop-shadow-md touch-none"
        >
          {/* Khoang miệng */}
          <ellipse cx="170" cy="188" rx="138" ry="86" fill="#FB7185" stroke="#334155" strokeWidth="6" />
          <ellipse cx="170" cy="204" rx="95" ry="48" fill="#F43F5E" />

          {/* 12 chiếc răng hàm dưới */}
          {teethLayout.map((t, idx) => {
            const isPressed = pressedTeeth[idx];
            const isTrap = snapped && idx === badTooth;
            return (
              <g
                key={idx}
                transform={`translate(${t.x}, ${t.y}) rotate(${t.rot})`}
                onClick={() => handleToothPress(idx)}
                className={snapped || isPressed ? 'cursor-default' : 'cursor-pointer'}
              >
                <rect x="-12" y="-28" width="24" height="42" fill="transparent" />
                <path
                  d={isPressed ? 'M-9 0 L-7 -5 L7 -5 L9 0 Z' : 'M-9 4 L-6 -23 Q0 -29 6 -23 L9 4 Z'}
                  fill={isTrap ? '#FEF08A' : '#FFFFFF'}
                  stroke="#334155"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                  className="transition-all duration-150"
                />
              </g>
            );
          })}

          {/* Hàm dưới */}
          <path
            d="M30 190 Q46 286 170 286 Q294 286 310 190 Q260 250 170 250 Q80 250 30 190 Z"
            fill="#34D399"
            stroke="#334155"
            strokeWidth="6"
            strokeLinejoin="round"
          />

          {/* Hàm trên */}
          <g
            style={{
              transform: snapped ? 'translateY(82px)' : 'translateY(0px)',
              transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {[-95, -55, -18, 18, 55, 95].map((dx, i) => (
              <path
                key={i}
                d={`M${170 + dx - 10} 118 L${170 + dx} 142 L${170 + dx + 10} 118 Z`}
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            ))}

            <path
              d="M30 124 Q36 52 170 52 Q304 52 310 124 Q245 104 170 104 Q95 104 30 124 Z"
              fill="#34D399"
              stroke="#334155"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <circle cx="138" cy="92" r="5" fill="#065F46" />
            <circle cx="202" cy="92" r="5" fill="#065F46" />

            {/* Mắt cá sấu */}
            <circle cx="114" cy="54" r="24" fill="#34D399" stroke="#334155" strokeWidth="5.5" />
            <circle cx="226" cy="54" r="24" fill="#34D399" stroke="#334155" strokeWidth="5.5" />
            <circle cx="114" cy="54" r="16" fill="#FFFFFF" stroke="#334155" strokeWidth="3.5" />
            <circle cx="226" cy="54" r="16" fill="#FFFFFF" stroke="#334155" strokeWidth="3.5" />

            {snapped ? (
              /* Nheo mắt cười tinh nghịch khi sập hàm */
              <>
                <path d="M104 56 Q114 44 124 56" fill="none" stroke="#334155" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M216 56 Q226 44 236 56" fill="none" stroke="#334155" strokeWidth="4.5" strokeLinecap="round" />
              </>
            ) : (
              /* Con ngươi liếc theo ngón tay/con trỏ */
              <>
                <circle cx={114 + eyeOffset.dx} cy={54 + eyeOffset.dy} r="7" fill="#334155" />
                <circle cx={226 + eyeOffset.dx} cy={54 + eyeOffset.dy} r="7" fill="#334155" />
                <circle cx={112 + eyeOffset.dx} cy={51 + eyeOffset.dy} r="2.5" fill="#FFF" />
                <circle cx={224 + eyeOffset.dx} cy={51 + eyeOffset.dy} r="2.5" fill="#FFF" />
              </>
            )}
          </g>
        </svg>
      </div>

      <button
        type="button"
        onClick={resetRound}
        className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        <span>{snapped ? 'Mở lại hàm & Chơi ván mới' : 'Đặt lại răng'}</span>
      </button>
    </div>
  );
};
