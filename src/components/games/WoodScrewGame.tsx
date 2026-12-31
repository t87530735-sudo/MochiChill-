import React, {useState} from 'react';
import {RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

interface ScrewHole {
  id: string;
  x: number; // 0..100 %
  y: number; // 0..100 %
}

interface PlankDef {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  borderColor: string;
  holeIds: string[];
}

interface LevelDef {
  id: number;
  name: string;
  holes: ScrewHole[];
  initialScrews: Record<string, boolean>; // holeId -> hasScrew
  planks: PlankDef[];
}

const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: 'Màn 1 · Thanh Gỗ Đan Chéo',
    holes: [
      {id: 'h1', x: 25, y: 26},
      {id: 'h2', x: 75, y: 26},
      {id: 'h3', x: 50, y: 50},
      {id: 'h4', x: 25, y: 74},
      {id: 'h5', x: 75, y: 74},
      {id: 'h6', x: 50, y: 18},
      {id: 'h7', x: 50, y: 82},
    ],
    initialScrews: {
      h1: true,
      h2: true,
      h3: true,
      h4: true,
      h5: true,
      h6: false,
      h7: false,
    },
    planks: [
      {id: 'p1', x1: 22, y1: 26, x2: 78, y2: 26, color: '#FBBF24', borderColor: '#B45309', holeIds: ['h1', 'h2']},
      {id: 'p2', x1: 25, y1: 24, x2: 75, y2: 76, color: '#FB923C', borderColor: '#9A3412', holeIds: ['h1', 'h3', 'h5']},
      {id: 'p3', x1: 75, y1: 24, x2: 25, y2: 76, color: '#F59E0B', borderColor: '#92400E', holeIds: ['h2', 'h3', 'h4']},
      {id: 'p4', x1: 22, y1: 74, x2: 78, y2: 74, color: '#FDE047', borderColor: '#A16207', holeIds: ['h4', 'h5']},
    ],
  },
  {
    id: 2,
    name: 'Màn 2 · Ngôi Nhà Gỗ Ấm Áp',
    holes: [
      {id: 'h1', x: 50, y: 20},
      {id: 'h2', x: 24, y: 45},
      {id: 'h3', x: 76, y: 45},
      {id: 'h4', x: 24, y: 76},
      {id: 'h5', x: 76, y: 76},
      {id: 'h6', x: 50, y: 45},
      {id: 'h7', x: 50, y: 76},
      {id: 'h8', x: 50, y: 60},
    ],
    initialScrews: {
      h1: true,
      h2: true,
      h3: true,
      h4: true,
      h5: true,
      h6: false,
      h7: false,
      h8: false,
    },
    planks: [
      {id: 'r1', x1: 50, y1: 18, x2: 22, y2: 47, color: '#F87171', borderColor: '#991B1B', holeIds: ['h1', 'h2']},
      {id: 'r2', x1: 50, y1: 18, x2: 78, y2: 47, color: '#FB7185', borderColor: '#9F1239', holeIds: ['h1', 'h3']},
      {id: 'w1', x1: 24, y1: 43, x2: 24, y2: 78, color: '#FBBF24', borderColor: '#92400E', holeIds: ['h2', 'h4']},
      {id: 'w2', x1: 76, y1: 43, x2: 76, y2: 78, color: '#F59E0B', borderColor: '#78350F', holeIds: ['h3', 'h5']},
      {id: 'b1', x1: 22, y1: 76, x2: 78, y2: 76, color: '#34D399', borderColor: '#065F46', holeIds: ['h4', 'h5']},
    ],
  },
  {
    id: 3,
    name: 'Màn 3 · Khung Đan Nâng Cao',
    holes: [
      {id: 'h1', x: 22, y: 24},
      {id: 'h2', x: 50, y: 24},
      {id: 'h3', x: 78, y: 24},
      {id: 'h4', x: 22, y: 52},
      {id: 'h5', x: 78, y: 52},
      {id: 'h6', x: 22, y: 78},
      {id: 'h7', x: 50, y: 78},
      {id: 'h8', x: 78, y: 78},
      {id: 'h9', x: 50, y: 52},
    ],
    initialScrews: {
      h1: true,
      h2: true,
      h3: true,
      h4: true,
      h5: true,
      h6: true,
      h7: false,
      h8: false,
      h9: false,
    },
    planks: [
      {id: 'a', x1: 20, y1: 24, x2: 80, y2: 24, color: '#60A5FA', borderColor: '#1E40AF', holeIds: ['h1', 'h2', 'h3']},
      {id: 'b', x1: 22, y1: 22, x2: 22, y2: 80, color: '#FBBF24', borderColor: '#92400E', holeIds: ['h1', 'h4', 'h6']},
      {id: 'c', x1: 20, y1: 52, x2: 80, y2: 52, color: '#F472B6', borderColor: '#9D174D', holeIds: ['h4', 'h5']},
      {id: 'd', x1: 78, y1: 22, x2: 78, y2: 54, color: '#34D399', borderColor: '#065F46', holeIds: ['h3', 'h5']},
      {id: 'e', x1: 50, y1: 22, x2: 22, y2: 78, color: '#FDBA74', borderColor: '#9A3412', holeIds: ['h2', 'h6']},
    ],
  },
];

export const WoodScrewGame: React.FC = () => {
  const [levelIdx, setLevelIdx] = useState(0);
  const level = LEVELS[levelIdx];
  const [screws, setScrews] = useState<Record<string, boolean>>(() => ({...level.initialScrews}));
  const [selectedHole, setSelectedHole] = useState<string | null>(null);
  const [droppedIds, setDroppedIds] = useState<string[]>([]);

  const loadLevel = (idx: number) => {
    const lv = LEVELS[idx];
    setLevelIdx(idx);
    setScrews({...lv.initialScrews});
    setSelectedHole(null);
    setDroppedIds([]);
  };

  const remainingPlanks = level.planks.filter((p) => !droppedIds.includes(p.id));
  const allCleared = remainingPlanks.length === 0;

  const isHoleBlockedByPlank = (_holeId: string, nextScrews: Record<string, boolean>, nextDropped: string[]): boolean => {
    // Lỗ trống trên thanh gỗ chỉ dùng được nếu không có thanh gỗ nào đang nằm chưa rơi che mất lỗ (đơn giản hóa thân thiện: chỉ các lỗ trong danh sách holes sẵn có trên bảng luôn mở trừ khi có ốc rồi)
    void nextScrews;
    void nextDropped;
    return false;
  };

  const handleHoleClick = (holeId: string, e: React.MouseEvent<HTMLButtonElement>) => {
    if (allCleared) return;
    const hasScrew = Boolean(screws[holeId]);

    if (selectedHole === null) {
      if (!hasScrew) return;
      setSelectedHole(holeId);
      soundEngine.playScrewTurn(true);
      soundEngine.vibrate(10);
      return;
    }

    if (selectedHole === holeId) {
      setSelectedHole(null);
      return;
    }

    if (hasScrew) {
      setSelectedHole(holeId);
      soundEngine.playScrewTurn(true);
      return;
    }

    if (isHoleBlockedByPlank(holeId, screws, droppedIds)) return;

    const nextScrews = {...screws, [selectedHole]: false, [holeId]: true};
    // Kiểm tra thanh gỗ nào không còn con ốc nào giữ (tất cả lỗ của thanh gỗ đều không có ốc) -> rơi xuống!
    const newlyDropped: string[] = [];
    for (const plank of level.planks) {
      if (droppedIds.includes(plank.id)) continue;
      const held = plank.holeIds.some((hid) => nextScrews[hid]);
      if (!held) {
        newlyDropped.push(plank.id);
      }
    }

    const updatedDropped = [...droppedIds, ...newlyDropped];
    setScrews(nextScrews);
    setDroppedIds(updatedDropped);
    setSelectedHole(null);
    soundEngine.playScrewTurn(false);
    if (newlyDropped.length > 0) {
      setTimeout(() => soundEngine.playToothClick(), 110);
      reportGameProgress('wood-screw', newlyDropped.length);
    }

    if (updatedDropped.length === level.planks.length) {
      soundEngine.playCelebrate();
      reportGameWin('wood-screw', 3, e.clientX, e.clientY);
    }
  };

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {LEVELS.map((lv, idx) => (
            <button
              key={lv.id}
              type="button"
              onClick={() => loadLevel(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                idx === levelIdx
                  ? 'bg-[var(--accent-primary)] text-white border-transparent'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-primary)]'
              }`}
            >
              Màn {lv.id}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => loadLevel(levelIdx)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Làm lại</span>
        </button>
      </div>

      {/* Bảng gỗ nền */}
      <div className="relative w-full aspect-square max-w-[390px] rounded-[2rem] border-4 border-amber-900/70 bg-gradient-to-br from-amber-100 via-amber-200 to-orange-100 dark:from-amber-950 dark:via-stone-900 dark:to-amber-900 shadow-lg overflow-hidden">
        {/* Các lỗ ốc cố định trên bảng */}
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {level.holes.map((h) => (
            <circle
              key={`hole-${h.id}`}
              cx={h.x}
              cy={h.y}
              r="3.8"
              fill="#451A03"
              fillOpacity="0.65"
              stroke="#78350F"
              strokeWidth="0.9"
            />
          ))}

          {/* Các thanh gỗ */}
          {level.planks.map((plank) => {
            const isDropped = droppedIds.includes(plank.id);
            const dx = plank.x2 - plank.x1;
            const dy = plank.y2 - plank.y1;
            const len = Math.hypot(dx, dy);
            const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
            return (
              <g
                key={plank.id}
                style={{
                  transform: isDropped ? 'translateY(115px) rotate(12deg)' : 'translateY(0px)',
                  opacity: isDropped ? 0 : 1,
                  transition: 'transform 450ms cubic-bezier(0.3, 0, 0.8, 0.4), opacity 420ms ease',
                  transformOrigin: `${plank.x1}px ${plank.y1}px`,
                }}
              >
                <g transform={`translate(${plank.x1}, ${plank.y1}) rotate(${angle})`}>
                  <rect
                    x={-5}
                    y={-5.5}
                    width={len + 10}
                    height={11}
                    rx={5.5}
                    fill={plank.color}
                    stroke={plank.borderColor}
                    strokeWidth={1.3}
                  />
                  <line
                    x1={2}
                    y1={-2}
                    x2={len - 2}
                    y2={-2}
                    stroke="#FFFFFF"
                    strokeOpacity={0.38}
                    strokeWidth={1.2}
                    strokeLinecap="round"
                  />
                </g>
              </g>
            );
          })}
        </svg>

        {/* Nút tương tác từng lỗ / con ốc */}
        {level.holes.map((h) => {
          const hasScrew = Boolean(screws[h.id]);
          const isSelected = selectedHole === h.id;
          return (
            <button
              key={h.id}
              type="button"
              onClick={(e) => handleHoleClick(h.id, e)}
              aria-label={hasScrew ? `Tháo ốc tại lỗ ${h.id}` : `Gắn ốc vào lỗ trống ${h.id}`}
              style={{
                left: `${h.x}%`,
                top: `${h.y}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                hasScrew
                  ? isSelected
                    ? 'scale-125 -translate-y-[65%] z-20'
                    : 'hover:scale-110 z-10'
                  : selectedHole
                    ? 'ring-2 ring-emerald-500/80 bg-emerald-400/20 hover:scale-110 z-10'
                    : 'z-0'
              }`}
            >
              {hasScrew && (
                <span
                  className={`w-7 h-7 rounded-full border-2 shadow-sm flex items-center justify-center text-xs font-black ${
                    isSelected
                      ? 'bg-sky-300 border-sky-700 text-sky-900 ring-4 ring-sky-400/40'
                      : 'bg-slate-200 border-slate-600 text-slate-700'
                  }`}
                >
                  +
                </span>
              )}
            </button>
          );
        })}
      </div>

      {allCleared ? (
        <div className="w-full rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-500 shrink-0" />
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
              Tất cả thanh gỗ đã rơi xuống gọn gàng!
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadLevel((levelIdx + 1) % LEVELS.length)}
            className="cartoon-btn-primary rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
          >
            {levelIdx + 1 < LEVELS.length ? 'Màn tiếp theo →' : 'Chơi lại từ Màn 1'}
          </button>
        </div>
      ) : (
        <p className="text-xs text-[var(--text-muted)] text-center">
          Chạm vào một con ốc vít để tháo lên, rồi chạm vào một lỗ trống tối màu để vặn vào. Còn {remainingPlanks.length} thanh gỗ.
        </p>
      )}
    </div>
  );
};
