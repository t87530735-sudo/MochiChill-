import React, {useState} from 'react';
import type {RoomPlayerInfo, XiangqiBoardState} from '../../types/hub';
import {REAL_TEXTURES} from '../../data/textures';

interface XiangqiBoardProps {
  state: XiangqiBoardState;
  players?: Array<RoomPlayerInfo | null>;
  showNames?: boolean;
  mySlot: 0 | 1;
  turn: 0 | 1;
  disabled: boolean;
  onMove: (fromR: number, fromC: number, toR: number, toC: number) => void;
}

const XIANGQI_LABELS: Record<string, string> = {
  '0-K': '帥',
  '0-A': '仕',
  '0-E': '相',
  '0-R': '俥',
  '0-H': '傌',
  '0-C': '炮',
  '0-P': '兵',
  '1-K': '將',
  '1-A': '士',
  '1-E': '象',
  '1-R': '車',
  '1-H': '馬',
  '1-C': '砲',
  '1-P': '卒',
};

export const XiangqiBoard: React.FC<XiangqiBoardProps> = ({
  state,
  players,
  showNames = true,
  mySlot,
  turn,
  disabled,
  onMove,
}) => {
  const [selected, setSelected] = useState<{r: number; c: number} | null>(null);
  const isMyTurn = !disabled && turn === mySlot;
  const oppSlot = (mySlot === 0 ? 1 : 0) as 0 | 1;
  const oppName = players?.[oppSlot]?.nickname || (oppSlot === 0 ? 'Đỏ' : 'Đen');
  const myName = players?.[mySlot]?.nickname || (mySlot === 0 ? 'Đỏ' : 'Đen');

  const rows = mySlot === 0 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
  const cols = mySlot === 0 ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1, 0];

  const handleCellClick = (r: number, c: number) => {
    if (!isMyTurn) return;
    const p = state.board[r][c];
    if (selected) {
      if (selected.r === r && selected.c === c) {
        setSelected(null);
        return;
      }
      if (p && p.side === mySlot) {
        setSelected({r, c});
        return;
      }
      onMove(selected.r, selected.c, r, c);
      setSelected(null);
      return;
    }
    if (p && p.side === mySlot) {
      setSelected({r, c});
    }
  };

  const cell = 44;
  const padX = 28;
  const padY = 28;
  const svgW = padX * 2 + 8 * cell;
  const svgH = padY * 2 + 9 * cell;

  const screenPos = (r: number, c: number) => {
    const ri = rows.indexOf(r);
    const ci = cols.indexOf(c);
    return {x: padX + ci * cell, y: padY + ri * cell};
  };

  return (
    <div className="w-full max-w-[460px] mx-auto select-none space-y-2.5">
      {showNames && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-bold truncate max-w-[48%] ${
              turn === oppSlot && !disabled
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-[var(--text-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${oppSlot === 0 ? 'bg-red-600' : 'bg-slate-800'}`} />
            <span className="truncate">{oppName} ({oppSlot === 0 ? 'Đỏ' : 'Đen'})</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-bold truncate max-w-[48%] ${
              turn === mySlot && !disabled
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${mySlot === 0 ? 'bg-red-600' : 'bg-slate-800'}`} />
            <span className="truncate">{myName} ({mySlot === 0 ? 'Đỏ' : 'Đen'})</span>
          </span>
        </div>
      )}
      <div
        className="rounded-3xl bg-cover bg-center p-3 sm:p-4 shadow-[0_24px_52px_-14px_rgba(36,18,6,0.66),inset_0_1px_1px_rgba(255,228,185,0.34)] border border-[#341A08]"
        style={{backgroundImage: `url(${REAL_TEXTURES.walnutWood})`}}
      >
        <div
          className="rounded-xl bg-cover bg-center p-1.5 sm:p-2 shadow-inner border border-[#7A4E24]"
          style={{backgroundImage: `linear-gradient(135deg,rgba(250,235,202,0.58),rgba(223,185,128,0.48)), url(${REAL_TEXTURES.lightOak})`}}
        >
          <div className="relative w-full aspect-[408/452]">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full block">
              {/* Decorative double outer frame */}
              <rect
                x={padX - 6}
                y={padY - 6}
                width={8 * cell + 12}
                height={9 * cell + 12}
                fill="none"
                stroke="#6E421B"
                strokeWidth="2.4"
              />
              {/* River tint */}
              <rect
                x={padX}
                y={padY + 4 * cell}
                width={8 * cell}
                height={cell}
                fill="rgba(56,189,248,0.12)"
              />
              {Array.from({length: 10}, (_, i) => (
                <line
                  key={`h-${i}`}
                  x1={padX}
                  y1={padY + i * cell}
                  x2={svgW - padX}
                  y2={padY + i * cell}
                  stroke="#5F3816"
                  strokeWidth="1.5"
                />
              ))}
              {Array.from({length: 9}, (_, i) => {
                const x = padX + i * cell;
                if (i === 0 || i === 8) {
                  return (
                    <line
                      key={`v-${i}`}
                      x1={x}
                      y1={padY}
                      x2={x}
                      y2={svgH - padY}
                      stroke="#5F3816"
                      strokeWidth="1.8"
                    />
                  );
                }
                return (
                  <g key={`v-${i}`}>
                    <line x1={x} y1={padY} x2={x} y2={padY + 4 * cell} stroke="#5F3816" strokeWidth="1.4" />
                    <line x1={x} y1={padY + 5 * cell} x2={x} y2={svgH - padY} stroke="#5F3816" strokeWidth="1.4" />
                  </g>
                );
              })}
              {/* Palace diagonals */}
              <line x1={padX + 3 * cell} y1={padY} x2={padX + 5 * cell} y2={padY + 2 * cell} stroke="#5F3816" strokeWidth="1.4" />
              <line x1={padX + 5 * cell} y1={padY} x2={padX + 3 * cell} y2={padY + 2 * cell} stroke="#5F3816" strokeWidth="1.4" />
              <line x1={padX + 3 * cell} y1={padY + 7 * cell} x2={padX + 5 * cell} y2={padY + 9 * cell} stroke="#5F3816" strokeWidth="1.4" />
              <line x1={padX + 5 * cell} y1={padY + 7 * cell} x2={padX + 3 * cell} y2={padY + 9 * cell} stroke="#5F3816" strokeWidth="1.4" />

              <text
                x={padX + 2 * cell}
                y={padY + 4.62 * cell}
                textAnchor="middle"
                fill="#5F3816"
                fontSize="16"
                fontWeight="bold"
                opacity="0.78"
              >
                SỞ HÀ
              </text>
              <text
                x={padX + 6 * cell}
                y={padY + 4.62 * cell}
                textAnchor="middle"
                fill="#5F3816"
                fontSize="16"
                fontWeight="bold"
                opacity="0.78"
              >
                HÁN GIỚI
              </text>

              {state.lastMove && (() => {
                const p1 = screenPos(state.lastMove.fromR, state.lastMove.fromC);
                const p2 = screenPos(state.lastMove.toR, state.lastMove.toC);
                return (
                  <>
                    <circle cx={p1.x} cy={p1.y} r="7" fill="rgba(245,158,11,0.55)" />
                    <circle cx={p2.x} cy={p2.y} r="21" fill="none" stroke="#F59E0B" strokeWidth="2.8" />
                  </>
                );
              })()}
            </svg>

            {rows.map((r, ri) =>
              cols.map((c, ci) => {
                const p = state.board[r][c];
                const isSel = selected?.r === r && selected?.c === c;
                const leftPct = ((padX + ci * cell) / svgW) * 100;
                const topPct = ((padY + ri * cell) / svgH) * 100;

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    style={{left: `${leftPct}%`, top: `${topPct}%`}}
                    aria-label={`Giao điểm ${r + 1}-${c + 1}`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-[9.8%] aspect-square rounded-full flex items-center justify-center transition-transform ${
                      isMyTurn ? 'cursor-pointer' : 'cursor-default'
                    } ${isSel ? 'scale-112 ring-3 ring-sky-400 z-20' : 'z-10'}`}
                  >
                    {p && (
                      <span
                        className={`w-full h-full rounded-full bg-[radial-gradient(circle_at_35%_28%,#FFFDF7_0%,#F4E2C0_62%,#CDA86D_100%)] border-2 shadow-[0_4px_6px_rgba(32,16,4,0.38),inset_0_1px_1px_rgba(255,255,255,0.9)] flex items-center justify-center text-sm sm:text-lg font-extrabold leading-none ${
                          p.side === 0
                            ? 'border-[#B91C1C] text-[#B91C1C] ring-1 ring-inset ring-red-700/35'
                            : 'border-[#1E293B] text-[#0F172A] ring-1 ring-inset ring-slate-900/30'
                        }`}
                      >
                        {XIANGQI_LABELS[`${p.side}-${p.type}`]}
                      </span>
                    )}
                  </button>
                );
              }),
            )}
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs font-semibold text-[var(--text-muted)]">
        Bạn cầm quân:{' '}
        <span className={mySlot === 0 ? 'text-red-600 dark:text-red-400 font-bold' : 'text-[var(--text-primary)] font-bold'}>
          {mySlot === 0 ? 'Đỏ (đi trước)' : 'Đen'}
        </span>{' '}
        · Đầy đủ luật Cờ Tướng truyền thống
      </p>
    </div>
  );
};
