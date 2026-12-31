import React, {useState, useEffect} from 'react';
import {
  Bot,
  Clock,
  RefreshCw,
  Play,
  Palette,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Trash2,
  Save,
  X,
} from 'lucide-react';
import {GAMES_CATALOG} from '../data/games';
import {AmbientMode, DailyDevUpdate, GameId, ThemeMode} from '../types/hub';
import {emitVictoryParticles} from '../utils/particles';
import {soundEngine} from '../utils/soundEngine';

interface Props {
  dailyUpdate: DailyDevUpdate | null;
  history: DailyDevUpdate[];
  loading: boolean;
  error: string | null;
  nextUpdateAt: string | null;
  questProgress: Record<string, number>;
  activeTheme: ThemeMode;
  onRefreshDaily: (forceGenerate?: boolean, focusCategory?: string) => Promise<void>;
  onApplyDailyPreset: (update: DailyDevUpdate) => void;
  onPlayGame: (id: GameId) => void;
  canEdit?: boolean;
  onEditDaily?: (date: string, patch: Partial<DailyDevUpdate>) => Promise<void>;
  onDeleteDaily?: (date: string) => Promise<void>;
}

function formatCountdown(targetIso: string | null): string {
  if (!targetIso) return '24:00:00';
  const diffMs = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(diffMs / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AIDevDailyPanel: React.FC<Props> = ({
  dailyUpdate,
  history,
  loading,
  error,
  nextUpdateAt,
  questProgress,
  activeTheme,
  onRefreshDaily,
  onApplyDailyPreset,
  onPlayGame,
  canEdit = false,
  onEditDaily,
  onDeleteDaily,
}) => {
  const [countdown, setCountdown] = useState(() => formatCountdown(nextUpdateAt));
  const [focusCategory, setFocusCategory] = useState<string>('tất cả');

  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editChangelogText, setEditChangelogText] = useState('');
  const [editChallengeTitle, setEditChallengeTitle] = useState('');
  const [editChallengeGameId, setEditChallengeGameId] = useState<GameId>('pop-it');
  const [editChallengeTarget, setEditChallengeTarget] = useState(8);
  const [editSkinName, setEditSkinName] = useState('');
  const [editAccentHex, setEditAccentHex] = useState('#0EA5E9');
  const [editBgHex, setEditBgHex] = useState('#F0F9FF');
  const [editAmbient, setEditAmbient] = useState<AmbientMode>('rain');
  const [editTip, setEditTip] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    setCountdown(formatCountdown(nextUpdateAt));
    const iv = setInterval(() => {
      setCountdown(formatCountdown(nextUpdateAt));
    }, 1000);
    return () => clearInterval(iv);
  }, [nextUpdateAt]);

  const startEditing = (item: DailyDevUpdate) => {
    setEditingDate(item.date);
    setEditTitle(item.title);
    setEditSummary(item.summary);
    setEditChangelogText(item.changelog.join('\n'));
    setEditChallengeTitle(item.dailyChallengeTitle);
    setEditChallengeGameId(item.dailyChallengeGameId);
    setEditChallengeTarget(item.dailyChallengeTarget);
    setEditSkinName(item.dailySkinName);
    setEditAccentHex(item.dailySkinAccentHex);
    setEditBgHex(item.dailySkinBgHex);
    setEditAmbient(item.ambientSuggestion);
    setEditTip(item.relaxTip);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDate || !onEditDaily || savingEdit) return;
    setSavingEdit(true);
    try {
      await onEditDaily(editingDate, {
        title: editTitle.trim(),
        summary: editSummary.trim(),
        changelog: editChangelogText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        dailyChallengeTitle: editChallengeTitle.trim(),
        dailyChallengeGameId: editChallengeGameId,
        dailyChallengeTarget: editChallengeTarget,
        dailySkinName: editSkinName.trim(),
        dailySkinAccentHex: editAccentHex,
        dailySkinBgHex: editBgHex,
        ambientSuggestion: editAmbient,
        relaxTip: editTip.trim(),
      });
      setEditingDate(null);
      soundEngine.playPop(4);
    } finally {
      setSavingEdit(false);
    }
  };

  const ambientLabel = (mode: AmbientMode) =>
    mode === 'rain' ? 'Tiếng mưa rơi' : mode === 'waves' ? 'Tiếng sóng nhẹ' : 'Yên tĩnh';

  const currentCount = dailyUpdate ? questProgress[dailyUpdate.dailyChallengeGameId] || 0 : 0;
  const challengeDone = dailyUpdate ? currentCount >= dailyUpdate.dailyChallengeTarget : false;

  return (
    <div className="space-y-6">
      <section className="cartoon-card rounded-[2rem] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
              <Bot className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>MochiBot AI Dev · Chu kỳ tự động 1 ngày / 1 bản cập nhật</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[var(--text-primary)] tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Cập nhật sau: {countdown}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[var(--text-primary)]">
              {dailyUpdate ? dailyUpdate.title : 'Chưa có bản cập nhật Dev AI nào được giữ lại'}
            </h2>
            {dailyUpdate && (
              <p className="text-sm text-[var(--text-secondary)]">
                {dailyUpdate.versionTag} · {dailyUpdate.summary}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={focusCategory}
              onChange={(e) => setFocusCategory(e.target.value)}
              aria-label="Ưu tiên chủ đề cho bản cập nhật AI Dev"
              className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <option value="tất cả">Ngẫu nhiên mọi nhóm</option>
              <option value="Bóp & Bấm">Nhóm Bóp &amp; Bấm</option>
              <option value="Phá hủy & Tập trung">Phá hủy &amp; Tập trung</option>
              <option value="Âm thanh & Nhịp điệu">Âm thanh &amp; Nhịp điệu</option>
              <option value="Vật lý & Sáng tạo">Vật lý &amp; Sáng tạo</option>
            </select>

            <button
              type="button"
              disabled={loading}
              onClick={() => onRefreshDaily(true, focusCategory === 'tất cả' ? undefined : focusCategory)}
              className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'AI Dev đang code...' : 'Chạy AI Dev cập nhật ngay'}</span>
            </button>

            {canEdit && dailyUpdate && onEditDaily && (
              <button
                type="button"
                onClick={() => startEditing(dailyUpdate)}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Sửa</span>
              </button>
            )}

            {canEdit && dailyUpdate && onDeleteDaily && (
              <button
                type="button"
                onClick={() => onDeleteDaily(dailyUpdate.date)}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 px-4 py-3 text-xs font-bold text-rose-700 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {editingDate && (
          <form
            onSubmit={handleSaveEdit}
            className="rounded-2xl bg-[var(--bg-elevated)] border-2 border-[var(--accent-primary)] p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Chỉnh sửa bản cập nhật ngày {editingDate}
              </h3>
              <button
                type="button"
                onClick={() => setEditingDate(null)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Tiêu đề gói cập nhật</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Tên Skin ngày</label>
                <input
                  type="text"
                  value={editSkinName}
                  onChange={(e) => setEditSkinName(e.target.value)}
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Tóm tắt</label>
                <textarea
                  rows={2}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-bold text-[var(--text-secondary)]">
                  Danh sách thay đổi (mỗi dòng 1 ý)
                </label>
                <textarea
                  rows={3}
                  value={editChangelogText}
                  onChange={(e) => setEditChangelogText(e.target.value)}
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Nhiệm vụ trong ngày</label>
                <input
                  type="text"
                  value={editChallengeTitle}
                  onChange={(e) => setEditChallengeTitle(e.target.value)}
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Trò chơi</label>
                  <select
                    value={editChallengeGameId}
                    onChange={(e) => setEditChallengeGameId(e.target.value as GameId)}
                    className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-2.5 py-2 text-xs font-bold text-[var(--text-primary)]"
                  >
                    {GAMES_CATALOG.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Mục tiêu</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editChallengeTarget}
                    onChange={(e) => setEditChallengeTarget(Number(e.target.value) || 5)}
                    className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-2.5 py-2 text-xs font-bold text-[var(--text-primary)] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Màu nhấn</label>
                  <input
                    type="color"
                    value={editAccentHex}
                    onChange={(e) => setEditAccentHex(e.target.value)}
                    className="w-full h-9 rounded-xl border border-[var(--border-cartoon)] cursor-pointer bg-transparent"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Màu nền</label>
                  <input
                    type="color"
                    value={editBgHex}
                    onChange={(e) => setEditBgHex(e.target.value)}
                    className="w-full h-9 rounded-xl border border-[var(--border-cartoon)] cursor-pointer bg-transparent"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Âm nền</label>
                  <select
                    value={editAmbient}
                    onChange={(e) => setEditAmbient(e.target.value as AmbientMode)}
                    className="w-full h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-2 text-xs font-bold text-[var(--text-primary)]"
                  >
                    <option value="rain">Mưa rơi</option>
                    <option value="waves">Sóng biển</option>
                    <option value="off">Tắt</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[var(--text-secondary)]">Lời khuyên thư giãn</label>
                <input
                  type="text"
                  value={editTip}
                  onChange={(e) => setEditTip(e.target.value)}
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingEdit}
                className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingEdit ? 'Đang lưu...' : 'Lưu chỉnh sửa'}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingDate(null)}
                className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </form>
        )}

        {dailyUpdate && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">Thay đổi trong bản cập nhật</h3>
              <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                {dailyUpdate.changelog.map((item, i) => (
                  <li key={i} className="leading-relaxed">
                    • {item}
                  </li>
                ))}
              </ul>
              <p className="pt-1 text-xs font-semibold text-[var(--text-muted)]">
                Gợi ý thư giãn: {dailyUpdate.relaxTip}
              </p>
            </div>

            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Skin AI Hôm Nay: {dailyUpdate.dailySkinName}
                </h3>
                <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                  <span
                    style={{backgroundColor: dailyUpdate.dailySkinBgHex}}
                    className="w-7 h-7 rounded-xl border border-slate-400"
                  />
                  <span
                    style={{backgroundColor: dailyUpdate.dailySkinAccentHex}}
                    className="w-7 h-7 rounded-xl border border-slate-400"
                  />
                  <span>Âm nền khuyên dùng: {ambientLabel(dailyUpdate.ambientSuggestion)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  onApplyDailyPreset(dailyUpdate);
                  soundEngine.playCelebrate();
                  emitVictoryParticles(e.clientX, e.clientY, [dailyUpdate.dailySkinAccentHex, '#FDE047', '#38BDF8']);
                }}
                className="cartoon-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>
                  {activeTheme === 'ai-daily' ? 'Đang dùng Skin AI Hôm Nay' : 'Áp dụng Skin & Âm thanh Hôm Nay'}
                </span>
              </button>
            </div>

            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Nhiệm vụ AI hôm nay
                  </h3>
                  {challengeDone && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{dailyUpdate.dailyChallengeTitle}</p>
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
                  <div className="flex-1 h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(100, Math.round((currentCount / dailyUpdate.dailyChallengeTarget) * 100))}%`,
                      }}
                      className={`h-full rounded-full ${challengeDone ? 'bg-emerald-500' : 'bg-[var(--accent-primary)]'}`}
                    />
                  </div>
                  <span className="tabular-nums">
                    {Math.min(dailyUpdate.dailyChallengeTarget, currentCount)}/{dailyUpdate.dailyChallengeTarget}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onPlayGame(dailyUpdate.dailyChallengeGameId)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:opacity-85 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Chơi thử thách ngay</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-bold font-display text-[var(--text-primary)]">
            Danh sách &amp; Lịch sử phát hành Dev AI
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {history.map((item) => (
              <div
                key={`${item.date}-${item.generatedAt}`}
                className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
                    <span>{item.versionTag}</span>
                    <span aria-hidden="true">·</span>
                    <span>Skin: {item.dailySkinName}</span>
                  </div>
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate">{item.title}</p>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{item.summary}</p>
                </div>

                {canEdit && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onEditDaily && (
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        aria-label={`Sửa ${item.title}`}
                        className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] hover:opacity-85 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onDeleteDaily && (
                      <button
                        type="button"
                        onClick={() => onDeleteDaily(item.date)}
                        aria-label={`Xóa ${item.title}`}
                        className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-rose-600 hover:opacity-85 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
