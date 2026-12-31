import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {CheckCircle2, Eye, Hash, RefreshCw, Shuffle} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {emitVictoryParticles} from '../../utils/particles';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type PuzzleThemeId = 'cat' | 'rocket' | 'cake' | 'forest';

interface PuzzleTheme {
  id: PuzzleThemeId;
  name: string;
  accent: string;
}

const PUZZLE_THEMES: PuzzleTheme[] = [
  {id: 'cat', name: 'Mèo Mochi Ngủ Trưa', accent: '#F472B6'},
  {id: 'rocket', name: 'Tên Lửa Vũ Trụ', accent: '#3B82F6'},
  {id: 'cake', name: 'Bánh Kem Dâu Tây', accent: '#FB7185'},
  {id: 'forest', name: 'Khu Rừng Đêm Trăng', accent: '#10B981'},
];

function drawArtworkToCanvas(canvas: HTMLCanvasElement, themeId: PuzzleThemeId) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const S = canvas.width;
  ctx.clearRect(0, 0, S, S);

  if (themeId === 'cat') {
    const bg = ctx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, '#FEF3C7');
    bg.addColorStop(1, '#FDE68A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Cửa sổ nắng
    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 6;
    ctx.fillRect(28, 28, 120, 120);
    ctx.strokeRect(28, 28, 120, 120);
    ctx.beginPath();
    ctx.moveTo(88, 28);
    ctx.lineTo(88, 148);
    ctx.moveTo(28, 88);
    ctx.lineTo(148, 88);
    ctx.stroke();

    // Đệm tròn pastel
    ctx.beginPath();
    ctx.ellipse(215, 310, 145, 68, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#F9A8D4';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#334155';
    ctx.stroke();

    // Thân mèo Mochi
    ctx.beginPath();
    ctx.ellipse(210, 260, 96, 72, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();

    // Tai mèo
    ctx.beginPath();
    ctx.moveTo(140, 200);
    ctx.lineTo(132, 136);
    ctx.lineTo(182, 174);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(280, 200);
    ctx.lineTo(288, 136);
    ctx.lineTo(238, 174);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đầu mèo
    ctx.beginPath();
    ctx.arc(210, 205, 62, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();

    // Mắt cười ngủ & má hồng
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(188, 202, 10, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(232, 202, 10, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = '#FDA4AF';
    ctx.beginPath();
    ctx.ellipse(174, 218, 11, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(246, 218, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cuộn len xanh
    ctx.beginPath();
    ctx.arc(332, 315, 36, 0, Math.PI * 2);
    ctx.fillStyle = '#60A5FA';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(332, 315, 22, 0.2, 2.5);
    ctx.stroke();
  } else if (themeId === 'rocket') {
    const bg = ctx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, '#1E1B4B');
    bg.addColorStop(1, '#312E81');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Ngôi sao lấp lánh
    const stars = [
      [55, 60, 7],
      [340, 70, 9],
      [90, 320, 8],
      [355, 260, 6],
      [290, 150, 5],
      [60, 190, 5],
    ];
    ctx.fillStyle = '#FDE047';
    stars.forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });

    // Hành tinh có vành đai
    ctx.beginPath();
    ctx.arc(92, 108, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#F472B6';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(92, 108, 62, 16, -0.3, 0, Math.PI * 2);
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Lửa phản lực
    ctx.beginPath();
    ctx.moveTo(185, 305);
    ctx.quadraticCurveTo(210, 395, 235, 305);
    ctx.fillStyle = '#FB923C';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(196, 305);
    ctx.quadraticCurveTo(210, 365, 224, 305);
    ctx.fillStyle = '#FDE047';
    ctx.fill();

    // Cánh tên lửa
    ctx.fillStyle = '#F43F5E';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(160, 235);
    ctx.lineTo(122, 305);
    ctx.lineTo(165, 290);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(260, 235);
    ctx.lineTo(298, 305);
    ctx.lineTo(255, 290);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thân tên lửa
    ctx.beginPath();
    ctx.moveTo(210, 68);
    ctx.quadraticCurveTo(275, 145, 256, 300);
    ctx.lineTo(164, 300);
    ctx.quadraticCurveTo(145, 145, 210, 68);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.stroke();

    // Mũi đỏ
    ctx.beginPath();
    ctx.moveTo(210, 68);
    ctx.quadraticCurveTo(240, 102, 246, 132);
    ctx.lineTo(174, 132);
    ctx.quadraticCurveTo(180, 102, 210, 68);
    ctx.fillStyle = '#EF4444';
    ctx.fill();
    ctx.stroke();

    // Cửa sổ tròn
    ctx.beginPath();
    ctx.arc(210, 192, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.stroke();
  } else if (themeId === 'cake') {
    const bg = ctx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, '#FDF2F8');
    bg.addColorStop(1, '#FCE7F3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Cờ dây lễ hội
    const flagColors = ['#F472B6', '#38BDF8', '#FBBF24', '#34D399', '#A78BFA'];
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(28 + i * 74, 24);
      ctx.lineTo(65 + i * 74, 72);
      ctx.lineTo(96 + i * 74, 24);
      ctx.closePath();
      ctx.fillStyle = flagColors[i];
      ctx.fill();
    }

    // Đĩa bánh
    ctx.beginPath();
    ctx.ellipse(210, 344, 148, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#334155';
    ctx.stroke();

    // Tầng bánh dưới
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.roundRect(92, 232, 236, 105, 18);
    ctx.fill();
    ctx.stroke();

    // Kem phủ chảy tầng dưới
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(92, 232, 236, 34, 16);
    ctx.fill();
    ctx.stroke();

    // Tầng bánh trên
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.roundRect(132, 146, 156, 86, 16);
    ctx.fill();
    ctx.stroke();

    // Dâu tây & nến
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(200, 92, 20, 54);
    ctx.strokeRect(200, 92, 20, 54);

    ctx.beginPath();
    ctx.ellipse(210, 74, 10, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FBBF24';
    ctx.fill();

    [152, 268].forEach((sx) => {
      ctx.beginPath();
      ctx.arc(sx, 140, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.stroke();
    });
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, '#0F172A');
    bg.addColorStop(1, '#1E3A5F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Trăng tròn sáng dịu
    ctx.beginPath();
    ctx.arc(318, 92, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#FEF08A';
    ctx.fill();

    // Đồi cỏ đêm
    ctx.beginPath();
    ctx.ellipse(210, 385, 250, 115, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#15803D';
    ctx.fill();

    // Cây thông
    const drawPine = (px: number, py: number, scale: number) => {
      ctx.fillStyle = '#065F46';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      for (let t = 0; t < 2; t++) {
        ctx.beginPath();
        ctx.moveTo(px, py - 95 * scale + t * 38 * scale);
        ctx.lineTo(px - 44 * scale, py - 20 * scale + t * 38 * scale);
        ctx.lineTo(px + 44 * scale, py - 20 * scale + t * 38 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    };
    drawPine(82, 295, 1.0);
    drawPine(342, 300, 0.9);

    // Lều cắm trại ấm áp
    ctx.beginPath();
    ctx.moveTo(210, 198);
    ctx.lineTo(126, 326);
    ctx.lineTo(294, 326);
    ctx.closePath();
    ctx.fillStyle = '#F59E0B';
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(210, 232);
    ctx.lineTo(176, 326);
    ctx.lineTo(244, 326);
    ctx.closePath();
    ctx.fillStyle = '#FEF3C7';
    ctx.fill();
    ctx.stroke();

    // Đom đóm
    ctx.fillStyle = '#FDE047';
    [
      [110, 145],
      [255, 140],
      [155, 98],
      [310, 200],
    ].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function createShuffledBoard(total: number): number[] {
  const arr = Array.from({length: total}, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Đảm bảo không trùng trạng thái đã giải sẵn
  if (arr.every((v, idx) => v === idx)) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export const PuzzlesGame: React.FC = () => {
  const [themeId, setThemeId] = useState<PuzzleThemeId>('cat');
  const [gridSize, setGridSize] = useState<3 | 4>(3);
  const [tiles, setTiles] = useState<number[]>(() => createShuffledBoard(9));
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [showNumbers, setShowNumbers] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [won, setWon] = useState(false);
  const [tileImages, setTileImages] = useState<string[]>([]);
  const [fullPreviewUrl, setFullPreviewUrl] = useState<string>('');

  const totalTiles = gridSize * gridSize;

  const generateSlicedTiles = useCallback(() => {
    const size = 420;
    const master = document.createElement('canvas');
    master.width = size;
    master.height = size;
    drawArtworkToCanvas(master, themeId);
    setFullPreviewUrl(master.toDataURL('image/png'));

    const cell = size / gridSize;
    const urls: string[] = [];
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const piece = document.createElement('canvas');
        piece.width = cell;
        piece.height = cell;
        const pCtx = piece.getContext('2d');
        if (pCtx) {
          pCtx.drawImage(master, c * cell, r * cell, cell, cell, 0, 0, cell, cell);
        }
        urls.push(piece.toDataURL('image/png'));
      }
    }
    setTileImages(urls);
  }, [themeId, gridSize]);

  useEffect(() => {
    generateSlicedTiles();
  }, [generateSlicedTiles]);

  const resetPuzzle = useCallback(
    (nextSize = gridSize) => {
      setTiles(createShuffledBoard(nextSize * nextSize));
      setSelectedIdx(null);
      setMoves(0);
      setWon(false);
    },
    [gridSize],
  );

  const swapTiles = (idxA: number, idxB: number) => {
    if (idxA === idxB || won) return;
    setTiles((prev) => {
      const next = [...prev];
      [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
      const landedCorrect = next[idxA] === idxA || next[idxB] === idxB;
      soundEngine.playPuzzleSnap(landedCorrect);
      soundEngine.vibrate(landedCorrect ? [10, 20, 12] : 8);
      reportGameProgress('puzzles', 1);

      if (next.every((val, i) => val === i)) {
        setWon(true);
        setTimeout(() => {
          soundEngine.playCelebrate();
          emitVictoryParticles();
          reportGameWin('puzzles', 1);
        }, 160);
      }
      return next;
    });
    setMoves((m) => m + 1);
    setSelectedIdx(null);
  };

  const handleTileClick = (slotIdx: number) => {
    if (won) return;
    if (selectedIdx === null) {
      setSelectedIdx(slotIdx);
      soundEngine.playToothClick();
    } else if (selectedIdx === slotIdx) {
      setSelectedIdx(null);
    } else {
      swapTiles(selectedIdx, slotIdx);
    }
  };

  const correctCount = useMemo(
    () => tiles.filter((val, idx) => val === idx).length,
    [tiles],
  );

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {PUZZLE_THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setThemeId(t.id);
              resetPuzzle(gridSize);
            }}
            className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold border transition cursor-pointer ${
              themeId === t.id
                ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs">
        <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1 border border-[var(--border-cartoon)]">
          {([3, 4] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => {
                setGridSize(sz);
                resetPuzzle(sz);
              }}
              className={`px-3 py-1 rounded-xl font-bold cursor-pointer ${
                gridSize === sz
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {sz}×{sz} ({sz * sz} mảnh)
            </button>
          ))}
        </div>

        <span className="px-3.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] font-bold text-[var(--text-secondary)]">
          Đúng vị trí: <strong className="text-emerald-600 dark:text-emerald-400">{correctCount}/{totalTiles}</strong> · Số lượt: {moves}
        </span>
      </div>

      <div className="relative w-full max-w-[390px] aspect-square rounded-3xl border-4 border-[var(--border-cartoon)] bg-[var(--bg-elevated)] p-2 shadow-md overflow-hidden">
        {showPreview && fullPreviewUrl ? (
          <img
            src={fullPreviewUrl}
            alt="Ảnh mẫu hoàn chỉnh"
            className="w-full h-full object-cover rounded-2xl"
          />
        ) : (
          <div
            style={{gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`}}
            className="grid gap-1.5 w-full h-full"
          >
            {tiles.map((pieceId, slotIdx) => {
              const isSelected = selectedIdx === slotIdx;
              const isCorrect = pieceId === slotIdx;
              const src = tileImages[pieceId];
              return (
                <button
                  key={slotIdx}
                  type="button"
                  draggable={!won}
                  onDragStart={() => setSelectedIdx(slotIdx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (selectedIdx !== null && selectedIdx !== slotIdx) {
                      swapTiles(selectedIdx, slotIdx);
                    }
                  }}
                  onClick={() => handleTileClick(slotIdx)}
                  className={`relative w-full h-full rounded-xl overflow-hidden border-2 transition-transform cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 scale-95 ring-4 ring-amber-300/60 z-10'
                      : isCorrect
                        ? 'border-emerald-400'
                        : 'border-slate-700/40 hover:scale-[0.98]'
                  }`}
                >
                  {src && (
                    <img
                      src={src}
                      alt={`Mảnh ghép ${pieceId + 1}`}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  )}
                  {showNumbers && !won && (
                    <span
                      className={`absolute top-1 left-1 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold leading-none ${
                        isCorrect
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-900/70 text-white'
                      }`}
                    >
                      {pieceId + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {won && (
          <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-emerald-600/95 text-white px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span className="text-xs font-bold">
                Hoàn thành tranh sau {moves} lượt ghép!
              </span>
            </div>
            <button
              type="button"
              onClick={() => resetPuzzle(gridSize)}
              className="px-3 py-1 rounded-xl bg-white text-emerald-700 text-xs font-extrabold cursor-pointer shrink-0"
            >
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => setShowPreview((p) => !p)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border cursor-pointer ${
            showPreview
              ? 'bg-[var(--accent-primary)] text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>{showPreview ? 'Quay lại ghép hình' : 'Xem ảnh mẫu'}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowNumbers((n) => !n)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-primary)] cursor-pointer"
        >
          <Hash className="w-4 h-4" />
          <span>{showNumbers ? 'Ẩn số thứ tự' : 'Hiện số thứ tự'}</span>
        </button>

        <button
          type="button"
          onClick={() => resetPuzzle(gridSize)}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer"
        >
          <Shuffle className="w-4 h-4" />
          <span>Xáo trộn lại</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTiles(Array.from({length: totalTiles}, (_, i) => i));
            setWon(true);
            soundEngine.playCelebrate();
            emitVictoryParticles();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-[var(--text-secondary)] cursor-pointer"
          title="Tự động xếp hoàn chỉnh"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Giải nhanh</span>
        </button>
      </div>

      <p className="text-xs text-[var(--text-muted)] text-center">
        Chạm lần lượt 2 mảnh (hoặc kéo thả mảnh này sang mảnh kia) để đổi vị trí cho nhau.
      </p>
    </div>
  );
};
