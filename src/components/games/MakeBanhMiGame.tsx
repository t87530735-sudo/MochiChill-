import React, {useRef, useState} from 'react';
import {RotateCcw, Flame, Utensils, Sparkles, Check} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type BreadKind = 'classic' | 'sesame' | 'charcoal';

interface ToppingItem {
  id: string;
  name: string;
  group: 'spread' | 'protein' | 'veggie' | 'sauce';
  color: string;
  accent: string;
  glyph: string;
}

const BREADS: Array<{id: BreadKind; name: string; crust: string; inner: string}> = [
  {id: 'classic', name: 'Bánh mì truyền thống', crust: '#D98E32', inner: '#FEF3C7'},
  {id: 'sesame', name: 'Bánh mì mè vàng', crust: '#C87E25', inner: '#FDEFC9'},
  {id: 'charcoal', name: 'Bánh mì tinh than tre', crust: '#334155', inner: '#94A3B8'},
];

const TOPPINGS: ToppingItem[] = [
  {id: 'pate', name: 'Pate gan', group: 'spread', color: '#8C5A44', accent: '#6B3E2E', glyph: '🟤'},
  {id: 'butter', name: 'Bơ trứng gà', group: 'spread', color: '#FDE047', accent: '#FACC15', glyph: '🧈'},
  {id: 'mayo', name: 'Mayonnaise', group: 'spread', color: '#FFFBEB', accent: '#FDE68A', glyph: '🤍'},
  {id: 'cha-lua', name: 'Chả lụa', group: 'protein', color: '#F5D0C5', accent: '#E5B2A3', glyph: '🍖'},
  {id: 'thit-nuong', name: 'Thịt nướng sả', group: 'protein', color: '#9A3412', accent: '#EA580C', glyph: '🥩'},
  {id: 'op-la', name: 'Trứng ốp la', group: 'protein', color: '#FFFFFF', accent: '#F59E0B', glyph: '🍳'},
  {id: 'xiu-mai', name: 'Xíu mại', group: 'protein', color: '#B45309', accent: '#DC2626', glyph: '🧆'},
  {id: 'cucumber', name: 'Dưa leo', group: 'veggie', color: '#4ADE80', accent: '#15803D', glyph: '🥒'},
  {id: 'pickle', name: 'Đồ chua', group: 'veggie', color: '#FB923C', accent: '#FEF3C7', glyph: '🥕'},
  {id: 'cilantro', name: 'Ngò rí', group: 'veggie', color: '#16A34A', accent: '#14532D', glyph: '🌿'},
  {id: 'chili', name: 'Ớt tươi', group: 'veggie', color: '#EF4444', accent: '#991B1B', glyph: '🌶️'},
  {id: 'soy', name: 'Nước tương', group: 'sauce', color: '#451A03', accent: '#78350F', glyph: '🫗'},
  {id: 'chili-sauce', name: 'Tương ớt', group: 'sauce', color: '#DC2626', accent: '#F97316', glyph: '🔥'},
];

interface Crumb {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
}

export const MakeBanhMiGame: React.FC = () => {
  const [bread, setBread] = useState<BreadKind>('classic');
  const [sliced, setSliced] = useState(false);
  const [toastLevel, setToastLevel] = useState(1); // 0 soft, 1 golden crispy, 2 well-toasted
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [wrapped, setWrapped] = useState(false);
  const [bites, setBites] = useState(0);
  const [crumbs, setCrumbs] = useState<Crumb[]>([]);
  const [lastFeedback, setLastFeedback] = useState('Bắt đầu bằng cách chọn ổ bánh mì rồi rạch đôi nhé!');
  const [toasting, setToasting] = useState(false);
  const crumbIdRef = useRef(1);

  const selectedBread = BREADS.find((b) => b.id === bread) ?? BREADS[0];

  const toggleTopping = (item: ToppingItem) => {
    if (!sliced) {
      soundEngine.playUiTap(0.8);
      setLastFeedback('Hãy bấm "Rạch đôi ổ bánh" trước khi kẹp nhân!');
      return;
    }
    if (wrapped && bites === 0) {
      setWrapped(false);
    }
    setAddedIds((prev) => {
      if (prev.includes(item.id)) {
        soundEngine.playUiTap(0.85);
        setLastFeedback(`Đã lấy bớt ${item.name}.`);
        return prev.filter((id) => id !== item.id);
      }
      soundEngine.playPuzzleSnap(true);
      reportGameProgress('make-banh-mi', 1);
      setLastFeedback(`Đã thêm ${item.name} thơm lừng!`);
      return [...prev, item.id];
    });
  };

  const handleSlice = () => {
    if (sliced) return;
    soundEngine.playWoodenFish();
    setSliced(true);
    setLastFeedback('Rạch giòn rụm! Giờ phết pate, bơ và kẹp nhân yêu thích nào.');
    reportGameProgress('make-banh-mi', 1);
  };

  const handleToast = () => {
    if (toasting) return;
    setToasting(true);
    soundEngine.playDiceClack(0.6);
    setLastFeedback('Đang nướng giòn trong lò than hồng...');
    window.setTimeout(() => {
      setToastLevel((lv) => (lv + 1) % 3);
      setToasting(false);
      soundEngine.playCelebrate();
      setLastFeedback('Ổ bánh nóng giòn tỏa mùi thơm nức!');
    }, 650);
  };

  const handleTakeBite = () => {
    if (!sliced) {
      handleSlice();
      return;
    }
    if (bites >= 5) {
      reset();
      return;
    }
    soundEngine.playDiceClack(1.0);
    const nextBites = bites + 1;
    setBites(nextBites);
    if (nextBites === 5) reportGameWin('make-banh-mi', 2);
    else reportGameProgress('make-banh-mi', 2);

    const newCrumbs: Crumb[] = Array.from({length: 8}, (_, i) => ({
      id: crumbIdRef.current++,
      x: 50 + (Math.random() - 0.5) * 30,
      y: 45 + (Math.random() - 0.5) * 16,
      dx: (Math.random() - 0.5) * 80,
      dy: -15 - Math.random() * 30,
      color: i % 2 === 0 ? selectedBread.crust : '#FDE68A',
    }));
    const ids = new Set(newCrumbs.map((c) => c.id));
    setCrumbs((prev) => [...prev, ...newCrumbs]);
    window.setTimeout(() => {
      setCrumbs((prev) => prev.filter((c) => !ids.has(c.id)));
    }, 650);

    if (nextBites === 5) {
      soundEngine.playCelebrate();
      setLastFeedback('Ngon hết sẩy! Bạn đã thưởng thức trọn vẹn ổ bánh mì Sài Gòn!');
    } else {
      setLastFeedback(`Rộp rộp! Miếng thứ ${nextBites}/5 — giòn rụm béo ngậy!`);
    }
  };

  const reset = () => {
    soundEngine.playUiTap(1.05);
    setSliced(false);
    setAddedIds([]);
    setWrapped(false);
    setBites(0);
    setToastLevel(1);
    setLastFeedback('Ổ bánh mới ra lò! Chọn loại bánh và rạch đôi nhé.');
  };

  const hasSpread = addedIds.some((id) => TOPPINGS.find((t) => t.id === id)?.group === 'spread');
  const hasProtein = addedIds.some((id) => TOPPINGS.find((t) => t.id === id)?.group === 'protein');
  const hasVeggie = addedIds.some((id) => TOPPINGS.find((t) => t.id === id)?.group === 'veggie');
  const hasSauce = addedIds.some((id) => TOPPINGS.find((t) => t.id === id)?.group === 'sauce');
  const deliciousScore = Math.min(
    100,
    (sliced ? 15 : 0) +
      (toastLevel === 1 ? 15 : 8) +
      (hasSpread ? 18 : 0) +
      (hasProtein ? 22 : 0) +
      (hasVeggie ? 15 : 0) +
      (hasSauce ? 15 : 0),
  );

  const crustFilter =
    toastLevel === 0 ? 'brightness(1.08)' : toastLevel === 1 ? 'brightness(0.98) saturate(1.12)' : 'brightness(0.76) saturate(1.25)';

  return (
    <div className="w-full max-w-3xl flex flex-col gap-5 select-none">
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
            <Utensils className="w-3.5 h-3.5" />
            <span>Tiệm Bánh Mì Sài Gòn · Điểm hài hòa: {deliciousScore}/100</span>
          </p>
          <p className="text-xs text-[var(--text-secondary)]">{lastFeedback}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Làm ổ mới</span>
        </button>
      </div>

      {/* Wooden Cutting Board Stage */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-100 via-orange-50 to-amber-200 dark:from-amber-950/60 dark:via-stone-900 dark:to-amber-950/40 border-4 border-[#6B4423] shadow-[0_20px_44px_rgba(69,26,3,0.28)] p-6 sm:p-10 min-h-[260px] flex flex-col items-center justify-center">
        {/* Decorative wood grain lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(2deg, transparent, transparent 22px, rgba(120,53,15,0.25) 23px)',
          }}
        />

        {/* Oven heat glow when toasting */}
        {toasting && (
          <div className="pointer-events-none absolute inset-0 bg-orange-500/25 animate-pulse" />
        )}

        {/* Interactive Bánh Mì SVG */}
        <div
          onClick={bites > 0 ? handleTakeBite : !sliced ? handleSlice : undefined}
          className={`relative z-10 w-full max-w-[440px] cursor-pointer transition-transform duration-300 ${
            toasting ? 'scale-105' : 'hover:scale-[1.015]'
          }`}
          style={{
            filter: crustFilter,
            clipPath: bites > 0 ? `inset(0 ${Math.min(92, bites * 18)}% 0 0)` : undefined,
          }}
        >
          {/* Drop shadow */}
          <div className="absolute -bottom-3 left-8 right-8 h-6 rounded-full bg-amber-950/28 blur-md" />

          {/* Lower bread crust */}
          <svg viewBox="0 0 420 190" className="w-full h-auto drop-shadow-xl">
            <defs>
              <linearGradient id="bm-crust" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={selectedBread.crust} stopOpacity="0.95" />
                <stop offset="50%" stopColor={selectedBread.crust} />
                <stop offset="100%" stopColor="#7C4312" />
              </linearGradient>
              <linearGradient id="bm-inner" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFDF5" />
                <stop offset="100%" stopColor={selectedBread.inner} />
              </linearGradient>
            </defs>

            {/* Bottom bun half */}
            <path
              d="M24,108 Q22,158 100,164 L320,164 Q398,158 396,108 Q360,96 210,96 Q60,96 24,108 Z"
              fill="url(#bm-crust)"
              stroke="#5A2F0C"
              strokeWidth="2.5"
            />
            {/* Soft crumb interior when sliced */}
            {sliced && (
              <ellipse
                cx="210"
                cy="104"
                rx="172"
                ry="22"
                fill="url(#bm-inner)"
                stroke="#B45309"
                strokeWidth="1.5"
              />
            )}

            {/* Spreads */}
            {sliced && addedIds.includes('pate') && (
              <path
                d="M66,104 Q120,90 190,99 T352,102 Q305,114 210,113 T66,104 Z"
                fill="#7C4D3A"
                opacity="0.92"
              />
            )}
            {sliced && addedIds.includes('butter') && (
              <path
                d="M78,100 Q150,91 215,96 T338,100 Q285,108 210,108 T78,100 Z"
                fill="#FDE047"
                opacity="0.82"
              />
            )}
            {sliced && addedIds.includes('mayo') && (
              <path
                d="M90,97 Q125,88 160,97 T230,97 T300,97 T340,95"
                fill="none"
                stroke="#FFFBEB"
                strokeWidth="7"
                strokeLinecap="round"
              />
            )}

            {/* Proteins */}
            {sliced && addedIds.includes('cha-lua') && (
              <g>
                <ellipse cx="130" cy="92" rx="34" ry="11" fill="#F5D0C5" stroke="#D19A8A" strokeWidth="1.5" />
                <ellipse cx="205" cy="90" rx="36" ry="11" fill="#F7D9D0" stroke="#D19A8A" strokeWidth="1.5" />
                <ellipse cx="282" cy="92" rx="34" ry="11" fill="#F5D0C5" stroke="#D19A8A" strokeWidth="1.5" />
              </g>
            )}
            {sliced && addedIds.includes('thit-nuong') && (
              <g>
                <rect x="88" y="80" width="52" height="16" rx="7" fill="#9A3412" />
                <rect x="158" y="76" width="58" height="18" rx="8" fill="#B45309" />
                <rect x="234" y="78" width="54" height="17" rx="7" fill="#7C2D12" />
                <rect x="295" y="82" width="44" height="14" rx="6" fill="#9A3412" />
              </g>
            )}
            {sliced && addedIds.includes('xiu-mai') && (
              <g>
                <circle cx="130" cy="84" r="14" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
                <circle cx="210" cy="80" r="15" fill="#C2410C" stroke="#7C2D12" strokeWidth="1.5" />
                <circle cx="290" cy="84" r="14" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
              </g>
            )}
            {sliced && addedIds.includes('op-la') && (
              <g>
                <path
                  d="M128,84 Q148,66 196,70 Q258,64 282,84 Q276,98 214,96 Q142,98 128,84 Z"
                  fill="#FFFFFF"
                  stroke="#E2E8F0"
                  strokeWidth="1.5"
                />
                <ellipse cx="195" cy="80" rx="18" ry="11" fill="#F59E0B" />
                <ellipse cx="190" cy="76" rx="6" ry="3" fill="#FEF08A" opacity="0.85" />
              </g>
            )}

            {/* Veggies */}
            {sliced && addedIds.includes('cucumber') && (
              <g>
                {[110, 170, 230, 290].map((cx) => (
                  <g key={cx}>
                    <ellipse cx={cx} cy="74" rx="22" ry="7" fill="#15803D" />
                    <ellipse cx={cx} cy="74" rx="18" ry="4.8" fill="#BBF7D0" />
                  </g>
                ))}
              </g>
            )}
            {sliced && addedIds.includes('pickle') && (
              <g strokeWidth="3.5" strokeLinecap="round">
                <line x1="95" y1="74" x2="145" y2="68" stroke="#FB923C" />
                <line x1="150" y1="68" x2="205" y2="75" stroke="#FEF3C7" />
                <line x1="210" y1="74" x2="270" y2="67" stroke="#FB923C" />
                <line x1="278" y1="69" x2="328" y2="74" stroke="#FEF3C7" />
              </g>
            )}
            {sliced && addedIds.includes('cilantro') && (
              <g fill="#16A34A">
                {[100, 150, 200, 250, 305].map((cx) => (
                  <path
                    key={cx}
                    d={`M${cx},72 Q${cx - 8},54 ${cx - 14},60 Q${cx - 6},70 ${cx},72 Q${cx + 4},50 ${cx + 12},58 Q${cx + 6},70 ${cx},72 Z`}
                  />
                ))}
              </g>
            )}
            {sliced && addedIds.includes('chili') && (
              <g>
                {[140, 215, 280].map((cx) => (
                  <ellipse key={cx} cx={cx} cy="69" rx="6.5" ry="3.5" fill="#DC2626" stroke="#991B1B" />
                ))}
              </g>
            )}

            {/* Sauces */}
            {sliced && addedIds.includes('soy') && (
              <path
                d="M95,70 Q130,62 165,71 T245,68 T325,71"
                fill="none"
                stroke="#451A03"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.88"
              />
            )}
            {sliced && addedIds.includes('chili-sauce') && (
              <path
                d="M100,68 Q138,59 175,69 T255,66 T322,68"
                fill="none"
                stroke="#DC2626"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            )}

            {/* Top baguette dome (opens up smoothly when sliced!) */}
            <g
              style={{
                transform: sliced ? 'translateY(-30px) rotate(-4deg)' : 'translateY(0px)',
                transformOrigin: '210px 70px',
                transition: 'transform 380ms cubic-bezier(0.22, 1.25, 0.36, 1)',
              }}
            >
              <path
                d="M22,102 Q30,28 210,24 Q390,28 398,102 Q360,90 210,90 Q60,90 22,102 Z"
                fill="url(#bm-crust)"
                stroke="#5A2F0C"
                strokeWidth="2.5"
              />
              {/* Classic diagonal baker scores */}
              {[105, 175, 245, 315].map((sx) => (
                <path
                  key={sx}
                  d={`M${sx - 22},66 Q${sx},44 ${sx + 24},58`}
                  fill="none"
                  stroke="#FEF3C7"
                  strokeWidth="6"
                  strokeLinecap="round"
                  opacity="0.58"
                />
              ))}
              {/* Sesame seeds if selected */}
              {bread === 'sesame' &&
                Array.from({length: 18}).map((_, i) => (
                  <ellipse
                    key={i}
                    cx={68 + ((i * 53) % 285)}
                    cy={44 + ((i * 19) % 36)}
                    rx="3.2"
                    ry="1.7"
                    transform={`rotate(${(i * 37) % 180} ${68 + ((i * 53) % 285)} ${44 + ((i * 19) % 36)})`}
                    fill="#FEF9C3"
                  />
                ))}
            </g>

            {/* Kraft paper sleeve when wrapped */}
            {wrapped && (
              <g>
                <path
                  d="M24,96 L185,108 L185,168 L28,158 Z"
                  fill="#E7D3B7"
                  stroke="#B08968"
                  strokeWidth="2"
                />
                <text
                  x="104"
                  y="140"
                  textAnchor="middle"
                  fill="#7F5539"
                  fontSize="13"
                  fontWeight="800"
                  transform="rotate(4 104 140)"
                >
                  BÁNH MÌ
                </text>
              </g>
            )}
          </svg>

          {/* Flying bread crumbs on bite */}
          {crumbs.map((c) => (
            <span
              key={c.id}
              className="pointer-events-none absolute w-2 h-2 rounded-sm animate-bb-shard"
              style={
                {
                  left: `${c.x}%`,
                  top: `${c.y}%`,
                  backgroundColor: c.color,
                  '--dx': `${c.dx}px`,
                  '--dy': `${c.dy}px`,
                  '--rot': '180deg',
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* Action buttons right under the baguette */}
        <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleSlice}
            disabled={sliced}
            className={`rounded-full px-4 py-2 text-xs font-bold cursor-pointer transition ${
              sliced
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'cartoon-btn-primary'
            }`}
          >
            {sliced ? 'Đã rạch đôi ✓' : '🔪 Rạch đôi ổ bánh'}
          </button>

          <button
            type="button"
            onClick={handleToast}
            className="inline-flex items-center gap-1 rounded-full bg-white/90 dark:bg-slate-800 border border-amber-300 dark:border-amber-700 px-4 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-orange-500" />
            <span>
              {toastLevel === 0 ? 'Vỏ mềm' : toastLevel === 1 ? 'Nướng vàng giòn' : 'Nướng xém thơm'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.05);
              setWrapped((w) => !w);
              setLastFeedback(!wrapped ? 'Đã gói giấy báo thật gọn gàng!' : 'Đã mở giấy gói.');
            }}
            className="inline-flex items-center gap-1 rounded-full bg-white/90 dark:bg-slate-800 border border-[var(--border-cartoon)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-500" />
            <span>{wrapped ? 'Mở giấy' : 'Gói giấy'}</span>
          </button>

          <button
            type="button"
            onClick={handleTakeBite}
            className="cartoon-btn-primary rounded-full px-5 py-2 text-xs font-extrabold cursor-pointer"
          >
            {bites >= 5 ? 'Làm ổ mới' : `Cắn thử (${bites}/5)`}
          </button>
        </div>
      </div>

      {/* Bread selector */}
      <div className="grid grid-cols-3 gap-2">
        {BREADS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.05);
              setBread(b.id);
              setLastFeedback(`Đã đổi sang ${b.name}.`);
            }}
            className={`rounded-2xl border-2 px-3 py-2 text-xs font-bold transition cursor-pointer ${
              bread === b.id
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-500 text-amber-900 dark:text-amber-200'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            {b.name}
          </button>
        ))}
      </div>

      {/* Toppings tray */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
        {TOPPINGS.map((item) => {
          const active = addedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleTopping(item)}
              className={`rounded-2xl border-2 px-2.5 py-2.5 flex items-center gap-2 text-left transition cursor-pointer ${
                active
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-200 shadow-xs'
                  : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/40'
              }`}
            >
              <span className="text-lg leading-none">{item.glyph}</span>
              <span className="text-[11px] font-bold flex-1 leading-tight">{item.name}</span>
              {active && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
