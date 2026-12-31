import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Gauge, RotateCcw, Smartphone, Vibrate, Wind} from 'lucide-react';
import {
  getCompiledTrack,
  getObstaclePositionAtTime,
  type CompiledTrack,
  type CompiledTrackObstacle,
} from '../../data/blockyRaceTracks';
import {getShopEffectById} from '../../data/shopItems';
import type {
  BlockyRaceItemKind,
  BlockyRaceKartState,
  BlockyRaceState,
  RoomSlot,
} from '../../types/hub';

type DriftOption = 'manual' | 'auto' | 'off';

interface DeviceOrientationWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface BlockyRaceBoardProps {
  state: BlockyRaceState;
  mySlot: RoomSlot;
  status: 'waiting' | 'playing' | 'finished';
  showNames?: boolean;
  onControl: (ctrl: {throttle: number; steer: number; drift: boolean}) => void;
  onUseItem: () => void;
}

const ITEM_META: Record<BlockyRaceItemKind, {icon: string; label: string; color: string}> = {
  mushroom: {icon: '🍄', label: 'Nấm Tăng Tốc', color: '#EF4444'},
  banana: {icon: '🍌', label: 'Chuối Trượt', color: '#FACC15'},
  shell: {icon: '🐢', label: 'Mai Xanh Đuổi', color: '#0EA5E9'},
  shield: {icon: '⭐', label: 'Khiên Sao', color: '#F59E0B'},
  lightning: {icon: '⚡', label: 'Sét Choáng', color: '#A855F7'},
};

const RANK_LABELS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];

// Module-scope reusable math temporaries (zero per-frame GC allocations)
const TMP_V1 = new THREE.Vector3();
const TMP_V2 = new THREE.Vector3();
const TMP_V3 = new THREE.Vector3();
const TMP_V4 = new THREE.Vector3();
const TMP_MAT4 = new THREE.Matrix4();
const TMP_QUAT = new THREE.Quaternion();
const TMP_SCALE = new THREE.Vector3();
const TMP_COLOR = new THREE.Color();
const UP_AXIS = new THREE.Vector3(0, 1, 0);

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      const vendor = String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || '');
      if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render Driver/i.test(`${renderer} ${vendor}`)) {
        return true;
      }
    }
  } catch {
    // ignore
  }
  return false;
}

function makeAsphaltTextures(
  roadHex: string,
  edgeHex: string,
  maxAniso: number,
): {map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = roadHex;
  ctx.fillRect(0, 0, 512, 512);

  // Realistic tire wear darker grooves along both racing lanes
  const g1 = ctx.createLinearGradient(0, 0, 512, 0);
  g1.addColorStop(0.0, 'rgba(0,0,0,0.12)');
  g1.addColorStop(0.18, 'rgba(0,0,0,0.18)');
  g1.addColorStop(0.32, 'rgba(255,255,255,0.03)');
  g1.addColorStop(0.5, 'rgba(0,0,0,0.06)');
  g1.addColorStop(0.68, 'rgba(255,255,255,0.03)');
  g1.addColorStop(0.82, 'rgba(0,0,0,0.18)');
  g1.addColorStop(1.0, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 512, 512);

  // High-res asphalt aggregate noise
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const light = i % 3 === 0;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
    if (i < 3500) {
      bctx.fillStyle = light ? '#a8a8a8' : '#525252';
      bctx.fillRect(x * 0.5, y * 0.5, 2, 2);
    }
  }

  // Crisp outer lane shoulder stripes
  ctx.fillStyle = edgeHex;
  ctx.fillRect(10, 0, 12, 512);
  ctx.fillRect(490, 0, 12, 512);

  // Subtle dashed center lane line
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillRect(250, 28, 12, 180);
  ctx.fillRect(250, 284, 12, 180);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(8, maxAniso);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = Math.min(8, maxAniso);
  return {map, bumpMap};
}

function makeWallBarrierTexture(accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 0, 512, 128);

  // Concrete base grime gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0.3)');
  grad.addColorStop(0.65, 'rgba(148,163,184,0.18)');
  grad.addColorStop(1, 'rgba(30,41,59,0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Racing safety stripe panels
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 26, 256, 46);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(256, 26, 256, 46);

  // Subtle white chevron decals
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MOCHICHILL GP', 128, 49);
  ctx.fillStyle = '#FACC15';
  ctx.fillText('>>>', 384, 49);

  // Vertical concrete expansion seams
  ctx.fillStyle = 'rgba(15,23,42,0.35)';
  ctx.fillRect(0, 0, 4, 128);
  ctx.fillRect(254, 0, 4, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeCurbTexture(curbA: string, curbB: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = curbA;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = curbB;
  ctx.fillRect(0, 64, 64, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 62, 64, 4);
  ctx.fillRect(0, 124, 64, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeGroundTexture(
  groundHex: string,
  accentHex: string,
  isNeon: boolean,
  maxAniso: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = groundHex;
  ctx.fillRect(0, 0, 512, 512);

  if (isNeon) {
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(217,70,239,0.08)';
    ctx.fillRect(0, 0, 256, 256);
  } else {
    for (let i = 0; i < 160; i++) {
      const x = ((i * 83) % 490) + 4;
      const y = ((i * 149) % 490) + 4;
      const r = 10 + (i % 18);
      ctx.fillStyle = i % 2 === 0 ? accentHex : 'rgba(255,255,255,0.04)';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.72, (i % 7) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeCheckerTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const sz = 16;
  for (let y = 0; y < 64; y += sz) {
    for (let x = 0; x < 256; x += sz) {
      ctx.fillStyle = (x / sz + y / sz) % 2 === 0 ? '#FFFFFF' : '#0F172A';
      ctx.fillRect(x, y, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeItemBoxTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#FDE047');
  grad.addColorStop(0.5, '#F59E0B');
  grad.addColorStop(1, '#FB7185');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 116, 116);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeBoostPadTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 128, 128);
  const colors = ['#22D3EE', '#FACC15', '#F97316'];
  for (let i = 0; i < 3; i++) {
    const xOff = 18 + i * 32;
    ctx.strokeStyle = colors[i];
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(xOff, 24);
    ctx.lineTo(xOff + 26, 64);
    ctx.lineTo(xOff, 104);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeHazardStripeTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#0F172A';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i + 144, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeYellowArrowTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 2; i++) {
    const ox = 28 + i * 44;
    ctx.beginPath();
    ctx.moveTo(ox, 12);
    ctx.lineTo(ox + 26, 32);
    ctx.lineTo(ox, 52);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeSkyDomeTexture(topHex: string, bottomHex: string, isNight: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.54, bottomHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  if (isNight) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 160; i++) {
      const x = (i * 97) % 512;
      const y = (i * 53) % 135;
      ctx.fillRect(x, y, i % 3 === 0 ? 2 : 1.5, i % 3 === 0 ? 2 : 1.5);
    }
  } else {
    // Cinematic warm horizon glow
    const sun = ctx.createRadialGradient(360, 118, 6, 360, 118, 95);
    sun.addColorStop(0, 'rgba(255,252,235,0.95)');
    sun.addColorStop(0.3, 'rgba(254,240,138,0.45)');
    sun.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    for (let i = 0; i < 12; i++) {
      const cx = (i * 57 + 20) % 500;
      const cy = 38 + ((i * 29) % 52);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 32, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 22, cy - 4, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

function buildTrackRibbonGeometry(
  track: CompiledTrack,
  innerHalf: number,
  outerHalf: number,
  yOffset: number,
  repeatVScale: number,
): THREE.BufferGeometry {
  const samples = track.samples;
  const n = samples.length;
  const positions = new Float32Array((n + 1) * 2 * 3);
  const uvs = new Float32Array((n + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const sp = samples[i % n];
    const v = (i / n) * track.totalLength * repeatVScale;
    const base = i * 6;
    positions[base] = sp.x + sp.nx * innerHalf;
    positions[base + 1] = sp.y + yOffset;
    positions[base + 2] = sp.z + sp.nz * innerHalf;

    positions[base + 3] = sp.x + sp.nx * outerHalf;
    positions[base + 4] = sp.y + yOffset;
    positions[base + 5] = sp.z + sp.nz * outerHalf;

    const uvBase = i * 4;
    uvs[uvBase] = 0;
    uvs[uvBase + 1] = v;
    uvs[uvBase + 2] = 1;
    uvs[uvBase + 3] = v;

    if (i < n) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Physical vertical safety barrier wall following exact halfBarrier line (no invisible walls!)
function buildBarrierWallGeometry(
  track: CompiledTrack,
  lateralOffset: number,
  height: number,
  repeatUScale: number,
  flipNormal: boolean,
): THREE.BufferGeometry {
  const samples = track.samples;
  const n = samples.length;
  const positions = new Float32Array((n + 1) * 2 * 3);
  const uvs = new Float32Array((n + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const sp = samples[i % n];
    const u = (i / n) * track.totalLength * repeatUScale;
    const bx = sp.x + sp.nx * lateralOffset;
    const bz = sp.z + sp.nz * lateralOffset;
    const base = i * 6;
    positions[base] = bx;
    positions[base + 1] = sp.y - 0.15;
    positions[base + 2] = bz;

    positions[base + 3] = bx;
    positions[base + 4] = sp.y + height;
    positions[base + 5] = bz;

    const uvBase = i * 4;
    uvs[uvBase] = u;
    uvs[uvBase + 1] = 0;
    uvs[uvBase + 2] = u;
    uvs[uvBase + 3] = 1;

    if (i < n) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (flipNormal) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createGrandstandGroup(accentHex: string): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({color: '#475569', roughness: 0.85, metalness: 0.08});
  const stepMat = new THREE.MeshStandardMaterial({color: '#CBD5E1', roughness: 0.72, metalness: 0.05});
  const steelMat = new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.35, metalness: 0.75});
  const roofMat = new THREE.MeshStandardMaterial({color: accentHex, roughness: 0.45, metalness: 0.2});

  // Base foundation plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(30, 1.4, 11), concreteMat);
  base.position.set(0, 0.7, 0);
  g.add(base);

  // 4 tiered concrete seating steps facing +Z (toward track)
  for (let r = 0; r < 4; r++) {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(29.2, 1.4, 2.2), stepMat);
    tier.position.set(0, 2.1 + r * 1.45, 2.9 - r * 2.1);
    g.add(tier);
  }

  // Back wall
  const back = new THREE.Mesh(new THREE.BoxGeometry(30, 8.8, 0.8), concreteMat);
  back.position.set(0, 4.4, -5.2);
  g.add(back);

  // Steel pillars supporting canopy roof
  for (const sx of [-13.5, 0, 13.5]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 10.6, 0.55), steelMat);
    post.position.set(sx, 5.3, -4.6);
    g.add(post);
  }

  // Angled stadium canopy roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(31.2, 0.55, 13.5), roofMat);
  roof.position.set(0, 10.8, 0.3);
  roof.rotation.x = 0.09;
  g.add(roof);

  // Bright front fascia trim strip
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(30.8, 0.7, 0.35),
    new THREE.MeshStandardMaterial({color: '#F8FAFC', emissive: '#FEF9C3', emissiveIntensity: 0.35}),
  );
  trim.position.set(0, 10.1, 6.8);
  g.add(trim);

  return g;
}

interface KartRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  flPivot: THREE.Group;
  frPivot: THREE.Group;
  wheels: THREE.Mesh[];
  shieldSphere: THREE.Mesh;
  flameLeft: THREE.Mesh;
  flameRight: THREE.Mesh;
  sparkLeft: THREE.Mesh;
  sparkRight: THREE.Mesh;
  brakeMat: THREE.MeshStandardMaterial;
  x: number;
  y: number;
  z: number;
  angle: number;
  spinAngle: number;
  scale: number;
}

function createBlockyKartRig(
  colorHex: string,
  darkHex: string,
  lightHex: string,
  isNight: boolean,
  sharedWheelGeo: THREE.BufferGeometry,
  sharedWheelMat: THREE.Material,
  sharedShadowTex: THREE.CanvasTexture,
): KartRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Realistic clearcoat automotive paint
  const mainMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.28,
    metalness: 0.32,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
  });
  const trimMat = new THREE.MeshStandardMaterial({color: darkHex, roughness: 0.38, metalness: 0.35});
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: lightHex,
    roughness: 0.26,
    metalness: 0.2,
    clearcoat: 0.8,
  });
  const chromeMat = new THREE.MeshStandardMaterial({color: '#E2E8F0', roughness: 0.16, metalness: 0.92});
  const skinMat = new THREE.MeshStandardMaterial({color: '#FDE68A', roughness: 0.62, metalness: 0.02});
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: '#0F172A',
    roughness: 0.08,
    metalness: 0.78,
    clearcoat: 1.0,
  });

  // Ground contact shadow plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: sharedShadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.06;
  group.add(shadowPlane);

  // Chassis & sidepods
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.7, 1.92), mainMat);
  chassis.position.set(0, 0.68, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 1.48), accentMat);
  nose.position.set(1.58, 0.6, 0);
  nose.castShadow = true;
  bodyGroup.add(nose);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 2.08), trimMat);
  bumper.position.set(2.08, 0.46, 0);
  bodyGroup.add(bumper);

  // Headlights + subtle night light cones
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#FEF9C3',
    emissive: '#FDE047',
    emissiveIntensity: isNight ? 2.2 : 1.0,
    roughness: 0.15,
  });
  for (const side of [-0.52, 0.52]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.3), headlightMat);
    hl.position.set(2.12, 0.7, side);
    bodyGroup.add(hl);
  }
  if (isNight) {
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#FEF9C3',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const beamGeo = new THREE.ConeGeometry(2.6, 13, 12, 1, true);
    beamGeo.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(8.6, 0.65, 0);
    bodyGroup.add(beam);
  }

  // Dynamic brake taillights (bright red when pressing S / braking!)
  const brakeMat = new THREE.MeshStandardMaterial({
    color: '#991B1B',
    emissive: '#EF4444',
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  for (const side of [-0.66, 0.66]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.34), brakeMat);
    tl.position.set(-1.62, 0.82, side);
    bodyGroup.add(tl);
  }

  // Spoiler & Dual Exhausts
  const spoilerPostL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.16), chromeMat);
  spoilerPostL.position.set(-1.35, 1.24, -0.64);
  const spoilerPostR = spoilerPostL.clone();
  spoilerPostR.position.z = 0.64;
  const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 2.24), accentMat);
  spoilerWing.position.set(-1.42, 1.65, 0);
  spoilerWing.castShadow = true;
  bodyGroup.add(spoilerPostL, spoilerPostR, spoilerWing);

  const exhaustGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.68, 12);
  exhaustGeo.rotateZ(Math.PI / 2);
  const flameGeo = new THREE.ConeGeometry(0.25, 1.05, 8);
  flameGeo.rotateZ(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({color: '#FB923C'});

  const exL = new THREE.Mesh(exhaustGeo, chromeMat);
  exL.position.set(-1.74, 0.76, -0.46);
  const exR = exL.clone();
  exR.position.z = 0.46;
  bodyGroup.add(exL, exR);

  const flameLeft = new THREE.Mesh(flameGeo, flameMat);
  flameLeft.position.set(-2.38, 0.76, -0.46);
  flameLeft.visible = false;
  const flameRight = flameLeft.clone();
  flameRight.position.z = 0.46;
  flameRight.visible = false;
  bodyGroup.add(flameLeft, flameRight);

  // Drift sparks
  const sparkGeo = new THREE.OctahedronGeometry(0.28, 0);
  const sparkMat = new THREE.MeshBasicMaterial({color: '#38BDF8'});
  const sparkLeft = new THREE.Mesh(sparkGeo, sparkMat);
  sparkLeft.position.set(-1.3, 0.35, -1.18);
  sparkLeft.visible = false;
  const sparkRight = sparkLeft.clone();
  sparkRight.position.z = 1.18;
  sparkRight.visible = false;
  bodyGroup.add(sparkLeft, sparkRight);

  // Driver with cat-ear helmet
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.96), trimMat);
  torso.position.set(-0.08, 1.32, 0);
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.84), skinMat);
  head.position.set(-0.02, 2.02, 0);
  head.castShadow = true;
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.5, 0.94), mainMat);
  helmet.position.set(-0.04, 2.24, 0);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.78), visorMat);
  visor.position.set(0.39, 2.02, 0);
  const earGeo = new THREE.ConeGeometry(0.16, 0.32, 4);
  const earL = new THREE.Mesh(earGeo, accentMat);
  earL.position.set(-0.05, 2.62, -0.3);
  const earR = earL.clone();
  earR.position.z = 0.3;
  bodyGroup.add(torso, head, helmet, visor, earL, earR);

  // 4 Wheels with metallic rim caps
  const wheels: THREE.Mesh[] = [];
  const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.48, 8);
  rimGeo.rotateX(Math.PI / 2);

  const makeWheelMesh = () => {
    const w = new THREE.Mesh(sharedWheelGeo, sharedWheelMat);
    w.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    w.add(rim);
    return w;
  };

  const flPivot = new THREE.Group();
  flPivot.position.set(1.14, 0.49, -1.08);
  const flWheel = makeWheelMesh();
  flPivot.add(flWheel);

  const frPivot = new THREE.Group();
  frPivot.position.set(1.14, 0.49, 1.08);
  const frWheel = makeWheelMesh();
  frPivot.add(frWheel);

  const rlWheel = makeWheelMesh();
  rlWheel.position.set(-1.08, 0.53, -1.14);
  rlWheel.scale.set(1.14, 1.14, 1.24);

  const rrWheel = makeWheelMesh();
  rrWheel.position.set(-1.08, 0.53, 1.14);
  rrWheel.scale.set(1.14, 1.14, 1.24);

  bodyGroup.add(flPivot, frPivot, rlWheel, rrWheel);
  wheels.push(flWheel, frWheel, rlWheel, rrWheel);

  // Star Shield aura
  const shieldSphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.5, 1),
    new THREE.MeshBasicMaterial({
      color: '#FACC15',
      wireframe: true,
      transparent: true,
      opacity: 0.72,
    }),
  );
  shieldSphere.position.set(0, 1.25, 0);
  shieldSphere.visible = false;
  group.add(shieldSphere);

  return {
    group,
    bodyGroup,
    flPivot,
    frPivot,
    wheels,
    shieldSphere,
    flameLeft,
    flameRight,
    sparkLeft,
    sparkRight,
    brakeMat,
    x: 0,
    y: 0,
    z: 0,
    angle: 0,
    spinAngle: 0,
    scale: 1,
  };
}

function makeContactShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function createObstacleRig(obs: CompiledTrackObstacle, stripeTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const stripeMat = new THREE.MeshStandardMaterial({map: stripeTex, roughness: 0.35, metalness: 0.25});
  const metalMat = new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.3, metalness: 0.85});
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#EF4444',
    emissiveIntensity: 1.8,
  });

  if (obs.kind === 'sweeper') {
    const block = new THREE.Mesh(new THREE.BoxGeometry(obs.radius * 1.45, 2.2, obs.radius * 1.8), stripeMat);
    block.position.y = 1.1;
    block.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(obs.radius * 1.6, 0.35, obs.radius * 1.95), metalMat);
    cap.position.y = 2.35;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), beaconMat);
    beacon.position.y = 2.75;
    g.add(block, cap, beacon);
  } else if (obs.kind === 'spinner') {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 2.9, 12), metalMat);
    core.position.y = 1.45;
    core.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(obs.radius * 2.2, 0.9, 0.9), stripeMat);
    arm.position.y = 1.25;
    arm.castShadow = true;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), beaconMat);
    beacon.position.y = 3.2;
    g.add(core, arm, beacon);
  } else {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius, obs.radius * 1.08, 1.6, 16), stripeMat);
    base.position.y = 0.8;
    base.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(obs.radius * 0.96, 0.25, 8, 20), beaconMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.65;
    g.add(base, ring);
  }
  return g;
}

export const BlockyRaceBoard: React.FC<BlockyRaceBoardProps> = ({
  state,
  mySlot,
  status,
  showNames = true,
  onControl,
  onUseItem,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const stateRef = useRef<BlockyRaceState>(state);
  const showNamesRef = useRef<boolean>(showNames);
  const mySlotRef = useRef<RoomSlot>(mySlot);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    showNamesRef.current = showNames;
  }, [showNames]);

  useEffect(() => {
    mySlotRef.current = mySlot;
  }, [mySlot]);

  const track = useMemo(() => getCompiledTrack(state.mapId), [state.mapId]);

  const [autoGas, setAutoGas] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('mochichill_race_autogas');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [driftMode, setDriftMode] = useState<DriftOption>(() => {
    try {
      const saved = window.localStorage.getItem('mochichill_race_driftmode');
      if (saved === 'manual' || saved === 'auto' || saved === 'off') return saved;
      return 'manual';
    } catch {
      return 'manual';
    }
  });
  const [hapticOn, setHapticOn] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('mochichill_race_haptic');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [tiltNotice, setTiltNotice] = useState<string | null>(null);
  const [tiltSteerDisplay, setTiltSteerDisplay] = useState(0);
  const [ninjaSteerVisual, setNinjaSteerVisual] = useState(0);

  const autoGasRef = useRef(autoGas);
  const driftModeRef = useRef(driftMode);
  const hapticOnRef = useRef(hapticOn);
  const tiltEnabledRef = useRef(tiltEnabled);
  autoGasRef.current = autoGas;
  driftModeRef.current = driftMode;
  hapticOnRef.current = hapticOn;
  tiltEnabledRef.current = tiltEnabled;

  // Refs for Ninja Lead touch slider + gyroscope + shake
  const ninjaSteerRef = useRef(0);
  const ninjaOriginXRef = useRef<number | null>(null);
  const tiltRawDegRef = useRef(0);
  const tiltZeroDegRef = useRef<number | null>(null);
  const tiltSteerRef = useRef(0);
  const lastTiltEmitMsRef = useRef(0);
  const lastEmittedSteerRef = useRef(0);
  const camShakeRef = useRef(0);
  const lastBumpSeqRef = useRef<number | null>(null);
  const lastSlipVibeMsRef = useRef(0);
  const wasBoostingRef = useRef(false);

  const inputRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    drift: false,
  });
  const [touchState, setTouchState] = useState({
    left: false,
    right: false,
    up: false,
    down: false,
    drift: false,
  });

  const emitControlNow = useRef<() => void>(() => {});
  emitControlNow.current = () => {
    const inp = inputRef.current;
    // W/Up = Ga, S/Down = Phanh/Lùi; if autoGas is on, holds gas until S is pressed
    const throttle = inp.down ? -1 : inp.up || autoGasRef.current ? 1 : 0;
    const digitalSteer = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    const steer =
      digitalSteer !== 0
        ? digitalSteer
        : Math.abs(ninjaSteerRef.current) > 0.04
          ? Number(ninjaSteerRef.current.toFixed(2))
          : tiltEnabledRef.current
            ? Number(tiltSteerRef.current.toFixed(2))
            : 0;
    const dMode = driftModeRef.current;
    const drift =
      dMode === 'off'
        ? false
        : dMode === 'auto'
          ? inp.drift || Math.abs(steer) >= 0.78
          : inp.drift;
    lastEmittedSteerRef.current = steer;
    onControl({throttle, steer, drift});
  };

  useEffect(() => {
    if (status !== 'playing') return;
    emitControlNow.current();
  }, [status, autoGas, driftMode, tiltEnabled]);

  // Device vibration & camera shake feedback
  const myKartLive = state.karts[mySlot];
  useEffect(() => {
    if (!myKartLive || status !== 'playing') return;
    const triggerVibe = (pattern: number | number[]) => {
      if (!hapticOnRef.current) return;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(pattern);
        } catch {
          // ignore
        }
      }
    };

    const seq = myKartLive.bumpSeq ?? 0;
    if (lastBumpSeqRef.current === null) {
      lastBumpSeqRef.current = seq;
    } else if (seq > lastBumpSeqRef.current) {
      lastBumpSeqRef.current = seq;
      const kind = myKartLive.bumpKind ?? 'kart';
      if (kind === 'spin') {
        camShakeRef.current = 0.8;
        triggerVibe([95, 35, 115]);
      } else if (kind === 'kart') {
        camShakeRef.current = 0.48;
        triggerVibe([55, 25, 45]);
      } else if (kind === 'hazard') {
        camShakeRef.current = 0.36;
        triggerVibe([60, 25, 50]);
      } else {
        camShakeRef.current = 0.28;
        triggerVibe(38);
      }
    }

    const nowMs = performance.now();
    if (myKartLive.slipping && nowMs - lastSlipVibeMsRef.current > 360) {
      lastSlipVibeMsRef.current = nowMs;
      camShakeRef.current = Math.max(camShakeRef.current, 0.14);
      triggerVibe([22, 55, 22]);
    }

    const isBoosting = myKartLive.boostSec > 0;
    if (isBoosting && !wasBoostingRef.current) {
      triggerVibe(28);
    }
    wasBoostingRef.current = isBoosting;
  }, [myKartLive, status]);

  // Gyroscope tilt-to-steer
  useEffect(() => {
    if (!tiltEnabled || status !== 'playing') {
      tiltSteerRef.current = 0;
      setTiltSteerDisplay(0);
      return;
    }
    const onOrientation = (ev: DeviceOrientationEvent) => {
      const screenAngle =
        typeof window.screen?.orientation?.angle === 'number'
          ? window.screen.orientation.angle
          : 0;
      const gamma = ev.gamma ?? 0;
      const beta = ev.beta ?? 0;
      const rawAxis =
        screenAngle === 90 ? beta : screenAngle === -90 || screenAngle === 270 ? -beta : screenAngle === 180 ? -gamma : gamma;
      tiltRawDegRef.current = rawAxis;
      if (tiltZeroDegRef.current === null) tiltZeroDegRef.current = rawAxis;
      const delta = rawAxis - tiltZeroDegRef.current;
      const deadzone = 4.0;
      const maxDeg = 25.0;
      const target =
        Math.abs(delta) > deadzone
          ? Math.sign(delta) * Math.min(1, (Math.abs(delta) - deadzone) / (maxDeg - deadzone))
          : 0;
      const smoothed = tiltSteerRef.current + (target - tiltSteerRef.current) * 0.36;
      tiltSteerRef.current = Math.abs(smoothed) < 0.03 ? 0 : smoothed;
      const now = performance.now();
      if (
        now - lastTiltEmitMsRef.current >= 45 &&
        (Math.abs(tiltSteerRef.current - lastEmittedSteerRef.current) > 0.04 ||
          (tiltSteerRef.current === 0 && lastEmittedSteerRef.current !== 0))
      ) {
        lastTiltEmitMsRef.current = now;
        setTiltSteerDisplay(tiltSteerRef.current);
        emitControlNow.current();
      }
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [tiltEnabled, status]);

  const toggleTiltSteer = async () => {
    if (tiltEnabled) {
      setTiltEnabled(false);
      setTiltNotice(null);
      tiltZeroDegRef.current = null;
      tiltSteerRef.current = 0;
      setTiltSteerDisplay(0);
      emitControlNow.current();
      return;
    }
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setTiltNotice('Thiết bị không hỗ trợ cảm biến nghiêng.');
      return;
    }
    try {
      const doe = window.DeviceOrientationEvent as unknown as DeviceOrientationWithPermission;
      if (typeof doe?.requestPermission === 'function') {
        const perm = await doe.requestPermission();
        if (perm !== 'granted') {
          setTiltNotice('Chưa cấp quyền cảm biến nghiêng.');
          return;
        }
      }
      tiltZeroDegRef.current = null;
      setTiltNotice('Đã bật lái nghiêng máy!');
      setTiltEnabled(true);
    } catch {
      setTiltNotice('Không thể bật cảm biến nghiêng.');
    }
  };

  const recalibrateTilt = () => {
    tiltZeroDegRef.current = tiltRawDegRef.current;
    tiltSteerRef.current = 0;
    setTiltSteerDisplay(0);
    emitControlNow.current();
  };

  const toggleAutoGas = () => {
    setAutoGas((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('mochichill_race_autogas', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const cycleDriftMode = () => {
    setDriftMode((prev) => {
      const next: DriftOption = prev === 'manual' ? 'auto' : prev === 'auto' ? 'off' : 'manual';
      try {
        window.localStorage.setItem('mochichill_race_driftmode', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleHaptic = () => {
    setHapticOn((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('mochichill_race_haptic', next ? '1' : '0');
      } catch {
        // ignore
      }
      if (next && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(25);
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  // Desktop keyboard bindings: WASD + Arrows + Space/Shift Drift + E/Enter Item
  useEffect(() => {
    if (status !== 'playing') return;
    const handleKey = (isDown: boolean) => (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      let changed = false;

      if (k === 'w' || k === 'arrowup') {
        if (inputRef.current.up !== isDown) {
          inputRef.current.up = isDown;
          changed = true;
        }
      } else if (k === 's' || k === 'arrowdown') {
        if (inputRef.current.down !== isDown) {
          inputRef.current.down = isDown;
          changed = true;
        }
      } else if (k === 'a' || k === 'arrowleft') {
        if (inputRef.current.left !== isDown) {
          inputRef.current.left = isDown;
          changed = true;
        }
      } else if (k === 'd' || k === 'arrowright') {
        if (inputRef.current.right !== isDown) {
          inputRef.current.right = isDown;
          changed = true;
        }
      } else if (k === ' ' || k === 'shift') {
        if (inputRef.current.drift !== isDown) {
          inputRef.current.drift = isDown;
          changed = true;
        }
      } else if (isDown && (k === 'e' || k === 'enter')) {
        onUseItem();
      }

      if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || k === ' ') {
        e.preventDefault();
      }
      if (changed) {
        setTouchState({...inputRef.current});
        emitControlNow.current();
      }
    };
    const onDown = handleKey(true);
    const onUp = handleKey(false);
    window.addEventListener('keydown', onDown, {passive: false});
    window.addEventListener('keyup', onUp, {passive: false});
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [status, onUseItem]);

  const setControlFlag = (key: 'left' | 'right' | 'up' | 'down' | 'drift', val: boolean) => {
    if (inputRef.current[key] === val) return;
    inputRef.current[key] = val;
    setTouchState({...inputRef.current});
    emitControlNow.current();
  };

  // Ninja Lead-style swipe/slide steering handler
  const handleNinjaPadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const center = rect.left + rect.width * 0.5;
    ninjaOriginXRef.current = center;
    const raw = Math.max(-1, Math.min(1, (e.clientX - center) / (rect.width * 0.42)));
    ninjaSteerRef.current = raw;
    setNinjaSteerVisual(raw);
    emitControlNow.current();
  };

  const handleNinjaPadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (ninjaOriginXRef.current === null) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const raw = Math.max(-1, Math.min(1, (e.clientX - ninjaOriginXRef.current) / (rect.width * 0.42)));
    ninjaSteerRef.current = Math.abs(raw) < 0.08 ? 0 : raw;
    setNinjaSteerVisual(ninjaSteerRef.current);
    emitControlNow.current();
  };

  const handleNinjaPadUp = () => {
    ninjaOriginXRef.current = null;
    ninjaSteerRef.current = 0;
    setNinjaSteerVisual(0);
    emitControlNow.current();
  };

  // Ultra-realistic Three.js WebGL Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initW = Math.max(320, container.clientWidth);
    const initH = Math.max(240, container.clientHeight);

    const probeCanvas = document.createElement('canvas');
    const probeGl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    const isSoftwareGl = detectSoftwareWebGL(probeGl);
    probeGl?.getExtension('WEBGL_lose_context')?.loseContext();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'default' : 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = track.config.nightFog ? 1.22 : 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = track.config.nightFog ? 0.62 : 0.85;

    const skyTex = makeSkyDomeTexture(
      track.config.skyTop,
      track.config.skyBottom,
      track.config.nightFog,
    );
    scene.background = skyTex;
    scene.fog = new THREE.Fog(track.config.fogColor, track.config.fogNear, track.config.fogFar);

    const hemiLight = new THREE.HemisphereLight(
      track.config.skyBottom,
      track.config.groundColor,
      track.config.nightFog ? 0.72 : 0.96,
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      track.config.nightFog ? '#DDD6FE' : '#FFF7ED',
      track.config.nightFog ? 1.65 : 2.35,
    );
    sunLight.position.set(125, 195, 95);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.left = -220;
      sunLight.shadow.camera.right = 220;
      sunLight.shadow.camera.top = 220;
      sunLight.shadow.camera.bottom = -220;
      sunLight.shadow.camera.near = 20;
      sunLight.shadow.camera.far = 480;
      sunLight.shadow.bias = -0.0006;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#93C5FD', 0.55);
    rimLight.position.set(-140, 90, -130);
    scene.add(rimLight);

    const disposables: Array<{dispose: () => void}> = [envTarget, pmrem, skyTex];

    // 1. Ground Terrain
    const groundTex = makeGroundTexture(
      track.config.groundColor,
      track.config.groundAccent,
      track.config.nightFog,
      maxAniso,
    );
    const groundGeo = new THREE.PlaneGeometry(1100, 1100);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: track.config.nightFog ? 0.45 : 0.9,
      metalness: track.config.nightFog ? 0.25 : 0.02,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.25;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);
    disposables.push(groundTex, groundGeo, groundMat);

    // 2. Road Ribbon + High-res PBR Bump + Shoulder Gravel Run-off
    const halfRoad = track.config.roadWidth * 0.5;
    const halfBarrier = track.config.barrierWidth * 0.5;

    const asphalt = makeAsphaltTextures(track.config.roadColor, track.config.roadEdgeColor, maxAniso);
    const roadGeo = buildTrackRibbonGeometry(track, -halfRoad, halfRoad, 0.05, 0.05);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      bumpScale: track.config.id === 'ice' ? 0.02 : 0.08,
      roughness: track.config.id === 'ice' ? 0.14 : track.config.nightFog ? 0.42 : 0.72,
      metalness: track.config.id === 'ice' ? 0.3 : track.config.nightFog ? 0.18 : 0.08,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);
    disposables.push(asphalt.map, asphalt.bumpMap, roadGeo, roadMat);

    // Paved runoff apron between curbs and physical wall
    const apronMat = new THREE.MeshStandardMaterial({
      color: track.config.nightFog ? '#1E293B' : '#94A3B8',
      roughness: 0.85,
    });
    const lApronGeo = buildTrackRibbonGeometry(track, -halfBarrier, -halfRoad - 1.3, 0.03, 0.06);
    const rApronGeo = buildTrackRibbonGeometry(track, halfRoad + 1.3, halfBarrier, 0.03, 0.06);
    scene.add(new THREE.Mesh(lApronGeo, apronMat), new THREE.Mesh(rApronGeo, apronMat));
    disposables.push(apronMat, lApronGeo, rApronGeo);

    // Painted Red/White Racing Curbs
    const curbTex = makeCurbTexture(track.config.curbA, track.config.curbB, maxAniso);
    const curbMat = new THREE.MeshStandardMaterial({
      map: curbTex,
      roughness: 0.55,
      emissive: track.config.nightFog ? track.config.curbA : '#000000',
      emissiveIntensity: track.config.nightFog ? 0.5 : 0,
    });
    const leftCurbGeo = buildTrackRibbonGeometry(track, -halfRoad - 1.4, -halfRoad, 0.09, 0.16);
    const rightCurbGeo = buildTrackRibbonGeometry(track, halfRoad, halfRoad + 1.4, 0.09, 0.16);
    scene.add(new THREE.Mesh(leftCurbGeo, curbMat), new THREE.Mesh(rightCurbGeo, curbMat));
    disposables.push(curbTex, curbMat, leftCurbGeo, rightCurbGeo);

    // 3. VISIBLE Physical Concrete Guardrail Walls (Replaces invisible wall feeling!)
    const wallTex = makeWallBarrierTexture(track.config.curbA, maxAniso);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.62,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const leftWallGeo = buildBarrierWallGeometry(track, -halfBarrier, 2.05, 0.065, true);
    const rightWallGeo = buildBarrierWallGeometry(track, halfBarrier, 2.05, 0.065, false);
    const leftWall = new THREE.Mesh(leftWallGeo, wallMat);
    const rightWall = new THREE.Mesh(rightWallGeo, wallMat);
    leftWall.receiveShadow = true;
    rightWall.receiveShadow = true;
    scene.add(leftWall, rightWall);
    disposables.push(wallTex, wallMat, leftWallGeo, rightWallGeo);

    // 4. Glowing YELLOW Directional Arrows along the entire winding track!
    const arrowTex = makeYellowArrowTexture(maxAniso);
    const arrowSignMat = new THREE.MeshBasicMaterial({map: arrowTex, side: THREE.DoubleSide});
    const arrowSignGeo = new THREE.PlaneGeometry(5.8, 2.4);
    const arrowStride = 10;
    const arrowCount = Math.floor(track.samples.length / arrowStride) * 2;
    const arrowSigns = new THREE.InstancedMesh(arrowSignGeo, arrowSignMat, arrowCount);

    // Also bold glowing yellow chevron markers floating just above road centerline on corners
    const chevGeo = new THREE.ConeGeometry(1.15, 2.6, 3);
    chevGeo.rotateZ(-Math.PI / 2);
    const chevMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#F59E0B',
      emissiveIntensity: 1.45,
      roughness: 0.25,
      metalness: 0.15,
    });
    const chevStride = 14;
    const chevCount = Math.floor(track.samples.length / chevStride);
    const roadChevrons = new THREE.InstancedMesh(chevGeo, chevMat, chevCount);

    let aIdx = 0;
    for (let i = 0; i < track.samples.length; i += arrowStride) {
      const sp = track.samples[i];
      const yaw = Math.atan2(sp.tz, sp.tx);
      for (const side of [-1, 1]) {
        if (aIdx >= arrowCount) break;
        TMP_V1.set(sp.x + sp.nx * (side * (halfBarrier + 0.18)), sp.y + 3.1, sp.z + sp.nz * (side * (halfBarrier + 0.18)));
        TMP_QUAT.setFromAxisAngle(UP_AXIS, -yaw);
        TMP_SCALE.set(1, 1, 1);
        TMP_MAT4.compose(TMP_V1, TMP_QUAT, TMP_SCALE);
        arrowSigns.setMatrixAt(aIdx++, TMP_MAT4);
      }
    }
    arrowSigns.count = aIdx;
    arrowSigns.instanceMatrix.needsUpdate = true;
    arrowSigns.computeBoundingSphere();
    scene.add(arrowSigns);

    let cIdx = 0;
    for (let i = 0; i < track.samples.length; i += chevStride) {
      const sp = track.samples[i];
      const yaw = Math.atan2(sp.tz, sp.tx);
      TMP_V1.set(sp.x, sp.y + 0.35, sp.z);
      TMP_QUAT.setFromAxisAngle(UP_AXIS, -yaw);
      TMP_SCALE.set(1.2, 0.32, 1.35);
      TMP_MAT4.compose(TMP_V1, TMP_QUAT, TMP_SCALE);
      roadChevrons.setMatrixAt(cIdx++, TMP_MAT4);
    }
    roadChevrons.count = cIdx;
    roadChevrons.instanceMatrix.needsUpdate = true;
    roadChevrons.computeBoundingSphere();
    scene.add(roadChevrons);
    disposables.push(arrowTex, arrowSignMat, arrowSignGeo, chevGeo, chevMat);

    // 5. Spectator Grandstands (Khán đài) + Animated Cheering Crowd + Floodlights
    const spectatorPositions: Array<{x: number; y: number; z: number; phase: number; color: string}> = [];
    const crowdColors = ['#EF4444', '#0EA5E9', '#FACC15', '#10B981', '#EC4899', '#A855F7', '#F8FAFC'];
    const grandstandSpots = [0.0, 0.14, 0.31, 0.48, 0.65, 0.84];
    const poleGeo = new THREE.CylinderGeometry(0.35, 0.55, 19, 8);
    const poleMat = new THREE.MeshStandardMaterial({color: '#334155', roughness: 0.4, metalness: 0.75});
    const lampHeadGeo = new THREE.BoxGeometry(3.8, 1.2, 1.4);
    const lampHeadMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#FEF9C3',
      emissiveIntensity: track.config.nightFog ? 2.6 : 1.0,
    });
    disposables.push(poleGeo, poleMat, lampHeadGeo, lampHeadMat);

    for (let gi = 0; gi < grandstandSpots.length; gi++) {
      const spIdx = Math.floor(grandstandSpots[gi] * track.samples.length) % track.samples.length;
      const sp = track.samples[spIdx];
      const side = gi % 2 === 0 ? 1 : -1;
      const distOut = halfBarrier + 9.5;
      const gx = sp.x + sp.nx * (side * distOut);
      const gz = sp.z + sp.nz * (side * distOut);

      // Verify grandstand doesn't overlap another twisty curve of the track
      let clear = true;
      for (let k = 0; k < track.samples.length; k += 6) {
        const other = track.samples[k];
        const d2 = (gx - other.x) ** 2 + (gz - other.z) ** 2;
        if (d2 < (halfBarrier + 3.5) ** 2) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      const stand = createGrandstandGroup(track.config.curbA);
      stand.position.set(gx, Math.max(0, sp.y - 0.1), gz);
      const faceYaw = Math.atan2(sp.x - gx, sp.z - gz);
      stand.rotation.y = faceYaw;
      scene.add(stand);

      // Add tall stadium floodlight tower next to grandstand
      const tower = new THREE.Group();
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 9.5;
      const lamp = new THREE.Mesh(lampHeadGeo, lampHeadMat);
      lamp.position.y = 19.2;
      tower.add(pole, lamp);
      tower.position.set(gx + sp.tx * 18, sp.y, gz + sp.tz * 18);
      tower.rotation.y = faceYaw;
      scene.add(tower);

      // Populate colorful spectator seats on this grandstand
      const cosF = Math.cos(faceYaw);
      const sinF = Math.sin(faceYaw);
      for (let row = 0; row < 4; row++) {
        for (let col = -5; col <= 5; col++) {
          if ((row * 7 + col * 3 + gi) % 5 === 0) continue; // natural sparse gaps
          const lx = col * 2.35;
          const lz = 2.9 - row * 2.1;
          const wx = gx + lx * cosF + lz * sinF;
          const wz = gz - lx * sinF + lz * cosF;
          const wy = Math.max(0, sp.y - 0.1) + 3.1 + row * 1.45;
          spectatorPositions.push({
            x: wx,
            y: wy,
            z: wz,
            phase: row * 1.1 + col * 0.7 + gi,
            color: crowdColors[Math.abs(col * 3 + row * 5 + gi) % crowdColors.length],
          });
        }
      }
    }

    const specGeo = new THREE.BoxGeometry(0.95, 1.35, 0.75);
    const specMat = new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.7});
    const crowdMesh = new THREE.InstancedMesh(specGeo, specMat, Math.max(1, spectatorPositions.length));
    spectatorPositions.forEach((s, idx) => {
      TMP_V1.set(s.x, s.y, s.z);
      TMP_QUAT.identity();
      TMP_SCALE.set(1, 1, 1);
      TMP_MAT4.compose(TMP_V1, TMP_QUAT, TMP_SCALE);
      crowdMesh.setMatrixAt(idx, TMP_MAT4);
      TMP_COLOR.set(s.color);
      crowdMesh.setColorAt(idx, TMP_COLOR);
    });
    crowdMesh.count = spectatorPositions.length;
    crowdMesh.instanceMatrix.needsUpdate = true;
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    crowdMesh.computeBoundingSphere();
    if (spectatorPositions.length > 0) scene.add(crowdMesh);
    disposables.push(specGeo, specMat);

    // 6. Start/Finish Checkered Line & Gantry Arch
    const checkerTex = makeCheckerTexture(maxAniso);
    const checkerMat = new THREE.MeshStandardMaterial({map: checkerTex, roughness: 0.45});
    const startSample = track.samples[0];
    const startAngle = Math.atan2(startSample.tz, startSample.tx);

    const gantry = new THREE.Group();
    gantry.position.set(startSample.x, startSample.y, startSample.z);
    gantry.rotation.y = -startAngle;

    const startLineGeo = new THREE.PlaneGeometry(track.config.roadWidth, 4.4);
    const startLine = new THREE.Mesh(startLineGeo, checkerMat);
    startLine.rotation.x = -Math.PI / 2;
    startLine.rotation.z = Math.PI / 2;
    startLine.position.set(0, 0.1, 0);
    gantry.add(startLine);

    const pillarGeo = new THREE.BoxGeometry(1.5, 10.6, 1.5);
    const pillarMat = new THREE.MeshStandardMaterial({color: '#F8FAFC', roughness: 0.35, metalness: 0.2});
    const pLeft = new THREE.Mesh(pillarGeo, pillarMat);
    pLeft.position.set(0, 5.3, -halfBarrier);
    const pRight = pLeft.clone();
    pRight.position.z = halfBarrier;
    const bannerGeo = new THREE.BoxGeometry(1.8, 2.4, track.config.barrierWidth + 2.2);
    const banner = new THREE.Mesh(bannerGeo, checkerMat);
    banner.position.set(0, 9.6, 0);
    gantry.add(pLeft, pRight, banner);

    const bulbGeo = new THREE.SphereGeometry(0.6, 12, 10);
    const bulbMats = [
      new THREE.MeshStandardMaterial({color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 1.5}),
      new THREE.MeshStandardMaterial({color: '#F59E0B', emissive: '#F59E0B', emissiveIntensity: 0.2}),
      new THREE.MeshStandardMaterial({color: '#22C55E', emissive: '#22C55E', emissiveIntensity: 0.2}),
    ];
    bulbMats.forEach((bm, idx) => {
      const bulb = new THREE.Mesh(bulbGeo, bm);
      bulb.position.set(1.05, 7.8, (idx - 1) * 2.4);
      gantry.add(bulb);
      disposables.push(bm);
    });
    scene.add(gantry);
    disposables.push(checkerTex, checkerMat, startLineGeo, pillarGeo, pillarMat, bannerGeo, bulbGeo);

    // 7. Boost Pads & Hazard Zones
    const boostTex = makeBoostPadTexture(maxAniso);
    const boostMat = new THREE.MeshBasicMaterial({map: boostTex});
    const boostGeo = new THREE.PlaneGeometry(6.4, 5.8);
    for (const pad of track.boostPads) {
      const m = new THREE.Mesh(boostGeo, boostMat);
      m.position.set(pad.x, pad.y + 0.08, pad.z);
      m.rotation.order = 'YXZ';
      m.rotation.y = -pad.angle;
      m.rotation.x = -Math.PI / 2;
      scene.add(m);
    }
    disposables.push(boostTex, boostMat, boostGeo);

    if (track.hazardZones.length > 0) {
      const hzGeo = new THREE.CylinderGeometry(1, 1, 0.14, 20);
      const isLava = track.hazardZones[0].kind === 'lava';
      const hzMat = new THREE.MeshStandardMaterial({
        color: isLava ? '#F97316' : '#4D7C0F',
        emissive: isLava ? '#EA580C' : '#365314',
        emissiveIntensity: isLava ? 1.55 : 0.4,
        roughness: 0.25,
      });
      for (const hz of track.hazardZones) {
        const mesh = new THREE.Mesh(hzGeo, hzMat);
        mesh.scale.set(hz.radius, 1, hz.radius);
        mesh.position.set(hz.x, hz.y + 0.06, hz.z);
        scene.add(mesh);
      }
      disposables.push(hzGeo, hzMat);
    }

    // 8. Animated Track Obstacles (Sweeper / Spinner / Bumper synced with server!)
    const hazardStripeTex = makeHazardStripeTexture(maxAniso);
    disposables.push(hazardStripeTex);
    const obstacleMeshes: Array<{obs: CompiledTrackObstacle; group: THREE.Group}> = [];
    for (const obs of track.obstacles) {
      const og = createObstacleRig(obs, hazardStripeTex);
      og.position.set(obs.baseX, obs.baseY, obs.baseZ);
      scene.add(og);
      obstacleMeshes.push({obs, group: og});
    }

    // 9. Floating `?` Item Boxes
    const boxTex = makeItemBoxTexture(maxAniso);
    const boxGeo = new THREE.BoxGeometry(2.15, 2.15, 2.15);
    const boxMat = new THREE.MeshPhysicalMaterial({
      map: boxTex,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.94,
      emissive: '#F59E0B',
      emissiveIntensity: 0.3,
    });
    const boxMeshes = new Map<number, THREE.Mesh>();
    for (const ib of track.itemBoxes) {
      const m = new THREE.Mesh(boxGeo, boxMat);
      m.position.set(ib.x, ib.y + 0.45, ib.z);
      m.castShadow = true;
      scene.add(m);
      boxMeshes.set(ib.id, m);
    }
    disposables.push(boxTex, boxGeo, boxMat);

    // 10. Instanced Biome Scenery Props outside barriers & grandstands
    const propCount = 120;
    const trunkGeo = new THREE.CylinderGeometry(0.55, 0.85, 6.2, 7);
    const crownGeo =
      track.config.propTheme === 'ice' || track.config.propTheme === 'volcano'
        ? new THREE.ConeGeometry(3.2, 10.5, 6)
        : track.config.propTheme === 'neon'
          ? new THREE.BoxGeometry(2.2, 18, 2.2)
          : new THREE.DodecahedronGeometry(3.8, 0);

    const trunkColor =
      track.config.propTheme === 'ice'
        ? '#7DD3FC'
        : track.config.propTheme === 'volcano'
          ? '#292524'
          : track.config.propTheme === 'neon'
            ? '#1E293B'
            : '#6B4423';
    const crownColor =
      track.config.propTheme === 'sakura'
        ? '#F9A8D4'
        : track.config.propTheme === 'ice'
          ? '#BAE6FD'
          : track.config.propTheme === 'volcano'
            ? '#EF4444'
            : track.config.propTheme === 'neon'
              ? '#D946EF'
              : track.config.propTheme === 'swamp'
                ? '#3F6212'
                : '#15803D';

    const trunkMat = new THREE.MeshStandardMaterial({color: trunkColor, roughness: 0.85});
    const crownMat = new THREE.MeshStandardMaterial({
      color: crownColor,
      roughness: track.config.propTheme === 'ice' ? 0.18 : 0.72,
      emissive:
        track.config.propTheme === 'neon'
          ? '#A855F7'
          : track.config.propTheme === 'volcano'
            ? '#9A3412'
            : '#000000',
      emissiveIntensity: track.config.propTheme === 'neon' ? 1.25 : 0.55,
    });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, propCount);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, propCount);
    let placed = 0;
    let seed = 42;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let attempt = 0; attempt < 520 && placed < propCount; attempt++) {
      const px = (nextRand() - 0.5) * 480;
      const pz = (nextRand() - 0.5) * 460 + 85;
      let minD2 = Infinity;
      for (let k = 0; k < track.samples.length; k += 5) {
        const sp = track.samples[k];
        const d2 = (px - sp.x) ** 2 + (pz - sp.z) ** 2;
        if (d2 < minD2) minD2 = d2;
      }
      const safeDist = halfBarrier + 18;
      if (minD2 < safeDist * safeDist) continue;
      const sScale = 0.82 + nextRand() * 0.95;
      TMP_V1.set(px, 2.8 * sScale, pz);
      TMP_QUAT.setFromAxisAngle(UP_AXIS, nextRand() * Math.PI * 2);
      TMP_SCALE.set(sScale, sScale, sScale);
      TMP_MAT4.compose(TMP_V1, TMP_QUAT, TMP_SCALE);
      trunks.setMatrixAt(placed, TMP_MAT4);
      TMP_V1.set(px, 7.2 * sScale, pz);
      TMP_MAT4.compose(TMP_V1, TMP_QUAT, TMP_SCALE);
      crowns.setMatrixAt(placed, TMP_MAT4);
      placed++;
    }
    trunks.count = placed;
    crowns.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    scene.add(trunks, crowns);
    disposables.push(trunkGeo, crownGeo, trunkMat, crownMat);

    // 11. Ambient Particles
    const particleCount = 130;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 380;
      pPositions[i * 3 + 1] = 2 + Math.random() * 28;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 360 + 80;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pColor =
      track.config.id === 'sakura'
        ? '#F472B6'
        : track.config.id === 'volcano'
          ? '#FB923C'
          : track.config.id === 'ice'
            ? '#FFFFFF'
            : track.config.id === 'neon'
              ? '#22D3EE'
              : '#FEF08A';
    const pMat = new THREE.PointsMaterial({color: pColor, size: 0.9, transparent: true, opacity: 0.78});
    const ambientPoints = new THREE.Points(pGeo, pMat);
    scene.add(ambientPoints);
    disposables.push(pGeo, pMat);

    // 12. Shared Kart / Hazard / Shell Resources
    const wheelGeo = new THREE.CylinderGeometry(0.53, 0.53, 0.44, 16);
    wheelGeo.rotateX(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({color: '#111827', roughness: 0.8, metalness: 0.12});
    const contactShadowTex = makeContactShadowTex();
    const bananaGeo = new THREE.TorusGeometry(0.65, 0.24, 8, 12, Math.PI * 1.15);
    const bananaMat = new THREE.MeshStandardMaterial({color: '#FACC15', roughness: 0.35});
    const shellGeo = new THREE.SphereGeometry(0.95, 14, 10);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: '#0EA5E9',
      emissive: '#0284C7',
      emissiveIntensity: 0.55,
      roughness: 0.18,
      clearcoat: 0.9,
    });
    disposables.push(wheelGeo, wheelMat, contactShadowTex, bananaGeo, bananaMat, shellGeo, shellMat);

    const kartRigs = new Map<number, KartRig>();
    const hazardMeshes = new Map<number, THREE.Mesh>();
    const shellMeshes = new Map<number, THREE.Mesh>();

    for (const s of stateRef.current.activeSlots) {
      const k = stateRef.current.karts[s];
      if (!k) continue;
      const rig = createBlockyKartRig(
        k.color,
        k.dark,
        k.light,
        track.config.nightFog,
        wheelGeo,
        wheelMat,
        contactShadowTex,
      );
      rig.x = k.x;
      rig.y = k.y;
      rig.z = k.z;
      rig.angle = k.angle;
      rig.group.position.set(k.x, k.y, k.z);
      rig.group.rotation.y = -k.angle;
      scene.add(rig.group);
      kartRigs.set(s, rig);
    }

    // 13. 3rd-Person Chase Camera
    const camera = new THREE.PerspectiveCamera(64, initW / initH, 0.4, 780);
    const focusKart =
      stateRef.current.karts[mySlotRef.current] ??
      stateRef.current.karts[stateRef.current.activeSlots[0]];
    const camPos = new THREE.Vector3(
      (focusKart?.x ?? 0) - Math.cos(focusKart?.angle ?? 0) * 14,
      (focusKart?.y ?? 0) + 6,
      (focusKart?.z ?? 0) - Math.sin(focusKart?.angle ?? 0) * 14,
    );
    const camLook = new THREE.Vector3(
      (focusKart?.x ?? 0) + Math.cos(focusKart?.angle ?? 0) * 10,
      (focusKart?.y ?? 0) + 1.5,
      (focusKart?.z ?? 0) + Math.sin(focusKart?.angle ?? 0) * 10,
    );
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastCrowdUpdateMs = 0;
    let ambientDriftY = 0;
    const disabledSet = new Set<number>();
    const activeHazards = new Set<number>();
    const activeShells = new Set<number>();

    const afterDraw = (fn: (ts: number) => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      const poll = () => {
        if (disposed) return;
        const stSync = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (sync && stSync === gl.UNSIGNALED) {
          rafId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          rafId = window.setTimeout(() => fn(performance.now()), 80);
        }
      };
      rafId = window.setTimeout(poll, 5);
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const tSec = now * 0.001;
      const st = stateRef.current;

      // Countdown gantry bulbs
      if (st.countdownSec > 2.0) {
        bulbMats[0].emissiveIntensity = 2.2;
        bulbMats[1].emissiveIntensity = 0.15;
        bulbMats[2].emissiveIntensity = 0.15;
      } else if (st.countdownSec > 1.0) {
        bulbMats[0].emissiveIntensity = 0.25;
        bulbMats[1].emissiveIntensity = 2.2;
        bulbMats[2].emissiveIntensity = 0.15;
      } else if (st.countdownSec > 0) {
        bulbMats[0].emissiveIntensity = 0.2;
        bulbMats[1].emissiveIntensity = 2.2;
        bulbMats[2].emissiveIntensity = 0.2;
      } else {
        bulbMats[0].emissiveIntensity = 0.1;
        bulbMats[1].emissiveIntensity = 0.1;
        bulbMats[2].emissiveIntensity = 2.5;
      }

      // Sync moving track obstacle positions deterministically from server elapsedSec
      for (const item of obstacleMeshes) {
        const pos = getObstaclePositionAtTime(item.obs, st.elapsedSec);
        item.group.position.set(pos.x, pos.y, pos.z);
        if (item.obs.kind === 'spinner') {
          item.group.rotation.y += dt * 3.8;
        }
      }

      // Pulse yellow road chevrons slightly for high readability
      chevMat.emissiveIntensity = 1.15 + Math.sin(tSec * 5.0) * 0.45;

      // Subtle cheering spectator wave animation (~15Hz throttled, skip heavy updates on software GL)
      if (!isSoftwareGl && spectatorPositions.length > 0 && now - lastCrowdUpdateMs >= 66) {
        lastCrowdUpdateMs = now;
        for (let i = 0; i < spectatorPositions.length; i++) {
          const s = spectatorPositions[i];
          const bounce = Math.abs(Math.sin(tSec * 3.4 + s.phase)) * 0.35;
          TMP_V1.set(s.x, s.y + bounce, s.z);
          TMP_QUAT.identity();
          TMP_SCALE.set(1, 1, 1);
          TMP_MAT4.compose(TMP_V1, TMP_QUAT, TMP_SCALE);
          crowdMesh.setMatrixAt(i, TMP_MAT4);
        }
        crowdMesh.instanceMatrix.needsUpdate = true;
      }

      // Spin active Item Boxes
      disabledSet.clear();
      for (let i = 0; i < st.disabledBoxIds.length; i++) {
        disabledSet.add(st.disabledBoxIds[i]);
      }
      for (const ib of track.itemBoxes) {
        const mesh = boxMeshes.get(ib.id);
        if (!mesh) continue;
        mesh.visible = !disabledSet.has(ib.id);
        if (mesh.visible) {
          mesh.rotation.y += dt * 2.0;
          mesh.rotation.x = Math.sin(tSec * 2.2 + ib.id) * 0.22;
          mesh.position.y = ib.y + 0.4 + Math.sin(tSec * 3.1 + ib.id) * 0.24;
        }
      }

      // Drift ambient particles via transform (zero per-frame GPU buffer upload)
      const driftDown = track.config.id === 'volcano' ? 4.2 : -2.6;
      ambientDriftY += driftDown * dt;
      if (ambientDriftY > 6) ambientDriftY -= 12;
      else if (ambientDriftY < -6) ambientDriftY += 12;
      ambientPoints.position.y = ambientDriftY;

      // Interpolate Karts
      const smooth = 1 - Math.exp(-18 * dt);
      for (const slot of st.activeSlots) {
        const k = st.karts[slot];
        if (!k) continue;
        let rig = kartRigs.get(slot);
        if (!rig) {
          rig = createBlockyKartRig(
            k.color,
            k.dark,
            k.light,
            track.config.nightFog,
            wheelGeo,
            wheelMat,
            contactShadowTex,
          );
          rig.x = k.x;
          rig.y = k.y;
          rig.z = k.z;
          rig.angle = k.angle;
          scene.add(rig.group);
          kartRigs.set(slot, rig);
        }

        rig.x += (k.x - rig.x) * smooth;
        rig.y += (k.y - rig.y) * smooth;
        rig.z += (k.z - rig.z) * smooth;

        let da = k.angle - rig.angle;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        rig.angle += da * smooth;

        if (k.spinSec > 0) rig.spinAngle += dt * 15;
        else rig.spinAngle *= Math.max(0, 1 - 12 * dt);

        const targetScale = k.tinySec > 0 ? 0.58 : 1.0;
        rig.scale += (targetScale - rig.scale) * Math.min(1, 10 * dt);

        rig.group.position.set(rig.x, rig.y, rig.z);
        rig.group.rotation.y = -rig.angle + rig.spinAngle;
        rig.group.scale.setScalar(rig.scale);

        const driftYaw = k.drifting ? -k.driftDir * 0.24 : 0;
        const turnRoll = -k.steer * 0.085;
        rig.bodyGroup.rotation.y += (driftYaw - rig.bodyGroup.rotation.y) * Math.min(1, 10 * dt);
        rig.bodyGroup.rotation.x += (turnRoll - rig.bodyGroup.rotation.x) * Math.min(1, 10 * dt);

        const wheelTurn = -k.steer * 0.44;
        rig.flPivot.rotation.y = wheelTurn;
        rig.frPivot.rotation.y = wheelTurn;
        for (const w of rig.wheels) w.rotation.z -= k.speed * dt * 0.65;

        // Brake taillights brighten on S / reverse
        const isMyBraking = slot === mySlotRef.current && inputRef.current.down;
        rig.brakeMat.emissiveIntensity = isMyBraking || k.speed < -0.5 ? 2.8 : 0.45;

        const showBoost = k.boostSec > 0 || k.burnSec > 0;
        rig.flameLeft.visible = showBoost;
        rig.flameRight.visible = showBoost;
        if (showBoost) {
          const pulse = 0.8 + Math.sin(tSec * 42) * 0.35;
          rig.flameLeft.scale.set(pulse, 1, 1);
          rig.flameRight.scale.set(pulse, 1, 1);
        }

        const showSparks = k.drifting && k.driftCharge > 0.2;
        rig.sparkLeft.visible = showSparks;
        rig.sparkRight.visible = showSparks;
        if (showSparks) {
          const sparkHex = k.driftCharge >= 1.5 ? '#FACC15' : k.driftCharge >= 0.65 ? '#38BDF8' : '#FFFFFF';
          TMP_COLOR.set(sparkHex);
          (rig.sparkLeft.material as THREE.MeshBasicMaterial).color.copy(TMP_COLOR);
          rig.sparkLeft.rotation.y += dt * 16;
          rig.sparkRight.rotation.y -= dt * 16;
        }

        rig.shieldSphere.visible = k.shieldSec > 0;
        if (k.shieldSec > 0) {
          rig.shieldSphere.rotation.y += dt * 3.5;
          rig.shieldSphere.rotation.x += dt * 1.8;
        }
      }

      // Sync Banana Hazards
      activeHazards.clear();
      for (const hz of st.hazards) {
        activeHazards.add(hz.id);
        let mesh = hazardMeshes.get(hz.id);
        if (!mesh) {
          mesh = new THREE.Mesh(bananaGeo, bananaMat);
          mesh.rotation.x = Math.PI / 2;
          mesh.position.set(hz.x, hz.y + 0.45, hz.z);
          scene.add(mesh);
          hazardMeshes.set(hz.id, mesh);
        }
      }
      for (const [id, mesh] of hazardMeshes.entries()) {
        if (!activeHazards.has(id)) {
          scene.remove(mesh);
          hazardMeshes.delete(id);
        }
      }

      // Sync Shells
      activeShells.clear();
      for (const pr of st.projectiles) {
        activeShells.add(pr.id);
        let mesh = shellMeshes.get(pr.id);
        if (!mesh) {
          mesh = new THREE.Mesh(shellGeo, shellMat);
          scene.add(mesh);
          shellMeshes.set(pr.id, mesh);
        }
        mesh.position.x += (pr.x - mesh.position.x) * 0.65;
        mesh.position.y = pr.y;
        mesh.position.z += (pr.z - mesh.position.z) * 0.65;
        mesh.rotation.y += dt * 14;
      }
      for (const [id, mesh] of shellMeshes.entries()) {
        if (!activeShells.has(id)) {
          scene.remove(mesh);
          shellMeshes.delete(id);
        }
      }

      // 3rd-Person Chase Camera
      const myRig = kartRigs.get(mySlotRef.current) ?? kartRigs.values().next().value;
      const myKartState = st.karts[mySlotRef.current];
      if (myRig) {
        const fwdX = Math.cos(myRig.angle);
        const fwdZ = Math.sin(myRig.angle);
        const camDist = 13.8;
        const camH = 5.8;
        TMP_V1.set(myRig.x - fwdX * camDist, myRig.y + camH, myRig.z - fwdZ * camDist);
        TMP_V2.set(myRig.x + fwdX * 12.0, myRig.y + 1.9, myRig.z + fwdZ * 12.0);
        const camLerp = 1 - Math.exp(-8.5 * dt);
        camPos.lerp(TMP_V1, camLerp);
        camLook.lerp(TMP_V2, camLerp);
        camera.position.copy(camPos);

        if (camShakeRef.current > 0.01) {
          const s = camShakeRef.current;
          camera.position.x += (Math.random() - 0.5) * s;
          camera.position.y += (Math.random() - 0.5) * s * 0.7;
          camera.position.z += (Math.random() - 0.5) * s;
          camShakeRef.current *= Math.max(0, 1 - 10 * dt);
        } else {
          camShakeRef.current = 0;
        }
        camera.lookAt(camLook);

        const targetFov = myKartState && myKartState.boostSec > 0 ? 74 : 64;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, 7 * dt);
          camera.updateProjectionMatrix();
        }
      }

      renderer.render(scene, camera);

      // Floating HTML nameplates
      const w = container.clientWidth;
      const h = container.clientHeight;
      for (const slot of st.activeSlots) {
        const el = labelRefs.current[slot];
        const rig = kartRigs.get(slot);
        if (!el) continue;
        if (!showNamesRef.current || !rig || slot === mySlotRef.current) {
          el.style.opacity = '0';
          continue;
        }
        TMP_V3.set(rig.x, rig.y + 3.6 * rig.scale, rig.z);
        if (TMP_V3.distanceToSquared(camera.position) > 165 * 165) {
          el.style.opacity = '0';
          continue;
        }
        TMP_V4.copy(TMP_V3).project(camera);
        if (TMP_V4.z > 1 || TMP_V4.z < -1) {
          el.style.opacity = '0';
          continue;
        }
        const sx = (TMP_V4.x * 0.5 + 0.5) * w;
        const sy = (-TMP_V4.y * 0.5 + 0.5) * h;
        el.style.opacity = '1';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }

      if (isSoftwareGl) afterDraw(tick);
      else rafId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      ro.disconnect();
      for (const rig of kartRigs.values()) {
        rig.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m?.dispose());
          }
        });
      }
      for (const item of obstacleMeshes) {
        item.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m?.dispose());
          }
        });
      }
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [track]);

  const myKart = state.karts[mySlot];
  const sortedRacers = useMemo(() => {
    return state.activeSlots
      .map((s) => state.karts[s])
      .filter((k): k is BlockyRaceKartState => Boolean(k))
      .sort((a, b) => a.rank - b.rank);
  }, [state.activeSlots, state.karts]);

  const minimapData = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const sp of track.samples) {
      if (sp.x < minX) minX = sp.x;
      if (sp.x > maxX) maxX = sp.x;
      if (sp.z < minZ) minZ = sp.z;
      if (sp.z > maxZ) maxZ = sp.z;
    }
    const span = Math.max(maxX - minX, maxZ - minZ, 1);
    const pad = 12;
    const scale = (110 - pad * 2) / span;
    const offX = (110 - (maxX - minX) * scale) * 0.5;
    const offY = (110 - (maxZ - minZ) * scale) * 0.5;
    const toPt = (x: number, z: number) => ({
      mx: offX + (x - minX) * scale,
      my: offY + (z - minZ) * scale,
    });
    const pts: string[] = [];
    for (let i = 0; i < track.samples.length; i += 4) {
      const {mx, my} = toPt(track.samples[i].x, track.samples[i].z);
      pts.push(`${i === 0 ? 'M' : 'L'}${mx.toFixed(1)},${my.toFixed(1)}`);
    }
    return {path: `${pts.join(' ')} Z`, toPt};
  }, [track]);

  const myEffect = getShopEffectById(myKart?.effectId);
  const heldItem = myKart?.item ? ITEM_META[myKart.item] : null;
  const speedKmh = myKart ? Math.round(Math.abs(myKart.speed) * 2.2) : 0;

  return (
    <div className="space-y-2.5 select-none">
      {/* Main 3D Viewport (zero backdrop-blur over WebGL) */}
      <div className="relative w-full h-[58vh] min-h-[380px] max-h-[660px] rounded-2xl overflow-hidden border-2 border-slate-800 bg-slate-950 shadow-xl">
        <div ref={mountRef} className="absolute inset-0" />

        {/* Projected 3D Player Nameplates */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {state.activeSlots.map((slot) => {
            const k = state.karts[slot];
            if (!k || slot === mySlot) return null;
            return (
              <div
                key={slot}
                ref={(el) => {
                  labelRefs.current[slot] = el;
                }}
                style={{opacity: 0, willChange: 'transform'}}
                className="absolute top-0 left-0 px-2 py-0.5 rounded-md bg-slate-950/90 border border-white/25 text-[10px] font-extrabold text-white whitespace-nowrap shadow"
              >
                #{k.rank} {k.nickname}
              </div>
            );
          })}
        </div>

        {/* Top-Left HUD */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border border-white/15 px-3 py-2 text-white shadow-lg">
            <span className="text-xl sm:text-2xl font-black text-amber-400 tabular-nums leading-none">
              {myKart ? RANK_LABELS[myKart.rank - 1] || `#${myKart.rank}` : '#1'}
            </span>
            <div className="h-6 w-px bg-white/20" />
            <div className="leading-tight">
              <p className="text-[11px] font-extrabold text-sky-300 tabular-nums">
                Vòng {Math.min(myKart?.lap ?? 1, state.totalLaps)}/{state.totalLaps}
              </p>
              <p className="text-[10px] font-bold text-slate-300 tabular-nums">{speedKmh} km/h</p>
            </div>
          </div>

          <div className="rounded-lg bg-slate-950/85 border border-white/10 px-2.5 py-1 text-[10px] font-bold text-slate-200 flex items-center gap-1.5">
            <span>{track.config.name}</span>
            <span className="text-amber-300">· {track.config.effectBadge}</span>
          </div>

          {myEffect && (
            <div className="rounded-lg bg-slate-950/85 border border-white/10 px-2.5 py-0.5 text-[10px] font-bold text-pink-300">
              ✨ {myEffect.name}
            </div>
          )}
        </div>

        {/* Top-Right HUD: Item Button + Minimap */}
        <div className="absolute top-3 right-3 flex items-start gap-2">
          <button
            type="button"
            disabled={!heldItem || status !== 'playing'}
            onClick={() => onUseItem()}
            className={`w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border-2 flex flex-col items-center justify-center shadow-lg transition cursor-pointer ${
              heldItem
                ? 'bg-slate-900 border-amber-400 hover:scale-105 active:scale-95'
                : 'bg-slate-950/85 border-white/15 opacity-80'
            }`}
            title={heldItem ? `Dùng ${heldItem.label} (E)` : 'Chạy qua hộp ? để nhận vật phẩm'}
          >
            {heldItem ? (
              <>
                <span className="text-2xl leading-none">{heldItem.icon}</span>
                <span className="mt-1 text-[9px] font-extrabold text-amber-300 leading-none">
                  Dùng (E)
                </span>
              </>
            ) : (
              <span className="text-xl font-black text-slate-500">?</span>
            )}
          </button>

          <div className="pointer-events-none hidden sm:block rounded-xl bg-slate-950/90 border border-white/15 p-1.5 shadow-lg">
            <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
              <path d={minimapData.path} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="6" strokeLinejoin="round" />
              <path d={minimapData.path} fill="none" stroke="#FACC15" strokeWidth="2.5" strokeLinejoin="round" />
              {sortedRacers.map((k) => {
                const {mx, my} = minimapData.toPt(k.x, k.z);
                const isMe = k.slot === mySlot;
                return (
                  <circle
                    key={k.slot}
                    cx={mx}
                    cy={my}
                    r={isMe ? 4.4 : 3.2}
                    fill={isMe ? '#FACC15' : k.color}
                    stroke="#0F172A"
                    strokeWidth="1.2"
                  />
                );
              })}
            </svg>
          </div>
        </div>

        {/* Countdown Overlay */}
        {state.countdownSec > 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="rounded-3xl bg-slate-950/92 border-2 border-amber-400 px-8 py-4 text-center shadow-2xl">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Chuẩn bị xuất phát
              </p>
              <p className="text-5xl font-black text-white tabular-nums mt-1">
                {Math.ceil(state.countdownSec)}
              </p>
            </div>
          </div>
        )}

        {/* Active Buffs & Event Banner */}
        <div className="pointer-events-none absolute bottom-22 sm:bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[90%]">
          {myKart && (myKart.shieldSec || myKart.boostSec || myKart.burnSec || myKart.mudSlowSec || myKart.tinySec) ? (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {myKart.shieldSec > 0 && (
                <span className="rounded-md bg-amber-500 text-slate-950 px-2.5 py-0.5 text-[10px] font-black">
                  ⭐ Khiên Sao {myKart.shieldSec.toFixed(1)}s
                </span>
              )}
              {myKart.boostSec > 0 && (
                <span className="rounded-md bg-cyan-400 text-slate-950 px-2.5 py-0.5 text-[10px] font-black">
                  🔥 Tăng Tốc {myKart.boostSec.toFixed(1)}s
                </span>
              )}
              {myKart.burnSec > 0 && (
                <span className="rounded-md bg-rose-600 text-white px-2.5 py-0.5 text-[10px] font-black">
                  🔥 Bỏng Dung Nham
                </span>
              )}
              {myKart.mudSlowSec > 0 && (
                <span className="rounded-md bg-lime-700 text-white px-2.5 py-0.5 text-[10px] font-black">
                  ☠️ Bùn Đầm Lầy
                </span>
              )}
              {myKart.tinySec > 0 && (
                <span className="rounded-md bg-purple-600 text-white px-2.5 py-0.5 text-[10px] font-black">
                  ⚡ Thu Nhỏ
                </span>
              )}
            </div>
          ) : null}

          <div className="rounded-lg bg-slate-950/90 border border-white/15 px-3 py-1 text-[11px] font-bold text-slate-100 truncate max-w-full">
            {state.lastEvent}
          </div>
        </div>

        {/* Ninja Lead-style Mobile Controls (Drag-slide Steer Pad + Ergonomic Action Cluster) */}
        {status === 'playing' && (
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between pointer-events-none gap-2">
            {/* Left Thumb: Ninja Lead smooth drag/slide steering pad */}
            <div
              onPointerDown={handleNinjaPadDown}
              onPointerMove={handleNinjaPadMove}
              onPointerUp={handleNinjaPadUp}
              onPointerCancel={handleNinjaPadUp}
              className="pointer-events-auto relative w-40 sm:w-44 h-16 rounded-2xl bg-slate-950/88 border-2 border-amber-400/55 flex items-center justify-between px-4 touch-none cursor-grab active:cursor-grabbing shadow-lg"
            >
              <span className="text-lg font-black text-white/80">◀</span>
              <span className="text-[10px] font-extrabold text-amber-300 uppercase tracking-wide">
                Vuốt lái
              </span>
              <span className="text-lg font-black text-white/80">▶</span>
              <div
                style={{
                  transform: `translate3d(${((ninjaSteerVisual || tiltSteerDisplay) * 46).toFixed(1)}px, 0, 0)`,
                }}
                className="pointer-events-none absolute left-1/2 -ml-4 top-2 w-8 h-11 rounded-xl bg-amber-400/30 border-2 border-amber-400 transition-transform duration-75"
              />
            </div>

            {/* Right Thumb: Compact Item / Drift / Brake(S) / Gas(W) */}
            <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
              {heldItem && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onUseItem();
                  }}
                  className="w-14 h-14 rounded-2xl bg-amber-400 border-2 border-white text-slate-950 font-black text-xl flex items-center justify-center touch-none cursor-pointer shadow-lg active:scale-95"
                  title="Dùng vật phẩm (E)"
                >
                  {heldItem.icon}
                </button>
              )}
              {driftMode !== 'off' && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setControlFlag('drift', true);
                  }}
                  onPointerUp={() => setControlFlag('drift', false)}
                  onPointerLeave={() => setControlFlag('drift', false)}
                  onPointerCancel={() => setControlFlag('drift', false)}
                  className={`px-3 h-14 rounded-2xl border-2 font-extrabold text-[11px] touch-none cursor-pointer ${
                    touchState.drift || (driftMode === 'auto' && myKart?.drifting)
                      ? 'bg-amber-400 border-white text-slate-950'
                      : 'bg-slate-950/88 border-amber-400/60 text-amber-300'
                  }`}
                >
                  {driftMode === 'auto' ? 'Auto Drift' : 'Drift'}
                </button>
              )}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setControlFlag('down', true);
                }}
                onPointerUp={() => setControlFlag('down', false)}
                onPointerLeave={() => setControlFlag('down', false)}
                onPointerCancel={() => setControlFlag('down', false)}
                className={`px-3.5 h-14 rounded-2xl border-2 font-extrabold text-[11px] touch-none cursor-pointer ${
                  touchState.down
                    ? 'bg-rose-500 border-white text-white'
                    : 'bg-slate-950/88 border-white/25 text-rose-300'
                }`}
              >
                Phanh/S
              </button>
              {!autoGas && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setControlFlag('up', true);
                  }}
                  onPointerUp={() => setControlFlag('up', false)}
                  onPointerLeave={() => setControlFlag('up', false)}
                  onPointerCancel={() => setControlFlag('up', false)}
                  className={`px-4 h-14 rounded-2xl border-2 font-black text-xs touch-none cursor-pointer ${
                    touchState.up
                      ? 'bg-emerald-400 border-white text-slate-950'
                      : 'bg-emerald-600 border-emerald-300 text-white'
                  }`}
                >
                  GA (W)
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Driving Assist Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAutoGas}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition ${
              autoGas
                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Tự động Ga: {autoGas ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={cycleDriftMode}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition ${
              driftMode === 'auto'
                ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                : driftMode === 'manual'
                  ? 'bg-sky-500/15 border-sky-500 text-sky-700 dark:text-sky-300'
                  : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>
              Drift: {driftMode === 'auto' ? 'Tự động' : driftMode === 'manual' ? 'Thủ công' : 'Tắt'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTiltSteer}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition ${
              tiltEnabled
                ? 'bg-indigo-500/15 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Nghiêng lái: {tiltEnabled ? 'Bật' : 'Tắt'}</span>
          </button>

          {tiltEnabled && (
            <button
              type="button"
              onClick={recalibrateTilt}
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Cân bằng</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleHaptic}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition ${
              hapticOn
                ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <Vibrate className="w-3.5 h-3.5" />
            <span>Rung: {hapticOn ? 'Bật' : 'Tắt'}</span>
          </button>
        </div>

        {tiltNotice && (
          <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
            {tiltNotice}
          </span>
        )}
      </div>

      {/* Bottom Compact Leaderboard & Keyboard Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {sortedRacers.slice(0, 6).map((k) => (
            <span
              key={k.slot}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                k.slot === mySlot
                  ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-900 dark:text-amber-200'
                  : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
              }`}
            >
              <span className="font-black">#{k.rank}</span>
              <span className="w-2 h-2 rounded-full inline-block" style={{backgroundColor: k.color}} />
              <span className="truncate max-w-[85px]">{k.nickname}</span>
              {k.finished && <span>🏁</span>}
            </span>
          ))}
        </div>
        <p className="text-[10px] font-semibold text-[var(--text-muted)]">
          PC: <strong className="text-[var(--text-primary)]">WASD</strong> Di chuyển (
          <strong className="text-[var(--text-primary)]">S</strong> Phanh/Lùi) ·{' '}
          <strong className="text-[var(--text-primary)]">Space</strong> Drift ·{' '}
          <strong className="text-[var(--text-primary)]">E</strong> Dùng Vật Phẩm
        </p>
      </div>
    </div>
  );
};
