import React, {useEffect, useState} from 'react';
import type {ChessBoardState, RoomPlayerInfo} from '../../types/hub';
import {REAL_TEXTURES} from '../../data/textures';
import {CHESS_VARIANTS} from '../../data/shopItems';

interface ChessBoardProps {
  state: ChessBoardState;
  players?: Array<RoomPlayerInfo | null>;
  showNames?: boolean;
  mySlot: 0 | 1;
  turn: 0 | 1;
  disabled: boolean;
  onMove: (fromR: number, fromC: number, toR: number, toC: number) => void;
}

const CHESS_GLYPHS: Record<string, string> = {
  '0-K': '♔',
  '0-Q': '♕',
  '0-R': '♖',
  '0-B': '♗',
  '0-N': '♘',
  '0-P': '♙',
  '1-K': '♚',
  '1-Q': '♛',
  '1-R': '♜',
  '1-B': '♝',
  '1-N': '♞',
  '1-P': '♟',
};

export const ChessBoard: React.FC<ChessBoardProps> = ({
  state,
  players,
  showNames = true,
  mySlot,
  turn,
  disabled,
  onMove,
}) => {
  const [selected, setSelected] = useState<{r: number; c: number} | null>(null);
  const [boom, setBoom] = useState<{r: number; c: number} | null>(null);
  const isMyTurn = !disabled && turn === mySlot;
  const oppSlot = (mySlot === 0 ? 1 : 0) as 0 | 1;
  const oppName = players?.[oppSlot]?.nickname || (oppSlot === 0 ? 'Trắng' : 'Đen');
  const myName = players?.[mySlot]?.nickname || (mySlot === 0 ? 'Trắng' : 'Đen');

  const variant = state.variant ?? 'standard';
  const variantMeta = CHESS_VARIANTS.find((v) => v.id === variant) ?? CHESS_VARIANTS[0];

  useEffect(() => {
    if (!state.explosionAt) return;
    setBoom({r: state.explosionAt.r, c: state.explosionAt.c});
    const t = window.setTimeout(() => setBoom(null), 650);
    return () => window.clearTimeout(t);
  }, [state.explosionAt?.at]);

  const rowOrder = mySlot === 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const colOrder = mySlot === 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const files = mySlot === 0 ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] : ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'];

  const handleSquareClick = (r: number, c: number) => {
    if (!isMyTurn) return;
    const piece = state.board[r][c];
    if (selected) {
      if (selected.r === r && selected.c === c) {
        setSelected(null);
        return;
      }
      if (piece && piece.side === mySlot) {
        setSelected({r, c});
        return;
      }
      onMove(selected.r, selected.c, r, c);
      setSelected(null);
      return;
    }
    if (piece && piece.side === mySlot) {
      setSelected({r, c});
    }
  };

  return (
    <div className="w-full max-w-[460px] mx-auto select-none space-y-2.5">
      {/* Variant badge & live status */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] border border-[var(--accent-primary)]/30 px-3 py-1 font-extrabold text-[var(--accent-primary)]">
          <span>{variantMeta.name}</span>
          <span className="text-[10px] font-bold opacity-80">· {variantMeta.badge}</span>
        </span>
        {variant === 'three-check' && state.checksGiven && (
          <span className="inline-flex items-center gap-2 rounded-full bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 tabular-nums">
            <span>Trắng: {state.checksGiven[0]}/3</span>
            <span>·</span>
            <span>Đen: {state.checksGiven[1]}/3</span>
          </span>
        )}
        {variant === 'king-of-the-hill' && (
          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-300">
            Đưa Vua vào 4 ô vàng trung tâm để thắng
          </span>
        )}
        {variant === 'antichess' && (
          <span className="text-[11px] font-bold text-violet-600 dark:text-violet-300">
            Bắt buộc ăn quân · Hết quân trước thắng!
          </span>
        )}
      </div>

      {showNames && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-bold truncate max-w-[48%] ${
              turn === oppSlot && !disabled
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-[var(--text-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <span>{oppSlot === 0 ? '♔' : '♚'}</span>
            <span className="truncate">{oppName}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-bold truncate max-w-[48%] ${
              turn === mySlot && !disabled
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <span>{mySlot === 0 ? '♔' : '♚'}</span>
            <span className="truncate">{myName}</span>
          </span>
        </div>
      )}

      <div
        className="rounded-3xl bg-cover bg-center p-3.5 sm:p-4.5 shadow-[0_24px_52px_-14px_rgba(24,12,4,0.68),inset_0_1px_1px_rgba(255,228,185,0.35)] border border-[#2A1609]"
        style={{backgroundImage: `url(${REAL_TEXTURES.walnutWood})`}}
      >
        <div
          className="rounded-xl overflow-hidden border-2 border-[#2A1609] shadow-inner bg-cover bg-center"
          style={{backgroundImage: `url(${REAL_TEXTURES.lightOak})`}}
        >
          <div className="grid grid-cols-8 aspect-square">
            {rowOrder.map((r, ri) =>
              colOrder.map((c, ci) => {
                const piece = state.board[r][c];
                const isDark = (r + c) % 2 === 1;
                const isSel = selected?.r === r && selected?.c === c;
                const isLast =
                  (state.lastMove?.fromR === r && state.lastMove?.fromC === c) ||
                  (state.lastMove?.toR === r && state.lastMove?.toC === c);
                const isKingCheck = piece?.type === 'K' && state.inCheckSide === piece.side;
                const isHill =
                  variant === 'king-of-the-hill' && r >= 3 && r <= 4 && c >= 3 && c <= 4;
                const isBoomZone =
                  boom && Math.abs(boom.r - r) <= 1 && Math.abs(boom.c - c) <= 1;

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleSquareClick(r, c)}
                    aria-label={`Ô cờ ${files[ci]}${8 - r}`}
                    className={`relative aspect-square flex items-center justify-center transition-all ${
                      isDark
                        ? 'bg-[#6B4223]/72 shadow-[inset_0_1px_2px_rgba(255,255,255,0.08)]'
                        : 'bg-[#FBF1DC]/62'
                    } ${isHill ? 'ring-2 ring-inset ring-amber-400/90 bg-amber-300/35' : ''} ${
                      isLast ? 'ring-2 ring-inset ring-amber-400/95' : ''
                    } ${
                      isSel ? 'ring-3 ring-inset ring-sky-400 brightness-110' : ''
                    } ${isKingCheck ? 'bg-[radial-gradient(circle,#FB7185_0%,#E11D48_100%)]' : ''} ${
                      isBoomZone ? 'bg-[radial-gradient(circle,#FDE047_0%,#F97316_60%,#DC2626_100%)] animate-pulse' : ''
                    } ${
                      isMyTurn ? 'cursor-pointer hover:brightness-106' : 'cursor-default'
                    }`}
                  >
                    {ci === 0 && (
                      <span
                        className={`pointer-events-none absolute top-0.5 left-1 text-[9px] font-bold leading-none ${
                          isDark ? 'text-[#F7E7CA]/70' : 'text-[#7A512D]/70'
                        }`}
                      >
                        {8 - r}
                      </span>
                    )}
                    {ri === 7 && (
                      <span
                        className={`pointer-events-none absolute bottom-0.5 right-1 text-[9px] font-bold leading-none ${
                          isDark ? 'text-[#F7E7CA]/70' : 'text-[#7A512D]/70'
                        }`}
                      >
                        {files[ci]}
                      </span>
                    )}
                    {isHill && !piece && (
                      <span className="pointer-events-none text-amber-500/70 text-sm">♛</span>
                    )}
                    {piece && (
                      <span
                        className={`text-2xl sm:text-[38px] leading-none transition-transform duration-150 ${
                          isSel ? '-translate-y-0.5 scale-110' : ''
                        } ${
                          piece.side === 0
                            ? 'text-[#FFFDF7] drop-shadow-[0_3px_2px_rgba(32,18,6,0.5)]'
                            : 'text-[#1E1915] drop-shadow-[0_3px_2px_rgba(255,255,255,0.28)]'
                        }`}
                        style={
                          piece.side === 0
                            ? {WebkitTextStroke: '1px #4A2B11'}
                            : {WebkitTextStroke: '0.4px rgba(255,255,255,0.28)'}
                        }
                      >
                        {CHESS_GLYPHS[`${piece.side}-${piece.type}`]}
                      </span>
                    )}
                  </button>
                );
              }),
            )}
          </div>
        </div>
      </div>
      <p className="text-center text-xs font-semibold text-[var(--text-muted)]">
        Bạn cầm quân:{' '}
        <span className="font-bold text-[var(--text-primary)]">
          {mySlot === 0 ? 'Trắng (đi trước)' : 'Đen'}
        </span>
        {state.inCheckSide !== null && ' · Đang bị chiếu!'}
      </p>
    </div>
  );
};
