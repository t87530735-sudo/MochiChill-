import React, {useState} from 'react';
import {
  X,
  Globe,
  Sun,
  Coffee,
  Moon,
  Palette,
  Volume2,
  VolumeX,
  CloudRain,
  Waves,
  Smartphone,
  Flame,
  Download,
  CheckCircle2,
  ArrowRight,
  Copy,
  Check,
  ExternalLink,
  Code2,
} from 'lucide-react';
import {APP_SKINS} from '../data/events';
import type {
  AmbientMode,
  StreakCompetitionState,
  ThemeMode,
  WebBackgroundSkin,
} from '../types/hub';
import {Language, t} from '../utils/i18n';
import {soundEngine} from '../utils/soundEngine';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  backgroundSkins: WebBackgroundSkin[];
  selectedBgSkinId: string | null;
  onSelectPublicBgSkin: (skinId: string | 'none') => void;
  onOpenSkinStore: () => void;
  volume: number;
  muted: boolean;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  ambient: AmbientMode;
  onAmbientChange: (mode: AmbientMode) => void;
  haptics: boolean;
  onToggleHaptics: () => void;
  streakState: StreakCompetitionState | null;
  onCheckInStreak: () => Promise<void>;
}

function getLast7Days(): Array<{date: string; shortLabel: string}> {
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const out: Array<{date: string; shortLabel: string}> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    out.push({date: `${y}-${m}-${day}`, shortLabel: days[d.getDay()]});
  }
  return out;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  language,
  onLanguageChange,
  theme,
  onSelectTheme,
  backgroundSkins,
  selectedBgSkinId,
  onSelectPublicBgSkin,
  onOpenSkinStore,
  volume,
  muted,
  onVolumeChange,
  onToggleMute,
  ambient,
  onAmbientChange,
  haptics,
  onToggleHaptics,
  streakState,
  onCheckInStreak,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [widgetNotice, setWidgetNotice] = useState<string | null>(null);
  const [widgetPlatform, setWidgetPlatform] = useState<'ios' | 'android' | 'desktop'>(() =>
    isIOS ? 'ios' : 'android',
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showSkinsInline, setShowSkinsInline] = useState(
    theme !== 'light' && theme !== 'soothing' && theme !== 'dark',
  );
  const [checkingIn, setCheckingIn] = useState(false);

  if (!open) return null;

  const streakDays = streakState?.streakDays ?? 0;
  const checkedInToday = Boolean(streakState?.checkedInToday);
  const rank = streakState?.rank ?? 1;
  const score = streakState?.competitionScore ?? 0;
  const historySet = new Set(streakState?.historyDates ?? []);
  const last7 = getLast7Days();

  const handleAddWidgetToHome = async () => {
    soundEngine.playUiTap(1.1);
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        setWidgetNotice(
          language === 'vi'
            ? 'Đã thêm MochiChill & lối tắt Streak ra màn hình chính!'
            : 'Added MochiChill & Streak shortcut to your home screen!',
        );
      }
      return;
    }
    setWidgetNotice(
      isIOS
        ? language === 'vi'
          ? 'Trên iPhone/iPad: nhấn Chia sẻ → "Thêm vào MH chính" để ghim Streak.'
          : 'On iPhone/iPad: tap Share → "Add to Home Screen" to pin your streak.'
        : language === 'vi'
          ? 'Trên Android/Chrome: mở menu ⋮ → "Thêm vào màn hình chính", sau đó nhấn giữ biểu tượng để ghim lối tắt Streaks!'
          : 'On Android/Chrome: tap ⋮ → "Add to Home screen", then long-press the icon to pin the Streaks shortcut!',
    );
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const liveApiUrl = `${origin}/api/widget/streak`;
  const liveWidgetUrl = `${origin}/?view=widget`;

  const scriptableCode = `// MochiChill Real Live iOS Widget (Scriptable)
const API_URL = "${liveApiUrl}";
const data = await new Request(API_URL).loadJSON();

const w = new ListWidget();
w.url = "${liveWidgetUrl}";
w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
const bg = new LinearGradient();
bg.colors = [new Color("#0F172A"), new Color("#1E293B")];
bg.locations = [0, 1];
w.backgroundGradient = bg;
w.setPadding(14, 14, 14, 14);

const hdr = w.addText("🔥 MOCHICHILL · LIVE");
hdr.font = Font.boldSystemFont(10);
hdr.textColor = new Color("#FDBA74");
w.addSpacer(6);

const num = w.addText(data.streakDays + " ngày");
num.font = Font.heavySystemFont(28);
num.textColor = Color.white();

const sub = w.addText("Hạng #" + data.rank + " · " + data.competitionScore + "đ");
sub.font = Font.semiboldSystemFont(11);
sub.textColor = new Color("#CBD5E1");
w.addSpacer(6);

const st = w.addText(data.checkedInToday ? "✅ Đã điểm danh" : "⏰ Chưa điểm danh");
st.font = Font.boldSystemFont(11);
st.textColor = new Color(data.checkedInToday ? "#4ADE80" : "#FBBF24");

if (config.runsInWidget) {
  Script.setWidget(w);
} else {
  w.presentSmall();
}
Script.complete();`;

  const kwgtFormula = `$wg("${liveApiUrl}", json, .streakDays)$`;

  const handleCopyText = async (key: string, text: string, notice: string) => {
    soundEngine.playUiTap(1.1);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    setWidgetNotice(notice);
    window.setTimeout(() => setCopiedKey(null), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'settingsTitle')}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl p-5 sm:p-7 space-y-6 animate-sheet-up"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-cartoon)]">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[var(--text-primary)]">
              {t(language, 'settingsTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              {t(language, 'settingsSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(0.95);
              onClose();
            }}
            aria-label={t(language, 'closeMenu')}
            className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Language */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            <Globe className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>{t(language, 'langSection')}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                {id: 'vi' as const, label: 'Tiếng Việt', flag: '🇻🇳', sub: 'Mặc định'},
                {id: 'en' as const, label: 'English', flag: '🇬🇧', sub: 'International'},
              ]
            ).map((opt) => {
              const active = language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.08);
                    onLanguageChange(opt.id);
                  }}
                  className={`rounded-2xl border-2 px-4 py-3 flex items-center gap-3 text-left transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="text-2xl leading-none">{opt.flag}</span>
                  <div>
                    <p className="text-sm font-extrabold">{opt.label}</p>
                    <p className="text-[11px] opacity-75">{opt.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Mode & Skin Store */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
              <Palette className="w-4 h-4 text-pink-500" />
              <span>{t(language, 'themeSection')}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.0);
                onClose();
                onOpenSkinStore();
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              <span>{t(language, 'openFullSkins')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.05);
                onSelectTheme('light');
                setShowSkinsInline(false);
              }}
              className={`rounded-2xl border-2 py-2.5 px-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer transition ${
                theme === 'light'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
              }`}
            >
              <Sun className="w-4 h-4 text-amber-500" />
              <span>{t(language, 'themeLight')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.05);
                onSelectTheme('soothing');
                setShowSkinsInline(false);
              }}
              className={`rounded-2xl border-2 py-2.5 px-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer transition ${
                theme === 'soothing'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
              }`}
            >
              <Coffee className="w-4 h-4 text-emerald-600" />
              <span>{t(language, 'themeSoothing')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.05);
                onSelectTheme('dark');
                setShowSkinsInline(false);
              }}
              className={`rounded-2xl border-2 py-2.5 px-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer transition ${
                theme === 'dark'
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
              }`}
            >
              <Moon className="w-4 h-4 text-sky-400" />
              <span>{t(language, 'themeDark')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.05);
                setShowSkinsInline((v) => !v);
              }}
              className={`rounded-2xl border-2 py-2.5 px-3 flex flex-col items-center gap-1 text-xs font-bold cursor-pointer transition ${
                showSkinsInline || (theme !== 'light' && theme !== 'soothing' && theme !== 'dark')
                  ? 'bg-[var(--accent-soft)] border-pink-400 text-[var(--text-primary)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
              }`}
            >
              <Palette className="w-4 h-4 text-pink-500" />
              <span>{t(language, 'themeSkinStore')}</span>
            </button>
          </div>

          {showSkinsInline && (
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5 space-y-3">
              <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                {t(language, 'themeSkinHint')}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {APP_SKINS.filter((s) => s.isSeasonal).map((skin) => {
                  const active = theme === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.08);
                        onSelectTheme(skin.id);
                      }}
                      className={`rounded-xl border-2 p-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] shadow-sm'
                          : 'border-[var(--border-cartoon)] bg-[var(--bg-surface)]/70 hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      <div className="flex items-center gap-1 mb-1.5">
                        <span
                          className="w-4 h-4 rounded-full border border-black/10"
                          style={{backgroundColor: skin.previewPrimary}}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/10"
                          style={{backgroundColor: skin.previewAccent}}
                        />
                      </div>
                      <p className="text-[11px] font-extrabold text-[var(--text-primary)] line-clamp-1">
                        {skin.name}
                      </p>
                    </button>
                  );
                })}
              </div>

              {backgroundSkins.length > 0 && (
                <div className="pt-2 border-t border-[var(--border-cartoon)] space-y-2">
                  <p className="text-[11px] font-bold text-[var(--text-muted)]">
                    {language === 'vi' ? 'Hình nền tùy chỉnh' : 'Custom Wallpapers'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectPublicBgSkin('none')}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                        selectedBgSkinId === 'none'
                          ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] border-transparent'
                          : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {language === 'vi' ? 'Tắt nền' : 'No wallpaper'}
                    </button>
                    {backgroundSkins.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => onSelectPublicBgSkin(bg.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                          selectedBgSkinId === bg.id
                            ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] border-transparent'
                            : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {bg.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 3. Volume, Ambient & Haptics */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            {muted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-rose-500" />
            ) : (
              <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
            )}
            <span>{t(language, 'audioSection')}</span>
          </div>

          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 space-y-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] flex items-center justify-center cursor-pointer shrink-0"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
                )}
              </button>
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--text-primary)] mb-1">
                  <span>{t(language, 'masterVolume')}</span>
                  <span className="tabular-nums">{muted ? 0 : volume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={muted ? 0 : volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-cartoon)]">
              <span className="text-xs font-bold text-[var(--text-secondary)]">
                {t(language, 'ambientSound')}
              </span>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    {id: 'off' as const, label: language === 'vi' ? 'Tắt' : 'Off', icon: null},
                    {id: 'rain' as const, label: t(language, 'ambientRain'), icon: <CloudRain className="w-3.5 h-3.5" />},
                    {id: 'waves' as const, label: t(language, 'ambientWaves'), icon: <Waves className="w-3.5 h-3.5" />},
                  ]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.05);
                      onAmbientChange(m.id);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                      ambient === m.id
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'bg-[var(--bg-surface)] border border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-cartoon)]">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
                <Smartphone className="w-4 h-4" />
                <span>{t(language, 'hapticsLabel')}</span>
              </span>
              <button
                type="button"
                onClick={onToggleHaptics}
                aria-pressed={haptics}
                className={`w-11 h-6 rounded-full transition relative cursor-pointer ${
                  haptics ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    haptics ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* 4. Phone Home Screen Streak Widget */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            <Flame className="w-4 h-4 text-orange-500 fill-orange-400" />
            <span>{t(language, 'widgetSection')}</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{t(language, 'widgetDesc')}</p>

          {/* Realistic Phone Home Screen Streak Widget Preview */}
          <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-orange-50 via-amber-50 to-sky-50 dark:from-slate-900 dark:via-slate-800 dark:to-indigo-950 border border-orange-200/80 dark:border-white/15 shadow-md space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 shadow-lg flex items-center justify-center text-white">
                  <Flame className="w-7 h-7 fill-white" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-amber-300">
                    MochiChill · {t(language, 'widgetStreakLabel')}
                  </p>
                  <p className="text-2xl sm:text-3xl font-black font-display tabular-nums text-slate-900 dark:text-white leading-none mt-0.5">
                    {streakDays}{' '}
                    <span className="text-sm font-bold text-orange-600 dark:text-amber-300">
                      {t(language, 'widgetDaysUnit')}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={checkedInToday || checkingIn}
                onClick={async () => {
                  setCheckingIn(true);
                  try {
                    soundEngine.playCelebrate();
                    await onCheckInStreak();
                  } finally {
                    setCheckingIn(false);
                  }
                }}
                className={`rounded-full px-3.5 py-2 text-xs font-extrabold cursor-pointer transition shrink-0 ${
                  checkedInToday
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-orange-500 hover:bg-orange-600 text-white shadow-sm'
                }`}
              >
                {checkedInToday ? t(language, 'widgetCheckedIn') : t(language, 'widgetCheckInNow')}
              </button>
            </div>

            {/* 7-day dot strip */}
            <div className="grid grid-cols-7 gap-1.5">
              {last7.map((d, idx) => {
                const done = historySet.has(d.date) || (idx === 6 && checkedInToday);
                return (
                  <div
                    key={d.date}
                    className={`rounded-xl py-2 text-center text-[11px] font-extrabold transition ${
                      done
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'bg-white/75 dark:bg-white/10 text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    {d.shortLabel}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
              <span>
                {checkedInToday ? t(language, 'widgetCheckedIn') : t(language, 'widgetNeedCheckIn')}
              </span>
              <span className="tabular-nums">
                {t(language, 'widgetRankLabel')} #{rank} · {t(language, 'widgetScoreLabel')}: {score}
              </span>
            </div>
          </div>

          {/* Real Widget actions (no fake static PNG) */}
          <div className="flex flex-wrap gap-2">
            {isInstalled ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t(language, 'widgetInstalledBadge')}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleAddWidgetToHome}
                className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t(language, 'widgetAddBtn')}</span>
              </button>
            )}

            <a
              href="/?view=widget"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer transition"
            >
              <ExternalLink className="w-4 h-4 text-orange-500" />
              <span>{language === 'vi' ? 'Mở Widget trực tiếp' : 'Open Live Widget'}</span>
            </a>
          </div>

          {widgetNotice && (
            <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              {widgetNotice}
            </p>
          )}

          {/* Real OS Home Screen Widget Setup (Live Data API, Scriptable, KWGT, Windows PWA Widget) */}
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-primary)]">
                <Code2 className="w-4 h-4 text-orange-500" />
                <span>
                  {language === 'vi'
                    ? 'Cài Widget thật ngoài màn hình chính (dữ liệu live)'
                    : 'Install a Real Live Home Screen Widget'}
                </span>
              </p>
              <div className="flex items-center gap-1">
                {(
                  [
                    {id: 'ios' as const, label: 'iPhone'},
                    {id: 'android' as const, label: 'Android'},
                    {id: 'desktop' as const, label: 'Windows'},
                  ]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setWidgetPlatform(p.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer transition ${
                      widgetPlatform === p.id
                        ? 'bg-orange-500 text-slate-950'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-cartoon)]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {widgetPlatform === 'ios' && (
              <div className="space-y-2 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <p>
                  {language === 'vi'
                    ? 'Safari không cho phép trang web tự đặt Widget gốc lên màn hình chính iOS. Để có Widget thật tự cập nhật mỗi 30 phút (không phải ảnh): cài app miễn phí Scriptable → tạo Script mới → dán mã bên dưới → thêm Widget Scriptable ra màn hình chính.'
                    : 'iOS Safari does not let websites directly install native widgets. For a real auto-refreshing iOS widget (not an image), install free Scriptable, paste the script below, and add the Scriptable widget to your home screen.'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(
                        'scriptable',
                        scriptableCode,
                        language === 'vi'
                          ? 'Đã chép mã Widget iOS (Scriptable)! Dán vào ứng dụng Scriptable để dùng Widget thật.'
                          : 'Copied iOS Scriptable widget code!',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-white px-3 py-2 text-[11px] font-bold cursor-pointer"
                  >
                    {copiedKey === 'scriptable' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {language === 'vi' ? 'Chép mã Widget iOS (Scriptable)' : 'Copy iOS Scriptable Code'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(
                        'api',
                        liveApiUrl,
                        language === 'vi'
                          ? 'Đã chép API Widget trực tiếp!'
                          : 'Copied live Widget API URL!',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] text-[var(--text-primary)] px-3 py-2 text-[11px] font-bold cursor-pointer"
                  >
                    {copiedKey === 'api' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>API JSON</span>
                  </button>
                </div>
              </div>
            )}

            {widgetPlatform === 'android' && (
              <div className="space-y-2 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <p>
                  {language === 'vi'
                    ? 'Trên Android: nhấn giữ biểu tượng MochiChill đã cài để ghim lối tắt "Streak Live" ra màn hình chính, hoặc dùng KWGT / HTTP Widget kết nối thẳng API trực tiếp bên dưới để tạo Widget gốc tự cập nhật:'
                    : 'On Android: long-press the installed MochiChill icon to pin the "Streak Live" shortcut, or connect KWGT / HTTP Widget directly to the live JSON API below for a native auto-updating widget:'}
                </p>
                <div className="rounded-xl bg-slate-900 dark:bg-slate-950 text-cyan-200 p-2.5 text-[10px] font-mono break-all">
                  {kwgtFormula}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(
                        'kwgt',
                        kwgtFormula,
                        language === 'vi' ? 'Đã chép công thức KWGT!' : 'Copied KWGT formula!',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-white px-3 py-2 text-[11px] font-bold cursor-pointer"
                  >
                    {copiedKey === 'kwgt' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{language === 'vi' ? 'Chép công thức KWGT' : 'Copy KWGT Formula'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(
                        'api',
                        liveApiUrl,
                        language === 'vi' ? 'Đã chép link API Widget trực tiếp!' : 'Copied live Widget API URL!',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] text-[var(--text-primary)] px-3 py-2 text-[11px] font-bold cursor-pointer"
                  >
                    {copiedKey === 'api' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{language === 'vi' ? 'Chép API JSON' : 'Copy API JSON'}</span>
                  </button>
                </div>
              </div>
            )}

            {widgetPlatform === 'desktop' && (
              <div className="space-y-1.5 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <p>
                  {language === 'vi'
                    ? 'MochiChill đã tích hợp chuẩn PWA Widgets thật (Adaptive Card) ngay trong manifest ứng dụng. Khi cài đặt bằng Microsoft Edge trên Windows 11, Widget "MochiChill Streak Live" sẽ xuất hiện trong bảng Windows Widgets và tự cập nhật mỗi giờ từ máy chủ.'
                    : 'MochiChill registers a real PWA Adaptive Card Widget in the web app manifest. When installed via Microsoft Edge on Windows 11, "MochiChill Streak Live" appears directly in the Windows Widgets Board and refreshes automatically.'}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
