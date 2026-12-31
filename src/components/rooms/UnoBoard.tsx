import React, {useState} from 'react';
import {ArrowLeftRight, Layers} from 'lucide-react';
import type {RoomPlayerInfo, RoomSlot, UnoCard, UnoColor, UnoPublicState} from '../../types/hub';
import {REAL_TEXTURES} from '../../data/textures';
import {soundEngine} from '../../utils/soundEngine';

interface UnoBoardProps {
  state: UnoPublicState;
  players: Array<RoomPlayerInfo | null>;
  mySlot: RoomSlot;
  turn: RoomSlot;
  disabled: boolean;
  onPlayCard: (cardId: string, color?: UnoColor) => void;
  onDrawCard: () => void;
  onPassTurn: () => void;
}

const COLOR_STYLES: Record<UnoColor | 'wild', {bg: string; border: string; label: string; dot: string}> = {
  red: {bg: 'linear-gradient(150deg,#F87171,#DC2626,#991B1B)', border: '#FCA5A5', label: 'Đỏ', dot: '#EF4444'},
  yellow: {bg: 'linear-gradient(150deg,#FDE047,#EAB308,#B45309)', border: '#FEF08A', label: 'Vàng', dot: '#EAB308'},
  green: {bg: 'linear-gradient(150deg,#4ADE80,#16A34A,#14532D)', border: '#86EFAC', label: 'Xanh lá', dot: '#22C55E'},
  blue: {bg: 'linear-gradient(150deg,#60A5FA,#0284C7,#1E3A8A)', border: '#93C5FD', label: 'Xanh dương', dot: '#3B82F6'},
  wild: {
    bg: 'conic-gradient(from 45deg,#EF4444 0 90deg,#3B82F6 90deg 180deg,#22C55E 180deg 270deg,#EAB308 270deg 360deg)',
    border: '#FFFFFF',
    label: 'Đổi màu',
    dot: '#1E293B',
  },
};

function cardSymbol(card: UnoCard): string {
  switch (card.kind) {
    case 'skip': return '⊘';
    case 'reverse': return '⇄';
    case 'draw2': return '+2';
    case 'wild': return '★';
    case 'wild4': return '+4';
    default: return card.kind;
  }
}

function canPlayClient(card: UnoCard, top: UnoCard | null, curColor: UnoColor): boolean {
  if (card.color === 'wild') return true;
  if (!top) return true;
  return card.color === curColor || card.kind === top.kind;
}

const UnoCardFace: React.FC<{
  card: UnoCard;
  size?: 'sm' | 'md' | 'lg';
  playable?: boolean;
  onClick?: () => void;
}> = ({card, size = 'md', playable = false, onClick}) => {
  const st = COLOR_STYLES[card.color];
  const dim =
    size === 'lg'
      ? 'w-20 h-28 sm:w-24 sm:h-34 text-2xl sm:text-3xl'
      : size === 'sm'
        ? 'w-11 h-16 text-sm'
        : 'w-14 h-22 sm:w-16 sm:h-24 text-lg sm:text-xl';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      style={{
        background: st.bg,
        borderColor: playable ? '#FDE047' : st.border,
      }}
      className={`${dim} relative rounded-xl border-2 shadow-lg flex items-center justify-center font-black text-white select-none transition-transform duration-150 ${
        playable
          ? 'cursor-pointer hover:-translate-y-2.5 ring-2 ring-yellow-300/90'
          : onClick
            ? 'cursor-pointer opacity-70 hover:opacity-95'
            : 'cursor-default'
      }`}
    >
      <div className="w-[74%] h-[74%] rounded-[50%] bg-white/95 flex items-center justify-center rotate-[-18deg] shadow-inner">
        <span
          className="rotate-[18deg] font-extrabold font-display drop-shadow-xs"
          style={{color: card.color === 'wild' ? '#0F172A' : st.dot}}
        >
          {cardSymbol(card)}
        </span>
      </div>
    </button>
  );
};

export const UnoBoard: React.FC<UnoBoardProps> = ({
  state,
  players,
  mySlot,
  turn,
  disabled,
  onPlayCard,
  onDrawCard,
  onPassTurn,
}) => {
  const [wildPendingCardId, setWildPendingCardId] = useState<string | null>(null);
  const isMyTurn = !disabled && turn === mySlot;
  const opponents = state.activeSlots.filter((s) => s !== mySlot);

  const handleCardClick = (card: UnoCard) => {
    if (!isMyTurn) return;
    if (state.pendingDrawnCardId && state.pendingDrawnCardId !== card.id) return;
    if (!canPlayClient(card, state.discardTop, state.currentColor)) return;
    soundEngine.playUiTap(1.15);
    if (card.color === 'wild') {
      setWildPendingCardId(card.id);
    } else {
      onPlayCard(card.id);
    }
  };

  return (
    <div className="space-y-4">
      {/* Slate casino tabletop */}
      <div
        className="rounded-3xl border-4 border-slate-700 p-4 sm:p-6 shadow-[0_20px_48px_rgba(15,23,42,0.4)] space-y-5 relative overflow-hidden"
        style={{
          backgroundImage: `url(${REAL_TEXTURES.darkSlate})`,
          backgroundSize: 'cover',
        }}
      >
        {/* Top bar: Opponents & their hidden card counts */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {opponents.map((s) => {
            const p = players[s];
            const cnt = state.handCounts[s] ?? 0;
            const isActive = turn === s;
            const isUno = state.unoAlertSlots.includes(s);
            return (
              <div
                key={s}
                className={`rounded-2xl px-3.5 py-2.5 backdrop-blur-xs border transition flex items-center gap-3 ${
                  isActive
                    ? 'bg-amber-400/25 border-amber-300 text-white'
                    : 'bg-slate-900/65 border-white/15 text-slate-100'
                }`}
              >
                <div className="w-8 h-11 rounded-md bg-gradient-to-br from-rose-700 to-slate-900 border border-white/40 flex items-center justify-center font-black text-xs text-amber-300 shadow">
                  {cnt}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold truncate max-w-[110px]">
                    {p?.nickname || `Người ${s + 1}`}
                  </p>
                  <p className="text-[10px] text-slate-300 flex items-center gap-1">
                    <span>{cnt} lá bài</span>
                    {isUno && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-black text-[9px]">
                        UNO!
                      </span>
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Center table: Draw pile, Discard pile & Color indicator */}
        <div className="flex flex-wrap items-center justify-center gap-6 py-3">
          {/* Draw pile */}
          <button
            type="button"
            disabled={!isMyTurn || Boolean(state.pendingDrawnCardId)}
            onClick={() => {
              soundEngine.playWoodenFish();
              onDrawCard();
            }}
            className="relative w-20 h-28 sm:w-24 sm:h-34 rounded-xl bg-gradient-to-br from-slate-800 via-rose-800 to-slate-950 border-2 border-white/60 shadow-xl flex flex-col items-center justify-center gap-1 text-white cursor-pointer disabled:opacity-55 hover:-translate-y-1 transition"
          >
            <Layers className="w-6 h-6 text-amber-300" />
            <span className="text-xs font-extrabold">Rút bài</span>
            <span className="text-[10px] text-white/75 tabular-nums">({state.deckCount})</span>
          </button>

          {/* Discard pile */}
          <div className="flex flex-col items-center gap-2">
            {state.discardTop && <UnoCardFace card={state.discardTop} size="lg" />}
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 border border-white/15 px-3 py-1 text-[11px] font-bold text-white">
              <span
                className="w-3 h-3 rounded-full ring-1 ring-white"
                style={{backgroundColor: COLOR_STYLES[state.currentColor].dot}}
              />
              <span>Màu: {COLOR_STYLES[state.currentColor].label}</span>
              <ArrowLeftRight className="w-3.5 h-3.5 ml-1 text-amber-300" />
              <span>{state.direction === 1 ? 'Xuôi' : 'Ngược'}</span>
            </div>
          </div>
        </div>

        {/* Action ticker */}
        <div className="rounded-xl bg-slate-950/65 border border-white/10 px-4 py-2 text-center text-xs font-semibold text-amber-200">
          {state.lastAction}
        </div>

        {/* Pending drawn card Pass button */}
        {isMyTurn && state.pendingDrawnCardId && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(0.95);
                onPassTurn();
              }}
              className="rounded-full bg-white/95 text-slate-900 px-5 py-2 text-xs font-extrabold cursor-pointer shadow hover:bg-amber-200 transition"
            >
              Giữ lá vừa rút &amp; Qua lượt
            </button>
          </div>
        )}

        {/* My private hand */}
        <div className="space-y-2 pt-1">
          <p className="text-center text-[11px] font-bold text-slate-200">
            Bài của bạn ({state.myHand.length} lá)
            {state.myHand.length === 1 && (
              <span className="ml-2 px-2 py-0.5 rounded bg-rose-600 text-white font-black">UNO!</span>
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pb-1">
            {state.myHand.map((card) => {
              const playable =
                isMyTurn &&
                (!state.pendingDrawnCardId || state.pendingDrawnCardId === card.id) &&
                canPlayClient(card, state.discardTop, state.currentColor);
              return (
                <UnoCardFace
                  key={card.id}
                  card={card}
                  size="md"
                  playable={playable}
                  onClick={() => handleCardClick(card)}
                />
              );
            })}
          </div>
        </div>

        {/* Wild color picker overlay */}
        {wildPendingCardId && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center gap-4 p-6">
            <p className="text-base font-extrabold font-display text-white">Chọn màu mới cho bàn UNO</p>
            <div className="grid grid-cols-2 gap-3">
              {(['red', 'yellow', 'green', 'blue'] as UnoColor[]).map((clr) => (
                <button
                  key={clr}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.2);
                    onPlayCard(wildPendingCardId, clr);
                    setWildPendingCardId(null);
                  }}
                  style={{background: COLOR_STYLES[clr].bg}}
                  className="w-32 py-3 rounded-2xl border-2 border-white text-white font-extrabold text-sm shadow-lg cursor-pointer hover:scale-105 transition"
                >
                  {COLOR_STYLES[clr].label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setWildPendingCardId(null)}
              className="text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Hủy chọn
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
