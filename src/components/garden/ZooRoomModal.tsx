import React, {useEffect, useState} from 'react';
import {
  Check,
  Copy,
  Globe,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Unlock,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {Language} from '../../utils/i18n';

export type ZooRoomType = 'private' | 'shared' | 'public-lowperf';

export interface ZooRoomMetaClient {
  code: string;
  title: string;
  roomType: ZooRoomType;
  maxPlayers: number;
  hasPassword: boolean;
  allowInvite: boolean;
  lowPerf: boolean;
}

export interface ZooRoomListEntry extends ZooRoomMetaClient {
  playerCount: number;
}

interface ZooRoomModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  currentRoom: ZooRoomMetaClient;
  currentPlayerCount: number;
  rooms: ZooRoomListEntry[];
  roomError?: string | null;
  onRefreshRooms: () => void;
  onCreateRoom: (opts: {
    roomType: ZooRoomType;
    title: string;
    maxPlayers: number;
    password?: string;
  }) => void;
  onJoinRoom: (opts: {
    roomCode: string;
    password?: string;
    roomType?: ZooRoomType;
  }) => void;
}

export const ZooRoomModal: React.FC<ZooRoomModalProps> = ({
  open,
  onClose,
  language,
  currentRoom,
  currentPlayerCount,
  rooms,
  roomError,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
}) => {
  const isEn = language === 'en';
  const [modeTab, setModeTab] = useState<'browse' | 'create'>('browse');
  const [createType, setCreateType] = useState<ZooRoomType>('private');
  const [titleInput, setTitleInput] = useState('');
  const [capacity, setCapacity] = useState(6);
  const [passwordInput, setPasswordInput] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [manualPass, setManualPass] = useState('');
  const [promptRoom, setPromptRoom] = useState<ZooRoomListEntry | null>(null);
  const [promptPass, setPromptPass] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (open) {
      onRefreshRooms();
      setPromptRoom(null);
      setPromptPass('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const copyInviteCode = () => {
    if (!currentRoom.allowInvite) return;
    const text = isEn
      ? `Join my Saigon Zoo room: ${currentRoom.code}${currentRoom.hasPassword ? ' (password protected)' : ''}`
      : `Vào phòng Thảo Cầm Viên cùng mình nhé! Mã phòng: ${currentRoom.code}${currentRoom.hasPassword ? ' (có mật khẩu riêng)' : ''}`;
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      // ignore clipboard fallback
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const renderTierBadge = (r: ZooRoomMetaClient) => {
    if (r.roomType === 'public-lowperf') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/45 px-2 py-0.5 text-[10px] font-black text-amber-200">
          <Zap className="w-3 h-3" />
          {isEn ? 'Public 24P · Low Perf · No Invite' : 'Công cộng 24P · Hiệu năng thấp · Không mời'}
        </span>
      );
    }
    if (r.roomType === 'private') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-400/45 px-2 py-0.5 text-[10px] font-black text-rose-200">
          <Lock className="w-3 h-3" />
          {isEn ? `Private 2–10P · Password` : `Phòng riêng 2–10P · Mật khẩu`}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/45 px-2 py-0.5 text-[10px] font-black text-emerald-200">
        <Unlock className="w-3 h-3" />
        {isEn ? `Shared 2–10P · Open` : `Phòng chung 2–10P · Không mật khẩu`}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-[125] flex items-center justify-center p-3 sm:p-4 bg-slate-950/78 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-900 border border-sky-400/35 p-4 sm:p-5 text-white shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-black text-sky-300 flex items-center gap-2">
              <Users className="w-5 h-5" />
              {isEn ? 'Multiplayer Zoo Rooms' : 'Quản Lý Phòng Chơi Nhiều Người'}
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {isEn
                ? 'Choose a 24-player low-perf public park, open shared room (2–10P), or passworded private room (2–10P).'
                : 'Chọn Phòng công cộng 24P (hiệu năng thấp, không mời), Phòng chung 2–10P (không mật khẩu) hoặc Phòng riêng 2–10P (có mật khẩu).'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Đóng'}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Room Status Card */}
        <div className="rounded-2xl bg-slate-950/85 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-white">
                {currentRoom.title} · <span className="text-sky-300">{currentRoom.code}</span>
              </span>
              {renderTierBadge(currentRoom)}
            </div>
            <p className="text-[11px] text-slate-400">
              {isEn ? 'Players' : 'Người chơi'}:{' '}
              <strong className="text-emerald-300 tabular-nums">
                {currentPlayerCount}/{currentRoom.maxPlayers}
              </strong>
              {currentRoom.lowPerf && (
                <span className="ml-2 text-amber-300">
                  · {isEn ? 'Low-performance optimization active for 24P smoothness' : 'Đang bật chế độ tối ưu hiệu năng thấp cho 24 người'}
                </span>
              )}
            </p>
          </div>
          {currentRoom.allowInvite ? (
            <button
              type="button"
              onClick={copyInviteCode}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3 py-2 text-xs font-black cursor-pointer shrink-0"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode
                ? isEn
                  ? 'Copied Invite'
                  : 'Đã chép mã mời'
                : isEn
                  ? `Invite Friends (${currentRoom.code})`
                  : `Mời bạn bè (${currentRoom.code})`}
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 px-3 py-1.5 text-[11px] font-bold text-amber-200 shrink-0">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              {isEn ? 'Invites disabled in Public 24P' : 'Phòng công cộng không mời được'}
            </div>
          )}
        </div>

        {roomError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-3 py-2 text-xs font-bold text-rose-200">
            ⚠️ {roomError}
          </div>
        )}

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setModeTab('browse')}
            className={`rounded-xl py-2 text-xs font-black border cursor-pointer flex items-center justify-center gap-1.5 ${
              modeTab === 'browse'
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Globe className="w-4 h-4" />
            {isEn ? 'Browse & Join Room' : 'Danh Sách & Vào Phòng'}
          </button>
          <button
            type="button"
            onClick={() => setModeTab('create')}
            className={`rounded-xl py-2 text-xs font-black border cursor-pointer flex items-center justify-center gap-1.5 ${
              modeTab === 'create'
                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Plus className="w-4 h-4" />
            {isEn ? 'Create New Room' : 'Tạo Phòng Mới'}
          </button>
        </div>

        {modeTab === 'browse' ? (
          <div className="space-y-3">
            {/* Active Rooms List */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-200">
                {isEn ? `Live Zoo Rooms (${rooms.length})` : `Phòng đang mở (${rooms.length})`}
              </span>
              <button
                type="button"
                onClick={onRefreshRooms}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                {isEn ? 'Refresh' : 'Làm mới'}
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {rooms.map((r) => {
                const isCurrent = r.code === currentRoom.code;
                const isFull = !isCurrent && r.playerCount >= r.maxPlayers;
                return (
                  <div
                    key={r.code}
                    className={`rounded-2xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      isCurrent ? 'bg-sky-950/45 border-sky-400/50' : 'bg-slate-950/75 border-slate-800'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-black text-white truncate">{r.title}</span>
                        <span className="text-[10px] font-mono font-bold text-sky-300 bg-sky-500/15 px-1.5 py-0.5 rounded">
                          {r.code}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {renderTierBadge(r)}
                        <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                          👥 {r.playerCount}/{r.maxPlayers}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isCurrent || isFull}
                      onClick={() => {
                        if (r.hasPassword) {
                          setPromptRoom(r);
                          setPromptPass('');
                        } else {
                          onJoinRoom({roomCode: r.code, roomType: r.roomType});
                        }
                      }}
                      className={`rounded-xl px-3 py-1.5 text-xs font-black shrink-0 cursor-pointer disabled:opacity-45 ${
                        isCurrent
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                      }`}
                    >
                      {isCurrent
                        ? isEn
                          ? 'Current'
                          : 'Đang ở đây'
                        : isFull
                          ? isEn
                            ? 'Full'
                            : 'Đầy'
                          : r.hasPassword
                            ? isEn
                              ? 'Unlock & Join'
                              : 'Nhập MK'
                            : isEn
                              ? 'Join'
                              : 'Vào phòng'}
                    </button>
                  </div>
                );
              })}
            </div>

            {promptRoom && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!promptPass.trim()) return;
                  onJoinRoom({
                    roomCode: promptRoom.code,
                    password: promptPass.trim(),
                    roomType: promptRoom.roomType,
                  });
                }}
                className="rounded-2xl bg-rose-950/40 border border-rose-400/45 p-3 space-y-2"
              >
                <p className="text-xs font-black text-rose-200 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  {isEn
                    ? `Enter password for private room ${promptRoom.code}`
                    : `Nhập mật khẩu vào phòng riêng ${promptRoom.code}`}
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={promptPass}
                    onChange={(e) => setPromptPass(e.target.value)}
                    placeholder={isEn ? 'Room password...' : 'Mật khẩu phòng...'}
                    autoFocus
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-rose-400 hover:bg-rose-300 text-slate-950 px-3.5 py-1.5 text-xs font-black cursor-pointer"
                  >
                    {isEn ? 'Enter' : 'Vào'}
                  </button>
                </div>
              </form>
            )}

            {/* Join by Manual Room Code */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = manualCode.trim().toUpperCase();
                if (!code) return;
                onJoinRoom({
                  roomCode: code,
                  password: manualPass.trim() || undefined,
                });
              }}
              className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3 space-y-2"
            >
              <p className="text-[11px] font-black text-slate-300">
                {isEn ? 'Or enter invite room code directly:' : 'Hoặc nhập mã phòng được bạn bè chia sẻ:'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  placeholder={isEn ? 'Room code (e.g. PRV4A)' : 'Mã phòng (vd: PRV4A)'}
                  className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white uppercase tracking-wider"
                />
                <input
                  type="password"
                  value={manualPass}
                  onChange={(e) => setManualPass(e.target.value)}
                  placeholder={isEn ? 'Password (if private)' : 'Mật khẩu (nếu phòng riêng)'}
                  className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={!manualCode.trim()}
                  className="rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 py-1.5 text-xs font-black cursor-pointer"
                >
                  {isEn ? 'Join by Code' : 'Vào bằng mã'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (createType === 'private' && passwordInput.trim().length < 2) return;
              onCreateRoom({
                roomType: createType,
                title: titleInput.trim(),
                maxPlayers: createType === 'public-lowperf' ? 24 : capacity,
                password: createType === 'private' ? passwordInput.trim() : undefined,
              });
            }}
          >
            {/* 3 Room Type Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setCreateType('private')}
                className={`rounded-2xl p-3 text-left border cursor-pointer transition ${
                  createType === 'private'
                    ? 'bg-rose-500/20 border-rose-400 shadow-lg'
                    : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-black text-rose-200">
                  <Lock className="w-4 h-4" />
                  {isEn ? 'Private (Password)' : 'Phòng riêng (Có MK)'}
                </div>
                <p className="text-[10px] text-slate-300 mt-1">
                  {isEn
                    ? '2–10 players · Requires password · Invite friends freely'
                    : '2–10 người · Có mật khẩu riêng · Mời bạn bè theo mã'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setCreateType('shared')}
                className={`rounded-2xl p-3 text-left border cursor-pointer transition ${
                  createType === 'shared'
                    ? 'bg-emerald-500/20 border-emerald-400 shadow-lg'
                    : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-black text-emerald-200">
                  <Unlock className="w-4 h-4" />
                  {isEn ? 'Shared (No Password)' : 'Phòng chung (Không MK)'}
                </div>
                <p className="text-[10px] text-slate-300 mt-1">
                  {isEn
                    ? '2–10 players · No password · Anyone can join or be invited'
                    : '2–10 người · Không mật khẩu · Ai cũng vào hoặc mời được'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setCreateType('public-lowperf')}
                className={`rounded-2xl p-3 text-left border cursor-pointer transition ${
                  createType === 'public-lowperf'
                    ? 'bg-amber-500/20 border-amber-400 shadow-lg'
                    : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-200">
                  <Zap className="w-4 h-4" />
                  {isEn ? 'Public 24P (Low Perf)' : 'Công cộng 24P (Nhẹ)'}
                </div>
                <p className="text-[10px] text-slate-300 mt-1">
                  {isEn
                    ? '24 players · Low-performance graphics · No invites allowed'
                    : '24 người · Đồ họa hiệu năng thấp · Không mời được'}
                </p>
              </button>
            </div>

            <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  {isEn ? 'Room Name (optional)' : 'Tên phòng (tùy chọn)'}
                </label>
                <input
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  maxLength={40}
                  placeholder={
                    createType === 'private'
                      ? isEn
                        ? 'Friends Safari Squad...'
                        : 'Nhóm bạn thân tham quan sở thú...'
                      : createType === 'shared'
                        ? isEn
                          ? 'Weekend Zoo Tour...'
                          : 'Dạo Thảo Cầm Viên cuối tuần...'
                        : isEn
                          ? 'Public Park Hall 24P'
                          : 'Đại Sảnh Công Cộng 24P'
                  }
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                />
              </div>

              {createType === 'public-lowperf' ? (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 p-2.5 text-[11px] text-amber-100 space-y-1">
                  <p className="font-black flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    {isEn ? '24-Player Public Low-Perf Rules' : 'Cấu hình Phòng Công Cộng 24 Người'}
                  </p>
                  <p>
                    {isEn
                      ? '• Capacity fixed at 24 players • Automatically switches graphics to Low-Performance mode for smooth FPS • Invite sharing is disabled.'
                      : '• Sức chứa cố định 24 người chơi • Tự động bật chế độ hiệu năng thấp (tắt bóng đổ nặng, giảm hiệu ứng) để giữ mượt • Không cho phép mời người khác.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                    <span>{isEn ? 'Max Players (2–10)' : 'Số người tối đa (2–10 người)'}</span>
                    <span className="text-emerald-300 font-black tabular-nums">
                      {capacity} {isEn ? 'players' : 'người'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    step={1}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </div>
              )}

              {createType === 'private' && (
                <div>
                  <label className="block text-[11px] font-bold text-rose-200 mb-1">
                    {isEn ? 'Room Password (required, min 2 chars)' : 'Mật khẩu phòng (bắt buộc, tối thiểu 2 ký tự)'}
                  </label>
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    minLength={2}
                    maxLength={48}
                    required
                    placeholder={isEn ? 'Enter secret password...' : 'Nhập mật khẩu bảo vệ phòng...'}
                    className="w-full rounded-xl bg-slate-900 border border-rose-400/45 px-3 py-2 text-xs text-white"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={createType === 'private' && passwordInput.trim().length < 2}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-sky-400 disabled:opacity-45 text-slate-950 py-2.5 text-xs font-black shadow-lg cursor-pointer hover:brightness-105"
              >
                {isEn ? 'Create & Enter Room Now' : 'Tạo & Vào Phòng Ngay'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
