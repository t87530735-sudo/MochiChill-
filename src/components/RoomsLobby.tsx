import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Users,
  Coins,
  FlaskConical,
  MapPin,
  Shield,
  Trophy,
  X,
  Zap,
  Map as MapIcon,
} from 'lucide-react';
import type {
  ArenaMapChoice,
  ChessVariant,
  OnlineGameType,
  OnlineRoomState,
  OnlineRoomSummary,
  RoomSlot,
  RoomVisibility,
  VoxelCraftMode,
} from '../types/hub';
import {ARENA_MAP_OPTIONS, CHESS_VARIANTS} from '../data/shopItems';
import {REAL_TEXTURES} from '../data/textures';

import catTactileImg from '../assets/images/thumb_tactile_squishy_1797772213367.jpg';
import catReleaseImg from '../assets/images/thumb_release_wood_soap_1797772215146.jpg';
import catSoundImg from '../assets/images/thumb_sound_instruments_1797772215058.jpg';
import catMotionImg from '../assets/images/thumb_motion_koi_pond_1797772216046.jpg';

import {addShopCoins, getShopWallet, subscribeShopWallet, type ShopWallet} from '../utils/shopStore';
import {soundEngine} from '../utils/soundEngine';
import {ChallengeThumbnail} from './ChallengeThumbnails';
import {ShopModal} from './ShopModal';
import {CaroBoard} from './rooms/CaroBoard';
import {ChessBoard} from './rooms/ChessBoard';
import {XiangqiBoard} from './rooms/XiangqiBoard';
import {WordChainBoard} from './rooms/WordChainBoard';
import {LudoBoard} from './rooms/LudoBoard';
import {UnoBoard} from './rooms/UnoBoard';
import {TruthOrDareBoard} from './rooms/TruthOrDareBoard';
import {SnakeVsWormBoard} from './rooms/SnakeVsWormBoard';
import {PaperIoBoard} from './rooms/PaperIoBoard';
import {BlockyRaceBoard} from './rooms/BlockyRaceBoard';
import {WerewolfBoard} from './rooms/WerewolfBoard';
import {ExplodingKittensBoard} from './rooms/ExplodingKittensBoard';
import {VoxelCraftBoard} from './rooms/VoxelCraftBoard';
import {CozyFarmGame} from './rooms/CozyFarmGame';
import {GameFullscreenStage} from './rooms/GameFullscreenStage';

const GAME_LABELS: Record<
  OnlineGameType,
  {name: string; short: string; desc: string; playersTag: string; isParty: boolean}
> = {
  ludo: {
    name: 'Cờ Cá Ngựa Online',
    short: 'Cá Ngựa',
    desc: 'Đổ 1 hoặc 6 xuất chuồng, đá quân & đưa 4 ngựa về đích',
    playersTag: '2–4 người',
    isParty: true,
  },
  uno: {
    name: 'UNO Online',
    short: 'UNO',
    desc: 'Bộ bài 108 lá giấu bài riêng tư, đủ +2/+4/Cấm/Đổi chiều',
    playersTag: '2–4 người',
    isParty: true,
  },
  'truth-or-dare': {
    name: 'Thật Hay Thách Online',
    short: 'Thật/Thách',
    desc: 'Lật thẻ câu hỏi vui nhộn & thử thách cùng nhóm bạn',
    playersTag: '2–4 người',
    isParty: true,
  },
  caro: {
    name: 'Cờ Caro (15×15)',
    short: 'Caro',
    desc: 'Xếp đủ 5 quân X/O liên tiếp trước đối thủ',
    playersTag: '2 người',
    isParty: false,
  },
  chess: {
    name: 'Cờ Vua',
    short: 'Cờ Vua',
    desc: 'Đầy đủ luật đi quân, chiếu & chiếu bí chuẩn',
    playersTag: '2 người',
    isParty: false,
  },
  xiangqi: {
    name: 'Cờ Tướng',
    short: 'Cờ Tướng',
    desc: 'Bàn 9×10 truyền thống với Sở Hà - Hán Giới',
    playersTag: '2 người',
    isParty: false,
  },
  'word-chain': {
    name: 'Nối Từ Online',
    short: 'Nối Từ',
    desc: 'Nối cụm 2 tiếng Việt trong 25 giây mỗi lượt',
    playersTag: '2 người',
    isParty: false,
  },
  'snake-vs-worm': {
    name: 'Snake vs Worm Online',
    short: 'Rắn Arena',
    desc: 'Đấu trường rắn nhiều người thời gian thực, ăn hạt & cắt đầu đối thủ',
    playersTag: '4–10 người',
    isParty: true,
  },
  'paper-io': {
    name: 'Paper.io Online',
    short: 'Paper.io',
    desc: 'Khoanh vùng chiếm đất trực tuyến 4–10 người/bot & cắt đuôi đối thủ',
    playersTag: '4–10 người',
    isParty: true,
  },
  'blocky-race': {
    name: 'Blocky Race 3D',
    short: 'Blocky Race 3D',
    desc: 'Đua xe 3D góc nhìn thứ 3 từ phía sau kiểu Mario Kart, có hộp vật phẩm & nhiều map riêng',
    playersTag: '2–10 người',
    isParty: true,
  },
  werewolf: {
    name: 'Ma Sói Online',
    short: 'Ma Sói',
    desc: '5–10 người, nhiều biến thể vai trò & sự kiện ngẫu nhiên kịch tính mỗi ngày/đêm',
    playersTag: '5–10 người',
    isParty: true,
  },
  'exploding-kittens': {
    name: 'Mèo Nổ Online',
    short: 'Mèo Nổ',
    desc: 'Rút bài né Mèo Nổ, gỡ bom, tấn công, soi tương lai & cướp bài 2–10 người',
    playersTag: '2–10 người',
    isParty: true,
  },
  'voxel-craft': {
    name: 'Xây Khối 3D Thế Giới Mở',
    short: 'Xây Khối 3D',
    desc: 'Thế giới mở 80×80 · Chơi đơn tự do hoặc Thi đấu chủ đề 15 phút (28 khối sáng tạo)',
    playersTag: '1–8 người',
    isParty: true,
  },
  'cozy-farm': {
    name: 'Nông Trại Mochi 2.5D',
    short: 'Nông Trại 2.5D',
    desc: 'Trồng trọt, nuôi vật nuôi & cá cua tôm, câu cá, ngày đêm & thăm vườn bạn bè',
    playersTag: '1+ Thăm vườn',
    isParty: true,
  },
};

const GAME_ORDER: OnlineGameType[] = [
  'voxel-craft',
  'cozy-farm',
  'blocky-race',
  'werewolf',
  'exploding-kittens',
  'paper-io',
  'snake-vs-worm',
  'ludo',
  'uno',
  'truth-or-dare',
  'caro',
  'chess',
  'xiangqi',
  'word-chain',
];

interface RoomsLobbyProps {
  onRefreshStreak?: () => void;
  embedded?: boolean;
  externalGameType?: OnlineGameType;
  onExternalGameTypeChange?: (gt: OnlineGameType) => void;
  onOpenPicker?: () => void;
  defaultGameType?: OnlineGameType;
  showMultiplayerBanner?: boolean;
  adminToken?: string | null;
}

interface MultiplayerCategoryMeta {
  id: string;
  title: string;
  subtitle: string;
  count: number;
  glyph: string;
  bgImg: string;
  accent: string;
  gameTypes: OnlineGameType[];
}

const MULTIPLAYER_CATEGORIES: MultiplayerCategoryMeta[] = [
  {
    id: 'sandbox-racing',
    title: '3D Sandbox, Nông Trại & Đua Xe',
    subtitle: 'Xây Khối 3D, Nông Trại Mochi 2.5D & Blocky Race 3D',
    count: 3,
    glyph: '🧱',
    bgImg: catReleaseImg,
    accent: '#0EA5E9',
    gameTypes: ['voxel-craft', 'cozy-farm', 'blocky-race'],
  },
  {
    id: 'realtime-arena',
    title: 'Đấu Trường Thời Gian Thực',
    subtitle: 'Snake vs Worm Online & Paper.io chiếm đất trực tuyến',
    count: 2,
    glyph: '🐍',
    bgImg: catMotionImg,
    accent: '#10B981',
    gameTypes: ['snake-vs-worm', 'paper-io'],
  },
  {
    id: 'party-board',
    title: 'Board Game Nhóm',
    subtitle: 'Cờ Cá Ngựa, UNO, Thật Hay Thách, Mèo Nổ & Ma Sói (2–10 người)',
    count: 5,
    glyph: '🎲',
    bgImg: catTactileImg,
    accent: '#8B5CF6',
    gameTypes: ['ludo', 'uno', 'truth-or-dare', 'werewolf', 'exploding-kittens'],
  },
  {
    id: 'strategic-duet',
    title: 'Cờ Đối Kháng 2 Người',
    subtitle: 'Cờ Caro, Cờ Vua, Cờ Tướng & Nối Từ rèn luyện trí tuệ',
    count: 4,
    glyph: '♟️',
    bgImg: catSoundImg,
    accent: '#D97706',
    gameTypes: ['caro', 'chess', 'xiangqi', 'word-chain'],
  },
];

export const RoomsLobby: React.FC<RoomsLobbyProps> = ({
  onRefreshStreak,
  embedded = false,
  externalGameType,
  onExternalGameTypeChange,
  onOpenPicker,
  defaultGameType = 'caro',
  showMultiplayerBanner = false,
  adminToken = null,
}) => {
  const [adminTestOpen, setAdminTestOpen] = useState(false);
  const [adminSpeedMult, setAdminSpeedMult] = useState(1);
  const [rooms, setRooms] = useState<OnlineRoomSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Create room form
  const [nickname, setNickname] = useState('');
  const [roomName, setRoomName] = useState('');
  const [localGameType, setLocalGameType] = useState<OnlineGameType>(defaultGameType);
  const gameType = externalGameType ?? localGameType;
  const setGameType = (gt: OnlineGameType) => {
    setLocalGameType(gt);
    onExternalGameTypeChange?.(gt);
  };
  const [roomFilter, setRoomFilter] = useState<'all' | 'party' | 'board'>('all');
  const [visibility, setVisibility] = useState<RoomVisibility>('public');
  const [roomPassword, setRoomPassword] = useState('');
  const [arenaMaxPlayers, setArenaMaxPlayers] = useState<number>(6);
  const [werewolfVariant, setWerewolfVariant] = useState<'classic' | 'full-village' | 'chaos'>('classic');
  const [werewolfRandomEvents, setWerewolfRandomEvents] = useState<boolean>(true);
  const [voxelMode, setVoxelMode] = useState<VoxelCraftMode>('solo');
  const [chessVariant, setChessVariant] = useState<ChessVariant>('standard');
  const [arenaMapChoice, setArenaMapChoice] = useState<ArenaMapChoice>('random');
  const [showPlayerNames, setShowPlayerNames] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('mochichill_show_player_names_v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const togglePlayerNames = () => {
    setShowPlayerNames((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('mochichill_show_player_names_v1', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      soundEngine.playUiTap(next ? 1.08 : 0.94);
      return next;
    });
  };
  const [shopOpen, setShopOpen] = useState(false);
  const [wallet, setWallet] = useState<ShopWallet>(getShopWallet);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => subscribeShopWallet(setWallet), []);

  // Join by code form
  const [joinCode, setJoinCode] = useState('');
  const [joinPass, setJoinPass] = useState('');
  const [needsJoinPass, setNeedsJoinPass] = useState(false);

  // Active room & WebSocket session (token kept strictly in memory)
  const [cozyFarmPlaying, setCozyFarmPlaying] = useState(false);
  const [activeRoom, setActiveRoom] = useState<OnlineRoomState | null>(null);
  const [mySlot, setMySlot] = useState<RoomSlot | null>(null);
  const [playerToken, setPlayerToken] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const prevTurnRef = useRef<number | null>(null);
  const prevStatusRef = useRef<string | null>(null);
  const voxelPoseListenerRef = useRef<((players: Record<number, import('../types/hub').VoxelPlayerPose>) => void) | null>(null);
  const voxelEnvListenerRef = useRef<((env: {dayPhase?: number; weatherKind?: import('../types/hub').VoxelWeatherKind}) => void) | null>(null);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) return;
      const data = (await res.json()) as {rooms?: OnlineRoomSummary[]};
      setRooms(Array.isArray(data.rooms) ? data.rooms : []);
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
    const iv = setInterval(loadRooms, 6000);
    return () => clearInterval(iv);
  }, [loadRooms]);

  // Connect & maintain real-time WebSocket connection when inside a room
  useEffect(() => {
    if (!activeRoom?.code || !playerToken) return;
    let closedByUser = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/rooms`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws.send(JSON.stringify({type: 'join', code: activeRoom.code, token: playerToken}));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            state?: OnlineRoomState;
            error?: string;
            rooms?: OnlineRoomSummary[];
            players?: Record<number, import('../types/hub').VoxelPlayerPose>;
            dayPhase?: number;
            weatherKind?: import('../types/hub').VoxelWeatherKind;
          };
          if (msg.type === 'voxel:poses' && msg.players) {
            voxelPoseListenerRef.current?.(msg.players);
          } else if (msg.type === 'voxel:env') {
            voxelEnvListenerRef.current?.({dayPhase: msg.dayPhase, weatherKind: msg.weatherKind});
          } else if (msg.type === 'room:state' && msg.state) {
            setActiveRoom(msg.state);
            setErrorMsg(null);
            if (prevTurnRef.current !== null && prevTurnRef.current !== msg.state.turn) {
              soundEngine.playUiTap(1.05);
            }
            if (prevStatusRef.current === 'playing' && msg.state.status === 'finished') {
              soundEngine.playCelebrate();
              const won = mySlot !== null && msg.state.winner === mySlot;
              const reward = won ? 80 : 25;
              addShopCoins(reward);
              setStatusMsg(
                won
                  ? `Chúc mừng! Bạn nhận +${reward} Xu Mochi vào Shop Skin & Effect!`
                  : `Hoàn thành trận đấu! Bạn nhận +${reward} Xu Mochi.`,
              );
              onRefreshStreak?.();
            }
            prevTurnRef.current = msg.state.turn;
            prevStatusRef.current = msg.state.status;
          } else if (msg.type === 'room:error' && msg.error) {
            setErrorMsg(msg.error);
          } else if (msg.type === 'lobby:rooms' && Array.isArray(msg.rooms)) {
            setRooms(msg.rooms);
          }
        } catch {
          // ignore malformed event
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByUser) {
          retryTimer = setTimeout(connect, 1800);
        }
      };
    };

    connect();
    return () => {
      closedByUser = true;
      if (retryTimer) clearTimeout(retryTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [activeRoom?.code, playerToken, onRefreshStreak, mySlot]);

  const createRoomRequest = async (withBots: boolean) => {
    if (gameType === 'cozy-farm') {
      soundEngine.playCelebrate();
      setCozyFarmPlaying(true);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const isArena =
        gameType === 'paper-io' || gameType === 'snake-vs-worm' || gameType === 'blocky-race';
      const isVoxel = gameType === 'voxel-craft';
      const isVoxelSolo = isVoxel && voxelMode === 'solo';
      const hasCustomMax =
        isArena || gameType === 'werewolf' || gameType === 'exploding-kittens' || isVoxel;
      const computedMax = isVoxelSolo
        ? 1
        : isVoxel
          ? Math.max(2, Math.min(8, arenaMaxPlayers))
          : gameType === 'werewolf'
            ? Math.max(5, Math.min(10, arenaMaxPlayers))
            : arenaMaxPlayers;
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: roomName.trim() || undefined,
          gameType,
          visibility: withBots || isVoxelSolo ? 'private' : visibility,
          password: !withBots && !isVoxelSolo && visibility === 'private' ? roomPassword.trim() : '',
          nickname: nickname.trim() || undefined,
          maxPlayers: hasCustomMax ? computedMax : undefined,
          chessVariant: gameType === 'chess' ? chessVariant : undefined,
          arenaMapChoice: isArena ? arenaMapChoice : undefined,
          werewolfVariant: gameType === 'werewolf' ? werewolfVariant : undefined,
          werewolfRandomEvents: gameType === 'werewolf' ? werewolfRandomEvents : undefined,
          voxelMode: isVoxel ? voxelMode : undefined,
          skinId: wallet.equippedSkin,
          effectId: wallet.equippedEffect,
          withBots: isVoxelSolo ? false : withBots,
        }),
      });
      const data = (await res.json()) as {
        room?: OnlineRoomState;
        slot?: RoomSlot;
        playerToken?: string;
        error?: string;
      };
      if (!res.ok || !data.room || data.slot === undefined || !data.playerToken) {
        setErrorMsg(data.error || 'Không tạo được phòng chơi.');
        return;
      }
      prevTurnRef.current = data.room.turn;
      prevStatusRef.current = data.room.status;
      setPlayerToken(data.playerToken);
      setMySlot(data.slot);
      setActiveRoom(data.room);
      setRoomPassword('');
      soundEngine.playCelebrate();
    } catch {
      setErrorMsg('Không thể kết nối máy chủ để tạo phòng.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRoomRequest(false);
  };

  const handleJoinRoom = async (code: string, pass = '') => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(clean)}/join`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          password: pass.trim(),
          nickname: nickname.trim() || undefined,
          skinId: wallet.equippedSkin,
          effectId: wallet.equippedEffect,
        }),
      });
      const data = (await res.json()) as {
        room?: OnlineRoomState;
        slot?: RoomSlot;
        playerToken?: string;
        needsPassword?: boolean;
        error?: string;
      };
      if (!res.ok || !data.room || data.slot === undefined || !data.playerToken) {
        if (data.needsPassword) setNeedsJoinPass(true);
        setErrorMsg(data.error || 'Không vào được phòng chơi.');
        return;
      }
      prevTurnRef.current = data.room.turn;
      prevStatusRef.current = data.room.status;
      setPlayerToken(data.playerToken);
      setMySlot(data.slot);
      setActiveRoom(data.room);
      setJoinPass('');
      setNeedsJoinPass(false);
      soundEngine.playDuelBell();
    } catch {
      setErrorMsg('Lỗi kết nối khi vào phòng.');
    } finally {
      setSubmitting(false);
    }
  };

  const sendWs = (payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    } else {
      setErrorMsg('Đang kết nối lại máy chủ phòng chơi...');
    }
  };

  const handleLeaveRoom = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({type: 'leave'}));
    }
    setActiveRoom(null);
    setPlayerToken(null);
    setMySlot(null);
    setWsConnected(false);
    prevTurnRef.current = null;
    prevStatusRef.current = null;
    loadRooms();
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      soundEngine.playUiTap(1.1);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setStatusMsg(`Mã phòng của bạn: ${code}`);
    }
  };

  // --- GIAO DIỆN NÔNG TRẠI MOCHI 2.5D ---
  if (cozyFarmPlaying) {
    return (
      <div className="space-y-4">
        <div className="cartoon-card rounded-3xl p-3 sm:p-5">
          <GameFullscreenStage
            title="Nông Trại Mochi 2.5D"
            subtitle="Trồng trọt, chăn nuôi, ao cá cua tôm, trang trí & thăm vườn bạn bè"
            preferLandscape
          >
            <div className="w-full h-[76vh] min-h-[560px] rounded-2xl overflow-hidden border border-[var(--border-cartoon)] shadow-xl">
              <CozyFarmGame
                playerName={nickname.trim() || undefined}
                onExit={() => setCozyFarmPlaying(false)}
              />
            </div>
          </GameFullscreenStage>
        </div>
      </div>
    );
  }

  // --- GIAO DIỆN TRONG PHÒNG CHƠI ONLINE ---
  if (activeRoom && mySlot !== null) {
    const gameInfo = GAME_LABELS[activeRoom.gameType];
    const isFinished = activeRoom.status === 'finished';
    const isWaiting = activeRoom.status === 'waiting';
    const isMyTurn = activeRoom.status === 'playing' && activeRoom.turn === mySlot;
    const votedRematch = activeRoom.rematchVotes.includes(mySlot);
    const seatedCount = activeRoom.players.filter(Boolean).length;
    const isHost = mySlot === activeRoom.hostSlot;
    const isTwoPlayerBoard =
      activeRoom.gameType === 'caro' ||
      activeRoom.gameType === 'chess' ||
      activeRoom.gameType === 'xiangqi' ||
      activeRoom.gameType === 'word-chain';
    const neededRematch = gameInfo.isParty ? Math.max(2, seatedCount) : 2;
    const turnPlayerNick =
      activeRoom.players[activeRoom.turn]?.nickname || `Người chơi ${activeRoom.turn + 1}`;
    const winnerNick =
      activeRoom.winner !== null && activeRoom.winner !== 'draw'
        ? activeRoom.players[activeRoom.winner]?.nickname || `Người chơi ${activeRoom.winner + 1}`
        : null;

    return (
      <div className="space-y-5">
        <div className="cartoon-card rounded-3xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
              {activeRoom.visibility === 'private' ? (
                <Lock className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <Globe className="w-3.5 h-3.5 text-emerald-500" />
              )}
              <span>
                {activeRoom.visibility === 'private'
                  ? activeRoom.hasPassword
                    ? 'Phòng riêng · Có mật khẩu'
                    : 'Phòng riêng · Không mật khẩu'
                  : 'Phòng công khai'}
              </span>
              <span className="text-[var(--text-muted)]">
                · {gameInfo.name} ({seatedCount}/{activeRoom.maxPlayers})
              </span>
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold font-display text-[var(--text-primary)]">
              {activeRoom.name}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyCode(activeRoom.code)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{activeRoom.code}</span>
            </button>

            {activeRoom.status === 'playing' &&
              (isTwoPlayerBoard || (isHost && activeRoom.gameType === 'truth-or-dare')) && (
                <button
                  type="button"
                  onClick={() => sendWs({type: 'surrender'})}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{isTwoPlayerBoard ? 'Xin thua' : 'Kết thúc sớm'}</span>
                </button>
              )}

            <button
              type="button"
              onClick={togglePlayerNames}
              title={showPlayerNames ? 'Ẩn tên người chơi trong game' : 'Hiện tên người chơi trong game'}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                showPlayerNames
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
              }`}
            >
              {showPlayerNames ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showPlayerNames ? 'Hiện tên' : 'Ẩn tên'}</span>
            </button>

            <button
              type="button"
              onClick={handleLeaveRoom}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Rời phòng</span>
            </button>
          </div>
        </div>

        {/* Thanh ghế người chơi (2, 4, hoặc 4–10 ghế) */}
        <div
          className={`grid gap-2.5 ${
            activeRoom.maxPlayers >= 5
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
              : activeRoom.maxPlayers === 4
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-2'
          }`}
        >
          {Array.from({length: activeRoom.maxPlayers}).map((_, idx) => {
            const slot = idx as RoomSlot;
            const p = activeRoom.players[slot];
            const isMe = slot === mySlot;
            const isTurn = activeRoom.status === 'playing' && activeRoom.turn === slot;
            const canAddHere = isWaiting && isHost && !p;
            const canRemoveBot = isWaiting && isHost && Boolean(p?.isBot);
            return (
              <div
                key={slot}
                className={`cartoon-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                  isTurn
                    ? isMe
                      ? 'ring-2 ring-[var(--accent-primary)]'
                      : 'ring-2 ring-amber-400'
                    : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[10px] text-[var(--text-muted)] font-semibold">
                    {isMe ? 'Bạn' : `Ghế ${slot + 1}`}
                    {slot === activeRoom.hostSlot ? ' · Chủ phòng' : ''}
                    {p?.isBot ? ' · Bot' : ''}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                    {p ? p.nickname : 'Đang trống...'}
                  </p>
                </div>
                {canAddHere ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.1);
                      sendWs({type: 'add-bot'});
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 border border-indigo-200 dark:border-indigo-700 px-2.5 py-1 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-300 cursor-pointer shrink-0 transition"
                  >
                    <Bot className="w-3 h-3" />
                    <span>+ Bot</span>
                  </button>
                ) : canRemoveBot ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(0.92);
                      sendWs({type: 'remove-bot', slot});
                    }}
                    title="Xóa Bot khỏi ghế"
                    className="w-6 h-6 rounded-full bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-200 dark:border-rose-700 flex items-center justify-center text-rose-600 dark:text-rose-300 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                ) : (
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      isMe
                        ? wsConnected
                          ? 'bg-emerald-500'
                          : 'bg-amber-400'
                        : p?.connected
                          ? 'bg-emerald-500'
                          : p
                            ? 'bg-rose-400'
                            : 'bg-slate-300'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {statusMsg}
          </div>
        )}

        {/* Kết quả trận đấu */}
        {isFinished && (
          <div className="cartoon-card rounded-3xl p-5 text-center space-y-3 border-2 border-amber-300/80">
            <h3 className="text-lg font-extrabold font-display text-[var(--text-primary)]">
              {activeRoom.winner === 'draw'
                ? 'Ván đấu Hòa!'
                : activeRoom.winner === mySlot
                  ? 'Bạn đã chiến thắng! (+35đ BXH)'
                  : `${winnerNick || 'Người chơi khác'} đã giành chiến thắng!`}
            </h3>
            {activeRoom.winReason && (
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {activeRoom.winReason}
              </p>
            )}
            <button
              type="button"
              disabled={votedRematch}
              onClick={() => sendWs({type: 'rematch'})}
              className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {votedRematch
                  ? 'Đã đồng ý — Chờ người chơi khác...'
                  : `Chơi lại (${activeRoom.rematchVotes.length}/${neededRematch})`}
              </span>
            </button>
          </div>
        )}

        {isWaiting ? (
          <div className="cartoon-card rounded-3xl p-8 text-center space-y-4">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {seatedCount < activeRoom.maxPlayers
                ? `Chưa đủ người chơi (${seatedCount}/${activeRoom.maxPlayers} người) — còn ${activeRoom.maxPlayers - seatedCount} chỗ trống`
                : `Đã đủ ${seatedCount}/${activeRoom.maxPlayers} đấu thủ!`}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Gửi mã phòng <strong className="text-[var(--accent-primary)]">{activeRoom.code}</strong>
              {activeRoom.hasPassword ? ' kèm mật khẩu bạn đã đặt' : ''} cho bạn bè, hoặc thêm Bot để chơi ngay!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {isHost && seatedCount < activeRoom.maxPlayers && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.1);
                    sendWs({type: 'add-bot'});
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-elevated)] hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border-2 border-indigo-400 text-indigo-700 dark:text-indigo-300 px-5 py-2.5 text-sm font-extrabold cursor-pointer shadow-xs transition"
                >
                  <Bot className="w-4 h-4" />
                  <span>Thêm Bot (+1)</span>
                </button>
              )}
              {seatedCount >= 2 && isHost && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDuelBell(false);
                    sendWs({type: 'start'});
                  }}
                  className="cartoon-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-extrabold cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Bắt đầu ngay ({seatedCount} người)</span>
                </button>
              )}
              {isHost && seatedCount < activeRoom.maxPlayers && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDuelBell(false);
                    sendWs({type: 'fill-bots'});
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-sm font-extrabold cursor-pointer shadow transition"
                >
                  <Bot className="w-4 h-4" />
                  <span>
                    {activeRoom.maxPlayers - seatedCount === 1
                      ? 'Thêm Bot & Bắt đầu'
                      : `Đầy Bot (${activeRoom.maxPlayers - seatedCount}) & Bắt đầu`}
                  </span>
                </button>
              )}
            </div>
            {seatedCount >= 2 && !isHost && (
              <p className="text-xs font-semibold text-amber-600">
                Đã đủ người! Đang chờ chủ phòng bấm &ldquo;Bắt đầu ngay&rdquo;...
              </p>
            )}
          </div>
        ) : (
          <div className="cartoon-card rounded-3xl p-4 sm:p-6">
            <GameFullscreenStage
              title={gameInfo.name}
              subtitle={
                isFinished
                  ? 'Ván đấu đã kết thúc'
                  : activeRoom.gameType === 'voxel-craft'
                    ? activeRoom.voxelCraft?.mode === 'battle'
                      ? `Thi đấu chủ đề: ${activeRoom.voxelCraft.theme || 'Bí mật'}`
                      : 'Thế giới Tự do (tự động lưu)'
                    : activeRoom.gameType === 'snake-vs-worm' ||
                        activeRoom.gameType === 'paper-io' ||
                        activeRoom.gameType === 'blocky-race'
                      ? 'Đang thi đấu trực tiếp'
                      : isMyTurn
                        ? 'Đến lượt của bạn!'
                        : `Đang đến lượt ${turnPlayerNick}...`
              }
              preferLandscape={
                activeRoom.gameType === 'snake-vs-worm' ||
                activeRoom.gameType === 'paper-io' ||
                activeRoom.gameType === 'blocky-race' ||
                activeRoom.gameType === 'voxel-craft'
              }
              onRestart={() => sendWs({type: 'rematch'})}
              restartDisabled={votedRematch}
              restartLabel={
                votedRematch
                  ? `Chờ (${activeRoom.rematchVotes.length}/${neededRematch})`
                  : activeRoom.rematchVotes.length > 0
                    ? `Chơi lại (${activeRoom.rematchVotes.length}/${neededRematch})`
                    : 'Chơi lại'
              }
              finishOverlay={
                isFinished
                  ? {
                      headline:
                        activeRoom.winner === 'draw'
                          ? 'Ván đấu Hòa!'
                          : activeRoom.winner === mySlot
                            ? 'Bạn đã chiến thắng! (+35đ BXH)'
                            : `${winnerNick || 'Người chơi khác'} đã giành chiến thắng!`,
                      reason: activeRoom.winReason,
                      actionLabel: votedRematch
                        ? `Đã đồng ý — Chờ (${activeRoom.rematchVotes.length}/${neededRematch})`
                        : `Chơi lại (${activeRoom.rematchVotes.length}/${neededRematch})`,
                      disabled: votedRematch,
                      onAction: () => sendWs({type: 'rematch'}),
                    }
                  : null
              }
            >

            {activeRoom.gameType === 'caro' && activeRoom.caro && (mySlot === 0 || mySlot === 1) && (
              <CaroBoard
                state={activeRoom.caro}
                players={activeRoom.players}
                showNames={showPlayerNames}
                mySlot={mySlot}
                turn={activeRoom.turn === 0 ? 0 : 1}
                disabled={isFinished}
                onMove={(r, c) => sendWs({type: 'move', r, c})}
              />
            )}

            {activeRoom.gameType === 'chess' && activeRoom.chess && (mySlot === 0 || mySlot === 1) && (
              <ChessBoard
                state={activeRoom.chess}
                players={activeRoom.players}
                showNames={showPlayerNames}
                mySlot={mySlot}
                turn={activeRoom.turn === 0 ? 0 : 1}
                disabled={isFinished}
                onMove={(fromR, fromC, toR, toC) =>
                  sendWs({type: 'move', fromR, fromC, toR, toC})
                }
              />
            )}

            {activeRoom.gameType === 'xiangqi' && activeRoom.xiangqi && (mySlot === 0 || mySlot === 1) && (
              <XiangqiBoard
                state={activeRoom.xiangqi}
                players={activeRoom.players}
                showNames={showPlayerNames}
                mySlot={mySlot}
                turn={activeRoom.turn === 0 ? 0 : 1}
                disabled={isFinished}
                onMove={(fromR, fromC, toR, toC) =>
                  sendWs({type: 'move', fromR, fromC, toR, toC})
                }
              />
            )}

            {activeRoom.gameType === 'word-chain' && activeRoom.wordChain && (mySlot === 0 || mySlot === 1) && (
              <WordChainBoard
                state={activeRoom.wordChain}
                players={activeRoom.players}
                showNames={showPlayerNames}
                mySlot={mySlot}
                turn={activeRoom.turn === 0 ? 0 : 1}
                disabled={isFinished}
                onSubmitWord={(word) => sendWs({type: 'move', word})}
              />
            )}

            {activeRoom.gameType === 'ludo' && activeRoom.ludo && (
              <LudoBoard
                state={activeRoom.ludo}
                players={activeRoom.players}
                showNames={showPlayerNames}
                mySlot={mySlot}
                turn={activeRoom.turn}
                disabled={isFinished}
                onRoll={() => sendWs({type: 'move', action: 'roll'})}
                onMoveHorse={(horseId) => sendWs({type: 'move', action: 'horse', horseId})}
              />
            )}

            {activeRoom.gameType === 'uno' && activeRoom.uno && (
              <UnoBoard
                state={activeRoom.uno}
                players={activeRoom.players}
                mySlot={mySlot}
                turn={activeRoom.turn}
                disabled={isFinished}
                onPlayCard={(cardId, color) => sendWs({type: 'move', action: 'play', cardId, color})}
                onDrawCard={() => sendWs({type: 'move', action: 'draw'})}
                onPassTurn={() => sendWs({type: 'move', action: 'pass'})}
              />
            )}

            {activeRoom.gameType === 'truth-or-dare' && activeRoom.truthOrDare && (
              <TruthOrDareBoard
                state={activeRoom.truthOrDare}
                players={activeRoom.players}
                mySlot={mySlot}
                turn={activeRoom.turn}
                disabled={isFinished}
                onChoose={(choice) => sendWs({type: 'move', action: 'choose', choice})}
                onResolve={(completed) => sendWs({type: 'move', action: 'resolve', completed})}
              />
            )}

            {activeRoom.gameType === 'snake-vs-worm' && activeRoom.snakeArena && (
              <SnakeVsWormBoard
                arena={activeRoom.snakeArena}
                mySlot={mySlot}
                status={activeRoom.status}
                showNames={showPlayerNames}
                onSteer={(angle, boosting) => sendWs({type: 'move', action: 'steer', angle, boosting})}
                onShoot={() => sendWs({type: 'move', action: 'shoot'})}
              />
            )}

            {activeRoom.gameType === 'paper-io' && activeRoom.paperIo && (
              <PaperIoBoard
                state={activeRoom.paperIo}
                mySlot={mySlot}
                status={activeRoom.status}
                showNames={showPlayerNames}
                onSteer={(angle) => sendWs({type: 'move', action: 'steer', angle})}
                onShoot={() => sendWs({type: 'move', action: 'shoot'})}
              />
            )}

            {activeRoom.gameType === 'blocky-race' && activeRoom.blockyRace && (
              <BlockyRaceBoard
                state={activeRoom.blockyRace}
                mySlot={mySlot}
                status={activeRoom.status}
                showNames={showPlayerNames}
                onControl={(ctrl) => sendWs({type: 'move', action: 'control', ...ctrl})}
                onUseItem={() => sendWs({type: 'move', action: 'item'})}
              />
            )}

            {activeRoom.gameType === 'werewolf' && activeRoom.werewolf && (
              <WerewolfBoard
                state={activeRoom.werewolf}
                players={activeRoom.players}
                mySlot={mySlot}
                disabled={isFinished}
                onNightAction={(payload) => sendWs({type: 'move', action: 'night', ...payload})}
                onVote={(target) => sendWs({type: 'move', action: 'vote', target})}
              />
            )}

            {activeRoom.gameType === 'exploding-kittens' && activeRoom.explodingKittens && (
              <ExplodingKittensBoard
                state={activeRoom.explodingKittens}
                players={activeRoom.players}
                mySlot={mySlot}
                turn={activeRoom.turn}
                disabled={isFinished}
                onPlayCard={(cardId, targetSlot) =>
                  sendWs({type: 'move', action: 'play', cardId, targetSlot})
                }
                onDrawCard={() => sendWs({type: 'move', action: 'draw'})}
                onDefuseInsert={(positionFromTop) =>
                  sendWs({type: 'move', action: 'defuse-insert', positionFromTop})
                }
              />
            )}

            {activeRoom.gameType === 'voxel-craft' && (
              <VoxelCraftBoard
                key={activeRoom.code}
                state={activeRoom}
                mySlot={mySlot}
                status={activeRoom.status}
                showNames={showPlayerNames}
                isHost={isHost}
                onRegisterLiveListeners={(poseCb, envCb) => {
                  voxelPoseListenerRef.current = poseCb;
                  voxelEnvListenerRef.current = envCb;
                }}
                onAction={(payload) => sendWs({type: 'move', ...payload})}
              />
            )}

            {/* Admin Test Controls (verified server-side via adminToken) */}
            {adminToken && activeRoom.status === 'playing' && (
              <div className="fixed sm:absolute bottom-3 left-3 z-[90] flex flex-col items-start gap-2 pointer-events-none">
                {adminTestOpen && (
                  <div className="pointer-events-auto w-64 max-w-[calc(100vw-24px)] rounded-2xl bg-slate-950/92 backdrop-blur-md border border-amber-400/50 p-3 text-white shadow-2xl space-y-2.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-black text-amber-300">
                        <FlaskConical className="w-3.5 h-3.5" />
                        Chế độ Test (Admin)
                      </span>
                      <button
                        type="button"
                        onClick={() => setAdminTestOpen(false)}
                        className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
                        aria-label="Đóng bảng Test"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.1);
                        sendWs({type: 'admin-test', action: 'instant-win', adminToken});
                        setAdminTestOpen(false);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black px-3 py-2 shadow-lg hover:brightness-105 active:scale-95 transition cursor-pointer"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      Dịch chuyển về Chiến thắng
                    </button>

                    {(activeRoom.gameType === 'blocky-race' ||
                      activeRoom.gameType === 'snake-vs-worm' ||
                      activeRoom.gameType === 'paper-io') && (
                      <>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-bold text-white/80">
                            <span className="inline-flex items-center gap-1">
                              <Zap className="w-3 h-3 text-lime-300" />
                              Tốc độ di chuyển
                            </span>
                            <span className="text-amber-300 tabular-nums">{adminSpeedMult}×</span>
                          </div>
                          <div className="grid grid-cols-5 gap-1">
                            {[0.5, 1, 2, 3, 5].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  setAdminSpeedMult(m);
                                  sendWs({type: 'admin-test', action: 'speed', mult: m, adminToken});
                                }}
                                className={`rounded-lg py-1 font-bold border transition cursor-pointer ${
                                  adminSpeedMult === m
                                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                                    : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                                }`}
                              >
                                {m}×
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white/80">
                            <MapPin className="w-3 h-3 text-sky-300" />
                            Dịch chuyển nhanh
                          </span>
                          {activeRoom.gameType === 'blocky-race' && activeRoom.blockyRace ? (
                            <div className="grid grid-cols-3 gap-1">
                              {[
                                {label: '25%', u: 0.25},
                                {label: '50%', u: 0.5},
                                {label: '75%', u: 0.75},
                              ].map((pt) => (
                                <button
                                  key={pt.label}
                                  type="button"
                                  onClick={() =>
                                    sendWs({type: 'admin-test', action: 'teleport', u: pt.u, adminToken})
                                  }
                                  className="rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 py-1 font-bold cursor-pointer"
                                >
                                  {pt.label}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  sendWs({type: 'admin-test', action: 'teleport-finish', adminToken})
                                }
                                className="col-span-3 rounded-lg bg-sky-500/80 hover:bg-sky-500 border border-sky-300/60 py-1.5 font-black cursor-pointer"
                              >
                                🏁 Sát vạch đích (Vòng cuối)
                              </button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-3 gap-1">
                              {(() => {
                                const w = activeRoom.snakeArena?.arenaW ?? activeRoom.paperIo?.gridSize ?? 60;
                                const h = activeRoom.snakeArena?.arenaH ?? activeRoom.paperIo?.gridSize ?? 60;
                                return [
                                  {label: 'Giữa', x: w * 0.5, y: h * 0.5},
                                  {label: 'TB', x: w * 0.16, y: h * 0.16},
                                  {label: 'ĐB', x: w * 0.84, y: h * 0.16},
                                  {label: 'TN', x: w * 0.16, y: h * 0.84},
                                  {label: 'ĐN', x: w * 0.84, y: h * 0.84},
                                ].map((pt) => (
                                  <button
                                    key={pt.label}
                                    type="button"
                                    onClick={() =>
                                      sendWs({
                                        type: 'admin-test',
                                        action: 'teleport',
                                        x: pt.x,
                                        y: pt.y,
                                        adminToken,
                                      })
                                    }
                                    className="rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 py-1 font-bold cursor-pointer"
                                  >
                                    {pt.label}
                                  </button>
                                ));
                              })()}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => sendWs({type: 'admin-test', action: 'buff', adminToken})}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/80 hover:bg-emerald-500 border border-emerald-300/50 py-1.5 font-bold cursor-pointer"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          Buff Khiên + Tăng tốc
                        </button>
                      </>
                    )}
                  </div>
                )}

                <div className="pointer-events-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAdminTestOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 backdrop-blur-md border border-amber-400/60 px-3 py-1.5 text-[11px] font-black text-amber-300 shadow-xl hover:bg-slate-900 cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.1);
                      sendWs({type: 'admin-test', action: 'instant-win', adminToken});
                    }}
                    title="Dịch chuyển thẳng về Chiến thắng (Admin Test)"
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-2.5 py-1.5 text-[11px] font-black shadow-xl hover:brightness-105 active:scale-95 transition cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Thắng ngay</span>
                  </button>
                </div>
              </div>
            )}
            </GameFullscreenStage>
          </div>
        )}
      </div>
    );
  }

  const activeCatMeta = MULTIPLAYER_CATEGORIES.find((c) => c.id === selectedCategory);
  const visibleGames = GAME_ORDER.filter((gt) => {
    if (activeCatMeta && !activeCatMeta.gameTypes.includes(gt)) return false;
    if (roomFilter === 'party') return GAME_LABELS[gt].isParty;
    if (roomFilter === 'board') return !GAME_LABELS[gt].isParty;
    return true;
  });

  return (
    <div className="space-y-5">
      {(!embedded || showMultiplayerBanner) && (
        <section className="cartoon-card rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
              <Users className="w-4 h-4" />
              <span>Multiplayer Game · {selectedCategory === null ? 'Chọn mục con' : activeCatMeta?.title}</span>
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[var(--text-primary)] leading-tight">
              {selectedCategory === null ? 'Kho Trò Chơi Trực Tuyến &amp; Phòng Riêng' : activeCatMeta?.subtitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              {selectedCategory === null
                ? 'Bấm vào các mục con bên dưới để chọn loại trò chơi trực tuyến bạn muốn tham gia.'
                : 'Tạo phòng riêng có mật khẩu, phòng chung hoặc tham gia danh sách phòng công khai bên dưới.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.1);
              setShopOpen(true);
            }}
            className="inline-flex items-center gap-2 self-start sm:self-center rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 text-white px-4 py-2.5 text-xs font-extrabold shadow-md hover:brightness-105 cursor-pointer transition whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Shop Skin &amp; Effect</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2 py-0.5 text-[11px] tabular-nums">
              <Coins className="w-3 h-3" />
              {wallet.coins}
            </span>
          </button>
        </section>
      )}

      {selectedCategory === null ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {MULTIPLAYER_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.08);
                setSelectedCategory(cat.id);
                setGameType(cat.gameTypes[0]);
              }}
              className="relative overflow-hidden rounded-3xl aspect-[16/10] sm:aspect-[16/9] text-left cursor-pointer transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98] border-2 border-[var(--border-cartoon)] shadow-lg group"
            >
              <img
                src={cat.bgImg}
                alt={cat.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
              />
              <div className="relative z-10 h-full p-5 flex flex-col justify-end">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl">{cat.glyph}</span>
                  <span className="text-xs font-bold text-white/90 tabular-nums">
                    {cat.count} trò chơi trực tuyến
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black font-display text-white leading-tight">
                  {cat.title}
                </h3>
                <p className="text-xs text-white/80 line-clamp-1 mt-0.5">
                  {cat.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(0.95);
                setSelectedCategory(null);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại các mục con Multiplayer</span>
            </button>
            <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
              {activeCatMeta?.title}
            </span>
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {statusMsg}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Form Tạo Phòng */}
        <form onSubmit={handleCreateRoom} className="lg:col-span-2 cartoon-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold font-display text-[var(--text-primary)] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Tạo phòng chơi trực tuyến</span>
            </h2>
            <div className="flex items-center gap-1.5">
              {([
                {id: 'all', label: 'Tất cả'},
                {id: 'party', label: '2–4 người'},
                {id: 'board', label: '2 người'},
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRoomFilter(f.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                    roomFilter === f.id
                      ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-cartoon)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
              {onOpenPicker && (
                <button
                  type="button"
                  onClick={onOpenPicker}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-primary)] hover:border-[var(--accent-primary)] cursor-pointer transition"
                >
                  <span>Bảng chọn</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {visibleGames.map((gt) => (
              <button
                key={gt}
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.05);
                  setGameType(gt);
                }}
                className={`rounded-2xl border-2 p-3 text-left transition cursor-pointer flex flex-col items-start gap-2 ${
                  gameType === gt
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)] shadow-sm'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/40'
                }`}
              >
                <div className="w-full flex items-start justify-between gap-1">
                  <ChallengeThumbnail id={gt} className="w-11 h-11" />
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${
                      GAME_LABELS[gt].isParty
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                    }`}
                  >
                    {GAME_LABELS[gt].playersTag}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-extrabold">{GAME_LABELS[gt].short}</p>
                  <p className="mt-0.5 text-[10px] leading-snug opacity-80 line-clamp-2">
                    {GAME_LABELS[gt].desc}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 28))}
              placeholder="Biệt danh của bạn"
              className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value.slice(0, 40))}
              placeholder="Tên phòng (VD: Giao lưu cuối tuần)"
              className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>

          {!(gameType === 'voxel-craft' && voxelMode === 'solo') && gameType !== 'cozy-farm' && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-bold cursor-pointer transition ${
                    visibility === 'public'
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>Phòng bình thường</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-bold cursor-pointer transition ${
                    visibility === 'private'
                      ? 'bg-amber-50 border-amber-400 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                  <span>Phòng riêng</span>
                </button>
              </div>

              {visibility === 'private' && (
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={roomPassword}
                    onChange={(e) => setRoomPassword(e.target.value.slice(0, 32))}
                    placeholder="Mật khẩu phòng (không bắt buộc — để trống nếu chỉ dùng mã)"
                    className="w-full rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] pl-10 pr-4 py-2.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  />
                </div>
              )}
            </>
          )}

          {gameType === 'voxel-craft' && (
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)]">
                <span>Chọn chế độ Xây Khối 3D</span>
                <span className="text-[var(--accent-primary)]">
                  {voxelMode === 'solo' ? '1 người · Tự do vô hạn' : 'Nhiều người · Chủ đề 15 phút'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.08);
                    setVoxelMode('solo');
                  }}
                  className={`rounded-xl p-3 text-left border-2 transition cursor-pointer ${
                    voxelMode === 'solo'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                  }`}
                >
                  <p className="text-xs font-extrabold">🧱 Một người chơi (Tự do)</p>
                  <p className="text-[10px] opacity-80 mt-0.5 leading-snug">
                    Xây bất cứ thứ gì trên thế giới mở 80×80, tự động lưu công trình vĩnh viễn.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.08);
                    setVoxelMode('battle');
                  }}
                  className={`rounded-xl p-3 text-left border-2 transition cursor-pointer ${
                    voxelMode === 'battle'
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                  }`}
                >
                  <p className="text-xs font-extrabold">🏆 Nhiều người (Thi đấu chủ đề)</p>
                  <p className="text-[10px] opacity-80 mt-0.5 leading-snug">
                    Máy chủ chọn ngẫu nhiên 1 trong 10 chủ đề. Tối đa 15 phút xây cùng nhau!
                  </p>
                </button>
              </div>
              {voxelMode === 'battle' && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Số người chơi tối đa (2–8)</span>
                    <span className="text-[var(--accent-primary)] tabular-nums">
                      {Math.max(2, Math.min(8, arenaMaxPlayers))} người
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap(1.0 + n * 0.02);
                          setArenaMaxPlayers(n);
                        }}
                        className={`rounded-xl py-1.5 text-xs font-extrabold cursor-pointer ${
                          Math.max(2, Math.min(8, arenaMaxPlayers)) === n
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-cartoon)]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {gameType === 'chess' && (
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)]">
                <span>Chọn biến thể Cờ Vua</span>
                <span className="text-[var(--accent-primary)]">
                  {CHESS_VARIANTS.find((v) => v.id === chessVariant)?.name}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CHESS_VARIANTS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.06);
                      setChessVariant(v.id);
                    }}
                    className={`rounded-xl p-2 text-left border transition cursor-pointer ${
                      chessVariant === v.id
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold leading-tight">{v.short}</p>
                    <p className="text-[9px] opacity-80 mt-0.5 line-clamp-2">{v.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {(gameType === 'paper-io' || gameType === 'snake-vs-worm' || gameType === 'blocky-race') && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    Bản đồ đấu trường
                  </span>
                  <span className="text-[var(--accent-primary)]">
                    {ARENA_MAP_OPTIONS.find((m) => m.id === arenaMapChoice)?.name}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
                  {ARENA_MAP_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.06);
                        setArenaMapChoice(m.id);
                      }}
                      className={`rounded-xl p-1.5 text-center border transition cursor-pointer ${
                        arenaMapChoice === m.id
                          ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40 bg-[var(--bg-surface)]'
                          : 'border-[var(--border-cartoon)] bg-[var(--bg-surface)] opacity-85 hover:opacity-100'
                      }`}
                    >
                      <span
                        className="block w-full h-5 rounded-md mb-1"
                        style={{background: m.swatch}}
                      />
                      <span className="block text-[10px] font-extrabold text-[var(--text-primary)] leading-tight truncate">
                        {m.name}
                      </span>
                      <span className="block text-[9px] font-semibold text-[var(--text-secondary)] leading-tight truncate mt-0.5">
                        {m.effectTag}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Hiệu ứng:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {ARENA_MAP_OPTIONS.find((m) => m.id === arenaMapChoice)?.desc}
                  </strong>
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)]">
                  <span>Số người / Bot tối đa</span>
                  <span className="text-[var(--accent-primary)] tabular-nums">{arenaMaxPlayers} đấu thủ</span>
                </div>
                <div className="grid grid-cols-7 sm:grid-cols-9 gap-1.5">
                  {(gameType === 'blocky-race' ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [4, 5, 6, 7, 8, 9, 10]).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.0 + (n - 2) * 0.03);
                        setArenaMaxPlayers(n);
                      }}
                      className={`rounded-xl py-1.5 text-xs font-extrabold transition cursor-pointer ${
                        arenaMaxPlayers === n
                          ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-cartoon)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {gameType === 'werewolf' && (
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)]">
                <span>Biến thể Ma Sói</span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.06);
                    setWerewolfRandomEvents((v) => !v);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold border cursor-pointer ${
                    werewolfRandomEvents
                      ? 'bg-rose-500/20 border-rose-400 text-rose-500'
                      : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                  }`}
                >
                  {werewolfRandomEvents ? '✨ Sự kiện ngẫu nhiên: BẬT' : 'Sự kiện: TẮT'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    {id: 'classic', name: 'Cơ bản', desc: 'Sói, Dân, Tiên tri, Bảo vệ'},
                    {id: 'full-village', name: 'Đầy đủ', desc: '+ Phù thủy & Thợ săn'},
                    {id: 'chaos', name: 'Hỗn loạn', desc: 'Nhiều Sói & vai trò biến đổi'},
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.05);
                      setWerewolfVariant(v.id);
                    }}
                    className={`rounded-xl p-2 text-left border cursor-pointer ${
                      werewolfVariant === v.id
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold">{v.name}</p>
                    <p className="text-[9px] opacity-80">{v.desc}</p>
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Số người / Bot (5–10)</span>
                  <span className="text-[var(--accent-primary)] tabular-nums">
                    {Math.max(5, Math.min(10, arenaMaxPlayers))} người
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {[5, 6, 7, 8, 9, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.0 + n * 0.02);
                        setArenaMaxPlayers(n);
                      }}
                      className={`rounded-xl py-1.5 text-xs font-extrabold cursor-pointer ${
                        Math.max(5, Math.min(10, arenaMaxPlayers)) === n
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-cartoon)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {gameType === 'exploding-kittens' && (
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-primary)]">
                <span>Số người / Bot Mèo Nổ (2–10)</span>
                <span className="text-[var(--accent-primary)] tabular-nums">{arenaMaxPlayers} người</span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
                {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.0 + n * 0.02);
                      setArenaMaxPlayers(n);
                    }}
                    className={`rounded-xl py-1.5 text-xs font-extrabold cursor-pointer ${
                      arenaMaxPlayers === n
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-cartoon)]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {gameType === 'cozy-farm' && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
              <p className="font-extrabold">🌱 Nông Trại Thư Giãn 2.5D (Tự động lưu &amp; Thăm vườn bạn bè)</p>
              <p className="opacity-85 leading-relaxed">
                Góc nhìn 2.5D xéo từ trên xuống, hỗ trợ trồng 8 loại cây, nuôi gà/bò/cừu, nuôi cá/cua/tôm dưới ao, 3 cửa hàng, thú cưng đi theo, câu cá, chu kỳ ngày–đêm, thời tiết mưa tự tưới và ghé thăm nông trại bạn bè qua mã mời!
              </p>
            </div>
          )}

          <div className={`grid grid-cols-1 ${gameType === 'voxel-craft' || gameType === 'cozy-farm' ? '' : 'sm:grid-cols-2'} gap-2.5`}>
            <button
              type="submit"
              disabled={submitting}
              className="cartoon-btn-primary w-full rounded-2xl py-3 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? 'Đang mở phòng...'
                : gameType === 'cozy-farm'
                  ? '🌱 Vào Nông Trại Mochi 2.5D Ngay'
                  : gameType === 'voxel-craft'
                    ? voxelMode === 'solo'
                      ? 'Vào Thế Giới Tự Do Ngay'
                      : 'Tạo Phòng Thi Đấu Chủ Đề (15p)'
                    : 'Tạo phòng ngay'}
            </button>
            {gameType !== 'voxel-craft' && gameType !== 'cozy-farm' && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  soundEngine.playUiTap(1.1);
                  createRoomRequest(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white py-3 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50 shadow transition"
              >
                <Bot className="w-4 h-4" />
                <span>
                  {gameType === 'paper-io' ||
                  gameType === 'snake-vs-worm' ||
                  gameType === 'blocky-race'
                    ? `Chơi với Bot (${arenaMaxPlayers})`
                    : 'Chơi với Bot'}
                </span>
              </button>
            )}
          </div>
        </form>

        {/* Vào bằng mã phòng */}
        <div className="cartoon-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="text-base font-bold font-display text-[var(--text-primary)]">
              Vào phòng bằng mã
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Dành cho phòng riêng hoặc bạn bè vừa gửi mã <span className="font-bold">RM-XXXX</span>.
            </p>
            <input
              type="text"
              value={joinCode}
              onChange={(e) => {
                setJoinCode(e.target.value.toUpperCase().slice(0, 8));
                setNeedsJoinPass(false);
              }}
              placeholder="VD: RM-4K9A"
              className="w-full rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-sm font-bold tracking-wider text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
            <input
              type="password"
              value={joinPass}
              onChange={(e) => setJoinPass(e.target.value.slice(0, 32))}
              placeholder={needsJoinPass ? 'Nhập mật khẩu phòng (bắt buộc)' : 'Mật khẩu phòng (nếu có)'}
              className={`w-full rounded-2xl bg-[var(--bg-elevated)] border px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] ${
                needsJoinPass ? 'border-amber-400' : 'border-[var(--border-cartoon)]'
              }`}
            />
          </div>

          <button
            type="button"
            disabled={submitting || !joinCode.trim()}
            onClick={() => handleJoinRoom(joinCode, joinPass)}
            className="cartoon-btn-primary w-full rounded-2xl py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Vào phòng
          </button>
        </div>
      </div>

      {/* Danh sách phòng công khai */}
      <section className="cartoon-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold font-display text-[var(--text-primary)]">
            Phòng công khai đang mở ({rooms.length})
          </h2>
          <button
            type="button"
            onClick={() => loadRooms()}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        {!loading && rooms.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-cartoon)] p-8 text-center space-y-1">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              Hiện chưa có phòng công khai nào
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              MochiChill không tạo phòng bot giả. Hãy bấm &ldquo;Tạo phòng ngay&rdquo; ở trên để mời mọi người vào chơi!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rooms.map((r) => (
              <div
                key={r.code}
                className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChallengeThumbnail id={r.gameType} className="w-11 h-11" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[var(--accent-primary)] tabular-nums">
                      {r.code} · {GAME_LABELS[r.gameType]?.short || r.gameType} · {r.playerCount}/{r.maxPlayers} người
                      {r.chessVariant && r.chessVariant !== 'standard'
                        ? ` · ${CHESS_VARIANTS.find((v) => v.id === r.chessVariant)?.short || r.chessVariant}`
                        : ''}
                      {r.mapId ? ` · ${ARENA_MAP_OPTIONS.find((m) => m.id === r.mapId)?.name || r.mapId}` : ''}
                      {r.voxelTheme ? ` · Chủ đề: ${r.voxelTheme}` : ''}
                    </p>
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {r.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      Chủ phòng: {r.hostNickname}
                    </p>
                  </div>
                </div>

                {r.playerCount < r.maxPlayers && r.status !== 'playing' ? (
                  <button
                    type="button"
                    onClick={() => handleJoinRoom(r.code)}
                    className="cartoon-btn-primary rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Vào chơi
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-[var(--text-muted)] shrink-0">
                    {r.status === 'playing' ? 'Đang chơi' : 'Đủ người'}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      </>
      )}

      <ShopModal open={shopOpen} onClose={() => setShopOpen(false)} />
    </div>
  );
};
