import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ALMANAC_EXCLUSIVE_REWARD,
  AQUATIC_CATALOG,
  CROPS_CATALOG,
  DECORATIONS_CATALOG,
  FARM_UPGRADE_TIERS,
  FEEDS_CATALOG,
  LAND_ANIMALS_CATALOG,
  SELLABLE_METAS,
  SPECIAL_FISHING_CATCHES,
  getAquaticDef,
  getCropDef,
  getDecorationDef,
  getFeedDef,
  getLandAnimalDef,
} from '../../data/cozyFarmCatalog';
import {cozyAudio} from '../../game/cozyFarmAudio';
import {
  getFarmLandmarks,
  renderCozyFarmWorld,
  screenToWorld,
  type FarmParticle,
  type FloatingPopup,
} from '../../game/cozyFarmRenderer';
import {
  addInventoryItem,
  countInventoryProduceTotal,
  createGridPlots,
  createStarterFarmState,
  generateDailyOrders,
  loadCozyFarmState,
  loadMockFriends,
  saveCozyFarmState,
  saveMockFriends,
} from '../../game/cozyFarmStorage';
import type {
  AquaticSpecies,
  CozyFarmSaveState,
  DecorationKind,
  FriendFarmRecord,
  LandSpecies,
  PetKind,
  PlayerToolMode,
  WeatherKind,
} from '../../types/cozyFarm';

interface CozyFarmGameProps {
  onExit?: () => void;
  playerName?: string;
}

type ActiveModal =
  | null
  | 'shop'
  | 'inventory'
  | 'orders'
  | 'almanac'
  | 'friends'
  | 'upgrade'
  | 'settings';

type ShopTab = 'seeds' | 'feeds' | 'sell';

interface ContextHint {
  label: string;
  emoji: string;
  kind:
    | 'plot'
    | 'animal'
    | 'pond'
    | 'pet'
    | 'landmark'
    | 'build'
    | 'none';
  targetId?: string;
  gx?: number;
  gy?: number;
}

const WEATHER_LABELS: Record<WeatherKind, {emoji: string; text: string}> = {
  sunny: {emoji: '☀️', text: 'Nắng ấm'},
  rain: {emoji: '🌧️', text: 'Mưa rào (Tự tưới cây)'},
  breezy: {emoji: '🍃', text: 'Gió nhẹ lá bay'},
};

const RADIO_TRACK_NAMES = [
  'Track 1 · Chiều Thu Vườn Cam',
  'Track 2 · Mưa Nhẹ Mái Hiên',
  'Track 3 · Đêm Đom Đóm Chill',
];

function getTimeLabel(dayPhase: number): {emoji: string; text: string} {
  if (dayPhase < 0.35) return {emoji: '🌅', text: 'Buổi sáng'};
  if (dayPhase < 0.65) return {emoji: '🌤️', text: 'Buổi trưa'};
  if (dayPhase < 0.8) return {emoji: '🌇', text: 'Hoàng hôn'};
  return {emoji: '🌙', text: 'Ban đêm'};
}

type NpcPortraitVariant = 'seeds' | 'feeds' | 'sell' | 'chef' | 'florist' | 'uncle' | 'friend_linh' | 'friend_minh';

function pickNpcPortraitVariant(name: string): NpcPortraitVariant {
  const n = name.toLowerCase();
  if (n.includes('linh')) return 'friend_linh';
  if (n.includes('minh')) return 'friend_minh';
  if (n.includes('bếp') || n.includes('na')) return 'chef';
  if (n.includes('hoa') || n.includes('bà')) return 'florist';
  if (n.includes('minh') || n.includes('chú') || n.includes('bác')) return 'uncle';
  return 'seeds';
}

const NpcCanvasAvatar: React.FC<{variant: NpcPortraitVariant; size?: number}> = ({
  variant,
  size = 44,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.52;
    const s = size / 44;

    const palette: Record<
      NpcPortraitVariant,
      {bg: string; shirt: string; hair: string; hat: 'straw' | 'cap' | 'chef' | 'flower' | 'beret'}
    > = {
      seeds: {bg: '#d1fae5', shirt: '#059669', hair: '#5c3419', hat: 'straw'},
      feeds: {bg: '#fef3c7', shirt: '#b45309', hair: '#334155', hat: 'cap'},
      sell: {bg: '#fce7f3', shirt: '#db2777', hair: '#94a3b8', hat: 'flower'},
      chef: {bg: '#ffedd5', shirt: '#ea580c', hair: '#451a03', hat: 'chef'},
      florist: {bg: '#fce7f3', shirt: '#ec4899', hair: '#713f12', hat: 'flower'},
      uncle: {bg: '#e0f2fe', shirt: '#0284c7', hair: '#475569', hat: 'cap'},
      friend_linh: {bg: '#fef9c3', shirt: '#10b981', hair: '#78350f', hat: 'straw'},
      friend_minh: {bg: '#ede9fe', shirt: '#7c3aed', hair: '#1e293b', hat: 'beret'},
    };
    const p = palette[variant];

    // Circular badge background
    ctx.fillStyle = p.bg;
    ctx.beginPath();
    ctx.arc(cx, size * 0.5, size * 0.47, 0, Math.PI * 2);
    ctx.fill();

    // Shoulders
    ctx.fillStyle = p.shirt;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16 * s, 13 * s, 9 * s, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(cx, cy - 1 * s, 9.5 * s, 0, Math.PI * 2);
    ctx.fill();

    // Hair top
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(cx, cy - 3.5 * s, 9.5 * s, Math.PI, Math.PI * 2);
    ctx.fill();

    // Headwear
    if (p.hat === 'straw') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8 * s, 14 * s, 4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.fillRect(cx - 7 * s, cy - 14 * s, 14 * s, 6 * s);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(cx - 7 * s, cy - 9.5 * s, 14 * s, 2 * s);
    } else if (p.hat === 'cap') {
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(cx, cy - 5 * s, 9.8 * s, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.fillRect(cx - 1 * s, cy - 7 * s, 12 * s, 3 * s);
    } else if (p.hat === 'chef') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 4 * s, cy - 12 * s, 5.5 * s, 0, Math.PI * 2);
      ctx.arc(cx + 4 * s, cy - 12 * s, 5.5 * s, 0, Math.PI * 2);
      ctx.arc(cx, cy - 14 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 8 * s, cy - 11 * s, 16 * s, 4 * s);
    } else if (p.hat === 'beret') {
      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      ctx.ellipse(cx + 1 * s, cy - 9 * s, 11 * s, 4.8 * s, -0.15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx + 6.5 * s, cy - 7.5 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx + 6.5 * s, cy - 7.5 * s, 1.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cheeks + Eyes + Smile
    ctx.fillStyle = 'rgba(251,113,133,0.48)';
    ctx.beginPath();
    ctx.arc(cx - 4.8 * s, cy + 1.5 * s, 2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 4.8 * s, cy + 1.5 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 3.2 * s, cy - 0.8 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.arc(cx + 3.2 * s, cy - 0.8 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.arc(cx, cy + 1.6 * s, 2.7 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }, [size, variant]);

  return (
    <canvas
      ref={ref}
      style={{width: size, height: size}}
      className="shrink-0 rounded-full border-2 border-white/80 shadow-sm"
    />
  );
};

export const CozyFarmGame: React.FC<CozyFarmGameProps> = ({
  onExit,
  playerName,
}) => {
  const [farm, setFarm] = useState<CozyFarmSaveState>(() => {
    const loaded = loadCozyFarmState();
    if (playerName && loaded.ownerName === 'Nông Dân Mochi') {
      loaded.ownerName = playerName;
    }
    return loaded;
  });

  const [friends, setFriends] = useState<FriendFarmRecord[]>(() => loadMockFriends());
  const [visitingFriendId, setVisitingFriendId] = useState<string | null>(null);
  const [friendSearchCode, setFriendSearchCode] = useState('');

  // Onboarding modal if user hasn't named their farm yet
  const [onboardingName, setOnboardingName] = useState(
    farm.farmName || 'Nông Trại Mochi Vàng',
  );
  const [onboardingOwner, setOnboardingOwner] = useState(
    farm.ownerName || playerName || 'Nông Dân Mochi',
  );
  const [onboardingPet, setOnboardingPet] = useState<PetKind>(farm.pet.kind);
  const [onboardingError, setOnboardingError] = useState('');

  // Active Tools & Modals
  const [tool, setTool] = useState<PlayerToolMode>('smart');
  const [selectedSeedId, setSelectedSeedId] = useState<string>('carrot');
  const [selectedFeedId, setSelectedFeedId] = useState<string>('chicken_feed');
  const [buildKind, setBuildKind] = useState<DecorationKind>('power_pole');
  const [buildVariant, setBuildVariant] = useState<number>(0);
  const [buildRotation, setBuildRotation] = useState<0 | 1 | 2 | 3>(0);
  const [undoDecStack, setUndoDecStack] = useState<string[]>([]);

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const activeModalRef = useRef<ActiveModal>(activeModal);
  activeModalRef.current = activeModal;
  const [shopTab, setShopTab] = useState<ShopTab>('seeds');
  const [sellQuantities, setSellQuantities] = useState<Record<string, number>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Fishing Mini-game State
  const [fishingGame, setFishingGame] = useState<{
    open: boolean;
    pondId: string;
    cursor: number; // 0..1
    dir: 1 | -1;
    sweetStart: number;
    sweetWidth: number;
  } | null>(null);

  // Touch detection & Virtual Joystick
  const [isCoarseDevice, setIsCoarseDevice] = useState(false);
  const joyVecRef = useRef<{x: number; y: number}>({x: 0, y: 0});
  const joyActiveRef = useRef(false);
  const joyPointerIdRef = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState<{x: number; y: number; active: boolean}>({
    x: 0,
    y: 0,
    active: false,
  });

  // Mutable live simulation refs for 60fps Canvas loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const farmRef = useRef<CozyFarmSaveState>(farm);
  farmRef.current = farm;
  const friendsRef = useRef<FriendFarmRecord[]>(friends);
  friendsRef.current = friends;
  const visitingIdRef = useRef<string | null>(visitingFriendId);
  visitingIdRef.current = visitingFriendId;

  const playerRef = useRef({
    x: 2.5,
    y: 3.5,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    actionSwing: 0,
  });
  const moveTargetRef = useRef<{x: number; y: number} | null>(null);
  const cameraRef = useRef({x: 3.0, y: 2.2, zoom: 1.0});
  const keysRef = useRef<Record<string, boolean>>({});
  const hoveredTileRef = useRef<{gx: number; gy: number} | null>(null);
  const particlesRef = useRef<FarmParticle[]>([]);
  const popupsRef = useRef<FloatingPopup[]>([]);
  const pointerDownPosRef = useRef<{x: number; y: number} | null>(null);

  const [contextHint, setContextHint] = useState<ContextHint>({
    label: 'Tương tác',
    emoji: '✨',
    kind: 'none',
  });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    const check = () => {
      const coarse =
        window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
      setIsCoarseDevice(Boolean(coarse));
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const showTouchControls =
    farm.touchMode === 'on' || (farm.touchMode === 'auto' && isCoarseDevice);

  const visitingFriend = useMemo(
    () => friends.find((f) => f.id === visitingFriendId) ?? null,
    [friends, visitingFriendId],
  );

  // Sync Radio Audio on toggle/track/environment
  useEffect(() => {
    const isNight = farm.dayPhase >= 0.78 || farm.dayPhase < 0.12;
    cozyAudio.setEnvironment(isNight, farm.weather === 'rain');
    if (farm.radioOn) {
      cozyAudio.startRadio(farm.radioTrack);
    } else {
      cozyAudio.stopRadio();
    }
  }, [farm.radioOn, farm.radioTrack, farm.dayPhase, farm.weather]);

  useEffect(() => {
    return () => {
      cozyAudio.stopRadio();
    };
  }, []);

  // Helper: Spawn particles & floating popups
  const pushPopup = useCallback((x: number, y: number, text: string, color = '#fde047') => {
    popupsRef.current.push({x, y, text, color, life: 1.15});
  }, []);

  const spawnBurst = useCallback(
    (
      x: number,
      y: number,
      kind: FarmParticle['kind'],
      color: string,
      count = 8,
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = 0.6 + Math.random() * 1.4;
        particlesRef.current.push({
          x,
          y,
          z: 6 + Math.random() * 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd * 0.65,
          vz: 18 + Math.random() * 20,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 1,
          color,
          size: kind === 'sparkle' ? 3.4 : 2.8,
          kind,
        });
      }
    },
    [],
  );

  // Grant XP & sync state cleanly
  const updateFarmState = useCallback((updater: (prev: CozyFarmSaveState) => CozyFarmSaveState) => {
    setFarm((prev) => {
      const next = updater(prev);
      farmRef.current = next;
      return next;
    });
  }, []);

  // Auto-save every 3.5s
  useEffect(() => {
    const id = window.setInterval(() => {
      saveCozyFarmState(farmRef.current);
    }, 3500);
    return () => {
      window.clearInterval(id);
      saveCozyFarmState(farmRef.current);
    };
  }, []);

  // Fishing mini-game animation loop
  useEffect(() => {
    if (!fishingGame?.open) return;
    let raf = 0;
    let prevTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      setFishingGame((prev) => {
        if (!prev || !prev.open) return prev;
        let nextCur = prev.cursor + prev.dir * dt * 1.35;
        let nextDir = prev.dir;
        if (nextCur >= 1) {
          nextCur = 1;
          nextDir = -1;
        } else if (nextCur <= 0) {
          nextCur = 0;
          nextDir = 1;
        }
        return {...prev, cursor: nextCur, dir: nextDir};
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fishingGame?.open]);

  const resolveFishingCatch = useCallback(() => {
    if (!fishingGame) return;
    const hit =
      fishingGame.cursor >= fishingGame.sweetStart &&
      fishingGame.cursor <= fishingGame.sweetStart + fishingGame.sweetWidth;
    setFishingGame(null);

    if (!hit) {
      cozyAudio.playSplash();
      showToast('🐟 Cá tuột mất rồi! Canh đúng vùng vàng xanh để giật cần nhé.');
      return;
    }

    cozyAudio.playHarvest();
    const p = playerRef.current;
    const roll = Math.random();
    if (roll < 0.45) {
      const special =
        SPECIAL_FISHING_CATCHES[
          Math.floor(Math.random() * SPECIAL_FISHING_CATCHES.length)
        ];
      updateFarmState((prev) => {
        const inv = {...prev.inventory};
        const added = addInventoryItem(inv, special.id, 1, prev.inventoryCap);
        const almSpecial = prev.almanac.specialCatches.includes(special.id)
          ? prev.almanac.specialCatches
          : [...prev.almanac.specialCatches, special.id];
        if (!added) showToast('Kho nông sản đã đầy! Hãy nâng cấp kho hoặc bán bớt.');
        return {
          ...prev,
          xp: prev.xp + 28,
          inventory: inv,
          almanac: {...prev.almanac, specialCatches: almSpecial},
        };
      });
      spawnBurst(p.x, p.y, 'sparkle', '#fde047', 14);
      pushPopup(p.x, p.y - 0.5, `+1 ${special.emoji} ${special.name}!`, '#fde047');
      showToast(`🎉 Câu trúng báu vật hiếm: ${special.emoji} ${special.name}!`);
    } else {
      const fishPool: AquaticSpecies[] =
        farmRef.current.level >= 3
          ? ['fish', 'crab', 'shrimp']
          : farmRef.current.level >= 2
            ? ['fish', 'crab']
            : ['fish'];
      const picked = fishPool[Math.floor(Math.random() * fishPool.length)];
      const def = getAquaticDef(picked);
      updateFarmState((prev) => {
        const inv = {...prev.inventory};
        const added = addInventoryItem(inv, picked, 1, prev.inventoryCap);
        const almAq = prev.almanac.aquatic.includes(picked)
          ? prev.almanac.aquatic
          : [...prev.almanac.aquatic, picked];
        if (!added) showToast('Kho đã đầy! Hãy bán bớt ở Quầy Thu Mua.');
        return {
          ...prev,
          xp: prev.xp + 18,
          inventory: inv,
          almanac: {...prev.almanac, aquatic: almAq},
        };
      });
      spawnBurst(p.x, p.y, 'bubble', '#38bdf8', 10);
      pushPopup(p.x, p.y - 0.5, `+1 ${def.emoji} ${def.name}`, '#38bdf8');
    }
  }, [fishingGame, pushPopup, showToast, spawnBurst, updateFarmState]);

  // Compute nearest Context Hint around player
  const computeContextHint = useCallback((): ContextHint => {
    const px = playerRef.current.x;
    const py = playerRef.current.y;
    const activeFarm = visitingIdRef.current
      ? friendsRef.current.find((f) => f.id === visitingIdRef.current)
      : farmRef.current;
    if (!activeFarm) return {label: 'Tương tác', emoji: '✨', kind: 'none'};

    if (!visitingIdRef.current && tool === 'build') {
      const gx = Math.round(px - 0.5 + playerRef.current.facing * 0.8);
      const gy = Math.round(py - 0.5);
      return {label: 'Đặt đồ', emoji: '🛠️', kind: 'build', gx, gy};
    }

    // 1) Check Pet (own farm)
    if (!visitingIdRef.current) {
      const dp = Math.hypot(farmRef.current.pet.x - px, farmRef.current.pet.y - py);
      if (dp < 1.35) {
        return {label: 'Vuốt ve', emoji: '💖', kind: 'pet'};
      }
    }

    // 2) Check Landmarks
    const lm = getFarmLandmarks(activeFarm.gridSize);
    if (!visitingIdRef.current) {
      const landmarks: Array<{id: string; gx: number; gy: number; label: string; emoji: string}> = [
        {id: 'npcSeeds', ...lm.npcSeeds, emoji: '🌱'},
        {id: 'npcFeeds', ...lm.npcFeeds, emoji: '🌾'},
        {id: 'npcSell', ...lm.npcSell, emoji: '🪙'},
        {id: 'orderBoard', ...lm.orderBoard, emoji: '📋'},
        {id: 'waterTrough', ...lm.waterTrough, emoji: '💧'},
        {id: 'radio', ...lm.radio, emoji: '📻'},
        {id: 'farmhouse', ...lm.farmhouse, emoji: '🏠'},
      ];
      for (const l of landmarks) {
        if (Math.hypot(l.gx - px, l.gy - py) < 1.75) {
          return {label: l.label, emoji: l.emoji, kind: 'landmark', targetId: l.id};
        }
      }
    }

    // 3) Check Land Animals
    for (const an of activeFarm.animals) {
      if (Math.hypot(an.x - px, an.y - py) < 1.45) {
        if (!visitingIdRef.current && an.produceReady) {
          const def = getLandAnimalDef(an.species);
          return {label: `Thu ${def.produceName}`, emoji: def.produceEmoji, kind: 'animal', targetId: an.id};
        }
        if (an.hunger < 75) {
          return {label: 'Cho ăn', emoji: '🌾', kind: 'animal', targetId: an.id};
        }
        return {label: 'Cho uống', emoji: '💧', kind: 'animal', targetId: an.id};
      }
    }

    // 4) Check Ponds
    for (const pond of activeFarm.ponds) {
      const cx = pond.gx + pond.wTiles * 0.5;
      const cy = pond.gy + pond.hTiles * 0.5;
      if (
        Math.abs(px - cx) < pond.wTiles * 0.5 + 1.15 &&
        Math.abs(py - cy) < pond.hTiles * 0.5 + 1.15
      ) {
        if (!visitingIdRef.current && tool === 'fish') {
          return {label: 'Câu cá', emoji: '🎣', kind: 'pond', targetId: pond.id};
        }
        const readyAq = activeFarm.aquatic.some(
          (a) => a.pondId === pond.id && a.readyToHarvest,
        );
        if (!visitingIdRef.current && readyAq) {
          return {label: 'Thu hoạch ao', emoji: '🐟', kind: 'pond', targetId: pond.id};
        }
        return {
          label: tool === 'water' ? 'Lấy nước' : 'Rải cám ao',
          emoji: tool === 'water' ? '🪣' : '🫧',
          kind: 'pond',
          targetId: pond.id,
        };
      }
    }

    // 5) Nearest Plot within reach
    const gx = Math.floor(px);
    const gy = Math.floor(py);
    const plot = activeFarm.plots.find((p) => p.gx === gx && p.gy === gy);
    if (plot) {
      if (visitingIdRef.current) {
        if (plot.stage === 'planted' && !plot.watered && !plot.readyToHarvest) {
          return {label: 'Tưới hộ bạn', emoji: '💧', kind: 'plot', gx, gy};
        }
        return {label: 'Xem ô đất', emoji: '🌱', kind: 'plot', gx, gy};
      }
      if (plot.stage === 'empty') return {label: 'Cuốc đất', emoji: '⛏️', kind: 'plot', gx, gy};
      if (plot.stage === 'tilled') return {label: 'Gieo hạt', emoji: '🌱', kind: 'plot', gx, gy};
      if (plot.readyToHarvest) return {label: 'Gặt nông sản', emoji: '🧺', kind: 'plot', gx, gy};
      if (!plot.watered) return {label: 'Tưới cây', emoji: '💧', kind: 'plot', gx, gy};
    }

    return {label: 'Tương tác', emoji: '✨', kind: 'none'};
  }, [tool]);

  // Interact with a specific Farm Plot (Own or Friend)
  const interactPlot = useCallback(
    (gx: number, gy: number) => {
      if (visitingIdRef.current) {
        const fid = visitingIdRef.current;
        const fr = friendsRef.current.find((f) => f.id === fid);
        if (!fr) return;
        const plot = fr.plots.find((p) => p.gx === gx && p.gy === gy);
        if (!plot || plot.stage !== 'planted' || plot.watered || plot.readyToHarvest) {
          showToast('Bạn có thể tưới các cây đang khô để giúp bạn bè nhé!');
          return;
        }
        const now = Date.now();
        const lastHelp = farmRef.current.friendHelpCooldowns[`water_${fid}`] ?? 0;
        if (now - lastHelp < 30000) {
          const waitSec = Math.ceil((30000 - (now - lastHelp)) / 1000);
          showToast(`Vừa tưới hộ xong! Đợi ${waitSec}s nữa nhé.`);
          return;
        }
        setFriends((prev) => {
          const next = prev.map((item) => {
            if (item.id !== fid) return item;
            return {
              ...item,
              plots: item.plots.map((pl) =>
                pl.gx === gx && pl.gy === gy ? {...pl, watered: true} : pl,
              ),
            };
          });
          saveMockFriends(next);
          return next;
        });
        updateFarmState((prev) => ({
          ...prev,
          xp: prev.xp + 12,
          coins: prev.coins + 8,
          friendHelpCooldowns: {...prev.friendHelpCooldowns, [`water_${fid}`]: now},
        }));
        cozyAudio.playSplash();
        spawnBurst(gx + 0.5, gy + 0.5, 'splash', '#38bdf8', 8);
        pushPopup(gx + 0.5, gy, '+8 Xu · +12 XP (Tưới hộ)', '#38bdf8');
        return;
      }

      const cur = farmRef.current;
      const plot = cur.plots.find((p) => p.gx === gx && p.gy === gy);
      if (!plot) return;

      playerRef.current.actionSwing = 0.25;

      // Harvest ready crop (always priority in smart mode or any non-build tool)
      if (plot.stage === 'planted' && plot.readyToHarvest && plot.cropId) {
        const def = getCropDef(plot.cropId);
        if (!def) return;
        const added = addInventoryItem(
          {...cur.inventory},
          def.id,
          1,
          cur.inventoryCap,
        );
        if (!added) {
          showToast('Kho nông sản đã đầy! Hãy bán bớt hoặc nâng cấp kho.');
          return;
        }
        cozyAudio.playHarvest();
        spawnBurst(gx + 0.5, gy + 0.4, 'sparkle', '#fde047', 10);
        pushPopup(gx + 0.5, gy, `+1 ${def.emoji} +${def.xp}XP`, '#4ade80');
        updateFarmState((prev) => {
          const inv = {...prev.inventory};
          addInventoryItem(inv, def.id, 1, prev.inventoryCap);
          const almCrops = prev.almanac.crops.includes(def.id)
            ? prev.almanac.crops
            : [...prev.almanac.crops, def.id];
          return {
            ...prev,
            xp: prev.xp + def.xp,
            inventory: inv,
            almanac: {...prev.almanac, crops: almCrops},
            plots: prev.plots.map((p) => {
              if (p.gx !== gx || p.gy !== gy) return p;
              if (def.multiHarvest) {
                return {
                  ...p,
                  growthProgress: 0.45,
                  cropStage: 1,
                  readyToHarvest: false,
                  watered: prev.weather === 'rain',
                  lastUpdatedAt: Date.now(),
                };
              }
              return {
                ...p,
                stage: 'tilled',
                cropId: null,
                cropStage: 0,
                growthProgress: 0,
                watered: false,
                readyToHarvest: false,
                lastUpdatedAt: Date.now(),
              };
            }),
          };
        });
        return;
      }

      // Till empty plot
      if (plot.stage === 'empty' && (tool === 'smart' || tool === 'hoe')) {
        cozyAudio.playSplash();
        spawnBurst(gx + 0.5, gy + 0.5, 'leaf', '#a16207', 6);
        updateFarmState((prev) => ({
          ...prev,
          xp: prev.xp + 2,
          plots: prev.plots.map((p) =>
            p.gx === gx && p.gy === gy
              ? {...p, stage: 'tilled', lastUpdatedAt: Date.now()}
              : p,
          ),
        }));
        return;
      }

      // Plant seed on tilled plot
      if (plot.stage === 'tilled' && (tool === 'smart' || tool === 'seed')) {
        // Pick selected seed if owned, otherwise first owned seed
        let seedKey = `seed_${selectedSeedId}`;
        if ((cur.inventory[seedKey] ?? 0) <= 0) {
          const fallback = CROPS_CATALOG.find((c) => (cur.inventory[`seed_${c.id}`] ?? 0) > 0);
          if (!fallback) {
            showToast('Hết hạt giống rồi! Ghé Shop Hạt & Giống để mua thêm nhé.');
            setActiveModal('shop');
            setShopTab('seeds');
            return;
          }
          seedKey = `seed_${fallback.id}`;
          setSelectedSeedId(fallback.id);
        }
        const cropId = seedKey.replace('seed_', '');
        const def = getCropDef(cropId);
        if (!def) return;
        cozyAudio.playHarvest();
        spawnBurst(gx + 0.5, gy + 0.5, 'leaf', '#4ade80', 6);
        pushPopup(gx + 0.5, gy, `Gieo ${def.emoji}`, '#86efac');
        updateFarmState((prev) => {
          const inv = {...prev.inventory, [seedKey]: Math.max(0, (prev.inventory[seedKey] ?? 1) - 1)};
          const almCrops = prev.almanac.crops.includes(cropId)
            ? prev.almanac.crops
            : [...prev.almanac.crops, cropId];
          return {
            ...prev,
            inventory: inv,
            almanac: {...prev.almanac, crops: almCrops},
            plots: prev.plots.map((p) =>
              p.gx === gx && p.gy === gy
                ? {
                    ...p,
                    stage: 'planted',
                    cropId,
                    cropStage: 0,
                    growthProgress: 0.05,
                    watered: prev.weather === 'rain',
                    readyToHarvest: false,
                    lastUpdatedAt: Date.now(),
                  }
                : p,
            ),
          };
        });
        return;
      }

      // Water planted plot
      if (plot.stage === 'planted' && !plot.watered && (tool === 'smart' || tool === 'water')) {
        if (cur.waterCanCharges <= 0) {
          showToast('Bình tưới hết nước! Hãy đến Hồ nước hoặc Máng nước để múc thêm.');
          return;
        }
        cozyAudio.playSplash();
        spawnBurst(gx + 0.5, gy + 0.5, 'splash', '#38bdf8', 9);
        updateFarmState((prev) => ({
          ...prev,
          waterCanCharges: Math.max(0, prev.waterCanCharges - 1),
          xp: prev.xp + 3,
          plots: prev.plots.map((p) =>
            p.gx === gx && p.gy === gy ? {...p, watered: true, lastUpdatedAt: Date.now()} : p,
          ),
        }));
      }
    },
    [pushPopup, selectedSeedId, showToast, spawnBurst, tool, updateFarmState],
  );

  // Interact with a Land Animal
  const interactAnimal = useCallback(
    (animalId: string) => {
      if (visitingIdRef.current) {
        showToast('Thăm chuồng trại bạn bè dễ thương quá!');
        return;
      }
      const cur = farmRef.current;
      const an = cur.animals.find((a) => a.id === animalId);
      if (!an) return;
      const def = getLandAnimalDef(an.species);
      playerRef.current.actionSwing = 0.25;

      // Collect Produce if ready
      if (an.produceReady) {
        const invCopy = {...cur.inventory};
        if (!addInventoryItem(invCopy, def.produceId, 1, cur.inventoryCap)) {
          showToast('Kho nông sản đã đầy! Hãy bán bớt tại Quầy Thu Mua.');
          return;
        }
        cozyAudio.playHarvest();
        spawnBurst(an.x, an.y, 'sparkle', '#fde047', 10);
        pushPopup(an.x, an.y - 0.3, `+1 ${def.produceEmoji} +${def.xp}XP`, '#fde047');
        updateFarmState((prev) => {
          const inv = {...prev.inventory};
          addInventoryItem(inv, def.produceId, 1, prev.inventoryCap);
          const almAnimals = prev.almanac.animals.includes(an.species)
            ? prev.almanac.animals
            : [...prev.almanac.animals, an.species];
          return {
            ...prev,
            xp: prev.xp + def.xp,
            inventory: inv,
            almanac: {...prev.almanac, animals: almAnimals},
            animals: prev.animals.map((item) =>
              item.id === animalId
                ? {...item, produceReady: false, produceProgress: 0, happiness: Math.min(100, item.happiness + 8)}
                : item,
            ),
          };
        });
        return;
      }

      // Feed if hungry or using Feed tool
      if (an.hunger < 85 && (tool === 'smart' || tool === 'feed')) {
        const feedOwned = cur.inventory[def.feedId] ?? 0;
        if (feedOwned <= 0) {
          const fDef = getFeedDef(def.feedId);
          showToast(`Hết ${fDef?.name ?? 'thức ăn'} rồi! Ghé Shop Đồ Ăn để mua thêm.`);
          setActiveModal('shop');
          setShopTab('feeds');
          return;
        }
        cozyAudio.playPetHappy();
        spawnBurst(an.x, an.y, 'heart', '#f43f5e', 6);
        pushPopup(an.x, an.y - 0.3, `😋 Cho ${an.name} ăn`, '#fbbf24');
        updateFarmState((prev) => ({
          ...prev,
          xp: prev.xp + 5,
          inventory: {
            ...prev.inventory,
            [def.feedId]: Math.max(0, (prev.inventory[def.feedId] ?? 1) - 1),
          },
          animals: prev.animals.map((item) =>
            item.id === animalId
              ? {
                  ...item,
                  hunger: 100,
                  happiness: Math.min(100, item.happiness + 12),
                }
              : item,
          ),
        }));
        return;
      }

      // Give water
      if (an.thirst < 88) {
        if (cur.waterCanCharges <= 0) {
          showToast('Bình hết nước! Hãy múc nước ở Máng Nước hoặc Hồ Nước.');
          return;
        }
        cozyAudio.playSplash();
        spawnBurst(an.x, an.y, 'splash', '#38bdf8', 7);
        pushPopup(an.x, an.y - 0.3, `💧 ${an.name} đã uống nước`, '#38bdf8');
        updateFarmState((prev) => ({
          ...prev,
          waterCanCharges: Math.max(0, prev.waterCanCharges - 1),
          xp: prev.xp + 4,
          animals: prev.animals.map((item) =>
            item.id === animalId
              ? {...item, thirst: 100, happiness: Math.min(100, item.happiness + 8)}
              : item,
          ),
        }));
        return;
      }

      // Petting happy bounce
      cozyAudio.playPetHappy();
      spawnBurst(an.x, an.y, 'heart', '#fb7185', 5);
      pushPopup(an.x, an.y - 0.3, `💖 ${an.name} rất vui`, '#fda4af');
    },
    [pushPopup, showToast, spawnBurst, tool, updateFarmState],
  );

  // Interact with Pond (Harvest, Feed pellets, Refill Water, Fishing)
  const interactPond = useCallback(
    (pondId: string) => {
      if (visitingIdRef.current) {
        const fid = visitingIdRef.current;
        const now = Date.now();
        const lastFeed = farmRef.current.friendHelpCooldowns[`pond_${fid}`] ?? 0;
        if (now - lastFeed < 30000) {
          showToast('Vừa cho cá ăn giúp bạn xong, chờ chút nhé!');
          return;
        }
        setFriends((prev) => {
          const next = prev.map((f) => {
            if (f.id !== fid) return f;
            return {
              ...f,
              ponds: f.ponds.map((p) =>
                p.id === pondId
                  ? {
                      ...p,
                      feedPellets: [
                        ...p.feedPellets,
                        {id: `p_${Date.now()}_1`, x: -0.2, y: 0.1, life: 1},
                        {id: `p_${Date.now()}_2`, x: 0.25, y: -0.15, life: 1},
                      ],
                    }
                  : p,
              ),
              aquatic: f.aquatic.map((a) =>
                a.pondId === pondId ? {...a, hunger: 100} : a,
              ),
            };
          });
          saveMockFriends(next);
          return next;
        });
        updateFarmState((prev) => ({
          ...prev,
          xp: prev.xp + 12,
          coins: prev.coins + 10,
          friendHelpCooldowns: {...prev.friendHelpCooldowns, [`pond_${fid}`]: now},
        }));
        cozyAudio.playSplash();
        showToast('🐟 Đã rải cám cho cá nhà bạn ăn hộ! (+10 Xu, +12 XP)');
        return;
      }

      const cur = farmRef.current;
      const pond = cur.ponds.find((p) => p.id === pondId);
      if (!pond) return;

      // Water tool -> Refill Watering Can!
      if (tool === 'water') {
        cozyAudio.playSplash();
        spawnBurst(pond.gx + pond.wTiles * 0.5, pond.gy + pond.hTiles * 0.5, 'splash', '#38bdf8', 10);
        updateFarmState((prev) => ({...prev, waterCanCharges: prev.waterCanMax}));
        showToast('🪣 Đã múc đầy bình nước tưới từ hồ!');
        return;
      }

      // Fishing tool -> Start Fishing Mini-game!
      if (tool === 'fish') {
        setFishingGame({
          open: true,
          pondId,
          cursor: 0.1,
          dir: 1,
          sweetStart: 0.32 + Math.random() * 0.28,
          sweetWidth: 0.22,
        });
        return;
      }

      // Harvest mature aquatic creatures in this pond
      const mature = cur.aquatic.filter((a) => a.pondId === pondId && a.readyToHarvest);
      if (mature.length > 0) {
        const target = mature[0];
        const def = getAquaticDef(target.species);
        const invTest = {...cur.inventory};
        if (!addInventoryItem(invTest, target.species, 1, cur.inventoryCap)) {
          showToast('Kho nông sản đã đầy! Hãy bán bớt tại Quầy Thu Mua.');
          return;
        }
        cozyAudio.playHarvest();
        spawnBurst(pond.gx + pond.wTiles * 0.5, pond.gy + pond.hTiles * 0.5, 'bubble', '#38bdf8', 12);
        pushPopup(
          pond.gx + pond.wTiles * 0.5,
          pond.gy,
          `+1 ${def.emoji} ${def.name}`,
          '#38bdf8',
        );
        updateFarmState((prev) => {
          const inv = {...prev.inventory};
          addInventoryItem(inv, target.species, 1, prev.inventoryCap);
          const almAq = prev.almanac.aquatic.includes(target.species)
            ? prev.almanac.aquatic
            : [...prev.almanac.aquatic, target.species];
          return {
            ...prev,
            xp: prev.xp + def.xp,
            inventory: inv,
            almanac: {...prev.almanac, aquatic: almAq},
            aquatic: prev.aquatic.filter((a) => a.id !== target.id),
          };
        });
        return;
      }

      // Otherwise scatter floating aquatic feed pellets!
      if ((cur.inventory.aquatic_feed ?? 0) <= 0) {
        showToast('Hết Cám Nổi Thủy Sản! Ghé Shop Đồ Ăn để mua hoặc chuyển sang Cần Câu 🎣.');
        setActiveModal('shop');
        setShopTab('feeds');
        return;
      }

      cozyAudio.playSplash();
      const newPellets = Array.from({length: 5}, (_, idx) => ({
        id: `pel_${Date.now()}_${idx}`,
        x: (Math.random() - 0.5) * 1.1,
        y: (Math.random() - 0.5) * 0.85,
        life: 1,
      }));
      updateFarmState((prev) => ({
        ...prev,
        xp: prev.xp + 6,
        inventory: {
          ...prev.inventory,
          aquatic_feed: Math.max(0, (prev.inventory.aquatic_feed ?? 1) - 1),
        },
        ponds: prev.ponds.map((p) =>
          p.id === pondId
            ? {
                ...p,
                waterQuality: Math.min(100, p.waterQuality + 4),
                feedPellets: [...p.feedPellets.slice(-8), ...newPellets],
              }
            : p,
        ),
        aquatic: prev.aquatic.map((a) =>
          a.pondId === pondId
            ? {...a, hunger: Math.min(100, a.hunger + 38), waterQuality: 96}
            : a,
        ),
      }));
      pushPopup(
        pond.gx + pond.wTiles * 0.5,
        pond.gy,
        '🫧 Đã rải cám xuống ao!',
        '#7dd3fc',
      );
    },
    [pushPopup, showToast, spawnBurst, tool, updateFarmState],
  );

  // Pet companion interaction
  const petCompanion = useCallback(() => {
    const now = Date.now();
    const cur = farmRef.current;
    if (now < cur.pet.petCooldownUntil) {
      showToast(`Bé ${cur.pet.name} đang vẫy đuôi vui lắm rồi!`);
      return;
    }
    cozyAudio.playPetHappy();
    spawnBurst(cur.pet.x, cur.pet.y, 'heart', '#f43f5e', 8);
    pushPopup(cur.pet.x, cur.pet.y - 0.4, `💖 ${cur.pet.name} +5 XP`, '#fda4af');
    updateFarmState((prev) => ({
      ...prev,
      xp: prev.xp + 5,
      pet: {
        ...prev.pet,
        happyTimer: 2.2,
        petCooldownUntil: now + 6000,
        hearts: prev.pet.hearts + 1,
      },
    }));
  }, [pushPopup, showToast, spawnBurst, updateFarmState]);

  // Place decoration in Build Mode
  const placeDecorationAt = useCallback(
    (gx: number, gy: number) => {
      if (visitingIdRef.current) return;
      const cur = farmRef.current;
      const def = getDecorationDef(buildKind);
      if (cur.level < def.unlockLevel) {
        showToast(`Cần Nông trại Cấp ${def.unlockLevel} để xây ${def.name}!`);
        return;
      }
      if (cur.coins < def.price) {
        showToast(`Cần ${def.price} Xu để đặt ${def.name}.`);
        return;
      }
      const overlapsPlot = gx >= 0 && gx < cur.gridSize && gy >= 0 && gy < cur.gridSize;
      const overlapsDec = cur.decorations.some((d) => d.gx === gx && d.gy === gy);
      const overlapsPond = cur.ponds.some(
        (p) => gx >= p.gx && gx < p.gx + p.wTiles && gy >= p.gy && gy < p.gy + p.hTiles,
      );
      if (overlapsPlot || overlapsDec || overlapsPond) {
        showToast('Ô này đã có vật phẩm hoặc ô trồng trọt rồi!');
        return;
      }

      const newId = `dec_${Date.now().toString(36)}`;
      cozyAudio.playHarvest();
      spawnBurst(gx + 0.5, gy + 0.5, 'sparkle', '#a7f3d0', 7);

      if (buildKind === 'pond') {
        const newPondId = `pond_${Date.now().toString(36)}`;
        updateFarmState((prev) => ({
          ...prev,
          coins: prev.coins - def.price,
          xp: prev.xp + 16,
          ponds: [
            ...prev.ponds,
            {
              id: newPondId,
              gx,
              gy,
              wTiles: 2.6,
              hTiles: 2.2,
              upgraded: true,
              waterQuality: 95,
              feedPellets: [],
            },
          ],
        }));
        showToast('🏞️ Đã xây thêm Hồ Nước / Ao Nuôi mới!');
        return;
      }

      updateFarmState((prev) => ({
        ...prev,
        coins: prev.coins - def.price,
        xp: prev.xp + 8,
        decorations: [
          ...prev.decorations,
          {
            id: newId,
            kind: buildKind,
            variant: buildVariant,
            gx,
            gy,
            rotation: buildRotation,
          },
        ],
      }));
      setUndoDecStack((prev) => [...prev, newId]);
    },
    [buildKind, buildRotation, buildVariant, showToast, spawnBurst, updateFarmState],
  );

  // Trigger Landmark by ID
  const activateLandmark = useCallback(
    (id: string) => {
      if (id === 'npcSeeds') {
        setShopTab('seeds');
        setActiveModal('shop');
      } else if (id === 'npcFeeds') {
        setShopTab('feeds');
        setActiveModal('shop');
      } else if (id === 'npcSell') {
        setShopTab('sell');
        setActiveModal('shop');
      } else if (id === 'orderBoard') {
        setActiveModal('orders');
      } else if (id === 'farmhouse') {
        setActiveModal('upgrade');
      } else if (id === 'waterTrough') {
        cozyAudio.playSplash();
        updateFarmState((prev) => ({...prev, waterCanCharges: prev.waterCanMax}));
        showToast('💧 Đã múc đầy nước từ Máng & Giếng!');
      } else if (id === 'radio') {
        updateFarmState((prev) => ({...prev, radioOn: !prev.radioOn}));
      }
    },
    [showToast, updateFarmState],
  );

  // Trigger Context Action (Space / E / Mobile Action Button)
  const triggerContextAction = useCallback(() => {
    if (fishingGame?.open) {
      resolveFishingCatch();
      return;
    }
    const hint = computeContextHint();
    if (hint.kind === 'build' && hint.gx !== undefined && hint.gy !== undefined) {
      placeDecorationAt(hint.gx, hint.gy);
    } else if (hint.kind === 'pet') {
      petCompanion();
    } else if (hint.kind === 'landmark' && hint.targetId) {
      activateLandmark(hint.targetId);
    } else if (hint.kind === 'animal' && hint.targetId) {
      interactAnimal(hint.targetId);
    } else if (hint.kind === 'pond' && hint.targetId) {
      interactPond(hint.targetId);
    } else if (hint.kind === 'plot' && hint.gx !== undefined && hint.gy !== undefined) {
      interactPlot(hint.gx, hint.gy);
    }
  }, [
    activateLandmark,
    computeContextHint,
    fishingGame?.open,
    interactAnimal,
    interactPlot,
    interactPond,
    petCompanion,
    placeDecorationAt,
    resolveFishingCatch,
  ]);

  // Clear held movement when modal opens, and refocus canvas when returning to play
  useEffect(() => {
    if (activeModal !== null) {
      keysRef.current = {};
      joyActiveRef.current = false;
      joyPointerIdRef.current = null;
      joyVecRef.current = {x: 0, y: 0};
      moveTargetRef.current = null;
      setJoyKnob({x: 0, y: 0, active: false});
    } else if (farm.farmName.trim()) {
      window.setTimeout(() => {
        canvasRef.current?.focus({preventScroll: true});
      }, 20);
    }
  }, [activeModal, farm.farmName]);

  // Keyboard Listeners (WASD / Arrows / E / Space / R — supports e.code for Vietnamese IME!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && activeModalRef.current !== null) {
        setActiveModal(null);
        return;
      }

      if (!farmRef.current.farmName.trim() || activeModalRef.current !== null) {
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      const code = e.code;
      const key = e.key.toLowerCase();
      keysRef.current[code] = true;
      keysRef.current[key] = true;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (code === 'KeyE' || code === 'Space' || key === 'e' || key === ' ') {
        triggerContextAction();
      } else if ((code === 'KeyR' || key === 'r') && tool === 'build') {
        setBuildRotation((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      keysRef.current[e.key.toLowerCase()] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', onKeyDown, {passive: false});
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [tool, triggerContextAction]);

  // Main 60FPS Simulation & Canvas Render Loop
  useEffect(() => {
    let raf = 0;
    let lastTime = performance.now();
    let syncTimer = 0;
    let hintTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      const curFarm = farmRef.current;
      const vId = visitingIdRef.current;
      const activeFriend = vId ? friendsRef.current.find((f) => f.id === vId) ?? null : null;

      // 1) Player Movement (Keyboard WASD/Arrows + Touch Joystick + Click-to-Move)
      let mx = joyVecRef.current.x;
      let my = joyVecRef.current.y;
      const ks = keysRef.current;
      if (ks['KeyW'] || ks['ArrowUp'] || ks['w'] || ks['arrowup']) my -= 1;
      if (ks['KeyS'] || ks['ArrowDown'] || ks['s'] || ks['arrowdown']) my += 1;
      if (ks['KeyA'] || ks['ArrowLeft'] || ks['a'] || ks['arrowleft']) mx -= 1;
      if (ks['KeyD'] || ks['ArrowRight'] || ks['d'] || ks['arrowright']) mx += 1;

      const mag = Math.hypot(mx, my);
      const p = playerRef.current;
      const maxBound = Math.max(12, curFarm.gridSize + 5);
      if (mag > 0.08) {
        moveTargetRef.current = null;
        const nx = mx / Math.max(1, mag);
        const ny = my / Math.max(1, mag);
        const speed = 4.0;
        p.x = Math.max(-4.5, Math.min(maxBound, p.x + nx * speed * dt));
        p.y = Math.max(-4.2, Math.min(maxBound + 2.2, p.y + ny * speed * dt));
        if (Math.abs(nx) > 0.05) p.facing = nx > 0 ? 1 : -1;
        p.walkPhase += dt * 11;
      } else if (moveTargetRef.current) {
        const dx = moveTargetRef.current.x - p.x;
        const dy = moveTargetRef.current.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 0.14) {
          moveTargetRef.current = null;
        } else {
          const speed = 4.0;
          const step = Math.min(dist, speed * dt);
          const nx = dx / dist;
          const ny = dy / dist;
          p.x = Math.max(-4.5, Math.min(maxBound, p.x + nx * step));
          p.y = Math.max(-4.2, Math.min(maxBound + 2.2, p.y + ny * step));
          if (Math.abs(nx) > 0.04) p.facing = nx > 0 ? 1 : -1;
          p.walkPhase += dt * 11;
        }
      }
      if (p.actionSwing > 0) p.actionSwing = Math.max(0, p.actionSwing - dt);

      // Smooth camera follow player
      const cam = cameraRef.current;
      cam.x += (p.x - cam.x) * Math.min(1, dt * 6);
      cam.y += (p.y - cam.y) * Math.min(1, dt * 6);

      // 2) Companion Pet Follow AI
      const pet = curFarm.pet;
      const pdx = p.x - p.facing * 0.75 - pet.x;
      const pdy = p.y + 0.3 - pet.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist > 0.45) {
        pet.x += (pdx / pdist) * Math.min(pdist, 3.1 * dt);
        pet.y += (pdy / pdist) * Math.min(pdist, 3.1 * dt);
        if (Math.abs(pdx) > 0.04) pet.facing = pdx > 0 ? 1 : -1;
      }
      if (pet.happyTimer > 0) pet.happyTimer = Math.max(0, pet.happyTimer - dt);

      // 3) Day-Night Cycle & Weather Progression (1 full day-night ~ 150 seconds)
      curFarm.dayPhase = (curFarm.dayPhase + dt / 150) % 1;
      curFarm.weatherTimerSec -= dt;
      if (curFarm.weatherTimerSec <= 0) {
        const pool: WeatherKind[] = ['sunny', 'sunny', 'breezy', 'rain'];
        const nextW = pool[Math.floor(Math.random() * pool.length)];
        curFarm.weather = nextW;
        curFarm.weatherTimerSec = 45 + Math.random() * 45;
      }

      // Rain auto-waters all planted plots!
      if (curFarm.weather === 'rain') {
        for (const pl of curFarm.plots) {
          if (pl.stage === 'planted' && !pl.watered) {
            pl.watered = true;
          }
        }
      }

      // Leaf particle breeze
      if (curFarm.weather === 'breezy' && Math.random() < dt * 2.2) {
        particlesRef.current.push({
          x: cam.x + (Math.random() - 0.5) * 11,
          y: cam.y + (Math.random() - 0.5) * 7,
          z: 36,
          vx: 1.4,
          vy: 0.4,
          vz: -9,
          life: 2.2,
          maxLife: 2.2,
          color: Math.random() > 0.5 ? '#86efac' : '#f9a8d4',
          size: 3.4,
          kind: 'leaf',
        });
      }

      // 4) Crops Growth Step
      for (const pl of curFarm.plots) {
        if (pl.stage === 'planted' && pl.cropId && !pl.readyToHarvest) {
          const def = getCropDef(pl.cropId);
          if (def) {
            const speedMul = pl.watered || curFarm.weather === 'rain' ? 1.55 : 0.72;
            const totalTime = def.multiHarvest && pl.cropStage > 0 && def.regrowSec ? def.regrowSec : def.growSec;
            pl.growthProgress = Math.min(1, pl.growthProgress + (dt * speedMul) / totalTime);
            pl.cropStage = Math.min(3, Math.floor(pl.growthProgress * 3));
            if (pl.growthProgress >= 1) {
              pl.readyToHarvest = true;
              pl.cropStage = 3;
            }
          }
        }
      }

      // 5) Land Animals Autonomous Wander/Idle AI
      const worldAnimals = activeFriend ? activeFriend.animals : curFarm.animals;
      for (const an of worldAnimals) {
        an.aiTimer -= dt;
        if (an.aiTimer <= 0) {
          if (an.aiState === 'idle') {
            an.aiState = 'wander';
            an.aiTimer = 1.6 + Math.random() * 2.4;
            const ang = Math.random() * Math.PI * 2;
            const def = getLandAnimalDef(an.species);
            an.vx = Math.cos(ang) * def.speed;
            an.vy = Math.sin(ang) * def.speed * 0.75;
            if (Math.abs(an.vx) > 0.05) an.facing = an.vx > 0 ? 1 : -1;
          } else {
            an.aiState = 'idle';
            an.aiTimer = 1.2 + Math.random() * 2.0;
            an.vx = 0;
            an.vy = 0;
          }
        }
        if (an.aiState === 'wander') {
          let nx = an.x + an.vx * dt;
          let ny = an.y + an.vy * dt;
          // Keep animals comfortably inside the northern pasture fence [0.9..6.3, -3.1..-1.5]
          if (nx < 0.9 || nx > 6.3) {
            an.vx *= -1;
            an.facing = an.vx > 0 ? 1 : -1;
            nx = Math.max(0.9, Math.min(6.3, nx));
          }
          if (ny < -3.1 || ny > -1.5) {
            an.vy *= -1;
            ny = Math.max(-3.1, Math.min(-1.5, ny));
          }
          an.x = nx;
          an.y = ny;
        }
        if (!activeFriend) {
          an.hunger = Math.max(10, an.hunger - dt * 0.35);
          an.thirst = Math.max(10, an.thirst - dt * 0.38);
          if (!an.produceReady && an.hunger > 35 && an.thirst > 35) {
            const def = getLandAnimalDef(an.species);
            an.produceProgress = Math.min(1, an.produceProgress + dt / def.produceSec);
            if (an.produceProgress >= 1) an.produceReady = true;
          }
        }
      }

      // 6) Ponds Pellets & Aquatic Swimming AI
      const worldPonds = activeFriend ? activeFriend.ponds : curFarm.ponds;
      const worldAquatic = activeFriend ? activeFriend.aquatic : curFarm.aquatic;

      for (const pond of worldPonds) {
        for (const pel of pond.feedPellets) {
          pel.life -= dt * 0.14;
        }
        pond.feedPellets = pond.feedPellets.filter((pel) => pel.life > 0);
      }

      for (const aq of worldAquatic) {
        const pond = worldPonds.find((pd) => pd.id === aq.pondId);
        const def = getAquaticDef(aq.species);
        aq.swimPhase += dt * (def.swimStyle === 'school' ? 4.8 : 3.2);

        if (pond && pond.feedPellets.length > 0) {
          // Swim toward floating pellet!
          const pel = pond.feedPellets[0];
          const dx = pel.x - aq.x;
          const dy = pel.y - aq.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.12) {
            pond.feedPellets.shift();
            aq.hunger = Math.min(100, aq.hunger + 18);
          } else {
            aq.swimAngle = Math.atan2(dy, dx);
            aq.x += (dx / dist) * dt * 0.45;
            aq.y += (dy / dist) * dt * 0.45;
          }
        } else if (def.swimStyle === 'sidestep') {
          // Crabs scuttle sideways along pond bottom
          aq.x += Math.cos(aq.swimAngle) * dt * 0.18;
          aq.y += Math.sin(aq.swimAngle * 0.3) * dt * 0.08;
          if (Math.abs(aq.x) > 0.72) {
            aq.swimAngle = aq.x > 0 ? Math.PI : 0;
          }
        } else {
          // Fish & shrimp glide smoothly
          aq.swimAngle += (Math.sin(now * 0.001 + aq.swimPhase) * 0.6) * dt;
          const spd = def.swimStyle === 'school' ? 0.28 : 0.22;
          aq.x += Math.cos(aq.swimAngle) * spd * dt;
          aq.y += Math.sin(aq.swimAngle) * spd * dt;
          if (aq.x < -0.78 || aq.x > 0.78) {
            aq.swimAngle = Math.PI - aq.swimAngle;
            aq.x = Math.max(-0.78, Math.min(0.78, aq.x));
          }
          if (aq.y < -0.64 || aq.y > 0.64) {
            aq.swimAngle = -aq.swimAngle;
            aq.y = Math.max(-0.64, Math.min(0.64, aq.y));
          }
        }

        if (!activeFriend) {
          aq.hunger = Math.max(15, aq.hunger - dt * 0.28);
          if (!aq.readyToHarvest && aq.hunger > 30) {
            aq.growthProgress = Math.min(1, aq.growthProgress + dt / def.growSec);
            aq.stage = Math.min(2, Math.floor(aq.growthProgress * 2));
            if (aq.growthProgress >= 1) {
              aq.readyToHarvest = true;
              aq.stage = 2;
            }
          }
        }
      }

      // 7) Update Particles & Popups
      for (const pt of particlesRef.current) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z = Math.max(0, pt.z + pt.vz * dt);
        if (pt.kind !== 'leaf') pt.vz -= 45 * dt;
        pt.life -= dt;
      }
      particlesRef.current = particlesRef.current.filter((pt) => pt.life > 0);

      for (const pop of popupsRef.current) {
        pop.life -= dt;
      }
      popupsRef.current = popupsRef.current.filter((pop) => pop.life > 0);

      // Periodic UI sync (~5fps so React HUD reflects Coins/XP/Daytime/Needs smoothly)
      syncTimer += dt;
      if (syncTimer >= 0.22) {
        syncTimer = 0;
        setFarm((prev) => ({...prev}));
      }

      hintTimer += dt;
      if (hintTimer >= 0.16) {
        hintTimer = 0;
        setContextHint(computeContextHint());
      }

      // 8) Render 2.5D World on Canvas
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(300, Math.round(rect.width));
        const h = Math.max(240, Math.round(rect.height));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const bpGx = hoveredTileRef.current
            ? hoveredTileRef.current.gx
            : Math.round(p.x - 0.5 + p.facing * 0.8);
          const bpGy = hoveredTileRef.current
            ? hoveredTileRef.current.gy
            : Math.round(p.y - 0.5);
          const gridN = activeFriend ? activeFriend.gridSize : curFarm.gridSize;
          const decList = activeFriend ? activeFriend.decorations : curFarm.decorations;
          const pondList = activeFriend ? activeFriend.ponds : curFarm.ponds;
          const validBuild =
            !(bpGx >= 0 && bpGx < gridN && bpGy >= 0 && bpGy < gridN) &&
            !decList.some((d) => d.gx === bpGx && d.gy === bpGy) &&
            !pondList.some(
              (pd) =>
                bpGx >= pd.gx &&
                bpGx < pd.gx + pd.wTiles &&
                bpGy >= pd.gy &&
                bpGy < pd.gy + pd.hTiles,
            );

          renderCozyFarmWorld(ctx, w, h, {
            gridSize: gridN,
            plots: activeFriend ? activeFriend.plots : curFarm.plots,
            animals: worldAnimals,
            ponds: worldPonds,
            aquatic: worldAquatic,
            decorations: decList,
            player: {
              x: p.x,
              y: p.y,
              facing: p.facing,
              walkPhase: p.walkPhase,
              actionSwing: p.actionSwing,
              name: curFarm.ownerName,
            },
            pet: activeFriend
              ? {
                  kind: activeFriend.petKind,
                  name: activeFriend.petName,
                  x: 1.5,
                  y: 0.4,
                  facing: 1,
                  happyTimer: 0,
                  petCooldownUntil: 0,
                  hearts: 5,
                }
              : curFarm.pet,
            dayPhase: curFarm.dayPhase,
            weather: curFarm.weather,
            radioOn: curFarm.radioOn,
            camera: cam,
            hoveredTile: hoveredTileRef.current,
            buildPreview:
              tool === 'build' && !activeFriend
                ? {
                    active: true,
                    kind: buildKind,
                    variant: buildVariant,
                    rotation: buildRotation,
                    gx: bpGx,
                    gy: bpGy,
                    valid: validBuild,
                  }
                : null,
            particles: particlesRef.current,
            popups: popupsRef.current,
            nowMs: now,
            isVisitingFriend: Boolean(activeFriend),
            moveTarget: moveTargetRef.current,
          });
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [buildKind, buildRotation, buildVariant, computeContextHint, tool]);

  // Canvas Pointer Hit-testing (PC Left Click & Mobile Tap + Click-to-Move on empty ground)
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.focus({preventScroll: true});
    pointerDownPosRef.current = {x: e.clientX, y: e.clientY};
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const {wx, wy} = screenToWorld(
      e.clientX - rect.left,
      e.clientY - rect.top,
      cameraRef.current,
      rect.width,
      rect.height,
    );
    hoveredTileRef.current = {gx: Math.floor(wx), gy: Math.floor(wy)};
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const down = pointerDownPosRef.current;
    pointerDownPosRef.current = null;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const {wx, wy} = screenToWorld(
      e.clientX - rect.left,
      e.clientY - rect.top,
      cameraRef.current,
      rect.width,
      rect.height,
    );
    const gx = Math.floor(wx);
    const gy = Math.floor(wy);

    const activeFarm = visitingFriend ?? farm;

    // 1) Build Mode Placement
    if (tool === 'build' && !visitingFriend) {
      placeDecorationAt(gx, gy);
      return;
    }

    // 2) Companion Pet
    if (!visitingFriend && Math.hypot(farm.pet.x - wx, farm.pet.y - wy) < 0.95) {
      petCompanion();
      return;
    }

    // 3) Landmarks
    if (!visitingFriend) {
      const lm = getFarmLandmarks(activeFarm.gridSize);
      const hits: Array<{id: string; gx: number; gy: number; r: number}> = [
        {id: 'npcSeeds', ...lm.npcSeeds, r: 1.05},
        {id: 'npcFeeds', ...lm.npcFeeds, r: 1.05},
        {id: 'npcSell', ...lm.npcSell, r: 1.05},
        {id: 'orderBoard', ...lm.orderBoard, r: 0.95},
        {id: 'waterTrough', ...lm.waterTrough, r: 0.95},
        {id: 'radio', ...lm.radio, r: 0.85},
        {id: 'farmhouse', ...lm.farmhouse, r: 1.45},
      ];
      for (const h of hits) {
        if (Math.hypot(h.gx - wx, h.gy - wy) < h.r) {
          activateLandmark(h.id);
          return;
        }
      }
    }

    // 4) Land Animals
    for (const an of activeFarm.animals) {
      if (Math.hypot(an.x - wx, an.y - wy) < 0.95) {
        interactAnimal(an.id);
        return;
      }
    }

    // 5) Ponds
    for (const pond of activeFarm.ponds) {
      if (
        wx >= pond.gx - 0.25 &&
        wx <= pond.gx + pond.wTiles + 0.25 &&
        wy >= pond.gy - 0.25 &&
        wy <= pond.gy + pond.hTiles + 0.25
      ) {
        interactPond(pond.id);
        return;
      }
    }

    // 6) Farm Plots
    if (gx >= 0 && gx < activeFarm.gridSize && gy >= 0 && gy < activeFarm.gridSize) {
      interactPlot(gx, gy);
      return;
    }

    // 7) Walkable empty ground -> Click/Tap-to-Move farmer smoothly there!
    const maxBound = Math.max(12, activeFarm.gridSize + 5);
    moveTargetRef.current = {
      x: Math.max(-4.2, Math.min(maxBound, wx)),
      y: Math.max(-4.0, Math.min(maxBound + 2, wy)),
    };
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.09 : 0.09;
    cameraRef.current.zoom = Math.max(0.65, Math.min(1.55, cameraRef.current.zoom + delta));
  };

  // Virtual Joystick Pointer Handling
  const handleJoystickMove = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.42;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    joyVecRef.current = {x: kx / maxR, y: ky / maxR};
    setJoyKnob({x: kx, y: ky, active: true});
  };

  // Economy Handlers (Shops, Upgrades, Orders, Almanac, Friends)
  const buySeed = (cropId: string, qty = 1) => {
    const def = getCropDef(cropId);
    if (!def) return;
    if (farm.level < def.unlockLevel) {
      showToast(`Cần Nông trại Cấp ${def.unlockLevel} để mở khóa ${def.name}!`);
      return;
    }
    const cost = def.seedPrice * qty;
    if (farm.coins < cost) {
      showToast(`Không đủ Xu (cần ${cost} Xu).`);
      return;
    }
    updateFarmState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      inventory: {
        ...prev.inventory,
        [`seed_${cropId}`]: (prev.inventory[`seed_${cropId}`] ?? 0) + qty,
      },
    }));
    setSelectedSeedId(cropId);
    cozyAudio.playHarvest();
    showToast(`🌱 Đã mua ${qty} hạt giống ${def.name}!`);
  };

  const buyAnimal = (species: LandSpecies) => {
    const def = getLandAnimalDef(species);
    if (farm.level < def.unlockLevel) {
      showToast(`Cần Cấp ${def.unlockLevel} để nuôi ${def.name}!`);
      return;
    }
    if (farm.animals.length >= 6 + farm.level * 2) {
      showToast('Chuồng trại đã đủ số lượng vật nuôi tối đa cho cấp hiện tại!');
      return;
    }
    if (farm.coins < def.buyPrice) {
      showToast(`Cần ${def.buyPrice} Xu để đón ${def.name}.`);
      return;
    }
    const names = ['Bánh Bao', 'Sữa Dâu', 'Bông Tuyết', 'Mật Ong', 'Hạt Dẻ', 'Cà Phê'];
    cozyAudio.playPetHappy();
    updateFarmState((prev) => ({
      ...prev,
      coins: prev.coins - def.buyPrice,
      xp: prev.xp + 15,
      almanac: {
        ...prev.almanac,
        animals: prev.almanac.animals.includes(species)
          ? prev.almanac.animals
          : [...prev.almanac.animals, species],
      },
      animals: [
        ...prev.animals,
        {
          id: `an_${Date.now().toString(36)}`,
          species,
          name: names[prev.animals.length % names.length],
          x: 2.2 + Math.random() * 2.5,
          y: -2.4 + Math.random() * 0.7,
          vx: 0,
          vy: 0,
          facing: 1,
          aiState: 'idle',
          aiTimer: 1.4,
          hunger: 85,
          thirst: 85,
          happiness: 90,
          produceReady: false,
          produceProgress: 0.1,
        },
      ],
    }));
    showToast(`${def.emoji} Đã đón thêm ${def.name} vào bãi cỏ!`);
  };

  const buyAquaticFry = (species: AquaticSpecies) => {
    const def = getAquaticDef(species);
    if (farm.level < def.unlockLevel) {
      showToast(`Cần Cấp ${def.unlockLevel} để thả giống ${def.name}!`);
      return;
    }
    if (farm.ponds.length === 0) {
      showToast('Bạn cần có ít nhất 1 Hồ Nước để thả giống!');
      return;
    }
    if (farm.aquatic.length >= farm.pondMaxCap * farm.ponds.length) {
      showToast('Ao nuôi đã đầy sức chứa! Hãy nâng cấp Nông trại hoặc xây thêm ao.');
      return;
    }
    if (farm.coins < def.fryPrice) {
      showToast(`Cần ${def.fryPrice} Xu để mua giống ${def.name}.`);
      return;
    }
    const targetPond = farm.ponds[0];
    cozyAudio.playSplash();
    updateFarmState((prev) => ({
      ...prev,
      coins: prev.coins - def.fryPrice,
      xp: prev.xp + 10,
      almanac: {
        ...prev.almanac,
        aquatic: prev.almanac.aquatic.includes(species)
          ? prev.almanac.aquatic
          : [...prev.almanac.aquatic, species],
      },
      aquatic: [
        ...prev.aquatic,
        {
          id: `aq_${Date.now().toString(36)}`,
          pondId: targetPond.id,
          species,
          stage: 0,
          hunger: 90,
          waterQuality: targetPond.waterQuality,
          growthProgress: 0.05,
          readyToHarvest: false,
          swimAngle: Math.random() * Math.PI * 2,
          swimPhase: Math.random() * 3,
          x: (Math.random() - 0.5) * 0.9,
          y: (Math.random() - 0.5) * 0.7,
        },
      ],
    }));
    showToast(`${def.emoji} Đã thả ${def.name} xuống ao nuôi!`);
  };

  const buyFeed = (feedId: string, qty = 3) => {
    const def = getFeedDef(feedId);
    if (!def) return;
    const cost = def.price * qty;
    if (farm.coins < cost) {
      showToast(`Cần ${cost} Xu để mua ${qty} phần ${def.name}.`);
      return;
    }
    cozyAudio.playHarvest();
    updateFarmState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      inventory: {
        ...prev.inventory,
        [feedId]: (prev.inventory[feedId] ?? 0) + qty,
      },
    }));
    setSelectedFeedId(feedId);
    showToast(`${def.emoji} Đã mua ${qty}× ${def.name}!`);
  };

  const sellSingleItem = (itemId: string, qty: number) => {
    const owned = farm.inventory[itemId] ?? 0;
    const sellCount = Math.max(1, Math.min(owned, qty));
    const meta = SELLABLE_METAS[itemId];
    if (!meta || owned <= 0) return;
    const earned = sellCount * meta.sellPrice;
    cozyAudio.playHarvest();
    updateFarmState((prev) => ({
      ...prev,
      coins: prev.coins + earned,
      inventory: {
        ...prev.inventory,
        [itemId]: Math.max(0, (prev.inventory[itemId] ?? 0) - sellCount),
      },
    }));
    showToast(`🪙 Đã bán ${sellCount}× ${meta.name} thu về +${earned} Xu!`);
  };

  const sellAllProduce = () => {
    let totalEarned = 0;
    const nextInv = {...farm.inventory};
    for (const [k, qty] of Object.entries(nextInv)) {
      const meta = SELLABLE_METAS[k];
      if (meta && qty > 0) {
        totalEarned += meta.sellPrice * qty;
        nextInv[k] = 0;
      }
    }
    if (totalEarned <= 0) {
      showToast('Không có nông sản/thủy sản nào để bán!');
      return;
    }
    cozyAudio.playHarvest();
    updateFarmState((prev) => ({
      ...prev,
      coins: prev.coins + totalEarned,
      inventory: nextInv,
    }));
    showToast(`🎉 Bán sạch kho thành công! Thu về +${totalEarned} Xu!`);
  };

  const upgradeFarmTier = () => {
    const nextTier = FARM_UPGRADE_TIERS.find((t) => t.nextLevel === farm.level + 1);
    if (!nextTier) return;
    if (farm.xp < nextTier.requiredXp) {
      showToast(`Cần đủ ${nextTier.requiredXp} XP để nâng cấp!`);
      return;
    }
    if (farm.coins < nextTier.coinCost) {
      showToast(`Cần ${nextTier.coinCost} Xu để nâng cấp!`);
      return;
    }
    cozyAudio.playHarvest();
    updateFarmState((prev) => {
      const nextPlots = createGridPlots(nextTier.gridSize, prev.plots);
      // Shift ponds east if the expanded grid overlaps them
      const shiftedPonds = prev.ponds.map((pd) =>
        pd.gx < nextTier.gridSize + 1
          ? {...pd, gx: nextTier.gridSize + 1.8}
          : pd,
      );
      return {
        ...prev,
        level: nextTier.nextLevel,
        coins: prev.coins - nextTier.coinCost,
        gridSize: nextTier.gridSize,
        inventoryCap: nextTier.inventoryCap,
        pondMaxCap: nextTier.pondMaxCap,
        waterCanMax: prev.waterCanMax + 4,
        waterCanCharges: prev.waterCanMax + 4,
        plots: nextPlots,
        ponds: shiftedPonds,
        dailyOrders: generateDailyOrders(nextTier.nextLevel),
      };
    });
    showToast(`🏡 Chúc mừng Nông Trại lên Cấp ${nextTier.nextLevel}!`);
    setActiveModal(null);
  };

  const completeOrder = (orderId: string) => {
    const ord = farm.dailyOrders.find((o) => o.id === orderId);
    if (!ord || ord.completed) return;
    for (const it of ord.items) {
      if ((farm.inventory[it.itemId] ?? 0) < it.qty) {
        showToast('Chưa đủ số lượng nông sản cho đơn này!');
        return;
      }
    }
    cozyAudio.playHarvest();
    updateFarmState((prev) => {
      const inv = {...prev.inventory};
      for (const it of ord.items) {
        inv[it.itemId] = Math.max(0, (inv[it.itemId] ?? 0) - it.qty);
      }
      return {
        ...prev,
        coins: prev.coins + ord.rewardCoins,
        xp: prev.xp + ord.rewardXp,
        inventory: inv,
        dailyOrders: prev.dailyOrders.map((o) =>
          o.id === orderId ? {...o, completed: true} : o,
        ),
      };
    });
    showToast(`📦 Giao đơn thành công! +${ord.rewardCoins} Xu · +${ord.rewardXp} XP`);
  };

  const claimAlmanacBadge = () => {
    const totalDiscovered =
      farm.almanac.crops.length +
      farm.almanac.animals.length +
      farm.almanac.aquatic.length +
      farm.almanac.specialCatches.length;
    const totalPossible =
      CROPS_CATALOG.length +
      LAND_ANIMALS_CATALOG.length +
      AQUATIC_CATALOG.length +
      SPECIAL_FISHING_CATCHES.length;
    if (farm.almanac.badgeClaimed) return;
    if (totalDiscovered < totalPossible) {
      showToast(`Hãy sưu tầm đủ ${totalPossible} mục (hiện tại ${totalDiscovered}/${totalPossible})!`);
      return;
    }
    cozyAudio.playHarvest();
    updateFarmState((prev) => ({
      ...prev,
      coins: prev.coins + ALMANAC_EXCLUSIVE_REWARD.coins,
      almanac: {...prev.almanac, badgeClaimed: true},
      decorations: [
        ...prev.decorations,
        {
          id: `dec_sakura_${Date.now()}`,
          kind: 'ornamental_tree',
          variant: 1,
          gx: -2,
          gy: 5,
          rotation: 0,
        },
      ],
    }));
    showToast(`🏆 Mở khóa Huy Hiệu Độc Quyền & +${ALMANAC_EXCLUSIVE_REWARD.coins} Xu!`);
  };

  const likeFriendFarm = (fid: string) => {
    const now = Date.now();
    const lastLike = farm.friendHelpCooldowns[`like_${fid}`] ?? 0;
    if (now - lastLike < 60000) {
      const wait = Math.ceil((60000 - (now - lastLike)) / 1000);
      showToast(`Vừa thả tim xong! Đợi ${wait}s nữa nhé.`);
      return;
    }
    cozyAudio.playPetHappy();
    spawnBurst(playerRef.current.x, playerRef.current.y, 'heart', '#ec4899', 10);
    updateFarmState((prev) => ({
      ...prev,
      xp: prev.xp + 8,
      friendHelpCooldowns: {...prev.friendHelpCooldowns, [`like_${fid}`]: now},
      friendLikes: {...prev.friendLikes, [fid]: (prev.friendLikes[fid] ?? 0) + 1},
    }));
    showToast('❤️ Đã thả tim cho khu vườn bạn bè (+8 XP)!');
  };

  const enterFriendFarm = (fr: FriendFarmRecord) => {
    setVisitingFriendId(fr.id);
    playerRef.current.x = 2.5;
    playerRef.current.y = 3.5;
    cameraRef.current.x = 2.5;
    cameraRef.current.y = 3.5;
    setTool('smart');
    setActiveModal(null);
    showToast(`🏡 Đang ghé thăm ${fr.farmName} của ${fr.ownerName}!`);
  };

  const returnHomeFarm = () => {
    setVisitingFriendId(null);
    playerRef.current.x = 2.5;
    playerRef.current.y = 3.5;
    cameraRef.current.x = 2.5;
    cameraRef.current.y = 3.5;
    showToast(`🏠 Chào mừng trở về ${farm.farmName}!`);
  };

  const undoLastDecoration = () => {
    if (undoDecStack.length === 0) return;
    const lastId = undoDecStack[undoDecStack.length - 1];
    const target = farm.decorations.find((d) => d.id === lastId);
    if (!target) return;
    const def = getDecorationDef(target.kind);
    updateFarmState((prev) => ({
      ...prev,
      coins: prev.coins + def.price,
      decorations: prev.decorations.filter((d) => d.id !== lastId),
    }));
    setUndoDecStack((prev) => prev.slice(0, -1));
    showToast(`↩️ Đã hoàn tác ${def.name} (+${def.price} Xu)`);
  };

  // Sellable items currently in player's inventory
  const sellableInventoryRows = useMemo(() => {
    return Object.entries(farm.inventory)
      .filter(([id, qty]) => SELLABLE_METAS[id] && qty > 0)
      .map(([id, qty]) => ({meta: SELLABLE_METAS[id], qty}));
  }, [farm.inventory]);

  const produceTotal = countInventoryProduceTotal(farm.inventory);
  const timeInfo = getTimeLabel(farm.dayPhase);
  const weatherInfo = WEATHER_LABELS[farm.weather];
  const nextUpgradeTier = FARM_UPGRADE_TIERS.find((t) => t.nextLevel === farm.level + 1);

  // Onboarding Guard if farmName is empty
  if (!farm.farmName.trim()) {
    return (
      <div className="relative w-full h-full min-h-[540px] bg-gradient-to-br from-emerald-50 via-amber-50 to-sky-100 flex items-center justify-center p-4 overflow-y-auto">
        <div className="w-full max-w-lg rounded-3xl bg-white border-2 border-emerald-200 shadow-2xl p-6 space-y-5 text-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center text-2xl shadow-md">
                🏡
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Chào Mừng Đến Nông Trại Mochi 2.5D
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Đặt tên nông trại & chọn bạn đồng hành để bắt đầu cuộc sống thư giãn!
                </p>
              </div>
            </div>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Thoát
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Tên Nông Trại của bạn (2–24 ký tự)
              </label>
              <input
                type="text"
                maxLength={24}
                value={onboardingName}
                onChange={(e) => {
                  setOnboardingName(e.target.value);
                  setOnboardingError('');
                }}
                placeholder="VD: Vườn Dâu Bình Minh"
                className="w-full rounded-2xl border-2 border-slate-200 focus:border-emerald-500 outline-none px-4 py-2.5 text-sm font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Tên Chủ Nông Trại
              </label>
              <input
                type="text"
                maxLength={18}
                value={onboardingOwner}
                onChange={(e) => setOnboardingOwner(e.target.value)}
                placeholder="VD: Mochi Farmer"
                className="w-full rounded-2xl border-2 border-slate-200 focus:border-emerald-500 outline-none px-4 py-2.5 text-sm font-bold text-slate-900"
              />
            </div>

            <div>
              <span className="block text-xs font-extrabold text-slate-700 mb-2">
                Chọn Thú Cưng Đi Theo
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOnboardingPet('dog')}
                  className={`rounded-2xl border-2 p-3 text-left transition cursor-pointer ${
                    onboardingPet === 'dog'
                      ? 'border-amber-500 bg-amber-50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-2xl mb-1">🐶 Bé Cún Bơ</div>
                  <div className="text-xs text-slate-600 font-medium">
                    Trung thành, hay chạy nhảy vẫy đuôi theo bạn.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setOnboardingPet('cat')}
                  className={`rounded-2xl border-2 p-3 text-left transition cursor-pointer ${
                    onboardingPet === 'cat'
                      ? 'border-orange-500 bg-orange-50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-2xl mb-1">🐱 Bé Mèo Mimi</div>
                  <div className="text-xs text-slate-600 font-medium">
                    Êm ái, thích sưởi nắng cạnh luống hoa & ao cá.
                  </div>
                </button>
              </div>
            </div>

            {onboardingError && (
              <p className="text-xs font-bold text-rose-600">{onboardingError}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              const trimmed = onboardingName.trim();
              if (trimmed.length < 2 || trimmed.length > 24) {
                setOnboardingError('Tên nông trại phải từ 2 đến 24 ký tự nhé!');
                return;
              }
              const next = createStarterFarmState(
                trimmed,
                onboardingOwner.trim() || 'Nông Dân Mochi',
                onboardingPet,
              );
              saveCozyFarmState(next);
              setFarm(next);
              showToast(`🌱 Chào mừng đến với ${trimmed}!`);
            }}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-base shadow-lg hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
          >
            🌱 Bắt Đầu Xây Nông Trại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[560px] select-none overflow-hidden bg-sky-200 font-sans">
      {/* Live 2.5D Isometric/Angled Top-Down Canvas */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onWheel={handleCanvasWheel}
        className="block w-full h-full touch-none cursor-pointer outline-none"
      />

      {/* Top HUD Bar */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-wrap items-start justify-between gap-2">
        {/* Farm Info & Economy Stats */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl bg-slate-900/85 text-white px-3.5 py-2 shadow-xl border border-white/15">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-amber-200">
                {visitingFriend ? `🌸 ${visitingFriend.farmName}` : `🏡 ${farm.farmName}`}
              </span>
              <span className="text-[11px] font-extrabold bg-emerald-500/25 text-emerald-300 px-2 py-0.5 rounded-lg">
                Cấp {visitingFriend ? visitingFriend.level : farm.level}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 flex items-center gap-2.5 mt-0.5">
              <span>{timeInfo.emoji} {timeInfo.text}</span>
              <span>·</span>
              <span>{weatherInfo.emoji} {weatherInfo.text}</span>
            </div>
          </div>

          <div className="h-7 w-px bg-white/15 mx-0.5" />

          <div className="flex items-center gap-3 text-xs font-black">
            <span className="text-amber-300">🪙 {farm.coins.toLocaleString()} Xu</span>
            <span className="text-sky-300">
              💧 {farm.waterCanCharges}/{farm.waterCanMax}
            </span>
            <span className="text-emerald-300">
              🎒 {produceTotal}/{farm.inventoryCap}
            </span>
            <span className="text-violet-300">⭐ {farm.xp} XP</span>
          </div>
        </div>

        {/* Right Quick Action Icons */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShopTab('seeds');
              setActiveModal('shop');
            }}
            className="min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg cursor-pointer"
          >
            🏪 3 Cửa Hàng
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('orders')}
            className="min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-lg cursor-pointer"
          >
            📋 Đơn Hàng ({farm.dailyOrders.filter((o) => !o.completed).length})
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('friends')}
            className="min-h-[40px] px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs shadow-lg cursor-pointer"
          >
            👥 Bạn Bè
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('almanac')}
            className="min-h-[40px] px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-lg cursor-pointer"
          >
            📖 Sổ Tay
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('upgrade')}
            className="min-h-[40px] px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-extrabold text-xs shadow-lg cursor-pointer"
          >
            ⬆️ Nâng Cấp
          </button>
          <button
            type="button"
            onClick={() =>
              updateFarmState((prev) => ({...prev, radioOn: !prev.radioOn}))
            }
            className={`min-h-[40px] px-3 rounded-xl font-extrabold text-xs shadow-lg cursor-pointer ${
              farm.radioOn
                ? 'bg-pink-500 text-white'
                : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
            }`}
          >
            📻 {farm.radioOn ? 'Lo-fi Bật' : 'Radio'}
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('settings')}
            className="min-h-[40px] px-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white font-bold text-xs shadow-lg cursor-pointer"
            title="Cài đặt"
          >
            ⚙️
          </button>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="min-h-[40px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-lg cursor-pointer"
            >
              Thoát
            </button>
          )}
        </div>
      </div>

      {/* Visiting Friend Banner (Always visible button to return home) */}
      {visitingFriend && (
        <div className="absolute top-[74px] left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center gap-3 rounded-2xl bg-pink-950/90 text-white px-4 py-2 shadow-2xl border border-pink-400/50">
          <div className="flex items-center gap-2 text-xs font-bold">
            <NpcCanvasAvatar variant={pickNpcPortraitVariant(visitingFriend.ownerName)} size={28} />
            <span>
              Đang thăm vườn{' '}
              <strong className="text-pink-200">{visitingFriend.farmName}</strong> (Mã:{' '}
              {visitingFriend.inviteCode})
            </span>
          </div>
          <button
            type="button"
            onClick={() => likeFriendFarm(visitingFriend.id)}
            className="px-3 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-xs font-black cursor-pointer"
          >
            ❤️ Thả Tim ({farm.friendLikes[visitingFriend.id] ?? 0})
          </button>
          <button
            type="button"
            onClick={returnHomeFarm}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
          >
            🏠 Về nông trại của tôi
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="pointer-events-none absolute top-[122px] left-1/2 -translate-x-1/2 z-40 rounded-2xl bg-slate-900/95 text-white px-4 py-2 text-xs font-extrabold shadow-2xl border border-amber-300/40">
          {toastMsg}
        </div>
      )}

      {/* Build Mode Toolbar (Floating above Bottom Dock) */}
      {tool === 'build' && !visitingFriend && (
        <div className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 max-w-[95vw] rounded-2xl bg-slate-900/92 text-white p-2.5 shadow-2xl border border-emerald-400/40 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-[70vw]">
            {DECORATIONS_CATALOG.map((d) => (
              <button
                key={d.kind}
                type="button"
                onClick={() => {
                  setBuildKind(d.kind);
                  setBuildVariant(0);
                }}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  buildKind === d.kind
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {d.emoji} {d.name.split(' ')[0]} ({d.price}🪙)
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {getDecorationDef(buildKind).variants.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setBuildVariant(
                    (v) => (v + 1) % getDecorationDef(buildKind).variants.length,
                  )
                }
                className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold cursor-pointer"
              >
                🎨 Biến thể {buildVariant + 1}
              </button>
            )}
            <button
              type="button"
              onClick={() => setBuildRotation((r) => ((r + 1) % 4) as 0 | 1 | 2 | 3)}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
            >
              🔄 Xoay ({buildRotation * 90}°)
            </button>
            {undoDecStack.length > 0 && (
              <button
                type="button"
                onClick={undoLastDecoration}
                className="px-2.5 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                ↩️ Hoàn tác
              </button>
            )}
          </div>
        </div>
      )}

      {/* Selected Seed Selector Bar when using Seed Tool */}
      {tool === 'seed' && !visitingFriend && (
        <div className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 max-w-[95vw] rounded-2xl bg-slate-900/90 text-white px-3 py-2 shadow-xl flex items-center gap-1.5 overflow-x-auto">
          {CROPS_CATALOG.map((c) => {
            const count = farm.inventory[`seed_${c.id}`] ?? 0;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedSeedId(c.id)}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  selectedSeedId === c.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-200'
                }`}
              >
                {c.emoji} {c.name.split(' ')[0]} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Feed Inventory Selector Bar when using Feed Tool */}
      {tool === 'feed' && !visitingFriend && (
        <div className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 max-w-[95vw] rounded-2xl bg-slate-900/90 text-white px-3 py-2 shadow-xl flex items-center gap-1.5 overflow-x-auto">
          {FEEDS_CATALOG.map((f) => {
            const count = farm.inventory[f.id] ?? 0;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFeedId(f.id)}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  selectedFeedId === f.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-200'
                }`}
              >
                {f.emoji} {f.name.split(' ')[0]} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom Tool Dock */}
      {!visitingFriend && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[96vw]">
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-slate-900/88 p-1.5 shadow-2xl border border-white/15 overflow-x-auto">
            {(
              [
                {id: 'smart', emoji: '✨', label: 'Thông minh'},
                {id: 'hoe', emoji: '⛏️', label: 'Cuốc đất'},
                {id: 'water', emoji: '💧', label: 'Tưới nước'},
                {id: 'seed', emoji: '🌱', label: 'Gieo hạt'},
                {id: 'feed', emoji: '🌾', label: 'Cho ăn'},
                {id: 'fish', emoji: '🎣', label: 'Câu cá'},
                {id: 'build', emoji: '🛠️', label: 'Trang trí'},
              ] as Array<{id: PlayerToolMode; emoji: string; label: string}>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTool(item.id);
                  canvasRef.current?.focus({preventScroll: true});
                }}
                className={`shrink-0 min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                  tool === item.id
                    ? 'bg-amber-400 text-slate-950 shadow-md'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <span>{item.emoji}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActiveModal('inventory')}
              className="shrink-0 min-h-[44px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
            >
              🎒 Kho
            </button>
          </div>
        </div>
      )}

      {/* Touch / Mobile Controls (Left Virtual Joystick & Right Dynamic Context Button) */}
      {showTouchControls && (
        <>
          <div
            className="absolute bottom-20 left-4 z-30 w-28 h-28 rounded-full bg-slate-900/45 border-2 border-white/35 flex items-center justify-center touch-none"
            onPointerDown={(e) => {
              e.stopPropagation();
              joyActiveRef.current = true;
              joyPointerIdRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore if unsupported
              }
              handleJoystickMove(e.clientX, e.clientY, e.currentTarget);
            }}
            onPointerMove={(e) => {
              if (joyActiveRef.current && (joyPointerIdRef.current === null || joyPointerIdRef.current === e.pointerId)) {
                handleJoystickMove(e.clientX, e.clientY, e.currentTarget);
              }
            }}
            onPointerUp={(e) => {
              if (joyPointerIdRef.current === null || joyPointerIdRef.current === e.pointerId) {
                joyActiveRef.current = false;
                joyPointerIdRef.current = null;
                joyVecRef.current = {x: 0, y: 0};
                setJoyKnob({x: 0, y: 0, active: false});
              }
            }}
            onPointerCancel={() => {
              joyActiveRef.current = false;
              joyPointerIdRef.current = null;
              joyVecRef.current = {x: 0, y: 0};
              setJoyKnob({x: 0, y: 0, active: false});
            }}
          >
            <div
              style={{transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`}}
              className="w-12 h-12 rounded-full bg-white/90 shadow-lg border-2 border-emerald-500"
            />
          </div>

          <div className="absolute bottom-20 right-4 z-30 flex flex-col items-end gap-2">
            {tool === 'build' && !visitingFriend && (
              <button
                type="button"
                onClick={() =>
                  setBuildRotation((r) => ((r + 1) % 4) as 0 | 1 | 2 | 3)
                }
                className="min-w-[54px] min-h-[46px] px-3 rounded-2xl bg-sky-500 text-white font-black text-xs shadow-xl cursor-pointer"
              >
                🔄 Xoay
              </button>
            )}
            <button
              type="button"
              onClick={triggerContextAction}
              className="min-w-[92px] min-h-[64px] px-4 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-black text-sm shadow-2xl border-2 border-white flex flex-col items-center justify-center active:scale-95 transition cursor-pointer"
            >
              <span className="text-xl leading-none">{contextHint.emoji}</span>
              <span className="text-[11px] mt-1 leading-tight">{contextHint.label}</span>
            </button>
          </div>
        </>
      )}

      {/* PC Quick Prompt Badge near bottom-right when not touching */}
      {!showTouchControls && contextHint.kind !== 'none' && (
        <button
          type="button"
          onClick={triggerContextAction}
          className="absolute bottom-20 right-4 z-20 rounded-2xl bg-slate-900/88 hover:bg-slate-800 text-white px-4 py-2.5 shadow-xl border border-amber-300/40 flex items-center gap-2 text-xs font-extrabold cursor-pointer"
        >
          <span className="text-base">{contextHint.emoji}</span>
          <span>
            Nhấn <strong className="text-amber-300">Space / E</strong>: {contextHint.label}
          </span>
        </button>
      )}

      {/* FISHING MINI-GAME OVERLAY */}
      {fishingGame?.open && (
        <div className="absolute inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-slate-900 space-y-4 border-2 border-sky-300">
            <div className="text-center">
              <div className="text-3xl mb-1">🎣 Câu Cá Thư Giãn</div>
              <p className="text-xs font-semibold text-slate-500">
                Bấm <strong>Kéo Cần!</strong> hoặc phím <strong>Space</strong> khi phao chạy đúng vùng xanh lá!
              </p>
            </div>
            <div className="relative h-9 rounded-2xl bg-slate-200 overflow-hidden border-2 border-slate-300">
              <div
                style={{
                  left: `${fishingGame.sweetStart * 100}%`,
                  width: `${fishingGame.sweetWidth * 100}%`,
                }}
                className="absolute top-0 bottom-0 bg-emerald-400"
              />
              <div
                style={{left: `calc(${fishingGame.cursor * 100}% - 6px)`}}
                className="absolute top-0.5 bottom-0.5 w-3 rounded-full bg-rose-600 shadow-md border border-white"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resolveFishingCatch}
                className="flex-1 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-black text-sm shadow-lg cursor-pointer"
              >
                🎣 Kéo Cần Ngay!
              </button>
              <button
                type="button"
                onClick={() => setFishingGame(null)}
                className="px-4 py-3 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3-TAB SHOP MODAL */}
      {activeModal === 'shop' && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-3xl max-h-[88vh] rounded-3xl bg-white text-slate-900 shadow-2xl flex flex-col overflow-hidden border-2 border-emerald-200">
            <div className="px-5 py-4 bg-emerald-600 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <NpcCanvasAvatar variant={shopTab} size={46} />
                <div>
                  <h3 className="text-lg font-black">
                    {shopTab === 'seeds'
                      ? 'Cô Lan · Quầy Hạt & Con Giống'
                      : shopTab === 'feeds'
                        ? 'Chú Tám · Quầy Đồ Ăn Vật Nuôi'
                        : 'Bà Bảy · Quầy Thu Mua Nông Sản'}
                  </h3>
                  <p className="text-xs text-emerald-100 font-medium">
                    Số dư hiện tại: <strong className="text-amber-300">{farm.coins.toLocaleString()} Xu</strong> · Cấp {farm.level}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-black cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>

            <div className="flex gap-2 p-3 bg-slate-100 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setShopTab('seeds')}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black cursor-pointer ${
                  shopTab === 'seeds'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-white text-slate-700 hover:bg-slate-200'
                }`}
              >
                🌱 Hạt Giống & Con Giống
              </button>
              <button
                type="button"
                onClick={() => setShopTab('feeds')}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black cursor-pointer ${
                  shopTab === 'feeds'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-white text-slate-700 hover:bg-slate-200'
                }`}
              >
                🌾 Shop Đồ Ăn Vật Nuôi
              </button>
              <button
                type="button"
                onClick={() => setShopTab('sell')}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black cursor-pointer ${
                  shopTab === 'sell'
                    ? 'bg-pink-600 text-white shadow'
                    : 'bg-white text-slate-700 hover:bg-slate-200'
                }`}
              >
                🪙 Quầy Thu Mua ({sellableInventoryRows.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {shopTab === 'seeds' && (
                <>
                  <div>
                    <h4 className="text-sm font-black text-slate-800 mb-2.5">
                      🌿 Hạt Giống Cây Trồng ({CROPS_CATALOG.length} loại)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {CROPS_CATALOG.map((c) => {
                        const locked = farm.level < c.unlockLevel;
                        return (
                          <div
                            key={c.id}
                            className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                              locked ? 'bg-slate-50 border-slate-200 opacity-75' : 'bg-white border-emerald-200'
                            }`}
                          >
                            <div>
                              <div className="font-black text-sm text-slate-900">
                                {c.emoji} {c.name}
                                {c.multiHarvest && (
                                  <span className="ml-1.5 text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-bold">
                                    Hái nhiều lần
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Lớn {c.growSec}s · Bán {c.sellPrice}🪙 · Cần Cấp {c.unlockLevel}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => buySeed(c.id, 1)}
                              className="shrink-0 px-3 py-2 rounded-xl bg-emerald-600 disabled:bg-slate-300 text-white text-xs font-black cursor-pointer"
                            >
                              {locked ? `Cấp ${c.unlockLevel}` : `${c.seedPrice} Xu`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-black text-slate-800 mb-2.5">
                      🐔 Vật Nuôi Trên Cạn & 🐟 Con Giống Thủy Sản
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {LAND_ANIMALS_CATALOG.map((a) => {
                        const locked = farm.level < a.unlockLevel;
                        return (
                          <div
                            key={a.species}
                            className="rounded-2xl border border-amber-200 bg-amber-50/40 p-3 flex items-center justify-between gap-2"
                          >
                            <div>
                              <div className="font-black text-sm">
                                {a.emoji} {a.name}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Tạo {a.produceEmoji} ({a.produceSellPrice}🪙) · Cấp {a.unlockLevel}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => buyAnimal(a.species)}
                              className="px-3 py-2 rounded-xl bg-amber-500 disabled:bg-slate-300 text-slate-950 text-xs font-black cursor-pointer"
                            >
                              {locked ? `Cấp ${a.unlockLevel}` : `${a.buyPrice} Xu`}
                            </button>
                          </div>
                        );
                      })}

                      {AQUATIC_CATALOG.map((aq) => {
                        const locked = farm.level < aq.unlockLevel;
                        return (
                          <div
                            key={aq.species}
                            className="rounded-2xl border border-sky-200 bg-sky-50/50 p-3 flex items-center justify-between gap-2"
                          >
                            <div>
                              <div className="font-black text-sm">
                                {aq.emoji} Giống {aq.name}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Nuôi {aq.growSec}s · Bán {aq.sellPrice}🪙 · Cấp {aq.unlockLevel}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => buyAquaticFry(aq.species)}
                              className="px-3 py-2 rounded-xl bg-sky-600 disabled:bg-slate-300 text-white text-xs font-black cursor-pointer"
                            >
                              {locked ? `Cấp ${aq.unlockLevel}` : `${aq.fryPrice} Xu`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {shopTab === 'feeds' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FEEDS_CATALOG.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="text-base font-black">
                          {f.emoji} {f.name}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{f.desc}</p>
                        <p className="text-xs font-bold text-emerald-700 mt-1">
                          Đang có trong kho: {farm.inventory[f.id] ?? 0}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => buyFeed(f.id, 1)}
                          className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                        >
                          Mua 1 ({f.price}🪙)
                        </button>
                        <button
                          type="button"
                          onClick={() => buyFeed(f.id, 5)}
                          className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-xs cursor-pointer"
                        >
                          Mua 5 ({f.price * 5}🪙)
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {shopTab === 'sell' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-pink-50 border border-pink-200 p-3.5">
                    <div>
                      <div className="text-sm font-black text-pink-950">
                        Bán nhanh toàn bộ nông sản & thủy sản
                      </div>
                      <div className="text-xs text-pink-700">
                        Tổng giá trị đang có:{' '}
                        <strong>
                          {sellableInventoryRows
                            .reduce((s, r) => s + r.qty * r.meta.sellPrice, 0)
                            .toLocaleString()}{' '}
                          Xu
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={sellAllProduce}
                      className="px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-black text-xs shadow cursor-pointer"
                    >
                      🪙 Bán Tất Cả
                    </button>
                  </div>

                  {sellableInventoryRows.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 py-8 font-medium">
                      Kho nông sản đang trống. Hãy thu hoạch cây, trứng/sữa/lông hoặc cá cua tôm nhé!
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {sellableInventoryRows.map(({meta, qty}) => {
                        const chosen = Math.max(1, Math.min(qty, sellQuantities[meta.id] ?? qty));
                        return (
                          <div
                            key={meta.id}
                            className="rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div>
                              <div className="font-black text-sm">
                                {meta.emoji} {meta.name} × {qty}
                              </div>
                              <div className="text-xs text-slate-500">
                                Đơn giá: {meta.sellPrice} Xu · Tổng: {chosen * meta.sellPrice} Xu
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={1}
                                max={qty}
                                value={chosen}
                                onChange={(e) =>
                                  setSellQuantities((prev) => ({
                                    ...prev,
                                    [meta.id]: Number(e.target.value) || 1,
                                  }))
                                }
                                className="w-16 rounded-xl border border-slate-300 px-2 py-1.5 text-xs font-bold text-center"
                              />
                              <button
                                type="button"
                                onClick={() => sellSingleItem(meta.id, chosen)}
                                className="px-3.5 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-black cursor-pointer"
                              >
                                Bán +{chosen * meta.sellPrice}🪙
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* INVENTORY MODAL */}
      {activeModal === 'inventory' && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[84vh] rounded-3xl bg-white text-slate-900 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">🎒 Kho Đồ Nông Trại</h3>
                <p className="text-xs text-slate-300">
                  Sức chứa nông sản: {produceTotal}/{farm.inventoryCap}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-black cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.entries(farm.inventory)
                .filter(([, q]) => q > 0)
                .map(([id, qty]) => {
                  const sellMeta = SELLABLE_METAS[id];
                  const feedMeta = getFeedDef(id);
                  const cropSeed = id.startsWith('seed_')
                    ? getCropDef(id.replace('seed_', ''))
                    : undefined;
                  const title = sellMeta
                    ? `${sellMeta.emoji} ${sellMeta.name}`
                    : feedMeta
                      ? `${feedMeta.emoji} ${feedMeta.name}`
                      : cropSeed
                        ? `🌱 Hạt ${cropSeed.name}`
                        : id;
                  return (
                    <div
                      key={id}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between"
                    >
                      <div className="text-xs font-black text-slate-800">{title}</div>
                      <div className="text-lg font-black text-emerald-600 mt-1">× {qty}</div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* DAILY ORDERS MODAL */}
      {activeModal === 'orders' && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[84vh] rounded-3xl bg-white text-slate-900 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-amber-500 text-slate-950 flex items-center justify-between">
              <h3 className="text-base font-black">📋 Bảng Đơn Hàng Hàng Ngày</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 rounded-xl bg-black/15 text-xs font-black cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {farm.dailyOrders.map((ord) => {
                const canDeliver =
                  !ord.completed &&
                  ord.items.every((it) => (farm.inventory[it.itemId] ?? 0) >= it.qty);
                return (
                  <div
                    key={ord.id}
                    className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                      ord.completed ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="font-black text-sm flex items-center gap-2">
                        <NpcCanvasAvatar variant={pickNpcPortraitVariant(ord.customerName)} size={30} />
                        <span>{ord.customerName}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        {ord.items.map((it) => {
                          const meta = SELLABLE_METAS[it.itemId];
                          const own = farm.inventory[it.itemId] ?? 0;
                          return (
                            <span
                              key={it.itemId}
                              className={`text-xs font-bold px-2 py-1 rounded-lg ${
                                own >= it.qty
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {meta?.emoji} {meta?.name}: {own}/{it.qty}
                            </span>
                          );
                        })}
                      </div>
                      <div className="text-xs font-bold text-amber-700 mt-1.5">
                        Thưởng: +{ord.rewardCoins} Xu · +{ord.rewardXp} XP
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canDeliver}
                      onClick={() => completeOrder(ord.id)}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 disabled:bg-slate-200 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      {ord.completed ? '✅ Đã Giao' : canDeliver ? '📦 Giao Đơn' : 'Chưa đủ'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ALMANAC MODAL */}
      {activeModal === 'almanac' && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-3xl bg-white text-slate-900 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-indigo-600 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">📖 Sổ Tay Nông Trại (Almanac)</h3>
                <p className="text-xs text-indigo-100">
                  Sưu tầm đủ cây, vật nuôi, thủy sản & cá hiếm để nhận Huy Hiệu Độc Quyền!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 rounded-xl bg-white/20 text-xs font-black cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              <div>
                <h4 className="font-black text-sm mb-2">
                  🌱 Cây Trồng ({farm.almanac.crops.length}/{CROPS_CATALOG.length})
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CROPS_CATALOG.map((c) => {
                    const got = farm.almanac.crops.includes(c.id);
                    return (
                      <div
                        key={c.id}
                        className={`rounded-xl border p-2.5 text-center font-bold ${
                          got ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-100 border-slate-200 opacity-50'
                        }`}
                      >
                        <div className="text-xl">{got ? c.emoji : '❓'}</div>
                        <div className="mt-1">{got ? c.name : 'Chưa mở'}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="font-black text-sm mb-2">
                  🐾 Vật Nuôi & Thủy Sản ({farm.almanac.animals.length + farm.almanac.aquatic.length}/
                  {LAND_ANIMALS_CATALOG.length + AQUATIC_CATALOG.length})
                </h4>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {LAND_ANIMALS_CATALOG.map((a) => {
                    const got = farm.almanac.animals.includes(a.species);
                    return (
                      <div
                        key={a.species}
                        className={`rounded-xl border p-2 text-center font-bold ${
                          got ? 'bg-amber-50 border-amber-300' : 'bg-slate-100 opacity-50'
                        }`}
                      >
                        <div className="text-xl">{got ? a.emoji : '❓'}</div>
                        <div className="mt-1">{got ? a.name.split(' ')[0] : '???'}</div>
                      </div>
                    );
                  })}
                  {AQUATIC_CATALOG.map((aq) => {
                    const got = farm.almanac.aquatic.includes(aq.species);
                    return (
                      <div
                        key={aq.species}
                        className={`rounded-xl border p-2 text-center font-bold ${
                          got ? 'bg-sky-50 border-sky-300' : 'bg-slate-100 opacity-50'
                        }`}
                      >
                        <div className="text-xl">{got ? aq.emoji : '❓'}</div>
                        <div className="mt-1">{got ? aq.name.split(' ')[0] : '???'}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="font-black text-sm mb-2">
                  🎣 Báu Vật Câu Cá Hiếm ({farm.almanac.specialCatches.length}/
                  {SPECIAL_FISHING_CATCHES.length})
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {SPECIAL_FISHING_CATCHES.map((sp) => {
                    const got = farm.almanac.specialCatches.includes(sp.id);
                    return (
                      <div
                        key={sp.id}
                        className={`rounded-xl border p-2.5 text-center font-bold ${
                          got ? 'bg-yellow-50 border-yellow-300' : 'bg-slate-100 opacity-50'
                        }`}
                      >
                        <div className="text-xl">{got ? sp.emoji : '❓'}</div>
                        <div className="mt-1">{got ? sp.name : 'Câu cá tại ao'}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-black text-sm text-indigo-950">
                    🏆 {ALMANAC_EXCLUSIVE_REWARD.badgeTitle}
                  </div>
                  <div className="text-xs text-indigo-700">
                    Thưởng +{ALMANAC_EXCLUSIVE_REWARD.coins} Xu & Cây Hoa Anh Đào trang trí đặc biệt!
                  </div>
                </div>
                <button
                  type="button"
                  disabled={farm.almanac.badgeClaimed}
                  onClick={claimAlmanacBadge}
                  className="px-4 py-2 rounded-xl bg-indigo-600 disabled:bg-emerald-500 text-white font-black text-xs cursor-pointer"
                >
                  {farm.almanac.badgeClaimed ? '✅ Đã Nhận' : 'Nhận Thưởng'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FRIENDS VISIT MODAL */}
      {activeModal === 'friends' && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[85vh] rounded-3xl bg-white text-slate-900 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-sky-600 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">👥 Thăm Vườn Bạn Bè</h3>
                <p className="text-xs text-sky-100">
                  Mã nông trại của bạn: <strong>{farm.farmId}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 rounded-xl bg-white/20 text-xs font-black cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={friendSearchCode}
                  onChange={(e) => setFriendSearchCode(e.target.value)}
                  placeholder="Nhập mã mời bạn (VD: MOCHI-LINH88)"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() => {
                    const code = friendSearchCode.trim().toUpperCase();
                    const found = friends.find((f) => f.inviteCode === code);
                    if (!found) {
                      showToast('Không tìm thấy mã mời này! Thử MOCHI-LINH88 hoặc MOCHI-MINH99.');
                      return;
                    }
                    enterFriendFarm(found);
                  }}
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-black cursor-pointer"
                >
                  Tìm & Thăm
                </button>
              </div>

              {friends.map((fr) => (
                <div
                  key={fr.id}
                  className="rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-black text-sm flex items-center gap-2">
                      <NpcCanvasAvatar variant={pickNpcPortraitVariant(fr.ownerName)} size={34} />
                      <span>
                        {fr.farmName} ·{' '}
                        <span className="text-sky-600">Cấp {fr.level}</span>
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">{fr.bio}</div>
                    <div className="text-[11px] font-bold text-slate-400 mt-1">
                      Chủ vườn: {fr.ownerName} · Mã: {fr.inviteCode} · ❤️{' '}
                      {farm.friendLikes[fr.id] ?? 0}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => enterFriendFarm(fr)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    🏡 Ghé Thăm
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FARM UPGRADE MODAL */}
      {activeModal === 'upgrade' && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white text-slate-900 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-violet-600 text-white flex items-center justify-between">
              <h3 className="text-base font-black">⬆️ Nâng Cấp Nông Trại</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 rounded-xl bg-white/20 text-xs font-black cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4 space-y-1 text-xs">
                <div className="font-black text-sm text-violet-950">
                  Hiện tại: Cấp {farm.level}
                </div>
                <div>🌱 Diện tích đất: {farm.gridSize}×{farm.gridSize} ô</div>
                <div>🎒 Sức chứa kho: {farm.inventoryCap} nông sản</div>
                <div>🐟 Sức chứa mỗi ao: {farm.pondMaxCap} cá/cua/tôm</div>
              </div>

              {nextUpgradeTier ? (
                <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/50 p-4 space-y-3">
                  <div className="font-black text-sm text-slate-900">
                    Mở khóa Cấp {nextUpgradeTier.nextLevel}
                  </div>
                  <p className="text-xs text-slate-600">{nextUpgradeTier.unlockSummary}</p>
                  <div className="flex gap-3 text-xs font-black">
                    <span
                      className={
                        farm.xp >= nextUpgradeTier.requiredXp ? 'text-emerald-600' : 'text-rose-600'
                      }
                    >
                      ⭐ XP: {farm.xp}/{nextUpgradeTier.requiredXp}
                    </span>
                    <span
                      className={
                        farm.coins >= nextUpgradeTier.coinCost ? 'text-emerald-600' : 'text-rose-600'
                      }
                    >
                      🪙 Phí: {nextUpgradeTier.coinCost} Xu
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={upgradeFarmTier}
                    className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black text-xs cursor-pointer"
                  >
                    ⬆️ Nâng Cấp Ngay ({nextUpgradeTier.coinCost} Xu)
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center text-sm font-black text-emerald-700">
                  🎉 Nông trại của bạn đã đạt cấp tối đa!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS & RADIO MODAL */}
      {activeModal === 'settings' && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white text-slate-900 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-800 text-white flex items-center justify-between">
              <h3 className="text-base font-black">⚙️ Cài Đặt & Radio Lo-fi</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-black cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div>
                <div className="font-black text-slate-800 mb-2">📻 Nhạc Nền Radio & ASMR</div>
                <div className="space-y-1.5">
                  {RADIO_TRACK_NAMES.map((name, idx) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() =>
                        updateFarmState((prev) => ({
                          ...prev,
                          radioOn: true,
                          radioTrack: idx,
                        }))
                      }
                      className={`w-full text-left px-3 py-2 rounded-xl font-bold cursor-pointer ${
                        farm.radioOn && farm.radioTrack === idx
                          ? 'bg-pink-500 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      🎵 {name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-black text-slate-800 mb-2">
                  📱 Điều Khiển Cảm Ứng (Joystick & Nút Ngữ Cảnh)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {id: 'auto', label: 'Tự động'},
                      {id: 'on', label: 'Luôn bật'},
                      {id: 'off', label: 'Tắt'},
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateFarmState((prev) => ({...prev, touchMode: opt.id}))
                      }
                      className={`py-2 rounded-xl font-black cursor-pointer ${
                        farm.touchMode === opt.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                {!confirmResetOpen ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(true)}
                    className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-black cursor-pointer"
                  >
                    🗑️ Tạo Lại Nông Trại Mới
                  </button>
                ) : (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 space-y-2">
                    <p className="font-bold text-rose-700">
                      Xác nhận đặt lại nông trại về ban đầu?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const fresh = createStarterFarmState('');
                          saveCozyFarmState(fresh);
                          setFarm(fresh);
                          setConfirmResetOpen(false);
                          setActiveModal(null);
                        }}
                        className="flex-1 py-2 rounded-xl bg-rose-600 text-white font-black cursor-pointer"
                      >
                        Đồng ý đặt lại
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetOpen(false)}
                        className="flex-1 py-2 rounded-xl bg-slate-200 text-slate-700 font-bold cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
