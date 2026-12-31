import React, {useState} from 'react';
import {
  Lock,
  LogOut,
  Bot,
  Wand2,
  Image as ImageIcon,
  CalendarPlus,
  Trash2,
  Upload,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Pencil,
  Save,
  X,
  Check,
  Map as MapIcon,
} from 'lucide-react';
import {GAMES_CATALOG} from '../data/games';
import {APP_SKINS} from '../data/events';
import {
  AiAppUpdate,
  DailyDevUpdate,
  GameId,
  PublicAppConfig,
  SeasonalEvent,
  ThemeMode,
  WebBackgroundSkin,
} from '../types/hub';
import {AIDevDailyPanel} from './AIDevDailyPanel';
import {AdminMapPreviewer} from './AdminMapPreviewer';
import {soundEngine} from '../utils/soundEngine';
import {emitVictoryParticles} from '../utils/particles';
import {fetchWithTransientRetry} from '../utils/apiRetry';

type AdminTab = 'ai-dev' | 'ai-updater' | 'bg-skin' | 'events' | 'maps';

interface Props {
  adminToken: string | null;
  onLoginSuccess: (token: string) => void;
  onLogout: () => void;
  dailyUpdate: DailyDevUpdate | null;
  dailyHistory: DailyDevUpdate[];
  dailyLoading: boolean;
  dailyError: string | null;
  nextUpdateAt: string | null;
  questProgress: Record<string, number>;
  activeTheme: ThemeMode;
  onRefreshDaily: (forceGenerate?: boolean, focusCategory?: string) => Promise<void>;
  onApplyDailyPreset: (update: DailyDevUpdate) => void;
  onEditDaily: (date: string, patch: Partial<DailyDevUpdate>) => Promise<void>;
  onDeleteDaily: (date: string) => Promise<void>;
  onPlayGame: (id: GameId) => void;
  publicConfig: PublicAppConfig;
  onPublicConfigUpdated: (cfg: PublicAppConfig) => void;
}

const AI_UPDATE_IDEAS = [
  'Nâng cấp giao diện sang chủ đề Đêm Sao Băng tím xanh dịu mắt với thông báo thư giãn mới.',
  'Làm mới Hub theo phong cách Quán Trà Matcha ấm áp và đề xuất trò Xà Phòng ASMR.',
  'Tạo không khí Lễ Hội Cầu Vồng rực rỡ, khuyến khích bấm Pop It và Xốp Nổ.',
];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
      img.onload = () => {
        const maxDim = 1600;
        let w = img.naturalWidth || 1280;
        let h = img.naturalHeight || 720;
        if (w > maxDim || h > maxDim) {
          const scale = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const out = canvas.toDataURL('image/webp', 0.85);
        if (out.startsWith('data:image/webp')) {
          resolve(out);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AdminPortal: React.FC<Props> = ({
  adminToken,
  onLoginSuccess,
  onLogout,
  dailyUpdate,
  dailyHistory,
  dailyLoading,
  dailyError,
  nextUpdateAt,
  questProgress,
  activeTheme,
  onRefreshDaily,
  onApplyDailyPreset,
  onEditDaily,
  onDeleteDaily,
  onPlayGame,
  publicConfig,
  onPublicConfigUpdated,
}) => {
  const {backgroundSkins, activeBackgroundSkinId, customEvents, aiAppUpdate, aiAppUpdates} = publicConfig;

  const [passcode, setPasscode] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('ai-dev');

  // --- Tab 2: Cập nhật App bằng AI ---
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiUpdateLoading, setAiUpdateLoading] = useState(false);
  const [aiUpdateMsg, setAiUpdateMsg] = useState<{type: 'ok' | 'err'; text: string} | null>(null);
  const [editingAiId, setEditingAiId] = useState<string | null>(null);
  const [editAiForm, setEditAiForm] = useState({
    version: '',
    headline: '',
    subheadline: '',
    announcementBanner: '',
    featuredGameId: 'squishy' as GameId,
    accentHex: '#0EA5E9',
    canvasHex: '#F4F9FC',
    notesText: '',
  });

  // --- Tab 3: Skin nền trang web ---
  const [skinPreviewUrl, setSkinPreviewUrl] = useState('');
  const [skinName, setSkinName] = useState('Ảnh nền mới');
  const [skinOpacity, setSkinOpacity] = useState(0.45);
  const [skinBlur, setSkinBlur] = useState(2);
  const [skinLoading, setSkinLoading] = useState(false);
  const [skinMsg, setSkinMsg] = useState<{type: 'ok' | 'err'; text: string} | null>(null);
  const [editingSkinId, setEditingSkinId] = useState<string | null>(null);
  const [editSkinForm, setEditSkinForm] = useState({name: '', opacity: 0.45, blurPx: 2});

  // --- Tab 4: Tạo & Sửa Sự Kiện ---
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evBadge, setEvBadge] = useState('Sự kiện Đặc Biệt');
  const [evDateWindow, setEvDateWindow] = useState('Tuần lễ Thư Giãn');
  const [evDesc, setEvDesc] = useState('');
  const [evTheme, setEvTheme] = useState<ThemeMode>('sakura');
  const [evRewardTitle, setEvRewardTitle] = useState('Skin Lễ Hội & Hạt Lấp Lánh');
  const [evAccent, setEvAccent] = useState('#EC4899');
  const [evQuestLabel, setEvQuestLabel] = useState('Chơi 10 lượt trò chơi thư giãn');
  const [evQuestGameId, setEvQuestGameId] = useState<GameId>('pop-it');
  const [evQuestTarget, setEvQuestTarget] = useState(10);
  const [evLoading, setEvLoading] = useState(false);
  const [evMsg, setEvMsg] = useState<{type: 'ok' | 'err'; text: string} | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || loginLoading) return;
    setLoginLoading(true);
    setLoginError(null);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({passcode: passcode.trim()}),
      });
      const data = (await res.json()) as {token?: string; error?: string};
      if (!res.ok || !data.token) {
        setLoginError(data.error || 'Đăng nhập quản trị thất bại.');
        soundEngine.playFail();
        return;
      }
      setPasscode('');
      soundEngine.playCelebrate();
      onLoginSuccess(data.token);
    } catch {
      setLoginError('Không thể kết nối máy chủ xác thực.');
    } finally {
      setLoginLoading(false);
    }
  };

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto py-8">
        <section className="cartoon-card rounded-[2rem] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6 text-[var(--accent-primary)]" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-display text-[var(--text-primary)]">
                Trang Quản Trị Viên
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Đăng nhập để thêm, chỉnh sửa hoặc xóa các bản cập nhật AI, skin nền và sự kiện công khai.
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-passcode-input"
                className="block text-xs font-bold text-[var(--text-secondary)]"
              >
                Mật khẩu quản trị
              </label>
              <input
                id="admin-passcode-input"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Nhập mật khẩu quản trị..."
                autoComplete="current-password"
                className="w-full rounded-2xl bg-[var(--bg-elevated)] border-2 border-[var(--border-cartoon)] px-4 py-3 text-sm font-bold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            {loginError && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading || !passcode.trim()}
              className="cartoon-btn-primary w-full rounded-2xl py-3 text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {loginLoading ? 'Đang xác thực...' : 'Đăng nhập Quản Trị'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  // --- Handlers: AI App Update ---
  const handleRunAiAppUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInstruction.trim() || aiUpdateLoading) return;
    setAiUpdateLoading(true);
    setAiUpdateMsg(null);
    try {
      const res = await fetchWithTransientRetry('/api/admin/ai-app-update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({instruction: aiInstruction.trim()}),
      });
      const data = (await res.json()) as PublicAppConfig & {error?: string};
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok || data.error) {
        setAiUpdateMsg({type: 'err', text: data.error || 'Không thể cập nhật app bằng AI.'});
        return;
      }
      onPublicConfigUpdated(data);
      setAiInstruction('');
      soundEngine.playCelebrate();
      if (data.aiAppUpdate) {
        emitVictoryParticles(window.innerWidth / 2, 160, data.aiAppUpdate.sparkleColors);
      }
      setAiUpdateMsg({
        type: 'ok',
        text: `Đã phát hành ${data.aiAppUpdate?.version || 'bản cập nhật AI'} ra ngoài cho mọi người dùng!`,
      });
    } catch {
      setAiUpdateMsg({type: 'err', text: 'Lỗi kết nối tới máy chủ AI.'});
    } finally {
      setAiUpdateLoading(false);
    }
  };

  const startEditAiUpdate = (upd: AiAppUpdate) => {
    setEditingAiId(upd.id);
    setEditAiForm({
      version: upd.version,
      headline: upd.headline,
      subheadline: upd.subheadline,
      announcementBanner: upd.announcementBanner,
      featuredGameId: upd.featuredGameId,
      accentHex: upd.accentHex,
      canvasHex: upd.canvasHex,
      notesText: upd.releaseNotes.join('\n'),
    });
  };

  const handleSaveAiEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAiId || aiUpdateLoading) return;
    setAiUpdateLoading(true);
    setAiUpdateMsg(null);
    try {
      const res = await fetch(`/api/admin/ai-app-update/${encodeURIComponent(editingAiId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          version: editAiForm.version,
          headline: editAiForm.headline,
          subheadline: editAiForm.subheadline,
          announcementBanner: editAiForm.announcementBanner,
          featuredGameId: editAiForm.featuredGameId,
          accentHex: editAiForm.accentHex,
          canvasHex: editAiForm.canvasHex,
          releaseNotes: editAiForm.notesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as PublicAppConfig & {error?: string};
      if (!res.ok || data.error) {
        setAiUpdateMsg({type: 'err', text: data.error || 'Không lưu được chỉnh sửa.'});
        return;
      }
      onPublicConfigUpdated(data);
      setEditingAiId(null);
      soundEngine.playPop(4);
      setAiUpdateMsg({type: 'ok', text: 'Đã cập nhật nội dung bản phát hành AI!'});
    } catch {
      setAiUpdateMsg({type: 'err', text: 'Lỗi kết nối khi lưu chỉnh sửa.'});
    } finally {
      setAiUpdateLoading(false);
    }
  };

  const handleToggleAiActive = async (id: string, setActive: boolean) => {
    setAiUpdateLoading(true);
    try {
      const res = await fetch(`/api/admin/ai-app-update/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({setActive}),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as PublicAppConfig;
      onPublicConfigUpdated(data);
    } finally {
      setAiUpdateLoading(false);
    }
  };

  const handleDeleteAiUpdate = async (id: string) => {
    setAiUpdateLoading(true);
    try {
      const res = await fetch(`/api/admin/ai-app-update/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as PublicAppConfig;
      onPublicConfigUpdated(data);
      if (editingAiId === id) setEditingAiId(null);
      setAiUpdateMsg({type: 'ok', text: 'Đã xóa bản cập nhật AI.'});
    } finally {
      setAiUpdateLoading(false);
    }
  };

  const handleResetAiAppUpdate = async () => {
    setAiUpdateLoading(true);
    try {
      const res = await fetch('/api/admin/ai-app-update', {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as PublicAppConfig;
      onPublicConfigUpdated(data);
      setAiUpdateMsg({type: 'ok', text: 'Đã tạm tắt giao diện AI, trang chủ trở về tiêu đề mặc định.'});
    } finally {
      setAiUpdateLoading(false);
    }
  };

  // --- Handlers: Background Skins ---
  const handlePickSkinFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSkinMsg(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setSkinPreviewUrl(dataUrl);
      setSkinName(file.name.replace(/\.[^.]+$/, '').slice(0, 50) || 'Ảnh nền tùy chỉnh');
    } catch (err) {
      setSkinMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không xử lý được tệp ảnh đã chọn.',
      });
    }
  };

  const handleSaveBackgroundSkin = async () => {
    if (!skinPreviewUrl || skinLoading) return;
    setSkinLoading(true);
    setSkinMsg(null);
    try {
      const res = await fetch('/api/admin/skin-background', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          imageDataUrl: skinPreviewUrl,
          name: skinName,
          opacity: skinOpacity,
          blurPx: skinBlur,
        }),
      });
      const data = (await res.json()) as PublicAppConfig & {error?: string};
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok || data.error) {
        setSkinMsg({type: 'err', text: data.error || 'Không lưu được skin ảnh nền.'});
        return;
      }
      onPublicConfigUpdated(data);
      setSkinPreviewUrl('');
      soundEngine.playCelebrate();
      setSkinMsg({type: 'ok', text: 'Đã đăng skin nền trang web ra ngoài cho mọi người dùng!'});
    } catch {
      setSkinMsg({type: 'err', text: 'Lỗi kết nối máy chủ khi tải ảnh nền.'});
    } finally {
      setSkinLoading(false);
    }
  };

  const startEditSkin = (sk: WebBackgroundSkin) => {
    setEditingSkinId(sk.id);
    setEditSkinForm({name: sk.name, opacity: sk.opacity, blurPx: sk.blurPx});
  };

  const handleSaveSkinEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSkinId || skinLoading) return;
    setSkinLoading(true);
    try {
      const res = await fetch(`/api/admin/skin-background/${encodeURIComponent(editingSkinId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(editSkinForm),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as PublicAppConfig;
      onPublicConfigUpdated(data);
      setEditingSkinId(null);
      setSkinMsg({type: 'ok', text: 'Đã cập nhật thông số ảnh nền!'});
    } finally {
      setSkinLoading(false);
    }
  };

  const handleToggleSkinActive = async (skinId: string, setActive: boolean) => {
    setSkinLoading(true);
    try {
      const res = await fetch(`/api/admin/skin-background/${encodeURIComponent(skinId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({setActive}),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as PublicAppConfig;
      onPublicConfigUpdated(data);
    } finally {
      setSkinLoading(false);
    }
  };

  const handleDeleteSkinById = async (skinId: string) => {
    setSkinLoading(true);
    try {
      const res = await fetch(`/api/admin/skin-background/${encodeURIComponent(skinId)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as PublicAppConfig;
      onPublicConfigUpdated(data);
      if (editingSkinId === skinId) setEditingSkinId(null);
      setSkinMsg({type: 'ok', text: 'Đã xóa ảnh nền khỏi kho trang web.'});
    } finally {
      setSkinLoading(false);
    }
  };

  // --- Handlers: Events Create / Edit / Delete ---
  const resetEventForm = () => {
    setEditingEventId(null);
    setEvTitle('');
    setEvBadge('Sự kiện Đặc Biệt');
    setEvDateWindow('Tuần lễ Thư Giãn');
    setEvDesc('');
    setEvTheme('sakura');
    setEvRewardTitle('Skin Lễ Hội & Hạt Lấp Lánh');
    setEvAccent('#EC4899');
    setEvQuestLabel('Chơi 10 lượt trò chơi thư giãn');
    setEvQuestGameId('pop-it');
    setEvQuestTarget(10);
  };

  const startEditEvent = (ev: SeasonalEvent) => {
    setEditingEventId(ev.id);
    setEvTitle(ev.title);
    setEvBadge(ev.badgeText);
    setEvDateWindow(ev.dateWindow);
    setEvDesc(ev.description);
    setEvTheme(ev.rewardTheme);
    setEvRewardTitle(ev.rewardTitle);
    setEvAccent(ev.accentHex);
    const firstQ = ev.quests[0];
    if (firstQ) {
      setEvQuestLabel(firstQ.label);
      setEvQuestGameId(firstQ.gameId);
      setEvQuestTarget(firstQ.target);
    }
    setEvMsg(null);
  };

  const handleSubmitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evDesc.trim() || evLoading) return;
    setEvLoading(true);
    setEvMsg(null);
    try {
      const url = editingEventId
        ? `/api/admin/events/${encodeURIComponent(editingEventId)}`
        : '/api/admin/events';
      const method = editingEventId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: evTitle.trim(),
          badgeText: evBadge.trim(),
          dateWindow: evDateWindow.trim(),
          description: evDesc.trim(),
          rewardTheme: evTheme,
          rewardTitle: evRewardTitle.trim(),
          accentHex: evAccent,
          quests: [
            {
              label: evQuestLabel.trim() || 'Hoàn thành thử thách sự kiện',
              gameId: evQuestGameId,
              target: evQuestTarget,
            },
          ],
        }),
      });
      const data = (await res.json()) as PublicAppConfig & {error?: string};
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok || data.error) {
        setEvMsg({type: 'err', text: data.error || 'Không thể lưu sự kiện.'});
        return;
      }
      onPublicConfigUpdated(data);
      const wasEdit = Boolean(editingEventId);
      resetEventForm();
      soundEngine.playCelebrate();
      setEvMsg({
        type: 'ok',
        text: wasEdit
          ? 'Đã cập nhật sự kiện thành công!'
          : 'Đã tạo sự kiện mới và hiển thị công khai tại mục Sự kiện & Skin!',
      });
    } catch {
      setEvMsg({type: 'err', text: 'Lỗi kết nối máy chủ.'});
    } finally {
      setEvLoading(false);
    }
  };

  const handleDeleteCustomEvent = async (eventId: string) => {
    try {
      const res = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as PublicAppConfig;
      onPublicConfigUpdated(data);
      if (editingEventId === eventId) resetEventForm();
      setEvMsg({type: 'ok', text: 'Đã xóa sự kiện.'});
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <section className="cartoon-card rounded-[2rem] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-display text-[var(--text-primary)]">
            Bảng Điều Khiển Quản Trị Viên
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Mọi nội dung bạn đăng đều được đẩy ra ngoài cho tất cả người chơi sử dụng, và có thể chỉnh sửa hoặc xóa bất kỳ lúc nào.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:opacity-85 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Đăng xuất</span>
        </button>
      </section>

      {/* Tabs quản trị */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('ai-dev')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            activeTab === 'ai-dev'
              ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          <span>Dev AI Hằng Ngày ({dailyHistory.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ai-updater')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            activeTab === 'ai-updater'
              ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>Cập nhật App bằng AI ({aiAppUpdates.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bg-skin')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            activeTab === 'bg-skin'
              ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Skin Nền Web ({backgroundSkins.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            activeTab === 'events'
              ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <CalendarPlus className="w-3.5 h-3.5" />
          <span>Sự Kiện ({customEvents.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('maps')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            activeTab === 'maps'
              ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <MapIcon className="w-3.5 h-3.5" />
          <span>Xem trước Map</span>
        </button>
      </div>

      {/* Tab 5: Xem trước Map Multiplayer solo */}
      {activeTab === 'maps' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-400/45 bg-amber-50 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2.5">
            <span className="text-base leading-none mt-0.5">🧪</span>
            <p className="font-semibold leading-relaxed">
              <strong>Chế độ Thử nghiệm Admin đang bật:</strong> Khi vào bất kỳ trò chơi Multiplayer nào (Đua xe 3D, Rắn săn mồi, Paper.io, Ma sói, Mèo nổ, Cờ...) hoặc <strong>Thảo Cầm Viên 3D</strong>, bạn sẽ thấy nút <strong>Test</strong> (chỉnh tốc độ 0.5×–5×, dịch chuyển vị trí, buff, thể lực/nhiệt độ/điểm) và nút <strong>Thắng ngay</strong> để dịch chuyển thẳng về màn Chiến thắng.
            </p>
          </div>
          <AdminMapPreviewer />
        </div>
      )}

      {/* Tab 1: Dev AI Hằng Ngày */}
      {activeTab === 'ai-dev' && (
        <AIDevDailyPanel
          dailyUpdate={dailyUpdate}
          history={dailyHistory}
          loading={dailyLoading}
          error={dailyError}
          nextUpdateAt={nextUpdateAt}
          questProgress={questProgress}
          activeTheme={activeTheme}
          onRefreshDaily={onRefreshDaily}
          onApplyDailyPreset={onApplyDailyPreset}
          onPlayGame={onPlayGame}
          canEdit
          onEditDaily={onEditDaily}
          onDeleteDaily={onDeleteDaily}
        />
      )}

      {/* Tab 2: Cập nhật App bằng AI (Tạo / Sửa / Bật-Tắt / Xóa) */}
      {activeTab === 'ai-updater' && (
        <div className="space-y-6">
          <section className="cartoon-card rounded-[2rem] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--text-primary)]">
                  Cập Nhật Ứng Dụng Trực Tiếp Bằng AI
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  Phát hành cập nhật AI mới ra ngoài cho mọi người, đồng thời chỉnh sửa hoặc xóa bất kỳ bản cập nhật nào đã đăng.
                </p>
              </div>
              {aiAppUpdate && (
                <button
                  type="button"
                  disabled={aiUpdateLoading}
                  onClick={handleResetAiAppUpdate}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tạm tắt giao diện AI</span>
                </button>
              )}
            </div>

            <form onSubmit={handleRunAiAppUpdate} className="space-y-3">
              <textarea
                rows={3}
                value={aiInstruction}
                onChange={(e) => setAiInstruction(e.target.value)}
                placeholder="Ví dụ: Chuyển không khí trang chủ sang Đêm Trăng Xanh êm dịu, gắn thông báo chúc ngủ ngon và đề xuất Chuông & Mõ Thiền..."
                className="w-full rounded-2xl bg-[var(--bg-elevated)] border-2 border-[var(--border-cartoon)] p-3.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />

              <div className="flex flex-wrap items-center gap-2">
                {AI_UPDATE_IDEAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setAiInstruction(idea)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer text-left"
                  >
                    {idea}
                  </button>
                ))}
              </div>

              {aiUpdateMsg && (
                <div
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold border ${
                    aiUpdateMsg.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 text-rose-700 dark:text-rose-200'
                  }`}
                >
                  {aiUpdateMsg.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{aiUpdateMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={aiUpdateLoading || aiInstruction.trim().length < 4}
                className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                <Wand2 className="w-4 h-4" />
                <span>{aiUpdateLoading ? 'AI đang cập nhật ứng dụng...' : 'Phát hành cập nhật bằng AI'}</span>
              </button>
            </form>
          </section>

          {editingAiId && (
            <form
              onSubmit={handleSaveAiEdit}
              className="cartoon-card rounded-[2rem] p-6 space-y-4 ring-2 ring-[var(--accent-primary)]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold font-display text-[var(--text-primary)]">
                  Chỉnh sửa bản cập nhật AI
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingAiId(null)}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Phiên bản</label>
                  <input
                    type="text"
                    required
                    value={editAiForm.version}
                    onChange={(e) => setEditAiForm({...editAiForm, version: e.target.value})}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Thông báo banner</label>
                  <input
                    type="text"
                    value={editAiForm.announcementBanner}
                    onChange={(e) => setEditAiForm({...editAiForm, announcementBanner: e.target.value})}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Tiêu đề Hero</label>
                  <input
                    type="text"
                    required
                    value={editAiForm.headline}
                    onChange={(e) => setEditAiForm({...editAiForm, headline: e.target.value})}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Mô tả Hero</label>
                  <textarea
                    rows={2}
                    value={editAiForm.subheadline}
                    onChange={(e) => setEditAiForm({...editAiForm, subheadline: e.target.value})}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Trò chơi đề xuất</label>
                  <select
                    value={editAiForm.featuredGameId}
                    onChange={(e) => setEditAiForm({...editAiForm, featuredGameId: e.target.value as GameId})}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold"
                  >
                    {GAMES_CATALOG.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[var(--text-secondary)]">Màu nhấn</label>
                    <input
                      type="color"
                      value={editAiForm.accentHex}
                      onChange={(e) => setEditAiForm({...editAiForm, accentHex: e.target.value})}
                      className="w-full h-9 rounded-xl border border-[var(--border-cartoon)] bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[var(--text-secondary)]">Màu nền</label>
                    <input
                      type="color"
                      value={editAiForm.canvasHex}
                      onChange={(e) => setEditAiForm({...editAiForm, canvasHex: e.target.value})}
                      className="w-full h-9 rounded-xl border border-[var(--border-cartoon)] bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">
                    Ghi chú phát hành (mỗi dòng 1 ý)
                  </label>
                  <textarea
                    rows={3}
                    value={editAiForm.notesText}
                    onChange={(e) => setEditAiForm({...editAiForm, notesText: e.target.value})}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={aiUpdateLoading}
                  className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Lưu chỉnh sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingAiId(null)}
                  className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </form>
          )}

          {aiAppUpdates.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-bold font-display text-[var(--text-primary)]">
                Các bản cập nhật AI đã đăng ({aiAppUpdates.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aiAppUpdates.map((upd) => {
                  const isActive = aiAppUpdate?.id === upd.id;
                  return (
                    <div
                      key={upd.id}
                      className={`cartoon-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                        isActive ? 'ring-2 ring-[var(--accent-primary)]' : ''
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
                          <span>{upd.version}</span>
                          <span>{isActive ? 'Đang kích hoạt ngoài Hub' : 'Đã lưu'}</span>
                        </div>
                        <p className="text-sm font-bold text-[var(--text-primary)]">{upd.headline}</p>
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{upd.subheadline}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleAiActive(upd.id, !isActive)}
                          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                            isActive
                              ? 'bg-[var(--accent-primary)] text-white'
                              : 'bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isActive ? 'Đang bật' : 'Kích hoạt'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditAiUpdate(upd)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAiUpdate(upd.id)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Tab 3: Tải, Sửa & Xóa Skin Nền Trang Web */}
      {activeTab === 'bg-skin' && (
        <div className="space-y-6">
          <section className="cartoon-card rounded-[2rem] p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--text-primary)]">
                Tải Skin Ảnh Nền Trang Web
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Mỗi ảnh nền bạn tải lên sẽ xuất hiện công khai để mọi người sử dụng, và bạn có thể chỉnh sửa độ mờ, độ rõ hoặc xóa bất cứ lúc nào.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 text-center cursor-pointer hover:opacity-90">
                  <Upload className="w-6 h-6 text-[var(--accent-primary)]" />
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Chọn tệp ảnh từ thiết bị (PNG / JPG / WebP)
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handlePickSkinFile}
                    className="hidden"
                  />
                </label>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">Tên bộ skin nền</label>
                  <input
                    type="text"
                    value={skinName}
                    onChange={(e) => setSkinName(e.target.value)}
                    maxLength={60}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-[var(--text-secondary)]">
                    <span>Độ rõ ảnh nền</span>
                    <span className="tabular-nums">{Math.round(skinOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={90}
                    value={Math.round(skinOpacity * 100)}
                    onChange={(e) => setSkinOpacity(Number(e.target.value) / 100)}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-[var(--text-secondary)]">
                    <span>Độ làm mờ dịu mắt</span>
                    <span className="tabular-nums">{skinBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    value={skinBlur}
                    onChange={(e) => setSkinBlur(Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>

                {skinMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold border ${
                      skinMsg.type === 'ok'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 text-rose-700 dark:text-rose-200'
                    }`}
                  >
                    <span>{skinMsg.text}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!skinPreviewUrl || skinLoading}
                  onClick={handleSaveBackgroundSkin}
                  className="cartoon-btn-primary rounded-2xl px-5 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {skinLoading ? 'Đang tải lên...' : 'Đăng & Áp Dụng Nền Mới'}
                </button>
              </div>

              <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3 flex flex-col gap-2">
                <p className="text-xs font-bold text-[var(--text-muted)]">Xem trước ảnh đang chọn</p>
                <div className="relative h-56 rounded-xl overflow-hidden bg-[var(--bg-canvas)] border border-[var(--border-cartoon)] flex items-center justify-center">
                  {skinPreviewUrl ? (
                    <>
                      <img
                        src={skinPreviewUrl}
                        alt={skinName}
                        style={{
                          opacity: skinOpacity,
                          filter: `blur(${skinBlur}px)`,
                        }}
                        className="absolute inset-0 w-full h-full object-cover scale-105"
                      />
                      <div className="relative z-10 rounded-2xl bg-[var(--bg-surface)]/85 border border-[var(--border-cartoon)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] shadow-sm">
                        Thẻ MochiChill trên nền ảnh
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">Chọn ảnh ở cột trái để xem trước</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {editingSkinId && (
            <form
              onSubmit={handleSaveSkinEdit}
              className="cartoon-card rounded-3xl p-5 space-y-4 ring-2 ring-[var(--accent-primary)]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Chỉnh sửa thông số skin nền</h3>
                <button
                  type="button"
                  onClick={() => setEditingSkinId(null)}
                  className="p-1 text-[var(--text-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Tên skin</label>
                  <input
                    type="text"
                    value={editSkinForm.name}
                    onChange={(e) => setEditSkinForm({...editSkinForm, name: e.target.value})}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">
                    Độ rõ ({Math.round(editSkinForm.opacity * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={15}
                    max={90}
                    value={Math.round(editSkinForm.opacity * 100)}
                    onChange={(e) => setEditSkinForm({...editSkinForm, opacity: Number(e.target.value) / 100})}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[var(--text-secondary)]">
                    Độ mờ ({editSkinForm.blurPx}px)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    value={editSkinForm.blurPx}
                    onChange={(e) => setEditSkinForm({...editSkinForm, blurPx: Number(e.target.value)})}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={skinLoading}
                className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu chỉnh sửa skin</span>
              </button>
            </form>
          )}

          {backgroundSkins.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-bold font-display text-[var(--text-primary)]">
                Danh sách Skin Nền đã đăng ({backgroundSkins.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {backgroundSkins.map((sk) => {
                  const isActive = activeBackgroundSkinId === sk.id;
                  return (
                    <div
                      key={sk.id}
                      className={`cartoon-card rounded-3xl overflow-hidden flex flex-col justify-between ${
                        isActive ? 'ring-2 ring-[var(--accent-primary)]' : ''
                      }`}
                    >
                      <div className="h-28 bg-[var(--bg-elevated)] overflow-hidden">
                        <img src={sk.imageDataUrl} alt={sk.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-4 space-y-3">
                        <div>
                          <p className="text-sm font-bold text-[var(--text-primary)] truncate">{sk.name}</p>
                          <p className="text-xs text-[var(--text-muted)] tabular-nums">
                            Độ rõ {Math.round(sk.opacity * 100)}% · Mờ {sk.blurPx}px
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleSkinActive(sk.id, !isActive)}
                            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                              isActive
                                ? 'bg-[var(--accent-primary)] text-white'
                                : 'bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isActive ? 'Mặc định' : 'Đặt mặc định'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditSkin(sk)}
                            className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
                            aria-label={`Sửa ${sk.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSkinById(sk.id)}
                            className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-rose-600 cursor-pointer"
                            aria-label={`Xóa ${sk.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Tab 4: Tạo, Chỉnh sửa & Xóa Sự Kiện */}
      {activeTab === 'events' && (
        <div className="space-y-6">
          <section className="cartoon-card rounded-[2rem] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--text-primary)]">
                  {editingEventId ? 'Chỉnh Sửa Sự Kiện' : 'Tạo Sự Kiện & Nhiệm Vụ Mới'}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  Sự kiện được phát hành ngay ra ngoài cho mọi người chơi làm nhiệm vụ nhận thưởng.
                </p>
              </div>
              {editingEventId && (
                <button
                  type="button"
                  onClick={resetEventForm}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hủy chỉnh sửa</span>
                </button>
              )}
            </div>

            <form onSubmit={handleSubmitEvent} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[var(--text-secondary)]">Tên sự kiện</label>
                <input
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Ví dụ: Lễ Hội Trà Sữa Cuối Tuần"
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">Nhãn ngắn</label>
                  <input
                    type="text"
                    value={evBadge}
                    onChange={(e) => setEvBadge(e.target.value)}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">Thời gian</label>
                  <input
                    type="text"
                    value={evDateWindow}
                    onChange={(e) => setEvDateWindow(e.target.value)}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="block text-xs font-bold text-[var(--text-secondary)]">Mô tả sự kiện</label>
                <textarea
                  rows={2}
                  required
                  value={evDesc}
                  onChange={(e) => setEvDesc(e.target.value)}
                  placeholder="Mô tả nội dung sự kiện và cảm giác thư giãn..."
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[var(--text-secondary)]">Skin thưởng khi xong</label>
                <select
                  value={evTheme}
                  onChange={(e) => setEvTheme(e.target.value as ThemeMode)}
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                >
                  {APP_SKINS.map((sk) => (
                    <option key={sk.id} value={sk.id}>
                      {sk.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">Tên phần thưởng</label>
                  <input
                    type="text"
                    value={evRewardTitle}
                    onChange={(e) => setEvRewardTitle(e.target.value)}
                    className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">Màu hạt</label>
                  <input
                    type="color"
                    value={evAccent}
                    onChange={(e) => setEvAccent(e.target.value)}
                    className="w-full h-9 rounded-xl border border-[var(--border-cartoon)] cursor-pointer bg-transparent"
                  />
                </div>
              </div>

              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">Tên nhiệm vụ</label>
                  <input
                    type="text"
                    value={evQuestLabel}
                    onChange={(e) => setEvQuestLabel(e.target.value)}
                    className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">Trò chơi áp dụng</label>
                  <select
                    value={evQuestGameId}
                    onChange={(e) => setEvQuestGameId(e.target.value as GameId)}
                    className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
                  >
                    {GAMES_CATALOG.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[var(--text-secondary)]">Mục tiêu lượt</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={evQuestTarget}
                    onChange={(e) => setEvQuestTarget(Number(e.target.value) || 5)}
                    className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] tabular-nums"
                  />
                </div>
              </div>

              {evMsg && (
                <div
                  className={`md:col-span-2 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold border ${
                    evMsg.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 text-rose-700 dark:text-rose-200'
                  }`}
                >
                  <span>{evMsg.text}</span>
                </div>
              )}

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={evLoading}
                  className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {editingEventId ? <Save className="w-4 h-4" /> : <CalendarPlus className="w-4 h-4" />}
                  <span>
                    {evLoading
                      ? 'Đang lưu...'
                      : editingEventId
                        ? 'Lưu Chỉnh Sửa Sự Kiện'
                        : 'Tạo & Phát Hành Sự Kiện'}
                  </span>
                </button>
              </div>
            </form>
          </section>

          {customEvents.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-bold font-display text-[var(--text-primary)]">
                Danh sách sự kiện Quản Trị đã đăng ({customEvents.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {customEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className={`cartoon-card rounded-2xl p-4 flex items-start justify-between gap-3 ${
                      editingEventId === ev.id ? 'ring-2 ring-[var(--accent-primary)]' : ''
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-bold text-[var(--text-muted)]">
                        {ev.badgeText} · {ev.dateWindow}
                      </p>
                      <p className="text-sm font-bold text-[var(--text-primary)] truncate">{ev.title}</p>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{ev.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditEvent(ev)}
                        aria-label={`Sửa sự kiện ${ev.title}`}
                        className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] hover:opacity-85 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomEvent(ev.id)}
                        aria-label={`Xóa sự kiện ${ev.title}`}
                        className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-rose-600 hover:opacity-85 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
