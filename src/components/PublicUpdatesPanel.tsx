import React, {useState} from 'react';
import {
  Sparkles,
  Bot,
  Image as ImageIcon,
  Calendar,
  Play,
  Palette,
  CheckCircle2,
  EyeOff,
  GitBranch,
} from 'lucide-react';
import {GAMES_CATALOG} from '../data/games';
import {
  AiAppUpdate,
  DailyDevUpdate,
  GameId,
  SeasonalEvent,
  ThemeMode,
  WebBackgroundSkin,
} from '../types/hub';
import {emitVictoryParticles} from '../utils/particles';
import {soundEngine} from '../utils/soundEngine';
import {UpdateTreePanel} from './UpdateTreePanel';

interface Props {
  aiAppUpdate: AiAppUpdate | null;
  aiAppUpdates: AiAppUpdate[];
  dailyUpdates: DailyDevUpdate[];
  backgroundSkins: WebBackgroundSkin[];
  selectedBgSkinId: string | null;
  customEvents: SeasonalEvent[];
  questProgress: Record<string, number>;
  activeTheme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  onApplyDailyPreset: (update: DailyDevUpdate) => void;
  onSelectPublicBgSkin: (skinId: string | 'none') => void;
  onPlayGame: (id: GameId) => void;
  onOpenEvents: () => void;
}

export const PublicUpdatesPanel: React.FC<Props> = ({
  aiAppUpdate,
  aiAppUpdates,
  dailyUpdates,
  backgroundSkins,
  selectedBgSkinId,
  customEvents,
  questProgress,
  activeTheme,
  onSelectTheme,
  onApplyDailyPreset,
  onSelectPublicBgSkin,
  onPlayGame,
  onOpenEvents,
}) => {
  const [tab, setTab] = useState<'tree' | 'skins'>('tree');
  const latestDaily = dailyUpdates[0] ?? null;
  const nothingPublishedYet =
    !aiAppUpdate &&
    aiAppUpdates.length === 0 &&
    dailyUpdates.length === 0 &&
    backgroundSkins.length === 0 &&
    customEvents.length === 0;

  return (
    <div className="space-y-6">
      <section className="cartoon-card rounded-[2rem] p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-primary)]">
            <GitBranch className="w-4 h-4" />
            <span>Cây cập nhật &amp; Giao diện mới cho mọi người</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[var(--text-primary)]">
            Hành trình phát triển MochiChill
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Xem 5 bản cập nhật mới nhất dạng sơ đồ nhánh, cuộn xuống để đọc toàn bộ lịch sử từ v1.0, hoặc đổi sang kho giao diện AI &amp; hình nền.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.0);
              setTab('tree');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition whitespace-nowrap ${
              tab === 'tree'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Cây cập nhật</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.0);
              setTab('skins');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition whitespace-nowrap ${
              tab === 'skins'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Giao diện AI &amp; Nền</span>
          </button>
        </div>
      </section>

      {tab === 'tree' ? (
        <UpdateTreePanel aiAppUpdates={aiAppUpdates} dailyUpdates={dailyUpdates} />
      ) : (
        <>
          {nothingPublishedYet && (
            <div className="cartoon-card rounded-3xl p-8 text-center space-y-2">
              <p className="text-base font-bold text-[var(--text-primary)]">
                Hiện chưa có gói giao diện AI hay hình nền mới nào được đăng
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                Khi Quản trị viên phát hành bản cập nhật AI, skin nền hoặc sự kiện mới, chúng sẽ hiện ngay tại đây để bạn áp dụng miễn phí.
              </p>
            </div>
          )}

      {/* 1. Bản cập nhật App bằng AI đang phát hành */}
      {(aiAppUpdate || aiAppUpdates.length > 0) && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--accent-primary)]" />
            <h3 className="text-xl font-bold font-display text-[var(--text-primary)]">
              Cập Nhật Ứng Dụng Bằng AI
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(aiAppUpdates.length > 0 ? aiAppUpdates : aiAppUpdate ? [aiAppUpdate] : []).map((upd) => {
              const isCurrent = aiAppUpdate?.id === upd.id;
              const recGame = GAMES_CATALOG.find((g) => g.id === upd.featuredGameId);
              return (
                <div
                  key={upd.id}
                  className={`cartoon-card rounded-3xl p-5 flex flex-col justify-between gap-4 ${
                    isCurrent ? 'ring-2 ring-[var(--accent-primary)]' : ''
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-muted)]">
                      <span>{upd.version}</span>
                      <span>{isCurrent ? 'Đang kích hoạt' : 'Bản đã lưu'}</span>
                    </div>
                    <h4 className="text-lg font-bold font-display text-[var(--text-primary)]">
                      {upd.headline}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{upd.subheadline}</p>
                    <ul className="space-y-1 text-xs text-[var(--text-secondary)] pt-1">
                      {upd.releaseNotes.map((note, idx) => (
                        <li key={idx}>• {note}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        onSelectTheme('ai-daily');
                        soundEngine.playCelebrate();
                        emitVictoryParticles(e.clientX, e.clientY, upd.sparkleColors);
                      }}
                      className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>{activeTheme === 'ai-daily' ? 'Đang dùng màu AI' : 'Dùng giao diện AI'}</span>
                    </button>

                    {recGame && (
                      <button
                        type="button"
                        onClick={() => onPlayGame(recGame.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Chơi: {recGame.title}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Bản cập nhật Dev AI Hằng Ngày (cho mọi người sử dụng) */}
      {latestDaily && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-[var(--accent-primary)]" />
            <h3 className="text-xl font-bold font-display text-[var(--text-primary)]">
              Gói Thư Giãn Mới Từ AI Dev
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dailyUpdates.map((item, idx) => {
              const progressCount = questProgress[item.dailyChallengeGameId] || 0;
              const done = progressCount >= item.dailyChallengeTarget;
              return (
                <div
                  key={`${item.date}-${item.generatedAt}`}
                  className={`cartoon-card rounded-3xl p-5 flex flex-col justify-between gap-4 ${
                    idx === 0 ? 'ring-2 ring-[var(--accent-primary)]' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
                      <span>{item.versionTag}</span>
                      <span>Skin: {item.dailySkinName}</span>
                    </div>
                    <h4 className="text-lg font-bold font-display text-[var(--text-primary)]">{item.title}</h4>
                    <p className="text-xs text-[var(--text-secondary)]">{item.summary}</p>
                    <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                      {item.changelog.map((c, ci) => (
                        <li key={ci}>• {c}</li>
                      ))}
                    </ul>

                    <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <span>{item.dailyChallengeTitle}</span>
                        {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
                        <div className="flex-1 h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                          <div
                            style={{
                              width: `${Math.min(100, Math.round((progressCount / item.dailyChallengeTarget) * 100))}%`,
                            }}
                            className={`h-full rounded-full ${done ? 'bg-emerald-500' : 'bg-[var(--accent-primary)]'}`}
                          />
                        </div>
                        <span className="tabular-nums">
                          {Math.min(item.dailyChallengeTarget, progressCount)}/{item.dailyChallengeTarget}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        onApplyDailyPreset(item);
                        soundEngine.playCelebrate();
                        emitVictoryParticles(e.clientX, e.clientY, [item.dailySkinAccentHex, '#FDE047', '#38BDF8']);
                      }}
                      className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>Dùng Skin &amp; Âm thanh</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onPlayGame(item.dailyChallengeGameId)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Chơi thử thách</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Kho Ảnh Nền Web do Quản Trị tải lên cho mọi người tự chọn */}
      {backgroundSkins.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[var(--accent-primary)]" />
              <h3 className="text-xl font-bold font-display text-[var(--text-primary)]">
                Kho Ảnh Nền Web Từ Quản Trị
              </h3>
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
              <span>Tắt ảnh nền riêng</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {backgroundSkins.map((skin) => {
              const isSelected = selectedBgSkinId === skin.id;
              return (
                <div
                  key={skin.id}
                  className={`cartoon-card rounded-3xl overflow-hidden flex flex-col justify-between ${
                    isSelected ? 'ring-2 ring-[var(--accent-primary)]' : ''
                  }`}
                >
                  <div className="h-32 relative bg-[var(--bg-elevated)] overflow-hidden">
                    <img
                      src={skin.imageDataUrl}
                      alt={skin.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)] truncate">{skin.name}</p>
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        Độ rõ {Math.round(skin.opacity * 100)}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPublicBgSkin(skin.id);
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

      {/* 4. Sự kiện mới do Quản Trị tạo */}
      {customEvents.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[var(--accent-primary)]" />
              <h3 className="text-xl font-bold font-display text-[var(--text-primary)]">
                Sự Kiện Đặc Biệt Đang Mở
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenEvents}
              className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              Mở tất cả Sự kiện
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customEvents.map((ev) => (
              <div key={ev.id} className="cartoon-card rounded-3xl p-5 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[var(--text-muted)]">
                    {ev.badgeText} · {ev.dateWindow}
                  </p>
                  <h4 className="text-lg font-bold font-display text-[var(--text-primary)]">{ev.title}</h4>
                  <p className="text-xs text-[var(--text-secondary)]">{ev.description}</p>
                </div>
                <button
                  type="button"
                  onClick={onOpenEvents}
                  className="cartoon-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Tham gia nhận {ev.rewardTitle}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
        </>
      )}
    </div>
  );
};
