import React, {useState, useEffect} from 'react';
import {
  Calendar,
  CheckCircle2,
  Gift,
  Play,
  Palette,
  Image as ImageIcon,
  EyeOff,
  Flame,
  Trophy,
  Award,
  Medal,
  Lock,
  Sparkles,
  Check,
  Clock,
} from 'lucide-react';
import {
  APP_SKINS,
  COMPETITION_PRIZES,
  detectCurrentSeasonId,
  getDaysLeftInCurrentEvent,
  SEASONAL_EVENTS,
} from '../data/events';
import {
  GameId,
  SeasonalEvent,
  SeasonEventId,
  StreakCompetitionState,
  ThemeMode,
  WebBackgroundSkin,
} from '../types/hub';
import {emitVictoryParticles} from '../utils/particles';
import {soundEngine} from '../utils/soundEngine';

interface Props {
  customEvents?: SeasonalEvent[];
  backgroundSkins?: WebBackgroundSkin[];
  selectedBgSkinId?: string | null;
  onSelectPublicBgSkin?: (skinId: string | 'none') => void;
  questProgress: Record<string, number>;
  claimedEvents: SeasonEventId[];
  activeTheme: ThemeMode;
  onClaimEvent: (eventId: SeasonEventId, rewardTheme: ThemeMode) => void;
  onSelectTheme: (theme: ThemeMode) => void;
  onPlayGame: (gameId: GameId) => void;
  streakState: StreakCompetitionState | null;
  onCheckInStreak: () => Promise<void>;
  onSaveNickname: (nickname: string) => Promise<void>;
  onSelectPrizeBg: (prizeId: string | null) => Promise<void>;
}

export const SeasonalEventPanel: React.FC<Props> = ({
  customEvents = [],
  backgroundSkins = [],
  selectedBgSkinId = null,
  onSelectPublicBgSkin,
  questProgress,
  claimedEvents,
  activeTheme,
  onClaimEvent,
  onSelectTheme,
  onPlayGame,
  streakState,
  onCheckInStreak,
  onSaveNickname,
  onSelectPrizeBg,
}) => {
  const realSeasonId = detectCurrentSeasonId();
  const allEvents = [...customEvents, ...SEASONAL_EVENTS];
  const [selectedSeasonId, setSelectedSeasonId] = useState<SeasonEventId>(
    customEvents[0]?.id ?? realSeasonId,
  );
  const [nickInput, setNickInput] = useState(streakState?.nickname || '');
  const [nickSavedMsg, setNickSavedMsg] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const endsAtIso = streakState?.competitionEndsAt || '2027-01-15T16:59:59.000Z';
  const endsAtMs = new Date(endsAtIso).getTime();
  const competitionEnded = Boolean(streakState?.competitionEnded) || nowMs >= endsAtMs;
  const remainingMs = Math.max(0, endsAtMs - nowMs);

  useEffect(() => {
    const iv = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  const formatCountdown = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const hh = String(h).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return d > 0 ? `${d} ngày ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
  };

  const daysLeft = getDaysLeftInCurrentEvent();
  const currentEvent = allEvents.find((ev) => ev.id === selectedSeasonId) ?? allEvents[0];
  const isClaimed = claimedEvents.includes(currentEvent.id);

  const completedCount = currentEvent.quests.filter(
    (q) => (questProgress[q.gameId] || 0) >= q.target,
  ).length;
  const allQuestsDone = completedCount === currentEvent.quests.length;

  const unlockedRewards = competitionEnded ? streakState?.unlockedRewards || [] : [];
  const score = streakState?.competitionScore || 0;
  const rank = streakState?.rank || 1;
  const leaderboard = streakState?.leaderboard || [];

  const handleNickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickInput.trim();
    if (trimmed.length < 2) return;
    await onSaveNickname(trimmed);
    setNickSavedMsg(true);
    soundEngine.playPop(3);
    setTimeout(() => setNickSavedMsg(false), 2200);
  };

  const handleCheckInClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (checkingIn || streakState?.checkedInToday) return;
    setCheckingIn(true);
    try {
      await onCheckInStreak();
      soundEngine.playCelebrate();
      emitVictoryParticles(e.clientX, e.clientY, ['#EF4444', '#FBBF24', '#38BDF8', '#34D399']);
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* 1. Ngày đồng hành (Streaks lưu theo IP) & Cuộc Thi Năm Mới 2027 */}
      <section className="cartoon-card rounded-[2rem] p-6 sm:p-8 bg-gradient-to-br from-rose-50 via-amber-50 to-yellow-50 dark:from-slate-800 dark:via-rose-950/40 dark:to-amber-950/30 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-rose-600 dark:text-amber-300">
              <Trophy className="w-4 h-4" />
              <span>Cuộc Thi Thư Giãn Năm Mới 2027 · Giải Nhất / Nhì / Ba</span>
              {streakState && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--text-muted)]">IP thiết bị: {streakState.maskedIp}</span>
                </>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[var(--text-primary)]">
              Đua Top Thư Giãn &amp; Ngày Đồng Hành Theo IP
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Bảng xếp hạng chỉ ghi nhận người chơi thật theo địa chỉ IP (không có bot). Phần thưởng Giải Nhất, Nhì, Ba sẽ chính thức mở nhận khi thời gian thi kết thúc!
            </p>
            <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold">
              <Clock className={`w-4 h-4 ${competitionEnded ? 'text-emerald-500' : 'text-rose-500'}`} />
              {competitionEnded ? (
                <span className="text-emerald-600 dark:text-emerald-400">
                  Thời gian thi đã hết · Đã mở nhận thưởng cho Top 1, 2, 3!
                </span>
              ) : (
                <span className="text-[var(--text-primary)] tabular-nums">
                  Còn lại: <strong className="text-rose-600 dark:text-amber-300">{formatCountdown(remainingMs)}</strong> · Hết giờ thi mới được nhận quà
                </span>
              )}
            </div>
          </div>

          {/* Thẻ Streak nhanh */}
          <div className="rounded-3xl bg-[var(--bg-surface)] border-2 border-[var(--border-cartoon)] p-4 flex items-center gap-4 shrink-0">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/40 border-2 border-amber-400 flex items-center justify-center shrink-0">
              <Flame className="w-6 h-6 text-orange-500 fill-orange-400" />
            </div>
            <div>
              <div className="text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                {streakState?.streakDays ?? 0} ngày liên tiếp
              </div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                Tổng đồng hành: {streakState?.totalDays ?? 0} ngày · {score} điểm
              </div>
            </div>
            <button
              type="button"
              disabled={checkingIn || Boolean(streakState?.checkedInToday)}
              onClick={handleCheckInClick}
              className={`rounded-2xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0 transition ${
                streakState?.checkedInToday
                  ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-400'
                  : 'cartoon-btn-primary'
              }`}
            >
              {streakState?.checkedInToday ? 'Đã điểm danh hôm nay' : 'Điểm danh (+25đ)'}
            </button>
          </div>
        </div>

        {/* Cột 2 phần: Phần thưởng Giải Nhất/Nhì/Ba + Bảng Xếp Hạng Trực Tuyến */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Phần thưởng Giải Nhất, Nhì, Ba */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold font-display text-[var(--text-primary)] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-500" />
                <span>Phần Thưởng Trực Tuyến (Nền &amp; Trò Chơi Giới Hạn)</span>
              </h3>
              {streakState?.activePrizeBgId && (
                <button
                  type="button"
                  onClick={() => onSelectPrizeBg(null)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-2.5 py-1 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Tắt nền giải thưởng</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {COMPETITION_PRIZES.map((prize) => {
                const isUnlocked = competitionEnded && unlockedRewards.includes(prize.id);
                const isProvisionalLeader = !competitionEnded && score > 0 && rank === prize.rankNumber;
                const isBgApplied = streakState?.activePrizeBgId === prize.id;
                const MedalIcon = prize.rankNumber === 1 ? Trophy : prize.rankNumber === 2 ? Award : Medal;
                const badgeColors =
                  prize.rankNumber === 1
                    ? 'bg-amber-100 text-amber-800 border-amber-400 dark:bg-amber-900/40 dark:text-amber-300'
                    : prize.rankNumber === 2
                      ? 'bg-slate-100 text-slate-700 border-slate-400 dark:bg-slate-800 dark:text-slate-200'
                      : 'bg-orange-100 text-orange-800 border-orange-400 dark:bg-orange-900/40 dark:text-orange-300';

                return (
                  <div
                    key={prize.id}
                    className={`rounded-3xl bg-[var(--bg-surface)] border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isUnlocked
                        ? 'border-emerald-400 dark:border-emerald-600'
                        : isProvisionalLeader
                          ? 'border-amber-400 dark:border-amber-500'
                          : 'border-[var(--border-cartoon)]'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        style={{background: prize.bgStyleCss}}
                        className="w-14 h-14 rounded-2xl border-2 border-[var(--border-cartoon)] flex items-center justify-center shrink-0 shadow-xs"
                      >
                        <MedalIcon className="w-6 h-6 text-white drop-shadow" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-xs font-extrabold px-2 py-0.5 rounded-lg border ${badgeColors}`}>
                            {prize.rankLabel}
                          </span>
                          <span className="text-xs font-bold text-[var(--text-muted)]">
                            Hạng #{prize.rankNumber} khi hết giờ thi
                          </span>
                          {isProvisionalLeader && (
                            <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-300">
                              · Bạn đang tạm giữ vị trí này
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-[var(--text-primary)]">{prize.title}</h4>
                        <p className="text-xs text-[var(--text-secondary)]">{prize.description}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                      {isUnlocked ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              onSelectPrizeBg(isBgApplied ? null : prize.id);
                              soundEngine.playPop(4);
                              if (!isBgApplied) {
                                emitVictoryParticles(e.clientX, e.clientY, [prize.accentHex, '#FDE047', '#38BDF8']);
                              }
                            }}
                            className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                              isBgApplied
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)]'
                            }`}
                          >
                            {isBgApplied ? 'Đang dùng Nền này' : `Nhận & Dùng Nền ${prize.rankLabel}`}
                          </button>

                          {prize.unlocksGameId && (
                            <button
                              type="button"
                              onClick={() => onPlayGame(prize.unlocksGameId!)}
                              className="cartoon-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Chơi Pháo Hoa 2027</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--text-muted)]">
                          <Lock className="w-3.5 h-3.5" />
                          <span>
                            {!competitionEnded
                              ? 'Chỉ nhận khi hết thời gian thi'
                              : `Dành cho Hạng #${prize.rankNumber}`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bảng Xếp Hạng Cuộc Thi 2027 (chỉ người chơi thật, không bot) */}
          <div className="lg:col-span-5 rounded-3xl bg-[var(--bg-surface)] border-2 border-[var(--border-cartoon)] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold font-display text-[var(--text-primary)]">
                  Bảng Xếp Hạng ({leaderboard.length} người chơi)
                </h3>
                <span className="text-xs font-extrabold text-[var(--accent-primary)] tabular-nums">
                  Hạng của bạn: #{rank} ({score}đ)
                </span>
              </div>

              <div className="space-y-2">
                {leaderboard.slice(0, 8).map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 border ${
                      entry.isSelf
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-elevated)] border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 tabular-nums ${
                          idx === 0
                            ? 'bg-amber-400 text-amber-950'
                            : idx === 1
                              ? 'bg-slate-300 text-slate-800'
                              : idx === 2
                                ? 'bg-orange-300 text-orange-950'
                                : 'bg-white/70 dark:bg-slate-800 text-[var(--text-muted)]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {entry.nickname} {entry.isSelf ? '(Bạn)' : ''}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          Chuỗi {entry.streakDays} ngày
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-extrabold text-[var(--text-primary)] tabular-nums shrink-0">
                      {entry.score} điểm
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                {leaderboard.length <= 1
                  ? 'Bảng xếp hạng chỉ tính người chơi thật (không có bot). Rủ bạn bè cùng truy cập từ thiết bị khác để đua Top 1-2-3!'
                  : 'Bảng xếp hạng 100% người chơi thật theo IP thiết bị. Giữ vững vị trí Top 3 đến lúc hết giờ để nhận thưởng!'}
              </p>
            </div>

            {/* Đổi biệt danh lưu theo IP */}
            <form onSubmit={handleNickSubmit} className="pt-2 border-t border-[var(--border-cartoon)] space-y-2">
              <label className="block text-xs font-bold text-[var(--text-muted)]">
                Tên hiển thị trên Bảng xếp hạng (gắn với IP của bạn)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={nickInput}
                  onChange={(e) => setNickInput(e.target.value)}
                  maxLength={28}
                  placeholder={streakState?.nickname || 'Nhập biệt danh của bạn...'}
                  className="flex-1 min-w-0 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  type="submit"
                  className="cartoon-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer shrink-0 inline-flex items-center gap-1"
                >
                  {nickSavedMsg ? <Check className="w-3.5 h-3.5" /> : null}
                  <span>{nickSavedMsg ? 'Đã lưu' : 'Lưu tên'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 2. Chọn mùa / lễ hội / sự kiện Năm Mới 2027 */}
      <div className="flex flex-wrap items-center gap-2">
        {allEvents.map((ev) => {
          const isCurrent = ev.id === realSeasonId;
          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => setSelectedSeasonId(ev.id)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                currentEvent.id === ev.id
                  ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-cartoon)] hover:text-[var(--text-primary)]'
              }`}
            >
              {ev.title.split(' & ')[0]}
              {ev.isCustom ? ' (Mới)' : isCurrent ? ' (Đang diễn ra)' : ''}
            </button>
          );
        })}
      </div>

      {/* Thẻ Sự kiện Giới Hạn */}
      <section
        className={`cartoon-card rounded-[2rem] p-6 sm:p-8 bg-gradient-to-br ${currentEvent.bgGradientClass} space-y-6`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{currentEvent.badgeText}</span>
              <span aria-hidden="true">·</span>
              <span>Thời gian: {currentEvent.dateWindow}</span>
              {currentEvent.id === realSeasonId && !currentEvent.isCustom && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-rose-600 dark:text-rose-400 tabular-nums">
                    Còn {daysLeft} ngày
                  </span>
                </>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[var(--text-primary)]">
              {currentEvent.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {currentEvent.description}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <div className="text-xs font-bold text-[var(--text-muted)]">
              Phần thưởng: {currentEvent.rewardTitle}
            </div>
            {isClaimed ? (
              <button
                type="button"
                onClick={() => onSelectTheme(currentEvent.rewardTheme)}
                className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
              >
                <Palette className="w-4 h-4" />
                <span>
                  {activeTheme === currentEvent.rewardTheme ? 'Đang dùng Skin Lễ Hội' : 'Mặc Skin Lễ Hội'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  if (!allQuestsDone) return;
                  soundEngine.playCelebrate();
                  emitVictoryParticles(e.clientX, e.clientY, currentEvent.particlePalette);
                  onClaimEvent(currentEvent.id, currentEvent.rewardTheme);
                }}
                disabled={!allQuestsDone}
                className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                <Gift className="w-4 h-4" />
                <span>
                  {allQuestsDone
                    ? 'Nhận Skin Giới Hạn Ngay'
                    : `Hoàn thành ${completedCount}/${currentEvent.quests.length} nhiệm vụ`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Nhiệm vụ lễ hội */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {currentEvent.quests.map((q) => {
            const current = Math.min(q.target, questProgress[q.gameId] || 0);
            const done = current >= q.target;
            const pct = Math.round((current / q.target) * 100);
            return (
              <div
                key={q.id}
                className="rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-cartoon)] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-[var(--text-primary)]">{q.label}</p>
                    {done && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                  </div>

                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
                    <div className="flex-1 h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        style={{width: `${pct}%`}}
                        className={`h-full rounded-full ${done ? 'bg-emerald-500' : 'bg-[var(--accent-primary)]'}`}
                      />
                    </div>
                    <span className="tabular-nums">
                      {current}/{q.target}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onPlayGame(q.gameId)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:opacity-85 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{done ? 'Chơi thêm' : 'Đi làm nhiệm vụ'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Kho Skin Ảnh Nền Web do Admin tải lên */}
      {backgroundSkins.length > 0 && onSelectPublicBgSkin && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-bold font-display text-[var(--text-primary)] inline-flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[var(--accent-primary)]" />
                <span>Hình Nền Trang Web Từ Quản Trị</span>
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                Chọn hình nền do quản trị viên tải lên hoặc tắt để dùng nền màu tối giản
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectPublicBgSkin('none')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                selectedBgSkinId === 'none'
                  ? 'bg-[var(--accent-primary)] text-white border-transparent'
                  : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Tắt ảnh nền</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {backgroundSkins.map((sk) => {
              const isSelected = selectedBgSkinId === sk.id;
              return (
                <div
                  key={sk.id}
                  className={`cartoon-card rounded-3xl overflow-hidden flex flex-col justify-between ${
                    isSelected ? 'ring-2 ring-[var(--accent-primary)]' : ''
                  }`}
                >
                  <div className="h-28 bg-[var(--bg-elevated)] overflow-hidden">
                    <img src={sk.imageDataUrl} alt={sk.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">{sk.name}</p>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPublicBgSkin(sk.id);
                        soundEngine.playPop(4);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0 ${
                        isSelected
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)]'
                      }`}
                    >
                      {isSelected ? 'Đang dùng' : 'Áp dụng'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Kho Skin & Chủ Đề Giao Diện */}
      <section className="space-y-4">
        <div>
          <h3 className="text-xl font-bold font-display text-[var(--text-primary)]">
            Kho Skin &amp; Giao Diện Ứng Dụng
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Thay đổi sắc thái bảng màu, thẻ trò chơi và hiệu ứng hạt lấp lánh theo sở thích
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {APP_SKINS.map((sk) => {
            const isActive = activeTheme === sk.id;
            return (
              <div
                key={sk.id}
                className={`cartoon-card rounded-3xl p-4 flex items-center justify-between gap-3 ${
                  isActive ? 'ring-2 ring-[var(--accent-primary)]' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    style={{backgroundColor: sk.previewPrimary, borderColor: sk.previewAccent}}
                    className="w-12 h-12 rounded-2xl border-2 flex items-center justify-center shrink-0"
                  >
                    <span
                      style={{backgroundColor: sk.previewAccent}}
                      className="w-5 h-5 rounded-full shadow-xs"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">{sk.name}</p>
                    <p className="text-xs text-[var(--text-muted)] line-clamp-2">{sk.subtitle}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    onSelectTheme(sk.id);
                    soundEngine.playPop(3);
                    const evMatch = SEASONAL_EVENTS.find((ev) => ev.rewardTheme === sk.id);
                    if (evMatch) emitVictoryParticles(e.clientX, e.clientY, evMatch.particlePalette);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-cartoon)] hover:opacity-85'
                  }`}
                >
                  {isActive ? 'Đang dùng' : 'Áp dụng'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};


