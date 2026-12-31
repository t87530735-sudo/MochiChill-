import React, {useEffect} from 'react';
import {Check, Crown, Globe, Sparkles, X, Zap} from 'lucide-react';
import type {ChallengeGameMode, OnlineGameType} from '../types/hub';
import {ChallengeThumbnail} from './ChallengeThumbnails';
import {soundEngine} from '../utils/soundEngine';

export type PickableArenaGame =
  | {kind: 'duel'; id: ChallengeGameMode}
  | {kind: 'room'; id: OnlineGameType};

export interface ArenaGameMeta {
  kind: 'duel' | 'room';
  id: ChallengeGameMode | OnlineGameType;
  label: string;
  short: string;
  desc: string;
  tag: string;
  accent: string;
  group: 'exclusive' | 'classic' | 'online';
}

export const ARENA_GAME_LIST: ArenaGameMeta[] = [
  {
    kind: 'duel',
    id: 'boat-race',
    label: 'Đua Thuyền Chèo Tay 30s',
    short: 'Đua Thuyền',
    desc: 'Luân phiên chèo trái/phải vượt sóng, né phao đỏ & nhặt sao tăng tốc',
    tag: 'Đặc quyền · 30s',
    accent: '#0284C7',
    group: 'exclusive',
  },
  {
    kind: 'duel',
    id: 'tree-climb',
    label: 'Leo Cây Hái Quả 30s',
    short: 'Leo Cây',
    desc: 'Bám thân cây leo nhanh né cành ngang và hái quả vàng thưởng điểm',
    tag: 'Đặc quyền · 30s',
    accent: '#15803D',
    group: 'exclusive',
  },
  {
    kind: 'duel',
    id: 'camping-cozy',
    label: 'Cắm Trại Đốt Lửa Đêm 30s',
    short: 'Cắm Trại',
    desc: 'Bắt đom đóm phát sáng, châm củi giữ lửa & canh kẹo marshmallow vàng',
    tag: 'Đặc quyền · 30s',
    accent: '#EA580C',
    group: 'exclusive',
  },
  {
    kind: 'duel',
    id: 'farm-fish',
    label: 'Trồng Cây & Nuôi Cá 30s',
    short: 'Nông Trại',
    desc: 'Gieo hạt, tưới nước thu hoạch rau củ và thả cám cho đàn cá Koi',
    tag: 'Đặc quyền · 30s',
    accent: '#0D9488',
    group: 'exclusive',
  },
  {
    kind: 'duel',
    id: 'bubble-blitz',
    label: 'Bóp Xốp Hơi 30s',
    short: 'Xốp Hơi',
    desc: 'Bóp nhanh các bóng khí căng tròn trong khay silicon thực tế',
    tag: 'Phản xạ · 30s',
    accent: '#0EA5E9',
    group: 'classic',
  },
  {
    kind: 'duel',
    id: 'reaction-bell',
    label: 'Bấm Chuông Phản Xạ 30s',
    short: 'Chuông Đồng',
    desc: 'Chạm trúng chiếc chuông quầy bằng đồng sáng bóng khi nó đổi chỗ',
    tag: 'Phản xạ · 30s',
    accent: '#D97706',
    group: 'classic',
  },
  {
    kind: 'duel',
    id: 'matcha-foam',
    label: 'Đánh Bọt Matcha 30s',
    short: 'Matcha',
    desc: 'Vuốt tròn thật nhanh trong bát gốm để tạo lớp bọt trà xanh mịn',
    tag: 'Phản xạ · 30s',
    accent: '#16A34A',
    group: 'classic',
  },
  {
    kind: 'duel',
    id: 'fruit-slice',
    label: 'Chém Cam Tươi 30s',
    short: 'Chém Cam',
    desc: 'Chạm chém những quả cam mọng nước bật lên trên thớt gỗ sồi',
    tag: 'Phản xạ · 30s',
    accent: '#EA580C',
    group: 'classic',
  },
  {
    kind: 'room',
    id: 'caro',
    label: 'Cờ Caro Online (15×15)',
    short: 'Cờ Caro',
    desc: 'Xếp đủ 5 quân X/O liên tiếp trên bàn gỗ óc chó thời gian thực',
    tag: 'Trực tuyến · 2 người',
    accent: '#B45309',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'chess',
    label: 'Cờ Vua Online (8×8)',
    short: 'Cờ Vua',
    desc: 'Đầy đủ luật đi quân, chiếu & chiếu bí chuẩn trên bàn gỗ gụ',
    tag: 'Trực tuyến · 2 người',
    accent: '#334155',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'xiangqi',
    label: 'Cờ Tướng Online (9×10)',
    short: 'Cờ Tướng',
    desc: 'Bàn cờ sơn mài truyền thống với Sở Hà - Hán Giới & quân ngà',
    tag: 'Trực tuyến · 2 người',
    accent: '#BE123C',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'word-chain',
    label: 'Nối Từ Online',
    short: 'Nối Từ',
    desc: 'Nối cụm 2 tiếng Việt trong 25 giây mỗi lượt với từ điển chuẩn',
    tag: 'Trực tuyến · 2 người',
    accent: '#7C3AED',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'ludo',
    label: 'Cờ Cá Ngựa Online',
    short: 'Cá Ngựa',
    desc: 'Đổ xúc xắc ra quân 1 hoặc 6, đá đối thủ & đưa 4 ngựa về đích',
    tag: 'Multiplayer · 2–4 người',
    accent: '#D97706',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'uno',
    label: 'UNO Online',
    short: 'UNO',
    desc: 'Đánh bài UNO 108 lá giấu bài riêng tư, đủ hiệu ứng +2/+4/Cấm/Đổi chiều',
    tag: 'Multiplayer · 2–4 người',
    accent: '#DC2626',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'truth-or-dare',
    label: 'Thật Hay Thách Online',
    short: 'Thật/Thách',
    desc: 'Lật thẻ câu hỏi vui nhộn & thử thách dễ thương cùng nhóm bạn',
    tag: 'Multiplayer · 2–4 người',
    accent: '#EA580C',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'snake-vs-worm',
    label: 'Snake vs Worm Online',
    short: 'Rắn Săn Mồi',
    desc: 'Đấu trường rắn 4–10 người/bot thời gian thực, ăn hạt sáng & cắt đầu đối thủ',
    tag: 'Multiplayer · 4–10 người/bot',
    accent: '#E11D48',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'paper-io',
    label: 'Paper.io Online',
    short: 'Paper.io',
    desc: 'Khoanh vùng chiếm đất trực tuyến cùng 4–10 người/bot, cắt đuôi đối thủ!',
    tag: 'Multiplayer · 4–10 người/bot',
    accent: '#0EA5E9',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'werewolf',
    label: 'Ma Sói Online',
    short: 'Ma Sói',
    desc: '5–10 người chơi với biến thể vai trò & sự kiện ngẫu nhiên kịch tính mỗi đêm',
    tag: 'Multiplayer · 5–10 người/bot',
    accent: '#6366F1',
    group: 'online',
  },
  {
    kind: 'room',
    id: 'exploding-kittens',
    label: 'Mèo Nổ Online',
    short: 'Mèo Nổ',
    desc: 'Rút bài né bom Mèo Nổ, gỡ bom, tấn công, soi bài & cướp bài 2–10 người',
    tag: 'Multiplayer · 2–10 người/bot',
    accent: '#F97316',
    group: 'online',
  },
];

interface GamePickerModalProps {
  open: boolean;
  onClose: () => void;
  selectedId: ChallengeGameMode | OnlineGameType;
  allowedGroups?: Array<'exclusive' | 'classic' | 'online'>;
  title?: string;
  subtitle?: string;
  onSelect: (game: ArenaGameMeta) => void;
}

export const GamePickerModal: React.FC<GamePickerModalProps> = ({
  open,
  onClose,
  selectedId,
  allowedGroups = ['exclusive', 'classic', 'online'],
  title = 'Chọn trò chơi thách đấu',
  subtitle = 'Chạm vào thẻ có hình minh họa để chọn chế độ tạo phòng hoặc so tài ngay.',
  onSelect,
}) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const allGroups: Array<{
    key: 'exclusive' | 'classic' | 'online';
    heading: string;
    hint: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'exclusive',
      heading: 'Đặc quyền Thách đấu 30s',
      hint: 'Chỉ có trong Đấu trường Thách đấu',
      icon: <Crown className="w-4 h-4 text-amber-500" />,
    },
    {
      key: 'classic',
      heading: 'Phản xạ nhanh 30s',
      hint: 'Tạo mã MC-XXXX & so điểm tức thì',
      icon: <Zap className="w-4 h-4 text-sky-500" />,
    },
    {
      key: 'online',
      heading: 'Phòng Cờ & Nối Từ Online',
      hint: 'Thi đấu 2 người thời gian thực',
      icon: <Globe className="w-4 h-4 text-emerald-500" />,
    },
  ];
  const groups = allGroups.filter((g) => allowedGroups.includes(g.key));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-up w-full sm:max-w-3xl max-h-[88vh] flex flex-col rounded-t-[2rem] sm:rounded-[2rem] bg-[var(--bg-surface)] border border-[var(--border-cartoon)] shadow-[0_24px_60px_rgba(15,23,42,0.35)] overflow-hidden"
      >
        {/* Thanh kéo trên mobile */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-7 pt-3 sm:pt-6 pb-4 border-b border-[var(--border-cartoon)]">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bộ chọn trò chơi trực quan</span>
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold font-display text-[var(--text-primary)]">
              {title}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chọn trò chơi"
            className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Danh sách nhóm trò chơi có hình minh họa */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-6">
          {groups.map((grp) => {
            const items = ARENA_GAME_LIST.filter((g) => g.group === grp.key);
            return (
              <section key={grp.key} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="inline-flex items-center gap-2 text-sm font-extrabold font-display text-[var(--text-primary)]">
                    {grp.icon}
                    <span>{grp.heading}</span>
                  </h3>
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">{grp.hint}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {items.map((item) => {
                    const isSelected = item.id === selectedId;
                    return (
                      <button
                        key={`${item.kind}-${item.id}`}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap(1.12);
                          onSelect(item);
                          onClose();
                        }}
                        className={`relative flex items-center gap-3.5 p-3 rounded-2xl text-left transition-all cursor-pointer border-2 min-h-[76px] ${
                          isSelected
                            ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] shadow-[0_8px_20px_-8px_rgba(37,99,235,0.35)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] hover:border-[var(--accent-primary)]/50 hover:-translate-y-0.5'
                        }`}
                      >
                        <ChallengeThumbnail id={item.id} className="w-14 h-14" />
                        <div className="flex-1 min-w-0">
                          <p
                            style={{color: item.accent}}
                            className="text-[10px] font-extrabold tracking-wide uppercase"
                          >
                            {item.tag}
                          </p>
                          <p className="text-sm font-extrabold font-display text-[var(--text-primary)] truncate">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)] leading-snug line-clamp-2 mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition ${
                            isSelected
                              ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                              : 'border-2 border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
