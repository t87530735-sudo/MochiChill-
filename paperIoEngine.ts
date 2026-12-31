import type {
  ArenaHazardZone,
  ArenaMapChoice,
  ArenaMapId,
  ArenaObstacle,
  ArenaPowerUp,
  ArenaPowerUpKind,
  ArenaProjectile,
  PaperIoArenaState,
  PaperIoPlayerState,
  RoomSlot,
} from './src/types/hub.ts';
import {getShopSkinById, resolveArenaMapId} from './src/data/shopItems.ts';

export const PAPER_MATCH_SEC = 90;
const BASE_SPEED = 8.4;
const GOLDEN_SPEED_MULT = 1.28;
const TURN_RATE = 7.4;
const ARROW_SPEED = 24;
const MAX_POWER_UPS = 4;

export const PAPER_SLOT_PALETTE: Array<{color: string; dark: string; light: string}> = [
  {color: '#E11D48', dark: '#9F1239', light: '#FDA4AF'},
  {color: '#0EA5E9', dark: '#0369A1', light: '#BAE6FD'},
  {color: '#10B981', dark: '#047857', light: '#A7F3D0'},
  {color: '#F59E0B', dark: '#B45309', light: '#FDE68A'},
  {color: '#8B5CF6', dark: '#5B21B6', light: '#DDD6FE'},
  {color: '#EC4899', dark: '#9D174D', light: '#FBCFE8'},
  {color: '#14B8A6', dark: '#0F766E', light: '#99F6E4'},
  {color: '#F97316', dark: '#C2410C', light: '#FED7AA'},
  {color: '#6366F1', dark: '#4338CA', light: '#C7D2FE'},
  {color: '#84CC16', dark: '#4D7C0F', light: '#D9F99D'},
];

const POWER_UP_KINDS: ArenaPowerUpKind[] = ['shield', 'golden-apple', 'bow'];

function buildPaperObstacles(mapId: ArenaMapId, G: number): ArenaObstacle[] {
  const c = G / 2;
  switch (mapId) {
    case 'volcano':
      return [
        {x: c, y: c, r: 3.1},
        {x: G * 0.28, y: G * 0.28, r: 2.0},
        {x: G * 0.72, y: G * 0.72, r: 2.0},
      ];
    case 'ice':
      return [
        {x: c - G * 0.17, y: c, r: 2.2},
        {x: c + G * 0.17, y: c, r: 2.2},
        {x: c, y: c - G * 0.22, r: 1.8},
        {x: c, y: c + G * 0.22, r: 1.8},
      ];
    case 'neon':
      return [
        {x: G * 0.22, y: c, r: 2.1},
        {x: G * 0.78, y: c, r: 2.1},
        {x: c, y: G * 0.22, r: 2.1},
        {x: c, y: G * 0.78, r: 2.1},
      ];
    case 'sakura':
      return [
        {x: c, y: c, r: 2.4},
        {x: G * 0.72, y: G * 0.28, r: 1.8},
        {x: G * 0.28, y: G * 0.72, r: 1.8},
      ];
    case 'swamp':
      return [
        {x: c - G * 0.16, y: c - G * 0.16, r: 1.9},
        {x: c + G * 0.16, y: c + G * 0.16, r: 1.9},
      ];
    default:
      return [];
  }
}

function buildPaperHazards(mapId: ArenaMapId, G: number): ArenaHazardZone[] {
  const c = G / 2;
  switch (mapId) {
    case 'volcano':
      return [
        {x: c, y: c, r: 5.8, kind: 'lava'},
        {x: G * 0.28, y: G * 0.28, r: 4.5, kind: 'lava'},
        {x: G * 0.72, y: G * 0.72, r: 4.5, kind: 'lava'},
        {x: G * 0.72, y: G * 0.28, r: 3.6, kind: 'lava'},
        {x: G * 0.28, y: G * 0.72, r: 3.6, kind: 'lava'},
      ];
    case 'swamp':
      return [
        {x: c, y: c, r: 6.2, kind: 'mud'},
        {x: G * 0.22, y: c, r: 4.4, kind: 'mud'},
        {x: G * 0.78, y: c, r: 4.4, kind: 'mud'},
        {x: c, y: G * 0.22, r: 4.0, kind: 'mud'},
        {x: c, y: G * 0.78, r: 4.0, kind: 'mud'},
      ];
    default:
      return [];
  }
}

export interface InternalPaperIoPlayer extends PaperIoPlayerState {
  lastCellKey: string;
  botTimer: number;
  shootCooldown: number;
  burnTick: number;
  vx: number;
  vy: number;
}

export interface InternalPaperIoState {
  activeSlots: RoomSlot[];
  gridSize: number;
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
  grid: Uint8Array; // 0 empty, 1..10 = slot + 1
  trailGrid: Uint8Array;
  players: Record<number, InternalPaperIoPlayer>;
  targetAngles: Record<number, number>;
  adminSpeedMult?: Record<number, number>;
  timeRemaining: number;
  elapsedSec: number;
  lastEvent: string;
}

function normAngleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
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

function paintDisc(
  grid: Uint8Array,
  gridSize: number,
  cx: number,
  cy: number,
  radius: number,
  ownerVal: number,
  obstacles: ArenaObstacle[] = [],
): void {
  const r2 = radius * radius;
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(gridSize - 1, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(gridSize - 1, Math.ceil(cy + radius));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2 && !isInsideObstacle(obstacles, x + 0.5, y + 0.5, 0.2)) {
        grid[y * gridSize + x] = ownerVal;
      }
    }
  }
}

function spawnPowerUp(state: InternalPaperIoState): void {
  if (state.powerUps.length >= MAX_POWER_UPS) return;
  const G = state.gridSize;
  for (let tries = 0; tries < 25; tries++) {
    const x = 5 + Math.random() * (G - 10);
    const y = 5 + Math.random() * (G - 10);
    if (isInsideObstacle(state.obstacles, x, y, 2.2)) continue;
    const kind = POWER_UP_KINDS[Math.floor(Math.random() * POWER_UP_KINDS.length)];
    state.powerUps.push({
      id: state.nextPowerUpId++,
      kind,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
    });
    const label =
      kind === 'shield' ? 'Khiên bảo vệ' : kind === 'golden-apple' ? 'Táo Vàng Enchant' : 'Cung thần';
    state.lastEvent = `Vật phẩm ${label} vừa xuất hiện trên bản đồ!`;
    return;
  }
}

export function createInitialPaperIo(
  activeSlots: RoomSlot[],
  getNick: (s: RoomSlot) => string,
  options?: {
    mapChoice?: ArenaMapChoice;
    getCosmetics?: (s: RoomSlot) => {skinId?: string; effectId?: string};
  },
): InternalPaperIoState {
  const count = Math.max(2, activeSlots.length);
  const gridSize = count >= 7 ? 60 : 52;
  const mapId = resolveArenaMapId(options?.mapChoice);
  const obstacles = buildPaperObstacles(mapId, gridSize);
  const hazardZones = buildPaperHazards(mapId, gridSize);
  const visionRadius = mapId === 'neon' ? 8.8 : undefined;
  const xpMult = mapId === 'sakura' ? 0.65 : 1;
  const grid = new Uint8Array(gridSize * gridSize);
  const trailGrid = new Uint8Array(gridSize * gridSize);
  const players: Record<number, InternalPaperIoPlayer> = {};
  const targetAngles: Record<number, number> = {};

  const cx = gridSize / 2;
  const cy = gridSize / 2;
  const baseRadius = gridSize * 0.36;

  // Truly random spawn positions around the arena with safe spacing
  const shuffledSlots = shuffleArray(activeSlots);
  const phaseOffset = Math.random() * Math.PI * 2;

  shuffledSlots.forEach((slot, idx) => {
    const theta = phaseOffset + (idx / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
    const radius = baseRadius * (0.9 + Math.random() * 0.14);
    let sx = Math.max(5.5, Math.min(gridSize - 5.5, cx + Math.cos(theta) * radius));
    let sy = Math.max(5.5, Math.min(gridSize - 5.5, cy + Math.sin(theta) * radius));
    if (isInsideObstacle(obstacles, sx, sy, 3.2)) {
      sx = cx + Math.cos(theta) * (baseRadius * 0.72);
      sy = cy + Math.sin(theta) * (baseRadius * 0.72);
    }

    const cos = options?.getCosmetics?.(slot);
    const shopSkin = getShopSkinById(cos?.skinId);
    const pal = shopSkin
      ? {color: shopSkin.color, dark: shopSkin.dark, light: shopSkin.light}
      : PAPER_SLOT_PALETTE[slot % PAPER_SLOT_PALETTE.length];
    const ownerVal = slot + 1;
    paintDisc(grid, gridSize, sx, sy, mapId === 'sakura' ? 2.1 : 2.5, ownerVal, obstacles);
    const angle = Math.atan2(cy - sy, cx - sx);

    players[slot] = {
      slot,
      nickname: getNick(slot),
      color: pal.color,
      dark: pal.dark,
      light: pal.light,
      skinId: cos?.skinId || 'default',
      effectId: cos?.effectId || 'none',
      x: sx,
      y: sy,
      angle,
      alive: true,
      pct: 0,
      kills: 0,
      buffs: {
        shieldSec: 0,
        goldenSec: 0,
        arrows: 0,
        burnSec: 0,
        slowSec: 0,
        slipping: mapId === 'ice',
      },
      trail: [],
      lastCellKey: `${Math.floor(sx)},${Math.floor(sy)}`,
      botTimer: 0.4 + Math.random() * 0.6,
      shootCooldown: 0,
      burnTick: 0,
      vx: Math.cos(angle) * BASE_SPEED,
      vy: Math.sin(angle) * BASE_SPEED,
    };
    targetAngles[slot] = angle;
  });

  const state: InternalPaperIoState = {
    activeSlots: [...activeSlots],
    gridSize,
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
    grid,
    trailGrid,
    players,
    targetAngles,
    timeRemaining: PAPER_MATCH_SEC,
    elapsedSec: 0,
    lastEvent:
      mapId === 'volcano'
        ? 'Map Dung Nham: Tránh vũng dung nham gây cháy!'
        : mapId === 'ice'
          ? 'Map Băng Tuyết: Mặt băng trơn gây trượt quán tính!'
          : mapId === 'neon'
            ? 'Map Neon Đêm: Tầm nhìn hẹp — chỉ thấy vòng tròn quanh bạn!'
            : mapId === 'sakura'
              ? 'Map Anh Đào: Giảm 35% kinh nghiệm & thưởng lãnh thổ!'
              : mapId === 'swamp'
                ? 'Map Đầm Lầy: Bãi bùn độc làm chậm tốc độ!'
                : `Chiếm lãnh thổ ${count} đấu thủ bắt đầu!`,
  };
  recomputePcts(state);
  return state;
}

export function setPaperIoInput(
  state: InternalPaperIoState,
  slot: RoomSlot,
  angle: number,
): void {
  if (!state.players[slot] || !Number.isFinite(angle)) return;
  state.targetAngles[slot] = angle;
}

export function firePaperIoArrow(state: InternalPaperIoState, slot: RoomSlot): boolean {
  const p = state.players[slot];
  if (!p || !p.alive || !p.buffs || p.buffs.arrows <= 0 || p.shootCooldown > 0) return false;
  p.buffs.arrows -= 1;
  p.shootCooldown = 0.35;
  state.projectiles.push({
    id: state.nextProjectileId++,
    ownerSlot: slot,
    x: p.x + Math.cos(p.angle) * 1.1,
    y: p.y + Math.sin(p.angle) * 1.1,
    angle: p.angle,
    color: p.color,
  });
  state.lastEvent = `${p.nickname} bắn mũi tên thần!`;
  return true;
}

export function updatePaperIoBotInputs(
  state: InternalPaperIoState,
  botSlots: RoomSlot[],
  dt: number,
): void {
  const G = state.gridSize;
  const g = state.grid;
  for (const slot of botSlots) {
    const p = state.players[slot];
    if (!p || !p.alive) continue;

    // Bots occasionally fire arrows when aligned with an opponent
    if (p.buffs && p.buffs.arrows > 0 && p.shootCooldown <= 0) {
      for (const os of state.activeSlots) {
        if (os === slot) continue;
        const other = state.players[os];
        if (!other || !other.alive) continue;
        const d = Math.hypot(other.x - p.x, other.y - p.y);
        if (d < 16) {
          const aim = Math.atan2(other.y - p.y, other.x - p.x);
          if (Math.abs(normAngleDiff(p.angle, aim)) < 0.28) {
            firePaperIoArrow(state, slot);
            break;
          }
        }
      }
    }

    p.botTimer -= dt;
    if (p.botTimer > 0) continue;
    p.botTimer = 0.4 + Math.random() * 0.55;

    const margin = 5.5;
    if (p.x < margin) {
      state.targetAngles[slot] = 0;
      continue;
    }
    if (p.x > G - margin) {
      state.targetAngles[slot] = Math.PI;
      continue;
    }
    if (p.y < margin) {
      state.targetAngles[slot] = Math.PI / 2;
      continue;
    }
    if (p.y > G - margin) {
      state.targetAngles[slot] = -Math.PI / 2;
      continue;
    }

    // Dodge obstacles ahead
    let dodged = false;
    const lookX = p.x + Math.cos(p.angle) * 3.8;
    const lookY = p.y + Math.sin(p.angle) * 3.8;
    for (const ob of state.obstacles) {
      if (Math.hypot(lookX - ob.x, lookY - ob.y) < ob.r + 1.8) {
        state.targetAngles[slot] = Math.atan2(p.y - ob.y, p.x - ob.x);
        dodged = true;
        break;
      }
    }
    if (dodged) continue;

    // Seek nearby power-up
    const nearPow = state.powerUps.find((pw) => Math.hypot(pw.x - p.x, pw.y - p.y) < 12);
    if (nearPow && p.trail.length < 14) {
      state.targetAngles[slot] = Math.atan2(nearPow.y - p.y, nearPow.x - p.x);
      continue;
    }

    const ownerVal = slot + 1;
    if (p.trail.length > 9 + Math.floor(Math.random() * 8)) {
      let bestDist = Infinity;
      let bx = -1;
      let by = -1;
      for (let gy = 0; gy < G; gy += 2) {
        const rowOffset = gy * G;
        for (let gx = 0; gx < G; gx += 2) {
          if (g[rowOffset + gx] === ownerVal) {
            const d = (gx - p.x) ** 2 + (gy - p.y) ** 2;
            if (d < bestDist) {
              bestDist = d;
              bx = gx + 0.5;
              by = gy + 0.5;
            }
          }
        }
      }
      if (bestDist < Infinity) {
        state.targetAngles[slot] = Math.atan2(by - p.y, bx - p.x);
        continue;
      }
    }

    state.targetAngles[slot] = p.angle + (Math.random() - 0.5) * 1.6;
  }
}

function clearTrail(state: InternalPaperIoState, p: InternalPaperIoPlayer): void {
  const G = state.gridSize;
  const ownerVal = p.slot + 1;
  for (const [cx, cy] of p.trail) {
    if (cx >= 0 && cx < G && cy >= 0 && cy < G) {
      const idx = cy * G + cx;
      if (state.trailGrid[idx] === ownerVal) state.trailGrid[idx] = 0;
    }
  }
  p.trail = [];
  p.lastCellKey = '';
}

function captureTerritory(state: InternalPaperIoState, p: InternalPaperIoPlayer): void {
  const G = state.gridSize;
  const ownerVal = p.slot + 1;
  const g = state.grid;
  const tg = state.trailGrid;

  for (const [cx, cy] of p.trail) {
    if (cx >= 0 && cx < G && cy >= 0 && cy < G) {
      const idx = cy * G + cx;
      if (!isInsideObstacle(state.obstacles, cx + 0.5, cy + 0.5, 0.2)) {
        g[idx] = ownerVal;
      }
      if (tg[idx] === ownerVal) tg[idx] = 0;
    }
  }
  p.trail = [];
  p.lastCellKey = '';

  const total = G * G;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qh = 0;
  let qt = 0;

  const push = (idx: number) => {
    if (visited[idx] || g[idx] === ownerVal) return;
    visited[idx] = 1;
    queue[qt++] = idx;
  };

  for (let x = 0; x < G; x++) {
    push(x);
    push((G - 1) * G + x);
  }
  for (let y = 0; y < G; y++) {
    push(y * G);
    push(y * G + (G - 1));
  }

  while (qh < qt) {
    const idx = queue[qh++];
    const x = idx % G;
    const y = (idx - x) / G;
    if (x > 0) push(idx - 1);
    if (x < G - 1) push(idx + 1);
    if (y > 0) push(idx - G);
    if (y < G - 1) push(idx + G);
  }

  for (let i = 0; i < total; i++) {
    if (!visited[i]) {
      const x = i % G;
      const y = (i - x) / G;
      if (!isInsideObstacle(state.obstacles, x + 0.5, y + 0.5, 0.2)) {
        g[i] = ownerVal;
      }
    }
  }
}

function recomputePcts(state: InternalPaperIoState): void {
  const counts: Record<number, number> = {};
  const g = state.grid;
  const total = state.gridSize * state.gridSize;
  for (let i = 0; i < total; i++) {
    const v = g[i];
    if (v > 0) counts[v] = (counts[v] || 0) + 1;
  }
  for (const s of state.activeSlots) {
    const p = state.players[s];
    if (!p) continue;
    p.pct = Math.round(((counts[s + 1] || 0) / total) * 1000) / 10;
  }
}

function eliminatePlayer(
  state: InternalPaperIoState,
  victim: InternalPaperIoPlayer,
  killer: InternalPaperIoPlayer | null,
  reason: string,
): void {
  if (!victim.alive) return;
  victim.alive = false;
  clearTrail(state, victim);
  const vVal = victim.slot + 1;
  const g = state.grid;
  for (let i = 0; i < g.length; i++) {
    if (g[i] === vVal) g[i] = 0;
  }
  if (killer && killer.slot !== victim.slot) {
    killer.kills += 1;
  }
  state.lastEvent = reason;
}

export function stepPaperIo(
  state: InternalPaperIoState,
  dt: number,
): {finished: boolean; winner: RoomSlot | 'draw' | null; reason?: string} {
  state.elapsedSec += dt;
  state.timeRemaining = Math.max(0, state.timeRemaining - dt);
  const G = state.gridSize;
  const g = state.grid;
  const tg = state.trailGrid;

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
      p.buffs.burnSec = 0;
      p.buffs.slowSec = 0;
    }
    if (p.buffs.goldenSec > 0) p.buffs.goldenSec = Math.max(0, p.buffs.goldenSec - dt);
    if ((p.buffs.burnSec ?? 0) > 0) p.buffs.burnSec = Math.max(0, (p.buffs.burnSec ?? 0) - dt);
    if ((p.buffs.slowSec ?? 0) > 0) p.buffs.slowSec = Math.max(0, (p.buffs.slowSec ?? 0) - dt);
    if (p.shootCooldown > 0) p.shootCooldown = Math.max(0, p.shootCooldown - dt);

    const target = state.targetAngles[slot] ?? p.angle;
    const diff = normAngleDiff(p.angle, target);
    const maxTurn = (isIceMap ? TURN_RATE * 0.46 : TURN_RATE) * dt;
    p.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));

    const burnMult = (p.buffs.burnSec ?? 0) > 0 ? 0.86 : 1;
    const slowMult = (p.buffs.slowSec ?? 0) > 0 ? 0.62 : 1;
    const iceMult = isIceMap ? 1.1 : 1;
    const adminMult = state.adminSpeedMult?.[slot] ?? 1;
    const speed =
      BASE_SPEED *
      (p.buffs.goldenSec > 0 ? GOLDEN_SPEED_MULT : 1) *
      burnMult *
      slowMult *
      iceMult *
      adminMult;
    const prevX = p.x;
    const prevY = p.y;
    if (isIceMap) {
      const goalVx = Math.cos(p.angle) * speed;
      const goalVy = Math.sin(p.angle) * speed;
      const grip = Math.min(1, dt * 3.0);
      p.vx += (goalVx - p.vx) * grip;
      p.vy += (goalVy - p.vy) * grip;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    } else {
      p.x += Math.cos(p.angle) * speed * dt;
      p.y += Math.sin(p.angle) * speed * dt;
    }

    // Hazard zones check (lava burn / swamp mud slow)
    if (p.buffs.shieldSec <= 0) {
      for (const hz of state.hazardZones) {
        const d2 = (p.x - hz.x) ** 2 + (p.y - hz.y) ** 2;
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

    // Lava burn erodes 1 own edge territory cell every 0.85s
    if ((p.buffs.burnSec ?? 0) > 0) {
      p.burnTick += dt;
      if (p.burnTick >= 0.85) {
        p.burnTick = 0;
        const ownerVal = slot + 1;
        for (let t = 0; t < 20; t++) {
          const rx = Math.floor(Math.random() * G);
          const ry = Math.floor(Math.random() * G);
          if (g[ry * G + rx] === ownerVal) {
            const isEdge =
              rx === 0 ||
              rx === G - 1 ||
              ry === 0 ||
              ry === G - 1 ||
              g[ry * G + rx - 1] !== ownerVal ||
              g[ry * G + rx + 1] !== ownerVal ||
              g[(ry - 1) * G + rx] !== ownerVal ||
              g[(ry + 1) * G + rx] !== ownerVal;
            if (isEdge) {
              g[ry * G + rx] = 0;
              break;
            }
          }
        }
      }
    } else {
      p.burnTick = 0;
    }

    // Boundary check (shield bounces once!)
    if (p.x < 0.6 || p.x > G - 0.6 || p.y < 0.6 || p.y > G - 0.6) {
      if (p.buffs.shieldSec > 0) {
        p.buffs.shieldSec = 0;
        p.x = Math.max(1.2, Math.min(G - 1.2, prevX));
        p.y = Math.max(1.2, Math.min(G - 1.2, prevY));
        p.angle = Math.atan2(G / 2 - p.y, G / 2 - p.x);
        state.targetAngles[slot] = p.angle;
        state.lastEvent = `${p.nickname} dùng Khiên bật khỏi biên!`;
      } else {
        eliminatePlayer(state, p, null, `${p.nickname} đã lao ra ngoài biên!`);
        continue;
      }
    }

    // Obstacle check
    const hitOb = state.obstacles.find((ob) => Math.hypot(p.x - ob.x, p.y - ob.y) < ob.r + 0.45);
    if (hitOb) {
      if (p.buffs.shieldSec > 0) {
        p.buffs.shieldSec = 0;
        p.angle = Math.atan2(p.y - hitOb.y, p.x - hitOb.x);
        state.targetAngles[slot] = p.angle;
        p.x = hitOb.x + Math.cos(p.angle) * (hitOb.r + 1.1);
        p.y = hitOb.y + Math.sin(p.angle) * (hitOb.r + 1.1);
        state.lastEvent = `${p.nickname} dùng Khiên thoát va chạm chướng ngại vật!`;
      } else {
        eliminatePlayer(state, p, null, `${p.nickname} đã đâm vào chướng ngại vật!`);
        continue;
      }
    }

    // Pickup power-ups
    for (let i = state.powerUps.length - 1; i >= 0; i--) {
      const pw = state.powerUps[i];
      if (Math.hypot(p.x - pw.x, p.y - pw.y) < 1.85) {
        if (pw.kind === 'shield') {
          p.buffs.shieldSec = 6.5;
          state.lastEvent = `${p.nickname} nhặt Khiên bảo vệ (6.5s)!`;
        } else if (pw.kind === 'golden-apple') {
          p.buffs.goldenSec = 6.0;
          const appleR = state.mapId === 'sakura' ? 2.2 : 3.0;
          paintDisc(g, G, p.x, p.y, appleR, slot + 1, state.obstacles);
          state.lastEvent = `${p.nickname} ăn Táo Vàng Enchant — tăng tốc & nở lãnh thổ!`;
        } else if (pw.kind === 'bow') {
          p.buffs.arrows = Math.min(5, p.buffs.arrows + 3);
          state.lastEvent = `${p.nickname} nhặt Cung thần (+3 mũi tên)!`;
        }
        state.powerUps.splice(i, 1);
      }
    }

    const cx = Math.max(0, Math.min(G - 1, Math.floor(p.x)));
    const cy = Math.max(0, Math.min(G - 1, Math.floor(p.y)));
    const idx = cy * G + cx;
    const cellKey = `${cx},${cy}`;
    const ownerVal = slot + 1;

    const trailOwnerVal = tg[idx];
    if (trailOwnerVal > 0) {
      if (trailOwnerVal !== ownerVal) {
        const victimSlot = (trailOwnerVal - 1) as RoomSlot;
        const victim = state.players[victimSlot];
        if (victim && victim.alive) {
          if (victim.buffs && victim.buffs.shieldSec > 0) {
            victim.buffs.shieldSec = 0;
            state.lastEvent = `${p.nickname} phá vỡ Khiên bảo vệ của ${victim.nickname}!`;
          } else {
            eliminatePlayer(
              state,
              victim,
              p,
              `${p.nickname} đã cắt đuôi loại bỏ ${victim.nickname}!`,
            );
          }
        }
      } else if (state.elapsedSec > 1.0 && p.trail.length > 6 && cellKey !== p.lastCellKey) {
        const hitOld = p.trail.slice(0, -5).some(([tx, ty]) => tx === cx && ty === cy);
        if (hitOld) {
          if (p.buffs.shieldSec > 0) {
            p.buffs.shieldSec = 0;
            state.lastEvent = `${p.nickname} dùng Khiên cứu nguy khỏi tự cắt đuôi!`;
          } else {
            eliminatePlayer(state, p, null, `${p.nickname} tự cắt trúng đuôi của mình!`);
            continue;
          }
        }
      }
    }

    if (cellKey !== p.lastCellKey) {
      p.lastCellKey = cellKey;
      if (g[idx] === ownerVal) {
        if (p.trail.length > 0) {
          captureTerritory(state, p);
          state.lastEvent = `${p.nickname} vừa khoanh vùng lãnh thổ mới!`;
        }
      } else {
        p.trail.push([cx, cy]);
        tg[idx] = ownerVal;
      }
    }
  }

  // Update arrows/projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.x += Math.cos(pr.angle) * ARROW_SPEED * dt;
    pr.y += Math.sin(pr.angle) * ARROW_SPEED * dt;

    if (pr.x < 0 || pr.x > G || pr.y < 0 || pr.y > G || isInsideObstacle(state.obstacles, pr.x, pr.y, 0.2)) {
      state.projectiles.splice(i, 1);
      continue;
    }

    const shooter = state.players[pr.ownerSlot];
    let hit = false;
    for (const s of state.activeSlots) {
      if (s === pr.ownerSlot) continue;
      const target = state.players[s];
      if (!target || !target.alive) continue;
      const hitHead = Math.hypot(pr.x - target.x, pr.y - target.y) < 1.3;
      const hitTrail = target.trail.some(([tx, ty]) => Math.hypot(pr.x - (tx + 0.5), pr.y - (ty + 0.5)) < 1.0);
      if (hitHead || hitTrail) {
        hit = true;
        if (target.buffs && target.buffs.shieldSec > 0) {
          target.buffs.shieldSec = 0;
          state.lastEvent = `Mũi tên của ${shooter?.nickname || 'Đối thủ'} làm vỡ Khiên ${target.nickname}!`;
        } else {
          eliminatePlayer(
            state,
            target,
            shooter ?? null,
            `${shooter?.nickname || 'Đối thủ'} bắn hạ ${target.nickname} bằng Cung thần!`,
          );
        }
        break;
      }
    }
    if (hit) state.projectiles.splice(i, 1);
  }

  recomputePcts(state);

  const aliveSlots = state.activeSlots.filter((s) => state.players[s]?.alive);
  if (aliveSlots.length <= 1 || state.timeRemaining <= 0) {
    if (aliveSlots.length === 1) {
      const ws = aliveSlots[0];
      const wp = state.players[ws];
      return {
        finished: true,
        winner: ws,
        reason: `${wp.nickname} sống sót cuối cùng với ${wp.pct.toFixed(1)}% lãnh thổ!`,
      };
    }

    let bestPct = -1;
    let winners: RoomSlot[] = [];
    for (const s of state.activeSlots) {
      const pct = state.players[s]?.pct ?? 0;
      if (pct > bestPct) {
        bestPct = pct;
        winners = [s];
      } else if (Math.abs(pct - bestPct) < 0.05) {
        winners.push(s);
      }
    }
    if (winners.length === 1) {
      return {
        finished: true,
        winner: winners[0],
        reason: `${state.players[winners[0]].nickname} dẫn đầu với ${bestPct.toFixed(1)}% bản đồ!`,
      };
    }
    return {
      finished: true,
      winner: 'draw',
      reason: `Hòa lãnh thổ kịch tính (${bestPct.toFixed(1)}%)!`,
    };
  }

  return {finished: false, winner: null};
}

/** Compact run-length encoding: cuts WebSocket payload by ~80-90%! */
export function encodePaperGridRle(grid: Uint8Array): string {
  const parts: string[] = [];
  let i = 0;
  const len = grid.length;
  while (i < len) {
    const val = grid[i];
    let run = 1;
    while (i + run < len && grid[i + run] === val) run++;
    parts.push(`${val.toString(36)}:${run}`);
    i += run;
  }
  return parts.join(',');
}

export function toPublicPaperIoState(state: InternalPaperIoState): PaperIoArenaState {
  const players: Record<number, PaperIoPlayerState> = {};
  for (const s of state.activeSlots) {
    const p = state.players[s];
    if (!p) continue;
    players[s] = {
      slot: p.slot,
      nickname: p.nickname,
      color: p.color,
      dark: p.dark,
      light: p.light,
      skinId: p.skinId,
      effectId: p.effectId,
      x: Math.round(p.x * 100) / 100,
      y: Math.round(p.y * 100) / 100,
      angle: Math.round(p.angle * 100) / 100,
      alive: p.alive,
      pct: p.pct,
      kills: p.kills,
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
      trail: p.trail,
    };
  }

  return {
    activeSlots: [...state.activeSlots],
    gridSize: state.gridSize,
    mapId: state.mapId,
    obstacles: state.obstacles,
    hazardZones: state.hazardZones,
    visionRadius: state.visionRadius,
    xpMult: state.xpMult,
    powerUps: state.powerUps,
    projectiles: state.projectiles.map((pr) => ({
      ...pr,
      x: Math.round(pr.x * 100) / 100,
      y: Math.round(pr.y * 100) / 100,
    })),
    remainingSec: Math.max(0, Math.ceil(state.timeRemaining)),
    grid: encodePaperGridRle(state.grid),
    players,
    lastEvent: state.lastEvent,
  };
}
