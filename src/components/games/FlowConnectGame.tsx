import React, {useState} from 'react';
import {RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

interface PairDef {
  id: string;
  hex: string;
  a: [number, number];
  b: [number, number];
}

interface FlowLevel {
  id: number;
  size: number;
  pairs: PairDef[];
}

const FLOW_LEVELS: FlowLevel[] = [
  {
    id: 1,
    size: 5,
    pairs: [
      {id: 'red', hex: '#F43F5E', a: [0, 0], b: [2, 1]},
      {id: 'sky', hex: '#0EA5E9', a: [0, 4], b: [3, 2]},
      {id: 'amber', hex: '#F59E0B', a: [1, 2], b: [4, 0]},
      {id: 'green', hex: '#10B981', a: [3, 4], b: [4, 2]},
    ],
  },
  {
    id: 2,
    size: 5,
    pairs: [
      {id: 'red', hex: '#F43F5E', a: [0, 0], b: [4, 1]},
      {id: 'sky', hex: '#0EA5E9', a: [0, 2], b: [2, 3]},
      {id: 'amber', hex: '#F59E0B', a: [1, 1], b: [3, 1]},
      {id: 'green', hex: '#10B981', a: [0, 4], b: [4, 4]},
      {id: 'pink', hex: '#EC4899', a: [3, 3], b: [4, 2]},
    ],
  },
  {
    id: 3,
    size: 6,
    pairs: [
      {id: 'red', hex: '#F43F5E', a: [0, 0], b: [3, 2]},
      {id: 'sky', hex: '#0EA5E9', a: [0, 5], b: [4, 4]},
      {id: 'amber', hex: '#F59E0B', a: [1, 1], b: [5, 0]},
      {id: 'green', hex: '#10B981', a: [2, 4], b: [5, 5]},
      {id: 'violet', hex: '#8B5CF6', a: [1, 3], b: [4, 2]},
    ],
  },
];

type Coord = [number, number];

function sameCoord(c1: Coord, c2: Coord): boolean {
  return c1[0] === c2[0] && c1[1] === c2[1];
}

function isAdjacent(c1: Coord, c2: Coord): boolean {
  return Math.abs(c1[0] - c2[0]) + Math.abs(c1[1] - c2[1]) === 1;
}

export const FlowConnectGame: React.FC = () => {
  const [levelIdx, setLevelIdx] = useState(0);
  const level = FLOW_LEVELS[levelIdx];
  const [paths, setPaths] = useState<Record<string, Coord[]>>({});
  const [drawingId, setDrawingId] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  const loadLevel = (idx: number) => {
    setLevelIdx(idx);
    setPaths({});
    setDrawingId(null);
    setWon(false);
  };

  const getEndpointAt = (r: number, c: number): PairDef | undefined =>
    level.pairs.find((p) => (p.a[0] === r && p.a[1] === c) || (p.b[0] === r && p.b[1] === c));

  const getPathOwnerAt = (r: number, c: number, currentPaths: Record<string, Coord[]>): string | null => {
    for (const [pid, coords] of Object.entries(currentPaths)) {
      if (coords.some((pt) => pt[0] === r && pt[1] === c)) return pid;
    }
    return null;
  };

  const isPairComplete = (p: PairDef, currentPaths: Record<string, Coord[]>): boolean => {
    const coords = currentPaths[p.id];
    if (!coords || coords.length < 2) return false;
    const first = coords[0];
    const last = coords[coords.length - 1];
    return (
      (sameCoord(first, p.a) && sameCoord(last, p.b)) ||
      (sameCoord(first, p.b) && sameCoord(last, p.a))
    );
  };

  const startCell = (r: number, c: number) => {
    if (won) return;
    const ep = getEndpointAt(r, c);
    if (ep) {
      setDrawingId(ep.id);
      setPaths((prev) => ({...prev, [ep.id]: [[r, c]]}));
      soundEngine.playPop(2);
      return;
    }
    const owner = getPathOwnerAt(r, c, paths);
    if (owner) {
      const existing = paths[owner] || [];
      const idx = existing.findIndex((pt) => pt[0] === r && pt[1] === c);
      if (idx >= 0) {
        setDrawingId(owner);
        setPaths((prev) => ({...prev, [owner]: existing.slice(0, idx + 1)}));
        soundEngine.playPop(1);
      }
    }
  };

  const enterCell = (r: number, c: number, clientX?: number, clientY?: number) => {
    if (!drawingId || won) return;
    const pair = level.pairs.find((p) => p.id === drawingId);
    if (!pair) return;

    setPaths((prev) => {
      const cur = prev[drawingId] || [];
      if (cur.length === 0) return prev;
      const head = cur[cur.length - 1];
      if (head[0] === r && head[1] === c) return prev;

      // Nếu quay lui 1 bước
      if (cur.length >= 2 && cur[cur.length - 2][0] === r && cur[cur.length - 2][1] === c) {
        return {...prev, [drawingId]: cur.slice(0, -1)};
      }

      // Nếu đã nối tới đầu kia rồi thì không vẽ dài hơn
      if (cur.length >= 2) {
        const start = cur[0];
        const targetEnd = sameCoord(start, pair.a) ? pair.b : pair.a;
        if (sameCoord(head, targetEnd)) return prev;
      }

      if (!isAdjacent(head, [r, c])) return prev;

      // Không đè lên đầu chấm của màu khác
      const ep = getEndpointAt(r, c);
      if (ep && ep.id !== drawingId) return prev;

      // Không tự cắt chính mình
      if (cur.some((pt) => pt[0] === r && pt[1] === c)) return prev;

      // Nếu đè qua dây màu khác thì xóa đoạn dây đó hoặc chặn: chặn để dễ kiểm soát
      const otherOwner = getPathOwnerAt(r, c, prev);
      if (otherOwner && otherOwner !== drawingId) return prev;

      const updated = {...prev, [drawingId]: [...cur, [r, c] as Coord]};
      soundEngine.playPop(cur.length % 6);

      if (isPairComplete(pair, updated)) {
        soundEngine.playPuzzleSnap(true);
        reportGameProgress('flow-connect', 1);
      }

      const allDone = level.pairs.every((p) => isPairComplete(p, updated));
      if (allDone) {
        setWon(true);
        setDrawingId(null);
        soundEngine.playCelebrate();
        reportGameWin('flow-connect', 3, clientX, clientY);
      }

      return updated;
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawingId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor((x / rect.width) * level.size);
    const r = Math.floor((y / rect.height) * level.size);
    if (r >= 0 && r < level.size && c >= 0 && c < level.size) {
      enterCell(r, c, e.clientX, e.clientY);
    }
  };

  const completedPairs = level.pairs.filter((p) => isPairComplete(p, paths)).length;

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {FLOW_LEVELS.map((lv, idx) => (
            <button
              key={lv.id}
              type="button"
              onClick={() => loadLevel(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                idx === levelIdx
                  ? 'bg-[var(--accent-primary)] text-white border-transparent'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-primary)]'
              }`}
            >
              Bảng {lv.id} ({lv.size}×{lv.size})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-secondary)] tabular-nums">
            Đã nối: {completedPairs}/{level.pairs.length}
          </span>
          <button
            type="button"
            onClick={() => loadLevel(levelIdx)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Xóa bảng</span>
          </button>
        </div>
      </div>

      {/* Bảng nối đường ống */}
      <div
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDrawingId(null)}
        onPointerLeave={() => setDrawingId(null)}
        onPointerCancel={() => setDrawingId(null)}
        className="relative w-full max-w-[360px] aspect-square rounded-3xl border-4 border-[var(--border-cartoon)] bg-slate-900/95 p-2 select-none touch-none shadow-lg"
      >
        {/* Đường ống SVG */}
        <svg
          viewBox={`0 0 ${level.size * 100} ${level.size * 100}`}
          className="w-full h-full pointer-events-none"
        >
          {/* Lưới nền */}
          {Array.from({length: level.size}).map((_, r) =>
            Array.from({length: level.size}).map((__, c) => (
              <rect
                key={`${r}-${c}`}
                x={c * 100 + 3}
                y={r * 100 + 3}
                width={94}
                height={94}
                rx={16}
                fill="#1E293B"
                stroke="#334155"
                strokeWidth={2}
              />
            )),
          )}

          {/* Các đường ống đã vẽ */}
          {level.pairs.map((p) => {
            const coords = paths[p.id];
            if (!coords || coords.length < 2) return null;
            const d = coords
              .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt[1] * 100 + 50} ${pt[0] * 100 + 50}`)
              .join(' ');
            return (
              <path
                key={p.id}
                d={d}
                fill="none"
                stroke={p.hex}
                strokeWidth={34}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.92}
              />
            );
          })}

          {/* Chấm tròn đầu nối */}
          {level.pairs.map((p) => (
            <g key={`dots-${p.id}`}>
              {[p.a, p.b].map((pt, i) => (
                <circle
                  key={i}
                  cx={pt[1] * 100 + 50}
                  cy={pt[0] * 100 + 50}
                  r={29}
                  fill={p.hex}
                  stroke="#FFFFFF"
                  strokeWidth={5}
                />
              ))}
            </g>
          ))}
        </svg>

        {/* Lớp lưới tương tác pointerDown */}
        <div
          style={{
            gridTemplateColumns: `repeat(${level.size}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${level.size}, minmax(0, 1fr))`,
          }}
          className="absolute inset-2 grid"
        >
          {Array.from({length: level.size}).map((_, r) =>
            Array.from({length: level.size}).map((__, c) => (
              <button
                key={`cell-${r}-${c}`}
                type="button"
                aria-label={`Ô hàng ${r + 1} cột ${c + 1}`}
                onPointerDown={() => startCell(r, c)}
                className="w-full h-full cursor-pointer bg-transparent"
              />
            )),
          )}
        </div>
      </div>

      {won ? (
        <div className="w-full rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-500" />
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
              Hoàn hảo! Tất cả đường ống màu đã thông suốt!
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadLevel((levelIdx + 1) % FLOW_LEVELS.length)}
            className="cartoon-btn-primary rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
          >
            Chơi bảng tiếp theo →
          </button>
        </div>
      ) : (
        <p className="text-xs text-[var(--text-muted)] text-center">
          Giữ và kéo từ một chấm tròn màu đến chấm tròn cùng màu mà không cắt qua đường màu khác.
        </p>
      )}
    </div>
  );
};
