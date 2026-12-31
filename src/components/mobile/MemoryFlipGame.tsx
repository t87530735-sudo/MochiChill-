import React, {useEffect, useState} from 'react';
import {RotateCcw, Trophy} from 'lucide-react';
import {REAL_TEXTURES} from '../../data/textures';
import {soundEngine} from '../../utils/soundEngine';

const BEST_KEY = 'mochichill_mobile_memory_best';

const SYMBOLS = [
  {key: 'tea', glyph: '🍵', label: 'Matcha'},
  {key: 'cat', glyph: '🐱', label: 'Mochi'},
  {key: 'fish', glyph: '🐟', label: 'Cá Koi'},
  {key: 'flower', glyph: '🌸', label: 'Sakura'},
  {key: 'orange', glyph: '🍊', label: 'Cam'},
  {key: 'bell', glyph: '🔔', label: 'Chuông'},
  {key: 'star', glyph: '⭐', label: 'Sao'},
  {key: 'moon', glyph: '🌙', label: 'Trăng'},
];

interface CardItem {
  id: number;
  key: string;
  glyph: string;
  label: string;
  matched: boolean;
}

function buildDeck(): CardItem[] {
  const doubled = [...SYMBOLS, ...SYMBOLS].map((s, idx) => ({
    id: idx,
    key: s.key,
    glyph: s.glyph,
    label: s.label,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export const MemoryFlipGame: React.FC = () => {
  const [cards, setCards] = useState<CardItem[]>(buildDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [mismatchPair, setMismatchPair] = useState<number[]>([]);
  const [justMatched, setJustMatched] = useState<number[]>([]);
  const [dealGen, setDealGen] = useState(0);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [bestMoves, setBestMoves] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });

  const allMatched = cards.every((c) => c.matched);

  useEffect(() => {
    if (allMatched && moves > 0) {
      soundEngine.playCelebrate();
      if (bestMoves === 0 || moves < bestMoves) {
        setBestMoves(moves);
        try {
          localStorage.setItem(BEST_KEY, String(moves));
        } catch {
          // ignore
        }
      }
    }
  }, [allMatched, bestMoves, moves]);

  const handleFlip = (index: number) => {
    if (locked || flipped.includes(index) || cards[index].matched) return;
    soundEngine.playWoodenFish();
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (cards[a].key === cards[b].key) {
        soundEngine.playUiTap(1.25);
        setJustMatched([a, b]);
        setCards((prev) =>
          prev.map((c, i) => (i === a || i === b ? {...c, matched: true} : c)),
        );
        setFlipped([]);
        window.setTimeout(() => {
          setJustMatched([]);
        }, 600);
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setMismatchPair([a, b]);
        }, 280);
        window.setTimeout(() => {
          setMismatchPair([]);
          setFlipped([]);
          setLocked(false);
        }, 780);
      }
    }
  };

  const reset = () => {
    soundEngine.playUiTap(1.1);
    setCards(buildDeck());
    setFlipped([]);
    setMismatchPair([]);
    setJustMatched([]);
    setDealGen((g) => g + 1);
    setMoves(0);
    setLocked(false);
  };

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <div className="w-full max-w-[380px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Lượt lật</p>
            <p className="text-lg font-extrabold font-display tabular-nums text-[var(--text-primary)] leading-none mt-0.5">
              {moves}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Ít nhất</p>
              <p className="text-lg font-extrabold font-display tabular-nums text-amber-800 dark:text-amber-200 leading-none mt-0.5">
                {bestMoves > 0 ? bestMoves : '—'}
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Trộn lại</span>
        </button>
      </div>

      <div
        className="relative p-3 sm:p-4 rounded-3xl border-4 border-[#6B4A2E] shadow-[0_18px_40px_rgba(15,23,42,0.28)]"
        style={{
          backgroundImage: `url(${REAL_TEXTURES.linenMat})`,
          backgroundSize: 'cover',
        }}
      >
        <div key={dealGen} className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {cards.map((card, i) => {
            const isOpen = card.matched || flipped.includes(i);
            const isMismatch = mismatchPair.includes(i);
            const isJustMatched = justMatched.includes(i);

            return (
              <div
                key={card.id}
                style={{animationDelay: `${i * 28}ms`}}
                className="relative w-16 h-20 sm:w-20 sm:h-24 animate-mem-deal"
              >
                {isJustMatched && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-2xl animate-mem-match-ring z-20"
                  />
                )}
                <button
                  type="button"
                  onClick={() => handleFlip(i)}
                  aria-label={isOpen ? card.label : `Thẻ úp ${i + 1}`}
                  className={`card-3d-scene w-full h-full cursor-pointer transition-transform duration-150 ${
                    isMismatch
                      ? 'animate-mem-shake'
                      : !isOpen
                        ? 'hover:-translate-y-0.5 active:scale-95'
                        : card.matched
                          ? 'scale-[0.97]'
                          : ''
                  }`}
                >
                  <div className={`card-3d-inner ${isOpen ? 'is-flipped' : ''}`}>
                    {/* Card back: Carved walnut wood */}
                    <div
                      style={{
                        backgroundImage: `url(${REAL_TEXTURES.walnutWood})`,
                        backgroundSize: 'cover',
                        boxShadow:
                          'inset 0 2px 3px rgba(255,255,255,0.22), inset 0 -3px 6px rgba(0,0,0,0.4), 0 6px 12px rgba(0,0,0,0.28)',
                      }}
                      className="card-3d-back rounded-2xl border-2 border-[#4A2E1A] flex items-center justify-center overflow-hidden"
                    >
                      <div className="w-10 h-14 sm:w-12 sm:h-16 rounded-xl border border-amber-200/35 flex items-center justify-center bg-black/15">
                        <span className="text-lg font-extrabold text-amber-200/85 drop-shadow">?</span>
                      </div>
                    </div>

                    {/* Card front: Honed marble with diagonal glossy light sheen */}
                    <div
                      style={{
                        backgroundImage: `url(${REAL_TEXTURES.honedMarble})`,
                        backgroundSize: 'cover',
                        boxShadow: card.matched
                          ? 'inset 0 2px 4px rgba(255,255,255,0.8), 0 0 14px rgba(16,185,129,0.42)'
                          : 'inset 0 2px 4px rgba(255,255,255,0.75), 0 8px 16px rgba(0,0,0,0.26)',
                      }}
                      className={`card-3d-face rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 overflow-hidden ${
                        card.matched ? 'border-emerald-400' : 'border-amber-400'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/35 to-white/60 opacity-65"
                      />
                      <span className="relative text-2xl sm:text-3xl leading-none drop-shadow-sm">
                        {card.glyph}
                      </span>
                      <span className="relative text-[10px] font-bold text-slate-700">
                        {card.label}
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {allMatched && (
          <div className="mt-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 px-4 py-3 text-center space-y-2 animate-bb-pop">
            <p className="text-sm font-extrabold text-emerald-800 dark:text-emerald-200">
              Hoàn thành trong {moves} lượt lật!
            </p>
            <button
              type="button"
              onClick={reset}
              className="cartoon-btn-primary rounded-full px-5 py-1.5 text-xs font-bold cursor-pointer"
            >
              Chơi ván mới
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
