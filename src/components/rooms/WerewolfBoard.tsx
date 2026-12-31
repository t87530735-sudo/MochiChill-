import React, {useState} from 'react';
import {Eye, Moon, Shield, Sparkles, Sun, Skull, Vote} from 'lucide-react';
import type {RoomPlayerInfo, RoomSlot, WerewolfPublicState, WerewolfRole} from '../../types/hub';
import {soundEngine} from '../../utils/soundEngine';

const ROLE_META: Record<WerewolfRole, {label: string; desc: string; color: string; emoji: string}> = {
  villager: {label: 'Dân làng', desc: 'Thảo luận & bỏ phiếu tìm Ma Sói mỗi ngày.', color: '#22C55E', emoji: '👨‍🌾'},
  wolf: {label: 'Ma Sói', desc: 'Bí mật chọn 1 dân làng để cắn mỗi đêm.', color: '#EF4444', emoji: '🐺'},
  seer: {label: 'Tiên tri', desc: 'Soi 1 người mỗi đêm để biết có phải Sói không.', color: '#38BDF8', emoji: '🔮'},
  guard: {label: 'Bảo vệ', desc: 'Che chở 1 người khỏi bị Ma Sói cắn trong đêm.', color: '#10B981', emoji: '🛡️'},
  witch: {label: 'Phù thủy', desc: 'Có 1 bình Cứu và 1 bình Độc dùng trong cả ván.', color: '#A855F7', emoji: '🧙'},
  hunter: {label: 'Thợ săn', desc: 'Khi bị loại sẽ kéo theo 1 người chơi khác!', color: '#F59E0B', emoji: '🏹'},
};

interface WerewolfBoardProps {
  state: WerewolfPublicState;
  players: Array<RoomPlayerInfo | null>;
  mySlot: RoomSlot;
  disabled: boolean;
  onNightAction: (payload: {target?: RoomSlot | 'skip'; witchSave?: boolean}) => void;
  onVote: (target: RoomSlot | 'skip') => void;
}

export const WerewolfBoard: React.FC<WerewolfBoardProps> = ({
  state,
  players,
  mySlot,
  disabled,
  onNightAction,
  onVote,
}) => {
  const [witchSave, setWitchSave] = useState(false);
  const amAlive = state.aliveSlots.includes(mySlot);
  const myRole = state.myRole ? ROLE_META[state.myRole] : null;
  const isNight = state.phase === 'night';
  const needsNight =
    isNight &&
    amAlive &&
    !state.hasActedThisPhase &&
    (state.myRole === 'wolf' ||
      state.myRole === 'seer' ||
      state.myRole === 'guard' ||
      (state.myRole === 'witch' && (!state.myWitchSaveUsed || !state.myWitchKillUsed)));

  const nameOf = (s: RoomSlot) => players[s]?.nickname || `Người ${s + 1}`;

  return (
    <div
      className={`rounded-3xl p-4 sm:p-5 border transition-colors space-y-4 ${
        isNight
          ? 'bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 border-indigo-400/30 text-white'
          : 'bg-gradient-to-br from-amber-50 via-orange-50 to-sky-50 border-amber-300/60 text-slate-900'
      }`}
    >
      {/* Top phase bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
              isNight ? 'bg-indigo-500/25 text-indigo-200' : 'bg-amber-400/30 text-amber-700'
            }`}
          >
            {isNight ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-base font-black font-display">
              {isNight ? `Đêm ${state.day}` : `Ngày ${state.day}`} · Ma Sói
            </h3>
            <p className={`text-xs ${isNight ? 'text-indigo-200/80' : 'text-slate-600'}`}>
              Còn sống: {state.aliveSlots.length}/{state.activeSlots.length} · Chờ {state.pendingActionsCount} hành động
            </p>
          </div>
        </div>

        {myRole && (
          <div
            className="rounded-2xl px-3 py-1.5 border text-xs font-black flex items-center gap-1.5"
            style={{backgroundColor: `${myRole.color}22`, borderColor: `${myRole.color}66`}}
          >
            <span>{myRole.emoji}</span>
            <span>{myRole.label}</span>
          </div>
        )}
      </div>

      {/* Random event banner */}
      {state.activeEvent && (
        <div className="rounded-2xl bg-rose-500/18 border border-rose-400/50 px-3.5 py-2.5 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-black text-rose-300 dark:text-rose-200">{state.activeEvent.title}</p>
            <p className={isNight ? 'text-rose-100/90' : 'text-rose-800'}>{state.activeEvent.desc}</p>
          </div>
        </div>
      )}

      {/* Role secret info */}
      {myRole && (
        <div
          className={`rounded-2xl p-3 text-xs flex flex-wrap items-center justify-between gap-2 border ${
            isNight ? 'bg-slate-900/70 border-white/10' : 'bg-white/80 border-amber-200'
          }`}
        >
          <span>{myRole.desc}</span>
          {state.myRole === 'wolf' && state.knownWolfSlots.length > 1 && (
            <span className="font-bold text-rose-400">
              Đồng bọn: {state.knownWolfSlots.filter((s) => s !== mySlot).map(nameOf).join(', ')}
            </span>
          )}
          {state.myRole === 'seer' && state.mySeerResult && (
            <span className="inline-flex items-center gap-1 font-black text-sky-400">
              <Eye className="w-3.5 h-3.5" />
              {nameOf(state.mySeerResult.slot)}: {state.mySeerResult.isWolf ? '🐺 LÀ SÓI!' : '✅ Dân thường'}
            </span>
          )}
        </div>
      )}

      {/* Summary */}
      <p className={`text-xs font-bold ${isNight ? 'text-amber-200' : 'text-amber-800'}`}>
        {state.lastSummary}
      </p>

      {/* Player grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        {state.activeSlots.map((slot) => {
          const alive = state.aliveSlots.includes(slot);
          const isMe = slot === mySlot;
          const revealed = state.revealedRoles[slot];
          const votes = state.voteCounts[slot] ?? 0;
          const isDoubleVoter = state.doubleVoteSlot === slot;
          const canTargetNight = needsNight && alive && (!isMe || state.myRole === 'guard');
          const canVoteDay = !isNight && amAlive && !disabled && alive && !isMe && !state.hasActedThisPhase;
          const isWolfMate = state.myRole === 'wolf' && state.knownWolfSlots.includes(slot);

          return (
            <div
              key={slot}
              className={`rounded-2xl p-2.5 border flex flex-col justify-between gap-2 transition ${
                !alive
                  ? 'opacity-50 bg-slate-800/40 border-slate-500/30'
                  : isMe
                    ? isNight
                      ? 'bg-indigo-900/70 border-indigo-400'
                      : 'bg-amber-100 border-amber-500'
                    : isNight
                      ? 'bg-slate-900/80 border-white/12'
                      : 'bg-white border-amber-200/80'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black truncate">
                    {nameOf(slot)} {isMe ? '(Bạn)' : ''}
                  </span>
                  {!alive && <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                  {alive && isDoubleVoter && (
                    <span className="text-[10px] font-black text-amber-400 shrink-0">x2</span>
                  )}
                </div>
                {revealed && (
                  <span className="inline-block text-[10px] font-bold opacity-85">
                    {ROLE_META[revealed].emoji} {ROLE_META[revealed].label}
                  </span>
                )}
                {!revealed && isWolfMate && !isMe && (
                  <span className="inline-block text-[10px] font-bold text-rose-400">🐺 Đồng bọn</span>
                )}
                {!isNight && votes > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 text-rose-400 px-1.5 py-0.5 text-[10px] font-black">
                    <Vote className="w-3 h-3" /> {votes} phiếu
                  </span>
                )}
              </div>

              {canTargetNight && !disabled && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.08);
                    onNightAction({target: slot, witchSave});
                    setWitchSave(false);
                  }}
                  className="w-full rounded-xl py-1.5 text-[11px] font-black bg-indigo-500 hover:bg-indigo-400 text-white cursor-pointer"
                >
                  {state.myRole === 'wolf'
                    ? 'Cắn'
                    : state.myRole === 'guard'
                      ? 'Bảo vệ'
                      : state.myRole === 'seer'
                        ? 'Soi'
                        : 'Đầu độc'}
                </button>
              )}

              {canVoteDay && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.06);
                    onVote(slot);
                  }}
                  className="w-full rounded-xl py-1.5 text-[11px] font-black bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                >
                  Bỏ phiếu
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Special action row */}
      <div className="flex flex-wrap items-center gap-2">
        {needsNight && state.myRole === 'witch' && !state.myWitchSaveUsed && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.1);
              setWitchSave((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black border cursor-pointer ${
              witchSave ? 'bg-emerald-500 text-slate-950 border-emerald-300' : 'bg-slate-800 text-emerald-300 border-emerald-500/40'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            {witchSave ? 'Đang bật Bình Cứu' : 'Dùng Bình Cứu đêm nay'}
          </button>
        )}
        {needsNight && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              soundEngine.playUiTap(0.96);
              onNightAction({target: 'skip', witchSave});
              setWitchSave(false);
            }}
            className="rounded-xl bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 text-xs font-bold cursor-pointer"
          >
            Bỏ qua hành động đêm
          </button>
        )}
        {!isNight && amAlive && !state.hasActedThisPhase && !disabled && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(0.96);
              onVote('skip');
            }}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            Bỏ qua phiếu bầu
          </button>
        )}
        {state.hasActedThisPhase && amAlive && !disabled && (
          <span className="text-xs font-bold text-emerald-400">
            ✓ Bạn đã hoàn tất lựa chọn — đang chờ người chơi khác...
          </span>
        )}
      </div>

      {/* Compact logs */}
      <div className="rounded-2xl bg-black/20 p-3 max-h-32 overflow-y-auto space-y-1 text-[11px]">
        {state.logs.map((l, i) => (
          <p key={i} className="opacity-90">
            <span className="font-black mr-1.5">[{l.phase === 'event' ? 'SỰ KIỆN' : l.phase === 'night' ? `Đ${l.day}` : `N${l.day}`}]</span>
            {l.text}
          </p>
        ))}
      </div>
    </div>
  );
};
