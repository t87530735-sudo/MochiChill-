import * as THREE from 'three';
import type {ZooSpeciesSpec} from '../../data/saigonZooData';
import {buildRealisticAnimal} from './SaigonZooModels';
import {createRealisticWaterMaterial, type PBRSet} from '../../utils/cinematicTextures';

export interface HabitatAnimalActor {
  mesh: THREE.Group;
  spId: string;
  napTime?: 'morning' | 'noon' | 'sunset';
  phase: number;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  feedX: number;
  feedZ: number;
  waterX: number;
  waterZ: number;
  shelterX?: number;
  shelterZ?: number;
  isMainZone?: boolean;
  baseY: number;
  state: 'wander' | 'eat' | 'drink' | 'rest' | 'forage' | 'stalk' | 'wallow' | 'bask';
  stateTimer: number;
  hunger: number; // 0..100 (drops over time; walks to food when low)
  thirst: number; // 0..100 (drops over time; walks to water when low)
  energy: number; // 0..100 (drops while active; rests/naps when low)
  targetX: number;
  targetZ: number;
  yaw: number;
  speed: number;
  aiNoteVi?: string;
  aiNoteEn?: string;
}

export interface ButterflyActor {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  radiusX: number;
  radiusZ: number;
  freqX: number;
  freqZ: number;
  freqY: number;
  flapSpeed: number;
  phase: number;
}

export interface EnclosureSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  groundHex: string;
  fenceStyle: 'iron' | 'wood' | 'picket';
  biome: 'savanna' | 'meadow' | 'wetland' | 'petting';
  speciesIds: string[];
  emoji: string;
}

export const GLASSHOUSE_POS = {
  id: 'glasshouse',
  name: 'Nhà Kính Nhiệt Đới & Vườn Bướm',
  emoji: '🦋',
  x: -54,
  z: 96,
  radius: 19,
};

export const EXTRA_ENCLOSURE_SPECS: EnclosureSpec[] = [
  {
    id: 'enc-savanna-west',
    name: 'Chuồng Sư Tử & Hổ',
    emoji: '🦁',
    x: -58,
    z: -16,
    radius: 16,
    groundHex: '#9d8252',
    fenceStyle: 'iron',
    biome: 'savanna',
    speciesIds: ['lion', 'bengal_tiger'],
  },
  {
    id: 'enc-wetland-east',
    name: 'Chuồng Hồng Hạc & Rùa',
    emoji: '🦩',
    x: 60,
    z: -18,
    radius: 16,
    groundHex: '#4f7a4a',
    fenceStyle: 'wood',
    biome: 'wetland',
    speciesIds: ['flamingo', 'pelican', 'tortoise'],
  },
  {
    id: 'enc-giants-nw',
    name: 'Chuồng Voi & Hươu Cao Cổ',
    emoji: '🦒',
    x: -64,
    z: -102,
    radius: 18,
    groundHex: '#6c8544',
    fenceStyle: 'iron',
    biome: 'savanna',
    speciesIds: ['giraffe', 'spotted_deer'],
  },
  {
    id: 'enc-farm-ne',
    name: 'Chuồng Cừu & Ngựa Pony',
    emoji: '🐑',
    x: 58,
    z: -102,
    radius: 16,
    groundHex: '#5a8a3e',
    fenceStyle: 'wood',
    biome: 'meadow',
    speciesIds: ['sheep', 'pony', 'sambar_deer'],
  },
  {
    id: 'enc-petting-se',
    name: 'Chuồng Capybara & Thỏ',
    emoji: '🦫',
    x: 52,
    z: 62,
    radius: 15,
    groundHex: '#6d9449',
    fenceStyle: 'picket',
    biome: 'petting',
    speciesIds: ['capybara', 'bunny', 'kids_deer'],
  },
];

/** Builds a detailed realistic 3D fenced animal enclosure with biome habitat, shelter, feed trough, water pond/trough & roaming animals */
export function buildFencedEnclosure(
  spec: EnclosureSpec,
  grassPBR: PBRSet,
  allSpecies: ZooSpeciesSpec[],
  waterMats: THREE.ShaderMaterial[],
  onAnimalCreated: (actor: HabitatAnimalActor, sp: ZooSpeciesSpec) => void,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(spec.x, 0, spec.z);
  g.userData.enclosureId = spec.id;

  const r = spec.radius;

  // Ground habitat pad
  const padMat = new THREE.MeshStandardMaterial({
    color: spec.groundHex,
    map: grassPBR.map,
    bumpMap: grassPBR.bumpMap,
    bumpScale: 0.14,
    roughness: 0.92,
  });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.8, 0.24, 36), padMat);
  pad.position.y = 0.1;
  pad.receiveShadow = true;
  g.add(pad);

  // Fence materials
  const brickMat = new THREE.MeshStandardMaterial({color: '#9b5840', roughness: 0.86});
  const capMat = new THREE.MeshStandardMaterial({color: '#ded8cb', roughness: 0.72});
  const ironMat = new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.8, roughness: 0.32});
  const woodMat = new THREE.MeshStandardMaterial({color: '#7c4e2a', roughness: 0.82});
  const whiteWoodMat = new THREE.MeshStandardMaterial({color: '#ece6da', roughness: 0.76});

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 7);
  const postCount = spec.fenceStyle === 'picket' ? 28 : 20;

  const boxMatrices: Array<{mat: THREE.MeshStandardMaterial; mats: THREE.Matrix4[]; shadow?: boolean}> = [];
  const pushInst = (
    geom: THREE.BufferGeometry,
    mat: THREE.MeshStandardMaterial,
    transforms: THREE.Matrix4[],
    castShadow = false,
  ) => {
    if (transforms.length === 0) return;
    const inst = new THREE.InstancedMesh(geom, mat, transforms.length);
    for (let k = 0; k < transforms.length; k++) inst.setMatrixAt(k, transforms[k]);
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    g.add(inst);
  };
  const mPos = new THREE.Vector3();
  const mQuat = new THREE.Quaternion();
  const mScl = new THREE.Vector3();
  const mEuler = new THREE.Euler();
  const mkM = (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) => {
    mPos.set(x, y, z);
    mEuler.set(0, ry, 0);
    mQuat.setFromEuler(mEuler);
    mScl.set(sx, sy, sz);
    return new THREE.Matrix4().compose(mPos, mQuat, mScl);
  };

  const brickPillars: THREE.Matrix4[] = [];
  const brickCaps: THREE.Matrix4[] = [];
  const lowWalls: THREE.Matrix4[] = [];
  const ironRails: THREE.Matrix4[] = [];
  const ironBars: THREE.Matrix4[] = [];
  const woodPosts: THREE.Matrix4[] = [];
  const woodRails: THREE.Matrix4[] = [];
  const picketPosts: THREE.Matrix4[] = [];
  const picketPieces: THREE.Matrix4[] = [];

  for (let i = 0; i < postCount; i++) {
    const a = (i / postCount) * Math.PI * 2;
    const nextA = ((i + 1) / postCount) * Math.PI * 2;
    const isGateGap = i === Math.floor(postCount * 0.25);

    const px = Math.cos(a) * r;
    const pz = Math.sin(a) * r;
    const nx = Math.cos(nextA) * r;
    const nz = Math.sin(nextA) * r;
    const segLen = Math.hypot(nx - px, nz - pz);
    const midX = (px + nx) * 0.5;
    const midZ = (pz + nz) * 0.5;
    const rotY = -Math.atan2(nz - pz, nx - px);

    if (spec.fenceStyle === 'iron') {
      brickPillars.push(mkM(px, 0.95, pz, 0.62, 1.9, 0.62));
      brickCaps.push(mkM(px, 1.98, pz, 0.76, 0.2, 0.76));
      if (!isGateGap) {
        lowWalls.push(mkM(midX, 0.32, midZ, segLen, 0.56, 0.34, rotY));
        ironRails.push(mkM(midX, 0.95, midZ, segLen, 0.08, 0.08, rotY));
        ironRails.push(mkM(midX, 1.82, midZ, segLen, 0.08, 0.08, rotY));
        const bars = 6;
        for (let b = 1; b < bars; b++) {
          const bt = b / bars;
          ironBars.push(mkM(px + (nx - px) * bt, 1.24, pz + (nz - pz) * bt, 0.036, 1.32, 0.036));
        }
      }
    } else if (spec.fenceStyle === 'wood') {
      woodPosts.push(mkM(px, 0.74, pz, 0.12, 1.48, 0.12));
      if (!isGateGap) {
        for (const ry of [0.5, 0.94, 1.32]) {
          woodRails.push(mkM(midX, ry, midZ, segLen, 0.11, 0.08, rotY));
        }
      }
    } else {
      picketPosts.push(mkM(px, 0.51, pz, 0.18, 1.02, 0.18));
      if (!isGateGap) {
        picketPieces.push(mkM(midX, 0.44, midZ, segLen, 0.08, 0.06, rotY));
        picketPieces.push(mkM(midX, 0.78, midZ, segLen, 0.08, 0.06, rotY));
        const pickets = 5;
        for (let b = 1; b < pickets; b++) {
          const bt = b / pickets;
          picketPieces.push(mkM(px + (nx - px) * bt, 0.5, pz + (nz - pz) * bt, 0.11, 0.94, 0.06, rotY));
        }
      }
    }
  }
  void boxMatrices;
  pushInst(unitBox, brickMat, brickPillars, false);
  pushInst(unitBox, capMat, brickCaps, false);
  pushInst(unitBox, brickMat, lowWalls, false);
  pushInst(unitBox, ironMat, ironRails, false);
  pushInst(unitCyl, ironMat, ironBars, false);
  pushInst(unitCyl, woodMat, woodPosts, false);
  pushInst(unitBox, woodMat, woodRails, false);
  pushInst(unitBox, whiteWoodMat, picketPosts, false);
  pushInst(unitBox, whiteWoodMat, picketPieces, false);

  // Entrance sign beam across the gap
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const sctx = signCanvas.getContext('2d')!;
  sctx.fillStyle = spec.fenceStyle === 'iron' ? '#3b2416' : '#1f4d36';
  sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = '#fde68a';
  sctx.lineWidth = 8;
  sctx.strokeRect(8, 8, 496, 112);
  sctx.fillStyle = '#fef3c7';
  sctx.font = 'bold 34px sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText(`${spec.emoji} ${spec.name}`, 256, 64);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.35, 0.24),
    new THREE.MeshStandardMaterial({map: signTex, roughness: 0.45}),
  );
  signBoard.position.set(0, 3.05, r + 0.2);
  const signPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.1, 8), woodMat);
  signPostL.position.set(-2.6, 1.55, r + 0.2);
  const signPostR = signPostL.clone();
  signPostR.position.x = 2.6;
  g.add(signBoard, signPostL, signPostR);

  // Local Feeding Trough / Hay Rack (animals walk here to eat!)
  const feedLocalX = -r * 0.42;
  const feedLocalZ = r * 0.18;
  const troughBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.52, 1.25), woodMat);
  troughBase.position.set(feedLocalX, 0.36, feedLocalZ);
  troughBase.castShadow = true;
  const foodFill = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 14, 10),
    new THREE.MeshStandardMaterial({
      color: spec.biome === 'savanna' && spec.speciesIds.includes('lion') ? '#a33529' : '#d8b44c',
      roughness: 0.88,
    }),
  );
  foodFill.scale.set(1.55, 0.42, 0.62);
  foodFill.position.set(feedLocalX, 0.66, feedLocalZ);
  g.add(troughBase, foodFill);

  // Local Water Drinking Pond / Stone Trough (animals walk here to drink!)
  const waterLocalX = r * 0.38;
  const waterLocalZ = r * 0.22;
  const pondRim = new THREE.Mesh(
    new THREE.TorusGeometry(spec.biome === 'wetland' ? 4.4 : 2.5, 0.38, 10, 28),
    new THREE.MeshStandardMaterial({color: '#8f8779', roughness: 0.88}),
  );
  pondRim.rotation.x = Math.PI / 2;
  pondRim.position.set(waterLocalX, 0.26, waterLocalZ);
  const wm = createRealisticWaterMaterial();
  const pondWater = new THREE.Mesh(new THREE.CircleGeometry(spec.biome === 'wetland' ? 4.2 : 2.35, 28), wm);
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(waterLocalX, 0.31, waterLocalZ);
  waterMats.push(wm);
  g.add(pondRim, pondWater);

  // Natural Habitat Shelter / Rock Outcrop / Shade Pergola
  if (spec.biome === 'savanna') {
    const rockMat = new THREE.MeshStandardMaterial({color: '#7c7061', roughness: 0.94});
    for (let rk = 0; rk < 5; rk++) {
      const boulder = new THREE.Mesh(new THREE.SphereGeometry(1.6 + (rk % 2) * 0.7, 12, 10), rockMat);
      boulder.scale.set(1.3, 0.62 + (rk % 3) * 0.14, 1.0);
      boulder.position.set(-2.6 + rk * 1.4, 0.65, -r * 0.45 + (rk % 2) * 1.2);
      boulder.castShadow = true;
      g.add(boulder);
    }
  } else {
    // Wooden shade pergola
    const roofMat = new THREE.MeshStandardMaterial({color: '#8f472a', roughness: 0.78});
    const shX = 0;
    const shZ = -r * 0.48;
    for (const sx of [-2.4, 2.4]) {
      for (const sz of [-1.8, 1.8]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.0, 8), woodMat);
        post.position.set(shX + sx, 1.5, shZ + sz);
        post.castShadow = true;
        g.add(post);
      }
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.8, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(shX, 3.85, shZ);
    roof.castShadow = true;
    g.add(roof);
  }

  // Lush biome vegetation (GPU instanced bushes & meadow flowers)
  const bushGeo = new THREE.SphereGeometry(1, 8, 6);
  const bushMat = new THREE.MeshStandardMaterial({color: '#2e6b2e', roughness: 0.88});
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, 14);
  const flowerColors = ['#f472b6', '#facc15', '#fb923c', '#a78bfa', '#ffffff'];
  const flMat = spec.biome !== 'savanna' ? new THREE.MeshBasicMaterial({color: '#ffffff'}) : null;
  const flInst = flMat ? new THREE.InstancedMesh(bushGeo, flMat, 14) : null;
  const flCol = new THREE.Color();
  for (let i = 0; i < 14; i++) {
    const ba = (i / 14) * Math.PI * 2 + 0.25;
    const bd = r * (0.68 + (i % 3) * 0.08);
    const rad = 0.68 + (i % 3) * 0.24;
    bushInst.setMatrixAt(i, mkM(Math.cos(ba) * bd, 0.45, Math.sin(ba) * bd, rad * 1.2, rad * 0.72, rad * 1.1));
    if (flInst) {
      flInst.setMatrixAt(i, mkM(Math.cos(ba) * bd + 0.35, 0.75, Math.sin(ba) * bd + 0.2, 0.18, 0.18, 0.18));
      flInst.setColorAt(i, flCol.set(flowerColors[i % flowerColors.length]));
    }
  }
  bushInst.instanceMatrix.needsUpdate = true;
  bushInst.computeBoundingSphere();
  g.add(bushInst);
  if (flInst) {
    flInst.instanceMatrix.needsUpdate = true;
    if (flInst.instanceColor) flInst.instanceColor.needsUpdate = true;
    flInst.computeBoundingSphere();
    g.add(flInst);
  }

  // Spawn roaming living animals inside this fenced enclosure!
  spec.speciesIds.forEach((spId, idx) => {
    const sp = allSpecies.find((s) => s.id === spId);
    if (!sp) return;
    const animal = buildRealisticAnimal(sp);
    const startAngle = (idx / Math.max(1, spec.speciesIds.length)) * Math.PI * 2;
    const lx = Math.cos(startAngle) * (r * 0.3);
    const lz = Math.sin(startAngle) * (r * 0.28);
    animal.position.set(lx, 0.24, lz);
    animal.rotation.y = startAngle;
    g.add(animal);

    const actor: HabitatAnimalActor = {
      mesh: animal,
      spId: sp.id,
      napTime: sp.napTime,
      phase: idx * 2.1 + spec.x * 0.05,
      homeX: 0,
      homeZ: 0,
      roamRadius: r * 0.62,
      feedX: feedLocalX,
      feedZ: feedLocalZ,
      waterX: waterLocalX,
      waterZ: waterLocalZ,
      shelterX: 0,
      shelterZ: -r * 0.48,
      baseY: 0.24,
      state: idx % 3 === 0 ? 'eat' : idx % 3 === 1 ? 'drink' : 'wander',
      stateTimer: 3 + idx * 1.8,
      hunger: 52 + ((idx * 17) % 42),
      thirst: 55 + ((idx * 23) % 38),
      energy: 68 + ((idx * 13) % 28),
      targetX: idx % 3 === 0 ? feedLocalX : idx % 3 === 1 ? waterLocalX : lx,
      targetZ: idx % 3 === 0 ? feedLocalZ : idx % 3 === 1 ? waterLocalZ : lz,
      yaw: startAngle,
      speed: sp.id === 'tortoise' ? 0.55 : sp.id === 'bunny' ? 1.45 : sp.id === 'pony' ? 1.7 : 1.15,
    };
    onAnimalCreated(actor, sp);
  });

  return g;
}

/**
 * Builds the grand Victorian Tropical Glasshouse Conservatory & Butterfly Garden
 * filled with lush foliage, palms, colorful blooming flowerbeds, lotus fountain,
 * and 34 animated multi-colored fluttering 3D butterflies!
 */
export function buildGlasshouseConservatory(waterMats: THREE.ShaderMaterial[]): {
  group: THREE.Group;
  butterflies: ButterflyActor[];
} {
  const group = new THREE.Group();
  group.position.set(GLASSHOUSE_POS.x, 0, GLASSHOUSE_POS.z);
  group.userData.enclosureId = 'glasshouse';

  const r = GLASSHOUSE_POS.radius;
  const frameMat = new THREE.MeshStandardMaterial({color: '#1e463a', metalness: 0.62, roughness: 0.34});
  const wallMat = new THREE.MeshStandardMaterial({color: '#ddd6c7', roughness: 0.78});
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#d8f3f8',
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const soilMat = new THREE.MeshStandardMaterial({color: '#3c2b1e', roughness: 0.96});
  const stonePathMat = new THREE.MeshStandardMaterial({color: '#cfc7b8', roughness: 0.8});

  // Interior botanical floor with lush emerald grass & circular winding stone path
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.6, 0.28, 36), new THREE.MeshStandardMaterial({color: '#2e6b35', roughness: 0.92}));
  floor.position.y = 0.14;
  floor.receiveShadow = true;
  const ringWalk = new THREE.Mesh(new THREE.RingGeometry(5.2, 8.2, 36), stonePathMat);
  ringWalk.rotation.x = -Math.PI / 2;
  ringWalk.position.y = 0.3;
  group.add(floor, ringWalk);

  // Low circular stone parapet wall with wide open arched doorways facing East (toward gate) & North
  const segs = 24;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const isDoor = i === 0 || i === 1 || i === 12 || i === 18;
    const nextA = ((i + 1) / segs) * Math.PI * 2;
    const segLen = 2 * r * Math.sin(Math.PI / segs);
    const mx = Math.cos((a + nextA) * 0.5) * r;
    const mz = Math.sin((a + nextA) * 0.5) * r;
    const rotY = -Math.atan2(Math.sin(nextA) - Math.sin(a), Math.cos(nextA) - Math.cos(a));

    if (!isDoor) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.15, 1.35, 0.55), wallMat);
      parapet.position.set(mx, 0.72, mz);
      parapet.rotation.y = rotY;
      group.add(parapet);
    }

    // Ornate green iron vertical glasshouse columns every 2 segments
    if (i % 2 === 0) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 6.2, 8), frameMat);
      col.position.set(Math.cos(a) * r, 3.1, Math.sin(a) * r);
      group.add(col);
      // Curved iron roof rib sweeping up to central cupola
      const ribPts = [
        new THREE.Vector3(Math.cos(a) * r, 6.0, Math.sin(a) * r),
        new THREE.Vector3(Math.cos(a) * (r * 0.62), 10.6, Math.sin(a) * (r * 0.62)),
        new THREE.Vector3(Math.cos(a) * 3.8, 12.6, Math.sin(a) * 3.8),
      ];
      const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 14, 0.12, 8, false), frameMat);
      group.add(rib);
    }
  }

  // Translucent arched glass dome & crown cupola lantern
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(r - 0.1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
    glassMat,
  );
  dome.scale.set(1, 0.64, 1);
  dome.position.y = 5.6;
  const sideGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(r - 0.15, r - 0.15, 4.7, 28, 1, true),
    glassMat,
  );
  sideGlass.position.y = 3.65;
  const cupolaRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.22, 10, 28), frameMat);
  cupolaRing.rotation.x = Math.PI / 2;
  cupolaRing.position.y = 12.55;
  const cupolaCap = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.4, 16), frameMat);
  cupolaCap.position.y = 13.7;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 8), new THREE.MeshStandardMaterial({color: '#eab308', metalness: 0.85, roughness: 0.24}));
  spire.position.y = 15.6;
  group.add(dome, sideGlass, cupolaRing, cupolaCap, spire);

  // Welcome sign plaque above East entrance
  const sc = document.createElement('canvas');
  sc.width = 512;
  sc.height = 128;
  const ctx = sc.getContext('2d')!;
  ctx.fillStyle = '#0f3f33';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 31px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🦋 Nhà Kính & Vườn Bướm', 256, 64);
  const stex = new THREE.CanvasTexture(sc);
  stex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.4, 0.22), new THREE.MeshStandardMaterial({map: stex, roughness: 0.4}));
  sign.position.set(r + 0.35, 4.9, 0);
  sign.rotation.y = Math.PI / 2;
  group.add(sign);

  // Central stone botanical fountain pond
  const fRim = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.42, 12, 28), wallMat);
  fRim.rotation.x = Math.PI / 2;
  fRim.position.y = 0.55;
  const wm = createRealisticWaterMaterial();
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(3.3, 28), wm);
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.y = 0.62;
  waterMats.push(wm);
  const fSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 2.2, 12), wallMat);
  fSpout.position.y = 1.25;
  const fBowl = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 10, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52), wallMat);
  fBowl.position.y = 2.65;
  group.add(fRim, fWater, fSpout, fBowl);

  // Lush interior planting beds (batched with GPU InstancedMesh to cut draw calls from 200+ to 5!)
  const palmTrunkMat = new THREE.MeshStandardMaterial({color: '#6e5034', roughness: 0.9});
  const leafColors = ['#2d7a31', '#1f632b', '#41963c', '#207558', '#5ba838'];
  const flowerColors = ['#ec4899', '#f43f5e', '#facc15', '#a855f7', '#fb923c', '#38bdf8', '#ffffff'];

  const bedGeo = new THREE.CylinderGeometry(2.1, 2.4, 0.36, 12);
  const bedInst = new THREE.InstancedMesh(bedGeo, soilMat, 10);
  const ghSphereGeo = new THREE.SphereGeometry(1, 7, 6);
  const ghBushMat = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.78});
  const ghBlossomMat = new THREE.MeshBasicMaterial({color: '#ffffff'});
  const ghBushInst = new THREE.InstancedMesh(ghSphereGeo, ghBushMat, 10 * 7);
  const ghBlossomInst = new THREE.InstancedMesh(ghSphereGeo, ghBlossomMat, 10 * 7);
  const frondInst = new THREE.InstancedMesh(ghSphereGeo, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.72}), 5 * 6);
  const palmTrunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 1, 7);
  const palmTrunkInst = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, 5);

  const gPos = new THREE.Vector3();
  const gEuler = new THREE.Euler();
  const gQuat = new THREE.Quaternion();
  const gScl = new THREE.Vector3();
  const gMat = new THREE.Matrix4();
  const gCol = new THREE.Color();

  let palmIdx = 0;
  let frondIdx = 0;
  let vegIdx = 0;

  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2 + 0.15;
    const dist = 10.2 + (p % 2) * 3.8;
    const px = Math.cos(a) * dist;
    const pz = Math.sin(a) * dist;

    gMat.makeTranslation(px, 0.22, pz);
    bedInst.setMatrixAt(p, gMat);

    if (p % 2 === 0) {
      const h = 4.6 + (p % 3) * 0.9;
      gPos.set(px, h * 0.5, pz);
      gQuat.identity();
      gScl.set(1, h, 1);
      gMat.compose(gPos, gQuat, gScl);
      palmTrunkInst.setMatrixAt(palmIdx++, gMat);

      for (let f = 0; f < 6; f++) {
        const fa = (f / 6) * Math.PI * 2;
        gPos.set(px + Math.cos(fa) * 1.15, h + 0.15, pz + Math.sin(fa) * 1.15);
        gEuler.set(0.28, -fa + Math.PI / 2, 0);
        gQuat.setFromEuler(gEuler);
        gScl.set(1.15 * 0.45, 1.15 * 0.14, 1.15 * 1.85);
        gMat.compose(gPos, gQuat, gScl);
        frondInst.setMatrixAt(frondIdx, gMat);
        frondInst.setColorAt(frondIdx, gCol.set(leafColors[f % leafColors.length]));
        frondIdx++;
      }
    }

    for (let fl = 0; fl < 7; fl++) {
      const fa = (fl / 7) * Math.PI * 2;
      const fd = 0.65 + (fl % 3) * 0.55;
      const fx = px + Math.cos(fa) * fd;
      const fz = pz + Math.sin(fa) * fd;
      const br = 0.5 + (fl % 2) * 0.22;

      gPos.set(fx, 0.52, fz);
      gQuat.identity();
      gScl.set(br * 1.2, br * 0.65, br * 1.2);
      gMat.compose(gPos, gQuat, gScl);
      ghBushInst.setMatrixAt(vegIdx, gMat);
      ghBushInst.setColorAt(vegIdx, gCol.set(leafColors[(p + fl) % leafColors.length]));

      gPos.set(fx, 0.92 + (fl % 2) * 0.18, fz);
      gScl.set(0.22, 0.22, 0.22);
      gMat.compose(gPos, gQuat, gScl);
      ghBlossomInst.setMatrixAt(vegIdx, gMat);
      ghBlossomInst.setColorAt(vegIdx, gCol.set(flowerColors[(p * 2 + fl) % flowerColors.length]));
      vegIdx++;
    }
  }
  [bedInst, palmTrunkInst, frondInst, ghBushInst, ghBlossomInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // 34 animated multi-colored fluttering 3D Butterflies sharing 1 wing geometry & 7 palette materials!
  const butterflies: ButterflyActor[] = [];
  const bfPalette = [
    '#38bdf8', // Blue Morpho
    '#f97316', // Monarch Orange
    '#facc15', // Golden Swallowtail
    '#ec4899', // Magenta Rose
    '#34d399', // Emerald Birdwing
    '#c084fc', // Lavender Mist
    '#fb7185', // Coral Wing
  ];
  const bodyMat = new THREE.MeshStandardMaterial({color: '#1e1b18', roughness: 0.5});
  const sharedWingGeo = new THREE.CircleGeometry(0.26, 7);
  sharedWingGeo.scale(1.25, 0.82, 1);
  const sharedBodyGeo = new THREE.CapsuleGeometry(0.032, 0.22, 3, 5);
  const sharedWingMats = bfPalette.map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.36,
        roughness: 0.35,
        side: THREE.DoubleSide,
      }),
  );

  for (let i = 0; i < 34; i++) {
    const bfGroup = new THREE.Group();
    const wingMat = sharedWingMats[i % sharedWingMats.length];

    const wingL = new THREE.Mesh(sharedWingGeo, wingMat);
    wingL.rotation.x = -Math.PI / 2;
    wingL.position.x = -0.22;
    const wingR = new THREE.Mesh(sharedWingGeo, wingMat);
    wingR.rotation.x = -Math.PI / 2;
    wingR.position.x = 0.22;
    const body = new THREE.Mesh(sharedBodyGeo, bodyMat);
    body.rotation.x = Math.PI / 2;
    bfGroup.add(body, wingL, wingR);

    const ang = (i / 34) * Math.PI * 2;
    const rad = 2.8 + (i % 5) * 2.7;
    const bx = Math.cos(ang) * (rad * 0.45);
    const bz = Math.sin(ang) * (rad * 0.45);
    const by = 1.6 + (i % 6) * 0.95;
    bfGroup.position.set(bx, by, bz);
    group.add(bfGroup);

    butterflies.push({
      group: bfGroup,
      wingL,
      wingR,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      radiusX: 2.2 + (i % 4) * 1.4,
      radiusZ: 2.0 + ((i + 1) % 4) * 1.5,
      freqX: 0.38 + (i % 5) * 0.11,
      freqZ: 0.29 + (i % 4) * 0.13,
      freqY: 0.9 + (i % 3) * 0.35,
      flapSpeed: 13 + (i % 5) * 2.4,
      phase: i * 1.37,
    });
  }

  return {group, butterflies};
}
