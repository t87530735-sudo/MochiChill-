import React, {useState, useEffect} from 'react';
import {RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

interface FallingPetal {
  id: number;
  angleDeg: number;
  color: string;
}

const PETAL_MESSAGES = [
  'Hôm nay bạn đã rất cố gắng rồi, hãy thở thật nhẹ nhé!',
  'Mọi việc rồi sẽ trôi qua êm đềm như gió xuân.',
  'Một niềm vui nhỏ đang chờ bạn ở phía trước.',
  'Hãy mỉm cười vì bạn xứng đáng được bình yên.',
  'Năm mới 2027 sẽ mang thật nhiều may mắn đến với bạn!',
  'Tâm trí thư thái, mọi áp lực tan biến như cánh hoa bay.',
  'Bạn luôn tỏa sáng theo cách dịu dàng của riêng mình.',
  'Hít một hơi thật sâu, mọi lo âu đang nhẹ dần đi.',
];

const PETAL_THEMES = [
  {id: 'daisy', name: 'Cúc Trắng Nắng Mai', petalColor: '#FFFFFF', centerColor: '#FACC15'},
  {id: 'sakura', name: 'Hoa Đào Xuân', petalColor: '#FBCFE8', centerColor: '#F43F5E'},
  {id: 'sunflower', name: 'Hướng Dương Rực Rỡ', petalColor: '#FDE047', centerColor: '#78350F'},
];

const TOTAL_PETALS = 14;

export const FlowerPetalsGame: React.FC = () => {
  const [themeIdx, setThemeIdx] = useState(0);
  const [mode, setMode] = useState<'wish' | 'love'>('wish');
  const [petals, setPetals] = useState<number[]>(() => Array.from({length: TOTAL_PETALS}, (_, i) => i));
  const [falling, setFalling] = useState<FallingPetal[]>([]);
  const [lastMessage, setLastMessage] = useState<string>('Chạm nhẹ vào từng cánh hoa để bứt và thả bay trong gió');
  const [flowersPicked, setFlowersPicked] = useState(0);

  const flowerTheme = PETAL_THEMES[themeIdx];

  useEffect(() => {
    if (falling.length === 0) return;
    const t = setTimeout(() => {
      setFalling((prev) => prev.slice(1));
    }, 950);
    return () => clearTimeout(t);
  }, [falling]);

  const regrowFlower = () => {
    setPetals(Array.from({length: TOTAL_PETALS}, (_, i) => i));
    setFalling([]);
    setLastMessage('Bông hoa mới đã nở rộ tươi tắn!');
    soundEngine.playPop(5);
  };

  const pluckPetal = (petalIdx: number, e: React.MouseEvent<SVGElement>) => {
    if (!petals.includes(petalIdx)) return;
    const remaining = petals.filter((p) => p !== petalIdx);
    const pickedOrder = TOTAL_PETALS - remaining.length;

    setPetals(remaining);
    setFalling((prev) => [
      ...prev,
      {
        id: Date.now() + petalIdx,
        angleDeg: (petalIdx * 360) / TOTAL_PETALS,
        color: flowerTheme.petalColor,
      },
    ]);

    soundEngine.playPetalPluck(pickedOrder);
    soundEngine.vibrate(10);
    reportGameProgress('flower-petals', 1);

    if (mode === 'love') {
      setLastMessage(pickedOrder % 2 === 1 ? 'Yêu thương rất nhiều ♥' : 'Thương thầm nhẹ nhàng ♪');
    } else {
      setLastMessage(PETAL_MESSAGES[(pickedOrder + flowersPicked) % PETAL_MESSAGES.length]);
    }

    if (remaining.length === 0) {
      setFlowersPicked((c) => c + 1);
      soundEngine.playCelebrate();
      reportGameWin('flower-petals', 2, e.clientX, e.clientY);
      setLastMessage(
        mode === 'love'
          ? 'Cánh cuối cùng: Tràn đầy yêu thương & hạnh phúc!'
          : 'Tất cả cánh hoa đã bay theo gió — chúc bạn một ngày thật an lành!',
      );
    }
  };

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {PETAL_THEMES.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeIdx(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                idx === themeIdx
                  ? 'bg-[var(--accent-primary)] text-white border-transparent'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-primary)]'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'wish' ? 'love' : 'wish'))}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
          >
            {mode === 'wish' ? 'Chế độ: Lời chúc dịu êm' : 'Chế độ: Yêu – Thương'}
          </button>

          <button
            type="button"
            onClick={regrowFlower}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Trồng hoa mới</span>
          </button>
        </div>
      </div>

      {/* Khung bứt cánh hoa gỗ ấm */}
      <div className="relative w-full max-w-[380px] aspect-[4/4.4] rounded-[2rem] border-4 border-amber-300 dark:border-amber-800 bg-gradient-to-b from-amber-50 via-orange-50 to-amber-100 dark:from-slate-800 dark:to-amber-950/40 shadow-lg overflow-hidden flex flex-col items-center justify-center p-4">
        <div className="absolute top-4 right-4 text-xs font-bold text-amber-800 dark:text-amber-200 tabular-nums">
          Còn {petals.length}/{TOTAL_PETALS} cánh
        </div>

        <svg viewBox="0 0 240 280" className="w-full h-full max-h-[340px]">
          {/* Thân cây & Lá */}
          <path d="M120 120 Q116 175 120 220" stroke="#16A34A" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M120 185 Q92 172 86 156 Q108 158 120 176" fill="#22C55E" stroke="#15803D" strokeWidth="2" />
          <path d="M120 172 Q148 158 154 142 Q132 146 120 164" fill="#22C55E" stroke="#15803D" strokeWidth="2" />

          {/* Chậu hoa trắng */}
          <path d="M80 218 H160 L150 264 H90 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="3" strokeLinejoin="round" />
          <rect x="74" y="210" width="92" height="14" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />

          {/* Cánh hoa đang rơi */}
          {falling.map((fp) => (
            <g
              key={fp.id}
              style={{
                transform: 'translateY(110px) rotate(35deg)',
                opacity: 0,
                transition: 'transform 900ms ease-in, opacity 900ms ease-in',
              }}
            >
              <ellipse
                cx="120"
                cy="62"
                rx="13"
                ry="34"
                fill={fp.color}
                stroke="#94A3B8"
                strokeWidth="2"
                transform={`rotate(${fp.angleDeg} 120 110)`}
              />
            </g>
          ))}

          {/* Cánh hoa còn trên bông */}
          {petals.map((idx) => {
            const deg = (idx * 360) / TOTAL_PETALS;
            return (
              <ellipse
                key={idx}
                cx="120"
                cy="60"
                rx="13"
                ry="36"
                fill={flowerTheme.petalColor}
                stroke="#CBD5E1"
                strokeWidth="2.2"
                transform={`rotate(${deg} 120 110)`}
                onClick={(e) => pluckPetal(idx, e)}
                className="cursor-pointer hover:opacity-85 transition-opacity"
              />
            );
          })}

          {/* Nhụy hoa vàng */}
          <circle cx="120" cy="110" r="24" fill={flowerTheme.centerColor} stroke="#D97706" strokeWidth="3" />
          <circle cx="112" cy="105" r="2.6" fill="#78350F" opacity="0.7" />
          <circle cx="128" cy="105" r="2.6" fill="#78350F" opacity="0.7" />
          <path d="M114 114 Q120 120 126 114" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>

        {petals.length === 0 && (
          <button
            type="button"
            onClick={regrowFlower}
            className="cartoon-btn-primary absolute bottom-5 rounded-2xl px-5 py-2.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Trồng bông hoa mới</span>
          </button>
        )}
      </div>

      <div className="w-full rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-3 text-center">
        <p className="text-sm font-bold text-[var(--text-primary)]">{lastMessage}</p>
      </div>
    </div>
  );
};
