import React, {useState, useRef, useEffect} from 'react';
import {Send, X, Play, Heart, AlertCircle} from 'lucide-react';
import {GAMES_CATALOG} from '../data/games';
import {CatChatMessage, GameId} from '../types/hub';
import {soundEngine} from '../utils/soundEngine';
import {emitButtonSparkles} from '../utils/particles';
import {fetchWithTransientRetry} from '../utils/apiRetry';
import mascotCatImg from '../assets/images/mascot_mochi_cat_1797772212969.jpg';

interface Props {
  onSelectGame: (id: GameId) => void;
}

const QUICK_PROMPTS = [
  'Mình đang hơi căng thẳng quá Mochi ơi',
  'Gợi ý 1 trò chơi dịu mắt nhẹ nhàng',
  'Kể mình nghe chuyện vui đi',
];

const MochiCatAvatar: React.FC<{className?: string; alt?: string}> = ({
  className = 'w-11 h-11',
  alt = 'Mèo MochiChill',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`${className} rounded-full bg-gradient-to-br from-rose-100 via-white to-sky-100 flex items-center justify-center text-sm font-bold text-slate-600`}
      >
        M
      </div>
    );
  }

  return (
    <img
      src={mascotCatImg}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${className} rounded-full object-cover object-center`}
    />
  );
};

export const MochiCatCompanion: React.FC<Props> = ({onSelectGame}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<CatChatMessage[]>([
    {
      id: 'welcome-cat',
      role: 'cat',
      mood: 'happy',
      text: 'Meo~ Mình là MochiChill đây. Hôm nay bạn thấy thế nào? Kể Mochi nghe hoặc bảo Mochi chọn giúp một trò thư giãn nhé!',
      recommendedGameId: 'squishy',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const requestCatReply = async (conversation: CatChatMessage[]) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWithTransientRetry('/api/cat-chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          messages: conversation.map((m) => ({role: m.role, text: m.text})),
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        recommendedGameId?: GameId;
        mood?: CatChatMessage['mood'];
        error?: string;
      };

      if (!res.ok || data.error) {
        setError(data.error || 'Mèo MochiChill chưa phản hồi được lúc này.');
        return;
      }

      const catMood = data.mood || 'chill';
      soundEngine.playCatMeow(catMood === 'happy' || catMood === 'playful');

      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: 'cat',
          text: data.reply || 'Meo~ Mochi vẫn đang nghe bạn đây!',
          recommendedGameId: data.recommendedGameId,
          mood: catMood,
        },
      ]);
    } catch {
      setError('Không thể kết nối tới Mèo MochiChill. Kiểm tra mạng nhé.');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: CatChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextList = [...messages, userMsg];
    setMessages(nextList);
    setInput('');
    soundEngine.playUiTap(1.1);
    await requestCatReply(nextList);
  };

  const handleToggleOpen = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !open;
    setOpen(next);
    if (next) {
      soundEngine.playCatMeow(true);
      emitButtonSparkles(e.clientX, e.clientY, 48, 42, ['#FDA4AF', '#38BDF8', '#FDE047']);
    } else {
      soundEngine.playUiTap(0.9);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Trò chuyện cùng mèo MochiChill"
          className="w-[calc(100vw-2rem)] sm:w-[360px] rounded-3xl studio-glass overflow-hidden flex flex-col max-h-[72vh] shadow-2xl"
        >
          {/* Header gọn đẹp */}
          <div className="px-4 py-3 border-b border-[var(--border-cartoon)] bg-[var(--bg-surface)]/85 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full ring-2 ring-white/80 dark:ring-slate-700 shadow-sm shrink-0 overflow-hidden">
                <MochiCatAvatar className="w-10 h-10" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold font-display text-[var(--text-primary)] leading-tight truncate">
                  Mèo MochiChill
                </h2>
                <p className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                  Bạn đồng hành tâm sự &amp; gợi ý trò chơi
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  soundEngine.playCatMeow(true);
                  emitButtonSparkles(e.clientX, e.clientY, 36, 36, ['#FB7185', '#FDE047']);
                }}
                title="Vuốt ve mèo MochiChill"
                className="p-2 rounded-full hover:bg-[var(--bg-elevated)] text-rose-500 cursor-pointer transition"
              >
                <Heart className="w-4 h-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(0.9);
                  setOpen(false);
                }}
                aria-label="Đóng khung chat mèo MochiChill"
                className="p-2 rounded-full hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tin nhắn */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[210px] bg-[var(--bg-canvas)]/55">
            {messages.map((msg) => {
              const isCat = msg.role === 'cat';
              const recMeta = msg.recommendedGameId
                ? GAMES_CATALOG.find((g) => g.id === msg.recommendedGameId)
                : null;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isCat ? 'items-start' : 'items-end'} gap-1.5`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                      isCat
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-tl-sm border border-[var(--border-cartoon)]'
                        : 'bg-[var(--accent-primary)] text-white rounded-tr-sm'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {isCat && recMeta && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.15);
                        onSelectGame(recMeta.id);
                        setOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] cursor-pointer transition whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Mở: {recMeta.title}</span>
                    </button>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-tl-sm bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs text-[var(--text-muted)]">
                  MochiChill đang nghĩ... meo~
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-200">
                <div className="flex items-center gap-1.5 min-w-0">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => requestCatReply(messages)}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-rose-900/60 text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            )}
          </div>

          {/* Gợi ý nhanh */}
          <div className="px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-[var(--bg-surface)]/80 border-t border-[var(--border-cartoon)]">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer transition"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Ô nhập */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-[var(--border-cartoon)] bg-[var(--bg-surface)] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhắn với MochiChill..."
              maxLength={400}
              className="flex-1 rounded-full bg-[var(--bg-elevated)] px-4 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi tin nhắn cho MochiChill"
              className="cartoon-btn-primary p-2.5 rounded-full cursor-pointer disabled:opacity-45 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Nút Mèo MochiChill ảnh thật đáng yêu nổi gọn */}
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={open}
        aria-label="Trò chuyện cùng mèo MochiChill"
        className="group flex items-center gap-2.5 rounded-full studio-glass pl-1.5 pr-4 py-1.5 cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-95"
      >
        <div className="w-11 h-11 rounded-full ring-2 ring-white dark:ring-slate-700 shadow-sm overflow-hidden animate-float-slow shrink-0">
          <MochiCatAvatar className="w-11 h-11" />
        </div>
        <div className="text-left hidden sm:block">
          <p className="text-xs font-bold font-display text-[var(--text-primary)] leading-tight whitespace-nowrap">
            MochiChill
          </p>
          <p className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
            {open ? 'Đang mở' : 'Tâm sự ngay'}
          </p>
        </div>
      </button>
    </div>
  );
};
