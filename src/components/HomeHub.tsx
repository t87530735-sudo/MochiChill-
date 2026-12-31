import React, {useState} from 'react';
import {
  Leaf,
  Smartphone,
  Users,
  FlaskConical,
  Shuffle,
  Swords,
  Wrench,
  MessageSquarePlus,
  Trophy,
  Flame,
  Sparkles,
  ArrowRight,
  Search,
  X,
  Pin,
  Play,
  ArrowLeft,
} from 'lucide-react';
import {CATEGORY_GROUPS, GAMES_CATALOG} from '../data/games';
import {detectCurrentSeasonId, getDaysLeftInCurrentEvent, SEASONAL_EVENTS} from '../data/events';
import {
  DailyDevUpdate,
  GameCategory,
  GameId,
  GameMeta,
  GamesSubTab,
  PublicAppConfig,
  SeasonEventId,
  StreakCompetitionState,
  ThemeMode,
} from '../types/hub';
import {CartoonThumbnail} from './CartoonThumbnails';
import {soundEngine} from '../utils/soundEngine';
import {Language} from '../utils/i18n';

import catTactileImg from '../assets/images/thumb_tactile_squishy_1797772213367.jpg';
import catReleaseImg from '../assets/images/thumb_release_wood_soap_1797772215146.jpg';
import catSoundImg from '../assets/images/thumb_sound_instruments_1797772215058.jpg';
import catMotionImg from '../assets/images/thumb_motion_koi_pond_1797772216046.jpg';
import mobileCatImg from '../assets/images/thumb_tactile_squishy_1797772213367.jpg';
import multiplayerCatImg from '../assets/images/thumb_release_wood_soap_1797772215146.jpg';

import heroBannerImg from '../assets/images/hero_cozy_studio_banner_1797772212630.jpg';

export type HubSection = 'games' | 'zoo' | 'tools' | 'challenges' | 'updates' | 'feedback' | 'events' | 'admin';

const CATEGORY_PHOTOS: Record<GameCategory, {img: string; shortLabel: string; countLabel: string}> = {
  tactile: {
    img: catTactileImg,
    shortLabel: 'Bóp & Bấm',
    countLabel: 'Mềm mại · Giòn tan',
  },
  release: {
    img: catReleaseImg,
    shortLabel: 'Phá hủy & Tập trung',
    countLabel: 'Cắt bào · Giải đố',
  },
  sound: {
    img: catSoundImg,
    shortLabel: 'Âm thanh & Nhịp điệu',
    countLabel: 'Mõ gỗ · Chuông thiền',
  },
  motion: {
    img: catMotionImg,
    shortLabel: 'Vật lý & Sáng tạo',
    countLabel: 'Ao Koi · Tiện gỗ',
  },
};

interface HomeHubProps {
  activeSection: HubSection;
  onSectionChange: (section: HubSection) => void;
  activeFilter: 'all' | 'pinned' | GameCategory;
  onFilterChange: (filter: 'all' | 'pinned' | GameCategory) => void;
  pinnedIds: GameId[];
  onTogglePin: (id: GameId) => void;
  onSelectGame: (id: GameId) => void;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  questProgress: Record<string, number>;
  claimedEvents: SeasonEventId[];
  onClaimEvent: (eventId: SeasonEventId, rewardTheme: ThemeMode) => void;
  adminToken: string | null;
  onAdminLoginSuccess: (token: string) => void;
  onAdminLogout: () => void;
  dailyUpdate: DailyDevUpdate | null;
  dailyHistory: DailyDevUpdate[];
  dailyLoading: boolean;
  dailyError: string | null;
  nextUpdateAt: string | null;
  onRefreshDaily: (forceGenerate?: boolean, focusCategory?: string) => Promise<void>;
  onApplyDailyPreset: (update: DailyDevUpdate) => void;
  onEditDaily: (date: string, patch: Partial<DailyDevUpdate>) => Promise<void>;
  onDeleteDaily: (date: string) => Promise<void>;
  publicConfig: PublicAppConfig;
  onPublicConfigUpdated: (cfg: PublicAppConfig) => void;
  selectedBgSkinId: string | null;
  onSelectPublicBgSkin: (skinId: string | 'none') => void;
  streakState: StreakCompetitionState | null;
  onCheckInStreak: () => Promise<void>;
  onSaveNickname: (nickname: string) => Promise<void>;
  onSelectPrizeBg: (prizeId: string | null) => Promise<void>;
  onStreakUpdated: (next: StreakCompetitionState) => void;
  onRefreshStreak: () => void;
  language?: Language;
}

const MobileGamesHub = React.lazy(() => import('./mobile/MobileGamesHub').then((m) => ({default: m.MobileGamesHub})));
const RoomsLobby = React.lazy(() => import('./RoomsLobby').then((m) => ({default: m.RoomsLobby})));
const LabGamesHub = React.lazy(() => import('./lab/LabGamesHub').then((m) => ({default: m.LabGamesHub})));
const SaigonZoo3D = React.lazy(() => import('./garden/SaigonZoo3D').then((m) => ({default: m.SaigonZoo3D})));
const ToolsHub = React.lazy(() => import('./ToolsHub').then((m) => ({default: m.ToolsHub})));
const ChallengeArena = React.lazy(() => import('./ChallengeArena').then((m) => ({default: m.ChallengeArena})));
const FeedbackPage = React.lazy(() => import('./FeedbackPage').then((m) => ({default: m.FeedbackPage})));
const PublicUpdatesPanel = React.lazy(() => import('./PublicUpdatesPanel').then((m) => ({default: m.PublicUpdatesPanel})));
const SeasonalEventPanel = React.lazy(() => import('./SeasonalEventPanel').then((m) => ({default: m.SeasonalEventPanel})));
const AdminPortal = React.lazy(() => import('./AdminPortal').then((m) => ({default: m.AdminPortal})));

const SectionLazyFallback = () => (
  <div className="cartoon-card rounded-3xl py-16 flex flex-col items-center justify-center gap-2 text-xs font-bold text-[var(--text-muted)]">
    <div className="w-7 h-7 rounded-full border-2 border-[var(--border-cartoon)] border-t-[var(--accent-primary)] animate-spin" />
    <span>Đang tải...</span>
  </div>
);

export const HomeHub: React.FC<HomeHubProps> = ({
  activeSection,
  onSectionChange,
  activeFilter,
  onFilterChange,
  pinnedIds,
  onTogglePin,
  onSelectGame,
  theme,
  onSelectTheme,
  questProgress,
  claimedEvents,
  onClaimEvent,
  adminToken,
  onAdminLoginSuccess,
  onAdminLogout,
  dailyUpdate,
  dailyHistory,
  dailyLoading,
  dailyError,
  nextUpdateAt,
  onRefreshDaily,
  onApplyDailyPreset,
  onEditDaily,
  onDeleteDaily,
  publicConfig,
  onPublicConfigUpdated,
  selectedBgSkinId,
  onSelectPublicBgSkin,
  streakState,
  onCheckInStreak,
  onSaveNickname,
  onSelectPrizeBg,
  onStreakUpdated,
  onRefreshStreak,
  language = 'vi',
}) => {
  const {backgroundSkins, customEvents, aiAppUpdate, aiAppUpdates, dailyUpdates} = publicConfig;
  const [searchQuery, setSearchQuery] = useState('');
  const [gamesSubTab, setGamesSubTab] = useState<GamesSubTab>('relaxing');
  const [selectedCategory, setSelectedCategory] = useState<GameCategory | null>(null);

  const pinnedGames = GAMES_CATALOG.filter((g) => pinnedIds.includes(g.id));
  const seasonalMatch = SEASONAL_EVENTS.find((e) => e.id === detectCurrentSeasonId()) ?? SEASONAL_EVENTS[0];
  const activeEvent = customEvents[0] ?? seasonalMatch;
  const daysLeft = getDaysLeftInCurrentEvent();
  const latestPublicDaily = dailyUpdates[0] ?? null;

  const unlockedRewards = streakState?.unlockedRewards || [];
  const competitionEnded = Boolean(streakState?.competitionEnded);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const handlePlayRandom = () => {
    const playable = GAMES_CATALOG.filter(
      (g) => !g.isLimitedReward || (competitionEnded && unlockedRewards.includes('prize-1')),
    );
    const pick = playable[Math.floor(Math.random() * playable.length)] ?? GAMES_CATALOG[0];
    soundEngine.playUiTap(1.2);
    onSelectGame(pick.id);
  };

  return (
    <div className="space-y-6">
      {activeSection === 'zoo' && (
        <React.Suspense fallback={<SectionLazyFallback />}>
          <SaigonZoo3D streakState={streakState} adminToken={adminToken} language={language} onExit={() => onSectionChange('games')} />
        </React.Suspense>
      )}

      {activeSection === 'tools' && (
        <React.Suspense fallback={<SectionLazyFallback />}>
          <ToolsHub />
        </React.Suspense>
      )}

      {activeSection === 'challenges' && (
        <React.Suspense fallback={<SectionLazyFallback />}>
          <ChallengeArena
            onStreakUpdated={onStreakUpdated}
            onRefreshStreak={onRefreshStreak}
            adminToken={adminToken}
          />
        </React.Suspense>
      )}

      {activeSection === 'feedback' && (
        <React.Suspense fallback={<SectionLazyFallback />}>
          <FeedbackPage
            adminToken={adminToken}
            onAdminLoginSuccess={onAdminLoginSuccess}
            onAdminLogout={onAdminLogout}
          />
        </React.Suspense>
      )}

      {activeSection === 'updates' && (
        <React.Suspense fallback={<SectionLazyFallback />}>
          <PublicUpdatesPanel
            aiAppUpdate={aiAppUpdate}
            aiAppUpdates={aiAppUpdates}
            dailyUpdates={dailyUpdates}
            backgroundSkins={backgroundSkins}
            selectedBgSkinId={selectedBgSkinId}
            customEvents={customEvents}
            questProgress={questProgress}
            activeTheme={theme}
            onSelectTheme={onSelectTheme}
            onApplyDailyPreset={onApplyDailyPreset}
            onSelectPublicBgSkin={onSelectPublicBgSkin}
            onPlayGame={onSelectGame}
            onOpenEvents={() => onSectionChange('events')}
          />
        </React.Suspense>
      )}

      {activeSection === 'events' && (
        <React.Suspense fallback={<SectionLazyFallback />}>
          <SeasonalEventPanel
            customEvents={customEvents}
            backgroundSkins={backgroundSkins}
            selectedBgSkinId={selectedBgSkinId}
            onSelectPublicBgSkin={onSelectPublicBgSkin}
            questProgress={questProgress}
            claimedEvents={claimedEvents}
            activeTheme={theme}
            onClaimEvent={onClaimEvent}
            onSelectTheme={onSelectTheme}
            onPlayGame={onSelectGame}
            streakState={streakState}
            onCheckInStreak={onCheckInStreak}
            onSaveNickname={onSaveNickname}
            onSelectPrizeBg={onSelectPrizeBg}
          />
        </React.Suspense>
      )}

      {activeSection === 'admin' && (
        <React.Suspense fallback={<SectionLazyFallback />}>
          <AdminPortal
            adminToken={adminToken}
            onLoginSuccess={onAdminLoginSuccess}
            onLogout={onAdminLogout}
            dailyUpdate={dailyUpdate}
            dailyHistory={dailyHistory}
            dailyLoading={dailyLoading}
            dailyError={dailyError}
            nextUpdateAt={nextUpdateAt}
            questProgress={questProgress}
            activeTheme={theme}
            onRefreshDaily={onRefreshDaily}
            onApplyDailyPreset={onApplyDailyPreset}
            onEditDaily={onEditDaily}
            onDeleteDaily={onDeleteDaily}
            onPlayGame={onSelectGame}
            publicConfig={publicConfig}
            onPublicConfigUpdated={onPublicConfigUpdated}
          />
        </React.Suspense>
      )}

      {activeSection === 'games' && (
        <>
          {/* Thanh chuyển 4 mục chính: Relaxing, Mobile, Multiplayer, Lab */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] shadow-xs">
            {(
              [
                {
                  id: 'relaxing' as const,
                  label: 'Relaxing Game',
                  shortLabel: 'Relaxing',
                  hint: `${GAMES_CATALOG.length} trò thư giãn`,
                  icon: <Leaf className="w-4 h-4 text-emerald-500" />,
                },
                {
                  id: 'mobile' as const,
                  label: 'Mobile Game',
                  shortLabel: 'Mobile',
                  hint: 'Block Blast · Boba 3D · Stool Stacker',
                  icon: <Smartphone className="w-4 h-4 text-rose-500" />,
                },
                {
                  id: 'multiplayer' as const,
                  label: 'Multiplayer Game',
                  shortLabel: 'Multiplayer',
                  hint: 'Xây Khối 3D Mở · Ma Sói · Mèo Nổ',
                  icon: <Users className="w-4 h-4 text-sky-500" />,
                },
                {
                  id: 'lab' as const,
                  label: 'Lab Game 3D',
                  shortLabel: 'Lab 3D',
                  hint: '9 Lab học tập',
                  icon: <FlaskConical className="w-4 h-4 text-violet-500" />,
                },
              ]
            ).map((tab) => {
              const active = gamesSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.05);
                    setGamesSubTab(tab.id);
                    setSelectedCategory(null);
                  }}
                  className={`min-w-0 rounded-xl px-1.5 sm:px-4 py-2 sm:py-2.5 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 transition cursor-pointer ${
                    active
                      ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="shrink-0">{tab.icon}</span>
                  <span className="min-w-0 w-full sm:w-auto text-center sm:text-left leading-tight">
                    <span className="block text-[11px] sm:text-xs font-extrabold truncate">
                      <span className="sm:hidden">{tab.shortLabel}</span>
                      <span className="hidden sm:inline">{tab.label}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {gamesSubTab === 'mobile' && (
            <React.Suspense fallback={<SectionLazyFallback />}>
              <MobileGamesHub />
            </React.Suspense>
          )}

          {gamesSubTab === 'multiplayer' && (
            <React.Suspense fallback={<SectionLazyFallback />}>
              <RoomsLobby
                embedded
                showMultiplayerBanner
                defaultGameType="voxel-craft"
                adminToken={adminToken}
                onRefreshStreak={onRefreshStreak}
              />
            </React.Suspense>
          )}

          {gamesSubTab === 'lab' && (
            <React.Suspense fallback={<SectionLazyFallback />}>
              <LabGamesHub />
            </React.Suspense>
          )}

          {gamesSubTab === 'relaxing' && (
            <>
              {selectedCategory === null ? (
                /* Mặc định trong Relaxing Game: Chỉ hiển thị 4 thẻ mục con giống hệt ảnh mẫu bạn gửi, chưa hiện game vội */
                <div className="space-y-6">
                  <section className="relative overflow-hidden rounded-3xl border border-[var(--border-cartoon)] shadow-[var(--shadow-cartoon)] min-h-[190px] flex items-center">
                    <img
                      src={heroBannerImg}
                      alt="Bàn đồ chơi thư giãn thực tế dễ thương MochiChill"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/84 to-white/20 dark:from-slate-950/92 dark:via-slate-950/76 dark:to-slate-950/25"
                    />
                    <div className="relative z-10 w-full p-4 sm:p-8 flex flex-col gap-3 max-w-2xl">
                      <h1 className="text-xl sm:text-3xl font-black font-display text-slate-900 dark:text-white leading-tight">
                        Chọn góc thư giãn
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        Bấm vào một trong các mục con bên dưới để khám phá danh sách trò chơi thư giãn tương ứng.
                      </p>
                    </div>
                  </section>

                  {/* 4 Thẻ Mục Con Giống Hệt Ảnh Mẫu */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {CATEGORY_GROUPS.map((group) => {
                      const photo = CATEGORY_PHOTOS[group.id];
                      const count = GAMES_CATALOG.filter((g) => g.category === group.id).length;
                      return (
                        <button
                          key={group.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playUiTap(1.08);
                            setSelectedCategory(group.id);
                          }}
                          className="relative overflow-hidden rounded-3xl aspect-[16/10] sm:aspect-[16/9] text-left cursor-pointer transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98] border-2 border-[var(--border-cartoon)] shadow-lg group"
                        >
                          <img
                            src={photo.img}
                            alt={photo.shortLabel}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent"
                          />
                          <div className="relative z-10 h-full p-5 flex flex-col justify-end">
                            <p className="text-xs font-medium text-white/85 tabular-nums mb-0.5">
                              {count} trò chơi · {photo.countLabel}
                            </p>
                            <h3 className="text-lg sm:text-xl font-black font-display text-white leading-tight">
                              {photo.shortLabel}
                            </h3>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Khi đã bấm vào mục con: Hiển thị nút quay lại và danh sách các trò chơi thuộc mục con đó */
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(0.95);
                        setSelectedCategory(null);
                      }}
                      className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer transition"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Quay lại các mục con</span>
                    </button>

                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm trò chơi..."
                        className="w-full rounded-full bg-[var(--bg-surface)] border border-[var(--border-cartoon)] pl-9 pr-9 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {GAMES_CATALOG.filter((g) => g.category === selectedCategory)
                      .filter((g) =>
                        normalizedQuery
                          ? g.title.toLowerCase().includes(normalizedQuery) ||
                            g.subtitle.toLowerCase().includes(normalizedQuery)
                          : true,
                      )
                      .map((game) => {
                        const isPinned = pinnedIds.includes(game.id);
                        const tintBg = theme === 'dark' ? game.bgTintDark : game.bgTintLight;
                        return (
                          <article
                            key={game.id}
                            onClick={() => {
                              soundEngine.playUiTap(1.05);
                              onSelectGame(game.id);
                            }}
                            className="cartoon-card cartoon-card-interactive rounded-2xl p-4 flex flex-col justify-between gap-4 cursor-pointer group"
                          >
                            <div className="flex items-start gap-3.5">
                              <div
                                style={{backgroundColor: tintBg}}
                                className="w-16 h-16 rounded-2xl border border-[var(--border-cartoon)] shadow-inner flex items-center justify-center shrink-0 group-hover:scale-105 transition"
                              >
                                <CartoonThumbnail id={game.id} className="w-13 h-13" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-1.5">
                                  <h3 className="text-[15px] font-bold font-display text-[var(--text-primary)] leading-snug line-clamp-1">
                                    {game.title}
                                  </h3>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      soundEngine.playUiTap(isPinned ? 0.85 : 1.15);
                                      onTogglePin(game.id);
                                    }}
                                    className={`p-1.5 rounded-lg transition cursor-pointer shrink-0 ${
                                      isPinned
                                        ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/50'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                    }`}
                                  >
                                    <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
                                  </button>
                                </div>
                                <p className="mt-0.5 text-[11px] font-medium text-[var(--text-muted)] truncate">
                                  {game.categoryLabel} · {game.interactionsHint}
                                </p>
                                <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                                  {game.subtitle}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              className="cartoon-btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-4 text-xs font-semibold cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Chơi ngay</span>
                            </button>
                          </article>
                        );
                      })}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};
