import React from 'react';
import type {CaroState, RoomPlayerInfo} from '../../types/hub';
import {REAL_TEXTURES} from '../../data/textures';

interface CaroBoardProps {
  state: CaroState;
  players?: Array<RoomPlayerInfo | null>;
  showNames?: boolean;
  mySlot: 0 | 1;
  turn: 0 | 1;
  disabled: boolean;
  onMove: (r: number, c: number) => void;
}

export const CaroBoard: React.FC<CaroBoardProps> = ({
  state,
  players,
  showNames = true,
  mySlot,
  turn,
  disabled,
  onMove,
}) => {
  const isMyTurn = !disabled && turn === mySlot;
  const winSet = new Set(state.winLine.map((p) => `${p.r}-${p.c}`));
  const oppSlot = (mySlot === 0 ? 1 : 0) as 0 | 1;
  const myName = players?.[mySlot]?.nickname || `Người chơi ${mySlot + 1}`;
  const oppName = players?.[oppSlot]?.nickname || `Đối thủ`;

  return (
    <div className="w-full max-w-[500px] mx-auto select-none space-y-2.5">
      {showNames && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-bold truncate max-w-[48%] ${
              turn === oppSlot && !disabled
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-[var(--text-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${oppSlot === 0 ? 'bg-sky-500' : 'bg-rose-500'}`} />
            <span className="truncate">{oppName} ({oppSlot === 0 ? 'X' : 'O'})</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-bold truncate max-w-[48%] ${
              turn === mySlot && !disabled
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${mySlot === 0 ? 'bg-sky-500' : 'bg-rose-500'}`} />
            <span className="truncate">{myName} ({mySlot === 0 ? 'X' : 'O'})</span>
          </span>
        </div>
      )}
      <div
        className="rounded-3xl bg-cover bg-center p-3 sm:p-4 shadow-[0_22px_48px_-14px_rgba(32,16,6,0.62),inset_0_1px_1px_rgba(255,238,204,0.38)] border border-[#3C240E]"
        style={{backgroundImage: `url(${REAL_TEXTURES.walnutWood})`}}
      >
        <div
          className="rounded-xl bg-cover bg-center p-1.5 sm:p-2 shadow-inner overflow-x-auto ring-1 ring-[#6E421B]/45"
          style={{backgroundImage: `linear-gradient(135deg,rgba(253,249,238,0.68),rgba(235,213,174,0.55)), url(${REAL_TEXTURES.lightOak})`}}
        >
          <div className="grid grid-cols-15 gap-0 min-w-[330px] border border-[#9E7B48] rounded-sm overflow-hidden">
            {state.board.map((row, r) =>
              row.map((cell, c) => {
                const key = `${r}-${c}`;
                const isLast = state.lastMove?.r === r && state.lastMove?.c === c;
                const isWin = winSet.has(key);
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!isMyTurn || cell !== 0}
                    onClick={() => onMove(r, c)}
                    aria-label={`Ô ${r + 1}-${c + 1}`}
                    className={`relative aspect-square border-[0.5px] border-[#CEBB96]/85 flex items-center justify-center transition-all ${
                      isWin
                        ? 'bg-gradient-to-br from-amber-200 to-amber-300 shadow-inner'
                        : isLast
                          ? 'bg-amber-100/90'
                          : isMyTurn && cell === 0
                            ? 'hover:bg-amber-200/40 cursor-pointer'
                            : 'cursor-default'
                    }`}
                  >
                    {cell === 1 && (
                      <span className="w-[78%] h-[78%] rounded-full bg-[radial-gradient(circle_at_32%_28%,#FFFFFF_0%,#E0F2FE_45%,#38BDF8_100%)] shadow-[0_2px_4px_rgba(2,132,199,0.45),inset_0_-1px_2px_rgba(3,105,161,0.3)] flex items-center justify-center text-[10px] sm:text-xs font-extrabold text-sky-900 leading-none">
                        X
                      </span>
                    )}
                    {cell === -1 && (
                      <span className="w-[78%] h-[78%] rounded-full bg-[radial-gradient(circle_at_32%_28%,#FFFFFF_0%,#FFE4E6_45%,#FB7185_100%)] shadow-[0_2px_4px_rgba(225,29,72,0.42),inset_0_-1px_2px_rgba(190,18,60,0.3)] flex items-center justify-center text-[10px] sm:text-xs font-extrabold text-rose-900 leading-none">
                        O
                      </span>
                    )}
                    {isLast && !isWin && (
                      <span className="pointer-events-none absolute inset-0 rounded-[2px] ring-2 ring-inset ring-amber-500/85" />
                    )}
                  </button>
                );
              }),
            )}
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs font-semibold text-[var(--text-muted)]">
        Quân của bạn:{' '}
        <span className={mySlot === 0 ? 'text-sky-600 dark:text-sky-400 font-bold' : 'text-rose-600 dark:text-rose-400 font-bold'}>
          {mySlot === 0 ? 'X (Ngọc Xanh)' : 'O (Hồng Ngọc)'}
        </span>{' '}
        · Xếp 5 quân thẳng hàng, ngang hoặc chéo để thắng
      </p>
    </div>
  );
};
