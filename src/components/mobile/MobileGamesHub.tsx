import React, {useCallback, useEffect, useState, lazy, Suspense} from 'react';
import {ArrowLeft, ExternalLink, Play, Smartphone, Sparkles, Trophy} from 'lucide-react';
import type {MobileGameId} from '../../types/hub';
import {soundEngine} from '../../utils/soundEngine';

import catTactileImg from '../../assets/images/thumb_tactile_squishy_1797772213367.jpg';
import catReleaseImg from '../../assets/images/thumb_release_wood_soap_1797772215146.jpg';
import catSoundImg from '../../assets/images/thumb_sound_instruments_1797772215058.jpg';
import catMotionImg from '../../assets/images/thumb_motion_koi_pond_1797772216046.jpg';
import mascotCatImg from '../../assets/images/mascot_mochi_cat_1797772212969.jpg';

const BlockBlastGame = lazy(() => import('./BlockBlastGame').then((m) => ({default: m.BlockBlastGame})));
const BobaRush3DGame = lazy(() => import('./BobaRush3DGame').then((m) => ({default: m.BobaRush3DGame})));
const PlasticStoolStack3DGame = lazy(() => import('./PlasticStoolStack3DGame').then((m) => ({default: m.PlasticStoolStack3DGame})));
const Game2048 = lazy(() => import('./Game2048').then((m) => ({default: m.Game2048})));
const SnakeGame = lazy(() => import('./SnakeGame').then((m) => ({default: m.SnakeGame})));
const FlappyMochiGame = lazy(() => import('./FlappyMochiGame').then((m) => ({default: m.FlappyMochiGame})));
const MemoryFlipGame = lazy(() => import('./MemoryFlipGame').then((m) => ({default: m.MemoryFlipGame})));
const IdleAntGame = lazy(() => import('./IdleAntGame').then((m) => ({default: m.IdleAntGame})));
const FruitMergeGame = lazy(() => import('./FruitMergeGame').then((m) => ({default: m.FruitMergeGame})));
const PacmanGame = lazy(() => import('./PacmanGame').then((m) => ({default: m.PacmanGame})));
const TetrisGame = lazy(() => import('./TetrisGame').then((m) => ({default: m.TetrisGame})));
const ScratchEmbedPlayer = lazy(() => import('./ScratchEmbedPlayer').then((m) => ({default: m.ScratchEmbedPlayer})));

interface ScratchGameMeta {
  id: MobileGameId;
  projectId: string;
  defaultTitle: string;
  accent: string;
}

const SCRATCH_GAMES: ScratchGameMeta[] = [
  {id: 'scratch-1388122724', projectId: '1388122724', defaultTitle: 'Ô ăn quan', accent: '#F97316'},
  {id: 'scratch-1443707639', projectId: '1443707639', defaultTitle: 'Đánh đàn Piano', accent: '#0EA5E9'},
  {id: 'scratch-1364976837', projectId: '1364976837', defaultTitle: 'Surviving a volcano!', accent: '#8B5CF6'},
  {id: 'scratch-1363507370', projectId: '1363507370', defaultTitle: 'Cookie Clicker', accent: '#10B981'},
];

interface MobileGameMeta {
  id: MobileGameId;
  title: string;
  subtitle: string;
  tag: string;
  accent: string;
  bgTexture: string;
  bestKey: string;
  bestUnit: string;
  glyph: string;
  category: string;
}

const MOBILE_GAMES: MobileGameMeta[] = [
  {
    id: 'boba-rush-3d',
    title: 'Shipper Trà Sữa 3D',
    subtitle: 'Lái xe máy giao trà sữa trên phố Sài Gòn, né ổ gà, xe hàng rong & xe hơi (+10đ/ly).',
    tag: 'MỚI · 3D Endless',
    accent: '#E11D48',
    bgTexture: catTactileImg,
    bestKey: 'mochichill_mobile_boba_rush_best',
    bestUnit: 'đ',
    glyph: '🛵',
    category: '3d-arcade',
  },
  {
    id: 'plastic-stool-3d',
    title: 'Xếp Ghế Nhựa Đỏ 3D',
    subtitle: 'Thếp chồng ghế nhựa đỏ vỉa hè theo vật lý thực, nghiêng & sập khi lệch trọng tâm.',
    tag: 'MỚI · 3D Vật lý',
    accent: '#D97706',
    bgTexture: catReleaseImg,
    bestKey: 'mochichill_mobile_plastic_stool_best',
    bestUnit: 'ghế',
    glyph: '🪑',
    category: '3d-arcade',
  },
  {
    id: 'block-blast',
    title: 'Block Blast',
    subtitle: 'Xếp khối gỗ 8×8 phá hàng & cột liên hoàn, ăn combo cực đã tay.',
    tag: 'HOT · Xếp khối',
    accent: '#E11D48',
    bgTexture: catReleaseImg,
    bestKey: 'mochichill_mobile_block_blast_best',
    bestUnit: 'đ',
    glyph: '🧱',
    category: 'puzzle-block',
  },
  {
    id: 'game-2048',
    title: '2048 Gỗ Sồi',
    subtitle: 'Vuốt gộp các ô gạch sứ trên bàn gỗ sồi để chạm mốc 2048.',
    tag: 'Trí tuệ · Vuốt',
    accent: '#D97706',
    bgTexture: catSoundImg,
    bestKey: 'mochichill_mobile_2048_best',
    bestUnit: 'đ',
    glyph: '🔢',
    category: 'puzzle-block',
  },
  {
    id: 'snake',
    title: 'Rắn Săn Mồi',
    subtitle: 'Lướt trên bãi cỏ thật hái táo đỏ bóng mượt, hỗ trợ vuốt & D-pad.',
    tag: 'Cổ điển · Nhanh tay',
    accent: '#16A34A',
    bgTexture: catMotionImg,
    bestKey: 'mochichill_mobile_snake_best',
    bestUnit: 'táo',
    glyph: '🐍',
    category: 'casual-chill',
  },
  {
    id: 'flappy-mochi',
    title: 'Flappy Mochi',
    subtitle: 'Dẫn bé mèo Mochi bay qua rừng tre nắng sớm thật mượt mà.',
    tag: 'Phản xạ · Chạm',
    accent: '#0284C7',
    bgTexture: mascotCatImg,
    bestKey: 'mochichill_mobile_flappy_best',
    bestUnit: 'cột',
    glyph: '🐱',
    category: 'casual-chill',
  },
  {
    id: 'memory-flip',
    title: 'Lật Thẻ Trí Nhớ',
    subtitle: 'Ghép 8 cặp thẻ đá cẩm thạch & gỗ óc chó trong ít lượt nhất.',
    tag: 'Thư giãn · Ghi nhớ',
    accent: '#7C3AED',
    bgTexture: catSoundImg,
    bestKey: 'mochichill_mobile_memory_best',
    bestUnit: 'lượt',
    glyph: '🃏',
    category: 'casual-chill',
  },
  {
    id: 'idle-ant',
    title: 'Idle Ant (Đàn Kiến)',
    subtitle: 'Nuôi tổ kiến thu thập dâu, đường & mật ong. Nâng cấp kiến thợ tự động!',
    tag: 'Chill · Nâng cấp',
    accent: '#B45309',
    bgTexture: catMotionImg,
    bestKey: 'mochichill_mobile_idle_ant_save',
    bestUnit: '',
    glyph: '🐜',
    category: 'casual-chill',
  },
  {
    id: 'fruit-merge',
    title: 'Watermelon Drop',
    subtitle: 'Thả & gộp các loại trái cây vật lý mượt mà để tạo Dưa Hấu khổng lồ!',
    tag: 'HOT · Fruit Merge',
    accent: '#15803D',
    bgTexture: catTactileImg,
    bestKey: 'mochichill_mobile_fruit_merge_best',
    bestUnit: 'đ',
    glyph: '🍉',
    category: 'puzzle-block',
  },
  {
    id: 'pacman',
    title: 'Pac-Man',
    subtitle: 'Ăn hết hạt vàng và viên năng lượng, né 4 bóng ma trong mê cung kinh điển.',
    tag: 'HOT · Arcade',
    accent: '#EAB308',
    bgTexture: mascotCatImg,
    bestKey: 'mochichill_mobile_pacman_best',
    bestUnit: 'đ',
    glyph: '🟡',
    category: 'casual-chill',
  },
  {
    id: 'tetris',
    title: 'Tetris Xếp Gạch',
    subtitle: 'Xoay & thả 7 khối gạch cổ điển trên khung gỗ óc chó, phá hàng lên cấp siêu mượt.',
    tag: 'HOT · Kinh điển',
    accent: '#2563EB',
    bgTexture: catReleaseImg,
    bestKey: 'mochichill_mobile_tetris_best',
    bestUnit: 'đ',
    glyph: '🟦',
    category: 'puzzle-block',
  },
];

interface MobileCategoryMeta {
  id: string;
  title: string;
  subtitle: string;
  count: number;
  glyph: string;
  bgImg: string;
  accent: string;
}

const MOBILE_CATEGORIES: MobileCategoryMeta[] = [
  {
    id: '3d-arcade',
    title: '3D Arcade & Đua Xe',
    subtitle: 'Shipper Trà Sữa Sài Gòn & Xếp Ghế Nhựa Đỏ vỉa hè 3D chân thực',
    count: 2,
    glyph: '🛵',
    bgImg: mascotCatImg,
    accent: '#E11D48',
  },
  {
    id: 'puzzle-block',
    title: 'Xếp Khối & Giải Đố',
    subtitle: 'Block Blast, 2048, Tetris & Watermelon Drop sảng khoái',
    count: 4,
    glyph: '🧱',
    bgImg: catReleaseImg,
    accent: '#D97706',
  },
  {
    id: 'casual-chill',
    title: 'Phản Xạ & Chill',
    subtitle: 'Rắn săn mồi, Flappy Mochi, lật thẻ trí nhớ, Pac-Man & đàn kiến',
    count: 5,
    glyph: '🐍',
    bgImg: catMotionImg,
    accent: '#16A34A',
  },
  {
    id: 'scratch-live',
    title: 'Sản Phẩm Scratch Trực Tiếp',
    subtitle: 'Ô ăn quan, Đàn Piano, Surviving Volcano & Cookie Clicker',
    count: 4,
    glyph: '✨',
    bgImg: catSoundImg,
    accent: '#7C3AED',
  },
];

function readBest(key: string): number {
  try {
    return Number(localStorage.getItem(key) || 0) || 0;
  } catch {
    return 0;
  }
}

export const MobileGamesHub: React.FC = () => {
  const [activeId, setActiveId] = useState<MobileGameId | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [scratchMeta, setScratchMeta] = useState<Record<string, {title: string; author?: string}>>(() => {
    const init: Record<string, {title: string; author?: string}> = {};
    for (const s of SCRATCH_GAMES) {
      try {
        const raw = localStorage.getItem(`mochichill_scratch_meta_${s.projectId}`);
        if (raw) {
          const parsed = JSON.parse(raw) as {title?: string; author?: string};
          if (parsed.title) init[s.projectId] = {title: parsed.title, author: parsed.author};
        }
      } catch {
        // ignore
      }
    }
    return init;
  });
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const handleScratchMetaLoaded = useCallback((pid: string, meta: {title: string; author?: string}) => {
    setScratchMeta((prev) => ({...prev, [pid]: meta}));
  }, []);

  useEffect(() => {
    let cancelled = false;
    SCRATCH_GAMES.forEach((s) => {
      if (scratchMeta[s.projectId]) return;
      fetch(`https://trampoline.turbowarp.org/proxy/projects/${s.projectId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: {title?: string; author?: {username?: string}} | null) => {
          if (cancelled || !data?.title) return;
          const meta = {title: data.title, author: data.author?.username};
          try {
            localStorage.setItem(`mochichill_scratch_meta_${s.projectId}`, JSON.stringify(meta));
          } catch {
            // ignore
          }
          setScratchMeta((prev) => ({...prev, [s.projectId]: meta}));
        })
        .catch(() => {
          // ignore
        });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (activeId) {
    const scratchItem = SCRATCH_GAMES.find((s) => s.id === activeId);
    const meta = MOBILE_GAMES.find((g) => g.id === activeId);
    const displayTitle = scratchItem
      ? scratchMeta[scratchItem.projectId]?.title || scratchItem.defaultTitle
      : meta?.title || 'Mobile Game';
    const displayTag = scratchItem
      ? `Scratch #${scratchItem.projectId}`
      : meta?.tag || '';

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 cartoon-card rounded-2xl px-4 py-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(0.95);
              setActiveId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Về danh sách game</span>
          </button>
          <div className="text-right min-w-0">
            <p className="text-sm font-extrabold font-display text-[var(--text-primary)] truncate">
              {displayTitle}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">{displayTag}</p>
          </div>
        </div>

        <div className="cartoon-card rounded-3xl p-4 sm:p-8 flex justify-center">
          <Suspense
            fallback={
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs font-bold text-[var(--text-muted)]">
                <div className="w-7 h-7 rounded-full border-2 border-[var(--border-cartoon)] border-t-[var(--accent-primary)] animate-spin" />
                <span>Đang tải trò chơi...</span>
              </div>
            }
          >
            {activeId === 'boba-rush-3d' && <BobaRush3DGame />}
            {activeId === 'plastic-stool-3d' && <PlasticStoolStack3DGame />}
            {activeId === 'block-blast' && <BlockBlastGame />}
            {activeId === 'game-2048' && <Game2048 />}
            {activeId === 'snake' && <SnakeGame />}
            {activeId === 'flappy-mochi' && <FlappyMochiGame />}
            {activeId === 'memory-flip' && <MemoryFlipGame />}
            {activeId === 'idle-ant' && <IdleAntGame />}
            {activeId === 'fruit-merge' && <FruitMergeGame />}
            {activeId === 'pacman' && <PacmanGame />}
            {activeId === 'tetris' && <TetrisGame />}
            {scratchItem && (
              <ScratchEmbedPlayer
                projectId={scratchItem.projectId}
                title={displayTitle}
                author={scratchMeta[scratchItem.projectId]?.author}
                onTitleLoaded={handleScratchMetaLoaded}
              />
            )}
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {selectedCategory === null ? (
        <div className="space-y-6">
          <section className="cartoon-card rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                <Smartphone className="w-4 h-4" />
                <span>Mobile Game · Chọn mục con để khám phá</span>
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[var(--text-primary)]">
                Kho Trò Chơi Di Động 3D &amp; Arcade
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
                Bấm vào các mục con bên dưới để xem danh sách trò chơi tương ứng.
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MOBILE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.08);
                  setSelectedCategory(cat.id);
                }}
                className="relative overflow-hidden rounded-3xl aspect-[16/10] sm:aspect-[16/9] text-left cursor-pointer transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98] border-2 border-[var(--border-cartoon)] shadow-lg group"
              >
                <img
                  src={cat.bgImg}
                  alt={cat.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
                />
                <div className="relative z-10 h-full p-5 flex flex-col justify-end">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">{cat.glyph}</span>
                    <span className="text-xs font-medium text-white/90 tabular-nums">
                      {cat.count} trò chơi
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black font-display text-white leading-tight">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-white/85 line-clamp-1 mt-0.5">
                    {cat.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(0.95);
                setSelectedCategory(null);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại các mục con Mobile</span>
            </button>
            <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
              {MOBILE_CATEGORIES.find((c) => c.id === selectedCategory)?.title}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {selectedCategory !== 'scratch-live'
              ? MOBILE_GAMES.filter((g) => g.category === selectedCategory).map((game) => {
                  const best = readBest(game.bestKey);
                  return (
                    <article
                      key={game.id}
                      onClick={() => {
                        soundEngine.playUiTap(1.08);
                        setActiveId(game.id);
                      }}
                      className="cartoon-card cartoon-card-interactive rounded-2xl overflow-hidden flex flex-col cursor-pointer group"
                    >
                      <div
                        className="relative h-28 flex items-center justify-between px-5"
                        style={{
                          backgroundImage: `url(${game.bgTexture})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }}
                      >
                        <div className="absolute inset-0 bg-slate-950/38 group-hover:bg-slate-950/28 transition" />
                        <div className="relative z-10 flex items-center gap-3">
                          <div className="w-14 h-14 rounded-2xl bg-white/95 shadow-lg flex items-center justify-center text-3xl group-hover:scale-105 transition-transform">
                            {game.glyph}
                          </div>
                          <div>
                            <span
                              style={{backgroundColor: game.accent}}
                              className="inline-block text-[10px] font-bold text-white px-2 py-0.5 rounded-full"
                            >
                              {game.tag}
                            </span>
                            <h3 className="mt-1 text-lg font-extrabold font-display text-white drop-shadow">
                              {game.title}
                            </h3>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {game.subtitle}
                        </p>

                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-300 tabular-nums">
                            <Trophy className="w-3.5 h-3.5" />
                            {game.id === 'idle-ant'
                              ? 'Tự lưu tổ kiến'
                              : best > 0
                                ? `Kỷ lục: ${best} ${game.bestUnit}`
                                : 'Chưa có kỷ lục'}
                          </span>
                          <button
                            type="button"
                            className="cartoon-btn-primary inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Chơi ngay</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              : SCRATCH_GAMES.map((item) => {
                  const loaded = scratchMeta[item.projectId];
                  const cardTitle = loaded?.title || item.defaultTitle;
                  const thumbUrl = `https://uploads.scratch.mit.edu/get_image/project/${item.projectId}_480x360.png`;
                  const isBroken = Boolean(brokenThumbs[item.projectId]);

                  return (
                    <article
                      key={item.id}
                      onClick={() => {
                        soundEngine.playUiTap(1.08);
                        setActiveId(item.id);
                      }}
                      className="cartoon-card cartoon-card-interactive rounded-2xl overflow-hidden flex flex-col cursor-pointer group"
                    >
                      <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden flex items-center justify-center">
                        {!isBroken ? (
                          <img
                            src={thumbUrl}
                            alt={cardTitle}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() =>
                              setBrokenThumbs((prev) => ({...prev, [item.projectId]: true}))
                            }
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div
                            style={{backgroundColor: item.accent}}
                            className="w-full h-full flex flex-col items-center justify-center text-white p-4 text-center"
                          >
                            <span className="text-3xl font-black tracking-tight">S</span>
                            <span className="text-[11px] font-bold opacity-90 mt-1">
                              Scratch #{item.projectId}
                            </span>
                          </div>
                        )}
                        <span
                          style={{backgroundColor: item.accent}}
                          className="absolute top-2.5 left-2.5 text-[10px] font-bold text-white px-2 py-0.5 rounded-full shadow"
                        >
                          Scratch
                        </span>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="text-sm font-extrabold font-display text-[var(--text-primary)] line-clamp-2 leading-snug">
                            {cardTitle}
                          </h4>
                          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                            {loaded?.author ? `Tác giả: ${loaded.author}` : `Mã: ${item.projectId}`}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <a
                            href={`https://scratch.mit.edu/projects/${item.projectId}/`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Mở ${cardTitle} trên Scratch`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Gốc</span>
                          </a>
                          <button
                            type="button"
                            className="cartoon-btn-primary inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Chơi ngay</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
          </div>
        </div>
      )}
    </div>
  );
};
