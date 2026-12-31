import React, {useCallback, useEffect, useState} from 'react';
import {
  Bug,
  CalendarClock,
  Check,
  CheckCircle2,
  Eye,
  Gamepad2,
  Lightbulb,
  Lock,
  LogOut,
  MessageSquarePlus,
  Palette,
  Send,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {FeedbackCategory, FeedbackItem, FeedbackPayload, FeedbackStatus} from '../types/hub';
import {soundEngine} from '../utils/soundEngine';

interface FeedbackPageProps {
  adminToken: string | null;
  onAdminLoginSuccess: (token: string) => void;
  onAdminLogout: () => void;
}

const STATUS_OPTIONS: Array<{
  id: FeedbackStatus;
  label: string;
  short: string;
  icon: React.ComponentType<{className?: string}>;
  activeClass: string;
  textClass: string;
}> = [
  {
    id: 'reviewing',
    label: 'Xem xét',
    short: 'Xem xét',
    icon: Eye,
    activeClass:
      'bg-sky-50 border-sky-500 text-sky-800 dark:bg-sky-950/60 dark:border-sky-400 dark:text-sky-200',
    textClass: 'text-sky-700 dark:text-sky-300',
  },
  {
    id: 'planned',
    label: 'Kế hoạch',
    short: 'Kế hoạch',
    icon: CalendarClock,
    activeClass:
      'bg-violet-50 border-violet-500 text-violet-800 dark:bg-violet-950/60 dark:border-violet-400 dark:text-violet-200',
    textClass: 'text-violet-700 dark:text-violet-300',
  },
  {
    id: 'in_progress',
    label: 'Đang làm',
    short: 'Đang làm',
    icon: Wrench,
    activeClass:
      'bg-amber-50 border-amber-500 text-amber-800 dark:bg-amber-950/60 dark:border-amber-400 dark:text-amber-200',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    id: 'done',
    label: 'Đã xong',
    short: 'Đã xong',
    icon: CheckCircle2,
    activeClass:
      'bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-400 dark:text-emerald-200',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
];

const CATEGORY_OPTIONS: Array<{
  id: FeedbackCategory;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'idea', label: 'Ý tưởng mới', icon: Lightbulb},
  {id: 'game', label: 'Trò chơi mới', icon: Gamepad2},
  {id: 'ui', label: 'Giao diện', icon: Palette},
  {id: 'bug', label: 'Báo lỗi', icon: Bug},
];

export const FeedbackPage: React.FC<FeedbackPageProps> = ({
  adminToken,
  onAdminLoginSuccess,
  onAdminLogout,
}) => {
  const [payload, setPayload] = useState<FeedbackPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'all' | FeedbackStatus>('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Submission form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<FeedbackCategory>('idea');
  const [nickname, setNickname] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Discreet inline admin login modal
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Per-item admin note drafts & busy flags
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/feedback');
      if (!res.ok) throw new Error('Không tải được danh sách góp ý.');
      const data = (await res.json()) as FeedbackPayload;
      setPayload(data);
      setNickname((prev) => prev || data.viewerNickname || '');
    } catch {
      setErrorMsg('Không thể tải danh sách góp ý lúc này. Bạn thử lại nhé.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (title.trim().length < 4 || description.trim().length < 6) {
      setErrorMsg('Vui lòng nhập tiêu đề ít nhất 4 ký tự và mô tả ít nhất 6 ký tự.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          nickname: nickname.trim() || undefined,
        }),
      });
      const body = (await res.json()) as FeedbackPayload & {error?: string};
      if (!res.ok || !Array.isArray(body.items)) {
        setErrorMsg(body.error || 'Chưa gửi được góp ý.');
        return;
      }
      setPayload(body);
      setTitle('');
      setDescription('');
      setSuccessMsg('Cảm ơn bạn! Góp ý đã được gửi lên bảng để mọi người bình chọn và quản trị viên xét duyệt.');
      soundEngine.playCelebrate();
    } catch {
      setErrorMsg('Mất kết nối khi gửi góp ý. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (item: FeedbackItem) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/feedback/${encodeURIComponent(item.id)}/upvote`, {
        method: 'POST',
      });
      const body = (await res.json()) as FeedbackPayload & {error?: string};
      if (!res.ok || !Array.isArray(body.items)) {
        setErrorMsg(body.error || 'Không cập nhật được lượt ủng hộ.');
        return;
      }
      setPayload(body);
      soundEngine.playUiTap(item.hasUpvoted ? 0.9 : 1.15);
    } catch {
      setErrorMsg('Lỗi kết nối khi bình chọn.');
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) return;
    setLoginBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({passcode: passcode.trim()}),
      });
      const body = (await res.json()) as {token?: string; error?: string};
      if (!res.ok || !body.token) {
        setErrorMsg(body.error || 'Mật khẩu quản trị chưa đúng.');
        return;
      }
      onAdminLoginSuccess(body.token);
      setPasscode('');
      setShowAdminLogin(false);
      setSuccessMsg('Đã bật chế độ Quản trị viên. Bạn có thể tick trạng thái từng góp ý ngay dưới đây.');
      soundEngine.playCelebrate();
    } catch {
      setErrorMsg('Không đăng nhập được quản trị viên.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminTickStatus = async (item: FeedbackItem, nextStatus: FeedbackStatus) => {
    if (!adminToken) return;
    const toggled: FeedbackStatus | null = item.status === nextStatus ? null : nextStatus;
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      const draftNote = noteDrafts[item.id];
      const res = await fetch(`/api/feedback/${encodeURIComponent(item.id)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          status: toggled,
          adminNote: draftNote !== undefined ? draftNote.trim() : item.adminNote ?? '',
        }),
      });
      const body = (await res.json()) as FeedbackPayload & {error?: string};
      if (res.status === 401) {
        onAdminLogout();
        setErrorMsg('Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.');
        return;
      }
      if (!res.ok || !Array.isArray(body.items)) {
        setErrorMsg(body.error || 'Không cập nhật được trạng thái góp ý.');
        return;
      }
      setPayload(body);
      soundEngine.playPop(4, false);
    } catch {
      setErrorMsg('Không kết nối được máy chủ khi cập nhật trạng thái.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveAdminNote = async (item: FeedbackItem) => {
    if (!adminToken) return;
    const note = (noteDrafts[item.id] ?? item.adminNote ?? '').trim();
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/feedback/${encodeURIComponent(item.id)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          status: item.status,
          adminNote: note,
        }),
      });
      const body = (await res.json()) as FeedbackPayload & {error?: string};
      if (res.status === 401) {
        onAdminLogout();
        setErrorMsg('Phiên quản trị đã hết hạn.');
        return;
      }
      if (!res.ok || !Array.isArray(body.items)) {
        setErrorMsg(body.error || 'Không lưu được ghi chú quản trị.');
        return;
      }
      setPayload(body);
      setSuccessMsg('Đã lưu ghi chú phản hồi của quản trị viên.');
      soundEngine.playUiTap(1.1);
    } catch {
      setErrorMsg('Không lưu được ghi chú lúc này.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: FeedbackItem) => {
    if (!adminToken) return;
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/feedback/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      const body = (await res.json()) as FeedbackPayload & {error?: string};
      if (res.status === 401) {
        onAdminLogout();
        setErrorMsg('Phiên quản trị đã hết hạn.');
        return;
      }
      if (!res.ok || !Array.isArray(body.items)) {
        setErrorMsg(body.error || 'Không xoá được góp ý.');
        return;
      }
      setPayload(body);
      soundEngine.playUiTap(0.9);
    } catch {
      setErrorMsg('Không kết nối được máy chủ khi xoá góp ý.');
    } finally {
      setBusyId(null);
    }
  };

  const allItems = payload?.items ?? [];
  const filteredItems =
    filterStatus === 'all' ? allItems : allItems.filter((i) => i.status === filterStatus);

  const counts = payload?.counts ?? {
    all: allItems.length,
    reviewing: 0,
    planned: 0,
    in_progress: 0,
    done: 0,
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Đầu trang Góp ý */}
      <section className="cartoon-card rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
            <MessageSquarePlus className="w-4 h-4" />
            <span>Hòm thư Góp ý cộng đồng</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[var(--text-primary)] leading-tight">
            Đề xuất trò chơi mới &amp; báo lỗi trực tiếp
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Mọi ý tưởng hay đều được cộng đồng bình chọn và quản trị viên đánh dấu tiến độ trực tiếp:{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              Xem xét · Kế hoạch · Đang làm · Đã xong
            </span>
            .
          </p>
        </div>

        <div className="shrink-0">
          {adminToken ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                <span>Đang bật quyền Quản trị</span>
              </span>
              <button
                type="button"
                onClick={onAdminLogout}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Thoát</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAdminLogin((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Quản trị viên tick trạng thái</span>
            </button>
          )}
        </div>
      </section>

      {/* Khung đăng nhập nhanh dành riêng cho quản trị viên */}
      {!adminToken && showAdminLogin && (
        <form
          onSubmit={handleAdminLogin}
          className="cartoon-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[var(--text-primary)]">
              Nhập mật khẩu Quản trị để tick chọn Xem xét / Kế hoạch / Đang làm / Đã xong
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Mật khẩu quản trị"
              className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={loginBusy}
              className="cartoon-btn-primary rounded-xl px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {loginBusy ? 'Đang mở...' : 'Mở khóa'}
            </button>
          </div>
        </form>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Form gửi góp ý */}
        <form
          onSubmit={handleSubmit}
          className="cartoon-card rounded-3xl p-5 sm:p-6 space-y-4 lg:sticky lg:top-20"
        >
          <h2 className="text-base font-extrabold font-display text-[var(--text-primary)]">
            Gửi góp ý của bạn
          </h2>

          <div className="grid grid-cols-2 gap-2">
            {CATEGORY_OPTIONS.map((cat) => {
              const Icon = cat.icon;
              const selected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-bold cursor-pointer transition ${
                    selected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[var(--text-muted)]">Tên bạn (không bắt buộc)</span>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 28))}
              placeholder="Ví dụ: Mèo Mochi"
              className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[var(--text-muted)]">Tiêu đề ngắn gọn</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 90))}
              placeholder="VD: Thêm trò xếp gỗ Jenga thực tế"
              className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[var(--text-muted)]">Mô tả chi tiết</span>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 600))}
              placeholder="Bạn mong muốn trò chơi hoặc tính năng hoạt động thế nào?"
              className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] resize-none"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="cartoon-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Đang gửi...' : 'Gửi góp ý ngay'}</span>
          </button>
        </form>

        {/* Danh sách góp ý + Bộ lọc trạng thái */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition tabular-nums ${
                filterStatus === 'all'
                  ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-cartoon)] text-[var(--text-secondary)]'
              }`}
            >
              Tất cả ({counts.all})
            </button>
            {STATUS_OPTIONS.map((st) => {
              const Icon = st.icon;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setFilterStatus(st.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition tabular-nums ${
                    filterStatus === st.id
                      ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>
                    {st.label} ({counts[st.id]})
                  </span>
                </button>
              );
            })}
          </div>

          {!loading && filteredItems.length === 0 ? (
            <div className="cartoon-card rounded-3xl p-10 text-center space-y-1.5">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Chưa có góp ý nào trong mục này
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Hãy gửi ý tưởng đầu tiên ở khung bên trái để cộng đồng cùng bình chọn nhé!
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredItems.map((item) => {
                const catMeta = CATEGORY_OPTIONS.find((c) => c.id === item.category) ?? CATEGORY_OPTIONS[0];
                const statusMeta = STATUS_OPTIONS.find((s) => s.id === item.status) ?? null;
                const StatusIcon = statusMeta?.icon;
                const isBusy = busyId === item.id;

                return (
                  <article
                    key={item.id}
                    className="cartoon-card rounded-3xl p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[var(--text-muted)]">
                          <span className="font-bold text-[var(--text-secondary)]">{catMeta.label}</span>
                          <span>·</span>
                          <span>{item.authorNickname}</span>
                          <span>·</span>
                          <span className="tabular-nums">{formatDate(item.createdAt)}</span>
                          {statusMeta && StatusIcon && (
                            <>
                              <span>·</span>
                              <span
                                className={`inline-flex items-center gap-1 font-bold ${statusMeta.textClass}`}
                              >
                                <StatusIcon className="w-3.5 h-3.5" />
                                <span>{statusMeta.label}</span>
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base font-extrabold font-display text-[var(--text-primary)] leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                          {item.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUpvote(item)}
                        aria-label={`Ủng hộ góp ý ${item.title}`}
                        className={`flex flex-col items-center justify-center min-w-[56px] min-h-[56px] rounded-2xl border px-2 py-1.5 cursor-pointer transition active:scale-95 shrink-0 ${
                          item.hasUpvoted
                            ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <ThumbsUp className={`w-4 h-4 ${item.hasUpvoted ? 'fill-current' : ''}`} />
                        <span className="text-xs font-extrabold tabular-nums mt-0.5">
                          {item.upvotes}
                        </span>
                      </button>
                    </div>

                    {/* Phản hồi của quản trị viên */}
                    {item.adminNote && !adminToken && (
                      <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                        <span className="font-bold text-[var(--text-primary)]">Phản hồi Quản trị: </span>
                        <span>{item.adminNote}</span>
                      </div>
                    )}

                    {/* Bảng tick chọn 4 trạng thái dành cho Quản trị viên */}
                    {adminToken && (
                      <div className="pt-3 border-t border-[var(--border-cartoon)] space-y-3">
                        <p className="text-[11px] font-bold text-[var(--text-muted)]">
                          Tick chọn trạng thái xử lý (bấm lại để bỏ tick)
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {STATUS_OPTIONS.map((opt) => {
                            const checked = item.status === opt.id;
                            const Icon = opt.icon;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={isBusy}
                                role="checkbox"
                                aria-checked={checked}
                                onClick={() => handleAdminTickStatus(item, opt.id)}
                                className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold cursor-pointer transition min-h-[42px] disabled:opacity-60 ${
                                  checked
                                    ? opt.activeClass
                                    : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? 'bg-current border-current'
                                      : 'border-slate-400 dark:border-slate-500'
                                  }`}
                                >
                                  {checked && <Check className="w-3 h-3 text-white dark:text-slate-950 stroke-[3]" />}
                                </span>
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={noteDrafts[item.id] ?? item.adminNote ?? ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value.slice(0, 240),
                              }))
                            }
                            placeholder="Ghi chú ngắn cho người gửi (tùy chọn)..."
                            className="flex-1 min-w-[200px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSaveAdminNote(item)}
                            className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer disabled:opacity-60"
                          >
                            Lưu ghi chú
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(item)}
                            aria-label={`Xoá góp ý ${item.title}`}
                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-60"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
