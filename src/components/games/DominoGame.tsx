import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Play, RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {emitVictoryParticles} from '../../utils/particles';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type DominoPattern = 'wave' | 'spiral' | 'heart';

interface DominoTile {
  x: number;
  y: number;
  angle: number;
  fallProgress: number; // 0 = đứng, 1 = đã đổ
  falling: boolean;
  color: string;
}

const PALETTE = ['#F472B6', '#38BDF8', '#FBBF24', '#34D399', '#A78BFA', '#FB7185'];

function buildPattern(pattern: DominoPattern): DominoTile[] {
  const tiles: DominoTile[] = [];
  const count = pattern === 'spiral' ? 30 : 24;

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    let x = 80;
    let y = 160;

    if (pattern === 'wave') {
      x = 52 + t * 416;
      y = 160 + Math.sin(t * Math.PI * 2.5) * 72;
    } else if (pattern === 'spiral') {
      const ang = t * Math.PI * 4.2;
      const rad = 122 * (1 - t * 0.72);
      x = 260 + Math.cos(ang) * rad;
      y = 160 + Math.sin(ang) * rad;
    } else {
      const ang = Math.PI - t * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(ang), 3);
      const hy = -(13 * Math.cos(ang) - 5 * Math.cos(2 * ang) - 2 * Math.cos(3 * ang) - Math.cos(4 * ang));
      x = 260 + hx * 7.2;
      y = 165 + hy * 6.8;
    }

    tiles.push({
      x,
      y,
      angle: 0,
      fallProgress: 0,
      falling: false,
      color: PALETTE[i % PALETTE.length],
    });
  }

  for (let i = 0; i < tiles.length; i++) {
    const cur = tiles[i];
    const next = tiles[Math.min(tiles.length - 1, i + 1)];
    const prev = tiles[Math.max(0, i - 1)];
    cur.angle = Math.atan2(next.y - prev.y, next.x - prev.x);
  }

  return tiles;
}

export const DominoGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pattern, setPattern] = useState<DominoPattern>('wave');
  const [drawMode, setDrawMode] = useState(false);
  const [fallenCount, setFallenCount] = useState(0);
  const [totalCount, setTotalCount] = useState(24);
  const [completed, setCompleted] = useState(false);

  const tilesRef = useRef<DominoTile[]>(buildPattern('wave'));
  const drawingRef = useRef(false);
  const completedRef = useRef(false);

  const loadPattern = useCallback((pat: DominoPattern) => {
    setPattern(pat);
    setDrawMode(false);
    const next = buildPattern(pat);
    tilesRef.current = next;
    setTotalCount(next.length);
    setFallenCount(0);
    setCompleted(false);
    completedRef.current = false;
  }, []);

  const resetStanding = () => {
    tilesRef.current = tilesRef.current.map((t) => ({...t, falling: false, fallProgress: 0}));
    setFallenCount(0);
    setCompleted(false);
    completedRef.current = false;
  };

  const triggerCascade = (startIdx = 0) => {
    const list = tilesRef.current;
    if (list.length === 0) return;
    const idx = Math.max(0, Math.min(list.length - 1, startIdx));
    if (!list[idx].falling && list[idx].fallProgress === 0) {
      list[idx].falling = true;
      soundEngine.playDiceClack(0.8);
      soundEngine.vibrate(10);
      reportGameProgress('domino', 1);
    }
  };

  useEffect(() => {
    let rafId: number;

    const tick = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const list = tilesRef.current;
          let fallen = 0;

          for (let i = 0; i < list.length; i++) {
            const tile = list[i];
            if (tile.falling && tile.fallProgress < 1) {
              tile.fallProgress = Math.min(1, tile.fallProgress + 0.14);
              if (tile.fallProgress >= 0.48 && i + 1 < list.length && !list[i + 1].falling && list[i + 1].fallProgress === 0) {
                list[i + 1].falling = true;
                soundEngine.playDiceClack(0.65);
                soundEngine.vibrate(6);
              }
            }
            if (tile.fallProgress >= 0.98) {
              fallen++;
            }
          }

          if (list.length > 0 && fallen === list.length && !completedRef.current) {
            completedRef.current = true;
            setCompleted(true);
            soundEngine.playCelebrate();
            emitVictoryParticles();
            reportGameWin('domino', 1);
          }
          setFallenCount(fallen);

          ctx.clearRect(0, 0, 520, 320);
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(0, 0, 520, 320);

          // Vân gỗ nhẹ
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.1)';
          ctx.lineWidth = 2;
          for (let y = 24; y < 320; y += 32) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(520, y);
            ctx.stroke();
          }

          // Vẽ từng quân domino theo thứ tự để đổ đè tự nhiên
          list.forEach((tile, idx) => {
            ctx.save();
            ctx.translate(tile.x, tile.y);
            ctx.rotate(tile.angle);

            // Bóng quân domino
            ctx.fillStyle = 'rgba(15, 23, 42, 0.15)';
            ctx.beginPath();
            ctx.ellipse(tile.fallProgress * 10, 4, 8 + tile.fallProgress * 8, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Quân domino nghiêng về phía trước khi đổ
            const leanOffset = tile.fallProgress * 16;
            const heightScale = 1 - tile.fallProgress * 0.52;
            const tiltX = tile.fallProgress * 12;

            ctx.translate(tiltX, -14 * heightScale + leanOffset * 0.15);
            ctx.beginPath();
            ctx.roundRect(-5 - tile.fallProgress * 5, -14 * heightScale, 10 + tile.fallProgress * 12, 28 * heightScale, 3);
            ctx.fillStyle = tile.color;
            ctx.fill();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = '#1E293B';
            ctx.stroke();

            if (idx === 0 && tile.fallProgress === 0) {
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath();
              ctx.arc(0, -5, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();
          });
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const toCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return {x: 260, y: 160};
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(24, Math.min(496, ((clientX - rect.left) / rect.width) * 520)),
      y: Math.max(24, Math.min(296, ((clientY - rect.top) / rect.height) * 320)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pos = toCoords(e.clientX, e.clientY);

    if (drawMode) {
      drawingRef.current = true;
      tilesRef.current = [
        {
          x: pos.x,
          y: pos.y,
          angle: 0,
          fallProgress: 0,
          falling: false,
          color: PALETTE[0],
        },
      ];
      setTotalCount(1);
      setFallenCount(0);
      setCompleted(false);
      completedRef.current = false;
      return;
    }

    // Tìm quân domino gần điểm chạm nhất để đẩy đổ
    const list = tilesRef.current;
    let bestIdx = 0;
    let bestDist = Infinity;
    list.forEach((t, idx) => {
      const d = Math.hypot(t.x - pos.x, t.y - pos.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    triggerCascade(bestDist < 42 ? bestIdx : 0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode || !drawingRef.current) return;
    const pos = toCoords(e.clientX, e.clientY);
    const list = tilesRef.current;
    const last = list[list.length - 1];
    if (!last || Math.hypot(pos.x - last.x, pos.y - last.y) >= 20) {
      if (list.length >= 45) return;
      const angle = last ? Math.atan2(pos.y - last.y, pos.x - last.x) : 0;
      if (last) last.angle = angle;
      list.push({
        x: pos.x,
        y: pos.y,
        angle,
        fallProgress: 0,
        falling: false,
        color: PALETTE[list.length % PALETTE.length],
      });
      setTotalCount(list.length);
      soundEngine.playToothClick();
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {(
          [
            {id: 'wave', label: 'Đường Sóng Lượn'},
            {id: 'spiral', label: 'Đường Xoắn Ốc'},
            {id: 'heart', label: 'Hình Trái Tim'},
          ] as {id: DominoPattern; label: string}[]
        ).map((pat) => (
          <button
            key={pat.id}
            type="button"
            onClick={() => loadPattern(pat.id)}
            className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold border transition cursor-pointer ${
              !drawMode && pattern === pat.id
                ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
            }`}
          >
            {pat.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            setDrawMode((d) => !d);
            if (!drawMode) {
              tilesRef.current = [];
              setTotalCount(0);
              setFallenCount(0);
              setCompleted(false);
              completedRef.current = false;
            } else {
              loadPattern(pattern);
            }
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            drawMode
              ? 'bg-orange-500 text-white border-transparent shadow-sm'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{drawMode ? 'Đang chế độ Vẽ Đường' : 'Tự vẽ đường Domino'}</span>
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={320}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => {
          drawingRef.current = false;
          if (drawMode && tilesRef.current.length > 1) {
            setDrawMode(false);
          }
        }}
        className="w-full max-w-[520px] h-auto rounded-[2rem] border-2 border-[var(--border-cartoon)] shadow-md touch-none cursor-pointer"
      />

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => triggerCascade(0)}
          disabled={totalCount === 0}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-2xl text-xs font-bold cursor-pointer disabled:opacity-45"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Đẩy quân đầu tiên!</span>
        </button>

        <button
          type="button"
          onClick={resetStanding}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Dựng lại toàn bộ</span>
        </button>

        <span className="px-3.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-xs font-bold text-[var(--text-secondary)]">
          Đã đổ: <strong className="text-orange-500">{fallenCount}/{totalCount}</strong>
          {completed ? ' · Tuyệt vời!' : ''}
        </span>
      </div>

      <p className="text-xs text-[var(--text-muted)] text-center">
        {drawMode
          ? 'Kéo ngón tay trên bàn gỗ để tự xếp hàng Domino, sau đó thả tay ra và nhấn Đẩy quân đầu tiên.'
          : 'Chạm trực tiếp vào quân Domino bất kỳ hoặc nhấn nút để xem hiệu ứng đổ dây chuyền.'}
      </p>
    </div>
  );
};
