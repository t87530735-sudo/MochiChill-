import React from 'react';
import {Dices} from 'lucide-react';
import type {LudoState, RoomPlayerInfo, RoomSlot} from '../../types/hub';
import {REAL_TEXTURES} from '../../data/textures';
import {soundEngine} from '../../utils/soundEngine';

interface LudoBoardProps {
  state: LudoState;
  players: Array<RoomPlayerInfo | null>;
  showNames?: boolean;
  mySlot: RoomSlot;
  turn: RoomSlot;
  disabled: boolean;
  onRoll: () => void;
  onMoveHorse: (horseId: number) => void;
}

const SLOT_THEME: Record<RoomSlot, {name: string; fill: string; light: string; ring: string}> = {
  0: {name: 'Đỏ', fill: '#DC2626', light: '#FEE2E2', ring: '#991B1B'},
  1: {name: 'Xanh dương', fill: '#0284C7', light: '#E0F2FE', ring: '#075985'},
  2: {name: 'Xanh lá', fill: '#16A34A', light: '#DCFCE7', ring: '#166534'},
  3: {name: 'Vàng', fill: '#D97706', light: '#FEF3C7', ring: '#92400E'},
};

// 11x11 coordinate grid mapping for the 40-cell perimeter ring (clockwise)
const RING_COORDS: Array<[number, number]> = [
  // Slot 0 (Red) starts top-left heading right -> clockwise
  [0, 4], [1, 4], [2, 4], [3, 4], [4, 4],
  [4, 3], [4, 2], [4, 1], [4, 0],
  [5, 0],
  [6, 0], [6, 1], [6, 2], [6, 3], [6, 4],
  [7, 4], [8, 4], [9, 4], [10, 4],
  [10, 5],
  [10, 6], [9, 6], [8, 6], [7, 6], [6, 6],
  [6, 7], [6, 8], [6, 9], [6, 10],
  [5, 10],
  [4, 10], [4, 9], [4, 8], [4, 7], [4, 6],
  [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 5],
];

// Home lane coords (pos 40..44) for each slot
const HOME_LANES: Record<RoomSlot, Array<[number, number]>> = {
  0: [[1, 5], [2, 5], [3, 5], [4, 5], [4.5, 5]],
  1: [[5, 1], [5, 2], [5, 3], [5, 4], [5, 4.5]],
  2: [[9, 5], [8, 5], [7, 5], [6, 5], [5.5, 5]],
  3: [[5, 9], [5, 8], [5, 7], [5, 6], [5, 5.5]],
};

// Barn coordinates for 4 horses per slot
const BARN_COORDS: Record<RoomSlot, Array<[number, number]>> = {
  0: [[1, 1], [2.2, 1], [1, 2.2], [2.2, 2.2]],
  1: [[1, 7.8], [2.2, 7.8], [1, 9], [2.2, 9]],
  2: [[7.8, 7.8], [9, 7.8], [7.8, 9], [9, 9]],
  3: [[7.8, 1], [9, 1], [7.8, 2.2], [9, 2.2]],
};

const START_OFFSETS: Record<RoomSlot, number> = {0: 0, 1: 10, 2: 20, 3: 30};

function getHorseCoord(slot: RoomSlot, horseIdx: number, pos: number): [number, number] {
  if (pos === -1) return BARN_COORDS[slot][horseIdx];
  if (pos >= 0 && pos <= 39) return RING_COORDS[(START_OFFSETS[slot] + pos) % 40];
  if (pos >= 40 && pos <= 44) return HOME_LANES[slot][pos - 40];
  // Finished (45) around center crown
  const offsets: Array<[number, number]> = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
  return [5 + offsets[horseIdx][0], 5 + offsets[horseIdx][1]];
}

const CELL = 40;
const BOARD_PX = 11 * CELL;

export const LudoBoard: React.FC<LudoBoardProps> = ({
  state,
  players,
  showNames = true,
  mySlot,
  turn,
  disabled,
  onRoll,
  onMoveHorse,
}) => {
  const isMyTurn = !disabled && turn === mySlot;
  const canRoll = isMyTurn && state.phase === 'roll';
  const canMove = isMyTurn && state.phase === 'move';
  const myTheme = SLOT_THEME[mySlot];
  const myHorses = state.horses[mySlot] || [-1, -1, -1, -1];

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Status banner */}
      <div className="w-full max-w-[460px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-center text-xs font-bold text-[var(--text-primary)]">
        {state.lastAction}
      </div>

      {/* Wooden Ludo Board */}
      <div
        className="p-2.5 sm:p-3.5 rounded-3xl border-4 border-[#5C3A21] shadow-[0_18px_40px_rgba(15,23,42,0.3)] w-full max-w-[460px]"
        style={{backgroundImage: `url(${REAL_TEXTURES.lightOak})`, backgroundSize: 'cover'}}
      >
        <svg viewBox={`0 0 ${BOARD_PX} ${BOARD_PX}`} className="w-full h-auto block rounded-2xl bg-[#FDF9F0]/92">
          {/* 4 Colored Corner Barns */}
          {([0, 1, 2, 3] as RoomSlot[]).map((slot) => {
            const x = slot === 0 || slot === 1 ? 14 : 7 * CELL + 10;
            const y = slot === 0 || slot === 3 ? 14 : 7 * CELL + 10;
            const w = 3 * CELL - 24;
            return (
              <g key={`barn-${slot}`}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={w}
                  rx={18}
                  fill={SLOT_THEME[slot].light}
                  stroke={SLOT_THEME[slot].fill}
                  strokeWidth={3.5}
                />
                {showNames && players[slot] && (
                  <text
                    x={x + w / 2}
                    y={slot === 0 || slot === 3 ? y + 18 : y + w - 8}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="bold"
                    fill={SLOT_THEME[slot].ring}
                  >
                    {(players[slot]?.nickname || SLOT_THEME[slot].name).slice(0, 14)}
                  </text>
                )}
              </g>
            );
          })}

          {/* 40 Ring cells */}
          {RING_COORDS.map(([r, c], idx) => {
            const startOwner = ([0, 1, 2, 3] as RoomSlot[]).find((s) => START_OFFSETS[s] === idx);
            return (
              <circle
                key={`ring-${idx}`}
                cx={c * CELL + CELL / 2}
                cy={r * CELL + CELL / 2}
                r={14}
                fill={startOwner !== undefined ? SLOT_THEME[startOwner].light : '#FFFDF8'}
                stroke={startOwner !== undefined ? SLOT_THEME[startOwner].fill : '#B59B76'}
                strokeWidth={startOwner !== undefined ? 3 : 1.6}
              />
            );
          })}

          {/* Home lanes */}
          {([0, 1, 2, 3] as RoomSlot[]).map((slot) =>
            HOME_LANES[slot].slice(0, 4).map(([r, c], i) => (
              <rect
                key={`hl-${slot}-${i}`}
                x={c * CELL + 8}
                y={r * CELL + 8}
                width={CELL - 16}
                height={CELL - 16}
                rx={7}
                fill={SLOT_THEME[slot].fill}
                fillOpacity={0.28 + i * 0.14}
                stroke={SLOT_THEME[slot].ring}
                strokeWidth={1.4}
              />
            )),
          )}

          {/* Center finish crown */}
          <circle cx={5.5 * CELL} cy={5.5 * CELL} r={22} fill="#FEF3C7" stroke="#D97706" strokeWidth={3} />
          <text x={5.5 * CELL} y={5.5 * CELL + 7} textAnchor="middle" fontSize="20">
            👑
          </text>

          {/* All active players' horses */}
          {state.activeSlots.map((slot) => {
            const arr = state.horses[slot] || [-1, -1, -1, -1];
            const th = SLOT_THEME[slot];
            return arr.map((pos, hIdx) => {
              const [rr, cc] = getHorseCoord(slot, hIdx, pos);
              const cx = cc * CELL + CELL / 2;
              const cy = rr * CELL + CELL / 2;
              const movable = canMove && slot === mySlot && state.movableHorseIds.includes(hIdx);
              return (
                <g
                  key={`h-${slot}-${hIdx}`}
                  onClick={() => {
                    if (!movable) return;
                    soundEngine.playWoodenFish();
                    onMoveHorse(hIdx);
                  }}
                  style={{cursor: movable ? 'pointer' : 'default'}}
                >
                  {movable && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={18}
                      fill="none"
                      stroke="#FACC15"
                      strokeWidth={3.5}
                      strokeDasharray="5 3"
                    />
                  )}
                  <circle cx={cx} cy={cy + 2} r={12.5} fill="rgba(0,0,0,0.28)" />
                  <circle cx={cx} cy={cy} r={12.5} fill={th.fill} stroke="#FFFFFF" strokeWidth={2.4} />
                  <text
                    x={cx}
                    y={cy + 4.5}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="bold"
                    fill="#FFFFFF"
                  >
                    {pos === 45 ? '★' : hIdx + 1}
                  </text>
                </g>
              );
            });
          })}
        </svg>
      </div>

      {/* Controls: Roll Dice + Quick Horse Picker */}
      <div className="w-full max-w-[460px] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={!canRoll}
            onClick={() => {
              soundEngine.playDiceClack(0.9);
              onRoll();
            }}
            className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold cursor-pointer disabled:opacity-45"
          >
            <Dices className="w-5 h-5" />
            <span>{canRoll ? 'Đổ xúc xắc' : state.dice ? `Số vừa đổ: ${state.dice}` : 'Chờ lượt...'}</span>
          </button>

          {state.dice && (
            <div className="w-12 h-12 rounded-2xl bg-white border-2 border-slate-300 shadow-md flex items-center justify-center text-2xl font-extrabold text-slate-900 tabular-nums">
              {state.dice}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-center">
          {([0, 1, 2, 3]).map((hIdx) => {
            const movable = canMove && state.movableHorseIds.includes(hIdx);
            const pos = myHorses[hIdx];
            return (
              <button
                key={hIdx}
                type="button"
                disabled={!movable}
                onClick={() => {
                  soundEngine.playWoodenFish();
                  onMoveHorse(hIdx);
                }}
                style={{
                  borderColor: movable ? myTheme.fill : undefined,
                  backgroundColor: movable ? myTheme.light : undefined,
                }}
                className="px-2.5 py-1.5 rounded-xl border-2 border-[var(--border-cartoon)] text-[11px] font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer transition"
              >
                Ngựa {hIdx + 1} {pos === -1 ? '(Chuồng)' : pos === 45 ? '★' : `(${pos})`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Player progress legend */}
      <div className="w-full max-w-[460px] grid grid-cols-2 sm:grid-cols-4 gap-2">
        {state.activeSlots.map((slot) => {
          const p = players[slot];
          const done = (state.horses[slot] || []).filter((x) => x === 45).length;
          return (
            <div
              key={slot}
              className={`rounded-xl px-2.5 py-1.5 border text-[11px] flex items-center justify-between gap-1 ${
                turn === slot ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]' : 'border-[var(--border-cartoon)] bg-[var(--bg-elevated)]'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{backgroundColor: SLOT_THEME[slot].fill}} />
                <span className="font-bold truncate">{p?.nickname || SLOT_THEME[slot].name}</span>
              </span>
              <span className="font-extrabold tabular-nums shrink-0">{done}/4</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
