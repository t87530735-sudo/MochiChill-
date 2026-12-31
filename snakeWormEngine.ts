import type {
  ArenaHazardZone,
  ArenaMapChoice,
  ArenaMapId,
  ArenaObstacle,
  ArenaPowerUp,
  ArenaPowerUpKind,
  ArenaProjectile,
  RoomSlot,
  SnakeArenaFood,
  SnakeArenaPlayer,
  SnakeArenaState,
} from './src/types/hub.ts';
import {getShopSkinById, resolveArenaMapId} from './src/data/shopItems.ts';

export const SNAKE_MATCH_SEC = 90;
const BASE_SPEED = 148;
const BOOST_SPEED = 242;
const GOLDEN_MULT = 1.24;
const TURN_RATE = 5.4;
const SEG_SPACING = 8;
const MIN_SEGMENTS = 14;
const ARROW_SPEED = 460;
const MAX_POWER_UPS = 4;

export const SNAKE_SLOT_PALETTE: Array<{color: string; accent: string}> = [
  {color: '#E11D48', accent: '#FDA4AF'},
  {color: '#0EA5E9', accent: '#BAE6FD'},
  {color: '#10B981', accent: '#A7F3D0'},
  {color: '#F59E0B', accent: '#FDE68A'},
  {color: '#8B5CF6', accent: '#DDD6FE'},
  {color: '#EC4899', accent: '#FBCFE8'},
  {color: '#14B8A6', accent: '#99F6E4'},
  {color: '#F97316', accent: '#FED7AA'},
  {color: '#6366F1', accent: '#C7D2FE'},
  {color: '#84CC16', accent: '#D9F99D'},
];

const FOOD_COLORS = ['#FDE047', '#FB7185', '#34D399', '#38BDF8', '#C084FC', '#FDBA74'];
const POWER_UP_KINDS: ArenaPowerUpKind[] = ['shield', 'golden-apple', 'bow'];

function buildSnakeObstacles(mapId: ArenaMapId, W: number, H: number): ArenaObstacle[] {
  const cx = W / 2;
  const cy = H / 2;
  switch (mapId) {
    case 'volcano':
      return [
        {x: cx, y: cy, r: 44},
        {x: W * 0.25, y: H * 0.3, r: 28},
        {x: W * 0.75, y: H * 0.7, r: 28},
      ];
    case 'ice':
      return [
        {x: cx - 170, y: cy, r: 30},
        {x: cx + 170, y: cy, r: 30},
        {x: cx, y: cy - 140, r: 26},
        {x: cx, y: cy + 140, r: 26},
      ];
    case 'neon':
      return [
        {x: W * 0.22, y: cy, r: 28},
        {x: W * 0.78, y: cy, r: 28},
        {x: cx, y: H * 0.22, r: 28},
        {x: cx, y: H * 0.78, r: 28},
      ];
    case 'sakura':
      return [
        {x: cx, y: cy, r: 34},
        {x: W * 0.73, y: H * 0.28, r: 24},
        {x: W * 0.27, y: H * 0.72, r: 24},
      ];
    case 'swamp':
      return [
        {x: cx - 120, y: cy - 85, r: 26},
        {x: cx + 120, y: cy + 85, r: 26},
      ];
    default:
      return [];
  }
}

function buildSnakeHazards(mapId: ArenaMapId, W: number, H: number): ArenaHazardZone[] {
  const cx = W / 2;
  const cy = H / 2;
  switch (mapId) {
    case 'volcano':
      return [
        {x: cx, y: cy, r: 92, kind: 'lava'},
        {x: W * 0.25, y: H * 0.3, r: 72, kind: 'lava'},
        {x: W * 0.75, y: H * 0.7, r: 72, kind: 'lava'},
        {x: W * 0.74, y: H * 0.26, r: 58, kind: 'lava'},
        {x: W * 0.26, y: H * 0.74, r: 58, kind: 'lava'},
      ];
    case 'swamp':
      return [
        {x: cx, y: cy, r: 96, kind: 'mud'},
        {x: W * 0.22, y: cy, r: 76, kind: 'mud'},
        {x: W * 0.78, y: cy, r: 76, kind: 'mud'},
        {x: cx, y: H * 0.2, r: 64, kind: 'mud'},
        {x: cx, y: H * 0.8, r: 64, kind: 'mud'},
      ];
    default:
      return [];
  }
}

function getSnakeMaxFood(mapId: ArenaMapId, playerCount: number): number {
  const base = playerCount >= 7 ? 78 : 58;
  return mapId === 'sakura' ? Math.round(base * 0.52) : base;
}

function getSnakeXpMult(mapId: ArenaMapId): number {
  return mapId === 'sakura' ? 0.65 : 1;
}

function getSnakeVisionRadius(mapId: ArenaMapId): number | undefined {
  return mapId === 'neon' ? 215 : undefined;
}

export interface InternalSnakeArenaState extends SnakeArenaState {
  mapId: ArenaMapId;
  obstacles: ArenaObstacle[];
  hazardZones: ArenaHazardZone[];
  visionRadius?: number;
  xpMult: number;
  powerUps: ArenaPowerUp[];
  projectiles: ArenaProjectile[];
  nextPowerUpId: number;
  nextProjectileId: number;
  powerUpTimer: number;
  targetAngles: Record<number, number>;
  boostInputs: Record<number, boolean>;
  shootCooldowns: Record<number, number>;
  burnTicks: Record<number, number>;
  vel: Record<number, {vx: number; vy: number}>;
  xpRemainder: Record<number, number>;
  adminSpeedMult?: Record<number, number>;
  nextFoodId: number;
  timeRemaining: number;
  elapsedSec: number;
  botTurnTimers: Record<number, number>;
}

function isInsideObstacle(obstacles: ArenaObstacle[], x: number, y: number, pad = 0): boolean {
  for (const ob of obstacles) {
    const dx = x - ob.x;
    const dy = y - ob.y;
    const rr = ob.r + pad;
    if (dx * dx + dy * dy <= rr * rr) return true;
  }
  return false;
}

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeFoodItem(
  arenaW: number,
  arenaH: number,
  id: number,
  obstacles: ArenaObstacle[],
  x?: number,
  y?: number,
  value = 1,
  color?: string,
): SnakeArenaFood {
  const margin = 38;
  let fx = typeof x === 'number' ? x : margin + Math.random() * (arenaW - margin * 2);
  let fy = typeof y === 'number' ? y : margin + Math.random() * (arenaH - margin * 2);
  if (typeof x !== 'number') {
    for (let t = 0; t < 15; t++) {
      if (!isInsideObstacle(obstacles, fx, fy, 20)) break;
      fx = margin + Math.random() * (arenaW - margin * 2);
      fy = margin + Math.random() * (arenaH - margin * 2);
    }
  }
  return {
    id,
    x: Math.round(fx),
    y: Math.round(fy),
    r: value > 1 ? 8 : 5 + (id % 2),
    color: color || FOOD_COLORS[id % FOOD_COLORS.length],
    value,
  };
}

function spawnPowerUp(state: InternalSnakeArenaState): void {
  if (state.powerUps.length >= MAX_POWER_UPS) return;
  for (let tries = 0; tries < 25; tries++) {
    const x = 65 + Math.random() * (state.arenaW - 130);
    const y = 65 + Math.random() * (state.arenaH - 130);
    if (isInsideObstacle(state.obstacles, x, y, 36)) continue;
    const kind = POWER_UP_KINDS[Math.floor(Math.random() * POWER_UP_KINDS.length)];
    state.powerUps.push({
      id: state.nextPowerUpId++,
      kind,
      x: Math.round(x),
      y: Math.round(y),
    });
    const label =
      kind === 'shield' ? 'Khiên bảo vệ' : kind === 'golden-apple' ? 'Táo Vàng Enchant' : 'Cung thần';
    state.lastEvent = `Vật phẩm ${label} vừa xuất hiện!`;
    return;
  }
}

function normAngleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function createInitialSnakeArena(
  activeSlots: RoomSlot[],
  getNick: (s: RoomSlot) => string,
  options?: {
    mapChoice?: ArenaMapChoice;
    getCosmetics?: (s: RoomSlot) => {skinId?: string; effectId?: string};
  },
): InternalSnakeArenaState {
  const count = Math.max(2, activeSlots.length);
  const arenaW = count >= 7 ? 1220 : 1000;
  const arenaH = count >= 7 ? 780 : 640;
  const mapId = resolveArenaMapId(options?.mapChoice);
  const maxFood = getSnakeMaxFood(mapId, count);
  const obstacles = buildSnakeObstacles(mapId, arenaW, arenaH);
  const hazardZones = buildSnakeHazards(mapId, arenaW, arenaH);
  const visionRadius = getSnakeVisionRadius(mapId);
  const xpMult = getSnakeXpMult(mapId);
  const cx = arenaW / 2;
  const cy = arenaH / 2;
  const rx = arenaW * 0.36;
  const ry = arenaH * 0.36;

  const players: Record<number, SnakeArenaPlayer> = {};
  const targetAngles: Record<number, number> = {};
  const boostInputs: Record<number, boolean> = {};
  const botTurnTimers: Record<number, number> = {};
  const shootCooldowns: Record<number, number> = {};
  const burnTicks: Record<number, number> = {};
  const vel: Record<number, {vx: number; vy: number}> = {};
  const xpRemainder: Record<number, number> = {};

  // Truly random spawn positions with safe spacing
  const shuffledSlots = shuffleArray(activeSlots);
  const phaseOffset = Math.random() * Math.PI * 2;

  shuffledSlots.forEach((slot, idx) => {
    const theta = phaseOffset + (idx / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    const scale = 0.88 + Math.random() * 0.14;
    let sx = Math.max(70, Math.min(arenaW - 70, cx + Math.cos(theta) * rx * scale));
    let sy = Math.max(70, Math.min(arenaH - 70, cy + Math.sin(theta) * ry * scale));
    if (isInsideObstacle(obstacles, sx, sy, 52)) {
      sx = cx + Math.cos(theta) * rx * 0.72;
      sy = cy + Math.sin(theta) * ry * 0.72;
    }
    const angle = Math.atan2(cy - sy, cx - sx);

    const cos = options?.getCosmetics?.(slot);
    const shopSkin = getShopSkinById(cos?.skinId);
    const pal = shopSkin
      ? {color: shopSkin.color, accent: shopSkin.accent}
      : SNAKE_SLOT_PALETTE[slot % SNAKE_SLOT_PALETTE.length];

    const segments: Array<[number, number]> = [];
    for (let i = 0; i < 16; i++) {
      segments.push([
        Math.round((sx - Math.cos(angle) * i * SEG_SPACING) * 10) / 10,
        Math.round((sy - Math.sin(angle) * i * SEG_SPACING) * 10) / 10,
      ]);
    }
    players[slot] = {
      slot,
      nickname: getNick(slot),
      color: pal.color,
      accent: pal.accent,
      skinId: cos?.skinId || 'default',
      effectId: cos?.effectId || 'none',
      alive: true,
      score: 0,
      length: segments.length,
      boosting: false,
      angle,
      buffs: {
        shieldSec: 0,
        goldenSec: 0,
        arrows: 0,
        burnSec: 0,
        slowSec: 0,
        slipping: mapId === 'ice',
      },
      segments,
    };
    targetAngles[slot] = angle;
    boostInputs[slot] = false;
    botTurnTimers[slot] = 0;
    shootCooldowns[slot] = 0;
    burnTicks[slot] = 0;
    vel[slot] = {vx: Math.cos(angle) * BASE_SPEED, vy: Math.sin(angle) * BASE_SPEED};
    xpRemainder[slot] = 0;
  });

  const food: SnakeArenaFood[] = [];
  let nextFoodId = 1;
  for (let i = 0; i < maxFood; i++) {
    food.push(makeFoodItem(arenaW, arenaH, nextFoodId++, obstacles));
  }

  return {
    activeSlots: [...activeSlots],
    arenaW,
    arenaH,
    mapId,
    obstacles,
    hazardZones,
    visionRadius,
    xpMult,
    powerUps: [],
    projectiles: [],
    nextPowerUpId: 1,
    nextProjectileId: 1,
    powerUpTimer: 8 + Math.random() * 2,
    remainingSec: SNAKE_MATCH_SEC,
    players,
    food,
    lastEvent:
      mapId === 'volcano'
        ? 'Map Dung Nham: Tránh vũng dung nham gây cháy!'
        : mapId === 'ice'
          ? 'Map Băng Tuyết: Mặt băng trơn gây trượt quán tính!'
          : mapId === 'neon'
            ? 'Map Neon Đêm: Tầm nhìn hẹp — chỉ thấy quanh người!'
            : mapId === 'sakura'
              ? 'Map Anh Đào: Ít hạt thức ăn & giảm 35% kinh nghiệm!'
              : mapId === 'swamp'
                ? 'Map Đầm Lầy: Bãi bùn độc làm chậm tốc độ!'
                : `Trận chiến ${count} đấu thủ bắt đầu!`,
    targetAngles,
    boostInputs,
    shootCooldowns,
    burnTicks,
    vel,
    xpRemainder,
    nextFoodId,
    timeRemaining: SNAKE_MATCH_SEC,
    elapsedSec: 0,
    botTurnTimers,
  };
}

export function setSnakeArenaInput(
  state: InternalSnakeArenaState,
  slot: RoomSlot,
  angle: number,
  boosting: boolean,
): void {
  if (!state.players[slot] || !Number.isFinite(angle)) return;
  state.targetAngles[slot] = angle;
  state.boostInputs[slot] = Boolean(boosting);
}

export function fireSnakeArrow(state: InternalSnakeArenaState, slot: RoomSlot): boolean {
  const p = state.players[slot];
  if (!p || !p.alive || !p.buffs || p.buffs.arrows <= 0 || p.segments.length === 0) return false;
  if ((state.shootCooldowns[slot] ?? 0) > 0) return false;
  p.buffs.arrows -= 1;
  state.shootCooldowns[slot] = 0.35;
  const [hx, hy] = p.segments[0];
  state.projectiles.push({
    id: state.nextProjectileId++,
    ownerSlot: slot,
    x: hx + Math.cos(p.angle) * 20,
    y: hy + Math.sin(p.angle) * 20,
    angle: p.angle,
    color: p.color,
  });
  state.lastEvent = `${p.nickname} bắn mũi tên thần!`;
  return true;
}

export function updateSnakeBotInputs(
  state: InternalSnakeArenaState,
  botSlots: RoomSlot[],
  dt: number,
): void {
  for (const slot of botSlots) {
    const p = state.players[slot];
    if (!p || !p.alive || p.segments.length === 0) continue;
    const [hx, hy] = p.segments[0];

    // Shoot bow when lined up with enemy
    if (p.buffs && p.buffs.arrows > 0 && (state.shootCooldowns[slot] ?? 0) <= 0) {
      for (const os of state.activeSlots) {
        if (os === slot) continue;
        const other = state.players[os];
        if (!other || !other.alive || !other.segments[0]) continue;
        const [ox, oy] = other.segments[0];
        if (Math.hypot(ox - hx, oy - hy) < 320) {
          const aim = Math.atan2(oy - hy, ox - hx);
          if (Math.abs(normAngleDiff(p.angle, aim)) < 0.28) {
            fireSnakeArrow(state, slot);
            break;
          }
        }
      }
    }

    state.botTurnTimers[slot] = (state.botTurnTimers[slot] ?? 0) - dt;
    if (state.botTurnTimers[slot] > 0) continue;
    state.botTurnTimers[slot] = 0.14 + Math.random() * 0.12;

    let desiredAngle = p.angle;
    let boost = false;

    const margin = 95;
    if (hx < margin || hx > state.arenaW - margin || hy < margin || hy > state.arenaH - margin) {
      desiredAngle = Math.atan2(state.arenaH / 2 - hy, state.arenaW / 2 - hx);
    } else {
      // Prioritize nearby power-up
      const nearPow = state.powerUps.find((pw) => Math.hypot(pw.x - hx, pw.y - hy) < 230);
      if (nearPow) {
        desiredAngle = Math.atan2(nearPow.y - hy, nearPow.x - hx);
        boost = p.length > 18;
      } else {
        let bestScore = Infinity;
        let bestFood: SnakeArenaFood | null = null;
        for (const f of state.food) {
          const d = Math.hypot(f.x - hx, f.y - hy);
          const weighted = d / (f.value > 1 ? 1.85 : 1);
          if (weighted < bestScore) {
            bestScore = weighted;
            bestFood = f;
          }
        }
        if (bestFood) {
          desiredAngle = Math.atan2(bestFood.y - hy, bestFood.x - hx);
          if (bestFood.value > 1 && bestScore < 130 && p.length > 22) boost = true;
        }
      }
    }

    const lookX = hx + Math.cos(desiredAngle) * 62;
    const lookY = hy + Math.sin(desiredAngle) * 62;

    // Dodge obstacles
    for (const ob of state.obstacles) {
      if (Math.hypot(lookX - ob.x, lookY - ob.y) < ob.r + 34) {
        desiredAngle = Math.atan2(hy - ob.y, hx - ob.x) + 0.35;
        boost = false;
        break;
      }
    }

    // Dodge nearby enemy body segments
    for (const os of state.activeSlots) {
      if (os === slot) continue;
      const other = state.players[os];
      if (!other || !other.alive) continue;
      for (let k = 0; k < other.segments.length; k += 2) {
        const [ox, oy] = other.segments[k];
        if ((lookX - ox) ** 2 + (lookY - oy) ** 2 < 46 * 46) {
          const away = Math.atan2(hy - oy, hx - ox);
          desiredAngle = away + (Math.random() - 0.5) * 0.4;
          boost = false;
          break;
        }
      }
    }

    state.targetAngles[slot] = desiredAngle;
    state.boostInputs[slot] = boost;
  }
}

export function toPublicSnakeArenaState(state: InternalSnakeArenaState): SnakeArenaState {
  const players: Record<number, SnakeArenaPlayer> = {};
  for (const s of state.activeSlots) {
    const p = state.players[s];
    if (!p) continue;
    players[s] = {
      ...p,
      buffs: p.buffs
        ? {
            shieldSec: Math.round(p.buffs.shieldSec * 10) / 10,
            goldenSec: Math.round(p.buffs.goldenSec * 10) / 10,
            arrows: p.buffs.arrows,
            burnSec: Math.round((p.buffs.burnSec ?? 0) * 10) / 10,
            slowSec: Math.round((p.buffs.slowSec ?? 0) * 10) / 10,
            slipping: Boolean(p.buffs.slipping),
          }
        : undefined,
      segments: p.segments.map(([x, y]) => [Math.round(x), Math.round(y)] as [number, number]),
    };
  }
  return {
    activeSlots: [...state.activeSlots],
    arenaW: state.arenaW,
    arenaH: state.arenaH,
    mapId: state.mapId,
    obstacles: state.obstacles,
    hazardZones: state.hazardZones,
    visionRadius: state.visionRadius,
    xpMult: state.xpMult,
    powerUps: state.powerUps,
    projectiles: state.projectiles.map((pr) => ({
      ...pr,
      x: Math.round(pr.x),
      y: Math.round(pr.y),
    })),
    remainingSec: Math.max(0, Math.ceil(state.timeRemaining)),
    players,
    food: state.food,
    lastEvent: state.lastEvent,
  };
}

function dropWormFood(state: InternalSnakeArenaState, p: SnakeArenaPlayer): void {
  for (let i = 0; i < p.segments.length; i += 2) {
    const [sx, sy] = p.segments[i];
    if (state.food.length < 180) {
      state.food.push(
        makeFoodItem(
          state.arenaW,
          state.arenaH,
          state.nextFoodId++,
          state.obstacles,
          Math.max(24, Math.min(state.arenaW - 24, sx + (Math.random() - 0.5) * 14)),
          Math.max(24, Math.min(state.arenaH - 24, sy + (Math.random() - 0.5) * 14)),
          2,
          p.accent,
        ),
      );
    }
  }
}

export function stepSnakeArena(
  state: InternalSnakeArenaState,
  dt: number,
): {finished: boolean; winner: RoomSlot | 'draw' | null; reason?: string} {
  state.elapsedSec += dt;
  state.timeRemaining = Math.max(0, state.timeRemaining - dt);
  const maxFood = getSnakeMaxFood(state.mapId, state.activeSlots.length);
  const isIceMap = state.mapId === 'ice';

  // Power-up spawn timer (every 8–10 seconds)
  state.powerUpTimer -= dt;
  if (state.powerUpTimer <= 0) {
    spawnPowerUp(state);
    state.powerUpTimer = 8 + Math.random() * 2;
  }

  for (const slot of state.activeSlots) {
    const p = state.players[slot];
    if (!p || !p.alive) continue;

    if (!p.buffs) {
      p.buffs = {shieldSec: 0, goldenSec: 0, arrows: 0, burnSec: 0, slowSec: 0, slipping: isIceMap};
    }
    p.buffs.slipping = isIceMap;
    if (p.buffs.shieldSec > 0) {
      p.buffs.shieldSec = Math.max(0, p.buffs.shieldSec - dt);
      // Shield extinguishes burn and clears mud slow!
      p.buffs.burnSec = 0;
      p.buffs.slowSec = 0;
    }
    if (p.buffs.goldenSec > 0) p.buffs.goldenSec = Math.max(0, p.buffs.goldenSec - dt);
    if ((p.buffs.burnSec ?? 0) > 0) p.buffs.burnSec = Math.max(0, (p.buffs.burnSec ?? 0) - dt);
    if ((p.buffs.slowSec ?? 0) > 0) p.buffs.slowSec = Math.max(0, (p.buffs.slowSec ?? 0) - dt);
    if ((state.shootCooldowns[slot] ?? 0) > 0) {
      state.shootCooldowns[slot] = Math.max(0, state.shootCooldowns[slot] - dt);
    }

    const target = state.targetAngles[slot] ?? p.angle;
    const diff = normAngleDiff(p.angle, target);
    // Ice map: lower turn authority for genuine slippery feel
    const effectiveTurnRate = isIceMap ? TURN_RATE * 0.42 : TURN_RATE;
    const maxTurn = effectiveTurnRate * dt;
    p.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));

    const wantBoost = Boolean(state.boostInputs[slot]) && p.segments.length > MIN_SEGMENTS;
    p.boosting = wantBoost;
    const burnMult = (p.buffs.burnSec ?? 0) > 0 ? 0.92 : 1;
    const slowMult = (p.buffs.slowSec ?? 0) > 0 ? 0.62 : 1;
    const iceMult = isIceMap ? 1.1 : 1;
    const adminMult = state.adminSpeedMult?.[slot] ?? 1;
    const spd =
      (wantBoost ? BOOST_SPEED : BASE_SPEED) *
      (p.buffs.goldenSec > 0 ? GOLDEN_MULT : 1) *
      burnMult *
      slowMult *
      iceMult *
      adminMult;

    const [hx, hy] = p.segments[0];
    let nx: number;
    let ny: number;
    if (isIceMap) {
      // Momentum drift blending on ice
      const prevVel = state.vel[slot] ?? {vx: Math.cos(p.angle) * spd, vy: Math.sin(p.angle) * spd};
      const goalVx = Math.cos(p.angle) * spd;
      const goalVy = Math.sin(p.angle) * spd;
      const grip = Math.min(1, dt * 3.1);
      prevVel.vx += (goalVx - prevVel.vx) * grip;
      prevVel.vy += (goalVy - prevVel.vy) * grip;
      state.vel[slot] = prevVel;
      nx = hx + prevVel.vx * dt;
      ny = hy + prevVel.vy * dt;
    } else {
      nx = hx + Math.cos(p.angle) * spd * dt;
      ny = hy + Math.sin(p.angle) * spd * dt;
    }

    // Check environmental hazard zones (lava burn / swamp slow)
    if (p.buffs.shieldSec <= 0) {
      for (const hz of state.hazardZones) {
        const d2 = (nx - hz.x) ** 2 + (ny - hz.y) ** 2;
        if (d2 <= hz.r * hz.r) {
          if (hz.kind === 'lava') {
            if ((p.buffs.burnSec ?? 0) <= 0.1) {
              state.lastEvent = `🔥 ${p.nickname} dẫm trúng dung nham — đang bị cháy!`;
            }
            p.buffs.burnSec = 3.2;
          } else if (hz.kind === 'mud') {
            if ((p.buffs.slowSec ?? 0) <= 0.1) {
              state.lastEvent = `☠️ ${p.nickname} sa vào bùn độc — bị làm chậm!`;
            }
            p.buffs.slowSec = 1.6;
          }
        }
      }
    }

    // Apply burn tick damage (shrinks length & drains score)
    if ((p.buffs.burnSec ?? 0) > 0) {
      state.burnTicks[slot] = (state.burnTicks[slot] ?? 0) + dt;
      if (state.burnTicks[slot] >= 0.75) {
        state.burnTicks[slot] = 0;
        p.score = Math.max(0, p.score - 8);
        if (p.length > MIN_SEGMENTS) {
          p.length -= 1;
        }
      }
    } else {
      state.burnTicks[slot] = 0;
    }

    // Wall collision (shield bounces once!)
    if (nx < 16 || nx > state.arenaW - 16 || ny < 16 || ny > state.arenaH - 16) {
      if (p.buffs.shieldSec > 0) {
        p.buffs.shieldSec = 0;
        nx = Math.max(24, Math.min(state.arenaW - 24, hx));
        ny = Math.max(24, Math.min(state.arenaH - 24, hy));
        p.angle = Math.atan2(state.arenaH / 2 - ny, state.arenaW / 2 - nx);
        state.targetAngles[slot] = p.angle;
        state.lastEvent = `${p.nickname} dùng Khiên bật khỏi tường!`;
      } else {
        p.alive = false;
        dropWormFood(state, p);
        state.lastEvent = `${p.nickname} đã va vào tường đấu trường!`;
        continue;
      }
    }

    // Obstacle collision
    const hitOb = state.obstacles.find((ob) => Math.hypot(nx - ob.x, ny - ob.y) < ob.r + 10);
    if (hitOb) {
      if (p.buffs.shieldSec > 0) {
        p.buffs.shieldSec = 0;
        p.angle = Math.atan2(hy - hitOb.y, hx - hitOb.x);
        state.targetAngles[slot] = p.angle;
        nx = hitOb.x + Math.cos(p.angle) * (hitOb.r + 20);
        ny = hitOb.y + Math.sin(p.angle) * (hitOb.r + 20);
        state.lastEvent = `${p.nickname} dùng Khiên thoát va chạm đá!`;
      } else {
        p.alive = false;
        dropWormFood(state, p);
        state.lastEvent = `${p.nickname} đã đâm vào chướng ngại vật!`;
        continue;
      }
    }

    p.segments.unshift([nx, ny]);
    while (p.segments.length > p.length) {
      p.segments.pop();
    }

    if (wantBoost && Math.random() < dt * 3.8 && p.length > MIN_SEGMENTS) {
      const tail = p.segments[p.segments.length - 1];
      p.length -= 1;
      if (tail && state.food.length < 180) {
        state.food.push(makeFoodItem(state.arenaW, state.arenaH, state.nextFoodId++, state.obstacles, tail[0], tail[1], 1, p.accent));
      }
    }

    // Eat food (reduced XP on Sakura map)
    for (let i = state.food.length - 1; i >= 0; i--) {
      const f = state.food[i];
      const dx = nx - f.x;
      const dy = ny - f.y;
      if (dx * dx + dy * dy <= (14 + f.r) ** 2) {
        p.score += Math.max(1, Math.round(f.value * 10 * state.xpMult));
        if (state.xpMult < 1 && f.value === 1) {
          state.xpRemainder[slot] = (state.xpRemainder[slot] ?? 0) + state.xpMult;
          if (state.xpRemainder[slot] >= 1) {
            state.xpRemainder[slot] -= 1;
            p.length = Math.min(95, p.length + 1);
          }
        } else {
          p.length = Math.min(95, p.length + (f.value > 1 ? 2 : 1));
        }
        state.food.splice(i, 1);
      }
    }

    // Pickup power-ups
    for (let i = state.powerUps.length - 1; i >= 0; i--) {
      const pw = state.powerUps[i];
      if (Math.hypot(nx - pw.x, ny - pw.y) < 28) {
        if (pw.kind === 'shield') {
          p.buffs.shieldSec = 7.0;
          state.lastEvent = `${p.nickname} nhặt Khiên bảo vệ (7s)!`;
        } else if (pw.kind === 'golden-apple') {
          p.score += 120;
          p.length = Math.min(95, p.length + 6);
          p.buffs.goldenSec = 6.0;
          p.buffs.shieldSec = Math.max(p.buffs.shieldSec, 3.5);
          state.lastEvent = `${p.nickname} ăn Táo Vàng Enchant (+120đ, +6 đốt, tăng tốc)!`;
        } else if (pw.kind === 'bow') {
          p.buffs.arrows = Math.min(5, p.buffs.arrows + 3);
          state.lastEvent = `${p.nickname} nhặt Cung thần (+3 mũi tên)!`;
        }
        state.powerUps.splice(i, 1);
      }
    }
  }

  // Update projectiles (bow arrows)
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.x += Math.cos(pr.angle) * ARROW_SPEED * dt;
    pr.y += Math.sin(pr.angle) * ARROW_SPEED * dt;

    if (
      pr.x < 0 ||
      pr.x > state.arenaW ||
      pr.y < 0 ||
      pr.y > state.arenaH ||
      isInsideObstacle(state.obstacles, pr.x, pr.y, 4)
    ) {
      state.projectiles.splice(i, 1);
      continue;
    }

    const shooter = state.players[pr.ownerSlot];
    let hit = false;
    for (const s of state.activeSlots) {
      if (s === pr.ownerSlot) continue;
      const target = state.players[s];
      if (!target || !target.alive) continue;
      const hitSeg = target.segments.some(([sx, sy]) => (pr.x - sx) ** 2 + (pr.y - sy) ** 2 < 18 * 18);
      if (hitSeg) {
        hit = true;
        if (target.buffs && target.buffs.shieldSec > 0) {
          target.buffs.shieldSec = 0;
          state.lastEvent = `Mũi tên của ${shooter?.nickname || 'Đối thủ'} làm vỡ Khiên ${target.nickname}!`;
        } else {
          target.alive = false;
          dropWormFood(state, target);
          if (shooter) shooter.score += 100;
          state.lastEvent = `${shooter?.nickname || 'Đối thủ'} hạ gục ${target.nickname} bằng Cung thần (+100đ)!`;
        }
        break;
      }
    }
    if (hit) state.projectiles.splice(i, 1);
  }

  while (state.food.length < maxFood) {
    state.food.push(makeFoodItem(state.arenaW, state.arenaH, state.nextFoodId++, state.obstacles));
  }

  if (state.elapsedSec > 1.2) {
    const killedSlots = new Set<RoomSlot>();
    for (const sA of state.activeSlots) {
      const a = state.players[sA];
      if (!a || !a.alive) continue;
      const [hx, hy] = a.segments[0];
      for (const sB of state.activeSlots) {
        if (sA === sB) continue;
        const b = state.players[sB];
        if (!b || !b.alive) continue;
        for (let k = 1; k < b.segments.length; k++) {
          const [bx, by] = b.segments[k];
          if ((hx - bx) ** 2 + (hy - by) ** 2 < 15 * 15) {
            if (a.buffs && a.buffs.shieldSec > 0) {
              a.buffs.shieldSec = 0;
              a.angle = Math.atan2(hy - by, hx - bx);
              state.targetAngles[sA] = a.angle;
              state.lastEvent = `${a.nickname} dùng Khiên thoát chết trước ${b.nickname}!`;
            } else {
              killedSlots.add(sA);
              b.score += 50;
              state.lastEvent = `${a.nickname} đã đâm vào thân của ${b.nickname}!`;
            }
            break;
          }
        }
        if (killedSlots.has(sA)) break;
      }
    }
    for (const ks of killedSlots) {
      const victim = state.players[ks];
      if (victim && victim.alive) {
        victim.alive = false;
        dropWormFood(state, victim);
      }
    }
  }

  const aliveSlots = state.activeSlots.filter((s) => state.players[s]?.alive);
  if (aliveSlots.length <= 1 || state.timeRemaining <= 0) {
    if (aliveSlots.length === 1) {
      const wSlot = aliveSlots[0];
      const wp = state.players[wSlot];
      return {
        finished: true,
        winner: wSlot,
        reason: `${wp.nickname} là chú rắn sống sót cuối cùng (${wp.score}đ)!`,
      };
    }
    let bestScore = -1;
    let winners: RoomSlot[] = [];
    for (const s of state.activeSlots) {
      const sc = state.players[s]?.score ?? 0;
      if (sc > bestScore) {
        bestScore = sc;
        winners = [s];
      } else if (sc === bestScore) {
        winners.push(s);
      }
    }
    if (winners.length === 1) {
      return {
        finished: true,
        winner: winners[0],
        reason: `${state.players[winners[0]].nickname} dẫn đầu với ${bestScore}đ!`,
      };
    }
    return {
      finished: true,
      winner: 'draw',
      reason: `Hòa điểm kịch tính (${bestScore}đ)!`,
    };
  }

  return {finished: false, winner: null};
}
