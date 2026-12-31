import crypto from 'crypto';
import type {
  ArenaMapChoice,
  BoardPiece,
  CaroState,
  ChessBoardState,
  ChessVariant,
  LudoState,
  OnlineGameType,
  OnlineRoomState,
  OnlineRoomSummary,
  RoomSlot,
  RoomVisibility,
  VoxelCraftMode,
  WerewolfVariant,
  WordChainState,
  XiangqiBoardState,
} from './src/types/hub.ts';
import {
  createInitialLudo,
  createInitialTruthOrDare,
  createInitialUno,
  toPublicTruthOrDareState,
  toPublicUnoState,
} from './partyRoomEngine.ts';
import type {InternalTruthOrDareState, InternalUnoState} from './partyRoomEngine.ts';
import {
  createInitialSnakeArena,
  toPublicSnakeArenaState,
} from './snakeWormEngine.ts';
import type {InternalSnakeArenaState} from './snakeWormEngine.ts';
import {
  createInitialPaperIo,
  toPublicPaperIoState,
} from './paperIoEngine.ts';
import type {InternalPaperIoState} from './paperIoEngine.ts';
import {
  createInitialBlockyRace,
  toPublicBlockyRaceState,
} from './blockyRaceEngine.ts';
import type {InternalBlockyRaceState} from './blockyRaceEngine.ts';
import {
  createInitialWerewolf,
  toPublicWerewolfState,
} from './werewolfEngine.ts';
import type {InternalWerewolfState} from './werewolfEngine.ts';
import {
  createInitialExplodingKittens,
  toPublicExplodingKittensState,
} from './explodingKittensEngine.ts';
import type {InternalExplodingKittensState} from './explodingKittensEngine.ts';
import {
  createInitialVoxelCraft,
  toPublicVoxelCraftState,
} from './voxelCraftEngine.ts';
import type {InternalVoxelCraftState} from './voxelCraftEngine.ts';

export const VALID_ONLINE_GAMES: readonly OnlineGameType[] = [
  'voxel-craft',
  'cozy-farm',
  'chess',
  'xiangqi',
  'caro',
  'word-chain',
  'ludo',
  'uno',
  'truth-or-dare',
  'snake-vs-worm',
  'paper-io',
  'blocky-race',
  'werewolf',
  'exploding-kittens',
];

export function isArenaGame(gameType: OnlineGameType): boolean {
  return gameType === 'snake-vs-worm' || gameType === 'paper-io' || gameType === 'blocky-race';
}

export function getMaxPlayersForGame(gameType: OnlineGameType): number {
  if (gameType === 'werewolf' || gameType === 'exploding-kittens') {
    return 10;
  }
  if (gameType === 'voxel-craft') {
    return 8;
  }
  if (
    gameType === 'ludo' ||
    gameType === 'uno' ||
    gameType === 'truth-or-dare' ||
    gameType === 'snake-vs-worm' ||
    gameType === 'paper-io' ||
    gameType === 'blocky-race'
  ) {
    return 4;
  }
  return 2;
}

export function isPartyGame(gameType: OnlineGameType): boolean {
  return getMaxPlayersForGame(gameType) >= 4;
}

export interface InternalRoomPlayer {
  slot: RoomSlot;
  nickname: string;
  ipKey: string;
  tokenHash: string;
  connected: boolean;
  isBot?: boolean;
  skinId?: string;
  effectId?: string;
}

export interface InternalOnlineRoom {
  code: string;
  name: string;
  gameType: OnlineGameType;
  visibility: RoomVisibility;
  passwordSalt: string | null;
  passwordHash: string | null;
  maxPlayers: number;
  hostSlot: RoomSlot;
  status: 'waiting' | 'playing' | 'finished';
  players: Array<InternalRoomPlayer | null>;
  turn: RoomSlot;
  winner: RoomSlot | 'draw' | null;
  winReason: string | null;
  rematchVotes: RoomSlot[];
  chessVariant?: ChessVariant;
  arenaMapChoice?: ArenaMapChoice;
  werewolfVariant?: WerewolfVariant;
  werewolfRandomEvents?: boolean;
  voxelMode?: VoxelCraftMode;
  caro?: CaroState;
  chess?: ChessBoardState;
  xiangqi?: XiangqiBoardState;
  wordChain?: WordChainState;
  ludo?: LudoState;
  uno?: InternalUnoState;
  truthOrDare?: InternalTruthOrDareState;
  snakeArena?: InternalSnakeArenaState;
  paperIo?: InternalPaperIoState;
  blockyRace?: InternalBlockyRaceState;
  werewolf?: InternalWerewolfState;
  explodingKittens?: InternalExplodingKittensState;
  voxelCraft?: InternalVoxelCraftState;
  createdAt: string;
  updatedAt: string;
}

export const WORD_CHAIN_TURN_MS = 25000;

export function hashRoomPassword(password: string): {salt: string; hash: string} {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return {salt, hash};
}

export function verifyRoomPassword(
  password: string,
  salt: string | null,
  expectedHash: string | null,
): boolean {
  if (!salt || !expectedHash) return true;
  if (!password) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHash, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

export function createPlayerToken(secret: string, roomCode: string, slot: RoomSlot): string {
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = Buffer.from(JSON.stringify({code: roomCode, slot, n: nonce})).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function verifyPlayerToken(
  secret: string,
  token: string,
): {valid: boolean; code?: string; slot?: RoomSlot} {
  if (!token || typeof token !== 'string') return {valid: false};
  const parts = token.split('.');
  if (parts.length !== 2) return {valid: false};
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return {valid: false};
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      code?: string;
      slot?: number;
    };
    if (
      typeof parsed.code === 'string' &&
      typeof parsed.slot === 'number' &&
      Number.isInteger(parsed.slot) &&
      parsed.slot >= 0 &&
      parsed.slot < 10
    ) {
      return {valid: true, code: parsed.code, slot: parsed.slot};
    }
    return {valid: false};
  } catch {
    return {valid: false};
  }
}

export function generateRoomCode(existing: Set<string>): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 40; i++) {
    let suffix = '';
    for (let j = 0; j < 4; j++) {
      suffix += chars[crypto.randomInt(0, chars.length)];
    }
    const code = `RM-${suffix}`;
    if (!existing.has(code)) return code;
  }
  return `RM-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

export function createInitialCaro(): CaroState {
  return {
    board: Array.from({length: 15}, () => Array<0 | 1 | -1>(15).fill(0)),
    lastMove: null,
    winLine: [],
  };
}

export const VALID_CHESS_VARIANTS: readonly ChessVariant[] = [
  'standard',
  'chess960',
  'king-of-the-hill',
  'three-check',
  'atomic',
  'horde',
  'antichess',
];

function generateChess960BackRank(): string[] {
  const rank = Array<string>(8).fill('');
  // 1. Bishops on opposite colors
  const lightSq = [0, 2, 4, 6];
  const darkSq = [1, 3, 5, 7];
  rank[lightSq[Math.floor(Math.random() * 4)]] = 'B';
  rank[darkSq[Math.floor(Math.random() * 4)]] = 'B';
  // 2. Queen on random empty square
  const emptyAfterB = () => rank.map((v, i) => (v === '' ? i : -1)).filter((i) => i !== -1);
  let e = emptyAfterB();
  rank[e[Math.floor(Math.random() * e.length)]] = 'Q';
  // 3. Two Knights
  e = emptyAfterB();
  rank[e[Math.floor(Math.random() * e.length)]] = 'N';
  e = emptyAfterB();
  rank[e[Math.floor(Math.random() * e.length)]] = 'N';
  // 4. Remaining 3 squares must be R - K - R
  e = emptyAfterB();
  rank[e[0]] = 'R';
  rank[e[1]] = 'K';
  rank[e[2]] = 'R';
  return rank;
}

export function createInitialChess(variant: ChessVariant = 'standard'): ChessBoardState {
  const board: Array<Array<BoardPiece | null>> = Array.from({length: 8}, () =>
    Array<BoardPiece | null>(8).fill(null),
  );

  if (variant === 'horde') {
    const back: string[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    for (let c = 0; c < 8; c++) {
      board[0][c] = {side: 1, type: back[c]};
      board[1][c] = {side: 1, type: 'P'};
      // White Horde: 36 pawns filling rows 7,6,5,4 + b3,c3,f3,g3 (r=3 -> indices 1,2,5,6)
      board[7][c] = {side: 0, type: 'P'};
      board[6][c] = {side: 0, type: 'P'};
      board[5][c] = {side: 0, type: 'P'};
      board[4][c] = {side: 0, type: 'P'};
    }
    for (const c of [1, 2, 5, 6]) {
      board[3][c] = {side: 0, type: 'P'};
    }
    return {
      board,
      variant: 'horde',
      lastMove: null,
      inCheckSide: null,
      explosionAt: null,
    };
  }

  const back: string[] =
    variant === 'chess960' ? generateChess960BackRank() : ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];

  for (let c = 0; c < 8; c++) {
    board[0][c] = {side: 1, type: back[c]};
    board[1][c] = {side: 1, type: 'P'};
    board[6][c] = {side: 0, type: 'P'};
    board[7][c] = {side: 0, type: back[c]};
  }
  return {
    board,
    variant,
    checksGiven: variant === 'three-check' ? [0, 0] : undefined,
    lastMove: null,
    inCheckSide: null,
    explosionAt: null,
  };
}

export function createInitialXiangqi(): XiangqiBoardState {
  const back: string[] = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R'];
  const board: Array<Array<BoardPiece | null>> = Array.from({length: 10}, () =>
    Array<BoardPiece | null>(9).fill(null),
  );
  for (let c = 0; c < 9; c++) {
    board[0][c] = {side: 1, type: back[c]};
    board[9][c] = {side: 0, type: back[c]};
  }
  board[2][1] = {side: 1, type: 'C'};
  board[2][7] = {side: 1, type: 'C'};
  board[7][1] = {side: 0, type: 'C'};
  board[7][7] = {side: 0, type: 'C'};
  for (let c = 0; c < 9; c += 2) {
    board[3][c] = {side: 1, type: 'P'};
    board[6][c] = {side: 0, type: 'P'};
  }
  return {board, lastMove: null};
}

export function createInitialWordChain(): WordChainState {
  return {
    history: [],
    requiredPrefix: null,
    turnDeadlineMs: Date.now() + WORD_CHAIN_TURN_MS,
  };
}

export function getActiveSlots(room: InternalOnlineRoom): RoomSlot[] {
  const slots: RoomSlot[] = [];
  for (let i = 0; i < room.maxPlayers; i++) {
    if (room.players[i]) slots.push(i as RoomSlot);
  }
  return slots;
}

export function resetRoomGameState(room: InternalOnlineRoom, forceStart = false): void {
  const activeSlots = getActiveSlots(room);
  room.turn = activeSlots[0] ?? 0;
  room.winner = null;
  room.winReason = null;
  room.rematchVotes = [];

  if (isPartyGame(room.gameType)) {
    const shouldStart =
      forceStart && activeSlots.length >= 2
        ? true
        : activeSlots.length >= room.maxPlayers;
    room.status = shouldStart ? 'playing' : 'waiting';
    if (room.gameType === 'ludo') room.ludo = createInitialLudo(activeSlots);
    else if (room.gameType === 'uno') room.uno = createInitialUno(activeSlots);
    else if (room.gameType === 'snake-vs-worm') {
      room.snakeArena = createInitialSnakeArena(
        activeSlots,
        (s) => room.players[s]?.nickname || `Người chơi ${s + 1}`,
        {
          mapChoice: room.arenaMapChoice,
          getCosmetics: (s) => ({
            skinId: room.players[s]?.skinId,
            effectId: room.players[s]?.effectId,
          }),
        },
      );
    } else if (room.gameType === 'paper-io') {
      room.paperIo = createInitialPaperIo(
        activeSlots,
        (s) => room.players[s]?.nickname || `Người chơi ${s + 1}`,
        {
          mapChoice: room.arenaMapChoice,
          getCosmetics: (s) => ({
            skinId: room.players[s]?.skinId,
            effectId: room.players[s]?.effectId,
          }),
        },
      );
    } else if (room.gameType === 'blocky-race') {
      room.blockyRace = createInitialBlockyRace(
        activeSlots,
        (s) => room.players[s]?.nickname || `Người chơi ${s + 1}`,
        {
          mapChoice: room.arenaMapChoice,
          getCosmetics: (s) => ({
            skinId: room.players[s]?.skinId,
            effectId: room.players[s]?.effectId,
          }),
        },
      );
    } else if (room.gameType === 'werewolf') {
      room.werewolf = createInitialWerewolf(
        activeSlots,
        room.werewolfVariant ?? 'classic',
        room.werewolfRandomEvents ?? true,
      );
    } else if (room.gameType === 'exploding-kittens') {
      room.explodingKittens = createInitialExplodingKittens(activeSlots);
    } else if (room.gameType === 'voxel-craft') {
      const mode: VoxelCraftMode = room.voxelMode === 'battle' ? 'battle' : 'solo';
      room.voxelCraft = createInitialVoxelCraft(
        activeSlots,
        (s) => room.players[s]?.nickname || `Người chơi ${s + 1}`,
        {
          mode,
          saveKey: mode === 'solo' ? `room_${room.code}` : undefined,
          freshWorld: true,
        },
      );
      if (mode === 'solo') {
        room.status = 'playing';
      }
    } else room.truthOrDare = createInitialTruthOrDare(activeSlots);
  } else {
    room.status = room.players[0] && room.players[1] ? 'playing' : 'waiting';
    if (room.gameType === 'caro') room.caro = createInitialCaro();
    else if (room.gameType === 'chess') room.chess = createInitialChess(room.chessVariant ?? 'standard');
    else if (room.gameType === 'xiangqi') room.xiangqi = createInitialXiangqi();
    else room.wordChain = createInitialWordChain();
  }
  room.updatedAt = new Date().toISOString();
}

export function toRoomSummary(room: InternalOnlineRoom): OnlineRoomSummary {
  const playerCount = room.players.reduce((sum, p) => sum + (p ? 1 : 0), 0);
  const host = room.players[room.hostSlot] ?? room.players.find(Boolean) ?? null;
  return {
    code: room.code,
    name: room.name,
    gameType: room.gameType,
    visibility: room.visibility,
    hasPassword: Boolean(room.passwordHash),
    playerCount,
    maxPlayers: room.maxPlayers,
    hostNickname: host?.nickname || 'Chủ phòng',
    status: room.status,
    chessVariant: room.gameType === 'chess' ? room.chessVariant ?? 'standard' : undefined,
    mapId:
      room.gameType === 'snake-vs-worm'
        ? room.snakeArena?.mapId
        : room.gameType === 'paper-io'
          ? room.paperIo?.mapId
          : room.gameType === 'blocky-race'
            ? room.blockyRace?.mapId
            : undefined,
    voxelMode: room.gameType === 'voxel-craft' ? room.voxelMode ?? 'solo' : undefined,
    voxelTheme: room.gameType === 'voxel-craft' ? room.voxelCraft?.theme ?? null : undefined,
    createdAt: room.createdAt,
  };
}

export function toPublicRoomState(
  room: InternalOnlineRoom,
  viewerSlot: RoomSlot = 0,
): OnlineRoomState {
  return {
    code: room.code,
    name: room.name,
    gameType: room.gameType,
    visibility: room.visibility,
    hasPassword: Boolean(room.passwordHash),
    maxPlayers: room.maxPlayers,
    hostSlot: room.hostSlot,
    status: room.status,
    players: room.players.map((p) =>
      p
        ? {
            slot: p.slot,
            nickname: p.nickname,
            connected: p.connected,
            isBot: p.isBot ? true : undefined,
          }
        : null,
    ),
    turn: room.turn,
    winner: room.winner,
    winReason: room.winReason,
    rematchVotes: [...room.rematchVotes],
    chessVariant: room.chessVariant,
    arenaMapChoice: room.arenaMapChoice,
    werewolfVariant: room.werewolfVariant,
    werewolfRandomEvents: room.werewolfRandomEvents,
    voxelMode: room.voxelMode,
    caro: room.caro,
    chess: room.chess,
    xiangqi: room.xiangqi,
    wordChain: room.wordChain,
    ludo: room.ludo,
    uno: room.uno ? toPublicUnoState(room.uno, viewerSlot) : undefined,
    truthOrDare: room.truthOrDare ? toPublicTruthOrDareState(room.truthOrDare) : undefined,
    snakeArena: room.snakeArena ? toPublicSnakeArenaState(room.snakeArena) : undefined,
    paperIo: room.paperIo ? toPublicPaperIoState(room.paperIo) : undefined,
    blockyRace: room.blockyRace ? toPublicBlockyRaceState(room.blockyRace) : undefined,
    werewolf: room.werewolf ? toPublicWerewolfState(room.werewolf, viewerSlot) : undefined,
    explodingKittens: room.explodingKittens
      ? toPublicExplodingKittensState(room.explodingKittens, viewerSlot)
      : undefined,
    voxelCraft: room.voxelCraft ? toPublicVoxelCraftState(room.voxelCraft) : undefined,
    updatedAt: room.updatedAt,
  };
}

// --- CARO (15x15) ---
export function applyCaroMove(
  room: InternalOnlineRoom,
  slot: 0 | 1,
  r: number,
  c: number,
): {ok: boolean; error?: string} {
  if (!room.caro || room.status !== 'playing') return {ok: false, error: 'Ván đấu chưa bắt đầu.'};
  if (room.turn !== slot) return {ok: false, error: 'Chưa đến lượt của bạn.'};
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= 15 || c < 0 || c >= 15) {
    return {ok: false, error: 'Tọa độ không hợp lệ.'};
  }
  const board = room.caro.board;
  if (board[r][c] !== 0) return {ok: false, error: 'Ô này đã có quân rồi.'};

  const mark: 1 | -1 = slot === 0 ? 1 : -1;
  board[r][c] = mark;
  room.caro.lastMove = {r, c};

  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (const [dr, dc] of dirs) {
    const line: Array<{r: number; c: number}> = [{r, c}];
    let rr = r + dr;
    let cc = c + dc;
    while (rr >= 0 && rr < 15 && cc >= 0 && cc < 15 && board[rr][cc] === mark) {
      line.push({r: rr, c: cc});
      rr += dr;
      cc += dc;
    }
    rr = r - dr;
    cc = c - dc;
    while (rr >= 0 && rr < 15 && cc >= 0 && cc < 15 && board[rr][cc] === mark) {
      line.push({r: rr, c: cc});
      rr -= dr;
      cc -= dc;
    }
    if (line.length >= 5) {
      room.caro.winLine = line.slice(0, 5);
      room.status = 'finished';
      room.winner = slot;
      room.winReason = 'Đủ 5 quân liên tiếp!';
      room.updatedAt = new Date().toISOString();
      return {ok: true};
    }
  }

  const full = board.every((row) => row.every((cell) => cell !== 0));
  if (full) {
    room.status = 'finished';
    room.winner = 'draw';
    room.winReason = 'Bàn cờ đã kín — Hòa!';
  } else {
    room.turn = slot === 0 ? 1 : 0;
  }
  room.updatedAt = new Date().toISOString();
  return {ok: true};
}

// --- CHESS (8x8) ---
function isChessPathClear(
  board: Array<Array<BoardPiece | null>>,
  fr: number,
  fc: number,
  tr: number,
  tc: number,
): boolean {
  const dr = Math.sign(tr - fr);
  const dc = Math.sign(tc - fc);
  let r = fr + dr;
  let c = fc + dc;
  while (r !== tr || c !== tc) {
    if (board[r][c] !== null) return false;
    r += dr;
    c += dc;
  }
  return true;
}

function canChessPieceAttack(
  board: Array<Array<BoardPiece | null>>,
  fr: number,
  fc: number,
  tr: number,
  tc: number,
): boolean {
  const p = board[fr][fc];
  if (!p) return false;
  const dr = tr - fr;
  const dc = tc - fc;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);
  const target = board[tr][tc];
  if (target && target.side === p.side) return false;

  switch (p.type) {
    case 'P': {
      const dir = p.side === 0 ? -1 : 1;
      const startRow = p.side === 0 ? 6 : 1;
      if (dc === 0 && !target) {
        if (dr === dir) return true;
        if (fr === startRow && dr === 2 * dir && !board[fr + dir][fc]) return true;
      }
      if (adc === 1 && dr === dir && target) return true;
      return false;
    }
    case 'R':
      return (dr === 0 || dc === 0) && isChessPathClear(board, fr, fc, tr, tc);
    case 'B':
      return adr === adc && adr > 0 && isChessPathClear(board, fr, fc, tr, tc);
    case 'Q':
      return (
        ((dr === 0 || dc === 0) || (adr === adc && adr > 0)) &&
        isChessPathClear(board, fr, fc, tr, tc)
      );
    case 'N':
      return (adr === 2 && adc === 1) || (adr === 1 && adc === 2);
    case 'K':
      return adr <= 1 && adc <= 1 && (adr + adc > 0);
    default:
      return false;
  }
}

function findKing(
  board: Array<Array<BoardPiece | null>>,
  side: 0 | 1,
): {r: number; c: number} | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'K') return {r, c};
    }
  }
  return null;
}

function isKingInCheck(
  board: Array<Array<BoardPiece | null>>,
  side: 0 | 1,
  variant: ChessVariant = 'standard',
): boolean {
  if (variant === 'antichess') return false;
  if (variant === 'horde' && side === 0) return false;
  const k = findKing(board, side);
  if (!k) return true;
  const opp: 0 | 1 = side === 0 ? 1 : 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.side === opp && canChessPieceAttack(board, r, c, k.r, k.c)) {
        return true;
      }
    }
  }
  return false;
}

function countPieces(board: Array<Array<BoardPiece | null>>, side: 0 | 1): number {
  let n = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.side === side) n += 1;
    }
  }
  return n;
}

function cloneBoard(board: Array<Array<BoardPiece | null>>): Array<Array<BoardPiece | null>> {
  return board.map((row) => row.map((cell) => (cell ? {...cell} : null)));
}

function sideHasAnyCapture(board: Array<Array<BoardPiece | null>>, side: 0 | 1): boolean {
  for (let fr = 0; fr < 8; fr++) {
    for (let fc = 0; fc < 8; fc++) {
      const p = board[fr][fc];
      if (!p || p.side !== side) continue;
      for (let tr = 0; tr < 8; tr++) {
        for (let tc = 0; tc < 8; tc++) {
          if (board[tr][tc] && board[tr][tc]!.side !== side && canChessPieceAttack(board, fr, fc, tr, tc)) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

function applyAtomicExplosion(board: Array<Array<BoardPiece | null>>, tr: number, tc: number): void {
  board[tr][tc] = null;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const rr = tr + dr;
      const cc = tc + dc;
      if (rr < 0 || rr >= 8 || cc < 0 || cc >= 8) continue;
      const cell = board[rr][cc];
      if (cell && cell.type !== 'P') {
        board[rr][cc] = null;
      }
    }
  }
}

export function isLegalChessMove(
  board: Array<Array<BoardPiece | null>>,
  fromR: number,
  fromC: number,
  toR: number,
  toC: number,
  variant: ChessVariant = 'standard',
): boolean {
  const p = board[fromR]?.[fromC];
  if (!p) return false;
  if (!canChessPieceAttack(board, fromR, fromC, toR, toC)) return false;

  const target = board[toR][toC];

  if (variant === 'antichess') {
    const mustCapture = sideHasAnyCapture(board, p.side);
    if (mustCapture && !target) return false;
    return true;
  }

  if (variant === 'atomic') {
    if (target && p.type === 'K') return false; // King cannot capture in Atomic
    const sim = cloneBoard(board);
    sim[toR][toC] = p;
    sim[fromR][fromC] = null;
    if (target) {
      applyAtomicExplosion(sim, toR, toC);
      if (!findKing(sim, p.side)) return false; // Cannot blow up own King
      if (!findKing(sim, p.side === 0 ? 1 : 0)) return true; // Blowing up enemy King wins!
    }
    return !isKingInCheck(sim, p.side, variant);
  }

  const savedTarget = board[toR][toC];
  board[toR][toC] = p;
  board[fromR][fromC] = null;
  const stillCheck = isKingInCheck(board, p.side, variant);
  board[fromR][fromC] = p;
  board[toR][toC] = savedTarget;
  return !stillCheck;
}

function hasAnyLegalChessMove(
  board: Array<Array<BoardPiece | null>>,
  side: 0 | 1,
  variant: ChessVariant = 'standard',
): boolean {
  for (let fr = 0; fr < 8; fr++) {
    for (let fc = 0; fc < 8; fc++) {
      const p = board[fr][fc];
      if (!p || p.side !== side) continue;
      for (let tr = 0; tr < 8; tr++) {
        for (let tc = 0; tc < 8; tc++) {
          if (isLegalChessMove(board, fr, fc, tr, tc, variant)) return true;
        }
      }
    }
  }
  return false;
}

export function applyChessMove(
  room: InternalOnlineRoom,
  slot: 0 | 1,
  fromR: number,
  fromC: number,
  toR: number,
  toC: number,
): {ok: boolean; error?: string} {
  if (!room.chess || room.status !== 'playing') return {ok: false, error: 'Ván đấu chưa bắt đầu.'};
  if (room.turn !== slot) return {ok: false, error: 'Chưa đến lượt của bạn.'};
  if (
    !Number.isInteger(fromR) || !Number.isInteger(fromC) ||
    !Number.isInteger(toR) || !Number.isInteger(toC) ||
    fromR < 0 || fromR >= 8 || fromC < 0 || fromC >= 8 ||
    toR < 0 || toR >= 8 || toC < 0 || toC >= 8
  ) {
    return {ok: false, error: 'Nước đi ngoài bàn cờ.'};
  }
  const variant: ChessVariant = room.chess.variant ?? room.chessVariant ?? 'standard';
  const board = room.chess.board;
  const piece = board[fromR][fromC];
  if (!piece || piece.side !== slot) return {ok: false, error: 'Không phải quân của bạn.'};
  if (!canChessPieceAttack(board, fromR, fromC, toR, toC)) {
    return {ok: false, error: 'Nước đi không đúng luật cờ vua.'};
  }

  const captured = board[toR][toC];
  if (variant === 'antichess' && sideHasAnyCapture(board, slot) && !captured) {
    return {ok: false, error: 'Cờ Đảo Ngược: Bạn bắt buộc phải ăn quân khi có cơ hội!'};
  }
  if (variant === 'atomic' && captured && piece.type === 'K') {
    return {ok: false, error: 'Cờ Nguyên Tử: Vua không được trực tiếp ăn quân!'};
  }

  if (!isLegalChessMove(board, fromR, fromC, toR, toC, variant)) {
    return {
      ok: false,
      error:
        variant === 'atomic'
          ? 'Nước đi này sẽ làm nổ hoặc hở Vua của bạn!'
          : 'Không được để Vua của mình bị chiếu!',
    };
  }

  board[toR][toC] = piece;
  board[fromR][fromC] = null;

  let exploded = false;
  if (variant === 'atomic' && captured) {
    applyAtomicExplosion(board, toR, toC);
    exploded = true;
    room.chess.explosionAt = {r: toR, c: toC, at: Date.now()};
  } else {
    room.chess.explosionAt = null;
    // Pawn auto-promotion to Queen
    if (piece.type === 'P' && (toR === 0 || toR === 7)) {
      board[toR][toC] = {side: slot, type: 'Q'};
    }
  }

  room.chess.lastMove = {fromR, fromC, toR, toC};
  const nextTurn: 0 | 1 = slot === 0 ? 1 : 0;

  // Check variant win conditions
  if (variant === 'king-of-the-hill' && piece.type === 'K' && toR >= 3 && toR <= 4 && toC >= 3 && toC <= 4) {
    room.chess.inCheckSide = null;
    room.status = 'finished';
    room.winner = slot;
    room.winReason = 'Vua đã lên tới đỉnh trung tâm!';
    room.updatedAt = new Date().toISOString();
    return {ok: true};
  }

  if (variant === 'atomic' && exploded && !findKing(board, nextTurn)) {
    room.chess.inCheckSide = null;
    room.status = 'finished';
    room.winner = slot;
    room.winReason = 'Vụ nổ Nguyên Tử đã hạ gục Vua đối phương!';
    room.updatedAt = new Date().toISOString();
    return {ok: true};
  }

  if (variant === 'horde' && countPieces(board, 0) === 0) {
    room.chess.inCheckSide = null;
    room.status = 'finished';
    room.winner = 1;
    room.winReason = 'Đen đã tiêu diệt toàn bộ Bầy Tốt!';
    room.updatedAt = new Date().toISOString();
    return {ok: true};
  }

  if (variant === 'antichess') {
    room.chess.inCheckSide = null;
    if (countPieces(board, slot) === 0 || !hasAnyLegalChessMove(board, slot, variant)) {
      room.status = 'finished';
      room.winner = slot;
      room.winReason = 'Cờ Đảo Ngược: Đã hết sạch quân / hết nước đi trước!';
      room.updatedAt = new Date().toISOString();
      return {ok: true};
    }
    if (countPieces(board, nextTurn) === 0 || !hasAnyLegalChessMove(board, nextTurn, variant)) {
      room.status = 'finished';
      room.winner = nextTurn;
      room.winReason = 'Cờ Đảo Ngược: Đối thủ đã hết quân / hết nước đi trước!';
      room.updatedAt = new Date().toISOString();
      return {ok: true};
    }
    room.turn = nextTurn;
    room.updatedAt = new Date().toISOString();
    return {ok: true};
  }

  const oppCheck = isKingInCheck(board, nextTurn, variant);
  room.chess.inCheckSide = oppCheck ? nextTurn : null;

  if (variant === 'three-check' && oppCheck) {
    const cg: [number, number] = room.chess.checksGiven ? [...room.chess.checksGiven] : [0, 0];
    cg[slot] += 1;
    room.chess.checksGiven = cg;
    if (cg[slot] >= 3) {
      room.status = 'finished';
      room.winner = slot;
      room.winReason = 'Đã chiếu Vua đối phương đủ 3 lần!';
      room.updatedAt = new Date().toISOString();
      return {ok: true};
    }
  }

  if (captured?.type === 'K') {
    room.status = 'finished';
    room.winner = slot;
    room.winReason = 'Bắt được Vua đối phương!';
  } else if (!hasAnyLegalChessMove(board, nextTurn, variant)) {
    room.status = 'finished';
    if (oppCheck) {
      room.winner = slot;
      room.winReason = 'Chiếu bí!';
    } else {
      room.winner = 'draw';
      room.winReason = 'Hòa cờ (Stalemate)!';
    }
  } else {
    room.turn = nextTurn;
  }
  room.updatedAt = new Date().toISOString();
  return {ok: true};
}

// --- XIANGQI / CỜ TƯỚNG (10x9) ---
function countBetweenXiangqi(
  board: Array<Array<BoardPiece | null>>,
  fr: number,
  fc: number,
  tr: number,
  tc: number,
): number {
  let count = 0;
  const dr = Math.sign(tr - fr);
  const dc = Math.sign(tc - fc);
  let r = fr + dr;
  let c = fc + dc;
  while (r !== tr || c !== tc) {
    if (board[r][c] !== null) count += 1;
    r += dr;
    c += dc;
  }
  return count;
}

function areGeneralsFacing(board: Array<Array<BoardPiece | null>>): boolean {
  let g0: {r: number; c: number} | null = null;
  let g1: {r: number; c: number} | null = null;
  for (let r = 0; r < 10; r++) {
    for (let c = 3; c <= 5; c++) {
      const p = board[r][c];
      if (p && p.type === 'K') {
        if (p.side === 0) g0 = {r, c};
        else g1 = {r, c};
      }
    }
  }
  if (!g0 || !g1 || g0.c !== g1.c) return false;
  return countBetweenXiangqi(board, g0.r, g0.c, g1.r, g1.c) === 0;
}

export function isLegalXiangqiMove(
  board: Array<Array<BoardPiece | null>>,
  fr: number,
  fc: number,
  tr: number,
  tc: number,
): boolean {
  const p = board[fr][fc];
  if (!p) return false;
  const target = board[tr][tc];
  if (target && target.side === p.side) return false;
  const dr = tr - fr;
  const dc = tc - fc;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);

  const inPalace = (r: number, c: number, side: 0 | 1) =>
    c >= 3 && c <= 5 && (side === 0 ? r >= 7 && r <= 9 : r >= 0 && r <= 2);

  switch (p.type) {
    case 'K':
      return inPalace(tr, tc, p.side) && adr + adc === 1;
    case 'A':
      return inPalace(tr, tc, p.side) && adr === 1 && adc === 1;
    case 'E': {
      if (adr !== 2 || adc !== 2) return false;
      if (p.side === 0 && tr < 5) return false;
      if (p.side === 1 && tr > 4) return false;
      return board[fr + dr / 2][fc + dc / 2] === null;
    }
    case 'H': {
      if (!((adr === 2 && adc === 1) || (adr === 1 && adc === 2))) return false;
      const legR = adr === 2 ? fr + dr / 2 : fr;
      const legC = adc === 2 ? fc + dc / 2 : fc;
      return board[legR][legC] === null;
    }
    case 'R':
      return (dr === 0 || dc === 0) && countBetweenXiangqi(board, fr, fc, tr, tc) === 0;
    case 'C': {
      if (dr !== 0 && dc !== 0) return false;
      const mid = countBetweenXiangqi(board, fr, fc, tr, tc);
      return target ? mid === 1 : mid === 0;
    }
    case 'P': {
      const fwd = p.side === 0 ? -1 : 1;
      const crossed = p.side === 0 ? fr <= 4 : fr >= 5;
      if (dr === fwd && dc === 0) return true;
      if (crossed && dr === 0 && adc === 1) return true;
      return false;
    }
    default:
      return false;
  }
}

export function applyXiangqiMove(
  room: InternalOnlineRoom,
  slot: 0 | 1,
  fromR: number,
  fromC: number,
  toR: number,
  toC: number,
): {ok: boolean; error?: string} {
  if (!room.xiangqi || room.status !== 'playing') return {ok: false, error: 'Ván đấu chưa bắt đầu.'};
  if (room.turn !== slot) return {ok: false, error: 'Chưa đến lượt của bạn.'};
  if (
    !Number.isInteger(fromR) || !Number.isInteger(fromC) ||
    !Number.isInteger(toR) || !Number.isInteger(toC) ||
    fromR < 0 || fromR >= 10 || fromC < 0 || fromC >= 9 ||
    toR < 0 || toR >= 10 || toC < 0 || toC >= 9
  ) {
    return {ok: false, error: 'Nước đi ngoài bàn cờ.'};
  }
  const board = room.xiangqi.board;
  const piece = board[fromR][fromC];
  if (!piece || piece.side !== slot) return {ok: false, error: 'Không phải quân của bạn.'};
  if (!isLegalXiangqiMove(board, fromR, fromC, toR, toC)) {
    return {ok: false, error: 'Nước đi không hợp lệ theo luật cờ tướng.'};
  }

  const captured = board[toR][toC];
  board[toR][toC] = piece;
  board[fromR][fromC] = null;

  if (areGeneralsFacing(board)) {
    board[fromR][fromC] = piece;
    board[toR][toC] = captured;
    return {ok: false, error: 'Phạm luật lộ mặt Tướng!'};
  }

  room.xiangqi.lastMove = {fromR, fromC, toR, toC};
  if (captured?.type === 'K') {
    room.status = 'finished';
    room.winner = slot;
    room.winReason = 'Chiếu tướng thắng cuộc!';
  } else {
    room.turn = slot === 0 ? 1 : 0;
  }
  room.updatedAt = new Date().toISOString();
  return {ok: true};
}

// --- WORD CHAIN / NỐI TỪ TIẾNG VIỆT ---
export function applyWordChainMove(
  room: InternalOnlineRoom,
  slot: 0 | 1,
  rawWord: string,
): {ok: boolean; error?: string} {
  if (!room.wordChain || room.status !== 'playing') return {ok: false, error: 'Ván đấu chưa bắt đầu.'};
  if (room.turn !== slot) return {ok: false, error: 'Chưa đến lượt của bạn.'};

  const cleaned = String(rawWord || '')
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const parts = cleaned.split(' ');
  if (parts.length !== 2) {
    return {ok: false, error: 'Hãy nhập đúng cụm từ gồm 2 tiếng (ví dụ: con mèo).'};
  }
  const wordRegex = /^\p{L}{1,16}$/u;
  if (!wordRegex.test(parts[0]) || !wordRegex.test(parts[1])) {
    return {ok: false, error: 'Từ chỉ được chứa chữ cái tiếng Việt, không kèm số hay ký tự lạ.'};
  }
  if (room.wordChain.requiredPrefix && parts[0] !== room.wordChain.requiredPrefix) {
    return {
      ok: false,
      error: `Từ mới phải bắt đầu bằng tiếng "${room.wordChain.requiredPrefix}".`,
    };
  }
  if (room.wordChain.history.some((h) => h.word === cleaned)) {
    return {ok: false, error: 'Cụm từ này đã được dùng rồi, hãy nghĩ từ khác!'};
  }

  const player = room.players[slot];
  room.wordChain.history.push({
    word: cleaned,
    slot,
    nickname: player?.nickname || `Người chơi ${slot + 1}`,
    at: new Date().toISOString(),
  });
  room.wordChain.requiredPrefix = parts[1];
  room.wordChain.turnDeadlineMs = Date.now() + WORD_CHAIN_TURN_MS;
  room.turn = slot === 0 ? 1 : 0;
  room.updatedAt = new Date().toISOString();
  return {ok: true};
}
