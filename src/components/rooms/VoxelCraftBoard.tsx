import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  ArrowUp,
  Box,
  Clock,
  Flame,
  Menu,
  Moon,
  Search,
  Shield,
  Sparkles,
  Sun,
  Trophy,
  Wifi,
  X,
} from 'lucide-react';
import {
  DEFAULT_HOTBAR_BLOCKS,
  MAX_VOXEL_BLOCK_ID,
  VOXEL_ARMOR_META,
  VOXEL_BLOCKS,
  VOXEL_CATEGORIES,
  VOXEL_FURNACE_RECIPES,
  VOXEL_WEATHER_META,
  getVoxelBlockDef,
  isArmorItemBlockId,
  isArmorStandBlockId,
  isCushionBlockId,
  isDoorBlockId,
  isFurnaceBlockId,
  isInteractiveAnyBlockId,
  isInteractiveToggleBlockId,
  isSlabBlockId,
  isStairsBlockId,
  isTorchBlockId,
  isTrapdoorBlockId,
  isWindowBlockId,
  type VoxelBlockCategory,
  type VoxelBlockDef,
} from '../../data/voxelBlocks';
import type {
  OnlineRoomState,
  RoomSlot,
  VoxelArmorType,
  VoxelFurnaceOre,
  VoxelFurnaceState,
  VoxelPlayerPose,
  VoxelWeatherKind,
} from '../../types/hub';
import {soundEngine} from '../../utils/soundEngine';
import {
  detectSoftwareWebGL,
  makeProceduralCanvasTexture,
  scheduleNextThreeFrame,
} from '../../utils/threeHelpers';

interface Props {
  state: OnlineRoomState;
  mySlot: RoomSlot;
  status: 'waiting' | 'playing' | 'finished';
  showNames: boolean;
  isHost?: boolean;
  onRegisterLiveListeners?: (
    poseCb: ((players: Record<number, VoxelPlayerPose>) => void) | null,
    envCb: ((env: {dayPhase?: number; weatherKind?: VoxelWeatherKind}) => void) | null,
  ) => void;
  onAction?: (payload: Record<string, unknown>) => void;
}

const MAX_INSTANCES_PER_TYPE = 14000;
const BREAK_HOLD_SEC = 0.38;
const INTERACT_REACH = 11.5;
const WEATHER_PARTICLE_COUNT = 760;

// Pre-allocated math helpers outside render loop (zero GC per frame)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vMove = new THREE.Vector3();
const _vLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _boxPlayer = new THREE.Box3();
const _boxBlock = new THREE.Box3();
const _instColor = new THREE.Color();
const _skyDay = new THREE.Color(0x5ec8f8);
const _skySunset = new THREE.Color(0xf4845f);
const _skyNight = new THREE.Color(0x090f1e);
const _skyCloudy = new THREE.Color(0x8ba3b8);
const _skyRain = new THREE.Color(0x4b5d73);
const _skySnow = new THREE.Color(0xb8cadb);
const _skyWork = new THREE.Color();
const _bestLanternDist = new Float64Array(6);
const _bestLanternIdx = new Int32Array(6);

function isNonOccludingVoxel(t: number): boolean {
  return (
    t === 15 ||
    t === 16 ||
    t === 17 ||
    t === 19 ||
    t === 29 ||
    isDoorBlockId(t) ||
    isWindowBlockId(t) ||
    isSlabBlockId(t) ||
    isStairsBlockId(t) ||
    isTorchBlockId(t) ||
    isTrapdoorBlockId(t) ||
    isCushionBlockId(t) ||
    isArmorStandBlockId(t)
  );
}

function isLightSourceVoxel(t: number): boolean {
  return (
    t === 19 ||
    t === 20 ||
    t === 21 ||
    t === 29 ||
    t === 37 ||
    t === 51 ||
    isTorchBlockId(t)
  );
}

function remapBoxUvY(geo: THREE.BufferGeometry, vMin: number, vMax: number): THREE.BufferGeometry {
  const uv = geo.attributes.uv;
  if (uv) {
    const span = vMax - vMin;
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, vMin + uv.getY(i) * span);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

function mergeVoxelParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    if (g !== p) p.dispose();
    return g;
  });
  const merged = mergeGeometries(nonIndexed, false);
  nonIndexed.forEach((g) => g.dispose());
  return merged ?? new THREE.BoxGeometry(1, 1, 1);
}

function decodeVoxelRleClient(
  rle: string | undefined,
  plotSize: number,
  maxHeight: number,
): Uint8Array | null {
  if (!rle || typeof rle !== 'string') return null;
  const totalLen = plotSize * maxHeight * plotSize;
  const grid = new Uint8Array(totalLen);
  const tokens = rle.split(',');
  let offset = 0;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const sep = tok.indexOf(':');
    if (sep <= 0) return null;
    const val = Number(tok.slice(0, sep));
    const count = Number(tok.slice(sep + 1));
    if (!Number.isInteger(val) || !Number.isInteger(count) || count <= 0) return null;
    if (offset + count > totalLen) return null;
    if (val > 0) grid.fill(val, offset, offset + count);
    offset += count;
  }
  return offset === totalLen ? grid : null;
}

function formatTimer(sec: number | null | undefined): string {
  if (typeof sec !== 'number' || !Number.isFinite(sec)) return '--:--';
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatMinecraftClock(dayPhase: number): {
  timeStr: string;
  label: string;
  isNight: boolean;
} {
  const dp = ((dayPhase % 1) + 1) % 1;
  const totalMin = Math.floor(((dp + 0.25) % 1) * 24 * 60);
  const hh = Math.floor(totalMin / 60) % 24;
  const mm = totalMin % 60;
  const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const isNight = dp > 0.52 && dp < 0.96;
  let label = 'Ban ngày';
  if (dp >= 0.95 || dp < 0.08) label = 'Bình minh';
  else if (dp >= 0.45 && dp <= 0.55) label = 'Hoàng hôn';
  else if (isNight) label = 'Ban đêm';
  return {timeStr, label, isNight};
}

function drawBlockTexture(ctx: CanvasRenderingContext2D, s: number, def: VoxelBlockDef) {
  const base = `#${def.colorHex.toString(16).padStart(6, '0')}`;
  const accent = `#${(def.accentHex ?? def.colorHex).toString(16).padStart(6, '0')}`;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);

  const unit = Math.max(1, s / 16);

  switch (def.pattern) {
    case 'grass': {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, base);
      grad.addColorStop(1, accent);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 42; i++) {
        const px = ((i * 37) % 16) * unit;
        const py = ((i * 53) % 16) * unit;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(6,78,59,0.28)';
        ctx.fillRect(px, py, unit * 1.1, unit * 1.8);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, 0, s, s * 0.1);
      break;
    }
    case 'dirt': {
      for (let i = 0; i < 38; i++) {
        const px = ((i * 41) % 14) * (s / 14);
        const py = ((i * 67) % 14) * (s / 14);
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.12)' : accent;
        ctx.fillRect(px, py, s / 12, s / 12);
      }
      break;
    }
    case 'sand':
    case 'red-sand': {
      for (let r = 0; r < 6; r++) {
        ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.14)' : accent;
        ctx.fillRect(0, r * (s / 6), s, s * 0.04);
      }
      for (let i = 0; i < 28; i++) {
        const px = ((i * 29) % 16) * unit;
        const py = ((i * 43) % 16) * unit;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(100,45,15,0.22)';
        ctx.fillRect(px, py, unit * 0.9, unit * 0.9);
      }
      break;
    }
    case 'snow':
    case 'quartz': {
      const grad = ctx.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, accent);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
      if (def.pattern === 'quartz') {
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.lineWidth = Math.max(1.5, s * 0.03);
        ctx.strokeRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84);
      } else {
        ctx.fillStyle = 'rgba(148,163,184,0.25)';
        for (let i = 0; i < 22; i++) {
          ctx.fillRect(((i * 31) % 12) * (s / 12), ((i * 59) % 12) * (s / 12), s / 14, s / 18);
        }
      }
      break;
    }
    case 'stone': {
      const grad = ctx.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, base);
      grad.addColorStop(1, accent);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 26; i++) {
        const px = ((i * 23) % 14) * (s / 14);
        const py = ((i * 47) % 14) * (s / 14);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)';
        ctx.fillRect(px, py, s / 8, s / 14);
      }
      ctx.strokeStyle = 'rgba(15,23,42,0.2)';
      ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.strokeRect(s * 0.14, s * 0.14, s * 0.72, s * 0.72);
      break;
    }
    case 'brick':
    case 'deepslate':
    case 'mud-bricks': {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, s, s);
      const rows = 4;
      const rowH = s / rows;
      const gap = Math.max(1.5, s * 0.035);
      for (let r = 0; r < rows; r++) {
        const offset = r % 2 === 0 ? 0 : s * 0.25;
        for (let c = -1; c < 3; c++) {
          const bx = offset + c * (s * 0.5) + gap * 0.5;
          const by = r * rowH + gap * 0.5;
          const bw = s * 0.5 - gap;
          const bh = rowH - gap;
          ctx.fillStyle =
            def.pattern === 'brick'
              ? (r + c) % 2 === 0
                ? base
                : '#b0352b'
              : (r + c) % 2 === 0
              ? base
              : accent;
          ctx.fillRect(bx, by, bw, bh);
          ctx.fillStyle = 'rgba(255,255,255,0.15)';
          ctx.fillRect(bx, by, bw, Math.max(1, bh * 0.16));
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(bx, by + bh - Math.max(1, bh * 0.15), bw, Math.max(1, bh * 0.15));
        }
      }
      break;
    }
    case 'tile': {
      const cols = 4;
      const colW = s / cols;
      for (let c = 0; c < cols; c++) {
        const g = ctx.createLinearGradient(c * colW, 0, (c + 1) * colW, 0);
        g.addColorStop(0, accent);
        g.addColorStop(0.45, base);
        g.addColorStop(1, accent);
        ctx.fillStyle = g;
        ctx.fillRect(c * colW, 0, colW, s);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let r = 1; r < 4; r++) {
        ctx.fillRect(0, (r * s) / 4, s, Math.max(1.5, s * 0.03));
      }
      break;
    }
    case 'planks':
    case 'bamboo': {
      const rows = 4;
      const rowH = s / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        const g = ctx.createLinearGradient(0, y, 0, y + rowH);
        g.addColorStop(0, 'rgba(255,255,255,0.12)');
        g.addColorStop(0.5, base);
        g.addColorStop(1, accent);
        ctx.fillStyle = base;
        ctx.fillRect(0, y, s, rowH);
        ctx.fillStyle = g;
        ctx.fillRect(0, y, s, rowH);
        if (def.pattern === 'bamboo') {
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          for (let c = 0; c < 4; c++) {
            if ((r + c) % 2 === 0) ctx.fillRect(c * (s / 4), y + 2, s / 4 - 2, rowH * 0.4);
          }
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(s * 0.08, y + rowH * 0.35, s * 0.42, Math.max(1, s * 0.018));
          ctx.fillRect(s * 0.56, y + rowH * 0.65, s * 0.32, Math.max(1, s * 0.018));
        }
        ctx.fillStyle = accent;
        ctx.fillRect(0, y, s, Math.max(1.5, s * 0.028));
        const jointX = r % 2 === 0 ? s * 0.36 : s * 0.72;
        ctx.fillRect(jointX, y, Math.max(1.5, s * 0.025), rowH);
      }
      break;
    }
    case 'log': {
      const bands = 8;
      for (let c = 0; c < bands; c++) {
        ctx.fillStyle = c % 2 === 0 ? base : accent;
        ctx.fillRect((c * s) / bands, 0, s / bands + 1, s);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      for (let i = 0; i < 12; i++) {
        ctx.fillRect(((i * 23) % 8) * (s / 8), ((i * 41) % 6) * (s / 6), s * 0.05, s * 0.22);
      }
      break;
    }
    case 'cobble': {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, s, s);
      const cells = 4;
      const cw = s / cells;
      const gap = Math.max(1.5, s * 0.03);
      for (let r = 0; r < cells; r++) {
        for (let c = 0; c < cells; c++) {
          const shade = (r * 3 + c * 5) % 3;
          ctx.fillStyle = shade === 0 ? base : shade === 1 ? '#8b95a3' : '#687382';
          const x = c * cw + gap;
          const y = r * cw + gap;
          const w = cw - gap * 2;
          ctx.fillRect(x, y, w, w);
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          ctx.fillRect(x, y, w, Math.max(1, w * 0.16));
        }
      }
      break;
    }
    case 'glass':
    case 'ice': {
      ctx.fillStyle = def.pattern === 'ice' ? 'rgba(186,230,253,0.72)' : 'rgba(186,230,253,0.34)';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(2, s * 0.06);
      ctx.strokeRect(s * 0.04, s * 0.04, s * 0.92, s * 0.92);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(1.5, s * 0.045);
      ctx.beginPath();
      ctx.moveTo(s * 0.18, s * 0.36);
      ctx.lineTo(s * 0.38, s * 0.16);
      ctx.moveTo(s * 0.22, s * 0.62);
      ctx.lineTo(s * 0.56, s * 0.24);
      ctx.moveTo(s * 0.64, s * 0.82);
      ctx.lineTo(s * 0.84, s * 0.62);
      ctx.stroke();
      break;
    }
    case 'lantern': {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(0, 0, s, s * 0.14);
      ctx.fillRect(0, s * 0.86, s, s * 0.14);
      const rg = ctx.createRadialGradient(s / 2, s / 2, s * 0.05, s / 2, s / 2, s * 0.45);
      rg.addColorStop(0, '#fef9c3');
      rg.addColorStop(0.55, '#fbbf24');
      rg.addColorStop(1, '#d97706');
      ctx.fillStyle = rg;
      ctx.fillRect(s * 0.1, s * 0.14, s * 0.8, s * 0.72);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = Math.max(1.5, s * 0.035);
      ctx.strokeRect(s * 0.1, s * 0.14, s * 0.8, s * 0.72);
      ctx.beginPath();
      ctx.moveTo(s * 0.5, s * 0.14);
      ctx.lineTo(s * 0.5, s * 0.86);
      ctx.moveTo(s * 0.1, s * 0.38);
      ctx.lineTo(s * 0.9, s * 0.38);
      ctx.moveTo(s * 0.1, s * 0.62);
      ctx.lineTo(s * 0.9, s * 0.62);
      ctx.stroke();
      break;
    }
    case 'glowstone':
    case 'sea-lantern':
    case 'shroomlight': {
      const rg = ctx.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s * 0.62);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.45, base);
      rg.addColorStop(1, accent);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(2, s * 0.05);
      ctx.strokeRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(1.5, s * 0.03);
      ctx.strokeRect(s * 0.24, s * 0.24, s * 0.52, s * 0.52);
      break;
    }
    case 'copper-bulb': {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = Math.max(2, s * 0.09);
      ctx.strokeRect(s * 0.05, s * 0.05, s * 0.9, s * 0.9);
      // Glowing center square bulb
      const rg = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.04, s * 0.5, s * 0.5, s * 0.34);
      rg.addColorStop(0, '#fffbeb');
      rg.addColorStop(0.6, accent);
      rg.addColorStop(1, '#c2410c');
      ctx.fillStyle = rg;
      ctx.fillRect(s * 0.24, s * 0.24, s * 0.52, s * 0.52);
      break;
    }
    case 'bulb-lamp': {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, s, s);
      const halo = ctx.createRadialGradient(s * 0.5, s * 0.55, s * 0.04, s * 0.5, s * 0.55, s * 0.48);
      halo.addColorStop(0, '#fffbeb');
      halo.addColorStop(0.45, '#fde047');
      halo.addColorStop(0.8, 'rgba(245,158,11,0.45)');
      halo.addColorStop(1, 'rgba(30,41,59,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(s * 0.34, s * 0.08, s * 0.32, s * 0.16);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.54, s * 0.27, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'torch':
    case 'soul-torch':
    case 'redstone-torch': {
      // Bottom 68%: Oak wood handle; Top 32%: Vibrant flame texture!
      ctx.fillStyle = base;
      ctx.fillRect(0, s * 0.3, s, s * 0.7);
      ctx.fillStyle = '#3f220e';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect((i * s) / 6, s * 0.35, s * 0.05, s * 0.6);
      }
      // Top glowing flame zone (UV y 0.70..1.0 corresponds to top y 0..0.30 in Canvas)
      const flameG = ctx.createLinearGradient(0, 0, 0, s * 0.32);
      flameG.addColorStop(0, '#ffffff');
      flameG.addColorStop(0.45, accent);
      flameG.addColorStop(1, def.emissiveHex ? `#${def.emissiveHex.toString(16).padStart(6, '0')}` : accent);
      ctx.fillStyle = flameG;
      ctx.fillRect(0, 0, s, s * 0.32);
      break;
    }
    case 'wood-door':
    case 'cherry-door': {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = base;
      ctx.fillRect(s * 0.09, s * 0.04, s * 0.82, s * 0.92);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(s * 0.36, s * 0.04, Math.max(1, s * 0.02), s * 0.92);
      ctx.fillRect(s * 0.64, s * 0.04, Math.max(1, s * 0.02), s * 0.92);
      ctx.fillStyle = accent;
      ctx.fillRect(s * 0.22, s * 0.12, s * 0.56, s * 0.28);
      ctx.fillStyle = def.pattern === 'cherry-door' ? '#fce7f3' : '#bae6fd';
      ctx.fillRect(s * 0.27, s * 0.15, s * 0.2, s * 0.22);
      ctx.fillRect(s * 0.53, s * 0.15, s * 0.2, s * 0.22);
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(2, s * 0.045);
      ctx.strokeRect(s * 0.22, s * 0.52, s * 0.56, s * 0.36);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(s * 0.77, s * 0.52, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'iron-door': {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, s, s);
      const metalGrad = ctx.createLinearGradient(0, 0, s, s);
      metalGrad.addColorStop(0, '#e2e8f0');
      metalGrad.addColorStop(0.5, base);
      metalGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = metalGrad;
      ctx.fillRect(s * 0.08, s * 0.04, s * 0.84, s * 0.92);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(s * 0.24, s * 0.14, s * 0.52, s * 0.24);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(s * 0.29, s * 0.18, s * 0.12, s * 0.16);
      ctx.fillRect(s * 0.44, s * 0.18, s * 0.12, s * 0.16);
      ctx.fillRect(s * 0.59, s * 0.18, s * 0.12, s * 0.16);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(2, s * 0.04);
      ctx.strokeRect(s * 0.2, s * 0.52, s * 0.6, s * 0.34);
      break;
    }
    case 'trapdoor':
    case 'iron-trapdoor': {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = base;
      ctx.fillRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8);
      // 4 classic Minecraft trapdoor cutouts
      ctx.fillStyle = 'rgba(15,23,42,0.45)';
      ctx.fillRect(s * 0.18, s * 0.18, s * 0.26, s * 0.26);
      ctx.fillRect(s * 0.56, s * 0.18, s * 0.26, s * 0.26);
      ctx.fillRect(s * 0.18, s * 0.56, s * 0.26, s * 0.26);
      ctx.fillRect(s * 0.56, s * 0.56, s * 0.26, s * 0.26);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = Math.max(1.5, s * 0.03);
      ctx.strokeRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8);
      break;
    }
    case 'wood-window':
    case 'modern-window': {
      const isModern = def.pattern === 'modern-window';
      ctx.fillStyle = isModern ? '#0f172a' : '#78350f';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(2, s * 0.05);
      ctx.strokeRect(s * 0.05, s * 0.05, s * 0.9, s * 0.9);
      const panes: Array<[number, number]> = [
        [0.12, 0.12],
        [0.54, 0.12],
        [0.12, 0.54],
        [0.54, 0.54],
      ];
      for (const [px, py] of panes) {
        const g = ctx.createLinearGradient(s * px, s * py, s * (px + 0.34), s * (py + 0.34));
        g.addColorStop(0, isModern ? 'rgba(224,242,254,0.88)' : 'rgba(186,230,253,0.92)');
        g.addColorStop(1, isModern ? 'rgba(56,189,248,0.68)' : 'rgba(96,165,250,0.72)');
        ctx.fillStyle = g;
        ctx.fillRect(s * px, s * py, s * 0.34, s * 0.34);
      }
      break;
    }
    case 'cushion':
    case 'sofa-cushion': {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(2, s * 0.06);
      ctx.strokeRect(s * 0.08, s * 0.08, s * 0.84, s * 0.84);
      // Quilted tuft cross lines + center button
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = Math.max(1.5, s * 0.025);
      ctx.beginPath();
      ctx.moveTo(s * 0.2, s * 0.2);
      ctx.lineTo(s * 0.8, s * 0.8);
      ctx.moveTo(s * 0.8, s * 0.2);
      ctx.lineTo(s * 0.2, s * 0.8);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.5, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'furnace': {
      // Sides & border cobble look; front face gets dedicated hearth texture in scene setup
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(0, 0, s, s);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#6b7280' : '#525b68';
          ctx.fillRect(c * (s / 4) + 2, r * (s / 4) + 2, s / 4 - 4, s / 4 - 4);
        }
      }
      ctx.fillStyle = '#111827';
      ctx.fillRect(s * 0.2, s * 0.22, s * 0.6, s * 0.18);
      const fireG = ctx.createRadialGradient(s * 0.5, s * 0.72, s * 0.04, s * 0.5, s * 0.72, s * 0.28);
      fireG.addColorStop(0, '#fef08a');
      fireG.addColorStop(0.55, '#f97316');
      fireG.addColorStop(1, '#7c2d12');
      ctx.fillStyle = fireG;
      ctx.fillRect(s * 0.22, s * 0.54, s * 0.56, s * 0.34);
      break;
    }
    case 'armor-stand': {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = base;
      ctx.fillRect(s * 0.14, s * 0.14, s * 0.72, s * 0.72);
      break;
    }
    case 'ore-block':
    case 'copper':
    case 'oxidized-copper':
    case 'amethyst':
    case 'prismarine': {
      const grad = ctx.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, base);
      grad.addColorStop(0.55, base);
      grad.addColorStop(1, accent);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(2, s * 0.07);
      ctx.strokeRect(s * 0.04, s * 0.04, s * 0.92, s * 0.92);
      if (def.pattern === 'amethyst') {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.moveTo(s * 0.5, s * 0.18);
        ctx.lineTo(s * 0.75, s * 0.5);
        ctx.lineTo(s * 0.5, s * 0.82);
        ctx.lineTo(s * 0.25, s * 0.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = Math.max(1.5, s * 0.03);
        ctx.strokeRect(s * 0.16, s * 0.16, s * 0.68, s * 0.68);
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(s * 0.22, s * 0.22, s * 0.28, s * 0.11);
      }
      break;
    }
    case 'sculk': {
      ctx.fillStyle = '#061520';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 32; i++) {
        const px = ((i * 29) % 14) * (s / 14);
        const py = ((i * 53) % 14) * (s / 14);
        ctx.fillStyle = i % 3 === 0 ? '#22d3ee' : i % 2 === 0 ? '#0e7490' : '#0f2d3f';
        ctx.fillRect(px, py, unit * 1.4, unit * 1.4);
      }
      break;
    }
    case 'netherrack':
    case 'obsidian': {
      for (let i = 0; i < 36; i++) {
        const px = ((i * 37) % 14) * (s / 14);
        const py = ((i * 61) % 14) * (s / 14);
        ctx.fillStyle = i % 3 === 0 ? accent : 'rgba(255,255,255,0.08)';
        ctx.fillRect(px, py, s / 9, s / 10);
      }
      break;
    }
    case 'cactus': {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = c % 2 === 0 ? base : accent;
        ctx.fillRect(c * (s / 6), 0, s / 6 + 1, s);
      }
      ctx.fillStyle = '#dcfce7';
      for (let i = 0; i < 16; i++) {
        ctx.fillRect(((i * 31) % 14) * (s / 14), ((i * 47) % 14) * (s / 14), unit * 0.9, unit * 0.9);
      }
      break;
    }
    case 'pumpkin': {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = c % 2 === 0 ? base : '#c2410c';
        ctx.fillRect(c * (s / 6), 0, s / 6 + 1, s);
      }
      // Carved Jack o'Lantern glowing smile
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(s * 0.24, s * 0.26, s * 0.16, s * 0.16);
      ctx.fillRect(s * 0.6, s * 0.26, s * 0.16, s * 0.16);
      ctx.fillRect(s * 0.22, s * 0.58, s * 0.56, s * 0.2);
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(s * 0.34, s * 0.58, s * 0.1, s * 0.08);
      ctx.fillRect(s * 0.56, s * 0.58, s * 0.1, s * 0.08);
      break;
    }
    case 'leaves':
    case 'moss': {
      for (let i = 0; i < 48; i++) {
        const px = ((i * 29) % 14) * (s / 14);
        const py = ((i * 47) % 14) * (s / 14);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.2)' : accent;
        ctx.fillRect(px, py, s / 10, s / 10);
      }
      break;
    }
    case 'water': {
      const wg = ctx.createLinearGradient(0, 0, 0, s);
      wg.addColorStop(0, base);
      wg.addColorStop(1, '#0284c7');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = accent;
      for (let r = 0; r < 5; r++) {
        ctx.fillRect(((r * 19) % 3) * (s * 0.14), r * (s / 5) + s * 0.06, s * 0.58, Math.max(1.5, s * 0.045));
      }
      break;
    }
    case 'wool':
    default: {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? base : accent;
          ctx.globalAlpha = (r + c) % 2 === 0 ? 1 : 0.32;
          ctx.fillRect(c * (s / 8), r * (s / 8), s / 8, s / 8);
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.24)';
  ctx.lineWidth = Math.max(1, s * 0.024);
  ctx.strokeRect(1, 1, s - 2, s - 2);
}

function drawMinecraftItemIcon(
  ctx: CanvasRenderingContext2D,
  s: number,
  def: VoxelBlockDef,
  faceCanvas: HTMLCanvasElement,
) {
  const f = faceCanvas.width;
  const fCtx = faceCanvas.getContext('2d');
  if (!fCtx) return;

  ctx.clearRect(0, 0, s, s);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  fCtx.imageSmoothingEnabled = false;

  // 1) Tall 2-Block Minecraft Door icon
  if (def.shape === 'door2') {
    const isIron = def.pattern === 'iron-door';
    const isCherry = def.pattern === 'cherry-door';
    const frameCol = isIron ? '#475569' : isCherry ? '#be185d' : '#5c3415';
    const bodyCol = isIron ? '#cbd5e1' : isCherry ? '#f9a8d4' : '#9c6130';
    const darkEdge = isIron ? '#334155' : isCherry ? '#831843' : '#3e210b';

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(s * 0.5, s * 0.91, s * 0.22, s * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tall 3D beveled side + slim front door silhouette
    ctx.fillStyle = darkEdge;
    ctx.fillRect(s * 0.63, s * 0.09, s * 0.07, s * 0.8);
    ctx.fillStyle = frameCol;
    ctx.fillRect(s * 0.3, s * 0.07, s * 0.35, s * 0.82);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(s * 0.34, s * 0.11, s * 0.27, s * 0.74);

    // Top 4-pane window cutout
    ctx.fillStyle = darkEdge;
    ctx.fillRect(s * 0.37, s * 0.15, s * 0.21, s * 0.26);
    ctx.fillStyle = isCherry ? '#fce7f3' : '#bae6fd';
    ctx.fillRect(s * 0.4, s * 0.18, s * 0.06, s * 0.1);
    ctx.fillRect(s * 0.49, s * 0.18, s * 0.06, s * 0.1);
    ctx.fillRect(s * 0.4, s * 0.3, s * 0.06, s * 0.08);
    ctx.fillRect(s * 0.49, s * 0.3, s * 0.06, s * 0.08);

    // Lower inset panel + brass knob
    ctx.strokeStyle = frameCol;
    ctx.lineWidth = Math.max(1.5, s * 0.03);
    ctx.strokeRect(s * 0.38, s * 0.5, s * 0.19, s * 0.3);
    ctx.fillStyle = isIron ? '#475569' : '#facc15';
    ctx.fillRect(s * 0.53, s * 0.46, s * 0.06, s * 0.05);
    ctx.restore();
    return;
  }

  // 2) Torch 3D slanted Minecraft icon
  if (def.shape === 'torch') {
    ctx.save();
    ctx.translate(s * 0.5, s * 0.56);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#5c3415';
    ctx.fillRect(-s * 0.06, -s * 0.1, s * 0.12, s * 0.44);
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(-s * 0.06, -s * 0.1, s * 0.05, s * 0.44);
    // Glowing flame tip
    const flameHex = def.pattern === 'soul-torch' ? '#38bdf8' : def.pattern === 'redstone-torch' ? '#ef4444' : '#f97316';
    const coreHex = def.pattern === 'soul-torch' ? '#e0f2fe' : def.pattern === 'redstone-torch' ? '#fecaca' : '#fef08a';
    const g = ctx.createRadialGradient(0, -s * 0.2, 1, 0, -s * 0.2, s * 0.22);
    g.addColorStop(0, coreHex);
    g.addColorStop(0.65, flameHex);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -s * 0.2, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flameHex;
    ctx.fillRect(-s * 0.08, -s * 0.26, s * 0.16, s * 0.16);
    ctx.fillStyle = coreHex;
    ctx.fillRect(-s * 0.04, -s * 0.22, s * 0.08, s * 0.09);
    ctx.restore();
    ctx.restore();
    return;
  }

  // 3) Lantern 3D Hanging Icon
  if (def.pattern === 'lantern') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(s * 0.5, s * 0.88, s * 0.22, s * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(2, s * 0.045);
    ctx.strokeRect(s * 0.43, s * 0.11, s * 0.14, s * 0.11);
    ctx.fillStyle = '#334155';
    ctx.fillRect(s * 0.33, s * 0.21, s * 0.34, s * 0.09);
    ctx.fillStyle = '#475569';
    ctx.fillRect(s * 0.27, s * 0.29, s * 0.46, s * 0.09);
    const g = ctx.createRadialGradient(s * 0.5, s * 0.56, s * 0.04, s * 0.5, s * 0.56, s * 0.24);
    g.addColorStop(0, '#fef9c3');
    g.addColorStop(0.65, '#fbbf24');
    g.addColorStop(1, '#d97706');
    ctx.fillStyle = g;
    ctx.fillRect(s * 0.31, s * 0.38, s * 0.38, s * 0.4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(s * 0.29, s * 0.38, s * 0.06, s * 0.4);
    ctx.fillRect(s * 0.65, s * 0.38, s * 0.06, s * 0.4);
    ctx.fillRect(s * 0.27, s * 0.78, s * 0.46, s * 0.09);
    ctx.restore();
    return;
  }

  // 4) Armor Stand 3D Icon
  if (def.shape === 'armor-stand') {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(s * 0.25, s * 0.79, s * 0.5, s * 0.1);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(s * 0.27, s * 0.77, s * 0.46, s * 0.04);
    // Upright wooden stand + crossbar shoulders
    ctx.fillStyle = '#8c5723';
    ctx.fillRect(s * 0.45, s * 0.14, s * 0.1, s * 0.64);
    ctx.fillStyle = '#c28749';
    ctx.fillRect(s * 0.24, s * 0.3, s * 0.52, s * 0.09);
    ctx.fillRect(s * 0.35, s * 0.5, s * 0.3, s * 0.08);
    ctx.fillRect(s * 0.44, s * 0.12, s * 0.12, s * 0.14);
    ctx.restore();
    return;
  }

  // 5) Wearable Armor Set Icon (3D Tunic / Chestplate silhouette + trim!)
  if (def.shape === 'armor-item') {
    const col = `#${def.colorHex.toString(16).padStart(6, '0')}`;
    const trim = `#${(def.accentHex ?? def.colorHex).toString(16).padStart(6, '0')}`;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(s * 0.5, s * 0.87, s * 0.28, s * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shoulders & Sleeves
    ctx.fillStyle = trim;
    ctx.fillRect(s * 0.14, s * 0.22, s * 0.72, s * 0.26);
    ctx.fillStyle = col;
    ctx.fillRect(s * 0.17, s * 0.25, s * 0.66, s * 0.2);
    // Main Chestplate body
    ctx.fillStyle = trim;
    ctx.fillRect(s * 0.26, s * 0.22, s * 0.48, s * 0.58);
    ctx.fillStyle = col;
    ctx.fillRect(s * 0.3, s * 0.26, s * 0.4, s * 0.5);
    // Neck collar cutout
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(s * 0.4, s * 0.2, s * 0.2, s * 0.11);
    // Highlight & gem chest clasp
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(s * 0.33, s * 0.34, s * 0.12, s * 0.28);
    ctx.fillStyle = trim;
    ctx.fillRect(s * 0.44, s * 0.39, s * 0.12, s * 0.1);
    ctx.restore();
    return;
  }

  // 6) Stairs 3D L-shape Isometric Icon
  if (def.shape === 'stairs') {
    const col = `#${def.colorHex.toString(16).padStart(6, '0')}`;
    const dark = `#${(def.accentHex ?? def.colorHex).toString(16).padStart(6, '0')}`;
    ctx.lineJoin = 'round';
    // Lower full-width base step
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.42);
    ctx.lineTo(s * 0.86, s * 0.56);
    ctx.lineTo(s * 0.5, s * 0.72);
    ctx.lineTo(s * 0.14, s * 0.56);
    ctx.closePath();
    ctx.fill();
    // Lower left & right side faces
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(s * 0.14, s * 0.56);
    ctx.lineTo(s * 0.5, s * 0.72);
    ctx.lineTo(s * 0.5, s * 0.9);
    ctx.lineTo(s * 0.14, s * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.72);
    ctx.lineTo(s * 0.86, s * 0.56);
    ctx.lineTo(s * 0.86, s * 0.74);
    ctx.lineTo(s * 0.5, s * 0.9);
    ctx.closePath();
    ctx.fill();
    // Upper back step
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.12);
    ctx.lineTo(s * 0.86, s * 0.27);
    ctx.lineTo(s * 0.68, s * 0.35);
    ctx.lineTo(s * 0.32, s * 0.2);
    ctx.closePath();
    ctx.fill();
    // Upper step front riser
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 0, 0, 0);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(s * 0.32, s * 0.2);
    ctx.lineTo(s * 0.68, s * 0.35);
    ctx.lineTo(s * 0.68, s * 0.54);
    ctx.lineTo(s * 0.32, s * 0.39);
    ctx.closePath();
    ctx.fill();
    // Upper right side
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(s * 0.68, s * 0.35);
    ctx.lineTo(s * 0.86, s * 0.27);
    ctx.lineTo(s * 0.86, s * 0.56);
    ctx.lineTo(s * 0.68, s * 0.63);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.55)';
    ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.strokeRect(0, 0, 0, 0);
    ctx.restore();
    return;
  }

  // 7) Isometric 3D Cubes (plus Half-Slabs, Trapdoors & Cushions scaled cleanly!)
  const isHalfFlat =
    def.shape === 'slab' || def.shape === 'trapdoor' || def.shape === 'cushion';
  const cx = s * 0.5;
  const cy = isHalfFlat ? s * 0.63 : s * 0.51;
  const rx = s * 0.38;
  const ry = s * 0.185;
  const vh =
    def.shape === 'trapdoor'
      ? s * 0.11
      : def.shape === 'slab' || def.shape === 'cushion'
      ? s * 0.2
      : def.shape === 'window'
      ? s * 0.41
      : s * 0.39;

  const drawFaceToIso = (
    drawFaceFn: () => void,
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    ft: number,
    shadeRgba: string | null,
    alpha = 1,
  ) => {
    fCtx.clearRect(0, 0, f, f);
    drawFaceFn();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.setTransform(a, b, c, d, e, ft);
    ctx.drawImage(faceCanvas, 0, 0);
    if (shadeRgba) {
      ctx.fillStyle = shadeRgba;
      ctx.fillRect(0, 0, f, f);
    }
    ctx.restore();
  };

  const drawTopFace = () => {
    if (def.pattern === 'log') {
      fCtx.fillStyle = '#4a2c14';
      fCtx.fillRect(0, 0, f, f);
      fCtx.fillStyle = '#cfa06b';
      fCtx.fillRect(3, 3, f - 6, f - 6);
      fCtx.strokeStyle = '#9c6b3b';
      fCtx.lineWidth = 2;
      fCtx.strokeRect(7, 7, f - 14, f - 14);
      fCtx.fillStyle = '#855326';
      fCtx.fillRect(12, 12, f - 24, f - 24);
      return;
    }
    if (def.pattern === 'furnace') {
      fCtx.fillStyle = '#6b7280';
      fCtx.fillRect(0, 0, f, f);
      fCtx.strokeStyle = '#374151';
      fCtx.lineWidth = 3;
      fCtx.strokeRect(3, 3, f - 6, f - 6);
      return;
    }
    drawBlockTexture(fCtx, f, def);
    fCtx.fillStyle = 'rgba(255,255,255,0.1)';
    fCtx.fillRect(0, 0, f, f);
  };

  const drawSideFace = (isFrontRight = false) => {
    if (def.pattern === 'grass') {
      fCtx.fillStyle = '#8b5a2b';
      fCtx.fillRect(0, 0, f, f);
      for (let i = 0; i < 24; i++) {
        fCtx.fillStyle = i % 3 === 0 ? '#6e431c' : '#9c6735';
        fCtx.fillRect(((i * 37) % 10) * (f / 10), f * 0.25 + ((i * 53) % 8) * (f / 11), f / 10, f / 10);
      }
      fCtx.fillStyle = '#34c759';
      fCtx.fillRect(0, 0, f, f * 0.26);
      return;
    }
    if (def.pattern === 'furnace' && isFrontRight) {
      fCtx.fillStyle = '#525b68';
      fCtx.fillRect(0, 0, f, f);
      return;
    }
    drawBlockTexture(fCtx, f, def);
  };

  const faceAlpha = def.transparent ? Math.max(0.72, def.opacity ?? 0.8) : 1;
  drawFaceToIso(drawTopFace, rx / f, ry / f, -rx / f, ry / f, cx, cy - ry * 2, null, faceAlpha);
  drawFaceToIso(() => drawSideFace(false), rx / f, ry / f, 0, vh / f, cx - rx, cy - ry, 'rgba(0,0,0,0.14)', faceAlpha);
  drawFaceToIso(() => drawSideFace(true), rx / f, -ry / f, 0, vh / f, cx, cy, 'rgba(0,0,0,0.32)', faceAlpha);

  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = Math.max(1, s * 0.022);
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry * 2);
  ctx.lineTo(cx + rx, cy - ry);
  ctx.lineTo(cx + rx, cy - ry + vh);
  ctx.lineTo(cx, cy + vh);
  ctx.lineTo(cx - rx, cy - ry + vh);
  ctx.lineTo(cx - rx, cy - ry);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, s * 0.016);
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy - ry);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + rx, cy - ry);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy + vh);
  ctx.stroke();

  ctx.restore();
}

function makeArmorGroup(armorType: VoxelArmorType): THREE.Group {
  const meta = VOXEL_ARMOR_META[armorType];
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: meta.primaryHex,
    roughness: armorType === 'leather' ? 0.8 : 0.25,
    metalness: armorType === 'leather' ? 0.05 : 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: meta.trimHex,
    roughness: 0.4,
    metalness: 0.5,
  });
  // Helmet
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.52), mainMat);
  helmet.position.set(0, 1.05, 0);
  // Chestplate + Pauldrons
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.64, 0.36), mainMat);
  chest.position.set(0, 0.56, 0);
  const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.36), trimMat);
  pauldronL.position.set(-0.42, 0.72, 0);
  const pauldronR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.36), trimMat);
  pauldronR.position.set(0.42, 0.72, 0);
  // Greaves
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.32), trimMat);
  legs.position.set(0, 0.02, 0);
  g.add(helmet, chest, pauldronL, pauldronR, legs);
  return g;
}

function buildRemotePlayerGroup(pose: VoxelPlayerPose, showName: boolean): THREE.Group {
  const group = new THREE.Group();
  const bodyColor = new THREE.Color(pose.color || '#0ea5e9');
  const headMat = new THREE.MeshStandardMaterial({color: 0xfde68a, roughness: 0.7, metalness: 0.05});
  const torsoMat = new THREE.MeshStandardMaterial({color: bodyColor, roughness: 0.55, metalness: 0.08});
  const limbMat = new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.85, metalness: 0.05});
  const eyeMat = new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.3});

  const legGeo = new THREE.BoxGeometry(0.24, 0.7, 0.26);
  const legL = new THREE.Mesh(legGeo, limbMat);
  legL.position.set(-0.14, 0.35, 0);
  const legR = new THREE.Mesh(legGeo, limbMat);
  legR.position.set(0.14, 0.35, 0);
  group.add(legL, legR);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.66, 0.3), torsoMat);
  torso.position.set(0, 1.03, 0);
  group.add(torso);

  const armGeo = new THREE.BoxGeometry(0.18, 0.62, 0.22);
  const armL = new THREE.Mesh(armGeo, torsoMat);
  armL.position.set(-0.39, 1.03, 0);
  const armR = new THREE.Mesh(armGeo, torsoMat);
  armR.position.set(0.39, 1.03, 0);
  group.add(armL, armR);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), headMat);
  head.position.set(0, 1.6, 0);
  const eyeGeo = new THREE.BoxGeometry(0.07, 0.07, 0.04);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.1, 1.62, -0.23);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.1, 1.62, -0.23);
  group.add(head, eyeL, eyeR);

  // Dynamic equipped armor overlay for remote players
  const armorHolder = new THREE.Group();
  armorHolder.name = 'armorHolder';
  armorHolder.position.set(0, 0.52, 0);
  group.add(armorHolder);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(12, 10, 232, 44, 16);
    ctx.fill();
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pose.nickname.slice(0, 16), 128, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, transparent: true}));
  sprite.position.set(0, 2.25, 0);
  sprite.scale.set(1.8, 0.45, 1);
  sprite.visible = showName;
  sprite.name = 'nameTag';
  group.add(sprite);

  return group;
}

const MinecraftBlock3DSpin: React.FC<{def: VoxelBlockDef}> = ({def}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 32;
    faceCanvas.height = 32;

    let rafId = 0;
    const start = performance.now();
    const renderSpin = (now: number) => {
      const t = (now - start) * 0.0018;
      const bob = Math.sin(t * 1.4) * 3.5;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(
        canvas.width / 2,
        canvas.height * 0.87,
        canvas.width * (0.28 - bob * 0.006),
        canvas.height * 0.075,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.translate(canvas.width / 2, canvas.height / 2 + bob);
      ctx.rotate(Math.sin(t * 0.9) * 0.07);
      ctx.translate(-canvas.width / 2, -canvas.height / 2);
      drawMinecraftItemIcon(ctx, canvas.width, def, faceCanvas);
      ctx.restore();
      rafId = requestAnimationFrame(renderSpin);
    };
    rafId = requestAnimationFrame(renderSpin);
    return () => cancelAnimationFrame(rafId);
  }, [def]);

  return (
    <canvas
      ref={canvasRef}
      width={92}
      height={92}
      className="w-[82px] h-[82px] sm:w-[92px] sm:h-[92px] shrink-0"
    />
  );
};

export const VoxelCraftBoard: React.FC<Props> = ({
  state,
  mySlot,
  status,
  showNames,
  isHost = false,
  onRegisterLiveListeners,
  onAction,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const vc = state.voxelCraft;

  const [hotbarSlots, setHotbarSlots] = useState<number[]>(DEFAULT_HOTBAR_BLOCKS);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);
  const [inventoryOpen, setInventoryOpen] = useState<boolean>(false);
  const [invCategory, setInvCategory] = useState<VoxelBlockCategory>('all');
  const [invSearch, setInvSearch] = useState<string>('');
  const [totalBlocks, setTotalBlocks] = useState<number>(vc?.totalBlocks ?? 0);
  const [dayPhase, setDayPhase] = useState<number>(vc?.dayPhase ?? 0.24);
  const [localRemainSec, setLocalRemainSec] = useState<number | null>(vc?.remainingSec ?? null);
  const [isTouchUi, setIsTouchUi] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  });
  const [pointerLocked, setPointerLocked] = useState<boolean>(false);
  const [breakProgress, setBreakProgress] = useState<number>(0);
  const [touchBreakPos, setTouchBreakPos] = useState<{x: number; y: number} | null>(null);
  const [weatherKind, setWeatherKind] = useState<VoxelWeatherKind>(vc?.weatherKind ?? 'clear');
  const [aimHint, setAimHint] = useState<string | null>(null);
  const [blockNameToast, setBlockNameToast] = useState<{id: number; seq: number; customText?: string} | null>(null);
  const blockToastTimerRef = useRef<number | null>(null);
  const blockToastSeqRef = useRef<number>(0);

  // Interactive Gameplay States: Worn Armor, Seated Cushion, Active Furnace Modal, Active Armor Stand Modal
  const [wornArmor, setWornArmor] = useState<VoxelArmorType | null>(null);
  const wornArmorRef = useRef<VoxelArmorType | null>(null);
  wornArmorRef.current = wornArmor;

  const [seatedInfo, setSeatedInfo] = useState<{key: string; blockName: string} | null>(null);
  const seatedPosRef = useRef<{x: number; y: number; z: number; key: string} | null>(null);

  const [activeFurnacePos, setActiveFurnacePos] = useState<{x: number; y: number; z: number; key: string} | null>(null);
  const [activeArmorStandPos, setActiveArmorStandPos] = useState<{x: number; y: number; z: number; key: string} | null>(null);
  const [furnaceMapSnap, setFurnaceMapSnap] = useState<Record<string, VoxelFurnaceState>>(
    vc?.furnaceStates ?? {},
  );
  const [armorStandMapSnap, setArmorStandMapSnap] = useState<Record<string, VoxelArmorType | null>>(
    vc?.armorStands ?? {},
  );

  // Pre-rendered 3D isometric Minecraft-style item icons for Hotbar & Creative Inventory
  const blockPreviewUrls = useMemo<Record<number, string>>(() => {
    if (typeof document === 'undefined') return {};
    const out: Record<number, string> = {};
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 32;
    faceCanvas.height = 32;
    const ctx = c.getContext('2d');
    if (!ctx) return out;
    for (const def of VOXEL_BLOCKS) {
      drawMinecraftItemIcon(ctx, 64, def, faceCanvas);
      out[def.id] = c.toDataURL();
    }
    return out;
  }, []);

  const showBlockSelectionName = useCallback((blockId: number, customText?: string) => {
    blockToastSeqRef.current += 1;
    setBlockNameToast({id: blockId, seq: blockToastSeqRef.current, customText});
    if (blockToastTimerRef.current !== null) {
      window.clearTimeout(blockToastTimerRef.current);
    }
    blockToastTimerRef.current = window.setTimeout(() => {
      setBlockNameToast(null);
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (blockToastTimerRef.current !== null) {
        window.clearTimeout(blockToastTimerRef.current);
      }
    };
  }, []);

  const equipArmorOnSelf = useCallback(
    (armor: VoxelArmorType | null) => {
      setWornArmor(armor);
      wornArmorRef.current = armor;
      soundEngine.playUiTap(armor ? 1.25 : 0.85);
      if (armor) {
        const m = VOXEL_ARMOR_META[armor];
        showBlockSelectionName(m.blockId, `${m.icon} Đã mặc ${m.name}!`);
      } else {
        showBlockSelectionName(68, 'Đã cởi giáp trên người');
      }
    },
    [showBlockSelectionName],
  );

  // Virtual Joystick visual state
  const [joyOffset, setJoyOffset] = useState<{x: number; y: number}>({x: 0, y: 0});
  const joyVecRef = useRef<{x: number; y: number}>({x: 0, y: 0});
  const joyTouchIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{x: number; y: number}>({x: 0, y: 0});
  const jumpQueuedRef = useRef<boolean>(false);

  const selectedBlockId = hotbarSlots[activeSlotIdx] ?? 1;
  const anyModalOpen = inventoryOpen || activeFurnacePos !== null || activeArmorStandPos !== null;

  // Refs for WebGL loop
  const selectedBlockRef = useRef<number>(selectedBlockId);
  selectedBlockRef.current = selectedBlockId;
  const hotbarSlotsRef = useRef<number[]>(hotbarSlots);
  hotbarSlotsRef.current = hotbarSlots;
  const activeSlotIdxRef = useRef<number>(activeSlotIdx);
  activeSlotIdxRef.current = activeSlotIdx;
  const anyModalOpenRef = useRef<boolean>(anyModalOpen);
  anyModalOpenRef.current = anyModalOpen;
  const statusRef = useRef(status);
  statusRef.current = status;
  const onActionRef = useRef(onAction);
  onActionRef.current = onAction;
  const showNamesRef = useRef(showNames);
  showNamesRef.current = showNames;
  const serverDayPhaseRef = useRef<number>(vc?.dayPhase ?? 0.24);
  const lastServerDayPhaseRef = useRef<number>(vc?.dayPhase ?? 0.24);
  const weatherKindRef = useRef<VoxelWeatherKind>(vc?.weatherKind ?? 'clear');
  const lastServerRleRef = useRef<string | undefined>(vc?.blocksRle);
  const lastServerMetaSigRef = useRef<string>('');
  const lastServerRevRef = useRef<number>(vc?.rev ?? 0);
  const pendingLocalOpsRef = useRef<number>(0);

  const standUpFromCushion = useCallback(() => {
    seatedPosRef.current = null;
    setSeatedInfo(null);
    soundEngine.playUiTap(1.06);
  }, []);

  // World sync refs between Three.js scene and React server snapshots
  const worldCtrlRef = useRef<{
    grid: Uint8Array;
    plotSize: number;
    maxHeight: number;
    rev: number;
    applyRemoteState: (
      nextGrid: Uint8Array | null,
      rev: number,
      openKeys?: string[],
      blockFacings?: Record<string, number>,
      furnaceStates?: Record<string, VoxelFurnaceState>,
      armorStands?: Record<string, VoxelArmorType | null>,
    ) => void;
    setLocalFurnace: (key: string, fState: VoxelFurnaceState) => void;
    setLocalArmorStand: (key: string, armor: VoxelArmorType | null) => void;
    syncPlayers: (players: Record<number, VoxelPlayerPose>) => void;
  } | null>(null);

  useEffect(() => {
    setLocalRemainSec(vc?.remainingSec ?? null);
  }, [vc?.remainingSec]);

  useEffect(() => {
    if (status !== 'playing' || vc?.mode !== 'battle') return;
    const iv = window.setInterval(() => {
      setLocalRemainSec((prev) => (typeof prev === 'number' && prev > 0 ? prev - 1 : prev));
    }, 1000);
    return () => clearInterval(iv);
  }, [status, vc?.mode]);

  // Register zero-render live pose & environment listeners from WebSocket
  useEffect(() => {
    if (!onRegisterLiveListeners) return;
    onRegisterLiveListeners(
      (players) => {
        worldCtrlRef.current?.syncPlayers(players);
      },
      (env) => {
        if (typeof env.dayPhase === 'number' && Math.abs(env.dayPhase - serverDayPhaseRef.current) > 0.025) {
          serverDayPhaseRef.current = env.dayPhase;
        }
        if (env.weatherKind) {
          weatherKindRef.current = env.weatherKind;
          setWeatherKind(env.weatherKind);
        }
      },
    );
    return () => {
      onRegisterLiveListeners(null, null);
    };
  }, [onRegisterLiveListeners]);

  // Apply remote block, door, furnace, armor stand & player updates ONLY when actually changed
  useEffect(() => {
    if (!vc || !worldCtrlRef.current) return;

    if (vc.dayPhase !== lastServerDayPhaseRef.current) {
      lastServerDayPhaseRef.current = vc.dayPhase;
      // Only correct sun clock if drifted by > 0.025 to prevent jarring sun snaps
      const diff = Math.abs(vc.dayPhase - serverDayPhaseRef.current);
      if (diff > 0.025 && diff < 0.975) {
        serverDayPhaseRef.current = vc.dayPhase;
        setDayPhase(vc.dayPhase);
      }
    }
    const nextWeather = vc.weatherKind ?? 'clear';
    if (nextWeather !== weatherKindRef.current) {
      weatherKindRef.current = nextWeather;
      setWeatherKind(nextWeather);
    }

    const metaSig = JSON.stringify([
      vc.openKeys ?? [],
      vc.blockFacings ?? {},
      vc.furnaceStates ?? {},
      vc.armorStands ?? {},
    ]);
    const rleChanged = vc.blocksRle !== lastServerRleRef.current;
    const metaChanged = metaSig !== lastServerMetaSigRef.current;
    const revReset = vc.rev < lastServerRevRef.current;

    if (vc.rev !== lastServerRevRef.current || rleChanged || metaChanged) {
      lastServerRevRef.current = vc.rev;
      lastServerRleRef.current = vc.blocksRle;
      lastServerMetaSigRef.current = metaSig;

      setTotalBlocks(vc.totalBlocks);
      if (vc.furnaceStates) setFurnaceMapSnap({...vc.furnaceStates});
      if (vc.armorStands) setArmorStandMapSnap({...vc.armorStands});

      const isSoloLocalEcho = !revReset && vc.mode === 'solo' && pendingLocalOpsRef.current > 0;
      if (isSoloLocalEcho) {
        pendingLocalOpsRef.current = Math.max(0, pendingLocalOpsRef.current - 1);
      } else if (revReset || rleChanged || metaChanged) {
        if (pendingLocalOpsRef.current > 0) {
          pendingLocalOpsRef.current = Math.max(0, pendingLocalOpsRef.current - 1);
        }
        const decoded =
          revReset || rleChanged
            ? decodeVoxelRleClient(vc.blocksRle, vc.plotSize, vc.maxHeight)
            : null;
        worldCtrlRef.current.applyRemoteState(
          decoded,
          vc.rev,
          vc.openKeys,
          vc.blockFacings,
          vc.furnaceStates,
          vc.armorStands,
        );
      }
    }

    worldCtrlRef.current.syncPlayers(vc.players);
  }, [vc]);

  useEffect(() => {
    if (vc && worldCtrlRef.current) {
      worldCtrlRef.current.syncPlayers(vc.players);
    }
  }, [showNames, vc]);

  // Global E key & 1-9 hotbar shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.code === 'Escape') {
          setInventoryOpen(false);
          setActiveFurnacePos(null);
          setActiveArmorStandPos(null);
        }
        return;
      }
      if (e.code === 'KeyE') {
        e.preventDefault();
        setActiveFurnacePos(null);
        setActiveArmorStandPos(null);
        setInventoryOpen((prev) => {
          const next = !prev;
          if (next && document.pointerLockElement) {
            document.exitPointerLock?.();
          }
          soundEngine.playUiTap(next ? 1.12 : 0.94);
          return next;
        });
      } else if (e.code === 'Escape') {
        setInventoryOpen(false);
        setActiveFurnacePos(null);
        setActiveArmorStandPos(null);
      } else if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        setActiveSlotIdx(idx);
        const pickedId = hotbarSlotsRef.current[idx] ?? 1;
        showBlockSelectionName(pickedId);
        soundEngine.playUiTap(1.0 + idx * 0.02);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showBlockSelectionName]);

  // Main Three.js Open World Setup (Mounted ONCE)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const plotSize = vc?.plotSize ?? 80;
    const maxHeight = vc?.maxHeight ?? 40;
    const totalLen = plotSize * maxHeight * plotSize;

    const width = Math.max(320, container.clientWidth || 720);
    const height = Math.max(380, container.clientHeight || 520);

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'default' : 'high-performance',
      stencil: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x5ec8f8);
    scene.fog = new THREE.FogExp2(0x5ec8f8, 0.0085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 320);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.85);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xfff1d6, 1.4);
    dirLight.position.set(plotSize * 0.8, 55, plotSize * 0.3);
    scene.add(dirLight);

    // Pool of dynamic colored PointLights (supports warm amber, cyan soul flame, redstone, furnace orange!)
    const lanternLightPool: THREE.PointLight[] = [];
    for (let i = 0; i < 6; i++) {
      const pl = new THREE.PointLight(0xffb74d, 0, 14, 1.55);
      pl.visible = false;
      scene.add(pl);
      lanternLightPool.push(pl);
    }

    // Night Starfield
    const starPositions = new Float32Array(450 * 3);
    for (let i = 0; i < 450; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 210;
      starPositions[i * 3] = plotSize / 2 + r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = 20 + r * Math.cos(phi);
      starPositions[i * 3 + 2] = plotSize / 2 + r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.5,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Weather Particles
    const weatherPositions = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    const weatherDrift = new Float32Array(WEATHER_PARTICLE_COUNT);
    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      weatherPositions[i * 3] = (Math.random() - 0.5) * 38;
      weatherPositions[i * 3 + 1] = Math.random() * 22;
      weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 38;
      weatherDrift[i] = Math.random() * Math.PI * 2;
    }
    const weatherGeo = new THREE.BufferGeometry();
    const weatherPosAttr = new THREE.BufferAttribute(weatherPositions, 3);
    weatherPosAttr.setUsage(THREE.DynamicDrawUsage);
    weatherGeo.setAttribute('position', weatherPosAttr);
    const weatherMat = new THREE.PointsMaterial({
      color: 0xcbe7ff,
      size: 0.22,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.frustumCulled = false;
    weatherPoints.visible = false;
    scene.add(weatherPoints);

    // Expansive Open World Surrounding Terrain
    const valleyTex = makeProceduralCanvasTexture(
      128,
      (ctx, s) => {
        ctx.fillStyle = '#3bb55d';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#2fa14f';
        for (let i = 0; i < 24; i++) {
          ctx.fillRect(((i * 31) % 8) * (s / 8), ((i * 59) % 8) * (s / 8), s / 8, s / 8);
        }
      },
      {repeat: [64, 64]},
    );
    valleyTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const valleyGround = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520),
      new THREE.MeshStandardMaterial({map: valleyTex, roughness: 0.94, metalness: 0.0}),
    );
    valleyGround.rotation.x = -Math.PI / 2;
    valleyGround.position.set(plotSize / 2, 0.98, plotSize / 2);
    valleyGround.receiveShadow = true;
    scene.add(valleyGround);

    const hillGeo = new THREE.ConeGeometry(28, 34, 6);
    const hillMat = new THREE.MeshStandardMaterial({color: 0x3b8259, roughness: 0.92, flatShading: true});
    const hillMesh = new THREE.InstancedMesh(hillGeo, hillMat, 28);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const dist = plotSize * 0.85 + 65 + (i % 3) * 26;
      const scaleH = 0.7 + ((i * 37) % 10) * 0.14;
      _dummy.position.set(plotSize / 2 + Math.cos(a) * dist, 15 * scaleH, plotSize / 2 + Math.sin(a) * dist);
      _dummy.scale.set(1.1 + (i % 4) * 0.35, scaleH, 1.1 + ((i + 2) % 4) * 0.35);
      _dummy.rotation.y = a;
      _dummy.updateMatrix();
      hillMesh.setMatrixAt(i, _dummy.matrix);
    }
    hillMesh.instanceMatrix.needsUpdate = true;
    hillMesh.computeBoundingSphere();
    scene.add(hillMesh);

    const outerTreeCount = 48;
    const outerTrunk = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.1, 4.2, 1.1),
      new THREE.MeshStandardMaterial({color: 0x6b4423, roughness: 0.88}),
      outerTreeCount,
    );
    const outerLeaf = new THREE.InstancedMesh(
      new THREE.BoxGeometry(3.6, 3.2, 3.6),
      new THREE.MeshStandardMaterial({color: 0x2ca048, roughness: 0.86}),
      outerTreeCount,
    );
    for (let i = 0; i < outerTreeCount; i++) {
      const a = (i / outerTreeCount) * Math.PI * 2 + 0.12;
      const dist = plotSize * 0.65 + 14 + ((i * 17) % 38);
      const tx = plotSize / 2 + Math.cos(a) * dist;
      const tz = plotSize / 2 + Math.sin(a) * dist;
      const sc = 0.85 + ((i * 13) % 10) * 0.03;
      _dummy.scale.set(sc, sc, sc);
      _dummy.rotation.y = (i * 0.6) % Math.PI;
      _dummy.position.set(tx, 1.0 + 2.1 * sc, tz);
      _dummy.updateMatrix();
      outerTrunk.setMatrixAt(i, _dummy.matrix);
      _dummy.position.set(tx, 1.0 + 4.8 * sc, tz);
      _dummy.updateMatrix();
      outerLeaf.setMatrixAt(i, _dummy.matrix);
    }
    outerTrunk.instanceMatrix.needsUpdate = true;
    outerLeaf.instanceMatrix.needsUpdate = true;
    outerTrunk.computeBoundingSphere();
    outerLeaf.computeBoundingSphere();
    scene.add(outerTrunk, outerLeaf);

    const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(plotSize, 0.1, plotSize));
    const borderLines = new THREE.LineSegments(
      borderGeo,
      new THREE.LineBasicMaterial({color: 0xfacc15, transparent: true, opacity: 0.55}),
    );
    borderLines.position.set(plotSize / 2, 2.02, plotSize / 2);
    scene.add(borderLines);

    // Build Crisp Minecraft 3D Procedural Textures, Multi-Face Materials & Custom 3D Block Models
    const blockTextures: THREE.CanvasTexture[] = [];
    const blockMaterialsList: THREE.Material[] = [];
    const blockMeshMaterials: Array<THREE.Material | THREE.Material[]> = [];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const makeBlockTex = (drawFn: (ctx: CanvasRenderingContext2D, s: number) => void) => {
      const t = makeProceduralCanvasTexture(128, drawFn, {pixelated: true});
      t.minFilter = THREE.NearestFilter;
      t.magFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.anisotropy = maxAniso;
      blockTextures.push(t);
      return t;
    };

    const grassTopTex = makeBlockTex((ctx, s) => drawBlockTexture(ctx, s, getVoxelBlockDef(1)));
    const dirtTex = makeBlockTex((ctx, s) => drawBlockTexture(ctx, s, getVoxelBlockDef(2)));
    const grassSideTex = makeBlockTex((ctx, s) => {
      drawBlockTexture(ctx, s, getVoxelBlockDef(2));
      ctx.fillStyle = '#34c759';
      ctx.fillRect(0, 0, s, s * 0.24);
      ctx.fillStyle = '#22a847';
      const step = s / 8;
      for (let c = 0; c < 8; c++) {
        const drop = ((c * 3 + 1) % 3) * (s * 0.045) + s * 0.03;
        ctx.fillRect(c * step, s * 0.2, step, drop);
      }
    });
    const logRingTex = makeBlockTex((ctx, s) => {
      ctx.fillStyle = '#4a2c14';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#cfa06b';
      ctx.fillRect(s * 0.09, s * 0.09, s * 0.82, s * 0.82);
      ctx.strokeStyle = '#9c6b3b';
      ctx.lineWidth = Math.max(2, s * 0.055);
      ctx.strokeRect(s * 0.21, s * 0.21, s * 0.58, s * 0.58);
      ctx.fillStyle = '#855326';
      ctx.fillRect(s * 0.37, s * 0.37, s * 0.26, s * 0.26);
    });
    const furnaceSideTex = makeBlockTex((ctx, s) => {
      drawBlockTexture(ctx, s, getVoxelBlockDef(3));
    });
    const furnaceTopTex = makeBlockTex((ctx, s) => {
      drawBlockTexture(ctx, s, getVoxelBlockDef(4));
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(s * 0.28, s * 0.28, s * 0.44, s * 0.44);
    });
    const pumpkinPlainTex = makeBlockTex((ctx, s) => {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, 0, s, s);
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = c % 2 === 0 ? '#ea580c' : '#c2410c';
        ctx.fillRect(c * (s / 6), 0, s / 6 + 1, s);
      }
    });

    const grassTopMat = new THREE.MeshLambertMaterial({map: grassTopTex});
    const grassSideMat = new THREE.MeshLambertMaterial({map: grassSideTex});
    const dirtMat = new THREE.MeshLambertMaterial({map: dirtTex});
    const logRingMat = new THREE.MeshLambertMaterial({map: logRingTex});
    const furnaceSideMat = new THREE.MeshLambertMaterial({map: furnaceSideTex});
    const furnaceTopMat = new THREE.MeshLambertMaterial({map: furnaceTopTex});
    const pumpkinPlainMat = new THREE.MeshLambertMaterial({map: pumpkinPlainTex});
    blockMaterialsList.push(
      grassTopMat,
      grassSideMat,
      dirtMat,
      logRingMat,
      furnaceSideMat,
      furnaceTopMat,
      pumpkinPlainMat,
    );

    for (let id = 1; id <= MAX_VOXEL_BLOCK_ID; id++) {
      const def = getVoxelBlockDef(id);
      const tex = makeBlockTex((ctx, s) => drawBlockTexture(ctx, s, def));

      // Emissive map for torches so wooden handle stays dark while ONLY flame glows brightly!
      let torchEmissiveMap: THREE.CanvasTexture | undefined;
      if (isTorchBlockId(id)) {
        const flameCol = `#${(def.emissiveHex ?? 0xff9f2e).toString(16).padStart(6, '0')}`;
        torchEmissiveMap = makeBlockTex((ctx, s) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, s * 0.32, s, s * 0.68);
          ctx.fillStyle = flameCol;
          ctx.fillRect(0, 0, s, s * 0.32);
        });
      }

      const needsStandard =
        Boolean(def.transparent) ||
        Boolean(def.emissiveHex) ||
        def.metalness > 0.25 ||
        isInteractiveToggleBlockId(id) ||
        isFurnaceBlockId(id) ||
        isTorchBlockId(id);

      const mat = needsStandard
        ? new THREE.MeshStandardMaterial({
            map: tex,
            roughness: def.roughness,
            metalness: def.metalness,
            emissive: def.emissiveHex ? new THREE.Color(def.emissiveHex) : new THREE.Color(0x000000),
            emissiveIntensity: def.emissiveIntensity ?? 0,
            emissiveMap: torchEmissiveMap,
            transparent: Boolean(def.transparent),
            opacity: def.opacity ?? 1,
            depthWrite: def.transparent ? false : true,
            envMapIntensity: 0.45,
          })
        : new THREE.MeshLambertMaterial({
            map: tex,
          });
      blockMaterialsList.push(mat);

      if (id === 1) {
        blockMeshMaterials.push([grassSideMat, grassSideMat, grassTopMat, dirtMat, grassSideMat, grassSideMat]);
      } else if (id === 5) {
        blockMeshMaterials.push([mat, mat, logRingMat, logRingMat, mat, mat]);
      } else if (id === 51) {
        blockMeshMaterials.push([pumpkinPlainMat, pumpkinPlainMat, pumpkinPlainMat, pumpkinPlainMat, mat, pumpkinPlainMat]);
      } else if (id === 67) {
        blockMeshMaterials.push([furnaceSideMat, furnaceSideMat, furnaceTopMat, furnaceTopMat, mat, furnaceSideMat]);
      } else {
        blockMeshMaterials.push(mat);
      }
    }

    // Custom 3D Minecraft Block Geometries (zero GC during play)
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    // 3D Lantern (19)
    const lanternGeo = mergeVoxelParts([
      new THREE.BoxGeometry(0.44, 0.08, 0.44).translate(0, -0.46, 0),
      new THREE.BoxGeometry(0.38, 0.48, 0.38).translate(0, -0.18, 0),
      new THREE.BoxGeometry(0.46, 0.09, 0.46).translate(0, 0.1, 0),
      new THREE.BoxGeometry(0.28, 0.11, 0.28).translate(0, 0.2, 0),
      new THREE.BoxGeometry(0.05, 0.18, 0.05).translate(-0.08, 0.34, 0),
      new THREE.BoxGeometry(0.05, 0.18, 0.05).translate(0.08, 0.34, 0),
      new THREE.BoxGeometry(0.21, 0.05, 0.05).translate(0, 0.42, 0),
    ]);

    // 3D Bulb Lamp (29)
    const bulbLampGeo = mergeVoxelParts([
      new THREE.CylinderGeometry(0.14, 0.17, 0.18, 8).translate(0, 0.41, 0),
      new THREE.CylinderGeometry(0.08, 0.11, 0.12, 8).translate(0, 0.26, 0),
      new THREE.BoxGeometry(0.44, 0.42, 0.44).translate(0, 0.0, 0),
      new THREE.BoxGeometry(0.34, 0.5, 0.34).translate(0, 0.0, 0),
    ]);

    // Tall 2-Block Hinged 3D Door Model (30, 31, 34): spans full 2.0m height from y-0.5 to y+1.5!
    const door2Geo = mergeVoxelParts([
      new THREE.BoxGeometry(0.98, 2.0, 0.18).translate(0.41, 0.5, 0),
      new THREE.BoxGeometry(0.12, 0.08, 0.25).translate(0.76, 0.44, 0),
      new THREE.BoxGeometry(0.1, 0.14, 0.22).translate(-0.03, 1.25, 0),
      new THREE.BoxGeometry(0.1, 0.14, 0.22).translate(-0.03, 0.5, 0),
      new THREE.BoxGeometry(0.1, 0.14, 0.22).translate(-0.03, -0.25, 0),
    ]);

    // Hinged 3D Window Sash (32, 33)
    const windowGeo = mergeVoxelParts([
      new THREE.BoxGeometry(0.98, 1.0, 0.16).translate(0.41, 0, 0),
      new THREE.BoxGeometry(1.0, 0.09, 0.24).translate(0.41, -0.45, 0),
      new THREE.BoxGeometry(1.0, 0.09, 0.24).translate(0.41, 0.45, 0),
    ]);

    // Half-Height 3D Slab (52..55)
    const slabGeo = new THREE.BoxGeometry(1.0, 0.5, 1.0).translate(0, -0.25, 0);

    // 3D Stepped Stairs (56..59) - lower base + upper back step (faces +Z front)
    const stairsGeo = mergeVoxelParts([
      new THREE.BoxGeometry(1.0, 0.5, 1.0).translate(0, -0.25, 0),
      new THREE.BoxGeometry(1.0, 0.5, 0.5).translate(0, 0.25, -0.25),
    ]);

    // 3D Torch (60..62) - oak shaft mapped to bottom wood UVs, flame cube mapped to glowing top flame UVs!
    const torchGeo = mergeVoxelParts([
      remapBoxUvY(new THREE.BoxGeometry(0.14, 0.58, 0.14).translate(0, -0.21, 0), 0.04, 0.62),
      remapBoxUvY(new THREE.BoxGeometry(0.18, 0.18, 0.18).translate(0, 0.16, 0), 0.72, 0.98),
    ]);

    // Hinged 3D Trapdoor (63, 64) pivoted at hinge edge (0, 0, 0) so X-rotation lifts straight up!
    const trapdoorGeo = mergeVoxelParts([
      new THREE.BoxGeometry(0.96, 0.14, 0.96).translate(0, 0, 0.46),
      new THREE.BoxGeometry(0.14, 0.18, 0.12).translate(-0.32, 0, 0.02),
      new THREE.BoxGeometry(0.14, 0.18, 0.12).translate(0.32, 0, 0.02),
      new THREE.BoxGeometry(0.22, 0.06, 0.08).translate(0, 0.09, 0.78),
    ]);

    // Plush Quilted Floor Cushion (65)
    const cushionGeo = mergeVoxelParts([
      new THREE.BoxGeometry(0.9, 0.08, 0.9).translate(0, -0.46, 0),
      new THREE.BoxGeometry(0.84, 0.24, 0.84).translate(0, -0.3, 0),
      new THREE.BoxGeometry(0.18, 0.05, 0.18).translate(0, -0.17, 0),
    ]);

    // Plush Armchair Sofa Cushion (66)
    const sofaCushionGeo = mergeVoxelParts([
      new THREE.BoxGeometry(0.9, 0.1, 0.86).translate(0, -0.45, 0),
      new THREE.BoxGeometry(0.82, 0.24, 0.78).translate(0, -0.28, 0.03),
      new THREE.BoxGeometry(0.88, 0.56, 0.2).translate(0, 0.1, -0.32),
      new THREE.BoxGeometry(0.16, 0.34, 0.72).translate(-0.38, -0.1, -0.02),
      new THREE.BoxGeometry(0.16, 0.34, 0.72).translate(0.38, -0.1, -0.02),
    ]);

    // 3D Wooden Armor Stand on Stone Base (68)
    const armorStandGeo = mergeVoxelParts([
      new THREE.BoxGeometry(0.76, 0.12, 0.76).translate(0, -0.44, 0),
      new THREE.BoxGeometry(0.14, 1.38, 0.14).translate(0, 0.28, 0),
      new THREE.BoxGeometry(0.84, 0.14, 0.16).translate(0, 0.78, 0),
      new THREE.BoxGeometry(0.54, 0.12, 0.14).translate(0, 0.34, 0),
      new THREE.BoxGeometry(0.14, 0.28, 0.14).translate(0, 1.02, 0),
    ]);

    const getGeometryForBlock = (id: number): THREE.BufferGeometry => {
      if (id === 19) return lanternGeo;
      if (id === 29) return bulbLampGeo;
      if (isDoorBlockId(id)) return door2Geo;
      if (isWindowBlockId(id)) return windowGeo;
      if (isSlabBlockId(id)) return slabGeo;
      if (isStairsBlockId(id)) return stairsGeo;
      if (isTorchBlockId(id)) return torchGeo;
      if (isTrapdoorBlockId(id)) return trapdoorGeo;
      if (id === 65) return cushionGeo;
      if (id === 66) return sofaCushionGeo;
      if (isArmorStandBlockId(id)) return armorStandGeo;
      return boxGeo;
    };

    const instancedMeshes: THREE.InstancedMesh[] = [];
    for (let i = 0; i < blockMeshMaterials.length; i++) {
      const id = i + 1;
      const cap = id <= 15 || id === 28 ? 8500 : 1800;
      const im = new THREE.InstancedMesh(
        getGeometryForBlock(id),
        blockMeshMaterials[i],
        Math.min(MAX_INSTANCES_PER_TYPE, cap),
      );
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.visible = false;
      im.count = 0;
      scene.add(im);
      instancedMeshes.push(im);
    }

    // Highlight wireframe cube (scales to 1x2x1 automatically for 2-tall doors!)
    const targetHighlight = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)),
      new THREE.LineBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.85}),
    );
    targetHighlight.visible = false;
    scene.add(targetHighlight);

    // Block break particles
    const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const particleMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.8});
    const particles: Array<{mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number}> = [];

    const spawnBreakParticles = (bx: number, by: number, bz: number, blockId: number) => {
      const def = getVoxelBlockDef(blockId);
      const col = def.colorHex;
      for (let i = 0; i < 8; i++) {
        const mat = particleMat.clone();
        mat.color.setHex(col);
        const m = new THREE.Mesh(particleGeo, mat);
        m.position.set(
          bx + 0.25 + Math.random() * 0.5,
          by + 0.25 + Math.random() * 0.5,
          bz + 0.25 + Math.random() * 0.5,
        );
        scene.add(m);
        particles.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 3.8,
          vy: 1.5 + Math.random() * 3.2,
          vz: (Math.random() - 0.5) * 3.8,
          life: 0.45,
        });
      }
    };

    // Grid, Metadata & Interactive 3D State
    let gridData =
      decodeVoxelRleClient(vc?.blocksRle, plotSize, maxHeight) ?? new Uint8Array(totalLen);
    let currentRev = vc?.rev ?? 0;
    const openSet = new Set<string>(vc?.openKeys ?? []);
    const facingMap = new Map<string, number>(
      Object.entries(vc?.blockFacings ?? {}).map(([k, v]) => [k, Number(v) & 3]),
    );
    const furnaceMap = new Map<string, VoxelFurnaceState>(
      Object.entries(vc?.furnaceStates ?? {}),
    );
    const armorStandMap = new Map<string, VoxelArmorType | null>(
      Object.entries(vc?.armorStands ?? {}),
    );
    const doorAngles = new Map<string, number>();

    // Pooled 3D Armor visual meshes mounted atop occupied Armor Stands
    const armorStandVisuals = new Map<string, {armor: VoxelArmorType; group: THREE.Group}>();
    const syncArmorStandVisuals = () => {
      for (const [k, rec] of armorStandVisuals.entries()) {
        const desired = armorStandMap.get(k) ?? null;
        if (!desired || desired !== rec.armor) {
          scene.remove(rec.group);
          armorStandVisuals.delete(k);
        }
      }
      for (const [k, desired] of armorStandMap.entries()) {
        if (!desired) continue;
        const [xs, ys, zs] = k.split(',');
        const bx = Number(xs);
        const by = Number(ys);
        const bz = Number(zs);
        if (!Number.isInteger(bx) || !Number.isInteger(by) || !Number.isInteger(bz)) continue;
        const idx = bx + bz * plotSize + by * (plotSize * plotSize);
        if (!isArmorStandBlockId(gridData[idx])) continue;

        let rec = armorStandVisuals.get(k);
        if (!rec) {
          const grp = makeArmorGroup(desired);
          scene.add(grp);
          rec = {armor: desired, group: grp};
          armorStandVisuals.set(k, rec);
        }
        const fYaw = ((facingMap.get(k) ?? 0) * Math.PI) / 2;
        rec.group.position.set(bx + 0.5, by + 0.5, bz + 0.5);
        rec.group.rotation.y = fYaw;
      }
    };

    interface InteractiveRenderEntry {
      key: string;
      bType: number;
      kind: 'door2' | 'window' | 'trapdoor';
      instIdx: number;
      hingeX: number;
      hingeY: number;
      hingeZ: number;
      baseYaw: number;
      openDelta: number;
    }
    const interactiveEntries: InteractiveRenderEntry[] = [];
    const lanternCoords: Array<[number, number, number, number]> = [];
    let maxBuiltY = maxHeight - 1;

    const recomputeMaxBuiltY = () => {
      const strideY = plotSize * plotSize;
      for (let y = maxHeight - 1; y >= 1; y--) {
        const start = y * strideY;
        const end = start + strideY;
        for (let i = start; i < end; i++) {
          if (gridData[i] !== 0) {
            maxBuiltY = y;
            return;
          }
        }
      }
      maxBuiltY = 1;
    };
    recomputeMaxBuiltY();

    const isSolidNeighbor = (x: number, y: number, z: number): boolean => {
      if (x < 0 || x >= plotSize || z < 0 || z >= plotSize || y < 0 || y >= maxHeight) return false;
      const b = gridData[x + z * plotSize + y * (plotSize * plotSize)];
      return b > 0 && !isNonOccludingVoxel(b);
    };

    const isBlockHiddenByNeighbors = (x: number, y: number, z: number): boolean => {
      if (x <= 0 || x >= plotSize - 1 || z <= 0 || z >= plotSize - 1 || y <= 0 || y >= maxHeight - 1) {
        return false;
      }
      const strideZ = plotSize;
      const strideY = plotSize * plotSize;
      const idx = x + z * strideZ + y * strideY;
      const checkOpaque = (nIdx: number) => {
        const nt = gridData[nIdx];
        if (nt === 0) return false;
        return !isNonOccludingVoxel(nt);
      };
      return (
        checkOpaque(idx + 1) &&
        checkOpaque(idx - 1) &&
        checkOpaque(idx + strideZ) &&
        checkOpaque(idx - strideZ) &&
        checkOpaque(idx + strideY) &&
        checkOpaque(idx - strideY)
      );
    };

    const rebuildInstancedMeshes = () => {
      const counts = new Int32Array(blockMeshMaterials.length);
      lanternCoords.length = 0;
      interactiveEntries.length = 0;
      const strideZ = plotSize;
      const strideY = plotSize * plotSize;
      const scanMaxY = Math.min(maxHeight - 1, maxBuiltY + 1);

      for (let y = 0; y <= scanMaxY; y++) {
        for (let z = 0; z < plotSize; z++) {
          for (let x = 0; x < plotSize; x++) {
            const idx = x + z * strideZ + y * strideY;
            const bType = gridData[idx];
            if (bType < 1 || bType > MAX_VOXEL_BLOCK_ID) continue;

            if (y === 0 && gridData[idx + strideY] > 0 && !isNonOccludingVoxel(gridData[idx + strideY])) {
              continue;
            }
            if (!isNonOccludingVoxel(bType) && isBlockHiddenByNeighbors(x, y, z)) continue;

            // Skip top half of 2-tall Doors during mesh emission: bottom half draws seamless 2.0m door!
            if (isDoorBlockId(bType) && y > 1 && gridData[idx - strideY] === bType) {
              continue;
            }

            const isDoor = isDoorBlockId(bType);
            const isWin = isWindowBlockId(bType);
            const isTrap = isTrapdoorBlockId(bType);
            const isFurn = isFurnaceBlockId(bType);
            const isStand = isArmorStandBlockId(bType);
            const isStair = isStairsBlockId(bType);
            const needsKey =
              isDoor ||
              isWin ||
              isTrap ||
              isFurn ||
              isStand ||
              isStair ||
              bType === 45 ||
              bType === 51 ||
              bType === 66;
            const key = needsKey ? `${x},${y},${z}` : '';

            // Light emitter checks (Lanterns, Bulbs, Torches, Soul Torch, Copper Bulb ON, Cooking Furnace)
            if (isLightSourceVoxel(bType)) {
              const def = getVoxelBlockDef(bType);
              lanternCoords.push([x + 0.5, y + 0.55, z + 0.5, def.lightColorHex ?? 0xffb74d]);
            } else if (bType === 45 && openSet.has(key)) {
              lanternCoords.push([x + 0.5, y + 0.5, z + 0.5, 0xfbbf24]);
            } else if (isFurn && furnaceMap.get(key)?.cooking) {
              lanternCoords.push([x + 0.5, y + 0.5, z + 0.5, 0xf97316]);
            }

            const matIdx = bType - 1;
            const im = instancedMeshes[matIdx];
            const c = counts[matIdx];
            if (c >= im.instanceMatrix.count) continue;

            const fYaw = key ? ((facingMap.get(key) ?? 0) * Math.PI) / 2 : 0;

            if (isDoor || isWin) {
              const wallX = isSolidNeighbor(x - 1, y, z) || isSolidNeighbor(x + 1, y, z);
              const wallZ = isSolidNeighbor(x, y, z - 1) || isSolidNeighbor(x, y, z + 1);
              const orientZ = wallZ && !wallX;
              const baseYaw = orientZ ? -Math.PI / 2 : 0;
              const openDelta = orientZ ? Math.PI / 2 : -Math.PI / 2;
              const hingeX = orientZ ? x + 0.12 : x + 0.09;
              const hingeZ = orientZ ? z + 0.09 : z + 0.12;
              const targetAngle = openSet.has(key) ? openDelta : 0;
              const curAngle = doorAngles.has(key) ? (doorAngles.get(key) ?? 0) : targetAngle;
              doorAngles.set(key, curAngle);

              interactiveEntries.push({
                key,
                bType,
                kind: isDoor ? 'door2' : 'window',
                instIdx: c,
                hingeX,
                hingeY: y + 0.5,
                hingeZ,
                baseYaw,
                openDelta,
              });

              _dummy.position.set(hingeX, y + 0.5, hingeZ);
              _dummy.scale.set(1, 1, 1);
              _dummy.rotation.order = 'XYZ';
              _dummy.rotation.set(0, baseYaw + curAngle, 0);
              _dummy.updateMatrix();
              im.setMatrixAt(c, _dummy.matrix);
            } else if (isTrap) {
              const openDelta = -Math.PI / 2;
              const targetAngle = openSet.has(key) ? openDelta : 0;
              const curAngle = doorAngles.has(key) ? (doorAngles.get(key) ?? 0) : targetAngle;
              doorAngles.set(key, curAngle);

              const sinY = Math.sin(fYaw);
              const cosY = Math.cos(fYaw);
              const hingeX = x + 0.5 - sinY * 0.46;
              const hingeZ = z + 0.5 - cosY * 0.46;

              interactiveEntries.push({
                key,
                bType,
                kind: 'trapdoor',
                instIdx: c,
                hingeX,
                hingeY: y + 0.08,
                hingeZ,
                baseYaw: fYaw,
                openDelta,
              });

              _dummy.position.set(hingeX, y + 0.08, hingeZ);
              _dummy.scale.set(1, 1, 1);
              _dummy.rotation.order = 'YXZ';
              _dummy.rotation.set(curAngle, fYaw, 0);
              _dummy.updateMatrix();
              im.setMatrixAt(c, _dummy.matrix);
            } else {
              _dummy.position.set(x + 0.5, y + 0.5, z + 0.5);
              _dummy.scale.set(1, 1, 1);
              _dummy.rotation.order = 'XYZ';
              _dummy.rotation.set(
                0,
                isStair || isFurn || isStand || bType === 66 || bType === 51 ? fYaw : 0,
                0,
              );
              _dummy.updateMatrix();
              im.setMatrixAt(c, _dummy.matrix);

              // Visual active/idle instance highlight for Furnaces & Copper Bulbs
              if (bType === 45) {
                im.setColorAt(c, _instColor.setHex(openSet.has(key) ? 0xffffff : 0x554433));
              } else if (isFurn) {
                im.setColorAt(
                  c,
                  _instColor.setHex(furnaceMap.get(key)?.cooking ? 0xffb86c : 0x8d95a5),
                );
              }
            }
            counts[matIdx] = c + 1;
          }
        }
      }

      for (let i = 0; i < instancedMeshes.length; i++) {
        const im = instancedMeshes[i];
        const cnt = counts[i];
        im.count = cnt;
        im.visible = cnt > 0;
        if (cnt > 0) {
          im.instanceMatrix.needsUpdate = true;
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
        }
      }
      syncArmorStandVisuals();
    };

    rebuildInstancedMeshes();

    // Remote Player Meshes + Smooth 144 FPS Pose Target Interpolation + Worn Armor Sync
    const remotePlayerMeshes = new Map<number, THREE.Group>();
    const remoteArmorKeys = new Map<number, VoxelArmorType | null>();
    const syncPlayers = (players: Record<number, VoxelPlayerPose>) => {
      const seen = new Set<number>();
      for (const key of Object.keys(players)) {
        const slotNum = Number(key);
        if (slotNum === mySlot) continue;
        const pose = players[slotNum];
        if (!pose) continue;
        seen.add(slotNum);
        let grp = remotePlayerMeshes.get(slotNum);
        if (!grp) {
          grp = buildRemotePlayerGroup(pose, showNamesRef.current);
          grp.position.set(pose.x, pose.y, pose.z);
          grp.rotation.y = pose.yaw;
          scene.add(grp);
          remotePlayerMeshes.set(slotNum, grp);
          remoteArmorKeys.set(slotNum, null);
        }
        grp.userData.targetX = pose.x;
        grp.userData.targetY = pose.y;
        grp.userData.targetZ = pose.z;
        grp.userData.targetYaw = pose.yaw;
        const tag = grp.getObjectByName('nameTag');
        if (tag) tag.visible = showNamesRef.current;

        const desiredArmor = pose.armorType ?? null;
        if (remoteArmorKeys.get(slotNum) !== desiredArmor) {
          remoteArmorKeys.set(slotNum, desiredArmor);
          const holder = grp.getObjectByName('armorHolder');
          if (holder) {
            holder.clear();
            if (desiredArmor) {
              holder.add(makeArmorGroup(desiredArmor));
            }
          }
        }
      }
      for (const [slotNum, grp] of remotePlayerMeshes.entries()) {
        if (!seen.has(slotNum)) {
          scene.remove(grp);
          remotePlayerMeshes.delete(slotNum);
          remoteArmorKeys.delete(slotNum);
        }
      }
    };
    if (vc?.players) syncPlayers(vc.players);

    const applyMapUpdates = (
      openKeys?: string[],
      blockFacings?: Record<string, number>,
      furnaceStates?: Record<string, VoxelFurnaceState>,
      armorStands?: Record<string, VoxelArmorType | null>,
    ) => {
      if (openKeys) {
        openSet.clear();
        for (let i = 0; i < openKeys.length; i++) openSet.add(openKeys[i]);
      }
      if (blockFacings) {
        facingMap.clear();
        for (const [k, v] of Object.entries(blockFacings)) facingMap.set(k, Number(v) & 3);
      }
      if (furnaceStates) {
        furnaceMap.clear();
        for (const [k, v] of Object.entries(furnaceStates)) furnaceMap.set(k, v);
      }
      if (armorStands) {
        armorStandMap.clear();
        for (const [k, v] of Object.entries(armorStands)) armorStandMap.set(k, v);
      }
    };

    worldCtrlRef.current = {
      grid: gridData,
      plotSize,
      maxHeight,
      rev: currentRev,
      applyRemoteState: (nextGrid, rev, openKeys, blockFacings, furnaceStates, armorStands) => {
        if (nextGrid) {
          gridData = nextGrid;
          if (worldCtrlRef.current) worldCtrlRef.current.grid = gridData;
          recomputeMaxBuiltY();
        }
        currentRev = rev;
        if (worldCtrlRef.current) worldCtrlRef.current.rev = rev;
        applyMapUpdates(openKeys, blockFacings, furnaceStates, armorStands);
        rebuildInstancedMeshes();
      },
      setLocalFurnace: (key, fState) => {
        furnaceMap.set(key, fState);
        currentRev += 1;
        if (worldCtrlRef.current) worldCtrlRef.current.rev = currentRev;
        rebuildInstancedMeshes();
      },
      setLocalArmorStand: (key, armor) => {
        armorStandMap.set(key, armor);
        currentRev += 1;
        if (worldCtrlRef.current) worldCtrlRef.current.rev = currentRev;
        rebuildInstancedMeshes();
      },
      syncPlayers,
    };

    // First-Person Player State + Step-Up Half-Slab / Stair Physics
    const initPose = vc?.players?.[mySlot];
    const playerPos = new THREE.Vector3(
      initPose?.x ?? plotSize / 2,
      initPose?.y ?? 2.05,
      initPose?.z ?? plotSize / 2 + 5,
    );
    let playerYaw = initPose?.yaw ?? 0;
    let playerPitch = -0.12;
    let velocityY = 0;
    let isGrounded = false;
    let smoothEyeHeight = 1.56;

    const getBlockVerticalSpan = (x: number, y: number, z: number): [number, number] | null => {
      if (x < -12 || x >= plotSize + 12 || z < -12 || z >= plotSize + 12) return [y, y + 1];
      if (x < 0 || x >= plotSize || z < 0 || z >= plotSize) return y <= 0 ? [0, 1] : null;
      if (y < 0) return [y, y + 1];
      if (y >= maxHeight) return null;
      const b = gridData[x + z * plotSize + y * (plotSize * plotSize)];
      if (b === 0 || b === 15 || isTorchBlockId(b)) return null;
      if ((isDoorBlockId(b) || isWindowBlockId(b) || isTrapdoorBlockId(b)) && openSet.has(`${x},${y},${z}`)) {
        return null;
      }
      if (isTrapdoorBlockId(b)) return [y, y + 0.18];
      if (isSlabBlockId(b) || isCushionBlockId(b)) return [y, y + 0.5];
      return [y, y + 1.0];
    };

    const checkCollision = (pos: THREE.Vector3): boolean => {
      const pMinY = pos.y + 0.0005;
      const pMaxY = pos.y + 1.68;
      const minX = Math.floor(pos.x - 0.28);
      const maxX = Math.floor(pos.x + 0.28);
      const minY = Math.floor(pos.y);
      const maxY = Math.floor(pMaxY);
      const minZ = Math.floor(pos.z - 0.28);
      const maxZ = Math.floor(pos.z + 0.28);

      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            const span = getBlockVerticalSpan(x, y, z);
            if (!span) continue;
            if (pMinY < span[1] && pMaxY > span[0]) {
              return true;
            }
          }
        }
      }
      return false;
    };

    const findHighestGroundBelow = (pos: THREE.Vector3, prevY: number): number | null => {
      const minX = Math.floor(pos.x - 0.28);
      const maxX = Math.floor(pos.x + 0.28);
      const minZ = Math.floor(pos.z - 0.28);
      const maxZ = Math.floor(pos.z + 0.28);
      const maxY = Math.floor(prevY + 0.55);
      const minY = Math.floor(pos.y - 0.1);
      let bestTop = -999;

      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            const span = getBlockVerticalSpan(x, y, z);
            if (!span) continue;
            if (span[1] <= prevY + 0.56 && span[1] >= pos.y - 0.05 && span[1] > bestTop) {
              bestTop = span[1];
            }
          }
        }
      }
      return bestTop > -900 ? bestTop : null;
    };

    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      keys[e.code] = true;
      if (e.code === 'Space' && !anyModalOpenRef.current) {
        e.preventDefault();
        if (seatedPosRef.current) {
          seatedPosRef.current = null;
          setSeatedInfo(null);
          velocityY = 5.4;
          soundEngine.playUiTap(1.1);
        } else {
          jumpQueuedRef.current = true;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const raycastBlockAtNdc = (
      ndcX: number,
      ndcY: number,
    ): {bx: number; by: number; bz: number; nx: number; ny: number; nz: number; bType: number} | null => {
      _ndc.set(ndcX, ndcY);
      _raycaster.near = 0.1;
      _raycaster.far = INTERACT_REACH;
      _raycaster.setFromCamera(_ndc, camera);

      const ox = _raycaster.ray.origin.x;
      const oy = _raycaster.ray.origin.y;
      const oz = _raycaster.ray.origin.z;
      const dx = _raycaster.ray.direction.x;
      const dy = _raycaster.ray.direction.y;
      const dz = _raycaster.ray.direction.z;

      let x = Math.floor(ox);
      let y = Math.floor(oy);
      let z = Math.floor(oz);

      const stepX = dx >= 0 ? 1 : -1;
      const stepY = dy >= 0 ? 1 : -1;
      const stepZ = dz >= 0 ? 1 : -1;

      const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
      const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
      const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;

      let tMaxX = dx !== 0 ? ((dx > 0 ? x + 1 - ox : ox - x) * tDeltaX) : 1e9;
      let tMaxY = dy !== 0 ? ((dy > 0 ? y + 1 - oy : oy - y) * tDeltaY) : 1e9;
      let tMaxZ = dz !== 0 ? ((dz > 0 ? z + 1 - oz : oz - z) * tDeltaZ) : 1e9;

      let nx = 0;
      let ny = 0;
      let nz = 0;
      let dist = 0;

      for (let step = 0; step < 64 && dist <= INTERACT_REACH; step++) {
        if (x >= 0 && x < plotSize && z >= 0 && z < plotSize && y >= 0 && y < maxHeight) {
          const bType = gridData[x + z * plotSize + y * (plotSize * plotSize)];
          if (bType > 0) {
            return {bx: x, by: y, bz: z, nx, ny, nz, bType};
          }
        }
        if (tMaxX < tMaxY) {
          if (tMaxX < tMaxZ) {
            dist = tMaxX;
            x += stepX;
            tMaxX += tDeltaX;
            nx = -stepX;
            ny = 0;
            nz = 0;
          } else {
            dist = tMaxZ;
            z += stepZ;
            tMaxZ += tDeltaZ;
            nx = 0;
            ny = 0;
            nz = -stepZ;
          }
        } else {
          if (tMaxY < tMaxZ) {
            dist = tMaxY;
            y += stepY;
            tMaxY += tDeltaY;
            nx = 0;
            ny = -stepY;
            nz = 0;
          } else {
            dist = tMaxZ;
            z += stepZ;
            tMaxZ += tDeltaZ;
            nx = 0;
            ny = 0;
            nz = -stepZ;
          }
        }
      }
      return null;
    };

    const getCardinalFacing = () => ((Math.round(playerYaw / (Math.PI / 2)) % 4) + 4) % 4;

    const placeBlockAtHit = (hit: ReturnType<typeof raycastBlockAtNdc>): boolean => {
      const blockId = selectedBlockRef.current;
      // Clicking while holding an Armor Item wears it immediately!
      if (isArmorItemBlockId(blockId)) {
        const arm = getVoxelBlockDef(blockId).armorType;
        if (arm) equipArmorOnSelf(arm);
        return true;
      }
      if (!hit || statusRef.current !== 'playing') return false;
      const px = hit.bx + hit.nx;
      const py = hit.by + hit.ny;
      const pz = hit.bz + hit.nz;
      if (px < 0 || px >= plotSize || pz < 0 || pz >= plotSize || py < 1 || py >= maxHeight) {
        return false;
      }

      const idx = px + pz * plotSize + py * (plotSize * plotSize);
      if (gridData[idx] !== 0) return false;

      // Full 2-Block-Tall Door check!
      const isDoor = isDoorBlockId(blockId);
      if (isDoor) {
        if (py + 1 >= maxHeight) {
          showBlockSelectionName(blockId, 'Không đủ độ cao để đặt cửa 2 ô');
          return false;
        }
        const topIdx = px + pz * plotSize + (py + 1) * (plotSize * plotSize);
        if (gridData[topIdx] !== 0) {
          showBlockSelectionName(blockId, 'Cần 2 ô trống chiều dọc để đặt cửa');
          return false;
        }
      }

      // Avoid placing solid block directly intersecting player body
      if (blockId !== 15 && !isTorchBlockId(blockId)) {
        _boxPlayer.set(
          _v1.set(playerPos.x - 0.28, playerPos.y + 0.05, playerPos.z - 0.28),
          _v2.set(playerPos.x + 0.28, playerPos.y + 1.66, playerPos.z + 0.28),
        );
        _boxBlock.set(_v3.set(px, py, pz), _v4.set(px + 1, py + (isDoor ? 2 : 1), pz + 1));
        if (_boxPlayer.intersectsBox(_boxBlock)) return false;
      }

      const facing = getCardinalFacing();
      const cellKey = `${px},${py},${pz}`;
      gridData[idx] = blockId;
      openSet.delete(cellKey);
      facingMap.set(cellKey, facing);

      if (isDoor) {
        const topIdx = px + pz * plotSize + (py + 1) * (plotSize * plotSize);
        const topKey = `${px},${py + 1},${pz}`;
        gridData[topIdx] = blockId;
        openSet.delete(topKey);
        facingMap.set(topKey, facing);
        if (py + 1 > maxBuiltY) maxBuiltY = py + 1;
        setTotalBlocks((prev) => prev + 2);
      } else {
        if (isFurnaceBlockId(blockId)) {
          furnaceMap.set(cellKey, {cooking: false, oreType: 'iron', smeltedCount: 0});
        } else if (isArmorStandBlockId(blockId)) {
          armorStandMap.set(cellKey, null);
        }
        if (py > maxBuiltY) maxBuiltY = py;
        setTotalBlocks((prev) => prev + 1);
      }

      pendingLocalOpsRef.current += 1;
      currentRev += 1;
      if (worldCtrlRef.current) worldCtrlRef.current.rev = currentRev;
      rebuildInstancedMeshes();
      soundEngine.playUiTap(1.18);
      onActionRef.current?.({
        action: 'place',
        x: px,
        y: py,
        z: pz,
        blockType: blockId,
        facing,
      });
      return true;
    };

    const handleInteractiveBlockHit = (hit: NonNullable<ReturnType<typeof raycastBlockAtNdc>>): boolean => {
      if (statusRef.current !== 'playing') return false;
      const {bx, by, bz, bType} = hit;
      const key = `${bx},${by},${bz}`;

      // 1) Cushion / Armchair Seat -> Sit down / Stand up!
      if (isCushionBlockId(bType)) {
        if (seatedPosRef.current && seatedPosRef.current.key === key) {
          seatedPosRef.current = null;
          setSeatedInfo(null);
          soundEngine.playUiTap(1.06);
        } else {
          seatedPosRef.current = {x: bx + 0.5, y: by + 0.34, z: bz + 0.5, key};
          playerPos.set(bx + 0.5, by + 0.34, bz + 0.5);
          velocityY = 0;
          setSeatedInfo({key, blockName: getVoxelBlockDef(bType).name});
          soundEngine.playUiTap(1.16);
        }
        return true;
      }

      // 2) Furnace -> Open Smelting UI Modal
      if (isFurnaceBlockId(bType)) {
        if (document.pointerLockElement) document.exitPointerLock?.();
        isLeftHoldMining = false;
        setActiveArmorStandPos(null);
        setInventoryOpen(false);
        setActiveFurnacePos({x: bx, y: by, z: bz, key});
        soundEngine.playUiTap(1.05);
        return true;
      }

      // 3) Armor Stand -> Quick Equip held Armor OR Open Armor Stand UI Modal
      if (isArmorStandBlockId(bType)) {
        const heldId = selectedBlockRef.current;
        if (isArmorItemBlockId(heldId)) {
          const armorType = getVoxelBlockDef(heldId).armorType ?? null;
          armorStandMap.set(key, armorType);
          pendingLocalOpsRef.current += 1;
          currentRev += 1;
          if (worldCtrlRef.current) worldCtrlRef.current.rev = currentRev;
          rebuildInstancedMeshes();
          setArmorStandMapSnap((prev) => ({...prev, [key]: armorType}));
          soundEngine.playUiTap(1.26);
          if (armorType) {
            const m = VOXEL_ARMOR_META[armorType];
            showBlockSelectionName(m.blockId, `${m.icon} Đã đặt ${m.name} lên Giá!`);
          }
          onActionRef.current?.({
            action: 'armor-stand',
            x: bx,
            y: by,
            z: bz,
            armorType,
          });
          return true;
        }
        if (document.pointerLockElement) document.exitPointerLock?.();
        isLeftHoldMining = false;
        setActiveFurnacePos(null);
        setInventoryOpen(false);
        setActiveArmorStandPos({x: bx, y: by, z: bz, key});
        soundEngine.playUiTap(1.1);
        return true;
      }

      // 4) Door (2-tall), Window, Trapdoor, Copper Bulb -> Toggle Open/Close or Glow
      if (isInteractiveToggleBlockId(bType)) {
        const nextOpen = !openSet.has(key);
        if (nextOpen) openSet.add(key);
        else openSet.delete(key);

        if (isDoorBlockId(bType)) {
          for (const dy of [-1, 1]) {
            const ny = by + dy;
            if (ny >= 1 && ny < maxHeight && gridData[bx + bz * plotSize + ny * (plotSize * plotSize)] === bType) {
              const nk = `${bx},${ny},${bz}`;
              if (nextOpen) openSet.add(nk);
              else openSet.delete(nk);
            }
          }
        }
        if (bType === 45) {
          rebuildInstancedMeshes();
        }
        pendingLocalOpsRef.current += 1;
        currentRev += 1;
        if (worldCtrlRef.current) worldCtrlRef.current.rev = currentRev;
        soundEngine.playUiTap(nextOpen ? 1.28 : 0.84);
        onActionRef.current?.({
          action: 'toggle',
          x: bx,
          y: by,
          z: bz,
        });
        return true;
      }

      return false;
    };

    const breakBlockAtHit = (hit: ReturnType<typeof raycastBlockAtNdc>): boolean => {
      if (!hit || statusRef.current !== 'playing') return false;
      const {bx, by, bz, bType} = hit;
      if (by <= 0 || bx < 0 || bx >= plotSize || bz < 0 || bz >= plotSize || by >= maxHeight) {
        return false;
      }
      const idx = bx + bz * plotSize + by * (plotSize * plotSize);
      if (gridData[idx] === 0) return false;

      const bKey = `${bx},${by},${bz}`;
      gridData[idx] = 0;
      openSet.delete(bKey);
      doorAngles.delete(bKey);
      facingMap.delete(bKey);
      furnaceMap.delete(bKey);
      armorStandMap.delete(bKey);

      let removed = 1;
      if (isDoorBlockId(bType)) {
        const upY = by + 1 < maxHeight ? by + 1 : -1;
        const downY = by - 1 >= 1 ? by - 1 : -1;
        if (upY >= 1 && gridData[bx + bz * plotSize + upY * (plotSize * plotSize)] === bType && (downY < 1 || gridData[bx + bz * plotSize + downY * (plotSize * plotSize)] !== bType)) {
          gridData[bx + bz * plotSize + upY * (plotSize * plotSize)] = 0;
          openSet.delete(`${bx},${upY},${bz}`);
          doorAngles.delete(`${bx},${upY},${bz}`);
          facingMap.delete(`${bx},${upY},${bz}`);
          removed = 2;
        } else if (downY >= 1 && gridData[bx + bz * plotSize + downY * (plotSize * plotSize)] === bType) {
          gridData[bx + bz * plotSize + downY * (plotSize * plotSize)] = 0;
          openSet.delete(`${bx},${downY},${bz}`);
          doorAngles.delete(`${bx},${downY},${bz}`);
          facingMap.delete(`${bx},${downY},${bz}`);
          removed = 2;
        }
      }

      if (seatedPosRef.current?.key === bKey) {
        seatedPosRef.current = null;
        setSeatedInfo(null);
      }

      pendingLocalOpsRef.current += 1;
      currentRev += 1;
      if (worldCtrlRef.current) worldCtrlRef.current.rev = currentRev;
      setTotalBlocks((prev) => Math.max(0, prev - removed));
      spawnBreakParticles(bx, by, bz, bType);
      rebuildInstancedMeshes();
      soundEngine.playPop(3);
      onActionRef.current?.({
        action: 'break',
        x: bx,
        y: by,
        z: bz,
      });
      return true;
    };

    const dom = renderer.domElement;
    let isLeftHoldMining = false;
    let holdMiningNdc = {x: 0, y: 0};
    let holdTargetKey = '';
    let holdElapsed = 0;
    let dragLookActive = false;
    let dragMovedTotal = 0;
    let lastDragX = 0;
    let lastDragY = 0;

    let activeTouchId: number | null = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchLastX = 0;
    let touchLastY = 0;
    let touchStartTime = 0;
    let touchMoved = false;
    let touchHoldBroken = false;

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === dom;
      setPointerLocked(locked);
      if (!locked) {
        isLeftHoldMining = false;
        holdElapsed = 0;
        setBreakProgress(0);
      }
    };
    document.addEventListener('pointerlockchange', onPointerLockChange);

    const onMouseMove = (e: MouseEvent) => {
      if (anyModalOpenRef.current) return;
      if (document.pointerLockElement === dom) {
        const mx = Math.max(-90, Math.min(90, e.movementX));
        const my = Math.max(-90, Math.min(90, e.movementY));
        playerYaw -= mx * 0.0026;
        playerPitch = Math.max(-1.42, Math.min(1.42, playerPitch - my * 0.0026));
      } else if (dragLookActive) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        dragMovedTotal += Math.hypot(dx, dy);
        if (dragMovedTotal > 6) {
          isLeftHoldMining = false;
          holdElapsed = 0;
          setBreakProgress(0);
        }
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        playerYaw -= dx * 0.0042;
        playerPitch = Math.max(-1.42, Math.min(1.42, playerPitch - dy * 0.0042));
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (anyModalOpenRef.current) return;
      const rect = dom.getBoundingClientRect();
      const ndcX = document.pointerLockElement === dom ? 0 : ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = document.pointerLockElement === dom ? 0 : -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (e.button === 0) {
        if (document.pointerLockElement !== dom) {
          try {
            dom.requestPointerLock?.();
          } catch {
            // fallback drag
          }
          dragLookActive = true;
          dragMovedTotal = 0;
          lastDragX = e.clientX;
          lastDragY = e.clientY;
        }
        isLeftHoldMining = true;
        holdMiningNdc = {x: ndcX, y: ndcY};
        holdTargetKey = '';
        holdElapsed = 0;
      } else if (e.button === 2) {
        e.preventDefault();
        const hit = raycastBlockAtNdc(ndcX, ndcY);
        if (hit && isInteractiveAnyBlockId(hit.bType) && !keys['ShiftLeft'] && !keys['ShiftRight']) {
          handleInteractiveBlockHit(hit);
        } else {
          placeBlockAtHit(hit);
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        isLeftHoldMining = false;
        dragLookActive = false;
        holdElapsed = 0;
        holdTargetKey = '';
        setBreakProgress(0);
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onWheel = (e: WheelEvent) => {
      if (anyModalOpenRef.current) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const nextIdx = (activeSlotIdxRef.current + dir + 9) % 9;
      setActiveSlotIdx(nextIdx);
      const pickedId = hotbarSlotsRef.current[nextIdx] ?? 1;
      showBlockSelectionName(pickedId);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (anyModalOpenRef.current) return;
      setIsTouchUi(true);
      if (activeTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      activeTouchId = t.identifier;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchLastX = t.clientX;
      touchLastY = t.clientY;
      touchStartTime = performance.now();
      touchMoved = false;
      touchHoldBroken = false;

      const rect = dom.getBoundingClientRect();
      holdMiningNdc = {
        x: ((t.clientX - rect.left) / rect.width) * 2 - 1,
        y: -(((t.clientY - rect.top) / rect.height) * 2 - 1),
      };
      holdTargetKey = '';
      holdElapsed = 0;
      setTouchBreakPos({x: t.clientX - rect.left, y: t.clientY - rect.top});
    };

    const onTouchMove = (e: TouchEvent) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeTouchId) {
          const totalMoved = Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY);
          if (totalMoved > 10) {
            touchMoved = true;
            setTouchBreakPos(null);
            setBreakProgress(0);
          }
          if (touchMoved) {
            const dx = t.clientX - touchLastX;
            const dy = t.clientY - touchLastY;
            playerYaw -= dx * 0.0052;
            playerPitch = Math.max(-1.42, Math.min(1.42, playerPitch - dy * 0.0052));
          }
          touchLastX = t.clientX;
          touchLastY = t.clientY;
          break;
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeTouchId) {
          const dur = performance.now() - touchStartTime;
          if (!touchMoved && !touchHoldBroken && dur < 320) {
            const rect = dom.getBoundingClientRect();
            const ndcX = ((t.clientX - rect.left) / rect.width) * 2 - 1;
            const ndcY = -(((t.clientY - rect.top) / rect.height) * 2 - 1);
            const hit = raycastBlockAtNdc(ndcX, ndcY);
            if (hit && isInteractiveAnyBlockId(hit.bType)) {
              handleInteractiveBlockHit(hit);
            } else {
              placeBlockAtHit(hit);
            }
          }
          activeTouchId = null;
          touchMoved = false;
          holdElapsed = 0;
          setBreakProgress(0);
          setTouchBreakPos(null);
          break;
        }
      }
    };

    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('wheel', onWheel, {passive: true});
    dom.addEventListener('touchstart', onTouchStart, {passive: true});
    dom.addEventListener('touchmove', onTouchMove, {passive: true});
    dom.addEventListener('touchend', onTouchEnd, {passive: true});
    dom.addEventListener('touchcancel', onTouchEnd, {passive: true});

    const onResize = () => {
      const w = Math.max(320, container.clientWidth || 720);
      const h = Math.max(380, container.clientHeight || 520);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Main Game Loop (Zero GC allocations per frame -> native 144 FPS!)
    let disposed = false;
    let lastMs = performance.now();
    let netSyncTimer = 0;
    let lastSentPoseSig = '';
    let lastClockStr = '';
    let lastAimHint = '';
    let lastReportedProgress = 0;
    let frameHandle: {rafId: number | null; timerId: number | null} = {rafId: null, timerId: null};

    const tick = (nowMs: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.0005, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const dp = (serverDayPhaseRef.current = (serverDayPhaseRef.current + dt * 0.0022) % 1);
      const sunAngle = dp * Math.PI * 2;
      const sunHeight = Math.sin(sunAngle);
      dirLight.position.set(
        plotSize / 2 + Math.cos(sunAngle) * 70,
        sunHeight * 70,
        plotSize / 2 + 25,
      );

      if (sunHeight > 0.25) {
        _skyWork.copy(_skyDay);
      } else if (sunHeight > -0.15) {
        const t = (sunHeight + 0.15) / 0.4;
        _skyWork.copy(_skySunset).lerp(_skyDay, Math.max(0, t));
      } else {
        const t = Math.min(1, (-sunHeight - 0.15) / 0.35);
        _skyWork.copy(_skySunset).lerp(_skyNight, t);
      }

      const wKind = weatherKindRef.current;
      const isNightFactor = Math.max(0, Math.min(1, (-sunHeight + 0.1) * 1.4));
      let weatherSunScale = 1;
      let targetFogDensity = 0.0078;

      if (wKind === 'cloudy') {
        _skyWork.lerp(_skyCloudy, 0.48 * (1 - isNightFactor * 0.6));
        weatherSunScale = 0.72;
        targetFogDensity = 0.0115;
      } else if (wKind === 'rain') {
        _skyWork.lerp(_skyRain, 0.68 * (1 - isNightFactor * 0.5));
        weatherSunScale = 0.52;
        targetFogDensity = 0.0165;
      } else if (wKind === 'snow') {
        _skyWork.lerp(_skySnow, 0.62 * (1 - isNightFactor * 0.55));
        weatherSunScale = 0.78;
        targetFogDensity = 0.0145;
      }

      (scene.background as THREE.Color).copy(_skyWork);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyWork);
        scene.fog.density = targetFogDensity;
      }

      dirLight.intensity = Math.max(0.16, (0.22 + Math.max(0, sunHeight) * 1.35) * weatherSunScale);
      hemi.intensity = Math.max(0.26, (0.3 + Math.max(0, sunHeight) * 0.65) * (0.75 + 0.25 * weatherSunScale));
      starMat.opacity = isNightFactor * (wKind === 'clear' ? 0.9 : 0.25);

      if (wKind === 'rain' || wKind === 'snow') {
        weatherPoints.visible = true;
        weatherMat.color.setHex(wKind === 'rain' ? 0x93c5fd : 0xf8fafc);
        weatherMat.size = wKind === 'rain' ? 0.24 : 0.34;
        weatherMat.opacity = wKind === 'rain' ? 0.72 : 0.88;
        const fallSpeed = wKind === 'rain' ? 19.5 : 3.2;
        const windX = wKind === 'rain' ? -2.4 : 0.9;
        const posArr = weatherPosAttr.array as Float32Array;
        const cx = playerPos.x;
        const cy = playerPos.y;
        const cz = playerPos.z;
        for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          let px = posArr[i3] + windX * dt;
          let py = posArr[i3 + 1] - fallSpeed * dt;
          let pz = posArr[i3 + 2];
          if (wKind === 'snow') {
            px += Math.sin(nowMs * 0.0018 + weatherDrift[i]) * 0.7 * dt;
            pz += Math.cos(nowMs * 0.0015 + weatherDrift[i]) * 0.7 * dt;
          }
          if (py < cy - 3 || py > cy + 20) {
            py = cy + 16 + Math.random() * 4;
            px = cx + (Math.random() - 0.5) * 38;
            pz = cz + (Math.random() - 0.5) * 38;
          } else {
            if (px < cx - 19) px += 38;
            else if (px > cx + 19) px -= 38;
            if (pz < cz - 19) pz += 38;
            else if (pz > cz + 19) pz -= 38;
          }
          posArr[i3] = px;
          posArr[i3 + 1] = py;
          posArr[i3 + 2] = pz;
        }
        weatherPosAttr.needsUpdate = true;
      } else {
        weatherPoints.visible = false;
      }

      // Zero-allocation Top-6 colored point light emitters
      const lanternIntensity = 0.7 + isNightFactor * 3.9;
      for (let k = 0; k < 6; k++) {
        _bestLanternDist[k] = 1e9;
        _bestLanternIdx[k] = -1;
      }
      if (lanternCoords.length > 0) {
        const px = playerPos.x;
        const py = playerPos.y;
        const pz = playerPos.z;
        for (let i = 0; i < lanternCoords.length; i++) {
          const lc = lanternCoords[i];
          const dx = lc[0] - px;
          const dy = lc[1] - py;
          const dz = lc[2] - pz;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= 1296 || d2 >= _bestLanternDist[5]) continue;
          let pos = 5;
          while (pos > 0 && d2 < _bestLanternDist[pos - 1]) {
            _bestLanternDist[pos] = _bestLanternDist[pos - 1];
            _bestLanternIdx[pos] = _bestLanternIdx[pos - 1];
            pos--;
          }
          _bestLanternDist[pos] = d2;
          _bestLanternIdx[pos] = i;
        }
      }
      for (let i = 0; i < 6; i++) {
        const pl = lanternLightPool[i];
        const idx = _bestLanternIdx[i];
        if (idx >= 0) {
          const lc = lanternCoords[idx];
          pl.visible = true;
          pl.position.set(lc[0], lc[1], lc[2]);
          pl.color.setHex(lc[3]);
          pl.intensity = lanternIntensity;
        } else {
          pl.visible = false;
        }
      }

      // Smooth 144 FPS Hinged Door, Window & Trapdoor Swing Animation
      if (interactiveEntries.length > 0) {
        const blend = Math.min(1, dt * 15);
        for (let i = 0; i < interactiveEntries.length; i++) {
          const entry = interactiveEntries[i];
          const targetAngle = openSet.has(entry.key) ? entry.openDelta : 0;
          const curAngle = doorAngles.get(entry.key) ?? 0;
          const diff = targetAngle - curAngle;
          if (Math.abs(diff) > 0.002) {
            const nextAngle = Math.abs(diff) < 0.008 ? targetAngle : curAngle + diff * blend;
            doorAngles.set(entry.key, nextAngle);
            _dummy.position.set(entry.hingeX, entry.hingeY, entry.hingeZ);
            _dummy.scale.set(1, 1, 1);
            if (entry.kind === 'trapdoor') {
              _dummy.rotation.order = 'YXZ';
              _dummy.rotation.set(nextAngle, entry.baseYaw, 0);
            } else {
              _dummy.rotation.order = 'XYZ';
              _dummy.rotation.set(0, entry.baseYaw + nextAngle, 0);
            }
            _dummy.updateMatrix();
            const im = instancedMeshes[entry.bType - 1];
            im.setMatrixAt(entry.instIdx, _dummy.matrix);
            im.instanceMatrix.needsUpdate = true;
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          (pt.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        } else {
          pt.vy -= 14 * dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          pt.mesh.scale.setScalar(pt.life / 0.45);
        }
      }

      // Movement, Auto-Stand from Cushion & Step-Up Physics
      if (!anyModalOpenRef.current) {
        _vForward.set(-Math.sin(playerYaw), 0, -Math.cos(playerYaw)).normalize();
        _vRight.set(Math.cos(playerYaw), 0, -Math.sin(playerYaw)).normalize();
        _vMove.set(0, 0, 0);

        if (keys['KeyW'] || keys['ArrowUp']) _vMove.add(_vForward);
        if (keys['KeyS'] || keys['ArrowDown']) _vMove.sub(_vForward);
        if (keys['KeyD'] || keys['ArrowRight']) _vMove.add(_vRight);
        if (keys['KeyA'] || keys['ArrowLeft']) _vMove.sub(_vRight);

        const jx = joyVecRef.current.x;
        const jy = joyVecRef.current.y;
        if (Math.abs(jx) > 0.08 || Math.abs(jy) > 0.08) {
          _vMove.addScaledVector(_vRight, jx);
          _vMove.addScaledVector(_vForward, -jy);
        }

        if (seatedPosRef.current) {
          if (_vMove.lengthSq() > 0.01) {
            seatedPosRef.current = null;
            setSeatedInfo(null);
          } else {
            playerPos.x += (seatedPosRef.current.x - playerPos.x) * Math.min(1, dt * 14);
            playerPos.y += (seatedPosRef.current.y - playerPos.y) * Math.min(1, dt * 14);
            playerPos.z += (seatedPosRef.current.z - playerPos.z) * Math.min(1, dt * 14);
            velocityY = 0;
            isGrounded = true;
          }
        }

        if (!seatedPosRef.current) {
          if (_vMove.lengthSq() > 0.001) {
            _vMove.normalize();
          }
          const speed = keys['ShiftLeft'] || keys['ShiftRight'] ? 8.2 : 5.6;
          const moveX = _vMove.x * speed * dt;
          const moveZ = _vMove.z * speed * dt;

          // X axis with smooth 0.54-block auto step-up (walks cleanly up Slabs & Stairs!)
          if (Math.abs(moveX) > 1e-6) {
            playerPos.x += moveX;
            if (checkCollision(playerPos)) {
              const savedY = playerPos.y;
              playerPos.y += 0.54;
              if (checkCollision(playerPos)) {
                playerPos.y = savedY;
                playerPos.x -= moveX;
              }
            }
          }

          // Z axis with smooth 0.54-block auto step-up
          if (Math.abs(moveZ) > 1e-6) {
            playerPos.z += moveZ;
            if (checkCollision(playerPos)) {
              const savedY = playerPos.y;
              playerPos.y += 0.54;
              if (checkCollision(playerPos)) {
                playerPos.y = savedY;
                playerPos.z -= moveZ;
              }
            }
          }

          if (jumpQueuedRef.current) {
            jumpQueuedRef.current = false;
            if (isGrounded) {
              velocityY = 8.1;
              isGrounded = false;
              soundEngine.playUiTap(1.3);
            }
          }
        }
      } else {
        jumpQueuedRef.current = false;
      }

      if (!seatedPosRef.current) {
        const prevY = playerPos.y;
        velocityY -= 22.5 * dt;
        playerPos.y += velocityY * dt;
        if (checkCollision(playerPos)) {
          if (velocityY <= 0) {
            const supportTop = findHighestGroundBelow(playerPos, prevY);
            playerPos.y = supportTop !== null ? supportTop : Math.ceil(playerPos.y);
            isGrounded = true;
          } else {
            playerPos.y = prevY;
          }
          velocityY = 0;
        } else {
          // Ground-contact probe so standing/walking stays rock-steady with zero 0.02-block bounce
          _v1.set(playerPos.x, playerPos.y - 0.004, playerPos.z);
          if (velocityY <= 0 && checkCollision(_v1)) {
            const supportTop = findHighestGroundBelow(_v1, prevY);
            if (supportTop !== null && Math.abs(supportTop - playerPos.y) <= 0.04) {
              playerPos.y = supportTop;
              velocityY = 0;
              isGrounded = true;
            } else {
              isGrounded = false;
            }
          } else {
            isGrounded = false;
          }
        }

        if (playerPos.y < -6) {
          playerPos.set(plotSize / 2, 6, plotSize / 2);
          velocityY = 0;
        }
      }

      // Smooth 144 FPS interpolation for remote players
      if (remotePlayerMeshes.size > 0) {
        const pBlend = Math.min(1, dt * 14);
        for (const grp of remotePlayerMeshes.values()) {
          const tx = grp.userData.targetX;
          const ty = grp.userData.targetY;
          const tz = grp.userData.targetZ;
          const tYaw = grp.userData.targetYaw;
          if (typeof tx === 'number') {
            grp.position.x += (tx - grp.position.x) * pBlend;
            grp.position.y += (ty - grp.position.y) * pBlend;
            grp.position.z += (tz - grp.position.z) * pBlend;
            let dYaw = tYaw - grp.rotation.y;
            while (dYaw > Math.PI) dYaw -= Math.PI * 2;
            while (dYaw < -Math.PI) dYaw += Math.PI * 2;
            grp.rotation.y += dYaw * pBlend;
          }
        }
      }

      const targetEye = seatedPosRef.current ? 1.12 : 1.56;
      smoothEyeHeight += (targetEye - smoothEyeHeight) * Math.min(1, dt * 12);
      camera.position.set(playerPos.x, playerPos.y + smoothEyeHeight, playerPos.z);
      _vLook.set(
        camera.position.x - Math.sin(playerYaw) * Math.cos(playerPitch),
        camera.position.y + Math.sin(playerPitch),
        camera.position.z - Math.cos(playerYaw) * Math.cos(playerPitch),
      );
      camera.lookAt(_vLook);

      // Highlight wireframe & smart prompt (supports 2-tall door framing!)
      if (!anyModalOpenRef.current) {
        const aimHit = raycastBlockAtNdc(0, 0);
        if (aimHit) {
          targetHighlight.visible = true;
          if (isDoorBlockId(aimHit.bType)) {
            const isTop = aimHit.by > 1 && gridData[aimHit.bx + aimHit.bz * plotSize + (aimHit.by - 1) * (plotSize * plotSize)] === aimHit.bType;
            targetHighlight.scale.set(1, 2, 1);
            targetHighlight.position.set(aimHit.bx + 0.5, aimHit.by + (isTop ? 0 : 1), aimHit.bz + 0.5);
          } else if (isSlabBlockId(aimHit.bType) || isCushionBlockId(aimHit.bType)) {
            targetHighlight.scale.set(1, 0.5, 1);
            targetHighlight.position.set(aimHit.bx + 0.5, aimHit.by + 0.25, aimHit.bz + 0.5);
          } else {
            targetHighlight.scale.set(1, 1, 1);
            targetHighlight.position.set(aimHit.bx + 0.5, aimHit.by + 0.5, aimHit.bz + 0.5);
          }

          if (isInteractiveAnyBlockId(aimHit.bType)) {
            const def = getVoxelBlockDef(aimHit.bType);
            const hKey = `${aimHit.bx},${aimHit.by},${aimHit.bz}`;
            let nextHint = '';
            if (isCushionBlockId(aimHit.bType)) {
              nextHint = seatedPosRef.current?.key === hKey ? '🪑 Đứng dậy' : `🪑 Ngồi lên ${def.name}`;
            } else if (isFurnaceBlockId(aimHit.bType)) {
              nextHint = furnaceMap.get(hKey)?.cooking ? '🔥 Mở Lò Nung (Đang nung)' : '🔥 Mở Lò Nung';
            } else if (isArmorStandBlockId(aimHit.bType)) {
              nextHint = isArmorItemBlockId(selectedBlockRef.current)
                ? `🛡️ Gắn ${getVoxelBlockDef(selectedBlockRef.current).name} lên Giá`
                : '🛡️ Tương tác Giá Để Giáp';
            } else if (aimHit.bType === 45) {
              nextHint = openSet.has(hKey) ? '🟠 Tắt Đèn Đồng' : '🟠 Bật Đèn Đồng';
            } else {
              const isOpenNow = openSet.has(hKey);
              nextHint = `${def.icon || '🚪'} ${isOpenNow ? 'Đóng' : 'Mở'} ${def.name}`;
            }
            if (nextHint !== lastAimHint) {
              lastAimHint = nextHint;
              setAimHint(nextHint);
            }
          } else if (lastAimHint !== '') {
            lastAimHint = '';
            setAimHint(null);
          }
        } else {
          targetHighlight.visible = false;
          if (lastAimHint !== '') {
            lastAimHint = '';
            setAimHint(null);
          }
        }
      } else {
        targetHighlight.visible = false;
        if (lastAimHint !== '') {
          lastAimHint = '';
          setAimHint(null);
        }
      }

      const isTouchHolding = activeTouchId !== null && !touchMoved && !touchHoldBroken;
      if ((isLeftHoldMining || isTouchHolding) && !anyModalOpenRef.current && statusRef.current === 'playing') {
        const ndc = isTouchHolding ? holdMiningNdc : {x: 0, y: 0};
        const hit = raycastBlockAtNdc(ndc.x, ndc.y);
        if (hit && hit.by > 0) {
          const key = `${hit.bx},${hit.by},${hit.bz}`;
          if (key !== holdTargetKey) {
            holdTargetKey = key;
            holdElapsed = 0;
          }
          holdElapsed += dt;
          const rawProg = isTouchHolding
            ? Math.max(0, (holdElapsed - 0.14) / (BREAK_HOLD_SEC - 0.14))
            : holdElapsed / BREAK_HOLD_SEC;
          const quantizedProg = Math.round(Math.min(1, rawProg) * 25) / 25;
          if (quantizedProg !== lastReportedProgress) {
            lastReportedProgress = quantizedProg;
            setBreakProgress(quantizedProg);
          }
          if (holdElapsed >= BREAK_HOLD_SEC) {
            breakBlockAtHit(hit);
            holdTargetKey = '';
            holdElapsed = 0;
            lastReportedProgress = 0;
            setBreakProgress(0);
            if (isTouchHolding) {
              touchHoldBroken = true;
              setTouchBreakPos(null);
            }
          }
        } else {
          holdTargetKey = '';
          holdElapsed = 0;
          if (lastReportedProgress !== 0) {
            lastReportedProgress = 0;
            setBreakProgress(0);
          }
        }
      }

      const nextClockStr = formatMinecraftClock(dp).timeStr;
      if (nextClockStr !== lastClockStr) {
        lastClockStr = nextClockStr;
        setDayPhase(dp);
      }

      netSyncTimer += dt;
      if (netSyncTimer >= 0.14 && statusRef.current === 'playing') {
        netSyncTimer = 0;
        const sx = Number(playerPos.x.toFixed(2));
        const sy = Number(playerPos.y.toFixed(2));
        const sz = Number(playerPos.z.toFixed(2));
        const syaw = Number(playerYaw.toFixed(3));
        const sitKey = seatedPosRef.current?.key ?? '';
        const poseSig = `${sx},${sy},${sz},${syaw},${selectedBlockRef.current},${wornArmorRef.current ?? ''},${sitKey}`;
        if (poseSig !== lastSentPoseSig) {
          lastSentPoseSig = poseSig;
          onActionRef.current?.({
            action: 'pose',
            x: sx,
            y: sy,
            z: sz,
            yaw: syaw,
            blockType: selectedBlockRef.current,
            armorType: wornArmorRef.current,
            sittingAt: seatedPosRef.current?.key ?? null,
          });
        }
      }

      renderer.render(scene, camera);
      frameHandle = scheduleNextThreeFrame(isSoftwareGl, tick);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    frameHandle = scheduleNextThreeFrame(isSoftwareGl, tick);

    return () => {
      disposed = true;
      worldCtrlRef.current = null;
      if (frameHandle.rafId !== null) cancelAnimationFrame(frameHandle.rafId);
      if (frameHandle.timerId !== null) clearTimeout(frameHandle.timerId);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('mousedown', onMouseDown);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      dom.removeEventListener('touchcancel', onTouchEnd);
      blockTextures.forEach((t) => t.dispose());
      blockMaterialsList.forEach((m) => m.dispose());
      valleyTex.dispose();
      boxGeo.dispose();
      lanternGeo.dispose();
      bulbLampGeo.dispose();
      door2Geo.dispose();
      windowGeo.dispose();
      slabGeo.dispose();
      stairsGeo.dispose();
      torchGeo.dispose();
      trapdoorGeo.dispose();
      cushionGeo.dispose();
      sofaCushionGeo.dispose();
      armorStandGeo.dispose();
      hillGeo.dispose();
      starGeo.dispose();
      weatherGeo.dispose();
      weatherMat.dispose();
      particleGeo.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [equipArmorOnSelf, showBlockSelectionName]);

  // Mobile Virtual Joystick Handlers
  const handleJoyStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchIdRef.current = t.identifier;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
  }, []);

  const handleJoyMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchIdRef.current) {
        const dx = t.clientX - joyOriginRef.current.x;
        const dy = t.clientY - joyOriginRef.current.y;
        const maxR = 36;
        const dist = Math.hypot(dx, dy);
        const clamped = dist > maxR ? maxR / dist : 1;
        const ox = dx * clamped;
        const oy = dy * clamped;
        setJoyOffset({x: ox, y: oy});
        joyVecRef.current = {x: ox / maxR, y: oy / maxR};
        break;
      }
    }
  }, []);

  const handleJoyEnd = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyTouchIdRef.current = null;
    joyVecRef.current = {x: 0, y: 0};
    setJoyOffset({x: 0, y: 0});
  }, []);

  const filteredInventoryBlocks = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return VOXEL_BLOCKS.filter((b) => {
      if (!b.breakable) return false;
      if (invCategory !== 'all' && b.category !== invCategory) return false;
      if (q && !b.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [invCategory, invSearch]);

  const assignBlockToActiveSlot = (blockId: number) => {
    soundEngine.playUiTap(1.1);
    showBlockSelectionName(blockId);
    setHotbarSlots((prev) => {
      const next = [...prev];
      const existingIdx = next.indexOf(blockId);
      if (existingIdx >= 0) {
        setActiveSlotIdx(existingIdx);
        return prev;
      }
      next[activeSlotIdx] = blockId;
      return next;
    });
  };

  // Interactive Furnace Modal Actions
  const currentFurnaceState: VoxelFurnaceState = activeFurnacePos
    ? furnaceMapSnap[activeFurnacePos.key] ?? {cooking: false, oreType: 'iron', smeltedCount: 0}
    : {cooking: false, oreType: 'iron', smeltedCount: 0};

  const updateActiveFurnace = (patch: {cooking?: boolean; oreType?: VoxelFurnaceOre; collect?: boolean}) => {
    if (!activeFurnacePos) return;
    const next: VoxelFurnaceState = {
      cooking: typeof patch.cooking === 'boolean' ? patch.cooking : currentFurnaceState.cooking,
      oreType: patch.oreType ?? currentFurnaceState.oreType,
      smeltedCount: patch.collect ? 0 : currentFurnaceState.smeltedCount,
    };
    pendingLocalOpsRef.current += 1;
    setFurnaceMapSnap((prev) => ({...prev, [activeFurnacePos.key]: next}));
    worldCtrlRef.current?.setLocalFurnace(activeFurnacePos.key, next);
    soundEngine.playUiTap(next.cooking ? 1.25 : 0.92);
    onAction?.({
      action: 'furnace',
      x: activeFurnacePos.x,
      y: activeFurnacePos.y,
      z: activeFurnacePos.z,
      ...patch,
    });
  };

  // Interactive Armor Stand Modal Actions
  const currentStandArmor: VoxelArmorType | null = activeArmorStandPos
    ? armorStandMapSnap[activeArmorStandPos.key] ?? null
    : null;

  const setStandArmor = (armorType: VoxelArmorType | null) => {
    if (!activeArmorStandPos) return;
    pendingLocalOpsRef.current += 1;
    setArmorStandMapSnap((prev) => ({...prev, [activeArmorStandPos.key]: armorType}));
    worldCtrlRef.current?.setLocalArmorStand(activeArmorStandPos.key, armorType);
    soundEngine.playUiTap(1.2);
    onAction?.({
      action: 'armor-stand',
      x: activeArmorStandPos.x,
      y: activeArmorStandPos.y,
      z: activeArmorStandPos.z,
      armorType,
    });
  };

  const swapStandArmorWithSelf = () => {
    if (!activeArmorStandPos) return;
    pendingLocalOpsRef.current += 1;
    const prevSelf = wornArmor;
    const prevStand = currentStandArmor;
    equipArmorOnSelf(prevStand);
    setArmorStandMapSnap((prev) => ({...prev, [activeArmorStandPos.key]: prevSelf}));
    worldCtrlRef.current?.setLocalArmorStand(activeArmorStandPos.key, prevSelf);
    onAction?.({
      action: 'armor-stand',
      x: activeArmorStandPos.x,
      y: activeArmorStandPos.y,
      z: activeArmorStandPos.z,
      swapWithPlayer: true,
    });
  };

  const {timeStr: minecraftTimeStr, label: minecraftTimeLabel, isNight} = formatMinecraftClock(dayPhase);
  const isBattle = vc?.mode === 'battle';
  const weatherMeta = VOXEL_WEATHER_META[weatherKind] ?? VOXEL_WEATHER_META.clear;
  const breakableBlockCount = useMemo(
    () => VOXEL_BLOCKS.filter((b) => b.breakable).length,
    [],
  );
  const sortedBuilders = useMemo(() => {
    if (!vc?.players) return [];
    return Object.values(vc.players).sort((a, b) => (b.placedCount ?? 0) - (a.placedCount ?? 0));
  }, [vc?.players]);
  const wornArmorMeta = wornArmor ? VOXEL_ARMOR_META[wornArmor] : null;
  const selectedDef = getVoxelBlockDef(selectedBlockId);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-2.5 select-none">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 flex items-center justify-center text-sky-500 shrink-0">
            <Box className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                {isBattle ? 'Thi Đấu Chủ Đề 3D' : 'Thế Giới Mở 80×80 (Tự do)'}
              </p>
              {isBattle && vc?.theme && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/40 px-2.5 py-0.5 text-[11px] font-black text-amber-600 dark:text-amber-300">
                  <Sparkles className="w-3 h-3" />
                  Chủ đề: {vc.theme}
                </span>
              )}
            </div>
            <p className="text-[10px] text-[var(--text-muted)]">
              Tổng khối: <strong className="text-[var(--accent-primary)] tabular-nums">{totalBlocks}</strong> ·{' '}
              {isNight ? '🌙 Ban đêm (Đèn & Đuốc tự sáng)' : '☀️ Ban ngày'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {wornArmorMeta && (
            <button
              type="button"
              onClick={() => equipArmorOnSelf(null)}
              title="Đang mặc giáp — Nhấn để cởi giáp"
              className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 px-2.5 py-1 text-[11px] font-black text-cyan-700 dark:text-cyan-300 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{wornArmorMeta.icon} {wornArmorMeta.name}</span>
            </button>
          )}

          {/* Read-only automatic Minecraft Time Dial */}
          <span
            title="Thời gian trôi tự nhiên theo chu kỳ Ngày/Đêm (không điều chỉnh được)"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-400/35 px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] tabular-nums"
          >
            {isNight ? <Moon className="w-3.5 h-3.5 text-indigo-400" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
            <span>{minecraftTimeStr}</span>
            <span className="text-[10px] text-[var(--text-muted)]">· {minecraftTimeLabel}</span>
          </span>

          {/* Read-only automatic Weather Display */}
          <span
            title="Thời tiết thay đổi tự nhiên (không điều chỉnh được)"
            className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-400/35 px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)]"
          >
            <span>{weatherMeta.icon}</span>
            <span>{weatherMeta.label}</span>
          </span>

          {isBattle && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black tabular-nums border ${
                (localRemainSec ?? 900) <= 60
                  ? 'bg-rose-500/15 text-rose-500 border-rose-400/50'
                  : 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-400/40'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatTimer(localRemainSec)}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsTouchUi((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            <span>{isTouchUi ? '📱 Joystick: BẬT' : '🕹️ Joystick'}</span>
          </button>

          {isBattle && isHost && status === 'playing' && (
            <button
              type="button"
              onClick={() => onAction?.({action: 'finish-battle'})}
              className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-slate-950 px-3 py-1 text-[11px] font-black cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Chốt kết quả</span>
            </button>
          )}

          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
            <Wifi className="w-3 h-3" />
            <span>Đã lưu</span>
          </span>
        </div>
      </div>

      {/* 3D Open-World Viewport + Bottom Hotbar Dock */}
      <div className="relative w-full h-[64vh] min-h-[430px] max-h-[650px] rounded-3xl overflow-hidden border-2 border-[var(--border-cartoon)] bg-sky-400 shadow-xl">
        <div ref={mountRef} className="w-full h-full cursor-crosshair" />

        {isBattle && sortedBuilders.length > 1 && (
          <div className="pointer-events-none absolute top-3 right-3 rounded-xl bg-slate-950/80 text-white px-3 py-2 text-[10px] space-y-0.5 border border-white/15">
            <p className="font-black text-amber-300 uppercase tracking-wider">Xếp hạng xây dựng</p>
            {sortedBuilders.slice(0, 4).map((b, idx) => (
              <div key={b.slot} className="flex items-center justify-between gap-3 font-bold">
                <span className="truncate max-w-[95px]">
                  {idx + 1}. {b.nickname}
                </span>
                <span className="text-sky-300 tabular-nums">{b.placedCount ?? 0} khối</span>
              </div>
            ))}
          </div>
        )}

        {/* Controls Guide Badge (Top Left) */}
        <div className="pointer-events-none absolute top-3 left-3 max-w-[78%] rounded-xl bg-slate-950/80 text-white px-3 py-1.5 text-[10px] sm:text-[11px] font-bold shadow border border-white/10">
          {isTouchUi
            ? 'Joystick đi · Vuốt nhìn · Chạm 1 lần đặt khối / Tương tác (Cửa, Lò, Nệm, Giá giáp) · Nhấn giữ phá'
            : `WASD/Mũi tên đi · Chuột nhìn${pointerLocked ? ' (Esc)' : ' (Click khóa)'} · Chuột phải đặt / Tương tác · Giữ trái phá · E mở kho`}
        </div>

        {/* Seated Banner + Stand Up Button */}
        {seatedInfo && !anyModalOpen && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 rounded-full bg-slate-950/90 border border-amber-400/50 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-lg flex items-center gap-3">
            <span>🪑 Đang ngồi thư giãn trên {seatedInfo.blockName}</span>
            <button
              type="button"
              onClick={standUpFromCushion}
              className="rounded-full bg-amber-400 text-slate-950 px-2.5 py-0.5 text-[11px] font-black cursor-pointer"
            >
              Đứng dậy (Space)
            </button>
          </div>
        )}

        {/* Center Crosshair + Radial Mining Progress Ring + Interactive Aim Prompt */}
        {!anyModalOpen && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative w-8 h-8 flex items-center justify-center">
              {breakProgress > 0 && !touchBreakPos && (
                <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="3.5" />
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="#facc15"
                    strokeWidth="3.5"
                    strokeDasharray="88"
                    strokeDashoffset={88 * (1 - breakProgress)}
                    strokeLinecap="round"
                  />
                </svg>
              )}
              <div className="absolute w-2.5 h-2.5 rounded-full border-2 border-white/95 bg-slate-900/40" />
            </div>
            {aimHint && (
              <div className="absolute translate-y-8 rounded-lg bg-slate-950/85 border border-white/20 px-2.5 py-1 text-[10px] font-bold text-amber-200 shadow">
                {aimHint} ({isTouchUi ? 'Chạm 1 lần' : 'Chuột phải'})
              </div>
            )}
          </div>
        )}

        {/* Mobile Touch-Point Breaking Radial Ring */}
        {touchBreakPos && breakProgress > 0 && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            style={{left: touchBreakPos.x, top: touchBreakPos.y}}
          >
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="17" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="4" />
              <circle
                cx="22"
                cy="22"
                r="17"
                fill="none"
                stroke="#facc15"
                strokeWidth="4"
                strokeDasharray="107"
                strokeDashoffset={107 * (1 - breakProgress)}
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}

        {/* Mobile Virtual Joystick */}
        {isTouchUi && !anyModalOpen && (
          <div
            onTouchStart={handleJoyStart}
            onTouchMove={handleJoyMove}
            onTouchEnd={handleJoyEnd}
            onTouchCancel={handleJoyEnd}
            className="absolute bottom-20 left-4 z-20 w-24 h-24 rounded-full bg-slate-950/60 border-2 border-white/35 flex items-center justify-center touch-none"
          >
            <div
              className="w-10 h-10 rounded-full bg-white/90 shadow-lg border border-slate-300"
              style={{transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)`}}
            />
          </div>
        )}

        {/* Mobile Jump & Quick Equip Armor Buttons */}
        {isTouchUi && !anyModalOpen && (
          <div className="absolute bottom-20 right-4 z-20 flex flex-col items-end gap-2">
            {isArmorItemBlockId(selectedBlockId) && selectedDef.armorType && (
              <button
                type="button"
                onClick={() => equipArmorOnSelf(selectedDef.armorType ?? null)}
                className="rounded-full bg-cyan-500 border-2 border-white px-3.5 py-2 text-xs font-black text-slate-950 shadow-lg active:scale-95"
              >
                🛡️ Mặc {selectedDef.name}
              </button>
            )}
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                if (seatedInfo) standUpFromCushion();
                else jumpQueuedRef.current = true;
              }}
              onClick={() => {
                if (seatedInfo) standUpFromCushion();
                else jumpQueuedRef.current = true;
              }}
              className="w-16 h-16 rounded-full bg-slate-950/75 border-2 border-white/40 text-white font-black text-xs flex flex-col items-center justify-center shadow-lg active:scale-95"
            >
              <ArrowUp className="w-5 h-5" />
              <span>{seatedInfo ? 'Đứng' : 'Nhảy'}</span>
            </button>
          </div>
        )}

        {/* Floating Block / Action Name Popup */}
        {blockNameToast && !anyModalOpen && (
          <div
            key={blockNameToast.seq}
            className="pointer-events-none absolute bottom-[72px] left-1/2 -translate-x-1/2 z-20 rounded-xl bg-slate-950/90 border border-amber-400/50 px-3.5 py-1.5 text-xs font-black text-amber-200 shadow-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            {getVoxelBlockDef(blockNameToast.id).icon && (
              <span>{getVoxelBlockDef(blockNameToast.id).icon}</span>
            )}
            <span>{blockNameToast.customText ?? getVoxelBlockDef(blockNameToast.id).name}</span>
          </div>
        )}

        {/* Minecraft-style Bottom Hotbar + Three-Bar (☰) Inventory Button */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[96%] flex items-center gap-1.5 rounded-xl bg-[#222429]/95 border-2 border-[#5b616e] p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)]">
          <div className="flex items-center gap-1 overflow-x-auto p-0.5">
            {hotbarSlots.map((bId, idx) => {
              const def = getVoxelBlockDef(bId);
              const isSelected = activeSlotIdx === idx;
              const previewUrl = blockPreviewUrls[bId];
              return (
                <button
                  key={`${idx}-${bId}`}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.05);
                    setActiveSlotIdx(idx);
                    showBlockSelectionName(bId);
                  }}
                  title={`${idx + 1}. ${def.name}`}
                  className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-md flex items-center justify-center transition cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#686e7d] border-2 border-white ring-2 ring-amber-300/80 scale-[1.06] z-10 shadow-[inset_0_0_8px_rgba(255,255,255,0.25)]'
                      : 'bg-[#383c45] border border-[#1a1c21] shadow-[inset_2px_2px_0_rgba(0,0,0,0.55),inset_-2px_-2px_0_rgba(255,255,255,0.14)] hover:bg-[#494e5a]'
                  }`}
                >
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={def.name}
                      className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)] pointer-events-none"
                    />
                  ) : (
                    <span
                      className="w-7 h-7 rounded-sm border border-black/40"
                      style={{backgroundColor: `#${def.colorHex.toString(16).padStart(6, '0')}`}}
                    />
                  )}
                  <span className="absolute top-0.5 left-1 text-[9px] font-black text-white/85 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.12);
              setActiveFurnacePos(null);
              setActiveArmorStandPos(null);
              setInventoryOpen((v) => !v);
            }}
            title="Mở Kho Đồ Sáng Tạo (Phím E)"
            className={`w-12 h-11 sm:h-12 rounded-md border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0 transition ${
              inventoryOpen
                ? 'bg-amber-400 text-slate-950 border-white'
                : 'bg-[#383c45] text-white border-[#5b616e] shadow-[inset_2px_2px_0_rgba(255,255,255,0.16),inset_-2px_-2px_0_rgba(0,0,0,0.5)] hover:bg-[#4d5360]'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[8px] font-black leading-none">KHO (E)</span>
          </button>
        </div>

        {/* Interactive FURNACE (Lò Nung) Modal */}
        {activeFurnacePos && (
          <div className="absolute inset-0 z-30 bg-slate-950/88 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-[#2a2d35] border-2 border-amber-500/60 p-4 sm:p-5 text-white shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${currentFurnaceState.cooking ? 'bg-orange-500 text-white' : 'bg-slate-800 text-orange-400'}`}>
                    <Flame className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-amber-300">🔥 Lò Nung Tương Tác</h3>
                    <p className="text-[11px] text-slate-300">
                      {currentFurnaceState.cooking ? 'Đang cháy rực — tự động nung mỗi 3 giây!' : 'Lò đang nguội — chọn nguyên liệu và nhen lửa'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveFurnacePos(null)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-300">Chọn quặng / vật liệu cần nung:</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {VOXEL_FURNACE_RECIPES.map((rec) => {
                    const active = currentFurnaceState.oreType === rec.oreType;
                    return (
                      <button
                        key={rec.oreType}
                        type="button"
                        onClick={() => updateActiveFurnace({oreType: rec.oreType})}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold border cursor-pointer transition ${
                          active
                            ? 'bg-orange-500/20 border-orange-400 text-white'
                            : 'bg-slate-800/80 border-white/10 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{rec.icon}</span>
                          <span>{rec.inputName}</span>
                        </span>
                        <span className={rec.colorClass}>→ {rec.outputName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-slate-400">Thành phẩm đã nung</p>
                  <p className="text-lg font-black text-amber-300 tabular-nums">
                    {currentFurnaceState.smeltedCount} ×{' '}
                    {VOXEL_FURNACE_RECIPES.find((r) => r.oreType === currentFurnaceState.oreType)?.outputName}
                  </p>
                </div>
                {currentFurnaceState.smeltedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => updateActiveFurnace({collect: true})}
                    className="rounded-xl bg-emerald-500 text-slate-950 px-3 py-1.5 text-xs font-black cursor-pointer"
                  >
                    Thu hoạch
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateActiveFurnace({cooking: !currentFurnaceState.cooking})}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-black cursor-pointer transition ${
                    currentFurnaceState.cooking
                      ? 'bg-rose-500/85 hover:bg-rose-500 text-white'
                      : 'bg-orange-500 hover:bg-orange-400 text-slate-950'
                  }`}
                >
                  {currentFurnaceState.cooking ? '🧯 Tắt lửa Lò Nung' : '🔥 Nhen lửa & Bắt đầu Nung!'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive ARMOR STAND (Giá Để Giáp) Modal */}
        {activeArmorStandPos && (
          <div className="absolute inset-0 z-30 bg-slate-950/88 flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-2xl bg-[#2a2d35] border-2 border-cyan-400/50 p-4 sm:p-5 text-white shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-cyan-300">🛡️ Giá Để Giáp 3D</h3>
                    <p className="text-[11px] text-slate-300">
                      {currentStandArmor
                        ? `Đang trưng bày: ${VOXEL_ARMOR_META[currentStandArmor].name}`
                        : 'Giá đang trống — chọn bộ giáp để trưng bày hoặc mặc'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveArmorStandPos(null)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(VOXEL_ARMOR_META) as VoxelArmorType[]).map((aKey) => {
                  const meta = VOXEL_ARMOR_META[aKey];
                  const onStand = currentStandArmor === aKey;
                  const onSelf = wornArmor === aKey;
                  return (
                    <div
                      key={aKey}
                      className={`rounded-xl p-2.5 border flex flex-col gap-2 ${
                        onStand
                          ? 'bg-cyan-500/20 border-cyan-300'
                          : 'bg-slate-800/80 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-lg">{meta.icon}</span>
                        <span className="text-[10px] font-black text-emerald-300">+{meta.defense} Giáp</span>
                      </div>
                      <p className="text-xs font-extrabold leading-tight">{meta.name}</p>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setStandArmor(onStand ? null : aKey)}
                          className={`flex-1 rounded-lg py-1 text-[10px] font-black cursor-pointer ${
                            onStand
                              ? 'bg-rose-500/80 text-white'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {onStand ? 'Gỡ' : 'Đặt Giá'}
                        </button>
                        <button
                          type="button"
                          onClick={() => equipArmorOnSelf(onSelf ? null : aKey)}
                          className={`flex-1 rounded-lg py-1 text-[10px] font-black cursor-pointer ${
                            onSelf
                              ? 'bg-cyan-400 text-slate-950'
                              : 'bg-slate-700 text-white hover:bg-slate-600'
                          }`}
                        >
                          {onSelf ? 'Đang mặc' : 'Mặc'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                <button
                  type="button"
                  onClick={swapStandArmorWithSelf}
                  className="rounded-xl bg-cyan-500 text-slate-950 px-3.5 py-2 text-xs font-black cursor-pointer"
                >
                  🔄 Đổi Giáp với Nhân Vật
                </button>
                {currentStandArmor && (
                  <button
                    type="button"
                    onClick={() => setStandArmor(null)}
                    className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 px-3 py-2 text-xs font-bold cursor-pointer"
                  >
                    Dọn trống Giá
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Minecraft Creative-style 3D Model Inventory Overlay */}
        {inventoryOpen && (
          <div className="absolute inset-0 z-30 bg-slate-950/92 flex items-center justify-center p-3 sm:p-5">
            <div className="w-full max-w-2xl max-h-full rounded-2xl bg-[#2a2d35] border-2 border-[#6e7485] p-4 sm:p-5 flex flex-col gap-3 shadow-2xl text-white">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="rounded-xl bg-[#1f2228] border border-[#5b616e] p-1 shadow-inner shrink-0">
                    <MinecraftBlock3DSpin def={selectedDef} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm sm:text-base font-black font-display text-amber-300 truncate">
                        {selectedDef.name}
                      </h3>
                      {selectedDef.updateTag && (
                        <span className="rounded-md bg-violet-500/25 border border-violet-400/40 px-1.5 py-0.5 text-[9px] font-black text-violet-200">
                          {selectedDef.updateTag}
                        </span>
                      )}
                      {isInteractiveAnyBlockId(selectedBlockId) && (
                        <span className="rounded-md bg-emerald-500/20 border border-emerald-400/40 px-1.5 py-0.5 text-[9px] font-black text-emerald-300">
                          Tương tác 3D
                        </span>
                      )}
                      {isArmorItemBlockId(selectedBlockId) && selectedDef.armorType && (
                        <button
                          type="button"
                          onClick={() => equipArmorOnSelf(selectedDef.armorType ?? null)}
                          className="rounded-md bg-cyan-400 text-slate-950 px-2 py-0.5 text-[10px] font-black cursor-pointer"
                        >
                          🛡️ Mặc ngay
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Kho Model 3D ({breakableBlockCount} vật phẩm) · Gán vào ô{' '}
                      <strong>#{activeSlotIdx + 1}</strong> · Nhấn{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-white/20 text-[10px]">E</kbd> để đóng
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInventoryOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 border border-white/20 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder="Tìm tên khối, phiến, cầu thang, giáp..."
                    className="w-full rounded-xl bg-slate-900 border border-white/15 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {VOXEL_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setInvCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition ${
                        invCategory === cat.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 overflow-y-auto pr-1 max-h-[250px]">
                {filteredInventoryBlocks.map((def) => {
                  const inActiveSlot = hotbarSlots[activeSlotIdx] === def.id;
                  const previewUrl = blockPreviewUrls[def.id];
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onClick={() => assignBlockToActiveSlot(def.id)}
                      className={`rounded-lg p-2 border text-center flex flex-col items-center gap-1.5 cursor-pointer transition ${
                        inActiveSlot
                          ? 'bg-amber-400/20 border-white ring-1 ring-amber-300'
                          : 'bg-[#3b3f49] border-[#1f2228] shadow-[inset_2px_2px_0_rgba(0,0,0,0.45)] hover:border-white/50 hover:bg-[#4b505d]'
                      }`}
                    >
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={def.name}
                          className="w-11 h-11 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]"
                        />
                      ) : (
                        <span
                          className="block w-10 h-10 rounded-md border border-black/40 shadow-inner"
                          style={{backgroundColor: `#${def.colorHex.toString(16).padStart(6, '0')}`}}
                        />
                      )}
                      <span className="text-[10px] font-bold leading-tight text-slate-100 line-clamp-2">
                        {def.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-300">
                  Ô thanh đồ vật đang chọn:
                </span>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {hotbarSlots.map((bId, idx) => {
                    const def = getVoxelBlockDef(bId);
                    const previewUrl = blockPreviewUrls[bId];
                    return (
                      <button
                        key={`inv-hb-${idx}`}
                        type="button"
                        onClick={() => {
                          setActiveSlotIdx(idx);
                          showBlockSelectionName(bId);
                        }}
                        title={def.name}
                        className={`relative w-10 h-10 rounded-md flex items-center justify-center cursor-pointer ${
                          activeSlotIdx === idx
                            ? 'border-2 border-white bg-[#686e7d] ring-1 ring-amber-300'
                            : 'border border-[#1a1c21] bg-[#383c45] shadow-[inset_2px_2px_0_rgba(0,0,0,0.45)]'
                        }`}
                      >
                        {previewUrl ? (
                          <img src={previewUrl} alt={def.name} className="w-7 h-7 object-contain drop-shadow" />
                        ) : (
                          <span
                            className="w-6 h-6 rounded-sm"
                            style={{backgroundColor: `#${def.colorHex.toString(16).padStart(6, '0')}`}}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Selected Block Caption */}
      <div className="flex items-center justify-between gap-2 px-2 text-[11px] text-[var(--text-secondary)]">
        <span>
          Đang cầm: <strong className="text-[var(--text-primary)]">{selectedDef.name}</strong>
          {isArmorItemBlockId(selectedBlockId) && ' · Chuột phải để mặc hoặc gắn vào Giá Giáp'}
        </span>
        <span>
          {isBattle
            ? 'Xây theo chủ đề trong 15 phút để giành Xu Mochi!'
            : 'Mẹo: Bấm E hoặc ☰ để chọn Phiến, Cầu Thang, Đuốc, Lò Nung, Nệm & Giáp'}
        </span>
      </div>
    </div>
  );
};
