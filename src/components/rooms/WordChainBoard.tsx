import React, {useEffect, useRef, useState} from 'react';
import {Send, Timer} from 'lucide-react';
import type {RoomPlayerInfo, WordChainState} from '../../types/hub';
import {REAL_TEXTURES} from '../../data/textures';

interface WordChainBoardProps {
  state: WordChainState;
  players?: Array<RoomPlayerInfo | null>;
  showNames?: boolean;
  mySlot: 0 | 1;
  turn: 0 | 1;
  disabled: boolean;
  onSubmitWord: (word: string) => void;
}

export const WordChainBoard: React.FC<WordChainBoardProps> = ({
  state,
  players,
  showNames = true,
  mySlot,
  turn,
  disabled,
  onSubmitWord,
}) => {
  const [input, setInput] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(25);
  const historyEndRef = useRef<HTMLDivElement | null>(null);
  const isMyTurn = !disabled && turn === mySlot;
  const oppSlot = (mySlot === 0 ? 1 : 0) as 0 | 1;
  const myName = players?.[mySlot]?.nickname || `Bạn`;
  const oppName = players?.[oppSlot]?.nickname || `Đối thủ`;

  useEffect(() => {
    historyEndRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
  }, [state.history.length]);

  useEffect(() => {
    const update = () => {
      const rem = Math.max(0, Math.ceil((state.turnDeadlineMs - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    update();
    const iv = setInterval(update, 300);
    return () => clearInterval(iv);
  }, [state.turnDeadlineMs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMyTurn || !input.trim()) return;
    onSubmitWord(input.trim());
    setInput('');
  };

  const pct = Math.max(0, Math.min(100, (secondsLeft / 25) * 100));

  return (
    <div
      className="w-full max-w-xl mx-auto rounded-[2rem] bg-cover bg-center p-3.5 sm:p-5 space-y-4 photo-stage-frame"
      style={{backgroundImage: `linear-gradient(145deg,rgba(255,253,248,0.62),rgba(241,245,249,0.52)), url(${REAL_TEXTURES.linenMat})`}}
    >
      {showNames && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-bold truncate max-w-[48%] ${
              turn === oppSlot && !disabled
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-[var(--text-primary)]'
                : 'bg-[var(--bg-surface)]/88 border-white/60 text-[var(--text-secondary)]'
            }`}
          >
            <span className="truncate">{oppName}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-bold truncate max-w-[48%] ${
              turn === mySlot && !disabled
                ? 'bg-violet-600 text-white border-violet-700'
                : 'bg-[var(--bg-surface)]/88 border-white/60 text-[var(--text-secondary)]'
            }`}
          >
            <span className="truncate">{myName}</span>
          </span>
        </div>
      )}
      <div className="rounded-2xl bg-[var(--bg-surface)]/92 backdrop-blur-md border border-white/70 dark:border-slate-700/70 p-4 sm:p-5 space-y-3 shadow-[0_12px_28px_-12px_rgba(15,23,42,0.24)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">
              {state.requiredPrefix ? 'Nối tiếp bằng tiếng:' : 'Khởi đầu vòng chơi:'}
            </p>
            <p className="text-lg sm:text-2xl font-extrabold font-display text-[var(--text-primary)]">
              {state.requiredPrefix ? `"${state.requiredPrefix}"` : 'Nhập cụm 2 tiếng bất kỳ'}
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-extrabold tabular-nums border ${
              secondsLeft <= 7
                ? 'bg-rose-500 text-white border-rose-600 shadow-sm'
                : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>{disabled ? '--' : `${secondsLeft}s`}</span>
          </div>
        </div>

        <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
          <div
            style={{width: `${disabled ? 0 : pct}%`}}
            className={`h-full rounded-full transition-all duration-300 ${
              secondsLeft <= 7 ? 'bg-rose-500' : 'bg-gradient-to-r from-violet-500 to-sky-500'
            }`}
          />
        </div>
      </div>

      {/* Lịch sử chuỗi từ */}
      <div className="rounded-2xl bg-[var(--bg-surface)]/90 backdrop-blur-md border border-white/70 dark:border-slate-700/70 p-4 min-h-[210px] max-h-[300px] overflow-y-auto space-y-2.5 shadow-inner">
        {state.history.length === 0 ? (
          <div className="text-center py-10 space-y-1">
            <p className="text-sm font-bold text-[var(--text-primary)]">Chưa có chuỗi từ nào</p>
            <p className="text-xs text-[var(--text-muted)]">
              Ví dụ: <strong className="text-[var(--text-primary)]">con mèo</strong> →{' '}
              <strong className="text-[var(--text-primary)]">mèo con</strong> →{' '}
              <strong className="text-[var(--text-primary)]">con đường</strong>
            </p>
          </div>
        ) : (
          state.history.map((entry, idx) => {
            const isMine = entry.slot === mySlot;
            return (
              <div
                key={`${entry.word}-${idx}`}
                className={`flex items-center ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`rounded-2xl px-4 py-2.5 text-xs sm:text-sm max-w-[82%] shadow-xs ${
                    isMine
                      ? 'bg-gradient-to-br from-violet-600 to-sky-600 text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-cartoon)]'
                  }`}
                >
                  <span className="block text-[10px] opacity-80 font-semibold">
                    #{idx + 1} · {entry.nickname}
                  </span>
                  <span className="font-bold text-sm">{entry.word}</span>
                </div>
              </div>
            );
          })
        )}
        <div ref={historyEndRef} />
      </div>

      {/* Form nhập từ mới */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!isMyTurn}
          placeholder={
            isMyTurn
              ? state.requiredPrefix
                ? `VD: ${state.requiredPrefix} ...`
                : 'Nhập cụm từ 2 tiếng (VD: bầu trời)'
              : 'Đợi đối thủ nối từ...'
          }
          className="flex-1 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!isMyTurn || !input.trim()}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap"
        >
          <Send className="w-4 h-4" />
          <span>Gửi</span>
        </button>
      </form>
    </div>
  );
};
