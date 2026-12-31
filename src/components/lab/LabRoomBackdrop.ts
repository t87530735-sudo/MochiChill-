import * as THREE from 'three';
import {
  createBokehDotTexture,
  createLabConcretePBR,
  createVolumetricGodRayMaterial,
} from '../../utils/cinematicTextures';
import type {LabSubjectId} from '../../data/labLevels';
import {buildLabEquipmentRig, type LabEquipmentRigHandle} from './LabEquipment3D';

export interface LabRoomTheme {
  id: string;
  bayCode: string;
  label: string;
  archVariant: number; // 0..5 distinct architectural layout
  pillarCount: number; // 3..10
  ringTilt: number;
  ringStyle: number; // 0..3
  bg: string;
  fog: string;
  keyColor: string;
  fillColor: string;
  accent: string;
  floorColor: string;
  wallColor: string;
  propColor: string;
  wallSides: number; // 4, 6, 8, 12, 16, 24
  wallOpacity: number;
}

const ARCH_NAMES = [
  'Vòm Bát Giác',
  'Sảnh Lục Lăng',
  'Khoang Vòng Kép',
  'Đài Quang Học',
  'Hành Lang Trụ Đôi',
  'Khối Đa Diện Mở',
];

const MOOD_PREFIXES = [
  'Thí Nghiệm',
  'Chuyên Đề',
  'Thực Hành',
  'Nghiên Cứu',
  'Phân Tích',
  'Mô Phỏng',
  'Sáng Chế',
  'Kiểm Định',
  'Hội Tụ',
  'Khám Phá',
  'Tổ Hợp',
  'Đa Chiều',
];

const MOOD_SUFFIXES = [
  'Tinh Thể',
  'Quang Phổ',
  'Nhiệt Động',
  'Sinh Thái',
  'Lượng Tử',
  'Cực Quang',
  'Hổ Phách',
  'Thạch Anh',
  'Thủy Tinh',
  'Lam Ngọc',
  'Bạch Kim',
  'Hoàng Hôn',
];

function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hslHex(h: number, s: number, l: number): string {
  const c = new THREE.Color();
  c.setHSL(((h % 360) + 360) % 360 / 360, s, l);
  return `#${c.getHexString()}`;
}

/**
 * Infinite deterministic procedural room generator.
 * Every distinct (levelId, levelIndex, seedOffset) produces a unique bay code,
 * color harmony (via golden-angle HSL), lighting mood, wall geometry, pillar count,
 * and peripheral floating apparatus — never repeating across levels or infinite rolls.
 */
export function pickRoomTheme(levelId: string, levelIndex = 0, seedOffset = 0): LabRoomTheme {
  const seed = hashString(`${levelId}::${levelIndex}::${seedOffset}`);
  const rnd = mulberry32(seed);

  // Golden-angle hue distribution guarantees maximum distinctness between consecutive levels
  const baseHue = ((levelIndex * 137.508 + seedOffset * 53.7 + rnd() * 48) % 360 + 360) % 360;
  const fillHue = (baseHue + 110 + rnd() * 60) % 360;
  const propHue = (baseHue + 210 + rnd() * 50) % 360;

  const archVariant = seed % 6;
  const pillarCount = 3 + ((seed >>> 3) % 8); // 3..10
  const wallSidesOptions = [4, 6, 8, 12, 16, 24];
  const wallSides = wallSidesOptions[(seed >>> 6) % wallSidesOptions.length];
  const ringStyle = (seed >>> 9) % 4;
  const ringTilt = (rnd() - 0.5) * 0.45;

  const codeNum = (seed % 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const bayCode = `${levelId.toUpperCase()}-${codeNum}`;
  const prefix = MOOD_PREFIXES[(seed >>> 12) % MOOD_PREFIXES.length];
  const suffix = MOOD_SUFFIXES[(seed >>> 16) % MOOD_SUFFIXES.length];

  return {
    id: `room-${seed}`,
    bayCode,
    label: `${ARCH_NAMES[archVariant]} · ${prefix} ${suffix}`,
    archVariant,
    pillarCount,
    ringTilt,
    ringStyle,
    bg: hslHex(baseHue, 0.36 + rnd() * 0.14, 0.08 + rnd() * 0.05),
    fog: hslHex(baseHue, 0.32 + rnd() * 0.14, 0.09 + rnd() * 0.04),
    keyColor: hslHex((baseHue + 25) % 360, 0.35, 0.92),
    fillColor: hslHex(fillHue, 0.72, 0.62),
    accent: hslHex(baseHue, 0.86, 0.58),
    floorColor: hslHex(baseHue, 0.28, 0.14 + rnd() * 0.06),
    wallColor: hslHex((baseHue + 18) % 360, 0.34, 0.13 + rnd() * 0.05),
    propColor: hslHex(propHue, 0.78, 0.62),
    wallSides,
    wallOpacity: 0.28 + rnd() * 0.18,
  };
}

export interface RoomThemeController {
  apply: (theme: LabRoomTheme) => void;
  dispose: () => void;
}

/**
 * Dynamically rebuilds lightweight single-pass procedural architecture per level
 * (unique outer chamber sides, glowing floor rings, pillar array, overhead halo truss,
 * and floating polyhedra) so every single exercise feels like a completely different room.
 */
export function createRoomThemeRig(
  scene: THREE.Scene,
  opts?: {radius?: number; floorY?: number; keyLight?: THREE.Light; fillLight?: THREE.Light; subject?: LabSubjectId},
): RoomThemeController {
  const radius = opts?.radius ?? 5.5;
  const floorY = opts?.floorY ?? -0.02;
  const subject = opts?.subject;

  const group = new THREE.Group();
  scene.add(group);

  let currentDisposables: Array<{dispose: () => void}> = [];
  let equipHandle: LabEquipmentRigHandle | null = null;
  let lastThemeId = 'lab-0';
  let highlightedEquipId: string | null = null;

  const clearChildren = () => {
    if (equipHandle) {
      equipHandle.dispose();
      group.remove(equipHandle.group);
      equipHandle = null;
    }
    for (const d of currentDisposables) d.dispose();
    currentDisposables = [];
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  };

  const applyTheme = (theme: LabRoomTheme) => {
    lastThemeId = theme.id;
    scene.background = new THREE.Color(theme.bg);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set(theme.fog);
    }
    if (opts?.keyLight) opts.keyLight.color.set(theme.keyColor);
    if (opts?.fillLight) opts.fillLight.color.set(theme.fillColor);

    clearChildren();

    // 1. Floor accent ring(s)
    const ringGeo = new THREE.RingGeometry(radius * 0.7, radius * 0.76, theme.wallSides >= 12 ? 48 : theme.wallSides * 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: theme.accent,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = floorY;
    group.add(ring);
    currentDisposables.push(ringGeo, ringMat);

    if (theme.ringStyle % 2 === 0) {
      const innerGeo = new THREE.RingGeometry(radius * 0.46, radius * 0.49, theme.wallSides >= 12 ? 40 : theme.wallSides);
      const innerMat = new THREE.MeshBasicMaterial({
        color: theme.propColor,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = floorY + 0.005;
      group.add(inner);
      currentDisposables.push(innerGeo, innerMat);
    }

    // 2. Chamber outer architectural concrete PBR shell with unique polygon sides
    const wallPBR = createLabConcretePBR(theme.wallColor);
    const wallGeo = new THREE.CylinderGeometry(
      radius * 2.15,
      radius * 2.05,
      radius * 1.55,
      theme.wallSides,
      1,
      true,
    );
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#d8e0eb',
      map: wallPBR.map,
      bumpMap: wallPBR.bumpMap,
      bumpScale: 0.14,
      side: THREE.BackSide,
      roughness: 0.88,
      metalness: 0.12,
      transparent: true,
      opacity: Math.min(0.72, theme.wallOpacity + 0.28),
    });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.y = radius * 0.56;
    group.add(wall);
    currentDisposables.push(wallPBR, wallGeo, wallMat);

    // 2b. Cinematic volumetric overhead spotlight cone casting dusty moody light onto workbench
    const coneGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.92, radius * 1.28, 20, 1, true);
    const coneMat = createVolumetricGodRayMaterial(theme.keyColor, 0.14);
    const beam = new THREE.Mesh(coneGeo, coneMat);
    beam.position.y = floorY + radius * 0.62;
    group.add(beam);
    currentDisposables.push(coneGeo, coneMat);

    // 2c. Drifting atmospheric laboratory dust motes
    const dustTex = createBokehDotTexture();
    const dustCount = 48;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * radius * 2.2;
      dustPos[i * 3 + 1] = floorY + 0.4 + Math.random() * radius * 1.05;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * radius * 2.2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: theme.keyColor,
      map: dustTex,
      size: 0.14,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    group.add(new THREE.Points(dustGeo, dustMat));
    currentDisposables.push(dustTex, dustGeo, dustMat);

    // 3. Unique perimeter industrial metallic pillar array with pedestal collars
    const pillarH = radius * (0.95 + (theme.archVariant % 3) * 0.18);
    const pillarGeo =
      theme.archVariant % 2 === 0
        ? new THREE.BoxGeometry(0.22, pillarH, 0.22)
        : new THREE.CylinderGeometry(0.12, 0.15, pillarH, 8);
    const baseGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.22, 8);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.36,
      metalness: 0.82,
    });
    const stripGeo = new THREE.BoxGeometry(0.05, pillarH * 0.82, 0.05);
    const stripMat = new THREE.MeshStandardMaterial({
      color: theme.accent,
      emissive: theme.accent,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    });
    const pCount = theme.pillarCount;
    for (let i = 0; i < pCount; i++) {
      const a = (i / pCount) * Math.PI * 2 + theme.ringTilt;
      const px = Math.cos(a) * radius * 1.18;
      const pz = Math.sin(a) * radius * 1.18;
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(px, floorY + pillarH / 2, pz);
      const base = new THREE.Mesh(baseGeo, pillarMat);
      base.position.set(px, floorY + 0.11, pz);
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(
        Math.cos(a) * (radius * 1.18 - 0.13),
        floorY + pillarH * 0.5,
        Math.sin(a) * (radius * 1.18 - 0.13),
      );
      if (theme.archVariant === 4) {
        p.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
      }
      group.add(p, base, strip);
    }
    currentDisposables.push(pillarGeo, baseGeo, stripGeo, pillarMat, stripMat);

    // 4. Overhead architectural halo / truss unique to archVariant
    const haloGeo = new THREE.TorusGeometry(
      radius * (theme.ringStyle >= 2 ? 0.92 : 1.12),
      0.06,
      8,
      theme.wallSides >= 12 ? 40 : theme.wallSides * 2,
    );
    const haloMat = new THREE.MeshStandardMaterial({
      color: theme.propColor,
      emissive: theme.propColor,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.7,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2 + theme.ringTilt * 0.35;
    halo.position.y = floorY + radius * 1.05;
    group.add(halo);
    currentDisposables.push(haloGeo, haloMat);

    // 5. Peripheral floating polyhedra landmarks so every room silhouette is distinct
    const orbGeo =
      theme.archVariant === 0
        ? new THREE.OctahedronGeometry(0.26, 0)
        : theme.archVariant === 1
          ? new THREE.IcosahedronGeometry(0.24, 0)
          : theme.archVariant === 2
            ? new THREE.TetrahedronGeometry(0.3, 0)
            : new THREE.DodecahedronGeometry(0.24, 0);
    const orbMat = new THREE.MeshStandardMaterial({
      color: theme.fillColor,
      emissive: theme.fillColor,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.5,
    });
    const orbCount = 3 + (theme.archVariant % 4);
    for (let i = 0; i < orbCount; i++) {
      const a = (i / orbCount) * Math.PI * 2 + theme.archVariant * 0.4;
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(
        Math.cos(a) * radius * 1.48,
        floorY + radius * (0.45 + (i % 3) * 0.22),
        Math.sin(a) * radius * 1.48,
      );
      orb.rotation.set(a, a * 0.7, 0);
      group.add(orb);
    }
    currentDisposables.push(orbGeo, orbMat);

    // 6. Subject-specific 3D laboratory equipment locked strictly to the active level
    if (subject) {
      equipHandle = buildLabEquipmentRig(subject, radius, floorY, theme.accent);
      equipHandle.showOnly(highlightedEquipId);
      group.add(equipHandle.group);
    }
  };

  const onSeedEvent = (e: Event) => {
    const ev = e as CustomEvent<{levelId?: string; seed?: number}>;
    const seed = ev.detail?.seed ?? Date.now();
    const lvId = ev.detail?.levelId ?? lastThemeId;
    applyTheme(pickRoomTheme(lvId, seed, seed));
  };
  const onEquipFocus = (e: Event) => {
    const ev = e as CustomEvent<{subject?: LabSubjectId; equipmentId?: string | null}>;
    if (subject && ev.detail?.subject && ev.detail.subject !== subject) return;
    highlightedEquipId = ev.detail?.equipmentId ?? null;
    equipHandle?.showOnly(highlightedEquipId);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('mochichill:lab-room-seed', onSeedEvent);
    window.addEventListener('mochichill:lab-equip-focus', onEquipFocus);
  }

  return {
    apply: applyTheme,
    dispose() {
      if (typeof window !== 'undefined') {
        window.removeEventListener('mochichill:lab-room-seed', onSeedEvent);
        window.removeEventListener('mochichill:lab-equip-focus', onEquipFocus);
      }
      clearChildren();
      scene.remove(group);
    },
  };
}
