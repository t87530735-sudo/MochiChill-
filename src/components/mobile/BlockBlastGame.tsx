import React, {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw, Trophy, Sparkles, Volume2, VolumeX} from 'lucide-react';
import {REAL_TEXTURES} from '../../data/textures';
import {soundEngine} from '../../utils/soundEngine';
import {
  type BlockBlastCallout,
  playAllClearFanfare,
  playBlockBlastGameOverJingle,
  playComboChime,
  speakBlockBlastLine,
} from '../../utils/blockBlastAudio';

const BOARD_SIZE = 8;
const BEST_KEY = 'mochichill_mobile_block_blast_best';
const VOICE_KEY = 'mochichill_bb_voice';

interface BlockPiece {
  id: string;
  shape: number[][]; // 1 = filled, 0 = empty
  color: string;
  accent: string;
}

interface DragState {
  pieceIdx: number;
  x: number;
  y: number;
  isTouch: boolean;
  startX: number;
  startY: number;
  moved: boolean;
  tilt: number;
}

interface ShardParticle {
  id: number;
  xPct: number;
  yPct: number;
  color: string;
  accent: string;
  dx: number;
  dy: number;
  rot: number;
  size: number;
}

interface FloatingPopup {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
}

interface CalloutBanner {
  id: number;
  text: BlockBlastCallout;
  sub: string;
  gradientClass: string;
  isAllClear?: boolean;
}

const PIECE_PALETTES = [
  {color: '#E11D48', accent: '#FDA4AF'},
  {color: '#0284C7', accent: '#7DD3FC'},
  {color: '#D97706', accent: '#FDE68A'},
  {color: '#16A34A', accent: '#86EFAC'},
  {color: '#7C3AED', accent: '#C4B5FD'},
  {color: '#EA580C', accent: '#FDBA74'},
  {color: '#0D9488', accent: '#5EEAD4'},
];

const PIECE_SHAPES: number[][][] = [
  [[1]],
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [[1, 1, 1, 1, 1]],
  [[1], [1], [1], [1], [1]],
  [
    [1, 1],
    [1, 1],
  ],
  [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
  [
    [1, 0],
    [1, 1],
  ],
  [
    [0, 1],
    [1, 1],
  ],
  [
    [1, 1],
    [1, 0],
  ],
  [
    [1, 1],
    [0, 1],
  ],
  [
    [1, 0, 0],
    [1, 1, 1],
  ],
  [
    [0, 0, 1],
    [1, 1, 1],
  ],
  [
    [1, 1, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [1, 1, 1],
  ],
  [
    [1, 1, 0],
    [0, 1, 1],
  ],
  [
    [0, 1, 1],
    [1, 1, 0],
  ],
];

type CellValue = {color: string; accent: string} | null;

function createEmptyBoard(): CellValue[][] {
  return Array.from({length: BOARD_SIZE}, () => Array<CellValue>(BOARD_SIZE).fill(null));
}

function randomPiece(idx: number): BlockPiece {
  const shape = PIECE_SHAPES[Math.floor(Math.random() * PIECE_SHAPES.length)];
  const pal = PIECE_PALETTES[Math.floor(Math.random() * PIECE_PALETTES.length)];
  return {
    id: `p-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    shape,
    color: pal.color,
    accent: pal.accent,
  };
}

function generateTray(): Array<BlockPiece | null> {
  return [randomPiece(0), randomPiece(1), randomPiece(2)];
}

function canPlaceAt(board: CellValue[][], shape: number[][], row: number, col: number): boolean {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const tr = row + r;
      const tc = col + c;
      if (tr < 0 || tr >= BOARD_SIZE || tc < 0 || tc >= BOARD_SIZE) return false;
      if (board[tr][tc] !== null) return false;
    }
  }
  return true;
}

function hasAnyValidMove(board: CellValue[][], tray: Array<BlockPiece | null>): boolean {
  for (const piece of tray) {
    if (!piece) continue;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (canPlaceAt(board, piece.shape, r, c)) return true;
      }
    }
  }
  return false;
}

function getPreviewClearLines(
  board: CellValue[][],
  shape: number[][],
  anchorR: number,
  anchorC: number,
): {rows: Set<number>; cols: Set<number>} {
  const rows = new Set<number>();
  const cols = new Set<number>();
  if (!canPlaceAt(board, shape, anchorR, anchorC)) return {rows, cols};

  const sim = board.map((r) => r.map((v) => v !== null));
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) sim[anchorR + r][anchorC + c] = true;
    }
  }
  for (let r = 0; r < BOARD_SIZE; r++) {
    if (sim[r].every(Boolean)) rows.add(r);
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    if (sim.every((row) => row[c])) cols.add(c);
  }
  return {rows, cols};
}

export const BlockBlastGame: React.FC = () => {
  const [board, setBoard] = useState<CellValue[][]>(createEmptyBoard);
  const [tray, setTray] = useState<Array<BlockPiece | null>>(() => generateTray());
  const [selectedIdx, setSelectedIdx] = useState<number | null>(0);
  const [hoverCell, setHoverCell] = useState<{r: number; c: number} | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [cellPx, setCellPx] = useState(40);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });
  const [gameOver, setGameOver] = useState(false);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [clearingCells, setClearingCells] = useState<Set<string>>(new Set());
  const [placedKeys, setPlacedKeys] = useState<Set<string>>(new Set());
  const [particles, setParticles] = useState<ShardParticle[]>([]);
  const [floatingPopups, setFloatingPopups] = useState<FloatingPopup[]>([]);
  const [boardShake, setBoardShake] = useState(false);
  const [trayGen, setTrayGen] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(VOICE_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [calloutBanner, setCalloutBanner] = useState<CalloutBanner | null>(null);
  const [movesSinceClear, setMovesSinceClear] = useState(0);

  const boardGridRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const boardRef = useRef(board);
  const trayRef = useRef(tray);
  const scoreRef = useRef(score);
  const comboRef = useRef(combo);
  const gameOverRef = useRef(gameOver);
  const fxIdRef = useRef(1);
  const lastMoveXRef = useRef(0);
  const movesSinceClearRef = useRef(0);
  const voiceEnabledRef = useRef(voiceEnabled);
  const calloutTimerRef = useRef<number | null>(null);

  boardRef.current = board;
  trayRef.current = tray;
  scoreRef.current = score;
  comboRef.current = combo;
  gameOverRef.current = gameOver;
  dragRef.current = drag;
  voiceEnabledRef.current = voiceEnabled;

  useEffect(() => {
    return () => {
      if (calloutTimerRef.current !== null) {
        window.clearTimeout(calloutTimerRef.current);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleVoice = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(VOICE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const saveBest = useCallback((nextScore: number) => {
    setBest((prev) => {
      if (nextScore > prev) {
        try {
          localStorage.setItem(BEST_KEY, String(nextScore));
        } catch {
          // ignore
        }
        return nextScore;
      }
      return prev;
    });
  }, []);

  // Measure live board cell size so the floating dragged piece matches the grid 1:1
  useEffect(() => {
    const updateSize = () => {
      const el = boardGridRef.current;
      if (!el) return;
      const firstCell = el.firstElementChild as HTMLElement | null;
      if (firstCell) {
        setCellPx(firstCell.getBoundingClientRect().width || 40);
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Auto-select first available piece
  useEffect(() => {
    if (selectedIdx === null || !tray[selectedIdx]) {
      const next = tray.findIndex(Boolean);
      setSelectedIdx(next === -1 ? null : next);
    }
  }, [tray, selectedIdx]);

  const placePieceAt = useCallback(
    (pieceIdx: number, anchorR: number, anchorC: number): boolean => {
      if (gameOverRef.current) return false;
      const curTray = trayRef.current;
      const curBoard = boardRef.current;
      const piece = curTray[pieceIdx];
      if (!piece) return false;
      if (!canPlaceAt(curBoard, piece.shape, anchorR, anchorC)) {
        return false;
      }

      let filledBefore = 0;
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (curBoard[r][c] !== null) filledBefore += 1;
        }
      }

      const nextBoard = curBoard.map((row) => [...row]);
      const newlyPlaced = new Set<string>();
      let placedCount = 0;
      for (let r = 0; r < piece.shape.length; r++) {
        for (let c = 0; c < piece.shape[r].length; c++) {
          if (!piece.shape[r][c]) continue;
          nextBoard[anchorR + r][anchorC + c] = {color: piece.color, accent: piece.accent};
          newlyPlaced.add(`${anchorR + r}-${anchorC + c}`);
          placedCount += 1;
        }
      }

      setPlacedKeys(newlyPlaced);
      window.setTimeout(() => {
        setPlacedKeys((prev) => {
          const next = new Set(prev);
          newlyPlaced.forEach((k) => next.delete(k));
          return next;
        });
      }, 240);

      const fullRows: number[] = [];
      const fullCols: number[] = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        if (nextBoard[r].every((cell) => cell !== null)) fullRows.push(r);
      }
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (nextBoard.every((row) => row[c] !== null)) fullCols.push(c);
      }

      const linesCleared = fullRows.length + fullCols.length;
      const clearedKeys = new Set<string>();
      const newShards: ShardParticle[] = [];
      let sumR = 0;
      let sumC = 0;
      let clearCount = 0;

      const emitCellShards = (r: number, c: number, cell: CellValue) => {
        if (!cell) return;
        const xPct = ((c + 0.5) / BOARD_SIZE) * 100;
        const yPct = ((r + 0.5) / BOARD_SIZE) * 100;
        sumR += r + 0.5;
        sumC += c + 0.5;
        clearCount += 1;
        for (let s = 0; s < 3; s++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 22 + Math.random() * 48;
          newShards.push({
            id: fxIdRef.current++,
            xPct,
            yPct,
            color: cell.color,
            accent: cell.accent,
            dx: Math.cos(angle) * speed,
            dy: Math.sin(angle) * speed - 22,
            rot: (Math.random() - 0.5) * 420,
            size: 5 + Math.random() * 6,
          });
        }
      };

      for (const r of fullRows) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const key = `${r}-${c}`;
          if (!clearedKeys.has(key)) {
            emitCellShards(r, c, nextBoard[r][c]);
            clearedKeys.add(key);
          }
          nextBoard[r][c] = null;
        }
      }
      for (const c of fullCols) {
        for (let r = 0; r < BOARD_SIZE; r++) {
          const key = `${r}-${c}`;
          if (!clearedKeys.has(key)) {
            emitCellShards(r, c, nextBoard[r][c]);
            clearedKeys.add(key);
          }
          nextBoard[r][c] = null;
        }
      }

      const remainingAfter = nextBoard.reduce(
        (acc, row) => acc + row.filter((cell) => cell !== null).length,
        0,
      );
      const isAllClear = linesCleared > 0 && remainingAfter === 0;

      // Combo persists as long as clears happen within 3 placements without clearing
      let nextCombo = 0;
      let nextMovesSinceClear = movesSinceClearRef.current;
      if (linesCleared > 0) {
        if (comboRef.current > 0 && movesSinceClearRef.current <= 3) {
          nextCombo = comboRef.current + 1;
        } else {
          nextCombo = 1;
        }
        nextMovesSinceClear = 0;
      } else {
        nextMovesSinceClear = movesSinceClearRef.current + 1;
        nextCombo = nextMovesSinceClear > 3 ? 0 : comboRef.current;
      }
      movesSinceClearRef.current = nextMovesSinceClear;
      setMovesSinceClear(nextMovesSinceClear);

      let nextTray = curTray.map((p, idx) => (idx === pieceIdx ? null : p));
      const trayClearedNow = nextTray.every((p) => p === null);
      if (trayClearedNow) {
        nextTray = generateTray();
        setTrayGen((g) => g + 1);
      }

      const allClearBonus = isAllClear ? 1000 : 0;
      const lineBonus = linesCleared > 0 ? linesCleared * 120 * Math.max(1, nextCombo) : 0;
      const nextScore = scoreRef.current + placedCount * 10 + lineBonus + allClearBonus;

      if (linesCleared > 0) {
        // Rising pitch combo chime on every clear
        playComboChime(nextCombo, linesCleared);
        if (isAllClear) {
          playAllClearFanfare();
        }

        // Determine authentic Block Blast voice callout
        let callout: BlockBlastCallout | null = null;
        let calloutSub = '';
        let gradientClass = 'from-sky-200 via-white to-cyan-300';

        if (isAllClear) {
          callout = 'ALL CLEAR!';
          calloutSub = `DỌN SẠCH BÀN · +${allClearBonus}đ`;
          gradientClass = 'from-amber-200 via-yellow-300 to-orange-400';
        } else if (
          nextCombo >= 10 ||
          (filledBefore >= 48 && linesCleared >= 2) ||
          (remainingAfter <= 4 && linesCleared >= 2)
        ) {
          callout = 'Unbelievable!';
          calloutSub = nextCombo >= 10 ? `COMBO x${nextCombo}` : 'LẬT KÈO CỰC ĐỈNH';
          gradientClass = 'from-fuchsia-200 via-rose-300 to-amber-300';
        } else if (linesCleared >= 5 || nextCombo >= 7) {
          callout = 'Amazing!';
          calloutSub = linesCleared >= 5 ? `PHÁ ${linesCleared} HÀNG/CỘT` : `COMBO x${nextCombo}`;
          gradientClass = 'from-yellow-200 via-amber-300 to-rose-400';
        } else if (linesCleared === 4 || nextCombo >= 5) {
          callout = trayClearedNow && nextCombo >= 6 ? 'Perfect!' : 'Excellent!';
          calloutSub = linesCleared === 4 ? 'SIÊU PHÁ 4 HÀNG/CỘT' : `COMBO x${nextCombo}`;
          gradientClass = 'from-emerald-200 via-teal-200 to-cyan-300';
        } else if (linesCleared === 3 || nextCombo >= 3) {
          callout = trayClearedNow && nextCombo >= 4 ? 'Awesome!' : 'Great!';
          calloutSub = linesCleared === 3 ? 'PHÁ 3 HÀNG/CỘT' : `COMBO x${nextCombo}`;
          gradientClass = 'from-lime-200 via-emerald-200 to-teal-300';
        } else if (linesCleared === 2 || nextCombo === 2) {
          callout = 'Good!';
          calloutSub = linesCleared === 2 ? 'PHÁ 2 HÀNG/CỘT' : `COMBO x${nextCombo}`;
          gradientClass = 'from-sky-200 via-cyan-100 to-blue-300';
        }

        if (callout) {
          speakBlockBlastLine(callout, voiceEnabledRef.current);
          const bannerId = fxIdRef.current++;
          setCalloutBanner({
            id: bannerId,
            text: callout,
            sub: calloutSub,
            gradientClass,
            isAllClear,
          });
          if (calloutTimerRef.current !== null) {
            window.clearTimeout(calloutTimerRef.current);
          }
          calloutTimerRef.current = window.setTimeout(() => {
            setCalloutBanner((prev) => (prev?.id === bannerId ? null : prev));
          }, isAllClear ? 1650 : 1150);
        }

        setClearingCells(clearedKeys);
        setBoardShake(true);
        window.setTimeout(() => setBoardShake(false), isAllClear ? 480 : 300);

        const shardIds = new Set(newShards.map((s) => s.id));
        setParticles((prev) => [...prev, ...newShards]);
        window.setTimeout(() => {
          setParticles((prev) => prev.filter((p) => !shardIds.has(p.id)));
        }, 680);

        if (clearCount > 0) {
          const popupId = fxIdRef.current++;
          const popupText = isAllClear
            ? `ALL CLEAR +${lineBonus + allClearBonus}`
            : nextCombo > 1
              ? `x${nextCombo} +${lineBonus}`
              : `+${lineBonus}`;
          setFloatingPopups((prev) => [
            ...prev,
            {
              id: popupId,
              xPct: (sumC / clearCount / BOARD_SIZE) * 100,
              yPct: (sumR / clearCount / BOARD_SIZE) * 100,
              text: popupText,
            },
          ]);
          window.setTimeout(() => {
            setFloatingPopups((prev) => prev.filter((p) => p.id !== popupId));
          }, 920);
        }

        setFlashMsg(
          isAllClear
            ? `ALL CLEAR! Dọn sạch bàn +${lineBonus + allClearBonus}đ`
            : nextCombo > 1
              ? `COMBO x${nextCombo}! +${lineBonus}đ`
              : `Phá ${linesCleared} hàng/cột! +${lineBonus}đ`,
        );
        window.setTimeout(() => {
          setClearingCells(new Set());
          setFlashMsg(null);
        }, isAllClear ? 1200 : 720);
      } else {
        soundEngine.playWoodenFish();
      }

      setBoard(nextBoard);
      setTray(nextTray);
      setScore(nextScore);
      setCombo(nextCombo);
      saveBest(nextScore);
      setHoverCell(null);

      if (!hasAnyValidMove(nextBoard, nextTray)) {
        setGameOver(true);
        // Gentle ~3-second descending chime jingle with NO voice on Game Over
        playBlockBlastGameOverJingle();
      }
      return true;
    },
    [saveBest],
  );

  // Convert pointer screen coords to snapped top-left anchor cell on the 8x8 board
  const pointerToAnchorCell = useCallback(
    (clientX: number, clientY: number, isTouch: boolean, piece: BlockPiece): {r: number; c: number} | null => {
      const el = boardGridRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const firstCell = el.firstElementChild as HTMLElement | null;
      const styles = window.getComputedStyle(el);
      const padLeft = parseFloat(styles.paddingLeft) || 0;
      const padTop = parseFloat(styles.paddingTop) || 0;
      const gap = parseFloat(styles.columnGap || styles.gap) || 4;
      const cw = firstCell ? firstCell.getBoundingClientRect().width : (rect.width - padLeft * 2 - gap * 7) / 8;
      const pitch = cw + gap;

      // Offset upward on touch screens so thumb doesn't cover the piece
      const visualCenterY = clientY + (isTouch ? -64 : -6);
      const visualCenterX = clientX;

      const rows = piece.shape.length;
      const cols = piece.shape[0].length;
      const pieceW = cols * pitch - gap;
      const pieceH = rows * pitch - gap;

      const topLeftX = visualCenterX - pieceW / 2;
      const topLeftY = visualCenterY - pieceH / 2;

      const c = Math.round((topLeftX - (rect.left + padLeft)) / pitch);
      const r = Math.round((topLeftY - (rect.top + padTop)) / pitch);

      // Generous tolerance: return null only when clearly off the board
      if (r < -rows || r >= BOARD_SIZE + 1 || c < -cols || c >= BOARD_SIZE + 1) {
        return null;
      }
      return {
        r: Math.max(0, Math.min(BOARD_SIZE - rows, r)),
        c: Math.max(0, Math.min(BOARD_SIZE - cols, c)),
      };
    },
    [],
  );

  // Global drag tracking listeners (works for both mouse & touch pointers)
  useEffect(() => {
    if (!drag) return;

    const onMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const vx = e.clientX - lastMoveXRef.current;
      lastMoveXRef.current = e.clientX;
      const targetTilt = Math.max(-9, Math.min(9, vx * 0.45));
      const smoothTilt = cur.tilt * 0.65 + targetTilt * 0.35;
      const moved =
        cur.moved || Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY) > 6;
      const nextDrag: DragState = {
        ...cur,
        x: e.clientX,
        y: e.clientY,
        moved,
        tilt: smoothTilt,
      };
      setDrag(nextDrag);

      const piece = trayRef.current[cur.pieceIdx];
      if (piece) {
        const cell = pointerToAnchorCell(e.clientX, e.clientY, cur.isTouch, piece);
        setHoverCell(cell);
      }
    };

    const onUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const piece = trayRef.current[cur.pieceIdx];
      if (piece && cur.moved) {
        const cell = pointerToAnchorCell(e.clientX, e.clientY, cur.isTouch, piece);
        if (cell) {
          const placed = placePieceAt(cur.pieceIdx, cell.r, cell.c);
          if (!placed) {
            soundEngine.playUiTap(0.7);
          }
        }
      }
      setDrag(null);
      setHoverCell(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [Boolean(drag), placePieceAt, pointerToAnchorCell]);

  const handlePiecePointerDown = (e: React.PointerEvent, idx: number) => {
    if (gameOver || !tray[idx]) return;
    e.preventDefault();
    soundEngine.playUiTap(1.12);
    setSelectedIdx(idx);
    const isTouch = e.pointerType === 'touch';
    lastMoveXRef.current = e.clientX;
    const nextDrag: DragState = {
      pieceIdx: idx,
      x: e.clientX,
      y: e.clientY,
      isTouch,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      tilt: 0,
    };
    setDrag(nextDrag);

    const firstCell = boardGridRef.current?.firstElementChild as HTMLElement | null;
    if (firstCell) {
      setCellPx(firstCell.getBoundingClientRect().width || 40);
    }
  };

  const resetGame = () => {
    soundEngine.playUiTap(1.1);
    if (calloutTimerRef.current !== null) {
      window.clearTimeout(calloutTimerRef.current);
      calloutTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    movesSinceClearRef.current = 0;
    setMovesSinceClear(0);
    setBoard(createEmptyBoard());
    setTray(generateTray());
    setTrayGen((g) => g + 1);
    setSelectedIdx(0);
    setHoverCell(null);
    setDrag(null);
    setScore(0);
    setCombo(0);
    setGameOver(false);
    setFlashMsg(null);
    setCalloutBanner(null);
    setClearingCells(new Set());
    setPlacedKeys(new Set());
    setParticles([]);
    setFloatingPopups([]);
    setBoardShake(false);
  };

  const activePieceIdx = drag ? drag.pieceIdx : selectedIdx;
  const activePiece = activePieceIdx !== null ? tray[activePieceIdx] : null;
  const draggedPiece = drag ? tray[drag.pieceIdx] : null;

  const previewSet = new Set<string>();
  let previewValid = false;
  let willClear = {rows: new Set<number>(), cols: new Set<number>()};
  if (activePiece && hoverCell && !gameOver) {
    previewValid = canPlaceAt(board, activePiece.shape, hoverCell.r, hoverCell.c);
    if (previewValid) {
      willClear = getPreviewClearLines(board, activePiece.shape, hoverCell.r, hoverCell.c);
    }
    for (let r = 0; r < activePiece.shape.length; r++) {
      for (let c = 0; c < activePiece.shape[r].length; c++) {
        if (activePiece.shape[r][c]) {
          previewSet.add(`${hoverCell.r + r}-${hoverCell.c + c}`);
        }
      }
    }
  }

  const floatGap = 5;
  const floatCell = Math.max(30, Math.min(44, cellPx));

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      {/* Header score bar */}
      <div className="w-full max-w-[440px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Điểm</p>
            <p className="text-lg font-extrabold font-display tabular-nums text-[var(--text-primary)] leading-none mt-0.5">
              {score}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Kỷ lục</p>
              <p className="text-lg font-extrabold font-display tabular-nums text-amber-800 dark:text-amber-200 leading-none mt-0.5">
                {best}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleVoice}
            aria-label={voiceEnabled ? 'Tắt giọng đọc Block Blast' : 'Bật giọng đọc Block Blast'}
            title={voiceEnabled ? 'Giọng đọc: Bật' : 'Giọng đọc: Tắt'}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-2 text-xs font-bold cursor-pointer transition ${
              voiceEnabled
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-muted)]'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={resetGame}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Chơi lại</span>
          </button>
        </div>
      </div>

      {/* Flash Combo banner & 3-move combo grace indicator */}
      <div className="h-6 flex items-center justify-center gap-2">
        {flashMsg ? (
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-300 animate-bounce">
            <Sparkles className="w-3.5 h-3.5" />
            {flashMsg}
          </span>
        ) : combo > 0 ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-300">
            <span>Combo x{combo}</span>
            <span className="inline-flex items-center gap-0.5" title="Số lượt còn giữ combo">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    i < Math.max(0, 3 - movesSinceClear)
                      ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]'
                      : 'bg-[var(--border-cartoon)]'
                  }`}
                />
              ))}
            </span>
          </span>
        ) : (
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Kéo thả khối từ khay dưới lên bàn 8×8 để xếp &amp; ăn combo!
          </span>
        )}
      </div>

      {/* Realistic Walnut 8x8 Board */}
      <div
        className={`relative p-3 sm:p-4 rounded-3xl shadow-[0_18px_40px_rgba(15,23,42,0.32)] border-4 border-[#5A3A21] touch-none ${
          boardShake ? 'animate-bb-shake' : ''
        }`}
        style={{
          backgroundImage: `url(${REAL_TEXTURES.walnutWood})`,
          backgroundSize: 'cover',
        }}
      >
        <div
          ref={boardGridRef}
          className="relative grid grid-cols-8 gap-1 sm:gap-1.5 bg-[#2A190D]/80 p-1.5 sm:p-2 rounded-2xl shadow-inner"
          onMouseLeave={() => {
            if (!drag) setHoverCell(null);
          }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const key = `${r}-${c}`;
              const isPreview = previewSet.has(key);
              const isClearing = clearingCells.has(key);
              const isJustPlaced = placedKeys.has(key);
              const isWillClear = willClear.rows.has(r) || willClear.cols.has(c);

              let style: React.CSSProperties | undefined;
              if (cell && isWillClear && activePiece) {
                style = {
                  background: `linear-gradient(145deg, #FEF08A 0%, ${activePiece.color} 90%)`,
                  boxShadow:
                    'inset 0 2px 4px rgba(255,255,255,0.85), 0 0 12px rgba(250,204,21,0.75)',
                };
              } else if (cell) {
                style = {
                  background: `linear-gradient(145deg, ${cell.accent} 0%, ${cell.color} 55%, ${cell.color} 100%)`,
                  boxShadow:
                    'inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -2px 4px rgba(0,0,0,0.28), 0 2px 4px rgba(0,0,0,0.35)',
                };
              } else if (isPreview && activePiece) {
                style = {
                  background: previewValid
                    ? `linear-gradient(145deg, ${activePiece.accent}CC 0%, ${activePiece.color}CC 100%)`
                    : 'rgba(239,68,68,0.42)',
                  boxShadow: previewValid
                    ? 'inset 0 0 0 2px rgba(255,255,255,0.7), 0 0 8px rgba(255,255,255,0.35)'
                    : 'inset 0 0 0 2px rgba(248,113,113,0.7)',
                };
              } else if (isWillClear) {
                style = {
                  backgroundColor: 'rgba(250,204,21,0.32)',
                  boxShadow: 'inset 0 0 0 1px rgba(253,224,71,0.7)',
                };
              }

              return (
                <button
                  key={key}
                  type="button"
                  onMouseEnter={() => {
                    if (!drag) setHoverCell({r, c});
                  }}
                  onClick={() => {
                    if (drag || selectedIdx === null) return;
                    const ok = placePieceAt(selectedIdx, r, c);
                    if (!ok) soundEngine.playUiTap(0.7);
                  }}
                  aria-label={`Ô ${r + 1}, ${c + 1}`}
                  style={style}
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg transition-all duration-100 cursor-pointer ${
                    cell
                      ? isWillClear
                        ? 'border border-yellow-200 scale-[1.03]'
                        : `border border-white/30 ${isJustPlaced ? 'animate-bb-pop' : ''}`
                      : isClearing
                        ? 'bg-amber-200/90 scale-75'
                        : 'bg-[#F5EFE6]/12 hover:bg-[#F5EFE6]/22 border border-white/5'
                  }`}
                />
              );
            }),
          )}

          {/* Shattered debris particles emitted from cleared lines */}
          <div className="absolute inset-0 pointer-events-none overflow-visible">
            {particles.map((p) => (
              <span
                key={p.id}
                className="absolute rounded-[3px] animate-bb-shard border border-white/50 shadow-sm"
                style={
                  {
                    left: `${p.xPct}%`,
                    top: `${p.yPct}%`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    background: `linear-gradient(135deg, ${p.accent}, ${p.color})`,
                    '--dx': `${p.dx}px`,
                    '--dy': `${p.dy}px`,
                    '--rot': `${p.rot}deg`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* Floating score burst popups */}
          <div className="absolute inset-0 pointer-events-none overflow-visible">
            {floatingPopups.map((pop) => (
              <span
                key={pop.id}
                style={{left: `${pop.xPct}%`, top: `${pop.yPct}%`}}
                className="absolute animate-bb-float-up font-display font-extrabold text-base sm:text-lg text-yellow-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)] whitespace-nowrap"
              >
                {pop.text}
              </span>
            ))}
          </div>
          {/* Center-board dramatic voice callout banner (Good/Great/Excellent/Amazing/Unbelievable/All Clear) */}
          {calloutBanner && (
            <div
              key={calloutBanner.id}
              className="absolute inset-0 z-20 pointer-events-none flex flex-col items-center justify-center text-center px-3"
            >
              <div
                className={`animate-bb-pop rounded-3xl px-5 py-2.5 ${
                  calloutBanner.isAllClear
                    ? 'bg-gradient-to-br from-amber-500/85 via-orange-500/85 to-rose-500/85 ring-2 ring-yellow-200 shadow-[0_0_40px_rgba(251,191,36,0.85)]'
                    : 'bg-slate-950/55 backdrop-blur-[2px] shadow-2xl'
                }`}
              >
                <p
                  className={`font-display font-black tracking-tight leading-none bg-gradient-to-b ${calloutBanner.gradientClass} bg-clip-text text-transparent drop-shadow-[0_3px_10px_rgba(0,0,0,0.65)] ${
                    calloutBanner.isAllClear ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                  }`}
                >
                  {calloutBanner.text}
                </p>
                {calloutBanner.sub && (
                  <p className="mt-1 text-[11px] font-extrabold tracking-widest uppercase text-white/95 drop-shadow">
                    {calloutBanner.sub}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {gameOver && (
          <div className="absolute inset-0 rounded-3xl bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-xl font-extrabold font-display text-white">Hết nước đi!</p>
            <p className="text-sm font-semibold text-amber-300 tabular-nums">
              Điểm đạt được: {score} · Kỷ lục: {best}
            </p>
            <button
              type="button"
              onClick={resetGame}
              className="cartoon-btn-primary rounded-full px-6 py-2.5 text-sm font-bold cursor-pointer"
            >
              Chơi ván mới
            </button>
          </div>
        )}
      </div>

      {/* 3-piece draggable tray */}
      <div key={trayGen} className="w-full max-w-[440px] grid grid-cols-3 gap-2.5">
        {tray.map((piece, idx) => {
          const isBeingDragged = drag?.pieceIdx === idx && drag.moved;
          const isSelected = !drag && selectedIdx === idx && piece !== null;
          return (
            <div
              key={piece?.id ?? `empty-${idx}`}
              role="button"
              tabIndex={piece && !gameOver ? 0 : -1}
              aria-label={piece ? `Kéo khối số ${idx + 1}` : 'Ô trống'}
              style={{animationDelay: `${idx * 65}ms`}}
              onPointerDown={(e) => handlePiecePointerDown(e, idx)}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && piece && !gameOver) {
                  e.preventDefault();
                  setSelectedIdx(idx);
                }
              }}
              className={`min-h-[104px] rounded-2xl p-2 flex items-center justify-center border-2 transition touch-none ${
                piece ? 'animate-bb-tray-in' : ''
              } ${
                !piece || gameOver
                  ? 'opacity-40 cursor-default bg-[var(--bg-elevated)] border-[var(--border-cartoon)]'
                  : isBeingDragged
                    ? 'bg-[var(--bg-elevated)]/60 border-dashed border-[var(--accent-primary)]/60 cursor-grabbing'
                    : isSelected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] shadow-md -translate-y-0.5 cursor-grab'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] hover:border-[var(--accent-primary)]/40 cursor-grab'
              }`}
            >
              {piece ? (
                <div
                  className={`grid gap-1 transition-opacity ${isBeingDragged ? 'opacity-20' : 'opacity-100'}`}
                  style={{gridTemplateColumns: `repeat(${piece.shape[0].length}, 15px)`}}
                >
                  {piece.shape.map((row, r) =>
                    row.map((val, c) => (
                      <div
                        key={`${r}-${c}`}
                        style={
                          val
                            ? {
                                background: `linear-gradient(145deg, ${piece.accent}, ${piece.color})`,
                                boxShadow:
                                  'inset 0 1px 2px rgba(255,255,255,0.6), 0 1px 2px rgba(0,0,0,0.2)',
                              }
                            : undefined
                        }
                        className={`w-[15px] h-[15px] rounded-[4px] ${val ? 'border border-white/40' : ''}`}
                      />
                    )),
                  )}
                </div>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)]">Đã đặt</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Floating dragged piece ghost following finger or cursor with lifelike weight tilt */}
      {drag && draggedPiece && drag.moved && (
        <div
          aria-hidden="true"
          className="fixed z-[100] pointer-events-none"
          style={{
            left: drag.x,
            top: drag.y + (drag.isTouch ? -64 : -6),
            transform: `translate(-50%, -50%) scale(1.04) rotate(${drag.tilt.toFixed(1)}deg)`,
            filter: 'drop-shadow(0 18px 24px rgba(15,23,42,0.48))',
            transition: 'transform 60ms linear',
          }}
        >
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${draggedPiece.shape[0].length}, ${floatCell}px)`,
              gap: `${floatGap}px`,
            }}
          >
            {draggedPiece.shape.map((row, r) =>
              row.map((val, c) => (
                <div
                  key={`${r}-${c}`}
                  style={{
                    width: `${floatCell}px`,
                    height: `${floatCell}px`,
                    ...(val
                      ? {
                          background: `linear-gradient(145deg, ${draggedPiece.accent} 0%, ${draggedPiece.color} 58%, ${draggedPiece.color} 100%)`,
                          boxShadow:
                            'inset 0 2px 4px rgba(255,255,255,0.65), inset 0 -2px 4px rgba(0,0,0,0.28)',
                        }
                      : {}),
                  }}
                  className={`rounded-lg ${val ? 'border border-white/50' : ''}`}
                />
              )),
            )}
          </div>
        </div>
      )}
    </div>
  );
};
