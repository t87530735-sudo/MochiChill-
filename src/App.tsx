import React, {useState, useEffect, useCallback, useRef, lazy, Suspense} from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Smartphone,
  Pin,
  Sun,
  Coffee,
  Moon,
  CloudRain,
  Waves,
  Clock,
  Palette,
  ExternalLink,
  Menu,
  X,
  Gamepad2,
  Swords,
  GitBranch,
  MessageSquarePlus,
  Trophy,
  ShieldCheck,
  Settings,
  Wrench,
  ShoppingBag,
  Coins,
  Trees,
} from 'lucide-react';
import {GAMES_CATALOG} from './data/games';
import {COMPETITION_PRIZES, SEASONAL_EVENTS} from './data/events';
import {GAME_STAGE_SURFACE, REAL_TEXTURES} from './data/textures';
import {
  AmbientMode,
  DailyDevUpdate,
  GameCategory,
  GameId,
  PublicAppConfig,
  SeasonEventId,
  StreakCompetitionState,
  ThemeMode,
} from './types/hub';
import {soundEngine} from './utils/soundEngine';
import {subscribeGameProgress} from './utils/gameProgress';
import {setGlobalParticlePalette} from './utils/particles';
import {applyGlobalLanguageTranslation} from './utils/autoTranslateEn';
import {fetchWithTransientRetry} from './utils/apiRetry';
import {Language, loadSavedLanguage, saveLanguage, t} from './utils/i18n';
import {HomeHub, HubSection} from './components/HomeHub';
import {SparkleOverlay} from './components/SparkleOverlay';
import {PWAInstallButton} from './components/PWAInstallButton';
import {OfflineIndicator} from './components/OfflineIndicator';

import {getShopWallet, subscribeShopWallet, type ShopWallet} from './utils/shopStore';

const SettingsModal = lazy(() => import('./components/SettingsModal').then((m) => ({default: m.SettingsModal})));
const LiveStreakWidgetView = lazy(() => import('./components/LiveStreakWidgetView').then((m) => ({default: m.LiveStreakWidgetView})));
const ShopModal = lazy(() => import('./components/ShopModal').then((m) => ({default: m.ShopModal})));
const MochiCatCompanion = lazy(() => import('./components/MochiCatCompanion').then((m) => ({default: m.MochiCatCompanion})));
const PopItGame = lazy(() => import('./components/games/PopItGame').then((m) => ({default: m.PopItGame})));
const SquishyGame = lazy(() => import('./components/games/SquishyGame').then((m) => ({default: m.SquishyGame})));
const SpinnerGame = lazy(() => import('./components/games/SpinnerGame').then((m) => ({default: m.SpinnerGame})));
const BubbleWrapGame = lazy(() => import('./components/games/BubbleWrapGame').then((m) => ({default: m.BubbleWrapGame})));
const DalgonaGame = lazy(() => import('./components/games/DalgonaGame').then((m) => ({default: m.DalgonaGame})));
const HydraulicPressGame = lazy(() => import('./components/games/HydraulicPressGame').then((m) => ({default: m.HydraulicPressGame})));
const SoapCarvingGame = lazy(() => import('./components/games/SoapCarvingGame').then((m) => ({default: m.SoapCarvingGame})));
const CrocodileGame = lazy(() => import('./components/games/CrocodileGame').then((m) => ({default: m.CrocodileGame})));
const ZenChimeGame = lazy(() => import('./components/games/ZenChimeGame').then((m) => ({default: m.ZenChimeGame})));
const DiceBowlingGame = lazy(() => import('./components/games/DiceBowlingGame').then((m) => ({default: m.DiceBowlingGame})));
const ChalkboardGame = lazy(() => import('./components/games/ChalkboardGame').then((m) => ({default: m.ChalkboardGame})));
const ZenSandGame = lazy(() => import('./components/games/ZenSandGame').then((m) => ({default: m.ZenSandGame})));
const SlimeGame = lazy(() => import('./components/games/SlimeGame').then((m) => ({default: m.SlimeGame})));
const PuzzlesGame = lazy(() => import('./components/games/PuzzlesGame').then((m) => ({default: m.PuzzlesGame})));
const TransformRobotGame = lazy(() => import('./components/games/TransformRobotGame').then((m) => ({default: m.TransformRobotGame})));
const DominoGame = lazy(() => import('./components/games/DominoGame').then((m) => ({default: m.DominoGame})));
const KoiPondGame = lazy(() => import('./components/games/KoiPondGame').then((m) => ({default: m.KoiPondGame})));
const WaterSortGame = lazy(() => import('./components/games/WaterSortGame').then((m) => ({default: m.WaterSortGame})));
const NutSortGame = lazy(() => import('./components/games/NutSortGame').then((m) => ({default: m.NutSortGame})));
const WoodScrewGame = lazy(() => import('./components/games/WoodScrewGame').then((m) => ({default: m.WoodScrewGame})));
const FlowConnectGame = lazy(() => import('./components/games/FlowConnectGame').then((m) => ({default: m.FlowConnectGame})));
const FlowerPetalsGame = lazy(() => import('./components/games/FlowerPetalsGame').then((m) => ({default: m.FlowerPetalsGame})));
const FruitKnifeGame = lazy(() => import('./components/games/FruitKnifeGame').then((m) => ({default: m.FruitKnifeGame})));
const WoodworkingGame = lazy(() => import('./components/games/WoodworkingGame').then((m) => ({default: m.WoodworkingGame})));
const FidgetShelfGame = lazy(() => import('./components/games/FidgetShelfGame').then((m) => ({default: m.FidgetShelfGame})));
const MatchaWhiskGame = lazy(() => import('./components/games/MatchaWhiskGame').then((m) => ({default: m.MatchaWhiskGame})));
const BobaShakeGame = lazy(() => import('./components/games/BobaShakeGame').then((m) => ({default: m.BobaShakeGame})));
const PotteryWheelGame = lazy(() => import('./components/games/PotteryWheelGame').then((m) => ({default: m.PotteryWheelGame})));
const Fireworks2027Game = lazy(() => import('./components/games/Fireworks2027Game').then((m) => ({default: m.Fireworks2027Game})));
const MakeBanhMiGame = lazy(() => import('./components/games/MakeBanhMiGame').then((m) => ({default: m.MakeBanhMiGame})));
const FrySubjectsGame = lazy(() => import('./components/games/FrySubjectsGame').then((m) => ({default: m.FrySubjectsGame})));

const GameLazyFallback = () => (
  <div className="py-16 w-full flex flex-col items-center justify-center gap-2 text-xs font-bold text-[var(--text-muted)]">
    <div className="w-7 h-7 rounded-full border-2 border-[var(--border-cartoon)] border-t-[var(--accent-primary)] animate-spin" />
    <span>Đang tải trò chơi...</span>
  </div>
);

const STORAGE_PINS_KEY = 'mochichill_pinned_games';
const STORAGE_THEME_KEY = 'mochichill_theme_mode';
const STORAGE_QUEST_KEY = 'mochichill_quest_progress';
const STORAGE_CLAIMED_KEY = 'mochichill_claimed_events';
const STORAGE_USER_BG_KEY = 'mochichill_user_bg_skin';

const VALID_THEMES: ThemeMode[] = [
  'light',
  'soothing',
  'dark',
  'sakura',
  'winter',
  'lantern',
  'newyear-2027',
  'ai-daily',
];

const EMPTY_PUBLIC_CONFIG: PublicAppConfig = {
  backgroundSkin: null,
  backgroundSkins: [],
  activeBackgroundSkinId: null,
  customEvents: [],
  aiAppUpdate: null,
  aiAppUpdates: [],
  activeAiUpdateId: null,
  dailyUpdates: [],
};

function getLocalDateString(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTimer(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isSafeImageDataUrl(url: string): boolean {
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(url);
}

const RelaxTimer = React.memo(function RelaxTimer() {
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const iv = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(iv);
  }, [paused]);

  return (
    <button
      type="button"
      onClick={() => {
        soundEngine.playUiTap(1.0);
        setPaused((p) => !p);
      }}
      onDoubleClick={() => setSeconds(0)}
      title="Nhấn để tạm dừng/tiếp tục · Nhấn đúp để đặt lại"
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer tabular-nums whitespace-nowrap transition"
    >
      <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
      <span>{formatTimer(seconds)}</span>
    </button>
  );
});

export default function App() {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [activeSection, setActiveSection] = useState<HubSection>('games');
  const [activeFilter, setActiveFilter] = useState<'all' | 'pinned' | GameCategory>('all');
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(90);
  const [ambient, setAmbient] = useState<AmbientMode>('off');
  const [haptics, setHaptics] = useState(true);

  // Phiên đăng nhập quản trị viên chỉ lưu trong bộ nhớ React (không lưu vào localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Cấu hình công khai từ máy chủ cho mọi người dùng sử dụng
  const [publicConfig, setPublicConfig] = useState<PublicAppConfig>(EMPTY_PUBLIC_CONFIG);

  // Tùy chọn ảnh nền riêng của người dùng (hoặc 'none' để tắt); mặc định theo Admin
  const [userBgChoice, setUserBgChoice] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_USER_BG_KEY);
    } catch {
      return null;
    }
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY) as ThemeMode | null;
      if (saved && VALID_THEMES.includes(saved)) return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [pinnedIds, setPinnedIds] = useState<GameId[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PINS_KEY);
      if (raw) return JSON.parse(raw) as GameId[];
    } catch {
      // ignore
    }
    return ['squishy', 'pop-it', 'bubble-wrap'];
  });

  const [questProgress, setQuestProgress] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_QUEST_KEY);
      if (raw) return JSON.parse(raw) as Record<string, number>;
    } catch {
      // ignore
    }
    return {};
  });

  const [claimedEvents, setClaimedEvents] = useState<SeasonEventId[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CLAIMED_KEY);
      if (raw) return JSON.parse(raw) as SeasonEventId[];
    } catch {
      // ignore
    }
    return [];
  });

  const [dailyUpdate, setDailyUpdate] = useState<DailyDevUpdate | null>(null);
  const [dailyHistory, setDailyHistory] = useState<DailyDevUpdate[]>([]);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailyError, setDailyError] = useState<string | null>(null);
  const [nextUpdateAt, setNextUpdateAt] = useState<string | null>(null);
  const [lastFetchedDate, setLastFetchedDate] = useState<string>(getLocalDateString());
  const [streakState, setStreakState] = useState<StreakCompetitionState | null>(null);
  const [navDrawerOpen, setNavDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopWallet, setShopWallet] = useState<ShopWallet>(getShopWallet);

  useEffect(() => subscribeShopWallet(setShopWallet), []);
  const [language, setLanguage] = useState<Language>(() => loadSavedLanguage());
  const pendingScoreRef = useRef(0);
  const scoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLanguageChange = useCallback((lang: Language) => {
    setLanguage(lang);
    saveLanguage(lang);
  }, []);

  useEffect(() => {
    applyGlobalLanguageTranslation(language);
  }, [language]);

  const [isWidgetMode, setIsWidgetMode] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('view') === 'widget';
    } catch {
      return false;
    }
  });

  // Auto-open Settings modal when launched from the Streaks home screen shortcut
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('widget') === 'streaks') {
        setSettingsOpen(true);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!navDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navDrawerOpen]);

  const loadStreakState = useCallback(async () => {
    try {
      const today = getLocalDateString();
      const res = await fetch(`/api/streak?date=${encodeURIComponent(today)}`);
      if (!res.ok) return;
      const data = (await res.json()) as StreakCompetitionState;
      setStreakState(data);
    } catch {
      // bỏ qua khi ngoại tuyến
    }
  }, []);

  // Tải cấu hình công khai cho mọi người dùng
  const loadPublicConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/public/config');
      if (!res.ok) return;
      const data = (await res.json()) as PublicAppConfig;
      setPublicConfig({
        backgroundSkin: data.backgroundSkin ?? null,
        backgroundSkins: Array.isArray(data.backgroundSkins) ? data.backgroundSkins : [],
        activeBackgroundSkinId: data.activeBackgroundSkinId ?? null,
        customEvents: Array.isArray(data.customEvents) ? data.customEvents : [],
        aiAppUpdate: data.aiAppUpdate ?? null,
        aiAppUpdates: Array.isArray(data.aiAppUpdates) ? data.aiAppUpdates : [],
        activeAiUpdateId: data.activeAiUpdateId ?? null,
        dailyUpdates: Array.isArray(data.dailyUpdates) ? data.dailyUpdates : [],
      });
    } catch {
      // giữ nguyên khi ngoại tuyến
    }
  }, []);

  useEffect(() => {
    loadPublicConfig();
    loadStreakState();
  }, [loadPublicConfig, loadStreakState]);

  const effectiveDaily = dailyUpdate ?? publicConfig.dailyUpdates[0] ?? null;

  // Đồng bộ theme, màu AI & bảng màu hạt lấp lánh
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove(
      'dark',
      'theme-soothing',
      'theme-sakura',
      'theme-winter',
      'theme-lantern',
      'theme-newyear-2027',
      'theme-ai-daily',
    );
    root.style.removeProperty('--ai-canvas');
    root.style.removeProperty('--ai-accent');

    if (theme === 'dark') root.classList.add('dark');
    else if (theme === 'soothing') root.classList.add('theme-soothing');
    else if (theme === 'sakura') root.classList.add('theme-sakura');
    else if (theme === 'winter') root.classList.add('theme-winter');
    else if (theme === 'lantern') root.classList.add('theme-lantern');
    else if (theme === 'newyear-2027') root.classList.add('theme-newyear-2027');
    else if (theme === 'ai-daily') {
      root.classList.add('theme-ai-daily');
      if (publicConfig.aiAppUpdate) {
        root.style.setProperty('--ai-canvas', publicConfig.aiAppUpdate.canvasHex);
        root.style.setProperty('--ai-accent', publicConfig.aiAppUpdate.accentHex);
      } else if (effectiveDaily) {
        root.style.setProperty('--ai-canvas', effectiveDaily.dailySkinBgHex);
        root.style.setProperty('--ai-accent', effectiveDaily.dailySkinAccentHex);
      }
    }

    const seasonMatch = [...publicConfig.customEvents, ...SEASONAL_EVENTS].find(
      (ev) => ev.rewardTheme === theme,
    );
    if (seasonMatch) {
      setGlobalParticlePalette(seasonMatch.particlePalette);
    } else if (publicConfig.aiAppUpdate?.sparkleColors?.length) {
      setGlobalParticlePalette(publicConfig.aiAppUpdate.sparkleColors);
    } else if (theme === 'ai-daily' && effectiveDaily) {
      setGlobalParticlePalette([effectiveDaily.dailySkinAccentHex, '#FDE047', '#38BDF8', '#F472B6']);
    } else {
      setGlobalParticlePalette(['#38BDF8', '#F472B6', '#FBBF24', '#34D399', '#A78BFA']);
    }

    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme, effectiveDaily, publicConfig.aiAppUpdate, publicConfig.customEvents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PINS_KEY, JSON.stringify(pinnedIds));
    } catch {
      // ignore
    }
  }, [pinnedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_QUEST_KEY, JSON.stringify(questProgress));
    } catch {
      // ignore
    }
  }, [questProgress]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CLAIMED_KEY, JSON.stringify(claimedEvents));
    } catch {
      // ignore
    }
  }, [claimedEvents]);

  const flushCompetitionScore = useCallback(async () => {
    const pts = Math.min(60, pendingScoreRef.current);
    pendingScoreRef.current = 0;
    if (pts <= 0) return;
    try {
      const res = await fetch('/api/competition/score', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({points: pts, date: getLocalDateString()}),
      });
      if (res.ok) {
        const data = (await res.json()) as StreakCompetitionState;
        setStreakState(data);
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    return subscribeGameProgress((gameId, amount, isWin) => {
      const addVal = Math.max(amount, isWin ? 1 : 0);
      if (addVal <= 0) return;
      setQuestProgress((prev) => ({
        ...prev,
        [gameId]: (prev[gameId] || 0) + addVal,
      }));

      // Tích điểm Cuộc thi 2027 cho IP hiện tại
      pendingScoreRef.current += isWin ? 20 : Math.min(4, addVal * 2);
      if (isWin) {
        if (scoreTimerRef.current) clearTimeout(scoreTimerRef.current);
        flushCompetitionScore();
      } else if (!scoreTimerRef.current) {
        scoreTimerRef.current = setTimeout(() => {
          scoreTimerRef.current = null;
          flushCompetitionScore();
        }, 1200);
      }
    });
  }, [flushCompetitionScore]);

  // Đồng bộ bản cập nhật Dev AI (trong Quản trị)
  const syncDailyUpdate = useCallback(
    async (forceGenerate = false, focusCategory?: string) => {
      if (!adminToken) return;
      const today = getLocalDateString();
      setLastFetchedDate(today);
      setDailyLoading(true);
      setDailyError(null);

      try {
        const res = forceGenerate
          ? await fetchWithTransientRetry('/api/ai-dev/generate', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${adminToken}`,
              },
              body: JSON.stringify({date: today, focusCategory}),
            })
          : await fetchWithTransientRetry(`/api/ai-dev/daily?date=${encodeURIComponent(today)}`, {
              headers: {Authorization: `Bearer ${adminToken}`},
            });

        if (res.status === 401) {
          setAdminToken(null);
          setDailyError('Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.');
          return;
        }

        const data = (await res.json()) as {
          current?: DailyDevUpdate;
          history?: DailyDevUpdate[];
          nextUpdateAt?: string;
          error?: string;
        };

        if (data.history) {
          setDailyHistory(data.history);
          setPublicConfig((prev) => ({...prev, dailyUpdates: data.history ?? prev.dailyUpdates}));
        }
        if (data.nextUpdateAt) setNextUpdateAt(data.nextUpdateAt);

        if (!res.ok || data.error) {
          setDailyError(data.error || 'Không thể tải bản cập nhật hôm nay từ Dev AI.');
        } else if (data.current) {
          setDailyUpdate(data.current);
        }
      } catch {
        setDailyError('Đang ngoại tuyến hoặc máy chủ AI chưa sẵn sàng.');
      } finally {
        setDailyLoading(false);
      }
    },
    [adminToken],
  );

  const handleEditDaily = async (date: string, patch: Partial<DailyDevUpdate>) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ai-dev/${encodeURIComponent(date)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.status === 401) {
      setAdminToken(null);
      return;
    }
    const data = (await res.json()) as {
      current?: DailyDevUpdate | null;
      history?: DailyDevUpdate[];
      error?: string;
    };
    if (!res.ok || data.error) {
      setDailyError(data.error || 'Không lưu được bản cập nhật.');
      return;
    }
    setDailyUpdate(data.current ?? null);
    setDailyHistory(data.history ?? []);
    setPublicConfig((prev) => ({...prev, dailyUpdates: data.history ?? []}));
  };

  const handleDeleteDaily = async (date: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ai-dev/${encodeURIComponent(date)}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${adminToken}`},
    });
    if (res.status === 401) {
      setAdminToken(null);
      return;
    }
    const data = (await res.json()) as {
      current?: DailyDevUpdate | null;
      history?: DailyDevUpdate[];
    };
    setDailyUpdate(data.current ?? null);
    setDailyHistory(data.history ?? []);
    setPublicConfig((prev) => ({...prev, dailyUpdates: data.history ?? []}));
  };

  useEffect(() => {
    if (adminToken) {
      syncDailyUpdate(false);
    }
  }, [adminToken, syncDailyUpdate]);

  useEffect(() => {
    if (!adminToken) return;
    const iv = setInterval(() => {
      const today = getLocalDateString();
      if (today !== lastFetchedDate) {
        syncDailyUpdate(false);
      }
    }, 60000);
    return () => clearInterval(iv);
  }, [adminToken, lastFetchedDate, syncDailyUpdate]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    soundEngine.setVolume(val / 100);
    if (val > 0 && muted) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
  };

  const handleAmbientChange = (next: AmbientMode) => {
    setAmbient(next);
    soundEngine.setAmbientMode(next);
  };

  const cycleAmbient = () => {
    const order: AmbientMode[] = ['off', 'rain', 'waves'];
    const next = order[(order.indexOf(ambient) + 1) % order.length];
    handleAmbientChange(next);
  };

  const toggleHaptics = () => {
    const next = !haptics;
    setHaptics(next);
    soundEngine.setHapticsEnabled(next);
    if (next) soundEngine.vibrate(15);
  };

  const togglePin = (id: GameId) => {
    setPinnedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    soundEngine.vibrate(10);
  };

  const openGame = (id: GameId) => {
    const canPlayFireworks =
      Boolean(streakState?.competitionEnded) && Boolean(streakState?.unlockedRewards.includes('prize-1'));
    if (id === 'fireworks-2027' && !canPlayFireworks) {
      setActiveGame(null);
      setActiveSection('events');
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }
    setActiveGame(id);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleCheckInStreak = async () => {
    const res = await fetch('/api/streak/checkin', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({date: getLocalDateString()}),
    });
    if (res.ok) {
      const data = (await res.json()) as StreakCompetitionState;
      setStreakState(data);
    }
  };

  const handleSaveNickname = async (nickname: string) => {
    const res = await fetch('/api/competition/profile', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({nickname, date: getLocalDateString()}),
    });
    if (res.ok) {
      const data = (await res.json()) as StreakCompetitionState;
      setStreakState(data);
    }
  };

  const handleSelectPrizeBg = async (prizeId: string | null) => {
    const res = await fetch('/api/competition/profile', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({activePrizeBgId: prizeId, date: getLocalDateString()}),
    });
    if (res.ok) {
      const data = (await res.json()) as StreakCompetitionState;
      setStreakState(data);
    } else {
      await loadStreakState();
    }
  };

  const handleClaimEvent = (eventId: SeasonEventId, rewardTheme: ThemeMode) => {
    setClaimedEvents((prev) => (prev.includes(eventId) ? prev : [...prev, eventId]));
    setTheme(rewardTheme);
  };

  const handleApplyDailyPreset = (update: DailyDevUpdate) => {
    setDailyUpdate(update);
    setTheme('ai-daily');
    setAmbient(update.ambientSuggestion);
    soundEngine.setAmbientMode(update.ambientSuggestion);
  };

  const handleSelectPublicBgSkin = (skinId: string | 'none') => {
    setUserBgChoice(skinId);
    try {
      localStorage.setItem(STORAGE_USER_BG_KEY, skinId);
    } catch {
      // ignore
    }
  };

  const handlePublicConfigUpdated = (nextCfg: PublicAppConfig) => {
    const prevHadAi = Boolean(publicConfig.aiAppUpdate);
    setPublicConfig(nextCfg);
    if (nextCfg.aiAppUpdate && (!prevHadAi || nextCfg.aiAppUpdate.id !== publicConfig.aiAppUpdate?.id)) {
      setTheme('ai-daily');
    } else if (!nextCfg.aiAppUpdate && theme === 'ai-daily' && !effectiveDaily) {
      setTheme('light');
    }
  };

  // Xác định ảnh nền đang hiển thị cho người dùng (ưu tiên lựa chọn cá nhân, mặc định theo Admin)
  const effectiveBgSkin =
    userBgChoice === 'none'
      ? null
      : userBgChoice
        ? publicConfig.backgroundSkins.find((s) => s.id === userBgChoice) ?? publicConfig.backgroundSkin
        : publicConfig.backgroundSkin;

  const selectedBgSkinId = userBgChoice === 'none' ? 'none' : effectiveBgSkin?.id ?? null;

  const safeBgSkinUrl =
    effectiveBgSkin && isSafeImageDataUrl(effectiveBgSkin.imageDataUrl)
      ? effectiveBgSkin.imageDataUrl
      : null;

  const currentMeta = activeGame ? GAMES_CATALOG.find((g) => g.id === activeGame) : null;

  const renderActiveGame = () => {
    switch (activeGame) {
      case 'pop-it':
        return <PopItGame />;
      case 'squishy':
        return <SquishyGame />;
      case 'spinner':
        return <SpinnerGame />;
      case 'bubble-wrap':
        return <BubbleWrapGame />;
      case 'dalgona':
        return <DalgonaGame />;
      case 'hydraulic':
        return <HydraulicPressGame />;
      case 'soap-carving':
        return <SoapCarvingGame />;
      case 'crocodile':
        return <CrocodileGame />;
      case 'zen-chime':
        return <ZenChimeGame />;
      case 'dice-bowling':
        return <DiceBowlingGame />;
      case 'chalkboard':
        return <ChalkboardGame />;
      case 'zen-sand':
        return <ZenSandGame />;
      case 'slime':
        return <SlimeGame />;
      case 'puzzles':
        return <PuzzlesGame />;
      case 'transform-robot':
        return <TransformRobotGame />;
      case 'domino':
        return <DominoGame />;
      case 'koi-pond':
        return <KoiPondGame />;
      case 'water-sort':
        return <WaterSortGame />;
      case 'nut-sort':
        return <NutSortGame />;
      case 'wood-screw':
        return <WoodScrewGame />;
      case 'flow-connect':
        return <FlowConnectGame />;
      case 'flower-petals':
        return <FlowerPetalsGame />;
      case 'fruit-knife':
        return <FruitKnifeGame />;
      case 'woodworking':
        return <WoodworkingGame />;
      case 'fidget-shelf':
        return <FidgetShelfGame />;
      case 'matcha-whisk':
        return <MatchaWhiskGame />;
      case 'boba-shake':
        return <BobaShakeGame />;
      case 'pottery-wheel':
        return <PotteryWheelGame />;
      case 'fireworks-2027':
        return <Fireworks2027Game />;
      case 'make-banh-mi':
        return <MakeBanhMiGame />;
      case 'fry-subjects':
        return <FrySubjectsGame />;
      default:
        return null;
    }
  };

  const activePrizeBg =
    streakState?.competitionEnded &&
    streakState?.activePrizeBgId &&
    streakState.unlockedRewards.includes(streakState.activePrizeBgId)
      ? COMPETITION_PRIZES.find((p) => p.id === streakState.activePrizeBgId) ?? null
      : null;

  if (isWidgetMode) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center text-white text-sm font-bold">
            Đang tải Live Widget...
          </div>
        }
      >
        <LiveStreakWidgetView
          streakState={streakState}
          onRefresh={loadStreakState}
          onCheckIn={handleCheckInStreak}
          onOpenApp={() => {
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              window.history.replaceState({}, '', url.toString());
            } catch {
              // ignore
            }
            setIsWidgetMode(false);
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col relative">
      {/* Lớp Nền Giải Thưởng Cuộc Thi Trực Tuyến 2027 (nếu đang chọn) */}
      {activePrizeBg && (
        <div
          aria-hidden="true"
          style={{background: activePrizeBg.bgStyleCss}}
          className="fixed inset-0 z-0 pointer-events-none opacity-85"
        />
      )}

      {/* Lớp Skin Nền Trang Web (Mặc định Admin đặt hoặc người dùng tự chọn trong kho) */}
      {safeBgSkinUrl && effectiveBgSkin && (
        <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
          <img
            src={safeBgSkinUrl}
            alt=""
            style={{
              opacity: effectiveBgSkin.opacity,
              filter: `blur(${effectiveBgSkin.blurPx}px)`,
            }}
            className="w-full h-full object-cover scale-105"
          />
          <div className="absolute inset-0 bg-[var(--bg-canvas)]/35" />
        </div>
      )}

      {/* Top Bar gọn đẹp với nút 3 gạch ở góc trên bên trái */}
      <header className="sticky top-0 z-40 studio-glass border-x-0 border-t-0 overflow-hidden">
        <div className="max-w-6xl mx-auto px-2.5 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.05);
                setNavDrawerOpen(true);
              }}
              aria-label="Mở menu 5 mục trang web"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition cursor-pointer shrink-0"
            >
              <Menu className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.0);
                setActiveGame(null);
                setActiveSection('games');
              }}
              className="flex items-center gap-1.5 sm:gap-2.5 text-sm sm:text-lg font-extrabold font-display text-[var(--text-primary)] min-w-0 overflow-hidden cursor-pointer"
            >
              <img
                src="/app-icon-clean.png"
                alt="MochiChill"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl shadow-xs ring-1 ring-black/5 shrink-0"
              />
              <span className="truncate hidden min-[370px]:inline">MochiChill</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1 text-xs font-bold text-[var(--text-secondary)]">
              {activeGame
                ? currentMeta?.title || 'Đang chơi'
                : activeSection === 'games'
                  ? t(language, 'navGames')
                  : activeSection === 'zoo'
                    ? (language === 'en' ? 'Saigon Zoo 3D' : 'Thảo Cầm Viên')
                    : activeSection === 'tools'
                      ? (language === 'en' ? 'Chill Tools' : 'Tiện ích Chill')
                      : activeSection === 'challenges'
                        ? t(language, 'navChallenges')
                        : activeSection === 'updates'
                          ? t(language, 'navUpdates')
                          : activeSection === 'feedback'
                            ? t(language, 'navFeedback')
                            : activeSection === 'events'
                              ? t(language, 'navEvents')
                              : t(language, 'navAdmin')}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.08);
                setShopOpen(true);
              }}
              aria-label="Shop Skin & Effect"
              title="Shop Skin & Effect"
              className="inline-flex items-center gap-1 sm:gap-1.5 rounded-full bg-gradient-to-r from-amber-500/15 to-rose-500/15 border border-amber-400/50 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-extrabold text-amber-700 dark:text-amber-300 hover:brightness-105 transition cursor-pointer shrink-0 tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Shop</span>
              <span className="inline-flex items-center gap-0.5 text-[11px]">
                <Coins className="w-3 h-3" />
                {shopWallet.coins}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.08);
                setSettingsOpen(true);
              }}
              aria-label={t(language, 'settingsTitle')}
              title={t(language, 'settingsTitle')}
              className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition cursor-pointer shrink-0"
            >
              <Settings className="w-4 h-4" />
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Ngăn kéo điều hướng 5 mục mở từ nút 3 gạch */}
      {navDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng MochiChill"
        >
          <div
            onClick={() => setNavDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-cartoon)] shadow-2xl flex flex-col p-5 justify-between">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-cartoon)]">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/app-icon-clean.png"
                    alt="MochiChill"
                    className="w-9 h-9 rounded-xl ring-1 ring-black/5"
                  />
                  <div>
                    <p className="text-base font-extrabold font-display text-[var(--text-primary)] leading-none">
                      MochiChill
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Không gian thư giãn</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNavDrawerOpen(false)}
                  aria-label="Đóng menu"
                  className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-1.5">
                {(
                  [
                    {
                      id: 'games' as const,
                      label: 'Trò chơi',
                      sub: 'Relaxing · Mobile · Multiplayer · Lab 3D',
                      icon: <Gamepad2 className="w-5 h-5" />,
                    },
                    {
                      id: 'zoo' as const,
                      label: 'Thảo Cầm Viên',
                      sub: '3D điện ảnh · Photo Mode · Sổ tay',
                      icon: <Trees className="w-5 h-5" />,
                    },
                    {
                      id: 'tools' as const,
                      label: 'Tiện ích Chill',
                      sub: 'Pomodoro · Hít thở · Âm nền · Việc',
                      icon: <Wrench className="w-5 h-5" />,
                    },
                    {
                      id: 'challenges' as const,
                      label: 'Thách đấu',
                      sub: 'Tạo phòng & đặc quyền 30s',
                      icon: <Swords className="w-5 h-5" />,
                    },
                    {
                      id: 'updates' as const,
                      label: 'Cập nhật',
                      sub: 'Cây phiên bản & hình nền',
                      icon: <GitBranch className="w-5 h-5" />,
                    },
                    {
                      id: 'feedback' as const,
                      label: 'Góp ý',
                      sub: 'Đề xuất & tiến độ phát triển',
                      icon: <MessageSquarePlus className="w-5 h-5" />,
                    },
                    {
                      id: 'events' as const,
                      label: 'Sự kiện',
                      sub: 'Cuộc thi 2027 & kho skin',
                      icon: <Trophy className="w-5 h-5" />,
                    },
                  ]
                ).map((item) => {
                  const isActive = !activeGame && activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.05);
                        setActiveGame(null);
                        setActiveSection(item.id);
                        if (item.id === 'games') setActiveFilter('all');
                        setNavDrawerOpen(false);
                      }}
                      className={`w-full rounded-2xl px-3.5 py-3 flex items-center gap-3 text-left transition cursor-pointer ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent'
                      }`}
                    >
                      <span className={isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}>
                        {item.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-extrabold">{item.label}</span>
                        <span className="block text-[11px] text-[var(--text-muted)] truncate">
                          {item.sub}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-3 border-t border-[var(--border-cartoon)] space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.05);
                  setNavDrawerOpen(false);
                  setSettingsOpen(true);
                }}
                className="w-full rounded-xl px-3 py-2 flex items-center gap-2.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition cursor-pointer"
              >
                <Settings className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>{t(language, 'settingsTitle')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.0);
                  setActiveGame(null);
                  setActiveSection('admin');
                  setNavDrawerOpen(false);
                }}
                className={`w-full rounded-xl px-3 py-2 flex items-center gap-2.5 text-xs font-bold transition cursor-pointer ${
                  !activeGame && activeSection === 'admin'
                    ? 'bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t(language, 'navAdmin')}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Thanh điều khiển không gian gọn nhẹ */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-3 sm:px-6 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl studio-glass px-2.5 sm:px-3.5 py-2">
          <div className="flex items-center gap-2">
            {activeGame && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(0.95);
                  setActiveGame(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:opacity-85 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Về Hub</span>
              </button>
            )}

            <RelaxTimer />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Chủ đề Sáng / Dịu mắt / Tối / Skin */}
            <div
              className="flex items-center gap-0.5 rounded-full bg-[var(--bg-elevated)] p-0.5"
              role="group"
              aria-label="Chế độ màu sắc giao diện"
            >
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.05);
                  setTheme('light');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  theme === 'light'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Sáng</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.05);
                  setTheme('soothing');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  theme === 'soothing'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Coffee className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Dịu mắt</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.05);
                  setTheme('dark');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  theme === 'dark'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden sm:inline">Tối</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.05);
                  setActiveGame(null);
                  setActiveSection('events');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  theme === 'winter' ||
                  theme === 'sakura' ||
                  theme === 'lantern' ||
                  theme === 'newyear-2027' ||
                  theme === 'ai-daily'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="Kho Skin theo mùa"
              >
                <Palette className="w-3.5 h-3.5 text-pink-500" />
                <span className="hidden sm:inline">Skin</span>
              </button>
            </div>

            {/* Tiếng ồn nền Stereo 3D */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.1);
                cycleAmbient();
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                ambient !== 'off'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title="Bật/Đổi tiếng mưa rơi hoặc sóng biển nổi"
            >
              {ambient === 'waves' ? (
                <Waves className="w-3.5 h-3.5" />
              ) : (
                <CloudRain className="w-3.5 h-3.5" />
              )}
              <span>
                {ambient === 'off' ? 'Nền: Tắt' : ambient === 'rain' ? 'Mưa rơi' : 'Sóng biển'}
              </span>
            </button>

            {/* Âm thanh */}
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-2.5 py-1">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="text-[var(--text-primary)] cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Âm lượng hiệu ứng"
                className="w-12 sm:w-20 accent-sky-600 cursor-pointer"
              />
            </div>

            {/* Rung phản hồi */}
            <button
              type="button"
              onClick={toggleHaptics}
              aria-pressed={haptics}
              title={haptics ? 'Tắt rung phản hồi' : 'Bật rung phản hồi'}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                haptics
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Nội dung chính */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {!activeGame ? (
          <HomeHub
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            pinnedIds={pinnedIds}
            onTogglePin={togglePin}
            onSelectGame={openGame}
            theme={theme}
            onSelectTheme={setTheme}
            questProgress={questProgress}
            claimedEvents={claimedEvents}
            onClaimEvent={handleClaimEvent}
            adminToken={adminToken}
            onAdminLoginSuccess={(tok) => setAdminToken(tok)}
            onAdminLogout={() => {
              setAdminToken(null);
              setDailyUpdate(null);
            }}
            dailyUpdate={effectiveDaily}
            dailyHistory={dailyHistory}
            dailyLoading={dailyLoading}
            dailyError={dailyError}
            nextUpdateAt={nextUpdateAt}
            onRefreshDaily={syncDailyUpdate}
            onApplyDailyPreset={handleApplyDailyPreset}
            onEditDaily={handleEditDaily}
            onDeleteDaily={handleDeleteDaily}
            publicConfig={publicConfig}
            onPublicConfigUpdated={handlePublicConfigUpdated}
            selectedBgSkinId={selectedBgSkinId}
            onSelectPublicBgSkin={handleSelectPublicBgSkin}
            streakState={streakState}
            onCheckInStreak={handleCheckInStreak}
            onSaveNickname={handleSaveNickname}
            onSelectPrizeBg={handleSelectPrizeBg}
            onStreakUpdated={(next) => setStreakState(next)}
            onRefreshStreak={loadStreakState}
            language={language}
          />
        ) : (
          <div className="space-y-5">
            {currentMeta && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold font-display text-[var(--text-primary)]">
                    {currentMeta.title}
                  </h1>
                  <p className="text-sm text-[var(--text-secondary)]">{currentMeta.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => togglePin(currentMeta.id)}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold border transition cursor-pointer ${
                    pinnedIds.includes(currentMeta.id)
                      ? 'bg-amber-100 border-amber-400 text-amber-700 dark:bg-amber-900/40 dark:border-amber-600 dark:text-amber-300'
                      : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-primary)]'
                  }`}
                >
                  <Pin className={`w-4 h-4 ${pinnedIds.includes(currentMeta.id) ? 'fill-current' : ''}`} />
                  <span>{pinnedIds.includes(currentMeta.id) ? 'Đã ghim yêu thích' : 'Ghim trò chơi'}</span>
                </button>
              </div>
            )}

            {(() => {
              const surface = activeGame ? GAME_STAGE_SURFACE[activeGame] : null;
              const isRawCanvasGame =
                activeGame === 'koi-pond' ||
                activeGame === 'woodworking' ||
                activeGame === 'fruit-knife' ||
                activeGame === 'zen-sand' ||
                activeGame === 'fireworks-2027';

              if (!surface) {
                return (
                  <div className="game-stage-frame rounded-[2rem] p-5 sm:p-8 flex justify-center">
                    <Suspense fallback={<GameLazyFallback />}>{renderActiveGame()}</Suspense>
                  </div>
                );
              }

              return (
                <div
                  className={`photo-stage-frame rounded-[2rem] p-3.5 sm:p-6 lg:p-8 flex justify-center bg-cover bg-center ${
                    surface.isDark ? 'photo-stage-frame-dark' : ''
                  }`}
                  style={{
                    backgroundImage: `url(${REAL_TEXTURES[surface.texture]})`,
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{background: surface.overlayCss}}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 photo-sunlight-sheen"
                  />
                  <div
                    className={`relative z-10 w-full flex justify-center rounded-[1.5rem] ${
                      isRawCanvasGame
                        ? 'studio-photo-mat p-3.5 sm:p-5'
                        : 'studio-photo-mat p-4 sm:p-7'
                    }`}
                  >
                    <Suspense fallback={<GameLazyFallback />}>{renderActiveGame()}</Suspense>
                  </div>
                </div>
              );
            })()}

            <div className="pt-2">
              <p className="text-xs font-bold text-[var(--text-muted)] mb-2.5">Chuyển nhanh sang trò khác</p>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {GAMES_CATALOG.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => openGame(g.id)}
                    className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition whitespace-nowrap shrink-0 cursor-pointer ${
                      g.id === activeGame
                        ? 'bg-[var(--accent-primary)] text-white border-transparent'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-cartoon)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {g.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-4 text-center text-xs text-[var(--text-muted)] border-t border-[var(--border-cartoon)]">
        <div className="cartoon-card rounded-2xl px-4 py-3 inline-flex flex-wrap items-center justify-center gap-3 text-sm">
          <a
            href="https://giaoduconline.ai.studio/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Mở ứng dụng Giáo Dục Online"
            className="w-11 h-11 rounded-xl border border-[var(--border-cartoon)] overflow-hidden shadow-xs shrink-0 hover:scale-105 transition-transform"
          >
            <img
              src="/giaoduconline-icon.jpg"
              alt="App Icon Giáo Dục Online"
              className="w-full h-full object-cover scale-[1.42]"
            />
          </a>
          <div className="flex flex-wrap items-center justify-center gap-2 text-left">
            <span className="font-semibold text-[var(--text-primary)]">
              Quảng cáo : Trang web khác của mình
            </span>
            <a
              href="https://giaoduconline.ai.studio/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[var(--accent-primary)] hover:underline break-all"
            >
              <span>https://giaoduconline.ai.studio/</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>
        <p>
          MochiChill — {GAMES_CATALOG.length} trò chơi thư giãn thực tế, âm thanh ASMR nổi &amp; mèo MochiChill
        </p>
      </footer>

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            language={language}
            onLanguageChange={handleLanguageChange}
            theme={theme}
            onSelectTheme={setTheme}
            backgroundSkins={publicConfig.backgroundSkins}
            selectedBgSkinId={selectedBgSkinId}
            onSelectPublicBgSkin={handleSelectPublicBgSkin}
            onOpenSkinStore={() => {
              setActiveGame(null);
              setActiveSection('events');
            }}
            volume={volume}
            muted={muted}
            onVolumeChange={handleVolumeChange}
            onToggleMute={toggleMute}
            ambient={ambient}
            onAmbientChange={handleAmbientChange}
            haptics={haptics}
            onToggleHaptics={toggleHaptics}
            streakState={streakState}
            onCheckInStreak={handleCheckInStreak}
          />
        </Suspense>
      )}

      {shopOpen && (
        <Suspense fallback={null}>
          <ShopModal open={shopOpen} onClose={() => setShopOpen(false)} />
        </Suspense>
      )}

      <Suspense fallback={null}>
        <MochiCatCompanion onSelectGame={openGame} />
      </Suspense>
      <SparkleOverlay />
      <OfflineIndicator />
    </div>
  );
}
