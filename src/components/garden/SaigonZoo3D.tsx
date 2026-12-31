import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Backpack,
  Camera,
  Eye,
  FlaskConical,
  Heart,
  Lock,
  MessageCircle,
  Send,
  ShieldAlert,
  Sparkles,
  Thermometer,
  Trophy,
  Unlock,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  createAtmosphericSkyDome,
  createBarkPBR,
  createBokehDotTexture,
  createColonialPlasterPBR,
  createFoliagePBR,
  createGrassPBR,
  createRealisticWaterMaterial,
  createSaigonZooAerialGroundTexture,
  createSoftSmokeTexture,
  createStonePathPBR,
  createTerracottaTilePBR,
  createVolumetricGodRayMaterial,
  detectSoftwareWebGL,
} from '../../utils/cinematicTextures';
import {CinematicFilmOverlay, compositeRawFilmPhoto, type FilmMood} from '../CinematicFilmOverlay';
import {
  buildAncientTree,
  buildAncientTreesInstanced,
  buildColonialGate,
  buildExplorerAvatar,
  buildFoodKiosk,
  buildHungTemple,
  buildMiniatureTrain,
  buildMuseumBuilding,
  buildNPCModel,
  buildRealisticAnimal,
  buildUtilityProp,
} from './SaigonZooModels';
import {
  buildFencedEnclosure,
  buildGlasshouseConservatory,
  EXTRA_ENCLOSURE_SPECS,
  GLASSHOUSE_POS,
  type ButterflyActor,
  type HabitatAnimalActor,
} from './SaigonZooHabitats';
import {getRealAnimalSkinTexture, getCachedAnimalCutoutUrl} from './photoAnimal3D';
import {
  createFirstPersonRig,
  syncAvatarThirdPersonHeldItem,
  type FirstPersonRigController,
} from './ZooFirstPersonRig';
import {
  freezeStaticObject,
  hasLocalAnimalGLB,
  populateReputableNatureGLBs,
  updateAvatarNameplate,
  upgradeAnimalWithGLB,
  upgradeBenchWithGLB,
  upgradeKioskWithGLB,
  upgradeLampPostWithGLB,
  upgradeNPCWithGLB,
  upgradePlayerAvatarWithGLB,
  upgradeShelterWithGLB,
  upgradeStoneBenchWithGLB,
  type FlyingBirdActor,
  type SwimmingActor,
} from './zooGlbLoader';
import {
  getSkinById,
  loadZooPlayerProfile,
  saveZooPlayerProfile,
} from '../../data/zooSkins';
import {ZooSkinModal} from './ZooSkinModal';
import {ZooAnimalAIPanel, type AnimalReactionAnim} from './ZooAnimalAIPanel';
import {
  ZooRoomModal,
  type ZooRoomListEntry,
  type ZooRoomMetaClient,
  type ZooRoomType,
} from './ZooRoomModal';
import {
  getActivityMultiplier,
  getEthologyProfile,
  type AnimalAINeedSnapshot,
  type EthologyAIState,
  type GeminiEthologyDirective,
} from '../../data/zooEthologyAI';
import type {Language} from '../../utils/i18n';
import {
  ZooSmartphone,
  type PhoneAppTab,
  type ZooChatLine,
  type ZooPostcard,
  type ZooRemoteMember,
  type ZooSharedPinClient,
} from './ZooSmartphone';
import type {StreakCompetitionState} from '../../types/hub';
import {
  loadSaigonZooSave,
  MUSEUM_QUIZZES,
  SAIGON_ZOO_ZONES,
  saveSaigonZooSave,
  ZOO_FOOD_ITEMS,
  ZOO_NPCS,
  ZOO_PHOTO_QUESTS,
  ZOO_SPECIES,
  ZOO_STARTER_POINTS,
  ZOO_UTILITY_POINTS,
  ZOO_WORLD_HALF,
  type SaigonZooSave,
  type TimeOfDay,
  type WeatherMode,
  type ZooNpcSpec,
  type ZooZoneSpec,
} from '../../data/saigonZooData';
import {soundEngine} from '../../utils/soundEngine';
import {GameFullscreenStage, useGameStageView} from '../rooms/GameFullscreenStage';

type ViewMode = '3d-back' | '3d-front' | '3d-fp' | '2d-top' | '2d-side';

const VIEW_MODES: Array<{id: ViewMode; label: string}> = [
  {id: '3d-back', label: '3D Sau→Trước'},
  {id: '3d-front', label: '3D Trước→Sau'},
  {id: '3d-fp', label: '3D Thứ nhất'},
  {id: '2d-top', label: '2D Trên'},
  {id: '2d-side', label: '2D Ngang'},
];

interface SaigonZoo3DProps {
  streakState: StreakCompetitionState | null;
  onExit?: () => void;
  adminToken?: string | null;
  language?: Language;
}

const WORLD_STATIONS: Array<{id: 'museum' | 'kiosk-gate' | 'kiosk-park'; kind: 'museum' | 'kiosk'; label: string; emoji: string; x: number; z: number}> = [
  {id: 'museum', kind: 'museum', label: 'Bảo tàng Lịch sử TP.HCM', emoji: '🏛️', x: -24, z: 112},
  {id: 'kiosk-gate', kind: 'kiosk', label: 'Quầy Nước Mía & Thức Ăn', emoji: '🥤', x: 20, z: 108},
  {id: 'kiosk-park', kind: 'kiosk', label: 'Quầy Nước Hồ Sen', emoji: '🥤', x: 24, z: 24},
];

// 12 Interactive Vietnamese Granite Stone Benches (ghế đá công viên có thể ngồi nghỉ ngơi!)
const STONE_BENCH_SPOTS: Array<{id: string; x: number; z: number; rotY: number}> = [
  {id: 'sb-1', x: -6.8, z: 102, rotY: Math.PI / 2},
  {id: 'sb-2', x: 6.8, z: 96, rotY: -Math.PI / 2},
  {id: 'sb-3', x: -6.8, z: 64, rotY: Math.PI / 2},
  {id: 'sb-4', x: 6.8, z: 54, rotY: -Math.PI / 2},
  {id: 'sb-5', x: -21.5, z: 12, rotY: Math.PI / 2},
  {id: 'sb-6', x: 21.5, z: 12, rotY: -Math.PI / 2},
  {id: 'sb-7', x: 0, z: -9.8, rotY: 0},
  {id: 'sb-8', x: 0, z: 33.8, rotY: Math.PI},
  {id: 'sb-9', x: -34, z: 104, rotY: 0.7},
  {id: 'sb-10', x: -40, z: -2, rotY: 0.2},
  {id: 'sb-11', x: 42, z: -4, rotY: -0.2},
  {id: 'sb-12', x: 35, z: 62, rotY: -Math.PI / 2},
];

export const SaigonZoo3D: React.FC<SaigonZoo3DProps> = ({streakState, onExit, adminToken = null, language = 'vi'}) => (
  <GameFullscreenStage
    title={language === 'en' ? 'Saigon Zoo & Botanical Gardens' : 'Thảo Cầm Viên Sài Gòn'}
    subtitle={language === 'en' ? 'Drag to look · Joystick / WASD to move · Click any animal for AI 3D' : 'Vuốt màn hình để xoay góc nhìn · Joystick để di chuyển'}
    preferLandscape
  >
    <SaigonZoo3DInner streakState={streakState} onExit={onExit} adminToken={adminToken} language={language} />
  </GameFullscreenStage>
);

const SaigonZoo3DInner: React.FC<SaigonZoo3DProps> = ({streakState, onExit, adminToken = null, language = 'vi'}) => {
  const isEn = language === 'en';
  const {isFullscreen, isCssRotated} = useGameStageView();
  const isCssRotatedRef = useRef(isCssRotated);
  isCssRotatedRef.current = isCssRotated;
  const resizeRendererRef = useRef<(() => void) | null>(null);
  const [save, setSave] = useState<SaigonZooSave>(() => loadSaigonZooSave());
  const [viewMode, setViewMode] = useState<ViewMode>('3d-back');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [weather, setWeather] = useState<WeatherMode>('clear');
  const [filmGrade, setFilmGrade] = useState(true);

  const [stamina, setStamina] = useState(100);
  const [tempC, setTempC] = useState(29);
  const [inShade, setInShade] = useState(true);
  const [nearZoneId, setNearZoneId] = useState<string | null>('gate');
  const [nearNpcId, setNearNpcId] = useState<string | null>(null);
  const [nearStationId, setNearStationId] = useState<string | null>(null);
  const [openZoneId, setOpenZoneId] = useState<string | null>(null);
  const [openNpc, setOpenNpc] = useState<ZooNpcSpec | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [invOpen, setInvOpen] = useState(false);

  const [photoMode, setPhotoMode] = useState(false);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [doodleFrame, setDoodleFrame] = useState<'none' | 'polaroid' | 'film' | 'capy'>('none');
  const [photoFlash, setPhotoFlash] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneTab, setPhoneTab] = useState<PhoneAppTab>('map');
  const [heldItemId, setHeldItemId] = useState<string | null>(null);
  const [hoveredInvItem, setHoveredInvItem] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [museumOpen, setMuseumOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminSpeed, setAdminSpeed] = useState(1);
  const [adminCoordX, setAdminCoordX] = useState('0');
  const [adminCoordZ, setAdminCoordZ] = useState('0');
  const [victoryOpen, setVictoryOpen] = useState(false);
  const [monkeyGame, setMonkeyGame] = useState<{active: boolean; score: number; timeLeft: number; side: 'left' | 'right'}>({
    active: false,
    score: 0,
    timeLeft: 0,
    side: 'left',
  });
  const [isTouch, setIsTouch] = useState(false);
  const [joyKnob, setJoyKnob] = useState({x: 0, y: 0});
  const [playerPosHud, setPlayerPosHud] = useState({x: 0, z: 108});
  const [speciesPhotoUrls, setSpeciesPhotoUrls] = useState<Record<string, string>>({});

  // Player Profile: Custom Name & 3D Skin Folder
  const initialProfile = useMemo(() => loadZooPlayerProfile(), []);
  const [skinModalOpen, setSkinModalOpen] = useState(false);
  const [playerSkinId, setPlayerSkinId] = useState<string>(initialProfile.skinId);

  // Stone Bench Sitting State
  const [nearBenchId, setNearBenchId] = useState<string | null>(null);
  const [sittingBenchId, setSittingBenchId] = useState<string | null>(null);
  const nearBenchRef = useRef<string | null>(null);
  const sittingBenchRef = useRef<string | null>(null);

  // 3D Animal AI Interaction & Autonomous Ethology State
  const [nearAnimalSpId, setNearAnimalSpId] = useState<string | null>(null);
  const [aiAnimalSpId, setAiAnimalSpId] = useState<string | null>(null);
  const aiAnimalIdRef = useRef<string | null>(null);
  aiAnimalIdRef.current = aiAnimalSpId;
  const [aiLiveStatus, setAiLiveStatus] = useState<AnimalAINeedSnapshot | null>(null);
  const nearAnimalSpRef = useRef<string | null>(null);
  const animalReactionRef = useRef<{spId: string; anim: AnimalReactionAnim; until: number; label: string} | null>(null);
  const animalStatusMapRef = useRef<Record<string, AnimalAINeedSnapshot>>({});
  const geminiEthologyRef = useRef<Record<string, GeminiEthologyDirective>>({});
  const manualFeedPulseRef = useRef<{spId: string; at: number} | null>(null);

  useEffect(() => {
    setAiLiveStatus(aiAnimalSpId ? (animalStatusMapRef.current[aiAnimalSpId] ?? null) : null);
  }, [aiAnimalSpId]);

  // Live Free-Text Chat Drawer State
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [liveChatInput, setLiveChatInput] = useState('');

  // 3-Tier Multiplayer State: Private (2-10P pass), Shared (2-10P open), Public Low-Perf (24P no-invite)
  const DEFAULT_PUBLIC_META: ZooRoomMetaClient = {
    code: 'SGZOO',
    title: 'Sảnh Công Cộng Thảo Cầm Viên (24P)',
    roomType: 'public-lowperf',
    maxPlayers: 24,
    hasPassword: false,
    allowInvite: false,
    lowPerf: true,
  };
  const [mpConnected, setMpConnected] = useState(false);
  const [mpRoomCode, setMpRoomCode] = useState('SGZOO');
  const [roomMeta, setRoomMeta] = useState<ZooRoomMetaClient>(DEFAULT_PUBLIC_META);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [zooRoomsList, setZooRoomsList] = useState<ZooRoomListEntry[]>([]);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [mpName, setMpName] = useState(initialProfile.name);
  const [mpMembers, setMpMembers] = useState<ZooRemoteMember[]>([]);
  const [mpPins, setMpPins] = useState<ZooSharedPinClient[]>([]);
  const [mpChat, setMpChat] = useState<ZooChatLine[]>([]);
  const [mpPostcards, setMpPostcards] = useState<ZooPostcard[]>([]);

  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderFrameNowRef = useRef<(() => void) | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const closeRoomModalOnJoinRef = useRef(false);
  const safeSendZooWs = (payload: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };
  const selfIdRef = useRef<string>(`p_${Math.random().toString(36).slice(2, 9)}`);
  const mpNameRef = useRef(initialProfile.name);
  const playerSkinRef = useRef(initialProfile.skinId);
  const mpRoomRef = useRef('SGZOO');
  const mpPasswordRef = useRef<string | undefined>(undefined);
  const lowPerfModeRef = useRef<boolean>(true);
  const animalWorldPosRef = useRef<Array<{spId: string; x: number; z: number}>>([]);

  const playerRef = useRef({x: 0, z: 106, vx: 0, vz: 0, yaw: Math.PI, bob: 0});
  const lookRef = useRef({yaw: Math.PI, pitch: 0.22});
  const dragLookRef = useRef<{id: number; lastX: number; lastY: number; moved: number} | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({dx: 0, dy: 0});
  const joyOriginRef = useRef<{id: number; cx: number; cy: number} | null>(null);
  const nearZoneRef = useRef<string | null>('gate');
  const nearNpcRef = useRef<string | null>(null);
  const nearStationRef = useRef<string | null>(null);
  const isTouchRef = useRef(false);
  const timeRef = useRef<TimeOfDay>(timeOfDay);
  const weatherRef = useRef<WeatherMode>(weather);
  const viewModeRef = useRef<ViewMode>(viewMode);
  const zoomRef = useRef(1);
  const staminaRef = useRef(100);
  const tempRef = useRef(29);
  const statTickRef = useRef(0);
  const lastHudSnapRef = useRef({stamina: -1, temp: -1, shade: true, px: 99999, pz: 99999});
  const onFootAccumRef = useRef(0);
  const monkeyCooldownRef = useRef(0);
  const saveRef = useRef(save);
  const mpMembersRef = useRef<ZooRemoteMember[]>([]);
  const mpPinsRef = useRef<ZooSharedPinClient[]>([]);
  const mpSendTickRef = useRef(0);
  const adminSpeedMultRef = useRef(1);
  const heldItemRef = useRef<string | null>(null);
  const invOpenRef = useRef(false);
  const phoneOpenRef = useRef(false);
  const prevViewModeRef = useRef<ViewMode | null>(null);
  const pointerNDCRef = useRef({x: 0.2, y: 0.1});
  const hoveredInvItemRef = useRef<string | null>(null);
  const fpRigRef = useRef<FirstPersonRigController | null>(null);

  timeRef.current = timeOfDay;
  weatherRef.current = weather;
  viewModeRef.current = viewMode;
  zoomRef.current = photoMode ? photoZoom : 1;
  saveRef.current = save;
  mpMembersRef.current = mpMembers;
  mpPinsRef.current = mpPins;
  mpNameRef.current = mpName;
  playerSkinRef.current = playerSkinId;
  mpRoomRef.current = mpRoomCode;
  adminSpeedMultRef.current = adminSpeed;
  heldItemRef.current = heldItemId;
  invOpenRef.current = invOpen;
  phoneOpenRef.current = phoneOpen;

  // Automatically switch to First-Person 3D whenever Phone or Backpack opens (restore previous view on close)
  useEffect(() => {
    const anyDeviceOpen = phoneOpen || invOpen;
    if (anyDeviceOpen) {
      if (prevViewModeRef.current === null) {
        prevViewModeRef.current = viewModeRef.current;
      }
      if (viewModeRef.current !== '3d-fp') {
        setViewMode('3d-fp');
      }
    } else if (prevViewModeRef.current !== null) {
      const restore = prevViewModeRef.current;
      prevViewModeRef.current = null;
      if (restore !== '3d-fp') {
        setViewMode(restore);
      }
    }
    if (!invOpen && hoveredInvItemRef.current !== null) {
      hoveredInvItemRef.current = null;
      setHoveredInvItem(null);
      fpRigRef.current?.setHovered(null);
    }
  }, [phoneOpen, invOpen]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3400);
  };

  useEffect(() => {
    const check = () => {
      const t =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches;
      setIsTouch(t);
      isTouchRef.current = t;
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const updateSave = (fn: (prev: SaigonZooSave) => SaigonZooSave) => {
    setSave((prev) => {
      const next = fn(prev);
      saveSaigonZooSave(next);
      return next;
    });
  };

  const availablePoints = Math.max(
    0,
    (streakState?.competitionScore ?? 0) +
      (streakState?.totalDays ?? 0) * 15 +
      ZOO_STARTER_POINTS +
      save.bonusPoints -
      save.spentPoints,
  );

  const applyRoomMetaFromServer = (meta: ZooRoomMetaClient | undefined) => {
    if (!meta) return;
    setRoomMeta(meta);
    setMpRoomCode(meta.code);
    mpRoomRef.current = meta.code;
    lowPerfModeRef.current = Boolean(meta.lowPerf);
  };

  // ===== 3-TIER WEBSOCKET MULTIPLAYER (Private 2-10P, Shared 2-10P, Public Low-Perf 24P) =====
  const connectZooMp = (
    roomCode: string,
    displayName: string,
    skinOverride?: string,
    silent = false,
    password?: string,
    createPayload?: {roomType: ZooRoomType; title: string; maxPlayers: number; password?: string},
  ) => {
    setRoomError(null);
    const chosenSkinId = skinOverride ?? playerSkinRef.current;
    const skinObj = getSkinById(chosenSkinId);
    mpPasswordRef.current = createPayload?.password ?? password;

    const sendRoomAction = (socket: WebSocket) => {
      if (createPayload) {
        socket.send(
          JSON.stringify({
            type: 'zoo:create',
            roomType: createPayload.roomType,
            title: createPayload.title,
            maxPlayers: createPayload.maxPlayers,
            password: createPayload.password,
            name: displayName,
            color: skinObj.accentColor,
            skinId: chosenSkinId,
            memberId: selfIdRef.current,
            x: playerRef.current.x,
            z: playerRef.current.z,
            yaw: playerRef.current.yaw,
            sitting: Boolean(sittingBenchRef.current),
            score: saveRef.current.bonusPoints,
            rareCount: saveRef.current.unlockedSpecies.length,
            onFootMeters: saveRef.current.onFootMeters,
          }),
        );
      } else {
        socket.send(
          JSON.stringify({
            type: 'zoo:join',
            roomCode,
            password: password ?? mpPasswordRef.current,
            name: displayName,
            color: skinObj.accentColor,
            skinId: chosenSkinId,
            memberId: selfIdRef.current,
            x: playerRef.current.x,
            z: playerRef.current.z,
            yaw: playerRef.current.yaw,
            sitting: Boolean(sittingBenchRef.current),
            score: saveRef.current.bonusPoints,
            rareCount: saveRef.current.unlockedSpecies.length,
            onFootMeters: saveRef.current.onFootMeters,
          }),
        );
      }
      setMpName(displayName);
      if (!silent) {
        showToast(
          createPayload
            ? isEn
              ? `🌐 Creating ${createPayload.roomType} room...`
              : `🌐 Đang tạo phòng mới...`
            : isEn
              ? `🌐 Connecting to room ${roomCode}...`
              : `🌐 Đang kết nối phòng ${roomCode}...`,
        );
      }
    };

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      sendRoomAction(wsRef.current);
      return;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/rooms`);
    wsRef.current = ws;

    ws.onopen = () => {
      setMpConnected(true);
      sendRoomAction(ws);
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data));
        if (msg.type === 'zoo:rooms' && Array.isArray(msg.rooms)) {
          setZooRoomsList(msg.rooms as ZooRoomListEntry[]);
        } else if (msg.type === 'zoo:state' || msg.type === 'zoo:presence') {
          if (msg.roomMeta) applyRoomMetaFromServer(msg.roomMeta as ZooRoomMetaClient);
          if (msg.type === 'zoo:state') {
            setRoomError(null);
            if (closeRoomModalOnJoinRef.current) {
              closeRoomModalOnJoinRef.current = false;
              setRoomModalOpen(false);
            }
          }
          if (Array.isArray(msg.members)) setMpMembers(msg.members);
          if (Array.isArray(msg.pins)) setMpPins(msg.pins);
          if (Array.isArray(msg.chatHistory)) {
            setMpChat(
              msg.chatHistory.map((c: {fromName: string; text: string; dist?: number; at?: number}) => ({
                fromName: c.fromName,
                text: c.text,
                dist: c.dist ?? 0,
                at: c.at ?? Date.now(),
              })),
            );
          }
          if (msg.systemNote) showToast(`👥 ${msg.systemNote}`);
        } else if (msg.type === 'zoo:chat') {
          setMpChat((prev) => [
            ...prev.slice(-39),
            {fromName: msg.fromName, text: msg.text, dist: msg.dist ?? 0, at: msg.at ?? Date.now()},
          ]);
        } else if (msg.type === 'zoo:pin' && Array.isArray(msg.pins)) {
          setMpPins(msg.pins);
          if (msg.pin) showToast(`📍 ${msg.pin.byName} đã ghim: ${msg.pin.label}`);
        } else if (msg.type === 'zoo:water-buff') {
          staminaRef.current = Math.min(100, staminaRef.current + 35);
          tempRef.current = Math.max(24, tempRef.current - 12);
          setStamina(Math.round(staminaRef.current));
          setTempC(Math.round(tempRef.current));
          soundEngine.playCelebrate();
          showToast(`💧 ${msg.fromName} vừa tiếp nước mát cho bạn (+35 TL, -12°C)!`);
        } else if (msg.type === 'zoo:postcard') {
          setMpPostcards((prev) => [
            ...prev.slice(-7),
            {fromName: msg.fromName, speciesName: msg.speciesName, dataUrl: msg.dataUrl, at: msg.at},
          ]);
          showToast(`📮 Bưu thiếp mới từ ${msg.fromName}: ${msg.speciesName}`);
        } else if (msg.type === 'zoo:error') {
          closeRoomModalOnJoinRef.current = false;
          const errText = String(msg.error || 'Không thể vào phòng.');
          setRoomError(errText);
          showToast(`⚠️ ${errText}`);
          if (msg.code === 'WRONG_PASSWORD' || msg.code === 'ROOM_FULL') {
            setRoomModalOpen(true);
          }
        }
      } catch {
        // ignore malformed packet
      }
    };

    ws.onclose = () => {
      setMpConnected(false);
    };
  };

  const refreshZooRooms = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({type: 'zoo:list-rooms'}));
    }
  };

  const leaveZooMp = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({type: 'zoo:leave'}));
    }
    wsRef.current?.close();
    wsRef.current = null;
    mpRoomRef.current = 'SGZOO';
    mpPasswordRef.current = undefined;
    setRoomMeta(DEFAULT_PUBLIC_META);
    setMpRoomCode('SGZOO');
    lowPerfModeRef.current = true;
    setMpConnected(false);
    setMpMembers([]);
  };

  const sendLiveChat = (rawText: string) => {
    const clean = rawText.trim().slice(0, 240);
    if (!clean) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({type: 'zoo:chat', text: clean}));
    } else {
      showToast(isEn ? 'Reconnecting to server...' : 'Đang kết nối lại server chat...');
    }
  };

  const handleSaveProfile = (nextName: string, nextSkinId: string) => {
    const cleanName = nextName.trim().slice(0, 24) || (isEn ? 'Explorer' : 'Du khách');
    setMpName(cleanName);
    setPlayerSkinId(nextSkinId);
    saveZooPlayerProfile({name: cleanName, skinId: nextSkinId});
    const skinObj = getSkinById(nextSkinId);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'zoo:update-profile',
          name: cleanName,
          skinId: nextSkinId,
          color: skinObj.accentColor,
        }),
      );
    }
    soundEngine.playCelebrate();
    showToast(
      isEn
        ? `✨ Updated name "${cleanName}" & skin ${skinObj.nameEn}!`
        : `✨ Đã đổi tên "${cleanName}" & skin ${skinObj.name}!`,
    );
  };

  // Auto-join the live public Saigon Zoo server (24P low-perf) on mount + reconnect automatically
  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | null = null;
    const ensureConnected = () => {
      if (cancelled) return;
      if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
        connectZooMp(mpRoomRef.current || 'SGZOO', mpNameRef.current, playerSkinRef.current, true, mpPasswordRef.current);
      }
      retryTimer = window.setTimeout(ensureConnected, 4500);
    };
    ensureConnected();
    return () => {
      cancelled = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      wsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gemini Wildlife Ethology AI Schedule sync (runs silently on time/weather transitions)
  useEffect(() => {
    let aborted = false;
    const fetchEthology = async () => {
      try {
        const resp = await fetch('/api/zoo/ethology-ai', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            timeOfDay,
            weather,
            speciesList: ZOO_SPECIES.map((s) => ({
              id: s.id,
              name: s.name,
              diet: getEthologyProfile(s.id).dietLabelEn,
            })),
          }),
        });
        if (!resp.ok || aborted) return;
        const data = (await resp.json()) as {directives?: GeminiEthologyDirective[]};
        if (aborted || !Array.isArray(data.directives)) return;
        const nextMap: Record<string, GeminiEthologyDirective> = {};
        for (const d of data.directives) {
          if (d?.spId) nextMap[d.spId] = d;
        }
        geminiEthologyRef.current = nextMap;
      } catch {
        // Silent fallback to built-in scientific ethology profiles
      }
    };
    void fetchEthology();
    return () => {
      aborted = true;
    };
  }, [timeOfDay, weather]);

  // Occasional sudden Saigon rain shower (~55s)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (Math.random() < 0.3) {
        setWeather((w) => {
          const next = w === 'clear' ? 'rain' : 'clear';
          showToast(
            next === 'rain'
              ? '🌧️ Mưa rào bất chợt! Mở Smartphone (M) xem Radar & ghé mái che gần nhất.'
              : '☀️ Trời tạnh ráo, nắng xuyên tán đại thụ dầu thật đẹp!',
          );
          return next;
        });
      }
    }, 55000);
    return () => window.clearInterval(id);
  }, []);

  // Keyboard controls: WASD / Arrows, Shift sprint, E interact, P photo, M smartphone
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        e.preventDefault();
        keysRef.current.add(k);
      }
      if (k === 'e' && !photoMode) {
        e.preventDefault();
        if (sittingBenchRef.current) {
          sittingBenchRef.current = null;
          setSittingBenchId(null);
          soundEngine.playUiTap(0.95);
          return;
        }
        if (nearBenchRef.current) {
          const b = STONE_BENCH_SPOTS.find((sb) => sb.id === nearBenchRef.current);
          if (b) {
            playerRef.current.x = b.x;
            playerRef.current.z = b.z;
            playerRef.current.vx = 0;
            playerRef.current.vz = 0;
            playerRef.current.yaw = b.rotY;
            sittingBenchRef.current = b.id;
            setSittingBenchId(b.id);
            soundEngine.playUiTap(1.12);
            showToast(isEn ? '🪑 Sitting on stone bench — recovering stamina!' : '🪑 Đã ngồi nghỉ trên ghế đá — đang hồi thể lực!');
            return;
          }
        }
        if (nearStationRef.current) {
          const st = WORLD_STATIONS.find((s) => s.id === nearStationRef.current);
          if (st?.kind === 'museum') {
            soundEngine.playUiTap(1.1);
            setMuseumOpen(true);
            return;
          }
          if (st?.kind === 'kiosk') {
            soundEngine.playUiTap(1.1);
            setShopOpen(true);
            return;
          }
        }
        if (nearNpcRef.current) {
          const npc = ZOO_NPCS.find((n) => n.id === nearNpcRef.current);
          if (npc) {
            soundEngine.playUiTap(1.1);
            setOpenNpc(npc);
            if (npc.role === 'guard' && !saveRef.current.shortcutUnlocked) {
              updateSave((s) => ({...s, shortcutUnlocked: true}));
              showToast('🔓 Bác Bảo Vệ đã mở lối tắt bí mật Đền Hùng ↔ Mèo Lớn!');
            }
            return;
          }
        }
        if (nearZoneRef.current) {
          soundEngine.playUiTap(1.1);
          setOpenZoneId(nearZoneRef.current);
        }
      }
      if (k === 'f' && !photoMode && nearAnimalSpRef.current) {
        e.preventDefault();
        soundEngine.playUiTap(1.15);
        setAiAnimalSpId(nearAnimalSpRef.current);
      }
      if (k === 'p') setPhotoMode((v) => !v);
      if (k === 'm') setPhoneOpen((v) => !v);
      if (k === 'i' || k === 'b') setInvOpen((v) => !v);
      if (k === 'escape') {
        setOpenZoneId(null);
        setOpenNpc(null);
        setShopOpen(false);
        setInvOpen(false);
        setPhotoMode(false);
        setPhoneOpen(false);
        setMuseumOpen(false);
        setAiAnimalSpId(null);
        setSkinModalOpen(false);
        setChatDrawerOpen(false);
      }
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [photoMode]);

  // Monkey Dodge Mini-Game timer
  useEffect(() => {
    if (!monkeyGame.active) return;
    const t = window.setInterval(() => {
      setMonkeyGame((prev) => {
        if (!prev.active) return prev;
        if (prev.timeLeft <= 1) {
          const earned = prev.score * 5;
          if (earned > 0) {
            updateSave((s) => ({...s, bonusPoints: s.bonusPoints + earned}));
            soundEngine.playCelebrate();
            showToast(`🐒 Giữ đồ thành công trước bầy khỉ! +${earned}đ!`);
          }
          return {...prev, active: false, timeLeft: 0};
        }
        return {...prev, timeLeft: prev.timeLeft - 1, side: Math.random() < 0.5 ? 'left' : 'right'};
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [monkeyGame.active]);

  const stepWorld = (dt: number) => {
    const keys = keysRef.current;
    let mx = joyRef.current.dx;
    let mz = joyRef.current.dy;
    if (keys.has('w') || keys.has('arrowup')) mz -= 1;
    if (keys.has('s') || keys.has('arrowdown')) mz += 1;
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;

    const p = playerRef.current;
    const len = Math.hypot(mx, mz);

    // Moving while seated on a stone bench automatically stands up smoothly!
    if (sittingBenchRef.current && len > 0.25) {
      sittingBenchRef.current = null;
      setSittingBenchId(null);
    }

    const isSeated = Boolean(sittingBenchRef.current);
    const sprinting = !isSeated && keys.has('shift') && staminaRef.current > 18;
    const speedBase = (staminaRef.current < 16 ? 3.2 : sprinting ? 9.6 : 5.6) * adminSpeedMultRef.current;

    // Camera-relative movement! Pushing joystick/W forward walks toward where you swiped to look!
    const lookYaw = lookRef.current.yaw;
    const fwdX = Math.sin(lookYaw);
    const fwdZ = Math.cos(lookYaw);
    const rightX = -Math.cos(lookYaw);
    const rightZ = Math.sin(lookYaw);
    const moveFwd = -mz;
    const moveRight = mx;
    const worldDx = fwdX * moveFwd + rightX * moveRight;
    const worldDz = fwdZ * moveFwd + rightZ * moveRight;
    const wLen = Math.hypot(worldDx, worldDz);

    const targetVx = !isSeated && len > 0.05 && wLen > 0.01 ? (worldDx / wLen) * speedBase * Math.min(1, len) : 0;
    const targetVz = !isSeated && len > 0.05 && wLen > 0.01 ? (worldDz / wLen) * speedBase * Math.min(1, len) : 0;

    // Wet rain cobblestone reduces traction!
    const traction = weatherRef.current === 'rain' ? 2.9 : 11.0;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * traction);
    p.vz += (targetVz - p.vz) * Math.min(1, dt * traction);
    const prevX = p.x;
    const prevZ = p.z;
    if (!isSeated) {
      p.x = Math.max(-ZOO_WORLD_HALF + 8, Math.min(ZOO_WORLD_HALF - 8, p.x + p.vx * dt));
      p.z = Math.max(-ZOO_WORLD_HALF + 8, Math.min(ZOO_WORLD_HALF - 8, p.z + p.vz * dt));
    }
    const moved = isSeated ? 0 : Math.hypot(p.x - prevX, p.z - prevZ);
    onFootAccumRef.current += moved;
    if (moved > 0.02) {
      p.yaw = Math.atan2(p.vx, p.vz);
      p.bob += dt * (sprinting ? 14 : 9.5);
    }

    // Check proximity to interactive Stone Benches (squared distance avoids sqrt!)
    let bestBench: string | null = null;
    let bestBenchD2 = 4.8 * 4.8;
    for (let i = 0; i < STONE_BENCH_SPOTS.length; i++) {
      const sb = STONE_BENCH_SPOTS[i];
      const dx = p.x - sb.x;
      const dz = p.z - sb.z;
      const bd2 = dx * dx + dz * dz;
      if (bd2 < bestBenchD2) {
        bestBenchD2 = bd2;
        bestBench = sb.id;
      }
    }
    if (bestBench !== nearBenchRef.current) {
      nearBenchRef.current = bestBench;
      setNearBenchId(bestBench);
    }

    // Check proximity to nearest 3D animal for quick AI chat [F]
    let bestAnimSp: string | null = null;
    let bestAnimD2 = 12.5 * 12.5;
    const animCoords = animalWorldPosRef.current;
    for (let i = 0; i < animCoords.length; i++) {
      const aw = animCoords[i];
      const dx = p.x - aw.x;
      const dz = p.z - aw.z;
      const ad2 = dx * dx + dz * dz;
      if (ad2 < bestAnimD2) {
        bestAnimD2 = ad2;
        bestAnimSp = aw.spId;
      }
    }
    if (bestAnimSp !== nearAnimalSpRef.current) {
      nearAnimalSpRef.current = bestAnimSp;
      setNearAnimalSpId(bestAnimSp);
    }

    // Check proximity to physical in-world Museum & Food Kiosk stalls
    let bestSt: string | null = null;
    let bestStD2 = 12.5 * 12.5;
    for (let i = 0; i < WORLD_STATIONS.length; i++) {
      const st = WORLD_STATIONS[i];
      const dx = p.x - st.x;
      const dz = p.z - st.z;
      const sd2 = dx * dx + dz * dz;
      if (sd2 < bestStD2) {
        bestStD2 = sd2;
        bestSt = st.id;
      }
    }
    if (bestSt !== nearStationRef.current) {
      nearStationRef.current = bestSt;
      setNearStationId(bestSt);
    }

    // Nearest zone, shade & utility shelter check
    let closest: ZooZoneSpec | null = null;
    let bestD2 = Infinity;
    let shadedNow = false;
    for (let i = 0; i < SAIGON_ZOO_ZONES.length; i++) {
      const z = SAIGON_ZOO_ZONES[i];
      const dx = p.x - z.x;
      const dz = p.z - z.z;
      const d2 = dx * dx + dz * dz;
      if (z.shaded && d2 <= z.radius * z.radius) shadedNow = true;
      const lim = z.radius + 4;
      if (d2 <= lim * lim && d2 < bestD2) {
        bestD2 = d2;
        closest = z;
      }
    }
    for (let i = 0; i < ZOO_UTILITY_POINTS.length; i++) {
      const u = ZOO_UTILITY_POINTS[i];
      const dx = p.x - u.x;
      const dz = p.z - u.z;
      const d2 = dx * dx + dz * dz;
      if (u.kind === 'shelter' && d2 < 7.5 * 7.5) shadedNow = true;
      if (u.kind === 'water_pt' && d2 < 5.5 * 5.5) {
        staminaRef.current = Math.min(100, staminaRef.current + dt * 12);
        tempRef.current = Math.max(24, tempRef.current - dt * 3);
      }
    }

    // Nearest NPC check + monkey raider snatch risk!
    let closestNpc: ZooNpcSpec | null = null;
    let bestNpcD2 = 9.5 * 9.5;
    for (let i = 0; i < ZOO_NPCS.length; i++) {
      const n = ZOO_NPCS[i];
      const dx = p.x - n.x;
      const dz = p.z - n.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestNpcD2) {
        bestNpcD2 = d2;
        closestNpc = n;
      }
    }
    const bestNpcD = Math.sqrt(bestNpcD2);
    if (monkeyCooldownRef.current > 0) monkeyCooldownRef.current -= dt;
    if (closestNpc?.role === 'monkey-raider' && bestNpcD < 6.5 && monkeyCooldownRef.current <= 0) {
      const inv = saveRef.current.inventory;
      const bait = ZOO_FOOD_ITEMS.find((it) => it.monkeyBait && (inv[it.id] ?? 0) > 0);
      if (bait) {
        monkeyCooldownRef.current = 18;
        updateSave((s) => ({...s, inventory: {...s.inventory, [bait.id]: Math.max(0, (s.inventory[bait.id] ?? 1) - 1)}}));
        soundEngine.playUiTap(0.75);
        showToast(`🙈 Khỉ đầu đàn vừa giật mất 1 ${bait.emoji} ${bait.name}! Hãy cất đồ ăn hoặc chơi mini-game né khỉ!`);
      }
    }

    const nextZId = closest?.id ?? null;
    if (nextZId !== nearZoneRef.current) {
      nearZoneRef.current = nextZId;
      setNearZoneId(nextZId);
    }
    const nextNId = closestNpc?.id ?? null;
    if (nextNId !== nearNpcRef.current) {
      nearNpcRef.current = nextNId;
      setNearNpcId(nextNId);
    }

    // Temp & Stamina simulation
    const moving = moved > 0.01;
    const targetTemp =
      weatherRef.current === 'rain'
        ? 24
        : timeRef.current === 'noon'
          ? shadedNow
            ? 29
            : 39
          : timeRef.current === 'morning'
            ? shadedNow
              ? 25
              : 29
            : shadedNow
              ? 26
              : 31;
    tempRef.current += (targetTemp - tempRef.current) * Math.min(1, dt * 0.35);
    const stDelta = sittingBenchRef.current
      ? 12.5
      : shadedNow
        ? 6.2
        : moving
          ? (sprinting ? -5.0 : -1.8) - (tempRef.current > 35 ? 3.2 : 0)
          : 1.5;
    staminaRef.current = Math.max(10, Math.min(100, staminaRef.current + stDelta * dt));
    if (sittingBenchRef.current) {
      tempRef.current = Math.max(24, tempRef.current - dt * 1.4);
    }

    statTickRef.current += dt;
    if (statTickRef.current >= 0.45) {
      statTickRef.current = 0;
      const nextSt = Math.round(staminaRef.current);
      const nextTemp = Math.round(tempRef.current);
      const nextPx = Math.round(p.x);
      const nextPz = Math.round(p.z);
      const prevHud = lastHudSnapRef.current;
      if (prevHud.stamina !== nextSt) {
        prevHud.stamina = nextSt;
        setStamina(nextSt);
      }
      if (prevHud.temp !== nextTemp) {
        prevHud.temp = nextTemp;
        setTempC(nextTemp);
      }
      if (prevHud.shade !== shadedNow) {
        prevHud.shade = shadedNow;
        setInShade(shadedNow);
      }
      if (prevHud.px !== nextPx || prevHud.pz !== nextPz) {
        prevHud.px = nextPx;
        prevHud.pz = nextPz;
        setPlayerPosHud({x: nextPx, z: nextPz});
      }
      if (aiAnimalIdRef.current) {
        const snap = animalStatusMapRef.current[aiAnimalIdRef.current];
        if (snap) setAiLiveStatus(snap);
      }
      if (onFootAccumRef.current >= 2.5) {
        const deltaM = onFootAccumRef.current;
        onFootAccumRef.current = 0;
        updateSave((s) => ({...s, onFootMeters: s.onFootMeters + deltaM}));
      }
    }

    // Sync real WebSocket position & sitting state at ~6Hz
    mpSendTickRef.current += dt;
    if (mpSendTickRef.current >= 0.16 && wsRef.current?.readyState === WebSocket.OPEN) {
      mpSendTickRef.current = 0;
      wsRef.current.send(
        JSON.stringify({
          type: 'zoo:pos',
          x: p.x,
          z: p.z,
          yaw: p.yaw,
          sitting: Boolean(sittingBenchRef.current),
          score: saveRef.current.bonusPoints,
          rareCount: saveRef.current.unlockedSpecies.length,
          onFootMeters: saveRef.current.onFootMeters,
        }),
      );
    }
  };

  // ===== MASSIVE 440×440m PHOTOREALISTIC 3D SCENE =====
  const is3D = viewMode.startsWith('3d');
  useEffect(() => {
    if (!is3D) return;
    const el = threeMountRef.current;
    if (!el) return;
    const w = el.clientWidth || 760;
    const h = el.clientHeight || 520;
    const isSoftwareGl = detectSoftwareWebGL();
    const isLowPerfInit = lowPerfModeRef.current;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#c9d8dc', 0.0068);

    const camera = new THREE.PerspectiveCamera(48, w / h, 0.25, isLowPerfInit ? 185 : 285);
    const maxGpuDpr = Math.min(window.devicePixelRatio || 1, 1.35);
    let currentDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.15);
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
      stencil: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isLowPerfInit ? 0.9 : currentDpr);
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl && !isLowPerfInit;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    el.appendChild(renderer.domElement);
    webglCanvasRef.current = renderer.domElement;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const skyDome = createAtmosphericSkyDome(340);
    scene.add(skyDome.mesh);

    const grassPBR = createGrassPBR(42, 42);
    const aerialGroundTex = createSaigonZooAerialGroundTexture();
    const roadPBR = createStonePathPBR(3, 40);
    const barkPBR = createBarkPBR();
    const foliagePBR = createFoliagePBR();
    const plasterPBR = createColonialPlasterPBR('#d8bc78');
    const tilePBR = createTerracottaTilePBR();
    const smokeTex = createSoftSmokeTexture();
    const bokehTex = createBokehDotTexture();

    const hemi = new THREE.HemisphereLight('#e6f4ff', '#2c3d22', 0.92);
    const sun = new THREE.DirectionalLight('#ffeed0', 2.6);
    const sunDirOffset = new THREE.Vector3(72, 68, 42);
    const shadowHalfExtent = 46;
    const shadowMapSize = 1024;
    sun.position.set(110, 92, 70);
    sun.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      sun.shadow.radius = 1.6;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 210;
      sun.shadow.camera.left = -shadowHalfExtent;
      sun.shadow.camera.right = shadowHalfExtent;
      sun.shadow.camera.top = shadowHalfExtent;
      sun.shadow.camera.bottom = -shadowHalfExtent;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.04;
    }
    const rim = new THREE.DirectionalLight('#8bb8d9', 0.62);
    rim.position.set(-100, 50, -90);
    scene.add(hemi, sun, sun.target, rim);

    // Massive 460×460m Google Maps–style photorealistic aerial ground plane
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#e5efe0',
      map: aerialGroundTex,
      bumpMap: grassPBR.bumpMap,
      bumpScale: 0.14,
      roughnessMap: grassPBR.roughnessMap,
      roughness: 0.94,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    freezeStaticObject(ground);
    scene.add(ground);

    // Wide heritage cobblestone avenues linking all 8 massive zones (glisten wet during rain!)
    const roadMat = new THREE.MeshStandardMaterial({
      color: '#d4cabd',
      map: roadPBR.map,
      bumpMap: roadPBR.bumpMap,
      bumpScale: 0.16,
      roughnessMap: roadPBR.roughnessMap,
      roughness: 0.84,
      metalness: 0.05,
      envMapIntensity: 0.82,
    });
    const curbMat = new THREE.MeshStandardMaterial({color: '#d6d2c8', roughness: 0.78});
    const lampIronMat = new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.75, roughness: 0.36});
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: '#fff7d6',
      emissive: '#fbbf24',
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const benchWoodMat = new THREE.MeshStandardMaterial({color: '#7c4a26', roughness: 0.72});

    const mainAve = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 300), roadMat);
    mainAve.position.set(0, 0.02, 4);
    mainAve.receiveShadow = true;
    freezeStaticObject(mainAve);
    const crossAve = new THREE.Mesh(new THREE.BoxGeometry(280, 0.08, 9), roadMat);
    crossAve.position.set(0, 0.018, 12);
    crossAve.receiveShadow = true;
    freezeStaticObject(crossAve);
    scene.add(mainAve, crossAve);

    // Crisp concrete stone curbs lining both main avenues
    for (const cx of [-5.25, 5.25]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 296), curbMat);
      curb.position.set(cx, 0.09, 4);
      curb.receiveShadow = true;
      freezeStaticObject(curb);
      scene.add(curb);
    }
    for (const cz of [7.25, 16.75]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(276, 0.2, 0.45), curbMat);
      curb.position.set(0, 0.09, cz);
      curb.receiveShadow = true;
      freezeStaticObject(curb);
      scene.add(curb);
    }

    // Victorian wrought-iron / double-arm streetlamps & teak benches lining the main boulevard (upgraded to real GLBs!)
    const lampPostGroups: THREE.Group[] = [];
    const benchGroups: THREE.Group[] = [];
    for (let z = -108; z <= 108; z += 28) {
      if (Math.abs(z - 12) < 10) continue;
      for (const sx of [-6.3, 6.3]) {
        const lg = new THREE.Group();
        lg.position.set(sx, 0, z);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.4, 10), lampIronMat);
        post.position.set(0, 2.2, 0);
        post.castShadow = !isSoftwareGl && !isLowPerfInit;
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), lampBulbMat);
        globe.position.set(0, 4.55, 0);
        lg.add(post, globe);
        scene.add(lg);
        lampPostGroups.push(lg);
      }
      if (Math.abs(z) % 56 === 0) {
        const bg = new THREE.Group();
        bg.position.set(6.9, 0, z + 10);
        const bench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 2.4), benchWoodMat);
        bench.position.set(0, 0.24, 0);
        bench.castShadow = !isSoftwareGl && !isLowPerfInit;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 2.4), benchWoodMat);
        back.position.set(0.34, 0.72, 0);
        bg.add(bench, back);
        scene.add(bg);
        benchGroups.push(bg);
      }
    }

    // Grand circular miniature train loop around the entire park
    const railR = 148;
    const railMat = new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.88, roughness: 0.28});
    const railOuter = new THREE.Mesh(new THREE.TorusGeometry(railR + 0.65, 0.12, 6, 128), railMat);
    railOuter.rotation.x = Math.PI / 2;
    railOuter.position.y = 0.14;
    freezeStaticObject(railOuter);
    const railInner = new THREE.Mesh(new THREE.TorusGeometry(railR - 0.65, 0.12, 6, 128), railMat);
    railInner.rotation.x = Math.PI / 2;
    railInner.position.y = 0.14;
    freezeStaticObject(railInner);
    scene.add(railOuter, railInner);
    const train = buildMiniatureTrain();
    scene.add(train.group);

    // Dense Ancient Forest Groves (Dầu, Sao, Tung) — outer trees GPU-instanced in just 4 draw calls!
    const canopyPalette = ['#2d5426', '#2a4d2c', '#7c2f24', '#9e7a28', '#5e3963', '#8f445e', '#265242'];
    const swayingTrees: THREE.Group[] = [];
    const staticTreePlacements: Array<{x: number; z: number; scale: number; seed: number; canopyHex: string}> = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const ring = i % 3 === 0 ? 182 : i % 3 === 1 ? 76 + (i % 5) * 14 : 44 + (i % 4) * 16;
      const tx = Math.cos(a) * ring;
      const tz = Math.sin(a) * ring;
      // Leave clear avenue center & keep new fenced enclosures / Glasshouse unobstructed
      if (Math.abs(tx) < 11 && tz > -130 && tz < 130) continue;
      if (Math.hypot(tx - GLASSHOUSE_POS.x, tz - GLASSHOUSE_POS.z) < GLASSHOUSE_POS.radius + 7) continue;
      if (EXTRA_ENCLOSURE_SPECS.some((es) => Math.hypot(tx - es.x, tz - es.z) < es.radius + 6)) continue;
      const canopyColor = canopyPalette[i % canopyPalette.length];
      const tScale = 1.15 + (i % 4) * 0.25;
      if (swayingTrees.length < 10 && ring < 140) {
        const tree = buildAncientTree(barkPBR, foliagePBR, canopyColor, tScale, i * 1.9);
        tree.position.set(tx, 0, tz);
        scene.add(tree);
        swayingTrees.push(tree);
      } else {
        staticTreePlacements.push({x: tx, z: tz, scale: tScale, seed: i * 1.9, canopyHex: canopyColor});
      }
    }
    buildAncientTreesInstanced(scene, barkPBR, foliagePBR, staticTreePlacements, !isSoftwareGl && !isLowPerfInit);

    // Silky Fresnel volumetric god-ray shafts
    const godRaysGroup = new THREE.Group();
    const rayGeo = new THREE.CylinderGeometry(3.2, 11.5, 68, 14, 1, true);
    const rayMat = createVolumetricGodRayMaterial('#ffe59e', 0.2);
    for (let i = 0; i < 6; i++) {
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set((i - 2.5) * 38, 28, -20 + (i % 2) * 58);
      ray.rotation.z = -0.34;
      godRaysGroup.add(ray);
    }
    scene.add(godRaysGroup);

    // Build utility props (WC, Rain Shelters upgraded to Gazebo GLB, Water Checkpoints)
    const shelterGroups: THREE.Group[] = [];
    for (const u of ZOO_UTILITY_POINTS) {
      const prop = buildUtilityProp(u.kind);
      prop.position.set(u.x, 0, u.z);
      scene.add(prop);
      if (u.kind === 'shelter') shelterGroups.push(prop);
    }

    // Build all 8 huge zones + landmarks + 28 realistic articulated animals
    const zoneRings = new Map<string, {ringMat: THREE.MeshStandardMaterial; padMat: THREE.MeshStandardMaterial}>();
    const waterMats: THREE.ShaderMaterial[] = [];
    const hitMeshes: THREE.Object3D[] = [];
    const lanternLights: THREE.PointLight[] = [];
    let altarLight: THREE.PointLight | null = null;
    const animatedAnimals: HabitatAnimalActor[] = [];
    const butterflyActors: ButterflyActor[] = [];
    const glbMixers: THREE.AnimationMixer[] = [];
    const flyingBirds: FlyingBirdActor[] = [];
    const swimmingActors: SwimmingActor[] = [];
    let sceneDisposed = false;

    const attachRealPhotoCoat = (mesh: THREE.Group, spId: string) => {
      if (hasLocalAnimalGLB(spId)) {
        upgradeAnimalWithGLB(mesh, spId, glbMixers, () => sceneDisposed, !isSoftwareGl && !isLowPerfInit);
        return;
      }
      void getRealAnimalSkinTexture(spId).then((realTex) => {
        if (!realTex || sceneDisposed) return;
        const mats = mesh.userData.coatMaterials as THREE.MeshStandardMaterial[] | undefined;
        if (mats) {
          mats.forEach((mat) => {
            mat.map = realTex;
            mat.color.set('#ffffff');
            mat.needsUpdate = true;
          });
        }
        const url = getCachedAnimalCutoutUrl(spId);
        if (url) {
          setSpeciesPhotoUrls((prev) => (prev[spId] === url ? prev : {...prev, [spId]: url}));
        }
      });
    };

    const zonePillarGeo = new THREE.CylinderGeometry(0.28, 0.32, 1.05, 8);
    const zoneCapGeo = new THREE.SphereGeometry(0.28, 10, 8);
    const zonePillarMat = new THREE.MeshStandardMaterial({color: '#9e5c42', roughness: 0.86});

    for (const z of SAIGON_ZOO_ZONES) {
      const g = new THREE.Group();
      g.position.set(z.x, 0, z.z);

      const padMat = new THREE.MeshStandardMaterial({
        color: z.groundColor,
        map: z.isWater ? undefined : grassPBR.map,
        bumpMap: z.isWater ? undefined : grassPBR.bumpMap,
        bumpScale: 0.12,
        roughness: z.isWater ? 0.18 : 0.9,
        metalness: z.isWater ? 0.42 : 0.02,
      });
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(z.radius, z.radius + 1.4, 0.25, 36), padMat);
      pad.position.y = 0.12;
      pad.receiveShadow = true;
      pad.userData.zoneId = z.id;
      g.add(pad);
      hitMeshes.push(pad);

      if (z.isWater) {
        const wm = createRealisticWaterMaterial();
        const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(z.radius - 0.8, 36), wm);
        waterDisc.rotation.x = -Math.PI / 2;
        waterDisc.position.y = 0.28;
        g.add(waterDisc);
        waterMats.push(wm);
      }

      const ringMat = new THREE.MeshStandardMaterial({
        color: z.borderColor,
        emissive: '#FFFFFF',
        emissiveIntensity: 0,
        roughness: 0.55,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(z.radius, 0.45, 8, 44), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.32;
      g.add(ring);

      // Decorative low colonial brick pillars around animal zones (shared geometries & material)
      if (z.id !== 'gate' && z.id !== 'temple') {
        const pillarCount = 8;
        for (let pi = 0; pi < pillarCount; pi++) {
          const pa = (pi / pillarCount) * Math.PI * 2;
          const post = new THREE.Mesh(zonePillarGeo, zonePillarMat);
          post.position.set(Math.cos(pa) * z.radius, 0.55, Math.sin(pa) * z.radius);
          const cap = new THREE.Mesh(zoneCapGeo, curbMat);
          cap.scale.set(1.15, 0.55, 1.15);
          cap.position.set(Math.cos(pa) * z.radius, 1.12, Math.sin(pa) * z.radius);
          freezeStaticObject(post);
          freezeStaticObject(cap);
          g.add(post, cap);
        }
      }
      zoneRings.set(z.id, {ringMat, padMat});

      if (z.id === 'gate') {
        const gate = buildColonialGate(plasterPBR, tilePBR);
        gate.group.position.set(0, 0, 8);
        g.add(gate.group);
        lanternLights.push(...gate.lanternLights);
      } else if (z.id === 'temple') {
        const temple = buildHungTemple(tilePBR);
        g.add(temple.group);
        altarLight = temple.altarLight;
      }

      const zoneSpecies = ZOO_SPECIES.filter((sp) => sp.zoneId === z.id);
      const isFloraZone = z.id === 'botanical';
      const zoneFeedLocalX = -z.radius * 0.34;
      const zoneFeedLocalZ = z.radius * 0.22;
      const zoneWaterLocalX = z.radius * 0.32;
      const zoneWaterLocalZ = z.radius * 0.2;

      // Build grounded species food tray & water basin inside every main animal zone so autonomous eating/drinking looks natural!
      if (!isFloraZone && zoneSpecies.length > 0) {
        const zoneWoodMat = new THREE.MeshStandardMaterial({color: '#6b4226', roughness: 0.85});
        const zoneFeedBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 1.1), zoneWoodMat);
        zoneFeedBox.position.set(zoneFeedLocalX, 0.34, zoneFeedLocalZ);
        zoneFeedBox.castShadow = !isSoftwareGl && !isLowPerfInit;
        const zoneFoodMound = new THREE.Mesh(
          new THREE.SphereGeometry(0.75, 10, 8),
          new THREE.MeshStandardMaterial({
            color: z.id === 'wild-cats' ? '#9e2f24' : '#d6b348',
            roughness: 0.88,
          }),
        );
        zoneFoodMound.scale.set(1.4, 0.38, 0.6);
        zoneFoodMound.position.set(zoneFeedLocalX, 0.56, zoneFeedLocalZ);
        g.add(zoneFeedBox, zoneFoodMound);

        if (!z.isWater) {
          const basinRim = new THREE.Mesh(
            new THREE.TorusGeometry(2.1, 0.3, 8, 22),
            new THREE.MeshStandardMaterial({color: '#888072', roughness: 0.88}),
          );
          basinRim.rotation.x = Math.PI / 2;
          basinRim.position.set(zoneWaterLocalX, 0.28, zoneWaterLocalZ);
          const zwm = createRealisticWaterMaterial();
          const basinWater = new THREE.Mesh(new THREE.CircleGeometry(1.95, 22), zwm);
          basinWater.rotation.x = -Math.PI / 2;
          basinWater.position.set(zoneWaterLocalX, 0.33, zoneWaterLocalZ);
          waterMats.push(zwm);
          g.add(basinRim, basinWater);
        }
      }

      zoneSpecies.forEach((sp, i) => {
        const animal = buildRealisticAnimal(sp);
        animal.userData.animalSpeciesId = sp.id;
        animal.traverse((obj) => {
          obj.userData.animalSpeciesId = sp.id;
        });
        const startX = sp.offsetX ?? Math.cos(i) * 10;
        const startZ = sp.offsetZ ?? Math.sin(i) * 10;
        animal.position.set(startX, 0.25, startZ);
        animal.rotation.y = i * 1.1;
        g.add(animal);
        hitMeshes.push(animal);

        const profile = getEthologyProfile(sp.id);
        const isStaticFlora =
          isFloraZone || sp.id === 'oil_tree' || sp.id === 'cactus' || sp.id === 'orchid' || sp.id === 'lotus';
        animatedAnimals.push({
          mesh: animal,
          spId: sp.id,
          napTime: sp.napTime,
          phase: i * 1.3 + z.x * 0.1,
          homeX: 0,
          homeZ: 0,
          roamRadius: isStaticFlora ? 0 : z.radius * 0.62,
          feedX: zoneFeedLocalX,
          feedZ: zoneFeedLocalZ,
          waterX: z.isWater ? 0 : zoneWaterLocalX,
          waterZ: z.isWater ? 4 : zoneWaterLocalZ,
          shelterX: z.radius * 0.18,
          shelterZ: -z.radius * 0.42,
          isMainZone: true,
          baseY: 0.25,
          state: isStaticFlora ? 'eat' : i % 3 === 0 ? 'wander' : i % 3 === 1 ? 'eat' : 'drink',
          stateTimer: 2.2 + (i % 5) * 1.5,
          hunger: 48 + ((i * 19) % 45),
          thirst: 50 + ((i * 23) % 42),
          energy: 65 + ((i * 17) % 30),
          targetX: startX,
          targetZ: startZ,
          yaw: i * 1.1,
          speed: isStaticFlora ? 0 : profile.speed,
        });

        attachRealPhotoCoat(animal, sp.id);
      });

      scene.add(g);
    }

    // Build 12 Interactive Vietnamese Granite Stone Benches (ghế đá có thể ngồi nghỉ ngơi!)
    const stoneBenchMat = new THREE.MeshStandardMaterial({color: '#d6d3cb', roughness: 0.72, metalness: 0.08});
    const stoneBenchSeatGeo = new THREE.BoxGeometry(2.1, 0.12, 0.62);
    const stoneBenchLegGeo = new THREE.BoxGeometry(0.18, 0.46, 0.54);
    for (const sb of STONE_BENCH_SPOTS) {
      const sbg = new THREE.Group();
      sbg.position.set(sb.x, 0, sb.z);
      sbg.rotation.y = sb.rotY;
      sbg.userData.stoneBenchId = sb.id;
      const seat = new THREE.Mesh(stoneBenchSeatGeo, stoneBenchMat);
      seat.position.set(0, 0.48, 0);
      seat.castShadow = !isSoftwareGl && !isLowPerfInit;
      seat.receiveShadow = true;
      seat.userData.stoneBenchId = sb.id;
      const legL = new THREE.Mesh(stoneBenchLegGeo, stoneBenchMat);
      legL.position.set(-0.78, 0.23, 0);
      legL.userData.stoneBenchId = sb.id;
      const legR = new THREE.Mesh(stoneBenchLegGeo, stoneBenchMat);
      legR.position.set(0.78, 0.23, 0);
      legR.userData.stoneBenchId = sb.id;
      sbg.add(seat, legL, legR);
      scene.add(sbg);
      hitMeshes.push(sbg);
      upgradeStoneBenchWithGLB(sbg, () => sceneDisposed, !isSoftwareGl && !isLowPerfInit);
    }

    // Build 5 NEW fenced animal enclosures filling the empty open park quadrants!
    for (const encSpec of EXTRA_ENCLOSURE_SPECS) {
      const encGroup = buildFencedEnclosure(
        encSpec,
        grassPBR,
        ZOO_SPECIES,
        waterMats,
        (actor, sp) => {
          actor.mesh.userData.animalSpeciesId = sp.id;
          actor.mesh.traverse((obj) => {
            obj.userData.animalSpeciesId = sp.id;
          });
          hitMeshes.push(actor.mesh);
          animatedAnimals.push(actor);
          attachRealPhotoCoat(actor.mesh, sp.id);
        },
      );
      scene.add(encGroup);
    }

    // Build grand Victorian Tropical Glasshouse Conservatory & Butterfly Garden!
    const glasshouse = buildGlasshouseConservatory(waterMats);
    scene.add(glasshouse.group);
    butterflyActors.push(...glasshouse.butterflies);

    // Populate the ENTIRE Saigon Zoo world with verified CC0 GLBs (trees, bamboo, grass, ferns, shrubs, fountain, waterfall, koi, ducks, swans, boulders, hay, fences, lamps, benches, shelters!)
    lampPostGroups.forEach((lg) => upgradeLampPostWithGLB(lg, 'double', () => sceneDisposed, !isSoftwareGl && !isLowPerfInit));
    benchGroups.forEach((bg) => upgradeBenchWithGLB(bg, () => sceneDisposed, !isSoftwareGl && !isLowPerfInit));
    shelterGroups.forEach((sg) => upgradeShelterWithGLB(sg, () => sceneDisposed, !isSoftwareGl && !isLowPerfInit));
    populateReputableNatureGLBs(
      scene,
      glbMixers,
      flyingBirds,
      swimmingActors,
      EXTRA_ENCLOSURE_SPECS,
      GLASSHOUSE_POS,
      () => sceneDisposed,
      !isSoftwareGl && !isLowPerfInit,
      isLowPerfInit,
    );

    // Build all 6 interactive NPCs and upgrade EVERY single one to real CC0 1.0 PBR GLBs!
    const npcMeshes: Array<{mesh: THREE.Group; npc: ZooNpcSpec}> = [];
    for (const npc of ZOO_NPCS) {
      let m: THREE.Group;
      if (npc.role === 'monkey-raider') {
        const macaqueSpec = ZOO_SPECIES.find((sp) => sp.id === 'macaque');
        m = macaqueSpec ? buildRealisticAnimal(macaqueSpec) : buildNPCModel(npc.role, npc.color);
      } else {
        m = buildNPCModel(npc.role, npc.color);
      }
      upgradeNPCWithGLB(m, npc.role, glbMixers, () => sceneDisposed, !isSoftwareGl && !isLowPerfInit);
      m.position.set(npc.x, 0.1, npc.z);
      m.userData.npcId = npc.id;
      scene.add(m);
      npcMeshes.push({mesh: m, npc});
    }

    // Build physical in-world Viện Bảo tàng Lịch sử TP.HCM & Quầy Nước Mía / Thức Ăn stalls (upgraded to kiosk GLB!)
    for (const st of WORLD_STATIONS) {
      const b = st.kind === 'museum' ? buildMuseumBuilding(plasterPBR, tilePBR) : buildFoodKiosk(tilePBR);
      b.position.set(st.x, 0, st.z);
      b.traverse((obj) => {
        obj.userData.stationKind = st.kind;
      });
      if (st.kind === 'kiosk') {
        upgradeKioskWithGLB(b, () => sceneDisposed, !isSoftwareGl && !isLowPerfInit);
      }
      scene.add(b);
      hitMeshes.push(b);
    }

    // Incense smoke rising at Đền Thờ Vua Hùng
    const smokeSprites: THREE.Sprite[] = [];
    for (let i = 0; i < 14; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({map: smokeTex, color: '#f2ece1', transparent: true, opacity: 0.35, depthWrite: false}),
      );
      scene.add(sp);
      smokeSprites.push(sp);
    }

    // Rain particle streaks centered around camera
    const rainCount = 420;
    const rainPos = new Float32Array(rainCount * 6);
    const rainOffsets = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainOffsets[i * 3] = (Math.random() - 0.5) * 90;
      rainOffsets[i * 3 + 1] = Math.random() * 34;
      rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rain = new THREE.LineSegments(
      rainGeo,
      new THREE.LineBasicMaterial({color: '#d4e6f5', transparent: true, opacity: 0.54}),
    );
    scene.add(rain);

    // Falling golden leaves
    const leafCount = 90;
    const leafPos = new Float32Array(leafCount * 3);
    for (let i = 0; i < leafCount; i++) {
      leafPos[i * 3] = (Math.random() - 0.5) * 90;
      leafPos[i * 3 + 1] = 2 + Math.random() * 18;
      leafPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const leafGeo = new THREE.BufferGeometry();
    leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
    const leaves = new THREE.Points(
      leafGeo,
      new THREE.PointsMaterial({color: '#eab308', map: bokehTex, size: 0.45, transparent: true, opacity: 0.8, depthWrite: false}),
    );
    scene.add(leaves);

    // Remote teammate avatars & shared pin beacons
    const remoteAvatarMap = new Map<string, THREE.Group>();
    const pinBeaconGroup = new THREE.Group();
    scene.add(pinBeaconGroup);
    let lastPinCount = -1;

    const avatar = buildExplorerAvatar('#2c5e4f');
    scene.add(avatar);
    upgradePlayerAvatarWithGLB(avatar, () => sceneDisposed, !isSoftwareGl && !isLowPerfInit, playerSkinRef.current);
    updateAvatarNameplate(avatar, mpNameRef.current, getSkinById(playerSkinRef.current).accentColor);

    // Camera-attached First-Person 3D Rig: Open Backpack w/ stacked glowing items, 3D Hand, 3D Phone & Held Item
    const fpRig = createFirstPersonRig(camera, scene);
    fpRigRef.current = fpRig;
    fpRig.syncInventory(saveRef.current.inventory);

    renderer.compile(scene, camera);

    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    const computeNDC = (e: PointerEvent, out: THREE.Vector2) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (isCssRotatedRef.current) {
        const sdx = e.clientX - (rect.left + rect.width / 2);
        const sdy = e.clientY - (rect.top + rect.height / 2);
        out.x = sdy / Math.max(1, rect.height / 2);
        out.y = sdx / Math.max(1, rect.width / 2);
      } else {
        out.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        out.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      }
    };
    const updateBackpackHover = (ndcX: number, ndcY: number) => {
      const hitId = fpRig.pickItemAtNDC(ndcX, ndcY, camera);
      if (hitId !== hoveredInvItemRef.current) {
        hoveredInvItemRef.current = hitId;
        fpRig.setHovered(hitId);
        setHoveredInvItem(hitId);
        if (hitId) soundEngine.playUiTap(1.22);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      computeNDC(e, ptr);
      pointerNDCRef.current.x = ptr.x;
      pointerNDCRef.current.y = ptr.y;
      if (invOpenRef.current) {
        updateBackpackHover(ptr.x, ptr.y);
      }
      dragLookRef.current = {id: e.pointerId, lastX: e.clientX, lastY: e.clientY, moved: 0};
    };
    const onPointerMove = (e: PointerEvent) => {
      computeNDC(e, ptr);
      pointerNDCRef.current.x = ptr.x;
      pointerNDCRef.current.y = ptr.y;
      if (invOpenRef.current) {
        updateBackpackHover(ptr.x, ptr.y);
        return;
      }
      if (phoneOpenRef.current) return;
      const d = dragLookRef.current;
      if (!d || d.id !== e.pointerId) return;
      const rawDx = e.clientX - d.lastX;
      const rawDy = e.clientY - d.lastY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      const dx = isCssRotatedRef.current ? rawDy : rawDx;
      const dy = isCssRotatedRef.current ? -rawDx : rawDy;
      d.moved += Math.hypot(dx, dy);
      // Swipe finger / drag mouse anywhere to look around smoothly!
      lookRef.current.yaw -= dx * 0.0055;
      lookRef.current.pitch = Math.max(-0.28, Math.min(0.68, lookRef.current.pitch + dy * 0.0042));
    };
    const onPointerUp = (e: PointerEvent) => {
      const d = dragLookRef.current;
      const wasTap = d && d.moved < 10;
      dragLookRef.current = null;
      if (!wasTap || photoMode || phoneOpenRef.current) return;
      computeNDC(e, ptr);
      if (invOpenRef.current) {
        const hitId = fpRig.pickItemAtNDC(ptr.x, ptr.y, camera);
        if (hitId) {
          const item = ZOO_FOOD_ITEMS.find((it) => it.id === hitId);
          setHeldItemId(hitId);
          setInvOpen(false);
          soundEngine.playUiTap(1.18);
          showToast(item ? `✋ Đã lấy ${item.emoji} ${item.name} cầm trên tay 3D!` : '✋ Đã cầm vật phẩm trên tay 3D!');
        }
        return;
      }
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObjects(hitMeshes, true);
      if (hits.length > 0) {
        const ud = hits[0].object.userData;
        if (ud.stoneBenchId) {
          const sb = STONE_BENCH_SPOTS.find((b) => b.id === ud.stoneBenchId);
          if (sb) {
            playerRef.current.x = sb.x;
            playerRef.current.z = sb.z;
            playerRef.current.vx = 0;
            playerRef.current.vz = 0;
            playerRef.current.yaw = sb.rotY;
            sittingBenchRef.current = sb.id;
            setSittingBenchId(sb.id);
            soundEngine.playUiTap(1.12);
            showToast(isEn ? '🪑 Sitting on stone bench — recovering stamina!' : '🪑 Đã ngồi nghỉ trên ghế đá — đang hồi thể lực!');
          }
        } else if (ud.animalSpeciesId) {
          soundEngine.playUiTap(1.18);
          setAiAnimalSpId(ud.animalSpeciesId as string);
        } else if (ud.stationKind === 'museum') {
          soundEngine.playUiTap(1.1);
          setMuseumOpen(true);
        } else if (ud.stationKind === 'kiosk') {
          soundEngine.playUiTap(1.1);
          setShopOpen(true);
        } else if (ud.zoneId) {
          soundEngine.playUiTap(1.1);
          setOpenZoneId(ud.zoneId as string);
        }
      }
    };
    const onPointerCancel = () => {
      dragLookRef.current = null;
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);

    const onResize = () => {
      const nw = el.clientWidth || 760;
      const nh = el.clientHeight || 520;
      if (nw <= 0 || nh <= 0) return;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    resizeRendererRef.current = onResize;
    window.addEventListener('resize', onResize);
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(el);

    let rafId = 0;
    let softTimerId = 0;
    const clock = new THREE.Clock();
    const camPosSmooth = new THREE.Vector3(0, 6, 118);
    const camLookSmooth = new THREE.Vector3(0, 2, 106);

    // Pre-allocated scratch buffers so the 144Hz loop generates ZERO GC pressure!
    const tmpCamTarget = new THREE.Vector3();
    const tmpLookTarget = new THREE.Vector3();
    const tmpRemotePos = new THREE.Vector3();
    const liveIdsSet = new Set<string>();
    const liveAnimalCoords: Array<{spId: string; x: number; z: number}> = [];
    animalWorldPosRef.current = liveAnimalCoords;

    let lastLightingKey = '';
    let lastInvRef: Record<string, number> | null = null;
    let lastLocalSkinKey = '';
    let lastLocalNameKey = '';
    let frameIndex = 0;
    let perfWindowMs = 0;
    let perfWindowFrames = 0;
    let lastShadowSnapX = 99999;
    let lastShadowSnapZ = 99999;
    let lastLowPerfCam = isLowPerfInit;
    const shadowTexelSize = (shadowHalfExtent * 2) / shadowMapSize;

    const afterDrawSoft = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) gl.flush();
      const poll = () => {
        if (sceneDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (state === gl.UNSIGNALED) {
          softTimerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          softTimerId = window.setTimeout(cb, 80);
        }
      };
      softTimerId = window.setTimeout(poll, 5);
    };

    renderFrameNowRef.current = () => {
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (sceneDisposed) return;
      frameIndex++;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      stepWorld(dt);

      const tod = timeRef.current;
      const isRain = weatherRef.current === 'rain';
      skyDome.uniforms.uTime.value = t;
      if (godRaysGroup.visible) rayMat.uniforms.uTime.value = t;

      // Adaptive dynamic DPR targeting silky-smooth 144Hz headroom on real GPUs
      if (!isSoftwareGl && dt > 0.001) {
        perfWindowMs += dt * 1000;
        perfWindowFrames++;
        if (perfWindowFrames >= 90) {
          const avgMs = perfWindowMs / perfWindowFrames;
          perfWindowMs = 0;
          perfWindowFrames = 0;
          if (avgMs > 14.5 && currentDpr > 1.0) {
            currentDpr = Math.max(1.0, +(currentDpr - 0.15).toFixed(2));
            renderer.setPixelRatio(currentDpr);
          } else if (avgMs < 6.4 && currentDpr < maxGpuDpr) {
            currentDpr = Math.min(maxGpuDpr, +(currentDpr + 0.15).toFixed(2));
            renderer.setPixelRatio(currentDpr);
          }
        }
      }

      // Real telephoto zoom via smooth frame-rate-independent FOV interpolation
      const targetFov = 48 / Math.max(1, zoomRef.current);
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-8 * dt));
        camera.updateProjectionMatrix();
      }

      // Update sky, fog, sun, wet cobblestone & lantern lights ONLY when lighting state changes!
      const lightingKey = `${tod}|${isRain ? 1 : 0}`;
      if (lightingKey !== lastLightingKey) {
        lastLightingKey = lightingKey;
        if (isRain) {
          skyDome.uniforms.uTopColor.value.set('#2c3a47');
          skyDome.uniforms.uHorizonColor.value.set('#5a6b7a');
          skyDome.uniforms.uCloudOpacity.value = 0.8;
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.set('#556573');
            scene.fog.density = 0.011;
          }
          sun.intensity = 0.9;
          roadMat.roughness = 0.14;
          roadMat.envMapIntensity = 2.1;
          godRaysGroup.visible = false;
          for (let i = 0; i < lanternLights.length; i++) lanternLights[i].intensity = 3.2;
        } else if (tod === 'morning') {
          skyDome.uniforms.uTopColor.value.set('#275d8c');
          skyDome.uniforms.uHorizonColor.value.set('#f2d6a6');
          skyDome.uniforms.uSunDir.value.set(0.76, 0.34, 0.45).normalize();
          skyDome.uniforms.uCloudOpacity.value = 0.42;
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.set('#d5cfb8');
            scene.fog.density = 0.0062;
          }
          sun.color.set('#ffe3a8');
          sunDirOffset.set(72, 46, 38);
          sun.intensity = 2.55;
          roadMat.roughness = 0.82;
          roadMat.envMapIntensity = 0.78;
          godRaysGroup.visible = true;
          rayMat.uniforms.uColor.value.set('#ffe499');
          for (let i = 0; i < lanternLights.length; i++) lanternLights[i].intensity = 1.0;
        } else if (tod === 'noon') {
          skyDome.uniforms.uTopColor.value.set('#1f6fa8');
          skyDome.uniforms.uHorizonColor.value.set('#c9e4f2');
          skyDome.uniforms.uSunDir.value.set(0.12, 0.96, 0.18).normalize();
          skyDome.uniforms.uCloudOpacity.value = 0.34;
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.set('#cde0ea');
            scene.fog.density = 0.0046;
          }
          sun.color.set('#fff8ea');
          sunDirOffset.set(16, 98, 22);
          sun.intensity = 3.0;
          roadMat.roughness = 0.86;
          roadMat.envMapIntensity = 0.7;
          godRaysGroup.visible = false;
          for (let i = 0; i < lanternLights.length; i++) lanternLights[i].intensity = 0.2;
        } else {
          skyDome.uniforms.uTopColor.value.set('#1b3650');
          skyDome.uniforms.uHorizonColor.value.set('#eb824b');
          skyDome.uniforms.uSunDir.value.set(-0.82, 0.19, -0.35).normalize();
          skyDome.uniforms.uCloudOpacity.value = 0.56;
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.set('#8f685a');
            scene.fog.density = 0.0082;
          }
          sun.color.set('#ff884d');
          sunDirOffset.set(-76, 34, -36);
          sun.intensity = 2.65;
          roadMat.roughness = 0.7;
          roadMat.envMapIntensity = 1.15;
          godRaysGroup.visible = true;
          rayMat.uniforms.uColor.value.set('#ff9e5c');
          for (let i = 0; i < lanternLights.length; i++) lanternLights[i].intensity = 3.8;
        }
        // Sync water uniform colors once per lighting change
        for (let i = 0; i < waterMats.length; i++) {
          const wm = waterMats[i];
          wm.uniforms.uRainBoost.value = isRain ? 1.0 : 0.0;
          wm.uniforms.uSunDir.value.copy(skyDome.uniforms.uSunDir.value);
          wm.uniforms.uSunColor.value.copy(skyDome.uniforms.uSunColor.value);
          wm.uniforms.uSkyColor.value.copy(skyDome.uniforms.uHorizonColor.value);
        }
        lastShadowSnapX = 99999; // Force sun direction update immediately
      }

      // Live Low-Performance Mode toggle for 24-Player Public Rooms
      const isLowPerf = lowPerfModeRef.current;
      const desiredDpr = isSoftwareGl ? 1 : isLowPerf ? 0.9 : currentDpr;
      if (Math.abs(renderer.getPixelRatio() - desiredDpr) > 0.05) {
        renderer.setPixelRatio(desiredDpr);
      }
      if (isLowPerf !== lastLowPerfCam) {
        lastLowPerfCam = isLowPerf;
        camera.far = isLowPerf ? 185 : 285;
        camera.updateProjectionMatrix();
      }
      const wantShadows = !isSoftwareGl && !isLowPerf;
      if (renderer.shadowMap.enabled !== wantShadows) {
        renderer.shadowMap.enabled = wantShadows;
        if (wantShadows) renderer.shadowMap.needsUpdate = true;
      }
      if (isLowPerf && godRaysGroup.visible) {
        godRaysGroup.visible = false;
      }

      const p = playerRef.current;

      // Texel-snapped shadow frustum updated every 3rd frame or on sun snap to save massive GPU render-pass cost
      if (wantShadows) {
        const snapX = Math.round(p.x / (shadowTexelSize * 8)) * (shadowTexelSize * 8);
        const snapZ = Math.round(p.z / (shadowTexelSize * 8)) * (shadowTexelSize * 8);
        let snapMoved = false;
        if (snapX !== lastShadowSnapX || snapZ !== lastShadowSnapZ) {
          lastShadowSnapX = snapX;
          lastShadowSnapZ = snapZ;
          sun.target.position.set(snapX, 0, snapZ);
          sun.position.set(snapX + sunDirOffset.x, sunDirOffset.y, snapZ + sunDirOffset.z);
          snapMoved = true;
        }
        if (snapMoved || frameIndex % 3 === 0) {
          renderer.shadowMap.needsUpdate = true;
        }
      }

      if (altarLight) {
        const adx = p.x + 96;
        const adz = p.z - 67.2;
        if (adx * adx + adz * adz < 110 * 110) {
          altarLight.intensity = 2.8 + Math.sin(t * 9) * 0.45;
        }
      }

      // Train on giant circular loop
      const ta = t * 0.06;
      train.group.position.set(Math.cos(ta) * railR, 0, Math.sin(ta) * railR);
      train.group.rotation.y = -ta;

      // Trees breeze sway (every other frame when gentle breeze saves CPU)
      if (!isRain ? (frameIndex & 1) === 0 : true) {
        const swayAmp = isRain ? 0.02 : 0.006;
        for (let i = 0; i < swayingTrees.length; i++) {
          swayingTrees[i].rotation.z = Math.sin(t * 0.6 + i) * swayAmp;
        }
      }

      // Reuse pre-allocated animal coord array for [F] AI proximity
      liveAnimalCoords.length = 0;
      const activeReaction = animalReactionRef.current;
      const nowMs = Date.now();
      if (activeReaction && activeReaction.until < nowMs) {
        animalReactionRef.current = null;
      }

      // Living Autonomous Real-Life Ethology AI across ALL 28 Species (Flora + Fauna!)
      const feedPulse = manualFeedPulseRef.current;
      if (feedPulse && nowMs - feedPulse.at > 4500) {
        manualFeedPulseRef.current = null;
      }
      const gemDirMap = geminiEthologyRef.current;
      const lodDistSq = isLowPerf ? 65 * 65 : 100 * 100;
      const farSkip = isLowPerf ? 6 : 3;
      for (let i = 0; i < animatedAnimals.length; i++) {
        const a = animatedAnimals[i];
        const profile = getEthologyProfile(a.spId);
        const par = a.mesh.parent;
        const wx = (par ? par.position.x : 0) + a.mesh.position.x;
        const wz = (par ? par.position.z : 0) + a.mesh.position.z;
        liveAnimalCoords.push({spId: a.spId, x: wx, z: wz});

        if (feedPulse && feedPulse.spId === a.spId && nowMs - feedPulse.at < 3600) {
          a.hunger = Math.min(100, a.hunger + dt * 26);
          a.state = 'eat';
          a.stateTimer = 4.2;
        }

        const isReacting = Boolean(activeReaction && activeReaction.until >= nowMs && activeReaction.spId === a.spId);
        if (isReacting && activeReaction) {
          if (activeReaction.anim === 'happy') {
            a.mesh.position.y = a.baseY + Math.abs(Math.sin(t * 9.5)) * 0.42;
            a.mesh.rotation.z = Math.sin(t * 11) * 0.08;
          } else if (activeReaction.anim === 'play') {
            a.mesh.position.y = a.baseY + Math.abs(Math.sin(t * 7.2)) * 0.28;
            a.mesh.rotation.y = a.yaw + Math.sin(t * 6.5) * 0.55;
          } else if (activeReaction.anim === 'roar') {
            a.mesh.position.y = a.baseY + 0.12;
            a.mesh.rotation.x = -0.14 + Math.sin(t * 16) * 0.06;
            a.mesh.scale.setScalar(1.06 + Math.sin(t * 18) * 0.04);
          } else if (activeReaction.anim === 'eat') {
            a.mesh.rotation.x = 0.2 + Math.abs(Math.sin(t * 9)) * 0.18;
          } else if (activeReaction.anim === 'curious') {
            a.mesh.rotation.z = Math.sin(t * 5.2) * 0.15;
          } else {
            a.mesh.rotation.z = Math.sin(t * 1.4) * 0.05;
          }
          continue;
        }

        const pdx = wx - p.x;
        const pdz = wz - p.z;
        const farAway = pdx * pdx + pdz * pdz > lodDistSq;
        if (farAway && (frameIndex + i) % farSkip !== 0) continue;

        const stepDt = farAway ? dt * farSkip : dt;
        const gemDir = gemDirMap[a.spId];

        // Botanical Flora biological cycle (photosynthesis by sun, hydration boost in rain)
        if (profile.gait === 'flora' || a.roamRadius <= 0 || a.speed <= 0) {
          a.hunger = Math.max(18, Math.min(100, a.hunger + (tod === 'noon' || tod === 'morning' ? 0.55 : -0.32) * stepDt));
          a.thirst = Math.max(22, Math.min(100, a.thirst + (isRain ? 2.8 : -profile.thirstDecay) * stepDt));
          a.energy = 100;
          a.state = isRain ? 'drink' : tod === 'noon' && a.spId === 'cactus' ? 'bask' : tod === 'morning' ? 'eat' : 'rest';
          const breezeMult = isRain ? 1.8 : 1.0;
          a.mesh.position.y = a.baseY;
          a.mesh.rotation.x = 0;
          a.mesh.scale.set(1, 1, 1);
          a.mesh.rotation.z = Math.sin(t * (isRain ? 1.4 : 0.9) + a.phase) * 0.016 * breezeMult;
          if ((frameIndex + i) % 10 === 0) {
            animalStatusMapRef.current[a.spId] = {
              spId: a.spId,
              hunger: a.hunger,
              thirst: a.thirst,
              energy: a.energy,
              state: a.state,
              labelVi: gemDir?.moodActionVi || profile.habitVi[a.state],
              labelEn: gemDir?.moodActionEn || profile.habitEn[a.state],
            };
          }
          continue;
        }

        // Biological need decay & replenishment
        const moveIntensity = a.state === 'rest' || a.state === 'bask' ? 0.25 : 1.0;
        a.hunger = Math.max(5, a.hunger - profile.hungerDecay * moveIntensity * stepDt);
        a.thirst = Math.max(5, a.thirst - (tod === 'noon' ? 1.25 : 0.95) * profile.thirstDecay * (isRain ? 0.3 : 1) * stepDt);
        if (a.state === 'rest') {
          a.energy = Math.min(100, a.energy + 6.5 * stepDt);
        } else {
          a.energy = Math.max(8, a.energy - profile.energyDecay * stepDt);
        }

        const isNapping = a.napTime === tod && a.hunger > 22 && a.thirst > 22;
        if (isNapping) {
          a.state = 'rest';
          if (a.mesh.userData.isGLB) {
            a.mesh.position.y = a.baseY;
            a.mesh.scale.set(1, 1 + Math.sin(t * 1.2 + a.phase) * 0.012, 1);
            a.mesh.rotation.x = 0.04;
            a.mesh.rotation.z = 0.05;
          } else {
            a.mesh.position.y = a.baseY - 0.08;
            a.mesh.scale.set(1.06, 0.64 + Math.sin(t * 1.3 + a.phase) * 0.02, 1.0);
            a.mesh.rotation.x = 0;
            a.mesh.rotation.z = 0.08;
          }
          if ((frameIndex + i) % 10 === 0) {
            animalStatusMapRef.current[a.spId] = {
              spId: a.spId,
              hunger: a.hunger,
              thirst: a.thirst,
              energy: a.energy,
              state: 'rest',
              labelVi: profile.habitVi.rest,
              labelEn: profile.habitEn.rest,
            };
          }
          continue;
        }

        // Urgent autonomous triggers when thirsty, hungry, tired, or raining
        a.stateTimer -= stepDt;
        const urgentThirst = a.thirst < profile.drinkThreshold && a.state !== 'drink' && a.state !== 'wallow';
        const urgentHunger = !urgentThirst && a.hunger < profile.eatThreshold && a.state !== 'eat';
        const urgentRest = !urgentThirst && !urgentHunger && a.energy < profile.restThreshold && a.state !== 'rest';

        if (a.stateTimer <= 0 || urgentThirst || urgentHunger || urgentRest) {
          const jitterX = Math.sin(t * 2.1 + a.phase * 3.7) * 1.5;
          const jitterZ = Math.cos(t * 1.7 + a.phase * 2.9) * 1.5;

          if (urgentThirst || (profile.middayWallow && tod === 'noon' && a.thirst < 78)) {
            a.state = profile.middayWallow && (tod === 'noon' || isRain) ? 'wallow' : 'drink';
            a.targetX = a.waterX + jitterX * 0.9;
            a.targetZ = a.waterZ + jitterZ * 0.9;
            a.stateTimer = 6.2 + (i % 3) * 1.4;
          } else if (urgentHunger) {
            a.state = 'eat';
            a.targetX = a.feedX + jitterX * 0.9;
            a.targetZ = a.feedZ + jitterZ * 0.9;
            a.stateTimer = 6.8 + (i % 3) * 1.5;
          } else if (urgentRest) {
            a.state = 'rest';
            a.targetX = a.shelterX ?? a.homeX;
            a.targetZ = a.shelterZ ?? a.homeZ;
            a.stateTimer = 5.5 + (i % 3) * 1.4;
          } else if (isRain && (profile.rainBehavior === 'shelter' || profile.rainBehavior === 'leaf-umbrella')) {
            a.state = 'rest';
            a.targetX = (a.shelterX ?? a.homeX) + jitterX * 0.8;
            a.targetZ = (a.shelterZ ?? a.homeZ) + jitterZ * 0.8;
            a.stateTimer = 5.0;
          } else if (isRain && (profile.rainBehavior === 'mud-bathe' || profile.rainBehavior === 'submerge')) {
            a.state = 'wallow';
            a.targetX = a.waterX + jitterX;
            a.targetZ = a.waterZ + jitterZ;
            a.stateTimer = 6.0;
          } else {
            // Ethologically weighted idle/explore decision (+ Gemini AI influence when available)
            const rRoll = Math.sin(t * 3.7 + a.phase * 11.3 + i * 2.1) * 0.5 + 0.5;
            const gemPref = gemDir?.preferredState as EthologyAIState | undefined;
            if (gemPref && rRoll < 0.42 && gemPref !== 'rest') {
              a.state = gemPref;
              if (gemPref === 'eat') {
                a.targetX = a.feedX + jitterX;
                a.targetZ = a.feedZ + jitterZ;
              } else if (gemPref === 'drink' || gemPref === 'wallow') {
                a.targetX = a.waterX + jitterX;
                a.targetZ = a.waterZ + jitterZ;
              } else {
                const ang = (Math.sin(t * 1.9 + a.phase * 7.1) * 0.5 + 0.5) * Math.PI * 2;
                const distR = (0.25 + (Math.cos(t * 2.3 + a.phase) * 0.5 + 0.5) * 0.68) * a.roamRadius;
                a.targetX = a.homeX + Math.cos(ang) * distR;
                a.targetZ = a.homeZ + Math.sin(ang) * distR;
              }
              a.stateTimer = 5.4 + (i % 3) * 1.3;
            } else if (rRoll < 0.52) {
              a.state = profile.gait === 'prowl' || profile.gait === 'slither' ? 'stalk' : profile.eatStyle === 'trunk-forage' || profile.eatStyle === 'browse-high' || profile.eatStyle === 'filter-wade' ? 'forage' : 'wander';
              const ang = (Math.sin(t * 1.9 + a.phase * 7.1) * 0.5 + 0.5) * Math.PI * 2;
              const distR = (0.22 + (Math.cos(t * 2.3 + a.phase) * 0.5 + 0.5) * 0.72) * a.roamRadius;
              let nextX = a.homeX + Math.cos(ang) * distR;
              let nextZ = a.homeZ + Math.sin(ang) * distR;
              // Herd flocking attraction to a nearby herd-mate in same zone
              if (profile.herdGroup) {
                for (let j = 0; j < animatedAnimals.length; j++) {
                  if (j === i) continue;
                  const mate = animatedAnimals[j];
                  if (getEthologyProfile(mate.spId).herdGroup === profile.herdGroup && Math.abs(mate.homeX - a.homeX) < 1 && Math.hypot(mate.mesh.position.x - a.mesh.position.x, mate.mesh.position.z - a.mesh.position.z) < a.roamRadius * 1.2) {
                    nextX = nextX * 0.65 + mate.mesh.position.x * 0.35 + jitterX * 0.5;
                    nextZ = nextZ * 0.65 + mate.mesh.position.z * 0.35 + jitterZ * 0.5;
                    break;
                  }
                }
              }
              a.targetX = nextX;
              a.targetZ = nextZ;
              a.stateTimer = 4.6 + (i % 4) * 1.4;
            } else if (rRoll < 0.72) {
              a.state = 'eat';
              a.targetX = a.feedX + jitterX;
              a.targetZ = a.feedZ + jitterZ;
              a.stateTimer = 5.8 + (i % 3) * 1.5;
            } else if (rRoll < 0.88) {
              a.state = profile.drinkStyle === 'wallow-submerge' ? 'wallow' : 'drink';
              a.targetX = a.waterX + jitterX;
              a.targetZ = a.waterZ + jitterZ;
              a.stateTimer = 5.0 + (i % 3) * 1.4;
            } else {
              a.state = a.spId === 'croc' || a.spId === 'tortoise' ? 'bask' : 'rest';
              a.stateTimer = 4.2 + (i % 3) * 1.2;
            }
          }
        }

        const dx = a.targetX - a.mesh.position.x;
        const dz = a.targetZ - a.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        const effSpeed = a.speed * getActivityMultiplier(profile, tod, weather) * (a.state === 'stalk' ? 1.18 : 1);

        if (dist > 0.65 && a.state !== 'bask') {
          const step = Math.min(dist, effSpeed * stepDt);
          a.mesh.position.x += (dx / dist) * step;
          a.mesh.position.z += (dz / dist) * step;
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - a.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          a.yaw += diff * (1 - Math.exp(-4.5 * stepDt));
          a.mesh.rotation.y =
            profile.gait === 'slither' ? a.yaw + Math.sin(t * 6.5 + a.phase) * 0.28 : a.yaw;
          const isGLB = Boolean(a.mesh.userData.isGLB);
          const hasGLBAnim = Boolean(a.mesh.userData.hasGLBAnim);
          if (profile.gait === 'hop') {
            a.mesh.position.y = a.baseY + Math.abs(Math.sin(t * 7.2 + a.phase)) * 0.24;
            a.mesh.rotation.x = Math.cos(t * 7.2 + a.phase) * 0.12;
            a.mesh.rotation.z = 0;
            a.mesh.scale.set(1, 1, 1);
          } else if (profile.gait === 'slither') {
            a.mesh.position.y = a.baseY - 0.03;
            a.mesh.rotation.x = 0;
            a.mesh.rotation.z = Math.sin(t * 6.5 + a.phase) * 0.08;
            a.mesh.scale.set(1, 1, 1);
          } else if (isGLB && hasGLBAnim) {
            a.mesh.position.y = a.baseY;
            a.mesh.rotation.x = 0;
            a.mesh.rotation.z = 0;
            a.mesh.scale.set(1, 1, 1);
          } else if (isGLB) {
            const stride = Math.sin(t * (3.6 + effSpeed) + a.phase);
            a.mesh.position.y = a.baseY + Math.abs(stride) * (profile.gait === 'waddle' ? 0.04 : 0.065);
            a.mesh.rotation.x = 0;
            a.mesh.rotation.z = stride * (profile.gait === 'waddle' ? 0.06 : 0.025);
            a.mesh.scale.set(1, 1 + Math.sin(t * 2.0 + a.phase) * 0.012, 1);
          } else {
            a.mesh.position.y = a.baseY + Math.abs(Math.sin(t * (3.8 + effSpeed) + a.phase)) * 0.085;
            a.mesh.rotation.x = 0;
            a.mesh.rotation.z = Math.sin(t * (3.8 + effSpeed) + a.phase) * (profile.gait === 'waddle' ? 0.07 : 0.032);
            a.mesh.scale.set(1, 1 + Math.sin(t * 2.1 + a.phase) * 0.018, 1);
          }
        } else if (a.state === 'eat') {
          // Replenish fullness right at the feeding station!
          a.hunger = Math.min(100, a.hunger + 16 * stepDt);
          const isHighBrowse = profile.eatStyle === 'browse-high';
          const isTrunk = profile.eatStyle === 'trunk-forage';
          if (a.mesh.userData.isGLB) {
            const dip = Math.sin(t * 4.5 + a.phase) * 0.5 + 0.5;
            a.mesh.position.y = a.baseY;
            a.mesh.rotation.x = isHighBrowse ? -0.06 - dip * 0.06 : 0.06 + dip * 0.09;
            a.mesh.rotation.z = isTrunk ? Math.sin(t * 3.1 + a.phase) * 0.035 : Math.sin(t * 2.2 + a.phase) * 0.015;
            a.mesh.scale.set(1, 1 + dip * 0.016, 1);
          } else {
            const dip = Math.sin(t * 5.2 + a.phase) * 0.5 + 0.5;
            a.mesh.position.y = a.baseY;
            a.mesh.rotation.x = isHighBrowse ? -0.14 - dip * 0.08 : 0.14 + dip * 0.16;
            a.mesh.rotation.z = Math.sin(t * 2.4 + a.phase) * 0.024;
            a.mesh.scale.set(1, 1 + dip * 0.025, 1);
          }
        } else if (a.state === 'drink' || a.state === 'wallow') {
          // Replenish hydration right at the water pond/basin!
          a.thirst = Math.min(100, a.thirst + 18 * stepDt);
          const submergeDip = a.state === 'wallow' ? -0.12 : -0.02;
          if (a.mesh.userData.isGLB) {
            const lap = Math.sin(t * 5.4 + a.phase) * 0.5 + 0.5;
            a.mesh.position.y = a.baseY + (a.state === 'wallow' ? -0.08 : 0);
            a.mesh.rotation.x = a.state === 'wallow' ? 0.02 : 0.09 + lap * 0.07;
            a.mesh.rotation.z = a.state === 'wallow' ? Math.sin(t * 1.8 + a.phase) * 0.04 : 0;
            a.mesh.scale.set(1, 1 + lap * 0.01, 1);
          } else {
            const lap = Math.sin(t * 6.4 + a.phase) * 0.5 + 0.5;
            a.mesh.position.y = a.baseY + submergeDip;
            a.mesh.rotation.x = a.state === 'wallow' ? 0.04 : 0.2 + lap * 0.12;
            a.mesh.rotation.z = a.state === 'wallow' ? Math.sin(t * 1.9 + a.phase) * 0.05 : 0;
            a.mesh.scale.set(1, 0.96 + lap * 0.02, 1);
          }
        } else {
          if (a.mesh.userData.isGLB) {
            a.mesh.position.y = a.baseY;
            a.mesh.rotation.x = 0;
            a.mesh.rotation.z = Math.sin(t * 0.9 + a.phase) * 0.008;
            a.mesh.scale.set(1, 1 + Math.sin(t * 1.6 + a.phase) * 0.012, 1);
          } else {
            a.mesh.position.y = a.baseY;
            a.mesh.rotation.x = 0;
            a.mesh.rotation.z = Math.sin(t * 0.9 + a.phase) * 0.01;
            a.mesh.scale.set(1, 0.94 + Math.sin(t * 1.8 + a.phase) * 0.022, 1);
          }
        }

        if ((frameIndex + i) % 10 === 0) {
          animalStatusMapRef.current[a.spId] = {
            spId: a.spId,
            hunger: a.hunger,
            thirst: a.thirst,
            energy: a.energy,
            state: a.state,
            labelVi: gemDir?.moodActionVi || profile.habitVi[a.state],
            labelEn: gemDir?.moodActionEn || profile.habitEn[a.state],
          };
        }
      }

      // Advance GLTF skeletal animations (update every frame for crisp 144Hz motion, skip half-rate when > 20 mixers)
      const mixerCount = glbMixers.length;
      if (mixerCount <= 20) {
        for (let i = 0; i < mixerCount; i++) glbMixers[i].update(dt);
      } else {
        const parity = frameIndex & 1;
        const dt2 = dt * 2;
        for (let i = parity; i < mixerCount; i += 2) glbMixers[i].update(dt2);
      }

      // Graceful circling flight for animated Three.js tropical Parrots
      for (let i = 0; i < flyingBirds.length; i++) {
        const b = flyingBirds[i];
        const ang = t * b.speed + b.phase;
        const bx = b.centerX + Math.cos(ang) * b.radius;
        const bz = b.centerZ + Math.sin(ang) * b.radius;
        const by = b.height + Math.sin(t * 1.4 + b.phase) * 1.1;
        const nx = b.centerX + Math.cos(ang + 0.08) * b.radius;
        const nz = b.centerZ + Math.sin(ang + 0.08) * b.radius;
        b.group.position.set(bx, by, bz);
        b.group.rotation.y = Math.atan2(nx - bx, nz - bz);
      }

      // Distance-gated swimming swans, mallard ducks & koi fish at Botanical Pond (0, 12)
      const swimRangeSq = isLowPerf ? 64 * 64 : 95 * 95;
      if (p.x * p.x + (p.z - 12) * (p.z - 12) < swimRangeSq) {
        for (let i = 0; i < swimmingActors.length; i++) {
          const sw = swimmingActors[i];
          const ang = t * sw.speed + sw.phase;
          const dir = sw.speed >= 0 ? 0.06 : -0.06;
          const sx = sw.centerX + Math.cos(ang) * sw.radius;
          const sz = sw.centerZ + Math.sin(ang) * sw.radius;
          const nx = sw.centerX + Math.cos(ang + dir) * sw.radius;
          const nz = sw.centerZ + Math.sin(ang + dir) * sw.radius;
          sw.group.position.set(sx, sw.y + Math.sin(t * 2.2 + sw.phase) * sw.bobAmp, sz);
          sw.group.rotation.y = Math.atan2(nx - sx, nz - sz);
        }
      }

      // Distance-gated 34 butterflies inside the Glasshouse Conservatory
      const gdx = p.x - GLASSHOUSE_POS.x;
      const gdz = p.z - GLASSHOUSE_POS.z;
      const butterflyRangeSq = isLowPerf ? 54 * 54 : 78 * 78;
      if (gdx * gdx + gdz * gdz < butterflyRangeSq) {
        for (let i = 0; i < butterflyActors.length; i++) {
          const bf = butterflyActors[i];
          const px = bf.baseX + Math.sin(t * bf.freqX + bf.phase) * bf.radiusX;
          const pz = bf.baseZ + Math.cos(t * bf.freqZ + bf.phase * 1.3) * bf.radiusZ;
          const py = bf.baseY + Math.sin(t * bf.freqY + bf.phase * 2.1) * 0.85;
          const nx = bf.baseX + Math.sin((t + 0.05) * bf.freqX + bf.phase) * bf.radiusX;
          const nz = bf.baseZ + Math.cos((t + 0.05) * bf.freqZ + bf.phase * 1.3) * bf.radiusZ;
          bf.group.position.set(px, py, pz);
          bf.group.rotation.y = Math.atan2(nx - px, nz - pz);
          const flap = Math.sin(t * bf.flapSpeed + bf.phase) * 0.95;
          bf.wingL.rotation.z = flap;
          bf.wingR.rotation.z = -flap;
        }
      }

      // Lively NPC idle animation
      for (let i = 0; i < npcMeshes.length; i++) {
        const nm = npcMeshes[i];
        const headObj = nm.mesh.userData.head as THREE.Group | undefined;
        const limbsObj = nm.mesh.userData.limbs as
          | {legL: THREE.Group; legR: THREE.Group; armL: THREE.Group; armR: THREE.Group}
          | undefined;
        if (nm.npc.role === 'monkey-raider') {
          nm.mesh.position.y = 0.2 + Math.abs(Math.sin(t * 2.2)) * 2.4;
        } else if (nm.npc.role === 'students') {
          nm.mesh.position.y = Math.abs(Math.sin(t * 3.8)) * 0.14;
        } else if (nm.npc.role === 'guide' && limbsObj) {
          limbsObj.armR.rotation.z = -0.18 + Math.sin(t * 2.8) * 0.2;
          if (headObj) headObj.rotation.y = Math.sin(t * 1.1 + i) * 0.28;
        } else {
          nm.mesh.scale.y = 1 + Math.sin(t * 1.9 + i * 1.4) * 0.012;
          if (headObj) headObj.rotation.y = Math.sin(t * 0.85 + i * 1.7) * 0.22;
        }
      }

      // Distance-gated incense smoke at Đền Thờ Vua Hùng
      if ((p.x + 96) * (p.x + 96) + (p.z - 67.2) * (p.z - 67.2) < 115 * 115) {
        for (let i = 0; i < smokeSprites.length; i++) {
          const ph = (t * 0.34 + i / smokeSprites.length) % 1;
          smokeSprites[i].position.set(
            -96 + Math.sin(t * 1.2 + i) * 0.9 * ph,
            2.0 + ph * 11,
            67.2 + Math.cos(t * 0.9 + i) * 0.45 * ph,
          );
          smokeSprites[i].scale.setScalar(1.1 + ph * 3.5);
          (smokeSprites[i].material as THREE.SpriteMaterial).opacity = Math.sin(ph * Math.PI) * 0.34;
        }
      }

      // Frame-rate-independent rain centered around player (halved in 24P Low-Perf mode)
      rain.visible = isRain;
      if (isRain) {
        const activeRainCount = isLowPerf ? Math.floor(rainCount / 2) : rainCount;
        rainGeo.setDrawRange(0, activeRainCount * 2);
        const rp = rainGeo.attributes.position.array as Float32Array;
        const rainFall = 0.95 * dt * 60;
        for (let i = 0; i < activeRainCount; i++) {
          rainOffsets[i * 3 + 1] -= rainFall;
          if (rainOffsets[i * 3 + 1] < 0) rainOffsets[i * 3 + 1] = 34;
          const rx = p.x + rainOffsets[i * 3];
          const ry = rainOffsets[i * 3 + 1];
          const rz = p.z + rainOffsets[i * 3 + 2];
          rp[i * 6] = rx;
          rp[i * 6 + 1] = ry;
          rp[i * 6 + 2] = rz;
          rp[i * 6 + 3] = rx - 0.12;
          rp[i * 6 + 4] = ry - 1.5;
          rp[i * 6 + 5] = rz;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      // Frame-rate-independent falling golden leaves centered near player (halved in 24P Low-Perf mode)
      const activeLeafCount = isLowPerf ? Math.floor(leafCount / 2) : leafCount;
      leafGeo.setDrawRange(0, activeLeafCount);
      const lp = leafGeo.attributes.position.array as Float32Array;
      const leafFall = (isRain ? 0.09 : 0.03) * dt * 60;
      for (let i = 0; i < activeLeafCount; i++) {
        lp[i * 3 + 1] -= leafFall;
        if (lp[i * 3 + 1] < 0.3) {
          lp[i * 3] = p.x + (Math.random() - 0.5) * 60;
          lp[i * 3 + 1] = 14 + Math.random() * 8;
          lp[i * 3 + 2] = p.z + (Math.random() - 0.5) * 60;
        }
      }
      leafGeo.attributes.position.needsUpdate = true;

      for (let i = 0; i < waterMats.length; i++) {
        waterMats[i].uniforms.uTime.value = t;
      }

      // Sync real connected Multiplayer teammate 3D avatars (cached skin/name + frame-rate-independent lerp!)
      liveIdsSet.clear();
      const remoteLerp = 1 - Math.exp(-12 * dt);
      const members = mpMembersRef.current;
      for (let i = 0; i < members.length; i++) {
        const m = members[i];
        if (m.id === selfIdRef.current) continue;
        liveIdsSet.add(m.id);
        let av = remoteAvatarMap.get(m.id);
        if (!av) {
          av = buildExplorerAvatar(m.color);
          scene.add(av);
          remoteAvatarMap.set(m.id, av);
        }
        const skinKey = m.skinId ?? '';
        const distSqToPlayer = (m.x - p.x) * (m.x - p.x) + (m.z - p.z) * (m.z - p.z);
        if (av.userData.reqSkinKey !== skinKey && (!isLowPerf || distSqToPlayer < 85 * 85)) {
          av.userData.reqSkinKey = skinKey;
          upgradePlayerAvatarWithGLB(av, () => sceneDisposed, !isSoftwareGl && !isLowPerf, m.skinId);
        }
        const accent = m.color || getSkinById(m.skinId).accentColor;
        const nameKey = `${m.name}|${accent}`;
        if (av.userData.reqNameKey !== nameKey) {
          av.userData.reqNameKey = nameKey;
          updateAvatarNameplate(av, m.name, accent);
        }
        const targetY = m.sitting ? -0.34 : 0.08;
        tmpRemotePos.set(m.x, targetY, m.z);
        av.position.lerp(tmpRemotePos, remoteLerp);
        av.rotation.y = m.yaw;
        av.rotation.x = m.sitting ? -0.06 : 0;
      }
      for (const [id, av] of remoteAvatarMap.entries()) {
        if (!liveIdsSet.has(id)) {
          scene.remove(av);
          remoteAvatarMap.delete(id);
        }
      }

      // Sync shared Co-op Pin beacons with proper GPU disposal
      if (mpPinsRef.current.length !== lastPinCount) {
        lastPinCount = mpPinsRef.current.length;
        while (pinBeaconGroup.children.length > 0) {
          const ch = pinBeaconGroup.children[0] as THREE.Mesh;
          pinBeaconGroup.remove(ch);
          ch.geometry?.dispose();
          if (ch.material instanceof THREE.Material) ch.material.dispose();
        }
        for (const pin of mpPinsRef.current) {
          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.55, 22, 8),
            new THREE.MeshBasicMaterial({color: '#38bdf8', transparent: true, opacity: 0.45}),
          );
          beam.position.set(pin.x, 11, pin.z);
          pinBeaconGroup.add(beam);
        }
      }

      // Player avatar: cached skin/nameplate swap + sitting on stone bench posture!
      const localSkin = playerSkinRef.current;
      if (lastLocalSkinKey !== localSkin) {
        lastLocalSkinKey = localSkin;
        upgradePlayerAvatarWithGLB(avatar, () => sceneDisposed, !isSoftwareGl && !isLowPerf, localSkin);
      }
      const localAccent = getSkinById(localSkin).accentColor;
      const localNameKey = `${mpNameRef.current}|${localAccent}`;
      if (lastLocalNameKey !== localNameKey) {
        lastLocalNameKey = localNameKey;
        updateAvatarNameplate(avatar, mpNameRef.current, localAccent);
      }
      const isSeatedLocal = Boolean(sittingBenchRef.current);
      const isMoving = !isSeatedLocal && Math.abs(Math.sin(p.bob)) > 0.02;
      avatar.position.set(
        p.x,
        isSeatedLocal ? -0.34 : isMoving ? Math.abs(Math.sin(p.bob)) * 0.09 : 0,
        p.z,
      );
      avatar.rotation.y = p.yaw;
      if (avatar.userData.isGLB) {
        avatar.rotation.z = isMoving ? Math.sin(p.bob) * 0.04 : 0;
        avatar.rotation.x = isSeatedLocal ? -0.06 : isMoving ? 0.045 : 0;
      } else {
        avatar.rotation.z = 0;
        avatar.rotation.x = isSeatedLocal ? -0.08 : 0;
      }
      const limbs = avatar.userData.limbs as
        | {legL: THREE.Group; legR: THREE.Group; armL: THREE.Group; armR: THREE.Group}
        | undefined;
      if (limbs) {
        const swing = isMoving ? Math.sin(p.bob) * 0.52 : 0;
        limbs.legL.rotation.x = swing;
        limbs.legR.rotation.x = -swing;
        limbs.armL.rotation.x = -swing * 0.72;
        limbs.armR.rotation.x = swing * 0.72;
      }

      syncAvatarThirdPersonHeldItem(avatar, heldItemRef.current);

      const fpMode: 'none' | 'phone' | 'backpack' = phoneOpenRef.current
        ? 'phone'
        : invOpenRef.current
          ? 'backpack'
          : 'none';
      const vm = fpMode !== 'none' ? '3d-fp' : viewModeRef.current;
      const lYaw = lookRef.current.yaw;
      const lPitch = lookRef.current.pitch;
      const cosP = Math.cos(lPitch);
      const sinP = Math.sin(lPitch);
      let tx = p.x;
      let ty = 6.2;
      let tz = p.z;
      let lx = p.x;
      let ly = 1.6;
      let lz = p.z;
      if (vm === '3d-fp') {
        avatar.visible = false;
        tx = p.x;
        ty = 2.0;
        tz = p.z;
        lx = p.x + Math.sin(lYaw) * cosP * 14;
        ly = 2.0 - sinP * 12;
        lz = p.z + Math.cos(lYaw) * cosP * 14;
      } else if (vm === '3d-front') {
        avatar.visible = true;
        const dist = 12.2;
        tx = p.x + Math.sin(lYaw) * cosP * dist;
        ty = 2.2 + Math.max(0.8, sinP * dist + 2.8);
        tz = p.z + Math.cos(lYaw) * cosP * dist;
      } else {
        avatar.visible = true;
        const dist = 13.0;
        tx = p.x - Math.sin(lYaw) * cosP * dist;
        ty = 2.2 + Math.max(0.8, sinP * dist + 3.2);
        tz = p.z - Math.cos(lYaw) * cosP * dist;
      }
      const posAlpha = fpMode !== 'none' ? 1 : 1 - Math.exp(-12 * dt);
      const lookAlpha = fpMode !== 'none' ? 1 : 1 - Math.exp(-14 * dt);
      tmpCamTarget.set(tx, ty, tz);
      tmpLookTarget.set(lx, ly, lz);
      camPosSmooth.lerp(tmpCamTarget, posAlpha);
      camLookSmooth.lerp(tmpLookTarget, lookAlpha);
      camera.position.copy(camPosSmooth);
      camera.lookAt(camLookSmooth);

      // Update camera-locked First-Person 3D Rig (sync inventory ONLY when object ref changes!)
      const curInv = saveRef.current.inventory;
      if (curInv !== lastInvRef) {
        lastInvRef = curInv;
        fpRig.syncInventory(curInv);
      }
      fpRig.update(dt, t, fpMode, heldItemRef.current, isMoving, pointerNDCRef.current);

      const activeNear = nearZoneRef.current;
      const pulse = 0.55 + Math.sin(t * 9) * 0.45;
      for (let i = 0; i < SAIGON_ZOO_ZONES.length; i++) {
        const z = SAIGON_ZOO_ZONES[i];
        const entry = zoneRings.get(z.id);
        if (!entry) continue;
        if (activeNear === z.id) {
          entry.ringMat.color.set('#FFFFFF');
          entry.ringMat.emissiveIntensity = isTouchRef.current ? pulse * 1.4 : 0.72;
          entry.padMat.emissive.set('#FFFFFF');
          entry.padMat.emissiveIntensity = isTouchRef.current ? pulse * 0.28 : 0.1;
        } else if (entry.ringMat.emissiveIntensity !== 0) {
          entry.ringMat.color.set(z.borderColor);
          entry.ringMat.emissiveIntensity = 0;
          entry.padMat.emissiveIntensity = 0;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDrawSoft(animate);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    return () => {
      sceneDisposed = true;
      cancelAnimationFrame(rafId);
      if (softTimerId) window.clearTimeout(softTimerId);
      renderFrameNowRef.current = null;
      resizeObs.disconnect();
      resizeRendererRef.current = null;
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      fpRig.dispose();
      fpRigRef.current = null;
      grassPBR.dispose();
      aerialGroundTex.dispose();
      roadPBR.dispose();
      barkPBR.dispose();
      foliagePBR.dispose();
      plasterPBR.dispose();
      tilePBR.dispose();
      smokeTex.dispose();
      bokehTex.dispose();
      skyDome.dispose();
      waterMats.forEach((m) => m.dispose());
      rayMat.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
      webglCanvasRef.current = null;
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is3D]);

  // Refit Three.js canvas when entering/exiting fullscreen or rotating landscape
  useEffect(() => {
    const id = window.requestAnimationFrame(() => resizeRendererRef.current?.());
    const t = window.setTimeout(() => resizeRendererRef.current?.(), 180);
    return () => {
      window.cancelAnimationFrame(id);
      window.clearTimeout(t);
    };
  }, [isFullscreen, isCssRotated]);

  // ===== 2D VIEW =====
  useEffect(() => {
    if (is3D) return;
    const canvas = canvas2dRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastT = performance.now();
    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      const dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;
      stepWorld(dt);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 760;
      const h = canvas.clientHeight || 480;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const p = playerRef.current;
      ctx.fillStyle = weatherRef.current === 'rain' ? '#475569' : timeRef.current === 'sunset' ? '#c28b6b' : '#3a5a30';
      ctx.fillRect(0, 0, w, h);

      if (viewModeRef.current === '2d-top') {
        const sx = (x: number) => w / 2 + x * (w / (ZOO_WORLD_HALF * 2));
        const sy = (z: number) => h / 2 + z * (h / (ZOO_WORLD_HALF * 2));
        for (const z of SAIGON_ZOO_ZONES) {
          const cx = sx(z.x);
          const cy = sy(z.z);
          const r = z.radius * (Math.min(w, h) / (ZOO_WORLD_HALF * 2));
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(16, r), 0, Math.PI * 2);
          ctx.fillStyle = z.groundColor;
          ctx.fill();
          ctx.strokeStyle = nearZoneRef.current === z.id ? '#FFFFFF' : z.borderColor;
          ctx.lineWidth = nearZoneRef.current === z.id ? 4 : 2;
          ctx.stroke();
          ctx.font = '18px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(z.emoji, cx, cy);
        }
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.z), 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const gy = h * 0.72;
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(0, 0, w, gy);
        for (const z of SAIGON_ZOO_ZONES) {
          const cx = w / 2 + (z.x - p.x) * 4;
          if (cx < -80 || cx > w + 80) continue;
          ctx.fillStyle = z.groundColor;
          ctx.beginPath();
          ctx.roundRect(cx - 38, gy - 38, 76, 40, 12);
          ctx.fill();
          ctx.font = '22px serif';
          ctx.textAlign = 'center';
          ctx.fillText(z.emoji, cx, gy - 12);
        }
        ctx.fillStyle = '#E11D48';
        ctx.fillRect(w / 2 - 10, gy - 40, 20, 40);
      }
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is3D]);

  // Capture photo with RAW Film grading + rarity scoring + auto-save into ZooDex + Photo Quests!
  const captureRawDataUrl = (small = false): string => {
    const targetCanvas = is3D ? webglCanvasRef.current : canvas2dRef.current;
    if (!targetCanvas) return '';
    try {
      // With preserveDrawingBuffer: false, render one fresh frame synchronously right before reading pixels
      if (is3D) renderFrameNowRef.current?.();
      const activeMood: FilmMood = weather === 'rain' ? 'rain' : timeOfDay;
      const full = filmGrade ? compositeRawFilmPhoto(targetCanvas, activeMood) : targetCanvas.toDataURL('image/png');
      if (!small) return full;
      // Create compact JPEG thumbnail for ZooDex & postcard WS broadcast
      const thumb = document.createElement('canvas');
      thumb.width = 240;
      thumb.height = 150;
      const tCtx = thumb.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(targetCanvas, 0, 0, 240, 150);
        return thumb.toDataURL('image/jpeg', 0.72);
      }
      return full;
    } catch {
      return '';
    }
  };

  const takePhoto = () => {
    setPhotoFlash(true);
    window.setTimeout(() => setPhotoFlash(false), 180);
    soundEngine.playCelebrate();

    const fullUrl = captureRawDataUrl(false);
    const thumbUrl = captureRawDataUrl(true);
    if (fullUrl) {
      const link = document.createElement('a');
      link.download = `thao-cam-vien-${doodleFrame}-raw-${Date.now()}.png`;
      link.href = fullUrl;
      link.click();
    }

    const zone = SAIGON_ZOO_ZONES.find((z) => z.id === nearZoneRef.current) ?? SAIGON_ZOO_ZONES[2];
    const zoneSpecs = ZOO_SPECIES.filter((sp) => sp.zoneId === zone.id);
    const picked = zoneSpecs.find((sp) => !save.unlockedSpecies.includes(sp.id)) ?? zoneSpecs[0];
    if (picked) {
      const golden = picked.activeTime === 'all' || picked.activeTime === timeOfDay;
      const zoomBonus = photoZoom >= 2.0 ? 1 : 0;
      const grade: 'S' | 'A' | 'B' | 'C' =
        picked.rarity === 'Huyền thoại' && golden ? 'S' : golden && zoomBonus ? 'S' : golden ? 'A' : picked.rarity === 'Phổ thông' ? 'C' : 'B';
      const keychainBoost = (save.inventory.capy_keychain ?? 0) > 0 ? 1.1 : 1;
      const pts = Math.round((grade === 'S' ? 25 : grade === 'A' ? 18 : grade === 'B' ? 12 : 8) * keychainBoost);

      const questMatch = ZOO_PHOTO_QUESTS.find((q) => q.targetSpeciesId === picked.id && !save.questsDone.includes(q.id));

      updateSave((s) => ({
        ...s,
        photosTaken: s.photosTaken + 1,
        bonusPoints: s.bonusPoints + pts + (questMatch ? questMatch.reward : 0),
        unlockedSpecies: s.unlockedSpecies.includes(picked.id) ? s.unlockedSpecies : [...s.unlockedSpecies, picked.id],
        questsDone: questMatch ? [...s.questsDone, questMatch.id] : s.questsDone,
        photoAlbum: thumbUrl
          ? {
              ...s.photoAlbum,
              [picked.id]: {speciesId: picked.id, dataUrl: thumbUrl, grade, takenAt: Date.now(), timeOfDay},
            }
          : s.photoAlbum,
      }));
      showToast(
        `📸 ${picked.emoji} ${picked.name} [Hạng ${grade}] +${pts}đ${questMatch ? ` · ✅ Quest +${questMatch.reward}đ!` : ''}`,
      );
    }
  };

  const useConsumable = (id: string) => {
    const cnt = save.inventory[id] ?? 0;
    const item = ZOO_FOOD_ITEMS.find((i) => i.id === id);
    if (!item || cnt <= 0) {
      showToast('Hết vật phẩm — Hãy mua ở Quầy lưu niệm / Cô Ba nước mía!');
      return;
    }
    soundEngine.playUiTap(1.18);
    updateSave((s) => ({...s, inventory: {...s.inventory, [id]: cnt - 1}}));
    if (cnt - 1 <= 0 && heldItemId === id) {
      setHeldItemId(null);
    }
    const stGain = id === 'sugarcane_juice' ? 45 : id === 'kumquat_tea' ? 40 : id === 'banh_mi' ? 38 : id === 'water' ? 35 : id === 'fruit_cup' ? 32 : id === 'ice_cream' ? 30 : 24;
    const cool = id === 'ice_cream' ? 18 : id === 'kumquat_tea' ? 16 : id === 'fan' ? 15 : id === 'sugarcane_juice' ? 14 : id === 'water' ? 10 : 5;
    staminaRef.current = Math.min(100, staminaRef.current + stGain);
    tempRef.current = Math.max(23, tempRef.current - cool);
    setStamina(Math.round(staminaRef.current));
    setTempC(Math.round(tempRef.current));
    showToast(`${item.emoji} Đã dùng ${item.name}: +${stGain} Thể lực, -${cool}°C!`);
  };

  const buyItem = (id: string, cost: number, name: string) => {
    if (availablePoints < cost) return;
    soundEngine.playUiTap(1.1);
    updateSave((s) => ({
      ...s,
      spentPoints: s.spentPoints + cost,
      inventory: {...s.inventory, [id]: (s.inventory[id] ?? 0) + 1},
    }));
    showToast(`Đã mua 1 ${name}`);
  };

  const feedSpecies = (spId: string, requiredFoodId: string, name: string, chosenFoodId?: string) => {
    const usedId = chosenFoodId ?? requiredFoodId;
    const have = save.inventory[usedId] ?? 0;
    if (have <= 0) {
      showToast(`Bạn chưa có thức ăn chuẩn — Hãy ghé Cửa hàng!`);
      return;
    }
    if (usedId !== requiredFoodId) {
      updateSave((s) => ({
        ...s,
        violations: s.violations + 1,
        inventory: {...s.inventory, [usedId]: have - 1},
      }));
      showToast(`⚠️ Vi phạm nội quy: Không cho ${name} ăn sai loại! Thú hơi hoảng sợ.`);
      return;
    }
    soundEngine.playCelebrate();
    manualFeedPulseRef.current = {spId, at: Date.now()};
    const prevSnap = animalStatusMapRef.current[spId];
    if (prevSnap) {
      const prof = getEthologyProfile(spId);
      const nextSnap: AnimalAINeedSnapshot = {
        ...prevSnap,
        hunger: Math.min(100, prevSnap.hunger + 30),
        state: 'eat',
        labelVi: prof.habitVi.eat,
        labelEn: prof.habitEn.eat,
      };
      animalStatusMapRef.current[spId] = nextSnap;
      if (aiAnimalIdRef.current === spId) setAiLiveStatus(nextSnap);
    }
    updateSave((s) => ({
      ...s,
      bonusPoints: s.bonusPoints + 12,
      inventory: {...s.inventory, [usedId]: have - 1},
      affinity: {...s.affinity, [spId]: Math.min(100, (s.affinity[spId] ?? 0) + 22)},
      unlockedSpecies: s.unlockedSpecies.includes(spId) ? s.unlockedSpecies : [...s.unlockedSpecies, spId],
    }));
    showToast(`❤️ Cho ${name} ăn đúng chuẩn sở thú! Thân thiện +22%, +12đ!`);
  };

  const openZone = useMemo(() => SAIGON_ZOO_ZONES.find((z) => z.id === openZoneId) ?? null, [openZoneId]);
  const nearZone = useMemo(() => SAIGON_ZOO_ZONES.find((z) => z.id === nearZoneId) ?? null, [nearZoneId]);
  const nearNpc = useMemo(() => ZOO_NPCS.find((n) => n.id === nearNpcId) ?? null, [nearNpcId]);

  // Joystick handlers
  const onJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {id: e.pointerId, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2};
  };
  const onJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = joyOriginRef.current;
    if (!o || o.id !== e.pointerId) return;
    const maxR = 34;
    const rawDx = e.clientX - o.cx;
    const rawDy = e.clientY - o.cy;
    const dx = isCssRotatedRef.current ? rawDy : rawDx;
    const dy = isCssRotatedRef.current ? -rawDx : rawDy;
    const d = Math.hypot(dx, dy);
    const k = d > maxR ? maxR / d : 1;
    setJoyKnob({x: dx * k, y: dy * k});
    joyRef.current = {dx: (dx * k) / maxR, dy: (dy * k) / maxR};
  };
  const onJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOriginRef.current?.id === e.pointerId) {
      joyOriginRef.current = null;
      joyRef.current = {dx: 0, dy: 0};
      setJoyKnob({x: 0, y: 0});
    }
  };

  const nearStation = useMemo(() => WORLD_STATIONS.find((s) => s.id === nearStationId) ?? null, [nearStationId]);

  const cycleViewMode = () => {
    const idx = VIEW_MODES.findIndex((m) => m.id === viewMode);
    const next = VIEW_MODES[(idx + 1) % VIEW_MODES.length];
    soundEngine.playUiTap(1.08);
    setViewMode(next.id);
    showToast(`👁️ Góc nhìn: ${next.label}`);
  };

  return (
    <div
      className={
        isFullscreen
          ? 'relative w-full h-full bg-slate-950 overflow-hidden select-none rounded-xl'
          : 'relative w-full h-[64vh] min-h-[420px] max-h-[680px] rounded-3xl bg-slate-950 overflow-hidden select-none shadow-2xl border border-emerald-500/25'
      }
    >
      {/* Fullscreen 3D/2D Viewport — swipe anywhere to look! */}
      {is3D ? (
        <div ref={threeMountRef} className="absolute inset-0 w-full h-full touch-none" />
      ) : (
        <canvas ref={canvas2dRef} className="absolute inset-0 w-full h-full block touch-none" />
      )}

      <CinematicFilmOverlay mood={weather === 'rain' ? 'rain' : timeOfDay} enabled={filmGrade && is3D} />

      {/* Doodle Frames during Photo Mode */}
      {photoMode && doodleFrame === 'polaroid' && (
        <div className="pointer-events-none absolute inset-4 border-[14px] border-b-[46px] border-[#f6f1e6] shadow-2xl flex items-end justify-center pb-2">
          <span className="text-xs font-black text-slate-800 tracking-wide">
            Thảo Cầm Viên Sài Gòn · {nearZone?.name || 'RAW Film'}
          </span>
        </div>
      )}
      {photoMode && doodleFrame === 'capy' && (
        <div className="pointer-events-none absolute inset-3 rounded-3xl border-4 border-dashed border-amber-300/80 flex items-start justify-between p-3 text-2xl">
          <span>🦫</span>
          <span>🪷</span>
        </div>
      )}
      {photoMode && doodleFrame === 'film' && (
        <div className="pointer-events-none absolute inset-0 border-y-[18px] border-black flex items-end justify-end px-5 pb-1 text-[10px] font-mono text-amber-400">
          KODAK 400 · {photoZoom.toFixed(1)}× TELE
        </div>
      )}

      {photoFlash && <div className="pointer-events-none absolute inset-0 bg-white/90 z-30" />}

      {/* Minimal Top-Left Exit + Stamina/Temp HUD */}
      {!photoMode && (
        <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
          {onExit && !isFullscreen && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(0.95);
                onExit();
              }}
              aria-label="Thoát Thảo Cầm Viên"
              className="w-10 h-10 rounded-full bg-slate-950/85 border border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer hover:bg-slate-900"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="pointer-events-none inline-flex items-center gap-2.5 rounded-full bg-slate-950/80 border border-white/15 px-3 py-1.5 text-[11px] font-bold text-white tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-lime-300" />
              {stamina}%
            </span>
            <span className="inline-flex items-center gap-1">
              <Thermometer className={`w-3.5 h-3.5 ${tempC >= 35 ? 'text-rose-400' : 'text-sky-300'}`} />
              {tempC}°C{inShade ? ' ⛱️' : ''}
            </span>
          </div>
          {adminToken && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.05);
                  setAdminCoordX(String(Math.round(playerRef.current.x)));
                  setAdminCoordZ(String(Math.round(playerRef.current.z)));
                  setAdminOpen((v) => !v);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-slate-950/85 border border-amber-400/60 px-2.5 py-1.5 text-[11px] font-black text-amber-300 shadow-lg hover:bg-slate-900 cursor-pointer"
                title="Bảng thử nghiệm Quản trị viên"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Test</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.15);
                  updateSave((s) => ({
                    ...s,
                    unlockedSpecies: Array.from(new Set([...s.unlockedSpecies, ...ZOO_SPECIES.map((sp) => sp.id)])),
                    questsDone: Array.from(new Set([...s.questsDone, ...ZOO_PHOTO_QUESTS.map((q) => q.id)])),
                    museumDone: Array.from(new Set([...s.museumDone, ...MUSEUM_QUIZZES.map((m) => m.id)])),
                    shortcutUnlocked: true,
                    bonusPoints: s.bonusPoints + 150,
                  }));
                  setVictoryOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-2.5 py-1.5 text-[11px] font-black shadow-lg hover:brightness-105 cursor-pointer"
                title="Hoàn thành & Dịch chuyển về màn Chiến thắng (Admin Test)"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Thắng</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Top-Right Cluster: Online Badge + Skin & Name Folder + View Mode */}
      {!photoMode && (
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.08);
              refreshZooRooms();
              setRoomModalOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 border px-3 py-1.5 text-[11px] font-black shadow-lg cursor-pointer hover:bg-slate-900 ${
              roomMeta.roomType === 'public-lowperf'
                ? 'border-amber-400/50 text-amber-200'
                : roomMeta.roomType === 'private'
                  ? 'border-rose-400/50 text-rose-200'
                  : 'border-emerald-400/50 text-emerald-200'
            }`}
            title={
              isEn
                ? 'Rooms (Private 2-10P / Shared 2-10P / Public 24P Low-Perf)'
                : 'Chọn & Tạo Phòng (Riêng 2-10P · Chung 2-10P · Công cộng 24P)'
            }
          >
            {roomMeta.roomType === 'public-lowperf' ? (
              <Zap className="w-3.5 h-3.5" />
            ) : roomMeta.roomType === 'private' ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{roomMeta.code}</span>
            <span className="tabular-nums">
              {Math.max(1, mpMembers.length)}/{roomMeta.maxPlayers}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.08);
              setChatDrawerOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 border border-sky-400/45 px-3 py-1.5 text-[11px] font-black text-sky-200 shadow-lg cursor-pointer hover:bg-slate-900"
            title={isEn ? 'Live Multiplayer Chat' : 'Trò chuyện trực tiếp'}
          >
            <span className={`w-2 h-2 rounded-full ${mpConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Chat' : 'Chat'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.08);
              setSkinModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 border border-emerald-400/50 px-3 py-1.5 text-[11px] font-black text-emerald-200 shadow-lg cursor-pointer hover:bg-slate-900"
            title={isEn ? 'Skin Folder & Character Name' : 'Thư mục Skin & Đặt tên nhân vật'}
          >
            <User className="w-3.5 h-3.5" />
            <span className="max-w-[84px] truncate hidden sm:inline">{mpName}</span>
            <span className="sm:hidden">{getSkinById(playerSkinId).emoji}</span>
          </button>
          <button
            type="button"
            onClick={cycleViewMode}
            title={isEn ? 'Switch Camera View' : 'Chuyển góc nhìn (3D Sau / Trước / Thứ nhất / 2D)'}
            aria-label={isEn ? 'Switch camera view' : 'Chuyển góc nhìn'}
            className="w-10 h-10 rounded-full bg-slate-950/85 border border-white/30 text-white flex items-center justify-center shadow-xl cursor-pointer hover:scale-105 active:scale-95 transition"
          >
            <Eye className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Photo Mode Controls */}
      {photoMode && (
        <div className="absolute inset-x-0 bottom-6 z-20 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 rounded-full bg-slate-950/85 border border-white/25 px-4 py-1.5 text-white text-[11px] font-bold">
            <span>Zoom</span>
            <input
              type="range"
              min={1}
              max={4}
              step={0.1}
              value={photoZoom}
              onChange={(e) => setPhotoZoom(Number(e.target.value))}
              className="w-28 accent-amber-400"
            />
            <span className="tabular-nums text-amber-300">{photoZoom.toFixed(1)}×</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={takePhoto}
              className="inline-flex items-center gap-2 rounded-full bg-white text-slate-950 px-5 py-2.5 text-sm font-black shadow-2xl cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Chụp RAW
            </button>
            <button
              type="button"
              onClick={() => setPhotoMode(false)}
              className="rounded-full bg-slate-950/85 text-white px-4 py-2.5 text-xs font-black border border-white/30 cursor-pointer"
            >
              Thoát
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 rounded-2xl bg-slate-950/90 border border-amber-400/45 px-4 py-2 text-xs font-bold text-amber-100 shadow-2xl max-w-[90%] text-center">
          {toast}
        </div>
      )}

      {/* Virtual Joystick (Bottom-Left) — hidden while inspecting 3D Backpack/Phone */}
      {!photoMode && !invOpen && !phoneOpen && (
        <div
          onPointerDown={onJoyStart}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyEnd}
          onPointerCancel={onJoyEnd}
          className="absolute bottom-6 left-5 z-20 w-24 h-24 rounded-full bg-slate-950/68 border-2 border-white/35 touch-none flex items-center justify-center shadow-xl"
        >
          <div
            className="w-10 h-10 rounded-full bg-white/85 shadow-lg pointer-events-none"
            style={{transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`}}
          />
        </div>
      )}

      {/* Right Bottom Cluster: Context Interact (E) + 🎒 Inventory */}
      {!photoMode && !invOpen && !phoneOpen && (
        <div className="absolute bottom-6 right-5 z-20 flex flex-col items-end gap-2.5">
          {(sittingBenchId || nearBenchId) && (
            <button
              type="button"
              onClick={() => {
                if (sittingBenchRef.current) {
                  sittingBenchRef.current = null;
                  setSittingBenchId(null);
                  soundEngine.playUiTap(0.95);
                } else if (nearBenchRef.current) {
                  const sb = STONE_BENCH_SPOTS.find((b) => b.id === nearBenchRef.current);
                  if (sb) {
                    playerRef.current.x = sb.x;
                    playerRef.current.z = sb.z;
                    playerRef.current.vx = 0;
                    playerRef.current.vz = 0;
                    playerRef.current.yaw = sb.rotY;
                    sittingBenchRef.current = sb.id;
                    setSittingBenchId(sb.id);
                    soundEngine.playUiTap(1.12);
                    showToast(isEn ? '🪑 Sitting on stone bench — recovering stamina!' : '🪑 Đã ngồi nghỉ trên ghế đá — đang hồi thể lực!');
                  }
                }
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-950/90 border border-amber-300/60 px-3.5 py-2 text-white shadow-xl cursor-pointer hover:scale-105 transition"
            >
              {!isTouch && (
                <span className="w-6 h-6 rounded-full bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center">
                  E
                </span>
              )}
              <span className="text-left leading-tight">
                <span className="block text-[9px] text-amber-300 font-bold">
                  🪑 {sittingBenchId ? (isEn ? 'Resting' : 'Đang nghỉ ngơi') : (isEn ? 'Stone Bench' : 'Ghế đá')}
                </span>
                <span className="block text-xs font-black">
                  {sittingBenchId ? (isEn ? 'Stand Up' : 'Đứng dậy') : (isEn ? 'Sit on Stone Bench' : 'Ngồi ghế đá')}
                </span>
              </span>
            </button>
          )}
          {nearAnimalSpId && (() => {
            const sp = ZOO_SPECIES.find((s) => s.id === nearAnimalSpId);
            if (!sp) return null;
            return (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.15);
                  setAiAnimalSpId(sp.id);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-950/92 border border-emerald-400/60 px-3.5 py-2 text-white shadow-xl cursor-pointer hover:scale-105 transition"
              >
                {!isTouch && (
                  <span className="w-6 h-6 rounded-full bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center">
                    F
                  </span>
                )}
                <span className="text-left leading-tight">
                  <span className="block text-[9px] text-emerald-300 font-bold flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" /> {isEn ? 'Talk with AI 3D' : 'Tương tác AI 3D'}
                  </span>
                  <span className="block text-xs font-black">
                    {sp.emoji} {sp.name}
                  </span>
                </span>
              </button>
            );
          })()}
          {(nearStation || nearNpc || nearZone) && (
            <button
              type="button"
              onClick={() => {
                if (nearStation) {
                  if (nearStation.kind === 'museum') setMuseumOpen(true);
                  else setShopOpen(true);
                } else if (nearNpc) {
                  setOpenNpc(nearNpc);
                  if (nearNpc.role === 'guard' && !save.shortcutUnlocked) {
                    updateSave((s) => ({...s, shortcutUnlocked: true}));
                    showToast('🔓 Bác Bảo Vệ đã mở lối tắt bí mật Đền Hùng ↔ Mèo Lớn!');
                  }
                } else if (nearZone) {
                  setOpenZoneId(nearZone.id);
                }
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-950/90 border border-white/35 px-3.5 py-2 text-white shadow-xl cursor-pointer hover:scale-105 transition"
            >
              {!isTouch && (
                <span className="w-6 h-6 rounded-full bg-white text-slate-950 font-black text-xs flex items-center justify-center">
                  E
                </span>
              )}
              <span className="text-left leading-tight">
                <span className="block text-[9px] text-amber-300 font-bold">
                  {nearStation ? `${nearStation.emoji} Vào` : nearNpc ? `${nearNpc.emoji} Gặp` : `${nearZone?.emoji} Mở`}
                </span>
                <span className="block text-xs font-black">
                  {nearStation ? nearStation.label : nearNpc ? nearNpc.name : nearZone?.name}
                </span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.08);
              setInvOpen(true);
            }}
            aria-label="Mở Kho Đồ (Balo)"
            title="Kho Đồ · Điện thoại · Ví tiền · Nước mía (I)"
            className="w-14 h-14 rounded-2xl bg-slate-950/90 border-2 border-emerald-400/55 text-white flex flex-col items-center justify-center shadow-2xl cursor-pointer hover:scale-105 active:scale-95 transition"
          >
            <Backpack className="w-6 h-6 text-emerald-300" />
            <span className="text-[9px] font-black leading-none mt-0.5">Kho đồ</span>
          </button>
        </div>
      )}

      {/* Shop Modal (Drinks, Snacks, Authorized Feed, Souvenirs) */}
      {shopOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[92%] overflow-y-auto rounded-3xl bg-slate-900 border border-amber-400/40 p-5 text-white space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-amber-300">🥤 Quầy Nước Mía, Thức Ăn Chuẩn & Lưu Niệm</h3>
                <p className="text-xs text-slate-300">Điểm Streak khả dụng: <strong className="text-amber-200">{availablePoints}đ</strong></p>
              </div>
              <button type="button" onClick={() => setShopOpen(false)} className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ZOO_FOOD_ITEMS.map((it) => (
                <div key={it.id} className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black">{it.emoji} {it.name} <span className="text-slate-400">(Có {save.inventory[it.id] ?? 0})</span></p>
                    <p className="text-[10px] text-slate-300">{it.effectLabel}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {(it.kind === 'drink' || it.kind === 'snack' || it.kind === 'fan') && (save.inventory[it.id] ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => useConsumable(it.id)}
                        className="rounded-xl bg-emerald-500 text-slate-950 px-2.5 py-1.5 text-[10px] font-black cursor-pointer"
                      >
                        Dùng
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={availablePoints < it.cost}
                      onClick={() => buyItem(it.id, it.cost, it.name)}
                      className="rounded-xl bg-amber-400 disabled:opacity-40 text-slate-950 px-2.5 py-1.5 text-[10px] font-black cursor-pointer"
                    >
                      {it.cost}đ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* NPC Dialog Modal */}
      {openNpc && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[92%] overflow-y-auto rounded-3xl bg-slate-900 border border-emerald-400/40 p-5 text-white space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-3xl">{openNpc.emoji}</span>
                <div>
                  <h3 className="text-base font-black">{openNpc.name}</h3>
                  <p className="text-[11px] text-amber-300 font-bold">{openNpc.hint}</p>
                </div>
              </div>
              <button type="button" onClick={() => setOpenNpc(null)} className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed bg-slate-950/70 rounded-2xl p-3.5 border border-slate-800">
              “{openNpc.dialogue}”
            </p>
            <div className="flex flex-wrap gap-2">
              {openNpc.role === 'vendor' && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenNpc(null);
                    setShopOpen(true);
                  }}
                  className="rounded-xl bg-amber-400 text-slate-950 px-4 py-2 text-xs font-black cursor-pointer"
                >
                  Mở Quầy Hàng
                </button>
              )}
              {openNpc.role === 'photographer' && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenNpc(null);
                    setPhoneTab('quests');
                    setPhoneOpen(true);
                  }}
                  className="rounded-xl bg-sky-400 text-slate-950 px-4 py-2 text-xs font-black cursor-pointer"
                >
                  Xem Quest Chụp Ảnh
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpenNpc(null)}
                className="rounded-xl bg-slate-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zone Detail Modal (Species Feeding, Big Cat Nap Cycle, Monkey Mini-Game) */}
      {openZone && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[92%] overflow-y-auto rounded-3xl bg-slate-900 border border-emerald-400/40 p-5 text-white space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-black">{openZone.emoji} {openZone.name}</h3>
                <p className="text-xs text-slate-300 mt-0.5">{openZone.description}</p>
              </div>
              <button type="button" onClick={() => setOpenZoneId(null)} className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            {openZone.isMonkeyDanger && (
              <div className="rounded-2xl bg-amber-950/70 border border-amber-400/50 p-3.5 space-y-2">
                <p className="text-xs font-black text-amber-200 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Mini-Game: Né Khỉ Giật Đồ!
                </p>
                {!monkeyGame.active ? (
                  <button
                    type="button"
                    onClick={() => setMonkeyGame({active: true, score: 0, timeLeft: 12, side: 'left'})}
                    className="rounded-xl bg-amber-400 text-slate-950 px-4 py-2 text-xs font-black cursor-pointer"
                  >
                    Bắt đầu (12s)
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-bold">
                      Còn {monkeyGame.timeLeft}s · Né: {monkeyGame.score} · Khỉ lao bên{' '}
                      <strong className="text-amber-300">{monkeyGame.side === 'left' ? 'TRÁI' : 'PHẢI'}</strong>!
                    </p>
                    <div className="flex gap-2">
                      {(['left', 'right'] as const).map((dir) => (
                        <button
                          key={dir}
                          type="button"
                          onClick={() => {
                            if (dir !== monkeyGame.side) {
                              soundEngine.playUiTap(1.2);
                              setMonkeyGame((g) => ({...g, score: g.score + 1, side: Math.random() < 0.5 ? 'left' : 'right'}));
                            } else {
                              showToast('🙈 Suýt bị giật túi chuối!');
                            }
                          }}
                          className="flex-1 rounded-xl bg-white text-slate-950 py-2 text-xs font-black cursor-pointer"
                        >
                          {dir === 'left' ? '⬅️ Né Trái' : 'Né Phải ➡️'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ZOO_SPECIES.filter((sp) => sp.zoneId === openZone.id).map((sp) => {
                const aff = save.affinity[sp.id] ?? 0;
                const napping = sp.napTime === timeOfDay;
                const food = ZOO_FOOD_ITEMS.find((f) => f.id === sp.foodId);
                return (
                  <div key={sp.id} className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {speciesPhotoUrls[sp.id] ? (
                          <img
                            src={speciesPhotoUrls[sp.id]}
                            alt={sp.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 object-contain rounded-xl bg-slate-900/90 border border-slate-700/70 p-0.5 shrink-0"
                          />
                        ) : (
                          <span className="w-12 h-12 rounded-xl bg-slate-900/90 border border-slate-700/70 flex items-center justify-center text-2xl shrink-0">
                            {sp.emoji}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-black truncate">{sp.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {sp.temperament === 'fierce' ? '⚠️ Hung dữ' : '💚 Thân thiện'} · {sp.rarity}
                            {napping ? ' · 💤 Đang ngủ trưa' : ''}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-rose-300 shrink-0">
                        <Heart className="w-3 h-3 fill-rose-400" /> {aff}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{sp.fact}</p>
                    <button
                      type="button"
                      onClick={() => feedSpecies(sp.id, sp.foodId, sp.name)}
                      className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-1.5 text-[11px] font-black cursor-pointer"
                    >
                      Cho ăn {food?.emoji} {food?.name} (Có {save.inventory[sp.foodId] ?? 0})
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Museum Side-Quest Modal */}
      {museumOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[92%] overflow-y-auto rounded-3xl bg-slate-900 border border-amber-400/40 p-5 text-white space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-amber-300">🏛️ Bảo Tàng Lịch Sử TP.HCM</h3>
              <button type="button" onClick={() => setMuseumOpen(false)} className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {MUSEUM_QUIZZES.map((q) => {
              const done = save.museumDone.includes(q.id);
              return (
                <div key={q.id} className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3 space-y-2">
                  <p className="text-xs font-bold">{done ? '✅ ' : ''}{q.question}</p>
                  {!done && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {q.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            if (idx === q.answerIdx) {
                              soundEngine.playCelebrate();
                              updateSave((s) => ({...s, bonusPoints: s.bonusPoints + q.reward, museumDone: [...s.museumDone, q.id]}));
                              showToast(`🎉 Chính xác! +${q.reward}đ!`);
                            } else {
                              showToast('Chưa đúng — Thử lại nhé!');
                            }
                          }}
                          className="rounded-xl bg-slate-800 hover:bg-slate-700 py-1.5 text-[11px] font-bold cursor-pointer"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* In-Game Smartphone */}
      <ZooSmartphone
        open={phoneOpen}
        initialTab={phoneTab}
        onClose={() => setPhoneOpen(false)}
        save={save}
        timeOfDay={timeOfDay}
        weather={weather}
        playerPos={playerPosHud}
        nearestZone={nearZone}
        zoom={photoZoom}
        onZoomChange={setPhotoZoom}
        doodleFrame={doodleFrame}
        onDoodleChange={setDoodleFrame}
        onCapturePhoto={takePhoto}
        onShuttleTo={(x, z, label) => {
          playerRef.current.x = x;
          playerRef.current.z = z;
          showToast(`🚐 Xe điện đã đưa bạn đến ${label}!`);
        }}
        mpConnected={mpConnected}
        mpRoomCode={mpRoomCode}
        roomMeta={roomMeta}
        mpName={mpName}
        onMpJoin={(code, nm, password) => connectZooMp(code, nm, undefined, false, password)}
        onMpLeave={leaveZooMp}
        onOpenRoomManager={() => {
          refreshZooRooms();
          setRoomModalOpen(true);
        }}
        mpMembers={mpMembers}
        mpPins={mpPins}
        mpChat={mpChat}
        mpPostcards={mpPostcards}
        onMpChat={(text) => sendLiveChat(text)}
        onMpEmote={(emote) => safeSendZooWs({type: 'zoo:emote', emote})}
        onMpPin={(kind, label) => safeSendZooWs({type: 'zoo:pin', kind, label})}
        onMpShareWater={() => {
          safeSendZooWs({type: 'zoo:share-water'});
          showToast('💧 Đã gửi nước mát cho đồng đội gần nhất!');
        }}
        onMpPostcard={(speciesName) => {
          const dataUrl = captureRawDataUrl(true);
          if (dataUrl && wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({type: 'zoo:postcard', speciesName, dataUrl}));
          }
        }}
      />

      {/* Real Park-Wide Live Free-Text Multiplayer Chat Drawer */}
      {chatDrawerOpen && !photoMode && (
        <div className="pointer-events-auto absolute bottom-36 left-4 z-[80] w-[min(320px,calc(100vw-32px))] rounded-3xl bg-slate-950/95 border border-sky-400/45 text-white shadow-2xl overflow-hidden flex flex-col">
          <div className="px-3.5 py-2 bg-sky-950/80 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-black text-sky-200">
              <span className={`w-2 h-2 rounded-full ${mpConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span>{isEn ? `Live Chat (${mpMembers.length} online)` : `Chat trực tiếp (${mpMembers.length} online)`}</span>
            </div>
            <button
              type="button"
              onClick={() => setChatDrawerOpen(false)}
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="max-h-44 overflow-y-auto px-3 py-2 space-y-1.5 text-[11px]">
            {mpChat.length === 0 ? (
              <p className="text-slate-400 italic text-center py-4">
                {isEn ? 'No messages yet. Say hi to everyone!' : 'Chưa có tin nhắn. Hãy gửi lời chào đầu tiên!'}
              </p>
            ) : (
              mpChat.slice(-25).map((c, idx) => (
                <div key={idx} className="leading-snug break-words">
                  <span className="font-black text-sky-300">{c.fromName}</span>
                  <span className="text-slate-500 text-[9px]"> ({c.dist}m): </span>
                  <span className="text-white">{c.text}</span>
                </div>
              ))
            )}
          </div>
          <form
            className="p-2 border-t border-slate-800 bg-slate-900 flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!liveChatInput.trim()) return;
              sendLiveChat(liveChatInput);
              setLiveChatInput('');
            }}
          >
            <input
              value={liveChatInput}
              onChange={(e) => setLiveChatInput(e.target.value)}
              maxLength={240}
              placeholder={isEn ? 'Type anything to chat...' : 'Nhập nội dung chat thực tế...'}
              className="flex-1 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 outline-none px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              disabled={!liveChatInput.trim()}
              className="rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 px-2.5 flex items-center justify-center cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Dedicated Skin Folder & Character Name Modal */}
      <ZooSkinModal
        open={skinModalOpen}
        onClose={() => setSkinModalOpen(false)}
        playerName={mpName}
        selectedSkinId={playerSkinId}
        language={language}
        onSaveProfile={handleSaveProfile}
      />

      {/* 3-Tier Room Manager Modal */}
      <ZooRoomModal
        open={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        language={language}
        currentRoom={roomMeta}
        currentPlayerCount={Math.max(1, mpMembers.length)}
        rooms={zooRoomsList}
        roomError={roomError}
        onRefreshRooms={refreshZooRooms}
        onCreateRoom={(opts) => {
          closeRoomModalOnJoinRef.current = true;
          connectZooMp('', mpNameRef.current, playerSkinRef.current, false, opts.password, opts);
        }}
        onJoinRoom={(opts) => {
          closeRoomModalOnJoinRef.current = true;
          connectZooMp(opts.roomCode, mpNameRef.current, playerSkinRef.current, false, opts.password);
        }}
      />

      {/* Interactive 3D Gemini AI Panel for ALL 28 Animal & Flora Species */}
      {aiAnimalSpId && !photoMode && (() => {
        const sp = ZOO_SPECIES.find((s) => s.id === aiAnimalSpId);
        if (!sp) return null;
        const fav = ZOO_FOOD_ITEMS.find((it) => it.id === sp.foodId);
        const profile = getEthologyProfile(sp.id);
        return (
          <ZooAnimalAIPanel
            species={sp}
            playerName={mpName}
            language={language}
            timeOfDay={timeOfDay}
            weather={weather}
            hasFavoriteFood={(save.inventory[sp.foodId] ?? 0) > 0}
            favoriteFoodLabel={fav?.name ?? sp.foodId}
            favoriteFoodEmoji={fav?.emoji ?? '🍎'}
            liveStatus={aiLiveStatus}
            dietLabel={isEn ? profile.dietLabelEn : profile.dietLabelVi}
            onClose={() => setAiAnimalSpId(null)}
            onFeed={() => feedSpecies(sp.id, sp.foodId, sp.name)}
            onTriggerAnim={(anim, label) => {
              animalReactionRef.current = {
                spId: sp.id,
                anim,
                until: Date.now() + 3400,
                label,
              };
              showToast(`${sp.emoji} ${sp.name}: ${label}`);
            }}
          />
        );
      })()}
      {/* Compact Inside-Game Held 3D Item Controls (when carrying an item taken from the 3D backpack) */}
      {!photoMode && !invOpen && !phoneOpen && heldItemId && (() => {
        const heldSpec = ZOO_FOOD_ITEMS.find((it) => it.id === heldItemId);
        if (!heldSpec) return null;
        const canUse = heldSpec.kind === 'drink' || heldSpec.kind === 'snack' || heldSpec.kind === 'fan';
        return (
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-2xl bg-slate-950/92 border border-amber-300/55 px-3 py-2 text-white shadow-2xl max-w-[90%]">
            <span className="text-lg leading-none">{heldSpec.emoji}</span>
            <div className="leading-tight pr-1">
              <p className="text-[11px] font-black text-amber-200 whitespace-nowrap">{heldSpec.name}</p>
              <p className="text-[9px] text-slate-300 whitespace-nowrap">Đang cầm 3D · SL {save.inventory[heldSpec.id] ?? 0}</p>
            </div>
            {canUse && (
              <button
                type="button"
                onClick={() => useConsumable(heldSpec.id)}
                className="rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 px-2.5 py-1 text-[10px] font-black cursor-pointer shrink-0"
              >
                Dùng
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(0.95);
                setHeldItemId(null);
              }}
              className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-2 py-1 text-[10px] font-bold cursor-pointer shrink-0"
            >
              Cất
            </button>
          </div>
        );
      })()}

      {/* In-Scene First-Person 3D Open Backpack HUD Strip (strictly inside the game screen!) */}
      {invOpen && (() => {
        const owned = ZOO_FOOD_ITEMS.filter((it) => (save.inventory[it.id] ?? 0) > 0);
        const hovSpec = hoveredInvItem ? ZOO_FOOD_ITEMS.find((it) => it.id === hoveredInvItem) : null;
        return (
          <div className="pointer-events-none absolute inset-0 z-[55] flex flex-col justify-between p-2.5 sm:p-3 overflow-hidden">
            {/* Top label floating softly above the 3D open backpack */}
            <div className="flex items-start justify-between gap-2">
              <div className="pointer-events-auto rounded-2xl bg-slate-950/90 border border-amber-300/45 px-3 py-1.5 text-white shadow-xl max-w-[78%]">
                <p className="text-[11px] font-black text-amber-300 flex items-center gap-1.5">
                  🎒 Balo 3D góc nhìn thứ nhất · Ví {availablePoints}đ
                </p>
                <p className="text-[10px] text-slate-200 leading-snug">
                  {hovSpec
                    ? `✨ Đang chọn: ${hovSpec.emoji} ${hovSpec.name} (SL ${save.inventory[hovSpec.id] ?? 0}) — chạm để cầm trên tay 3D!`
                    : 'Đưa tay lại gần các món chất trong balo để phát sáng chọn · Chạm để lấy ra cầm!'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInvOpen(false)}
                aria-label="Đóng balo"
                className="pointer-events-auto w-9 h-9 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/30 text-white flex items-center justify-center shadow-lg cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom compact inside-game quick strip so mobile & desktop can grab/glow items or jump to Phone/Camera */}
            <div className="pointer-events-auto space-y-1.5">
              {owned.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {owned.map((it) => {
                    const isHov = hoveredInvItem === it.id;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onPointerEnter={() => {
                          hoveredInvItemRef.current = it.id;
                          fpRigRef.current?.setHovered(it.id);
                          setHoveredInvItem(it.id);
                        }}
                        onClick={() => {
                          soundEngine.playUiTap(1.18);
                          setHeldItemId(it.id);
                          setInvOpen(false);
                          showToast(`✋ Đã lấy ${it.emoji} ${it.name} cầm trên tay 3D!`);
                        }}
                        className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[10px] font-black border transition cursor-pointer ${
                          isHov
                            ? 'bg-amber-400 text-slate-950 border-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.75)] scale-105'
                            : 'bg-slate-950/88 text-white border-white/20 hover:border-amber-300/60'
                        }`}
                      >
                        {it.emoji} {it.name} ×{save.inventory[it.id] ?? 0}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl bg-slate-950/92 border border-emerald-400/35 px-2.5 py-1.5 text-white shadow-xl">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setInvOpen(false);
                      setPhoneTab('map');
                      setPhoneOpen(true);
                    }}
                    className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-2.5 py-1 text-[10px] font-black cursor-pointer"
                  >
                    📱 Điện thoại 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInvOpen(false);
                      setPhotoMode(true);
                    }}
                    className="rounded-xl bg-rose-500/85 hover:bg-rose-400 text-white px-2.5 py-1 text-[10px] font-black cursor-pointer"
                  >
                    📷 Máy ảnh
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  {(['morning', 'noon', 'sunset'] as const).map((tod) => (
                    <button
                      key={tod}
                      type="button"
                      onClick={() => setTimeOfDay(tod)}
                      className={`rounded-lg px-2 py-1 text-[10px] font-bold border cursor-pointer ${
                        timeOfDay === tod ? 'bg-amber-300 text-slate-950 border-white' : 'bg-white/10 border-white/15'
                      }`}
                    >
                      {tod === 'morning' ? 'Sáng' : tod === 'noon' ? 'Trưa' : 'Chiều'}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setWeather((w) => (w === 'clear' ? 'rain' : 'clear'))}
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold border cursor-pointer ${
                      weather === 'rain' ? 'bg-sky-400 text-slate-950 border-sky-200' : 'bg-white/10 border-white/15'
                    }`}
                  >
                    {weather === 'rain' ? '🌧️' : '☀️'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilmGrade((v) => !v)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold border cursor-pointer ${
                      filmGrade ? 'bg-amber-400/90 text-slate-950 border-amber-200' : 'bg-white/10 border-white/15'
                    }`}
                  >
                    RAW
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Admin Sandbox Testing Panel */}
      {adminToken && adminOpen && (
        <div className="absolute top-14 left-3 z-[120] w-72 max-w-[88%] max-h-[80%] overflow-y-auto rounded-2xl bg-slate-950/92 backdrop-blur-md border border-amber-400/50 p-3 text-white shadow-2xl space-y-2.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-black text-amber-300">
              <FlaskConical className="w-3.5 h-3.5" />
              Thử nghiệm Admin — Thảo Cầm Viên
            </span>
            <button
              type="button"
              onClick={() => setAdminOpen(false)}
              className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Đóng bảng thử nghiệm"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              updateSave((s) => ({
                ...s,
                unlockedSpecies: Array.from(new Set([...s.unlockedSpecies, ...ZOO_SPECIES.map((sp) => sp.id)])),
                questsDone: Array.from(new Set([...s.questsDone, ...ZOO_PHOTO_QUESTS.map((q) => q.id)])),
                museumDone: Array.from(new Set([...s.museumDone, ...MUSEUM_QUIZZES.map((m) => m.id)])),
                shortcutUnlocked: true,
                bonusPoints: s.bonusPoints + 150,
              }));
              setAdminOpen(false);
              setVictoryOpen(true);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black py-2 shadow-lg cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
            Dịch chuyển về Chiến thắng (100%)
          </button>

          {/* Speed multiplier */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-white/80">
              <span>Tốc độ di chuyển</span>
              <span className="text-amber-300 tabular-nums">{adminSpeed.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.5}
              value={adminSpeed}
              onChange={(e) => setAdminSpeed(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </div>

          {/* Teleport zones */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-white/80">Dịch chuyển khu vực</div>
            <div className="grid grid-cols-2 gap-1">
              {SAIGON_ZOO_ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    playerRef.current.x = z.x;
                    playerRef.current.z = z.z + 6;
                    showToast(`🧪 Đã dịch chuyển tới ${z.name}`);
                  }}
                  className="rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 px-2 py-1 text-left font-bold truncate cursor-pointer"
                >
                  {z.emoji} {z.name}
                </button>
              ))}
              {WORLD_STATIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    playerRef.current.x = st.x;
                    playerRef.current.z = st.z + 5;
                    showToast(`🧪 Đã dịch chuyển tới ${st.label}`);
                  }}
                  className="rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-300/35 px-2 py-1 text-left font-bold truncate cursor-pointer"
                >
                  {st.emoji} {st.kind === 'museum' ? 'Bảo tàng' : st.label.replace('Quầy ', '')}
                </button>
              ))}
            </div>
          </div>

          {/* Custom coordinates */}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={adminCoordX}
              onChange={(e) => setAdminCoordX(e.target.value)}
              placeholder="X"
              className="w-16 rounded-lg bg-white/10 border border-white/20 px-2 py-1 text-white tabular-nums"
            />
            <input
              type="number"
              value={adminCoordZ}
              onChange={(e) => setAdminCoordZ(e.target.value)}
              placeholder="Z"
              className="w-16 rounded-lg bg-white/10 border border-white/20 px-2 py-1 text-white tabular-nums"
            />
            <button
              type="button"
              onClick={() => {
                const tx = Math.max(-ZOO_WORLD_HALF + 8, Math.min(ZOO_WORLD_HALF - 8, Number(adminCoordX) || 0));
                const tz = Math.max(-ZOO_WORLD_HALF + 8, Math.min(ZOO_WORLD_HALF - 8, Number(adminCoordZ) || 0));
                playerRef.current.x = tx;
                playerRef.current.z = tz;
                showToast(`🧪 Dịch chuyển tới (${tx}, ${tz})`);
              }}
              className="flex-1 rounded-lg bg-amber-400/90 text-slate-950 font-black py-1 cursor-pointer"
            >
              Đi tới
            </button>
          </div>

          {/* Quick Cheats / Resources */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                staminaRef.current = 100;
                tempRef.current = 24;
                setStamina(100);
                setTempC(24);
                showToast('⚡ Đã hồi 100% Thể lực & hạ nhiệt 24°C!');
              }}
              className="rounded-lg bg-emerald-500/30 hover:bg-emerald-500/45 border border-emerald-300/40 py-1.5 font-bold cursor-pointer"
            >
              ⚡ Full Thể lực
            </button>
            <button
              type="button"
              onClick={() => {
                updateSave((s) => ({...s, bonusPoints: s.bonusPoints + 500}));
                showToast('💰 +500 điểm thử nghiệm!');
              }}
              className="rounded-lg bg-amber-500/30 hover:bg-amber-500/45 border border-amber-300/40 py-1.5 font-bold cursor-pointer"
            >
              💰 +500đ test
            </button>
            <button
              type="button"
              onClick={() => setWeather((w) => (w === 'clear' ? 'rain' : 'clear'))}
              className="rounded-lg bg-sky-500/30 hover:bg-sky-500/45 border border-sky-300/40 py-1.5 font-bold cursor-pointer"
            >
              {weather === 'rain' ? '☀️ Trời nắng' : '🌧️ Gọi mưa'}
            </button>
            <button
              type="button"
              onClick={() => {
                updateSave((s) => ({
                  ...s,
                  unlockedSpecies: Array.from(new Set([...s.unlockedSpecies, ...ZOO_SPECIES.map((sp) => sp.id)])),
                  shortcutUnlocked: true,
                }));
                showToast('📘 Đã mở khóa toàn bộ sinh vật!');
              }}
              className="rounded-lg bg-purple-500/30 hover:bg-purple-500/45 border border-purple-300/40 py-1.5 font-bold cursor-pointer"
            >
              📘 Mở full loài
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {([['morning', 'Sáng'], ['noon', 'Trưa'], ['sunset', 'Chiều']] as const).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setTimeOfDay(t)}
                className={`rounded-lg py-1 font-bold border cursor-pointer ${
                  timeOfDay === t
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/10 border-white/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Admin Test / Completion Victory Modal */}
      {victoryOpen && (
        <div className="absolute inset-0 z-[125] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-amber-400/70 p-5 text-center text-white shadow-2xl space-y-3">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center text-slate-950 shadow-lg">
              <Trophy className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-amber-300">Chiến thắng! Hoàn thành 100%</h3>
            <p className="text-xs text-white/80">
              🧪 [Admin Test] Đã mở khóa toàn bộ {ZOO_SPECIES.length} loài sinh vật, hoàn thành {ZOO_PHOTO_QUESTS.length} nhiệm vụ chụp ảnh & {MUSEUM_QUIZZES.length} câu hỏi Bảo tàng!
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setVictoryOpen(false)}
                className="flex-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-2 text-xs cursor-pointer"
              >
                Tiếp tục tham quan
              </button>
              {onExit && (
                <button
                  type="button"
                  onClick={() => {
                    setVictoryOpen(false);
                    onExit();
                  }}
                  className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Thoát
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
