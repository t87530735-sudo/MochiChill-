import React from 'react';
import {CheckCircle2, Flame, Heart, SkipForward, Trophy} from 'lucide-react';
import type {RoomPlayerInfo, RoomSlot, TruthOrDareState} from '../../types/hub';
import {REAL_TEXTURES} from '../../data/textures';
import {soundEngine} from '../../utils/soundEngine';

interface TruthOrDareBoardProps {
  state: TruthOrDareState;
  players: Array<RoomPlayerInfo | null>;
  mySlot: RoomSlot;
  turn: RoomSlot;
  disabled: boolean;
  onChoose: (choice: 'truth' | 'dare') => void;
  onResolve: (completed: boolean) => void;
}

export const TruthOrDareBoard: React.FC<TruthOrDareBoardProps> = ({
  state,
  players,
  mySlot,
  turn,
  disabled,
  onChoose,
  onResolve,
}) => {
  const isMyTurn = !disabled && turn === mySlot;
  const activePlayer = players[turn]?.nickname || `Người chơi ${turn + 1}`;

  return (
    <div className="space-y-4">
      {/* Warm linen & walnut party card stage */}
      <div
        className="rounded-3xl border-4 border-[#6B4A2E] p-5 sm:p-7 shadow-[0_18px_40px_rgba(15,23,42,0.28)] space-y-5"
        style={{
          backgroundImage: `url(${REAL_TEXTURES.linenMat})`,
          backgroundSize: 'cover',
        }}
      >
        {/* Round & Scoreboard */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-900/85 text-amber-50 px-3.5 py-1 text-xs font-bold tabular-nums">
            Lượt {state.round}/{state.maxRounds}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {state.activeSlots.map((s) => (
              <span
                key={s}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                  turn === s
                    ? 'bg-rose-600 text-white border-rose-700'
                    : 'bg-white/90 text-slate-800 border-amber-200'
                }`}
              >
                <Trophy className="w-3 h-3 text-amber-400" />
                <span>{players[s]?.nickname || `P${s + 1}`}:</span>
                <span className="tabular-nums">{state.scores[s] || 0}đ</span>
              </span>
            ))}
          </div>
        </div>

        {/* Center Prompt Stage */}
        {state.phase === 'choose' ? (
          <div className="text-center space-y-4 py-4">
            <p className="text-sm font-bold text-amber-950">
              {isMyTurn
                ? 'Đến lượt của bạn! Hãy chọn một trong hai lá bài:'
                : `Đang chờ ${activePlayer} chọn Thật hay Thách...`}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto">
              <button
                type="button"
                disabled={!isMyTurn}
                onClick={() => {
                  soundEngine.playUiTap(1.15);
                  onChoose('truth');
                }}
                className="rounded-3xl p-6 bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-xl border-2 border-white/70 flex flex-col items-center gap-2 cursor-pointer disabled:opacity-50 hover:-translate-y-1 transition"
              >
                <Heart className="w-9 h-9 fill-white/30" />
                <span className="text-2xl font-black font-display">THẬT</span>
                <span className="text-xs text-sky-100">Trả lời câu hỏi thật lòng</span>
              </button>

              <button
                type="button"
                disabled={!isMyTurn}
                onClick={() => {
                  soundEngine.playUiTap(1.15);
                  onChoose('dare');
                }}
                className="rounded-3xl p-6 bg-gradient-to-br from-rose-500 to-orange-600 text-white shadow-xl border-2 border-white/70 flex flex-col items-center gap-2 cursor-pointer disabled:opacity-50 hover:-translate-y-1 transition"
              >
                <Flame className="w-9 h-9 fill-white/30" />
                <span className="text-2xl font-black font-display">THÁCH</span>
                <span className="text-xs text-orange-100">Nhận thử thách vui nhộn</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-lg mx-auto space-y-4">
            <div
              className={`rounded-3xl p-6 sm:p-7 text-center shadow-xl border-4 border-white space-y-3 ${
                state.currentChoice === 'truth'
                  ? 'bg-gradient-to-br from-sky-50 to-blue-100 text-blue-950'
                  : 'bg-gradient-to-br from-rose-50 to-amber-100 text-rose-950'
              }`}
            >
              <span
                className={`inline-block rounded-full px-3.5 py-1 text-xs font-black uppercase tracking-wider text-white ${
                  state.currentChoice === 'truth' ? 'bg-sky-600' : 'bg-rose-600'
                }`}
              >
                {state.currentChoice === 'truth' ? 'THẬT' : 'THÁCH'} · {activePlayer}
              </span>
              <p className="text-lg sm:text-xl font-extrabold font-display leading-snug">
                {state.currentPrompt}
              </p>
            </div>

            {isMyTurn ? (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playCelebrate();
                    onResolve(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 text-sm font-extrabold shadow cursor-pointer transition"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Hoàn thành (+1đ)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(0.85);
                    onResolve(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white text-slate-700 border border-slate-300 px-5 py-2.5 text-xs font-bold shadow cursor-pointer hover:bg-slate-50 transition"
                >
                  <SkipForward className="w-4 h-4" />
                  <span>Bỏ qua</span>
                </button>
              </div>
            ) : (
              <p className="text-center text-xs font-bold text-amber-950">
                Đợi {activePlayer} thực hiện xong và bấm xác nhận!
              </p>
            )}
          </div>
        )}

        {/* Action ticker */}
        <p className="text-center text-xs font-semibold text-amber-900 bg-white/70 rounded-xl px-3 py-1.5">
          {state.lastAction}
        </p>
      </div>

      {/* History log */}
      {state.history.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[var(--text-muted)]">Lịch sử gần nhất</p>
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {state.history.map((h, i) => (
              <div
                key={`${h.at}-${i}`}
                className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-xs flex items-start justify-between gap-2"
              >
                <p className="text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">{h.nickname}</strong>{' '}
                  <span className={h.choice === 'truth' ? 'text-sky-600 font-bold' : 'text-rose-600 font-bold'}>
                    [{h.choice === 'truth' ? 'THẬT' : 'THÁCH'}]
                  </span>{' '}
                  {h.prompt}
                </p>
                <span className="shrink-0 font-bold text-[10px] text-emerald-600">
                  {h.completed ? '+1đ' : 'Bỏ qua'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
