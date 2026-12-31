import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  MAX_VOXEL_BLOCK_ID,
  VOXEL_BUILD_THEMES,
  isArmorItemBlockId,
  isArmorStandBlockId,
  isDoorBlockId,
  isFurnaceBlockId,
  isInteractiveToggleBlockId,
} from './src/data/voxelBlocks.ts';
import type {
  RoomSlot,
  VoxelArmorType,
  VoxelCraftMode,
  VoxelCraftPublicState,
  VoxelFurnaceOre,
  VoxelFurnaceState,
  VoxelPlayerPose,
  VoxelWeatherKind,
} from './src/types/hub.ts';

export const VOXEL_PLOT_SIZE = 80;
export const VOXEL_MAX_HEIGHT = 40;
export const VOXEL_GRID_LEN = VOXEL_PLOT_SIZE * VOXEL_MAX_HEIGHT * VOXEL_PLOT_SIZE; // 256,000 cells
export const VOXEL_BATTLE_DURATION_SEC = 15 * 60; // 15 phút (900 giây)

const SAVE_DIR = path.resolve(process.cwd(), '.data');
const VOXEL_SAVES_FILE = path.join(SAVE_DIR, 'voxel-craft-worlds-v2.json');

const PLAYER_COLORS = [
  '#e11d48',
  '#0284c7',
  '#16a34a',
  '#d97706',
  '#7c3aed',
  '#0d9488',
  '#db2777',
  '#2563eb',
];

const VALID_ARMOR_TYPES: readonly VoxelArmorType[] = [
  'leather',
  'iron',
  'gold',
  'diamond',
  'netherite',
  'emerald',
];

const VALID_FURNACE_ORES: readonly VoxelFurnaceOre[] = [
  'iron',
  'gold',
  'sand',
  'clay',
  'debris',
];

export interface InternalVoxelCraftState {
  activeSlots: RoomSlot[];
  mode: VoxelCraftMode;
  theme: string | null;
  maxDurationSec: number | null;
  remainingSec: number | null;
  grid: Uint8Array;
  rev: number;
  totalBlocks: number;
  dayPhase: number; // 0..1 (0.25 = bright noon, 0.75 = midnight)
  autoCycle: boolean;
  weatherKind: VoxelWeatherKind;
  weatherSecLeft: number;
  openKeys: Set<string>;
  blockFacings: Record<string, number>;
  furnaceStates: Record<string, VoxelFurnaceState>;
  armorStands: Record<string, VoxelArmorType | null>;
  furnaceTickAccum: number;
  players: Record<number, VoxelPlayerPose>;
  lastEvent: string;
  saveKey: string;
}

interface StoredWorldRecord {
  blocksRle: string;
  dayPhase: number;
  openKeys?: string[];
  blockFacings?: Record<string, number>;
  furnaceStates?: Record<string, VoxelFurnaceState>;
  armorStands?: Record<string, VoxelArmorType | null>;
  updatedAt: string;
}

let cachedWorldStore: Record<string, StoredWorldRecord> | null = null;

export function encodeVoxelRle(grid: Uint8Array): string {
  if (grid.length === 0) return '';
  const parts: string[] = [];
  let cur = grid[0];
  let count = 1;
  for (let i = 1; i < grid.length; i++) {
    const v = grid[i];
    if (v === cur) {
      count++;
    } else {
      parts.push(`${cur}:${count}`);
      cur = v;
      count = 1;
    }
  }
  parts.push(`${cur}:${count}`);
  return parts.join(',');
}

export function decodeVoxelRle(rle?: string): Uint8Array | null {
  if (!rle || typeof rle !== 'string') return null;
  const grid = new Uint8Array(VOXEL_GRID_LEN);
  const tokens = rle.split(',');
  let offset = 0;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const sep = tok.indexOf(':');
    if (sep <= 0) return null;
    const val = Number(tok.slice(0, sep));
    const count = Number(tok.slice(sep + 1));
    if (!Number.isInteger(val) || !Number.isInteger(count) || count <= 0) return null;
    if (offset + count > VOXEL_GRID_LEN) return null;
    if (val > 0) {
      grid.fill(val, offset, offset + count);
    }
    offset += count;
  }
  return offset === VOXEL_GRID_LEN ? grid : null;
}

function readWorldStore(): Record<string, StoredWorldRecord> {
  if (cachedWorldStore) return cachedWorldStore;
  try {
    if (fs.existsSync(VOXEL_SAVES_FILE)) {
      const raw = fs.readFileSync(VOXEL_SAVES_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, StoredWorldRecord>;
      if (parsed && typeof parsed === 'object') {
        cachedWorldStore = parsed;
        return cachedWorldStore;
      }
    }
  } catch {
    // ignore corrupt read
  }
  cachedWorldStore = {};
  return cachedWorldStore;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function flushWorldStore(): void {
  if (!cachedWorldStore) return;
  try {
    if (!fs.existsSync(SAVE_DIR)) fs.mkdirSync(SAVE_DIR, {recursive: true});
    fs.writeFileSync(VOXEL_SAVES_FILE, JSON.stringify(cachedWorldStore), 'utf-8');
  } catch {
    // ignore disk write error
  }
}

export function clearPreviousVoxelWorlds(keepKey?: string): void {
  const store = readWorldStore();
  let removed = false;
  for (const key of Object.keys(store)) {
    if (key !== keepKey) {
      delete store[key];
      removed = true;
    }
  }
  if (removed) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    flushWorldStore();
  }
}

export function scheduleSaveVoxelWorld(saveKey: string, state: InternalVoxelCraftState): void {
  if (state.mode !== 'solo') return;
  const store = readWorldStore();
  const rec: StoredWorldRecord = {
    blocksRle: encodeVoxelRle(state.grid),
    dayPhase: state.dayPhase,
    openKeys: Array.from(state.openKeys),
    blockFacings: {...state.blockFacings},
    furnaceStates: {...state.furnaceStates},
    armorStands: {...state.armorStands},
    updatedAt: new Date().toISOString(),
  };
  store[saveKey] = rec;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushWorldStore, 450);
}

export function voxelIndex(x: number, y: number, z: number): number {
  return x + z * VOXEL_PLOT_SIZE + y * (VOXEL_PLOT_SIZE * VOXEL_PLOT_SIZE);
}

export function pickRandomVoxelTheme(): string {
  const idx = crypto.randomInt(0, VOXEL_BUILD_THEMES.length);
  return VOXEL_BUILD_THEMES[idx];
}

export function buildStarterVoxelGrid(mode: VoxelCraftMode): {grid: Uint8Array; totalBlocks: number} {
  const grid = new Uint8Array(VOXEL_GRID_LEN);
  let totalBlocks = 0;

  const set = (x: number, y: number, z: number, t: number) => {
    if (
      x < 0 ||
      x >= VOXEL_PLOT_SIZE ||
      z < 0 ||
      z >= VOXEL_PLOT_SIZE ||
      y < 0 ||
      y >= VOXEL_MAX_HEIGHT
    ) {
      return;
    }
    const idx = voxelIndex(x, y, z);
    const prev = grid[idx];
    if (prev === 0 && t > 0) totalBlocks++;
    else if (prev > 0 && t === 0) totalBlocks--;
    grid[idx] = t;
  };

  // Base bedrock foundation y=0 + lush grass ground y=1 across 80x80 open plot
  for (let z = 0; z < VOXEL_PLOT_SIZE; z++) {
    for (let x = 0; x < VOXEL_PLOT_SIZE; x++) {
      set(x, 0, z, 28); // Đá nền (không rơi xuống vực)
      set(x, 1, z, 1);  // Cỏ xanh
    }
  }

  // Central stone courtyard (36..43)
  const cx = Math.floor(VOXEL_PLOT_SIZE / 2);
  const cz = Math.floor(VOXEL_PLOT_SIZE / 2);
  for (let z = cz - 3; z <= cz + 3; z++) {
    for (let x = cx - 3; x <= cx + 3; x++) {
      set(x, 1, z, 4); // Đá mịn
    }
  }

  // Lantern & Torch pillars at courtyard corners
  const corners: Array<[number, number]> = [
    [cx - 3, cz - 3],
    [cx + 3, cz - 3],
    [cx - 3, cz + 3],
    [cx + 3, cz + 3],
  ];
  for (const [px, pz] of corners) {
    set(px, 2, pz, 5); // Gỗ sồi
    set(px, 3, pz, 5);
    set(px, 4, pz, 19); // Đèn lồng
  }

  if (mode === 'solo') {
    // Cozy lakeside, cherry trees & starter welcome nook with 2-tall door, furnace, cushion & armor stand!
    for (let z = 14; z <= 22; z++) {
      for (let x = 14; x <= 23; x++) {
        const dist = Math.hypot(x - 18.5, z - 18);
        if (dist < 4.3) {
          set(x, 1, z, 15); // Nước xanh
          if (dist > 3.1) set(x, 1, z, 11); // Cát bờ hồ
        }
      }
    }
    const trees: Array<[number, number, number]> = [
      [28, 22, 14], // Hoa anh đào
      [54, 24, 13], // Lá cây
      [24, 55, 13],
      [56, 54, 14],
    ];
    for (const [tx, tz, leafId] of trees) {
      for (let h = 2; h <= 5; h++) set(tx, h, tz, 5);
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          for (let dy = 5; dy <= 7; dy++) {
            const r = Math.abs(dx) + Math.abs(dz) + (dy - 5);
            if (r <= 3 && !(dx === 0 && dz === 0 && dy === 5)) {
              set(tx + dx, dy, tz + dz, leafId);
            }
          }
        }
      }
    }
  } else {
    // Battle mode: clean build boundary markers & glowing lanterns
    for (let x = cx - 18; x <= cx + 18; x += 6) {
      set(x, 2, cz - 18, 20);
      set(x, 2, cz + 18, 20);
    }
    for (let z = cz - 18; z <= cz + 18; z += 6) {
      set(cx - 18, 2, z, 20);
      set(cx + 18, 2, z, 20);
    }
  }

  return {grid, totalBlocks};
}

export function createInitialVoxelCraft(
  activeSlots: RoomSlot[],
  getNickname: (slot: RoomSlot) => string,
  options?: {mode?: VoxelCraftMode; saveKey?: string; theme?: string | null; freshWorld?: boolean},
): InternalVoxelCraftState {
  const mode: VoxelCraftMode = options?.mode === 'battle' ? 'battle' : 'solo';
  const saveKey = (options?.saveKey || `room_${Date.now()}`).trim();
  const freshWorld = Boolean(options?.freshWorld);
  if (freshWorld) {
    clearPreviousVoxelWorlds(saveKey);
  }
  const store = readWorldStore();

  let grid: Uint8Array | null = null;
  let dayPhase = 0.24;
  const openKeys = new Set<string>();
  const blockFacings: Record<string, number> = {};
  const furnaceStates: Record<string, VoxelFurnaceState> = {};
  const armorStands: Record<string, VoxelArmorType | null> = {};

  if (mode === 'solo' && !freshWorld) {
    const saved = store[saveKey];
    if (saved) {
      grid = decodeVoxelRle(saved.blocksRle);
      if (typeof saved.dayPhase === 'number' && Number.isFinite(saved.dayPhase)) {
        dayPhase = ((saved.dayPhase % 1) + 1) % 1;
      }
      if (Array.isArray(saved.openKeys)) {
        for (const k of saved.openKeys) {
          if (typeof k === 'string') openKeys.add(k);
        }
      }
      if (saved.blockFacings && typeof saved.blockFacings === 'object') {
        for (const [k, v] of Object.entries(saved.blockFacings)) {
          if (typeof v === 'number' && Number.isInteger(v)) blockFacings[k] = ((v % 4) + 4) % 4;
        }
      }
      if (saved.furnaceStates && typeof saved.furnaceStates === 'object') {
        for (const [k, v] of Object.entries(saved.furnaceStates)) {
          if (v && typeof v === 'object') {
            furnaceStates[k] = {
              cooking: Boolean(v.cooking),
              oreType: VALID_FURNACE_ORES.includes(v.oreType) ? v.oreType : 'iron',
              smeltedCount: Math.max(0, Math.floor(Number(v.smeltedCount ?? 0))),
            };
          }
        }
      }
      if (saved.armorStands && typeof saved.armorStands === 'object') {
        for (const [k, v] of Object.entries(saved.armorStands)) {
          armorStands[k] =
            v && VALID_ARMOR_TYPES.includes(v as VoxelArmorType)
              ? (v as VoxelArmorType)
              : null;
        }
      }
    }
  }

  let totalBlocks = 0;
  if (grid) {
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] > 0) totalBlocks++;
    }
  } else {
    const starter = buildStarterVoxelGrid(mode);
    grid = starter.grid;
    totalBlocks = starter.totalBlocks;
  }

  const theme =
    mode === 'battle'
      ? options?.theme || pickRandomVoxelTheme()
      : null;

  const cx = VOXEL_PLOT_SIZE / 2;
  const cz = VOXEL_PLOT_SIZE / 2;
  const players: Record<number, VoxelPlayerPose> = {};
  activeSlots.forEach((slot, idx) => {
    const angle = (idx / Math.max(1, activeSlots.length)) * Math.PI * 2;
    players[slot] = {
      slot,
      nickname: getNickname(slot),
      color: PLAYER_COLORS[slot % PLAYER_COLORS.length],
      x: cx + Math.cos(angle) * 4.2,
      y: 2.05,
      z: cz + Math.sin(angle) * 4.2,
      yaw: angle + Math.PI,
      blockType: 6,
      placedCount: 0,
      armorType: null,
      sittingAt: null,
    };
  });

  const weatherPool: VoxelWeatherKind[] = ['clear', 'clear', 'cloudy', 'rain', 'snow'];
  const initialWeather = weatherPool[crypto.randomInt(0, weatherPool.length)];

  const state: InternalVoxelCraftState = {
    activeSlots: [...activeSlots],
    mode,
    theme,
    maxDurationSec: mode === 'battle' ? VOXEL_BATTLE_DURATION_SEC : null,
    remainingSec: mode === 'battle' ? VOXEL_BATTLE_DURATION_SEC : null,
    grid,
    rev: 1,
    totalBlocks,
    dayPhase,
    autoCycle: true,
    weatherKind: initialWeather,
    weatherSecLeft: 75 + crypto.randomInt(0, 60),
    openKeys,
    blockFacings,
    furnaceStates,
    armorStands,
    furnaceTickAccum: 0,
    players,
    lastEvent:
      mode === 'battle'
        ? `Chủ đề thi đấu (15 phút): "${theme}"!`
        : 'Chế độ Tự do: Thoả sức sáng tạo — công trình tự động lưu!',
    saveKey,
  };
  if (mode === 'solo') {
    scheduleSaveVoxelWorld(saveKey, state);
  }
  return state;
}

export function stepVoxelWeather(state: InternalVoxelCraftState): boolean {
  state.weatherSecLeft -= 1;
  if (state.weatherSecLeft > 0) return false;
  const choices: VoxelWeatherKind[] = ['clear', 'clear', 'cloudy', 'rain', 'rain', 'snow'];
  const candidates = choices.filter((w) => w !== state.weatherKind);
  state.weatherKind = candidates[crypto.randomInt(0, candidates.length)] ?? 'clear';
  state.weatherSecLeft = 75 + crypto.randomInt(0, 65);
  return true;
}

export function stepVoxelFurnaces(state: InternalVoxelCraftState): boolean {
  state.furnaceTickAccum += 1;
  if (state.furnaceTickAccum < 3) return false;
  state.furnaceTickAccum = 0;

  let changed = false;
  for (const [key, fState] of Object.entries(state.furnaceStates)) {
    if (fState.cooking && fState.smeltedCount < 99) {
      fState.smeltedCount += 1;
      changed = true;
    } else if (!state.furnaceStates[key]) {
      delete state.furnaceStates[key];
    }
  }
  if (changed && state.mode === 'solo') {
    scheduleSaveVoxelWorld(state.saveKey, state);
  }
  return changed;
}

export function syncVoxelSlots(
  state: InternalVoxelCraftState,
  activeSlots: RoomSlot[],
  getNickname: (slot: RoomSlot) => string,
): void {
  state.activeSlots = [...activeSlots];
  const cx = VOXEL_PLOT_SIZE / 2;
  const cz = VOXEL_PLOT_SIZE / 2;
  for (const s of activeSlots) {
    if (!state.players[s]) {
      const angle = (s / 8) * Math.PI * 2;
      state.players[s] = {
        slot: s,
        nickname: getNickname(s),
        color: PLAYER_COLORS[s % PLAYER_COLORS.length],
        x: cx + Math.cos(angle) * 4.2,
        y: 2.05,
        z: cz + Math.sin(angle) * 4.2,
        yaw: 0,
        blockType: 6,
        placedCount: 0,
        armorType: null,
        sittingAt: null,
      };
    } else {
      state.players[s].nickname = getNickname(s);
    }
  }
  for (const k of Object.keys(state.players)) {
    const num = Number(k);
    if (!activeSlots.includes(num)) {
      delete state.players[num];
    }
  }
}

function clearCellMetadata(state: InternalVoxelCraftState, key: string): void {
  state.openKeys.delete(key);
  delete state.blockFacings[key];
  delete state.furnaceStates[key];
  delete state.armorStands[key];
}

export function applyVoxelEdit(
  state: InternalVoxelCraftState,
  slot: RoomSlot,
  x: number,
  y: number,
  z: number,
  blockType: number,
  facing = 0,
): {ok: boolean; error?: string; prevType?: number; nextType?: number} {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    !Number.isInteger(z) ||
    x < 0 ||
    x >= VOXEL_PLOT_SIZE ||
    z < 0 ||
    z >= VOXEL_PLOT_SIZE ||
    y < 0 ||
    y >= VOXEL_MAX_HEIGHT
  ) {
    return {ok: false, error: `Khối nằm ngoài vùng xây ${VOXEL_PLOT_SIZE}×${VOXEL_PLOT_SIZE}.`};
  }
  if (y === 0 && blockType === 0) {
    return {ok: false, error: 'Không thể phá tầng đá nền dưới cùng.'};
  }
  if (!Number.isInteger(blockType) || blockType < 0 || blockType > MAX_VOXEL_BLOCK_ID) {
    return {ok: false, error: `Loại khối không hợp lệ (1–${MAX_VOXEL_BLOCK_ID}).`};
  }
  if (blockType > 0 && isArmorItemBlockId(blockType)) {
    return {ok: false, error: 'Giáp dùng để mặc lên người hoặc gắn vào Giá Để Giáp.'};
  }

  const idx = voxelIndex(x, y, z);
  const prevType = state.grid[idx];
  const cleanFacing = Number.isInteger(facing) ? ((facing % 4) + 4) % 4 : 0;

  // Placing a full 2-block-tall Door requires empty headroom at y+1!
  if (blockType > 0 && isDoorBlockId(blockType)) {
    if (y + 1 >= VOXEL_MAX_HEIGHT) {
      return {ok: false, error: 'Không đủ khoảng trống cao 2 ô để đặt cửa.'};
    }
    const topIdx = voxelIndex(x, y + 1, z);
    if (state.grid[idx] !== 0 || state.grid[topIdx] !== 0) {
      return {ok: false, error: 'Cần 2 ô trống theo chiều dọc để đặt cửa cao 2 khối.'};
    }
    const botKey = `${x},${y},${z}`;
    const topKey = `${x},${y + 1},${z}`;
    state.grid[idx] = blockType;
    state.grid[topIdx] = blockType;
    clearCellMetadata(state, botKey);
    clearCellMetadata(state, topKey);
    state.blockFacings[botKey] = cleanFacing;
    state.blockFacings[topKey] = cleanFacing;
    state.totalBlocks += 2;
    state.rev += 1;

    const p = state.players[slot];
    if (p) {
      p.blockType = blockType;
      p.placedCount = (p.placedCount ?? 0) + 1;
    }
    if (state.mode === 'solo') scheduleSaveVoxelWorld(state.saveKey, state);
    return {ok: true, prevType, nextType: blockType};
  }

  if (prevType === blockType) return {ok: true, prevType, nextType: blockType};

  const cellKey = `${x},${y},${z}`;
  state.grid[idx] = blockType;
  clearCellMetadata(state, cellKey);
  if (prevType === 0 && blockType > 0) state.totalBlocks++;
  else if (prevType > 0 && blockType === 0) state.totalBlocks--;

  // Breaking either half of a 2-block-tall Door removes its partner half cleanly
  if (blockType === 0 && isDoorBlockId(prevType)) {
    const upY = y + 1 < VOXEL_MAX_HEIGHT ? y + 1 : -1;
    const downY = y - 1 >= 1 ? y - 1 : -1;
    if (upY >= 1 && state.grid[voxelIndex(x, upY, z)] === prevType && (downY < 1 || state.grid[voxelIndex(x, downY, z)] !== prevType)) {
      state.grid[voxelIndex(x, upY, z)] = 0;
      clearCellMetadata(state, `${x},${upY},${z}`);
      state.totalBlocks = Math.max(0, state.totalBlocks - 1);
    } else if (downY >= 1 && state.grid[voxelIndex(x, downY, z)] === prevType) {
      state.grid[voxelIndex(x, downY, z)] = 0;
      clearCellMetadata(state, `${x},${downY},${z}`);
      state.totalBlocks = Math.max(0, state.totalBlocks - 1);
    }
  }

  if (blockType > 0) {
    state.blockFacings[cellKey] = cleanFacing;
    if (isFurnaceBlockId(blockType)) {
      state.furnaceStates[cellKey] = {cooking: false, oreType: 'iron', smeltedCount: 0};
    } else if (isArmorStandBlockId(blockType)) {
      state.armorStands[cellKey] = null;
    }
  }

  state.rev += 1;

  const p = state.players[slot];
  if (p) {
    if (blockType > 0) {
      p.blockType = blockType;
      p.placedCount = (p.placedCount ?? 0) + 1;
    } else if (prevType > 0) {
      p.placedCount = Math.max(0, (p.placedCount ?? 0) - 1);
    }
  }
  if (state.mode === 'solo') {
    scheduleSaveVoxelWorld(state.saveKey, state);
  }
  return {ok: true, prevType, nextType: blockType};
}

export function isInteractiveVoxelBlock(id: number): boolean {
  return isInteractiveToggleBlockId(id);
}

export function toggleVoxelInteractive(
  state: InternalVoxelCraftState,
  x: number,
  y: number,
  z: number,
): {ok: boolean; error?: string; open?: boolean} {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    !Number.isInteger(z) ||
    x < 0 ||
    x >= VOXEL_PLOT_SIZE ||
    z < 0 ||
    z >= VOXEL_PLOT_SIZE ||
    y < 0 ||
    y >= VOXEL_MAX_HEIGHT
  ) {
    return {ok: false, error: 'Tọa độ khối không hợp lệ.'};
  }
  const bType = state.grid[voxelIndex(x, y, z)];
  if (!isInteractiveToggleBlockId(bType)) {
    return {ok: false, error: 'Khối này không hỗ trợ bật/tắt hoặc mở/đóng.'};
  }

  const key = `${x},${y},${z}`;
  const nextOpen = !state.openKeys.has(key);
  if (nextOpen) state.openKeys.add(key);
  else state.openKeys.delete(key);

  // Sync vertically stacked 2-block-tall doors cleanly!
  if (isDoorBlockId(bType)) {
    for (const dy of [-1, 1]) {
      const ny = y + dy;
      if (ny >= 1 && ny < VOXEL_MAX_HEIGHT && state.grid[voxelIndex(x, ny, z)] === bType) {
        const nk = `${x},${ny},${z}`;
        if (nextOpen) state.openKeys.add(nk);
        else state.openKeys.delete(nk);
      }
    }
  }

  state.rev += 1;
  if (state.mode === 'solo') {
    scheduleSaveVoxelWorld(state.saveKey, state);
  }
  return {ok: true, open: nextOpen};
}

export function interactVoxelFurnace(
  state: InternalVoxelCraftState,
  x: number,
  y: number,
  z: number,
  payload: {cooking?: boolean; oreType?: VoxelFurnaceOre; collect?: boolean},
): {ok: boolean; error?: string} {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    !Number.isInteger(z) ||
    x < 0 ||
    x >= VOXEL_PLOT_SIZE ||
    z < 0 ||
    z >= VOXEL_PLOT_SIZE ||
    y < 0 ||
    y >= VOXEL_MAX_HEIGHT
  ) {
    return {ok: false, error: 'Tọa độ lò nung không hợp lệ.'};
  }
  if (!isFurnaceBlockId(state.grid[voxelIndex(x, y, z)])) {
    return {ok: false, error: 'Không tìm thấy Lò Nung tại vị trí này.'};
  }

  const key = `${x},${y},${z}`;
  const cur: VoxelFurnaceState = state.furnaceStates[key] ?? {
    cooking: false,
    oreType: 'iron',
    smeltedCount: 0,
  };

  if (payload.oreType && VALID_FURNACE_ORES.includes(payload.oreType)) {
    if (cur.oreType !== payload.oreType) {
      cur.oreType = payload.oreType;
    }
  }
  if (typeof payload.cooking === 'boolean') {
    cur.cooking = payload.cooking;
  }
  if (payload.collect) {
    cur.smeltedCount = 0;
  }

  state.furnaceStates[key] = cur;
  state.rev += 1;
  if (state.mode === 'solo') scheduleSaveVoxelWorld(state.saveKey, state);
  return {ok: true};
}

export function interactVoxelArmorStand(
  state: InternalVoxelCraftState,
  slot: RoomSlot,
  x: number,
  y: number,
  z: number,
  payload: {armorType?: VoxelArmorType | null; swapWithPlayer?: boolean},
): {ok: boolean; error?: string} {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    !Number.isInteger(z) ||
    x < 0 ||
    x >= VOXEL_PLOT_SIZE ||
    z < 0 ||
    z >= VOXEL_PLOT_SIZE ||
    y < 0 ||
    y >= VOXEL_MAX_HEIGHT
  ) {
    return {ok: false, error: 'Tọa độ giá để giáp không hợp lệ.'};
  }
  if (!isArmorStandBlockId(state.grid[voxelIndex(x, y, z)])) {
    return {ok: false, error: 'Không tìm thấy Giá Để Giáp tại vị trí này.'};
  }

  const key = `${x},${y},${z}`;
  const currentStandArmor = state.armorStands[key] ?? null;

  if (payload.swapWithPlayer) {
    const p = state.players[slot];
    if (p) {
      const playerArmor = p.armorType ?? null;
      state.armorStands[key] = playerArmor;
      p.armorType = currentStandArmor;
    }
  } else {
    const nextArmor =
      payload.armorType && VALID_ARMOR_TYPES.includes(payload.armorType)
        ? payload.armorType
        : null;
    state.armorStands[key] = nextArmor;
  }

  state.rev += 1;
  if (state.mode === 'solo') scheduleSaveVoxelWorld(state.saveKey, state);
  return {ok: true};
}

export function updateVoxelPlayerPose(
  state: InternalVoxelCraftState,
  slot: RoomSlot,
  x: number,
  y: number,
  z: number,
  yaw: number,
  blockType?: number,
  armorType?: VoxelArmorType | null,
  sittingAt?: string | null,
): void {
  const p = state.players[slot];
  if (!p) return;
  if (Number.isFinite(x)) p.x = Math.max(-20, Math.min(VOXEL_PLOT_SIZE + 20, x));
  if (Number.isFinite(y)) p.y = Math.max(0, Math.min(VOXEL_MAX_HEIGHT + 12, y));
  if (Number.isFinite(z)) p.z = Math.max(-20, Math.min(VOXEL_PLOT_SIZE + 20, z));
  if (Number.isFinite(yaw)) p.yaw = yaw;
  if (typeof blockType === 'number' && blockType >= 1 && blockType <= MAX_VOXEL_BLOCK_ID) {
    p.blockType = blockType;
  }
  if (armorType === null) {
    p.armorType = null;
  } else if (armorType && VALID_ARMOR_TYPES.includes(armorType)) {
    p.armorType = armorType;
  }
  if (sittingAt === null) {
    p.sittingAt = null;
  } else if (typeof sittingAt === 'string' && sittingAt.length <= 24) {
    p.sittingAt = sittingAt;
  }
}

export function resolveVoxelBattleWinner(state: InternalVoxelCraftState): {
  winner: RoomSlot | 'draw';
  reason: string;
} {
  const entries = state.activeSlots.map((slot) => ({
    slot,
    nick: state.players[slot]?.nickname || `Người chơi ${slot + 1}`,
    placed: state.players[slot]?.placedCount ?? 0,
  }));
  if (entries.length === 0) {
    return {winner: 'draw', reason: `Hết 15 phút xây chủ đề "${state.theme || 'Tự do'}"!`};
  }
  entries.sort((a, b) => b.placed - a.placed);
  const top = entries[0];
  const tied = entries.filter((e) => e.placed === top.placed);
  if (tied.length > 1) {
    return {
      winner: 'draw',
      reason: `Hết 15 phút thi đấu chủ đề "${state.theme}" — Đồng hạng nhất (${top.placed} khối)!`,
    };
  }
  return {
    winner: top.slot,
    reason: `Hết 15 phút xây chủ đề "${state.theme}"! ${top.nick} dẫn đầu với ${top.placed} khối đóng góp.`,
  };
}

export function toPublicVoxelCraftState(state: InternalVoxelCraftState): VoxelCraftPublicState {
  return {
    activeSlots: [...state.activeSlots],
    mode: state.mode,
    theme: state.theme,
    maxDurationSec: state.maxDurationSec,
    remainingSec: state.remainingSec,
    plotSize: VOXEL_PLOT_SIZE,
    maxHeight: VOXEL_MAX_HEIGHT,
    blocksRle: encodeVoxelRle(state.grid),
    rev: state.rev,
    totalBlocks: state.totalBlocks,
    dayPhase: state.dayPhase,
    autoCycle: state.autoCycle,
    weatherKind: state.weatherKind,
    openKeys: Array.from(state.openKeys),
    blockFacings: {...state.blockFacings},
    furnaceStates: {...state.furnaceStates},
    armorStands: {...state.armorStands},
    players: {...state.players},
    lastEvent: state.lastEvent,
  };
}
