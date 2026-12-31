import React, {useState} from 'react';
import {Bomb, Eye, ShieldCheck, Layers} from 'lucide-react';
import type {EkCard, EkCardKind, ExplodingKittensPublicState, RoomPlayerInfo, RoomSlot} from '../../types/hub';
import {soundEngine} from '../../utils/soundEngine';

const CARD_META: Record<EkCardKind, {label: string; emoji: string; bg: string; desc: string}> = {
  'exploding-kitten': {label: 'MÈO NỔ', emoji: '💣', bg: 'from-rose-700 to-orange-600', desc: 'Bị loại nếu không có Gỡ Bom!'},
  defuse: {label: 'Gỡ Bom', emoji: '🛡️', bg: 'from-emerald-600 to-teal-500', desc: 'Tự động cứu sống khi rút Mèo Nổ'},
  attack: {label: 'Tấn Công', emoji: '⚔️', bg: 'from-amber-600 to-orange-500', desc: 'Đẩy 2 lượt rút cho người sau'},
  skip: {label: 'Bỏ Lượt', emoji: '⏭️', bg: 'from-sky-600 to-cyan-500', desc: 'Kết thúc lượt không cần rút'},
  favor: {label: 'Xin Bài', emoji: '🤝', bg: 'from-violet-600 to-purple-500', desc: 'Lấy ngẫu nhiên 1 lá từ đối thủ'},
  shuffle: {label: 'Xào Bài', emoji: '🔀', bg: 'from-indigo-600 to-blue-500', desc: 'Trộn ngẫu nhiên chồng bài rút'},
  'see-future': {label: 'Soi Tương Lai', emoji: '🔮', bg: 'from-fuchsia-600 to-pink-500', desc: 'Xem trước 3 lá trên cùng'},
  nope: {label: 'Không!', emoji: '🚫', bg: 'from-slate-700 to-slate-600', desc: 'Lá chặn phòng thủ'},
  'cat-taco': {label: 'Mèo Taco', emoji: '🌮', bg: 'from-yellow-600 to-amber-500', desc: 'Đánh 2 lá giống nhau để cướp'},
  'cat-melon': {label: 'Mèo Dưa Hấu', emoji: '🍉', bg: 'from-pink-600 to-rose-500', desc: 'Đánh 2 lá giống nhau để cướp'},
  'cat-beard': {label: 'Mèo Râu', emoji: '🧔', bg: 'from-stone-600 to-neutral-500', desc: 'Đánh 2 lá giống nhau để cướp'},
  'cat-potato': {label: 'Mèo Khoai Tây', emoji: '🥔', bg: 'from-amber-700 to-yellow-600', desc: 'Đánh 2 lá giống nhau để cướp'},
  'cat-rainbow': {label: 'Mèo Cầu Vồng', emoji: '🌈', bg: 'from-cyan-500 to-fuchsia-500', desc: 'Đánh 2 lá giống nhau để cướp'},
};

interface ExplodingKittensBoardProps {
  state: ExplodingKittensPublicState;
  players: Array<RoomPlayerInfo | null>;
  mySlot: RoomSlot;
  turn: RoomSlot;
  disabled: boolean;
  onPlayCard: (cardId: string, targetSlot?: RoomSlot) => void;
  onDrawCard: () => void;
  onDefuseInsert: (positionFromTop: number) => void;
}

export const ExplodingKittensBoard: React.FC<ExplodingKittensBoardProps> = ({
  state,
  players,
  mySlot,
  turn,
  disabled,
  onPlayCard,
  onDrawCard,
  onDefuseInsert,
}) => {
  const [targetSlot, setTargetSlot] = useState<RoomSlot | undefined>(undefined);
  const [insertPos, setInsertPos] = useState(0);
  const isMyTurn = turn === mySlot && !disabled && state.pendingDefuseSlot === null;
  const needDefuse = state.pendingDefuseSlot === mySlot && !disabled;
  const others = state.aliveSlots.filter((s) => s !== mySlot);
  const nameOf = (s: RoomSlot) => players[s]?.nickname || `Người ${s + 1}`;

  const canPlayCard = (card: EkCard) => {
    if (!isMyTurn) return false;
    if (card.kind === 'defuse' || card.kind === 'exploding-kitten' || card.kind === 'nope') return false;
    if (card.kind.startsWith('cat-')) {
      return state.myHand.filter((c) => c.kind === card.kind).length >= 2 && others.length > 0;
    }
    return true;
  };

  return (
    <div className="rounded-3xl bg-gradient-to-br from-rose-950 via-slate-950 to-orange-950 border border-orange-400/35 p-4 sm:p-5 text-white space-y-4">
      {/* Header status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-orange-500/25 flex items-center justify-center">
            <Bomb className="w-5 h-5 text-orange-300" />
          </div>
          <div>
            <h3 className="text-base font-black font-display">Mèo Nổ Online</h3>
            <p className="text-xs text-orange-200/85">
              Chồng bài: {state.deckCount} lá · Phải rút: {state.turnsRemaining} lượt
            </p>
          </div>
        </div>
        <span className="rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-black">
          Lượt: {nameOf(turn)} {turn === mySlot ? '(Bạn)' : ''}
        </span>
      </div>

      <p className="rounded-2xl bg-black/30 border border-white/10 px-3.5 py-2 text-xs font-bold text-amber-200">
        {state.lastAction}
      </p>

      {/* Opponents strip */}
      <div className="flex flex-wrap gap-2">
        {state.activeSlots.map((slot) => {
          const alive = state.aliveSlots.includes(slot);
          const isTurn = turn === slot;
          const isSelected = targetSlot === slot;
          return (
            <button
              key={slot}
              type="button"
              disabled={!alive || slot === mySlot}
              onClick={() => {
                soundEngine.playUiTap(1.05);
                setTargetSlot(slot === targetSlot ? undefined : slot);
              }}
              className={`rounded-2xl px-3 py-2 border text-left text-xs transition ${
                slot === mySlot
                  ? 'bg-emerald-950/60 border-emerald-400/50'
                  : !alive
                    ? 'opacity-40 bg-slate-900 border-slate-600'
                    : isSelected
                      ? 'bg-amber-500/25 border-amber-400 cursor-pointer'
                      : isTurn
                        ? 'bg-orange-500/25 border-orange-400 cursor-pointer'
                        : 'bg-slate-900/70 border-white/12 cursor-pointer hover:border-white/30'
              }`}
            >
              <div className="font-black">{nameOf(slot)} {slot === mySlot ? '(Bạn)' : ''}</div>
              <div className="text-[11px] opacity-80 flex items-center gap-1 mt-0.5">
                <Layers className="w-3 h-3" />
                {alive ? `${state.handCounts[slot] ?? 0} lá` : '💥 Bị loại'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Peek Future panel */}
      {state.peekCards && state.peekCards.length > 0 && (
        <div className="rounded-2xl bg-fuchsia-950/75 border border-fuchsia-400/50 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-black text-fuchsia-200">
            <Eye className="w-4 h-4" />3 lá trên cùng chồng bài (trái → phải):
          </div>
          <div className="flex flex-wrap gap-2">
            {state.peekCards.map((c) => {
              const m = CARD_META[c.kind];
              return (
                <div
                  key={c.id}
                  className={`rounded-xl bg-gradient-to-br ${m.bg} px-3 py-2 text-xs font-black border border-white/30`}
                >
                  {m.emoji} {m.label}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Defuse insert panel */}
      {needDefuse && (
        <div className="rounded-2xl bg-emerald-950/90 border border-emerald-400/70 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black text-emerald-200">
            <ShieldCheck className="w-5 h-5" />
            Bạn đã gỡ bom thành công! Chọn vị trí giấu lại Mèo Nổ (0 = trên cùng):
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="range"
              min={0}
              max={state.deckCount}
              value={Math.min(insertPos, state.deckCount)}
              onChange={(e) => setInsertPos(Number(e.target.value))}
              className="flex-1 min-w-[160px] accent-emerald-400"
            />
            <span className="text-xs font-black tabular-nums">
              Cách đỉnh: {Math.min(insertPos, state.deckCount)} / {state.deckCount}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.1);
                onDefuseInsert(Math.min(insertPos, state.deckCount));
              }}
              className="rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 px-4 py-2 text-xs font-black cursor-pointer"
            >
              Giấu lại vào chồng bài
            </button>
          </div>
        </div>
      )}

      {/* Center table: draw deck + top discard */}
      <div className="flex flex-wrap items-center justify-center gap-4 py-2">
        <button
          type="button"
          disabled={!isMyTurn}
          onClick={() => {
            soundEngine.playUiTap(1.12);
            onDrawCard();
          }}
          className={`w-32 h-40 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition shadow-xl ${
            isMyTurn
              ? 'bg-gradient-to-br from-orange-500 to-rose-600 border-amber-200 cursor-pointer hover:-translate-y-1 active:scale-95'
              : 'bg-slate-800 border-slate-600 opacity-60 cursor-not-allowed'
          }`}
        >
          <Bomb className="w-8 h-8" />
          <span className="text-xs font-black">RÚT BÀI</span>
          <span className="text-[10px] font-bold opacity-85">{state.deckCount} lá còn lại</span>
        </button>

        {state.topDiscard && (
          <div
            className={`w-32 h-40 rounded-2xl bg-gradient-to-br ${CARD_META[state.topDiscard.kind].bg} border border-white/30 flex flex-col items-center justify-center p-2 text-center shadow-lg`}
          >
            <span className="text-3xl">{CARD_META[state.topDiscard.kind].emoji}</span>
            <span className="text-xs font-black mt-1">{CARD_META[state.topDiscard.kind].label}</span>
            <span className="text-[9px] opacity-80 mt-0.5">Bỏ gần nhất</span>
          </div>
        )}
      </div>

      {/* Player Hand */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-orange-200/90">
          <span>Bài trên tay bạn ({state.myHand.length} lá)</span>
          {targetSlot !== undefined && (
            <span className="text-amber-300">Mục tiêu cướp/xin bài: {nameOf(targetSlot)}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {state.myHand.map((card) => {
            const m = CARD_META[card.kind];
            const playable = canPlayCard(card);
            return (
              <button
                key={card.id}
                type="button"
                disabled={!playable}
                onClick={() => {
                  soundEngine.playUiTap(1.08);
                  onPlayCard(card.id, targetSlot ?? others[0]);
                }}
                className={`w-[104px] min-h-[112px] rounded-2xl bg-gradient-to-br ${m.bg} p-2 border text-left flex flex-col justify-between transition ${
                  playable
                    ? 'border-white/60 hover:-translate-y-1 cursor-pointer shadow-lg'
                    : 'border-white/15 opacity-70 cursor-not-allowed'
                }`}
              >
                <span className="text-2xl">{m.emoji}</span>
                <div>
                  <div className="text-[11px] font-black leading-tight">{m.label}</div>
                  <div className="text-[9px] opacity-85 leading-tight mt-0.5">{m.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
