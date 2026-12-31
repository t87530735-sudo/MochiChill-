import * as THREE from 'three';
import type {ZooNpcRole, ZooSpeciesSpec} from '../../data/saigonZooData';
import {createNaturalSkinTexture, type PBRSet} from '../../utils/cinematicTextures';

const _ancientTreeGeos = {
  root: new THREE.ConeGeometry(0.42, 2.2, 6),
  trunk: new THREE.CylinderGeometry(0.32, 0.56, 5.2, 9),
  branch: new THREE.CylinderGeometry(0.11, 0.2, 2.8, 6),
  puff: new THREE.IcosahedronGeometry(1, 1),
};

const _ANCIENT_CLUSTERS: Array<[number, number, number, number]> = [
  [0, 6.4, 0, 2.35],
  [1.45, 5.7, 0.75, 1.55],
  [-1.45, 5.5, -0.65, 1.65],
  [0.35, 5.8, -1.5, 1.45],
  [-0.65, 5.9, 1.45, 1.48],
];

/** Monumental multi-part ancient tropical tree (Dầu, Sao, Tung) with flared buttress roots, bark PBR & layered canopy */
export function buildAncientTree(
  bark: PBRSet,
  foliage: PBRSet,
  canopyHex: string,
  scale: number,
  seed: number,
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#9b836c',
    map: bark.map,
    bumpMap: bark.bumpMap,
    bumpScale: 0.14,
    roughness: 0.94,
    metalness: 0.02,
  });

  // Flared buttress roots gripping the earth
  for (let r = 0; r < 5; r++) {
    const a = (r / 5) * Math.PI * 2 + seed * 0.7;
    const root = new THREE.Mesh(_ancientTreeGeos.root, trunkMat);
    root.scale.setScalar(scale);
    root.position.set(Math.cos(a) * 0.45 * scale, 0.72 * scale, Math.sin(a) * 0.45 * scale);
    root.rotation.z = -Math.cos(a) * 0.56;
    root.rotation.x = Math.sin(a) * 0.56;
    g.add(root);
  }

  // Tall fluted trunk (characteristic of Dầu & Sao Đen trees)
  const trunk = new THREE.Mesh(_ancientTreeGeos.trunk, trunkMat);
  trunk.scale.setScalar(scale);
  trunk.position.y = 2.6 * scale;
  trunk.rotation.z = Math.sin(seed) * 0.06;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Forking secondary branches
  for (let b = 0; b < 3; b++) {
    const a = (b / 3) * Math.PI * 2 + seed * 1.3;
    const br = new THREE.Mesh(_ancientTreeGeos.branch, trunkMat);
    br.scale.setScalar(scale);
    br.position.set(Math.cos(a) * 0.8 * scale, 4.6 * scale, Math.sin(a) * 0.8 * scale);
    br.rotation.z = -Math.cos(a) * 0.7;
    br.rotation.x = Math.sin(a) * 0.7;
    g.add(br);
  }

  // Rich organic canopy clusters sharing ONE geometry & ONE foliage material via tinted hues
  const crownBase = new THREE.Color(canopyHex);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: crownBase,
    map: foliage.map,
    bumpMap: foliage.bumpMap,
    bumpScale: 0.1,
    roughness: 0.85,
    metalness: 0.0,
  });
  _ANCIENT_CLUSTERS.forEach(([cx, cy, cz, cr]) => {
    const puff = new THREE.Mesh(_ancientTreeGeos.puff, canopyMat);
    puff.scale.set(cr * scale * 1.22, cr * scale * 0.7, cr * scale * 1.15);
    puff.position.set(cx * scale, cy * scale, cz * scale);
    g.add(puff);
  });

  return g;
}

/** GPU-Instanced Ancient Forest Groves — renders dozens of background ancient trees in just 4 draw calls! */
export function buildAncientTreesInstanced(
  scene: THREE.Scene,
  bark: PBRSet,
  foliage: PBRSet,
  placements: Array<{x: number; z: number; scale: number; seed: number; canopyHex: string}>,
  castShadow: boolean,
): void {
  const count = placements.length;
  if (count === 0) return;

  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#9b836c',
    map: bark.map,
    bumpMap: bark.bumpMap,
    bumpScale: 0.14,
    roughness: 0.94,
    metalness: 0.02,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: foliage.map,
    bumpMap: foliage.bumpMap,
    bumpScale: 0.1,
    roughness: 0.85,
    metalness: 0.0,
  });

  const trunkInst = new THREE.InstancedMesh(_ancientTreeGeos.trunk, trunkMat, count);
  const rootInst = new THREE.InstancedMesh(_ancientTreeGeos.root, trunkMat, count * 5);
  const branchInst = new THREE.InstancedMesh(_ancientTreeGeos.branch, trunkMat, count * 3);
  const puffInst = new THREE.InstancedMesh(_ancientTreeGeos.puff, canopyMat, count * _ANCIENT_CLUSTERS.length);

  const pos = new THREE.Vector3();
  const euler = new THREE.Euler();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();
  const baseCol = new THREE.Color();

  let rIdx = 0;
  let bIdx = 0;
  let pIdx = 0;

  for (let i = 0; i < count; i++) {
    const tr = placements[i];
    const s = tr.scale;

    pos.set(tr.x, 2.6 * s, tr.z);
    euler.set(0, 0, Math.sin(tr.seed) * 0.06);
    quat.setFromEuler(euler);
    scl.set(s, s, s);
    mat4.compose(pos, quat, scl);
    trunkInst.setMatrixAt(i, mat4);

    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + tr.seed * 0.7;
      pos.set(tr.x + Math.cos(a) * 0.45 * s, 0.72 * s, tr.z + Math.sin(a) * 0.45 * s);
      euler.set(Math.sin(a) * 0.56, 0, -Math.cos(a) * 0.56);
      quat.setFromEuler(euler);
      scl.set(s, s, s);
      mat4.compose(pos, quat, scl);
      rootInst.setMatrixAt(rIdx++, mat4);
    }

    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI * 2 + tr.seed * 1.3;
      pos.set(tr.x + Math.cos(a) * 0.8 * s, 4.6 * s, tr.z + Math.sin(a) * 0.8 * s);
      euler.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
      quat.setFromEuler(euler);
      scl.set(s, s, s);
      mat4.compose(pos, quat, scl);
      branchInst.setMatrixAt(bIdx++, mat4);
    }

    for (let c = 0; c < _ANCIENT_CLUSTERS.length; c++) {
      const [cx, cy, cz, cr] = _ANCIENT_CLUSTERS[c];
      pos.set(tr.x + cx * s, cy * s, tr.z + cz * s);
      quat.identity();
      scl.set(cr * s * 1.22, cr * s * 0.7, cr * s * 1.15);
      mat4.compose(pos, quat, scl);
      puffInst.setMatrixAt(pIdx, mat4);
      baseCol.set(tr.canopyHex).offsetHSL((c - 2) * 0.015, 0, (c - 2) * 0.032);
      puffInst.setColorAt(pIdx, baseCol);
      pIdx++;
    }
  }

  trunkInst.castShadow = castShadow;
  trunkInst.receiveShadow = true;
  if (puffInst.instanceColor) puffInst.instanceColor.needsUpdate = true;
  [trunkInst, rootInst, branchInst, puffInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.matrixAutoUpdate = false;
    inst.updateMatrix();
    scene.add(inst);
  });
}

/** Build detailed French-colonial Indochine Gate (Cổng Nguyễn Bỉnh Khiêm) */
export function buildColonialGate(plaster: PBRSet, tiles: PBRSet): {
  group: THREE.Group;
  lanternLights: THREE.PointLight[];
} {
  const g = new THREE.Group();
  const plasterMat = new THREE.MeshStandardMaterial({
    color: '#efe0ba',
    map: plaster.map,
    bumpMap: plaster.bumpMap,
    bumpScale: 0.08,
    roughness: 0.86,
  });
  const trimMat = new THREE.MeshStandardMaterial({color: '#f2ece0', roughness: 0.72});
  const tileMat = new THREE.MeshStandardMaterial({
    color: '#b85a3b',
    map: tiles.map,
    bumpMap: tiles.bumpMap,
    bumpScale: 0.12,
    roughness: 0.76,
  });
  const ironMat = new THREE.MeshStandardMaterial({color: '#1f2937', metalness: 0.84, roughness: 0.32});

  [-5.2, 5.2].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 2.4), trimMat);
    base.position.set(px, 0.45, 0);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.9, 6.2, 1.9), plasterMat);
    shaft.position.set(px, 3.8, 0);
    shaft.castShadow = true;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 2.5), trimMat);
    cornice.position.set(px, 7.1, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.2, 4), tileMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(px, 7.9, 0);
    g.add(base, shaft, cornice, cap);
  });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.35, 2.0), plasterMat);
  beam.position.set(0, 7.2, 0);
  beam.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.7, 3.1), tileMat);
  roof.position.set(0, 8.15, 0);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.75, 0.85), trimMat);
  ridge.position.set(0, 8.75, 0);
  g.add(beam, roof, ridge);

  for (let i = -10; i <= 10; i++) {
    if (Math.abs(i) < 4) continue;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.1, 6), ironMat);
    bar.position.set(i * 0.42, 2.6, 0);
    g.add(bar);
  }
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.09, 6, 24, Math.PI), ironMat);
  archTop.position.set(0, 3.6, 0);
  g.add(archTop);

  const lanternLights: THREE.PointLight[] = [];
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffe8a8',
    emissive: '#ffb84d',
    emissiveIntensity: 2.4,
    roughness: 0.2,
  });
  [-5.2, 5.2].forEach((lx) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), glassMat);
    bulb.position.set(lx, 5.6, 1.25);
    g.add(bulb);
    const pt = new THREE.PointLight('#ffbf69', 2.4, 18, 2);
    pt.position.set(lx, 5.6, 1.4);
    g.add(pt);
    lanternLights.push(pt);
  });

  return {group: g, lanternLights};
}

/** Build traditional Vietnamese Đền Thờ Vua Hùng with tiered curved tile roof & bronze incense urn */
export function buildHungTemple(tiles: PBRSet): {
  group: THREE.Group;
  altarLight: THREE.PointLight;
} {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({color: '#9c9588', roughness: 0.88});
  const crimsonMat = new THREE.MeshStandardMaterial({color: '#7f1d1d', roughness: 0.44, metalness: 0.08});
  const goldMat = new THREE.MeshStandardMaterial({color: '#d4a017', metalness: 0.84, roughness: 0.26});
  const tileMat = new THREE.MeshStandardMaterial({
    color: '#a84528',
    map: tiles.map,
    bumpMap: tiles.bumpMap,
    bumpScale: 0.14,
    roughness: 0.72,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({color: '#6b4e2a', metalness: 0.86, roughness: 0.3});

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.8, 8.8), stoneMat);
  plinth.position.set(0, 0.4, -2);
  plinth.receiveShadow = true;
  const step = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.4, 1.6), stoneMat);
  step.position.set(0, 0.2, 2.8);
  g.add(plinth, step);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.4, 6.2), crimsonMat);
  hall.position.set(0, 3.0, -2);
  hall.castShadow = true;
  g.add(hall);
  [-3.9, -1.4, 1.4, 3.9].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 10), crimsonMat);
    col.position.set(px, 3.05, 1.45);
    g.add(col);
  });

  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(8.4, 2.8, 4), tileMat);
  roof1.rotation.y = Math.PI / 4;
  roof1.position.set(0, 6.2, -1.7);
  roof1.castShadow = true;
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.2, 4), tileMat);
  roof2.rotation.y = Math.PI / 4;
  roof2.position.set(0, 8.1, -1.7);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), goldMat);
  finial.position.set(0, 9.3, -1.7);
  g.add(roof1, roof2, finial);

  const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.68, 1.35, 14), bronzeMat);
  burner.position.set(0, 1.0, 5.2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.1, 8, 18), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 1.68, 5.2);
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 10, 8),
    new THREE.MeshBasicMaterial({color: '#ff6a00'}),
  );
  ember.scale.set(1, 0.35, 1);
  ember.position.set(0, 1.68, 5.2);
  g.add(burner, rim, ember);

  const altarLight = new THREE.PointLight('#ff8f3a', 3.4, 18, 2);
  altarLight.position.set(0, 2.8, 5.0);
  g.add(altarLight);

  return {group: g, altarLight};
}

/** Build detailed vintage Saigon Zoo steam locomotive & open sightseeing carriages */
export function buildMiniatureTrain(): {group: THREE.Group; headlight: THREE.PointLight} {
  const g = new THREE.Group();
  const redPaint = new THREE.MeshStandardMaterial({color: '#991b1b', roughness: 0.32, metalness: 0.25});
  const brassMat = new THREE.MeshStandardMaterial({color: '#d4a017', roughness: 0.24, metalness: 0.88});
  const darkIron = new THREE.MeshStandardMaterial({color: '#1e293b', roughness: 0.45, metalness: 0.75});
  const woodMat = new THREE.MeshStandardMaterial({color: '#6b4423', roughness: 0.76});
  const tealCar = new THREE.MeshStandardMaterial({color: '#0f766e', roughness: 0.38, metalness: 0.18});
  const creamRoof = new THREE.MeshStandardMaterial({color: '#e8dfc9', roughness: 0.6});

  const s = 1.65;
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * s, 0.42 * s, 1.45 * s, 14), darkIron);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 0.68 * s, 0.25 * s);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.1 * s, 0.55 * s, 10), darkIron);
  stack.position.set(0, 1.18 * s, 0.75 * s);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18 * s, 10, 8), brassMat);
  dome.position.set(0, 1.06 * s, 0.25 * s);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95 * s, 0.22 * s, 1.9 * s), redPaint);
  chassis.position.set(0, 0.34 * s, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.92 * s, 0.92 * s, 0.85 * s), redPaint);
  cab.position.set(0, 0.86 * s, -0.58 * s);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.06 * s, 0.1 * s, 1.05 * s), creamRoof);
  cabRoof.position.set(0, 1.36 * s, -0.58 * s);
  g.add(boiler, stack, dome, chassis, cab, cabRoof);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 8, 8), new THREE.MeshBasicMaterial({color: '#fff4c2'}));
  lamp.position.set(0, 0.72 * s, 1.02 * s);
  const headlight = new THREE.PointLight('#ffe7a6', 3.2, 22, 2);
  headlight.position.set(0, 0.72 * s, 1.3 * s);
  g.add(lamp, headlight);

  [-2.05 * s, -3.95 * s].forEach((cz) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9 * s, 0.22 * s, 1.55 * s), tealCar);
    base.position.set(0, 0.34 * s, cz);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.98 * s, 0.1 * s, 1.6 * s), creamRoof);
    roof.position.set(0, 1.25 * s, cz);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.76 * s, 0.22 * s, 1.2 * s), woodMat);
    bench.position.set(0, 0.56 * s, cz);
    g.add(base, roof, bench);
  });

  return {group: g, headlight};
}

/** Build utility landmark props: Rain Shelter Gazebo, Restroom (WC), or Water Fountain Checkpoint */
export function buildUtilityProp(kind: 'wc' | 'shelter' | 'water_pt'): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({color: '#8e8a82', roughness: 0.88});
  const woodMat = new THREE.MeshStandardMaterial({color: '#5a3a22', roughness: 0.8});

  if (kind === 'shelter') {
    const roofMat = new THREE.MeshStandardMaterial({color: '#1e3a5f', roughness: 0.65, metalness: 0.15});
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.24, 8), stoneMat);
    floor.position.y = 0.12;
    g.add(floor);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8), woodMat);
      post.position.set(Math.cos(a) * 3.2, 1.9, Math.sin(a) * 3.2);
      g.add(post);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.2, 8), roofMat);
    roof.position.y = 4.6;
    roof.castShadow = true;
    g.add(roof);
  } else if (kind === 'wc') {
    const wall = new THREE.MeshStandardMaterial({color: '#e5e0d5', roughness: 0.82});
    const roofMat = new THREE.MeshStandardMaterial({color: '#0f766e', roughness: 0.65});
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 3.4), wall);
    bldg.position.y = 1.5;
    bldg.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.35, 4.0), roofMat);
    roof.position.y = 3.15;
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.6, 0.15),
      new THREE.MeshBasicMaterial({color: '#0284c7'}),
    );
    sign.position.set(0, 2.6, 1.76);
    g.add(bldg, roof, sign);
  } else {
    const basinMat = new THREE.MeshStandardMaterial({color: '#94a3b8', metalness: 0.68, roughness: 0.28});
    const waterMat = new THREE.MeshStandardMaterial({color: '#38bdf8', roughness: 0.1, metalness: 0.2});
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.15, 10), stoneMat);
    base.position.y = 0.58;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.65, 0.28, 12), basinMat);
    basin.position.y = 1.2;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.08, 12), waterMat);
    water.position.y = 1.32;
    g.add(base, basin, water);
  }
  return g;
}

/** Tiny procedural fabric weave canvas texture so jackets, vests, uniforms & trousers catch realistic micro-shading */
function createFabricWeaveTex(baseHex: string, gridAlpha = 0.08): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = `rgba(0,0,0,${gridAlpha})`;
    for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 128, 1);
    ctx.fillStyle = `rgba(255,255,255,${gridAlpha * 0.85})`;
    for (let x = 0; x < 128; x += 6) ctx.fillRect(x, 0, 1, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural woven bamboo pattern for Vietnamese Nón Lá conical hat */
function createNonLaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e6cf98';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(130,96,42,0.22)' : 'rgba(255,246,214,0.25)';
      ctx.fillRect(0, y, 128, 2);
    }
    ctx.strokeStyle = 'rgba(120,84,30,0.18)';
    for (let x = 0; x < 128; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 3, 128);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface HumanoidOptions {
  skinHex?: string;
  hairHex?: string;
  topHex: string;
  pantHex: string;
  shoeHex?: string;
  scale?: number;
  isShortHair?: boolean;
  hasPonytail?: boolean;
  hasMoustache?: boolean;
  irisHex?: string;
  shirtUnderHex?: string;
}

/** Shared high-detail anatomical sculpted human rig (zero BoxGeometry on the body!) */
function buildSculptedHuman(opts: HumanoidOptions): {
  group: THREE.Group;
  head: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  skinMat: THREE.MeshStandardMaterial;
  topMat: THREE.MeshStandardMaterial;
  pantMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const s = opts.scale ?? 1;
  g.scale.setScalar(s);

  const skinMat = new THREE.MeshStandardMaterial({color: opts.skinHex ?? '#e6b89a', roughness: 0.54});
  const blushMat = new THREE.MeshStandardMaterial({color: '#e59a8c', roughness: 0.72, transparent: true, opacity: 0.35});
  const hairMat = new THREE.MeshStandardMaterial({color: opts.hairHex ?? '#1f1916', roughness: 0.62, metalness: 0.08});
  const topMat = new THREE.MeshStandardMaterial({map: createFabricWeaveTex(opts.topHex, 0.09), roughness: 0.76});
  const underMat = new THREE.MeshStandardMaterial({map: createFabricWeaveTex(opts.shirtUnderHex ?? '#f3eee2', 0.06), roughness: 0.8});
  const pantMat = new THREE.MeshStandardMaterial({map: createFabricWeaveTex(opts.pantHex, 0.1), roughness: 0.84});
  const shoeMat = new THREE.MeshStandardMaterial({color: opts.shoeHex ?? '#3b2619', roughness: 0.56});
  const soleMat = new THREE.MeshStandardMaterial({color: '#1e1b18', roughness: 0.9});
  const laceMat = new THREE.MeshStandardMaterial({color: '#e5e7eb', roughness: 0.7});
  const beltMat = new THREE.MeshStandardMaterial({color: '#3f2818', roughness: 0.48});
  const brassMat = new THREE.MeshStandardMaterial({color: '#eab308', metalness: 0.84, roughness: 0.25});
  const scleraMat = new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.12});
  const irisMat = new THREE.MeshStandardMaterial({color: opts.irisHex ?? '#4a3121', roughness: 0.18});
  const pupilMat = new THREE.MeshStandardMaterial({color: '#0f172a', roughness: 0.06});
  const glintMat = new THREE.MeshBasicMaterial({color: '#ffffff'});
  const lipMat = new THREE.MeshStandardMaterial({color: '#c97a72', roughness: 0.48});

  // Articulated legs with natural knee bend swell, ankle cuff & treaded lace-up boots/sneakers
  const makeLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.132, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.28, 12, 16), pantMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), pantMat);
    knee.position.set(0, -0.37, 0.018);
    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 12, 16), pantMat);
    calf.position.y = -0.55;
    calf.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 8, 18), pantMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.7;
    const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.08, 10, 14), shoeMat);
    bootUpper.position.set(0, -0.74, 0.01);
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.086, 14, 12), shoeMat);
    bootToe.scale.set(0.95, 0.62, 1.5);
    bootToe.position.set(0, -0.79, 0.075);
    const sole = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 10), soleMat);
    sole.scale.set(1.0, 0.28, 1.54);
    sole.position.set(0, -0.825, 0.075);
    const laces = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.075, 6, 8), laceMat);
    laces.rotation.x = 0.72;
    laces.position.set(0, -0.74, 0.088);
    legGroup.add(thigh, knee, calf, cuff, bootUpper, bootToe, sole, laces);
    return legGroup;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Pelvis + leather belt + gleaming brass buckle
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.235, 18, 14), pantMat);
  pelvis.scale.set(1.08, 0.64, 0.84);
  pelvis.position.set(0, 0.86, 0);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.028, 10, 28), beltMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.07, 0.83, 1);
  belt.position.set(0, 0.93, 0);
  const buckle = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), brassMat);
  buckle.scale.set(1.22, 0.9, 0.42);
  buckle.position.set(0, 0.93, 0.205);

  // Contoured torso, shoulders, chest placket, collar & brass shirt buttons
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.232, 0.35, 14, 20), topMat);
  torso.scale.set(1.1, 1.0, 0.8);
  torso.position.set(0, 1.19, 0);
  torso.castShadow = true;
  const chestPlacket = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.28, 8, 12), underMat);
  chestPlacket.scale.set(1.1, 1.0, 0.42);
  chestPlacket.position.set(0, 1.24, 0.165);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.03, 10, 22), underMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.445, 0.01);
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), brassMat);
    btn.position.set(0, 1.33 - i * 0.095, 0.19);
    g.add(btn);
  }

  // Articulated arms with sleeves, elbow joints, wrists & sculpted hands with thumb/fingers
  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.28, 1.38, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.094, 14, 12), topMat);
    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.2, 10, 14), topMat);
    upperArm.position.set(side * 0.015, -0.15, 0.01);
    upperArm.castShadow = true;
    const sleeveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 18), topMat);
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.set(side * 0.018, -0.255, 0.018);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), skinMat);
    elbow.position.set(side * 0.02, -0.275, 0.02);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.19, 10, 14), skinMat);
    forearm.position.set(side * 0.02, -0.38, 0.032);
    forearm.castShadow = true;
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), skinMat);
    palm.scale.set(0.84, 1.06, 0.72);
    palm.position.set(side * 0.02, -0.515, 0.045);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.032, 6, 8), skinMat);
    thumb.position.set(side * -0.02, -0.505, 0.072);
    thumb.rotation.x = 0.55;
    for (let f = -1; f <= 1; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.034, 5, 8), skinMat);
      finger.position.set(side * 0.02 + f * 0.02, -0.562, 0.048);
      armGroup.add(finger);
    }
    armGroup.add(shoulder, upperArm, sleeveCuff, elbow, forearm, palm, thumb);
    return armGroup;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Sculpted head group (pivoted at neck for natural head-turn idle animation!)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.086, 0.14, 16), skinMat);
  neck.position.set(0, 1.48, 0);

  const head = new THREE.Group();
  head.position.set(0, 1.67, 0.01);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.2, 26, 20), skinMat);
  cranium.scale.set(0.92, 1.05, 0.98);
  cranium.castShadow = true;
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), skinMat);
  jaw.scale.set(0.9, 0.85, 0.9);
  jaw.position.set(0, -0.07, 0.035);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.206, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCap.scale.set(0.95, 1.05, 1.01);
  hairCap.position.set(0, 0.02, -0.012);
  const bangs = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 8, 10), hairMat);
  bangs.rotation.z = Math.PI / 2 - 0.14;
  bangs.position.set(-0.02, 0.125, 0.145);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), skinMat);
  nose.scale.set(0.82, 1.08, 1.32);
  nose.position.set(0, -0.015, 0.194);
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.044, -0.068, 0.168),
    new THREE.Vector3(0, -0.084, 0.184),
    new THREE.Vector3(0.044, -0.068, 0.168),
  ]);
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.0085, 8, false), lipMat);
  head.add(cranium, jaw, hairCap, bangs, nose, smile);

  if (opts.hasPonytail) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), hairMat);
    bun.position.set(0, 0.05, -0.2);
    const tailPts = [
      new THREE.Vector3(0, 0.04, -0.22),
      new THREE.Vector3(0, -0.1, -0.27),
      new THREE.Vector3(0, -0.24, -0.22),
    ];
    const ponytail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 12, 0.046, 10, false), hairMat);
    head.add(bun, ponytail);
  } else if (!opts.isShortHair) {
    [-0.14, 0.14].forEach((hx) => {
      const sideHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 6, 8), hairMat);
      sideHair.position.set(hx, -0.04, -0.07);
      head.add(sideHair);
    });
  }

  if (opts.hasMoustache) {
    [-0.032, 0.032].forEach((mx) => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.032, 6, 8), hairMat);
      stache.rotation.z = mx < 0 ? 1.25 : -1.25;
      stache.position.set(mx, -0.048, 0.184);
      head.add(stache);
    });
  }

  // Ears + rosy cheeks + multi-layer expressive eyes (sclera + colored iris + pupil + glint catchlight!)
  [-0.184, 0.184].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skinMat);
    ear.scale.set(0.54, 1.04, 0.78);
    ear.position.set(ex, -0.01, 0);
    head.add(ear);
  });
  [-0.068, 0.068].forEach((ex) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), blushMat);
    cheek.scale.set(1.25, 0.65, 0.35);
    cheek.position.set(ex * 1.4, -0.042, 0.168);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.046, 5, 8), hairMat);
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? 0.08 : -0.08);
    brow.position.set(ex, 0.056, 0.178);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), scleraMat);
    sclera.position.set(ex, 0.016, 0.172);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), irisMat);
    iris.position.set(ex, 0.016, 0.188);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), pupilMat);
    pupil.position.set(ex, 0.016, 0.199);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), glintMat);
    glint.position.set(ex + 0.006, 0.023, 0.207);
    head.add(cheek, brow, sclera, iris, pupil, glint);
  });

  g.add(legL, legR, pelvis, belt, buckle, torso, chestPlacket, collar, armL, armR, neck, head);
  g.userData.limbs = {legL, legR, armL, armR};
  g.userData.head = head;
  return {group: g, head, legL, legR, armL, armR, skinMat, topMat, pantMat, hairMat, shoeMat};
}

/** Build photorealistic sculpted NPC model matching each role with rich Vietnamese zoo props */
export function buildNPCModel(role: ZooNpcRole, accentHex: string): THREE.Group {
  if (role === 'monkey-raider') {
    const g = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({
      map: createNaturalSkinTexture('#7c5130', 'fur'),
      roughness: 0.82,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.52, 10, 14), furMat);
    body.position.y = 1.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), furMat);
    head.position.set(0, 1.5, 0.14);
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.85, -0.25),
      new THREE.Vector3(0, 1.12, -0.58),
      new THREE.Vector3(0, 1.48, -0.62),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.045, 8, false), furMat);
    g.add(body, head, tail);
    return g;
  }

  const brassMat = new THREE.MeshStandardMaterial({color: '#eab308', metalness: 0.84, roughness: 0.25});
  const darkMetal = new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.72, roughness: 0.34});
  const leatherMat = new THREE.MeshStandardMaterial({color: '#4a2e1a', roughness: 0.58});

  if (role === 'guard') {
    const rig = buildSculptedHuman({
      skinHex: '#d9a482',
      hairHex: '#33302c',
      topHex: '#1e3a6e',
      pantHex: '#15284c',
      shirtUnderHex: '#dbeafe',
      shoeHex: '#1c1917',
      isShortHair: true,
      hasMoustache: true,
    });
    const g = rig.group;
    // Gold epaulettes, chest badge, whistle lanyard & walkie-talkie on belt
    [-0.22, 0.22].forEach((ex) => {
      const ep = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.08, 6, 8), brassMat);
      ep.rotation.z = Math.PI / 2;
      ep.position.set(ex, 1.44, 0.02);
      g.add(ep);
    });
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.012, 6), brassMat);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(-0.11, 1.29, 0.195);
    const radio = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.095, 6, 8), darkMetal);
    radio.position.set(0.24, 0.96, 0.06);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.14, 6), darkMetal);
    antenna.position.set(0.24, 1.07, 0.06);
    // Peaked officer visor cap with emblem
    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.195, 0.12, 22), rig.topMat);
    capCrown.position.set(0, 0.22, 0);
    const capBand = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.016, 8, 24), darkMetal);
    capBand.rotation.x = Math.PI / 2;
    capBand.position.set(0, 0.16, 0);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), darkMetal);
    visor.scale.set(0.95, 0.14, 0.85);
    visor.position.set(0, 0.145, 0.16);
    const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), brassMat);
    emblem.position.set(0, 0.22, 0.215);
    rig.head.add(capCrown, capBand, visor, emblem);
    g.add(badge, radio, antenna);
    return g;
  }

  if (role === 'guide') {
    const rig = buildSculptedHuman({
      skinHex: '#ecc2a6',
      hairHex: '#231815',
      topHex: '#0f766e',
      pantHex: '#5c5040',
      shirtUnderHex: '#fef3c7',
      shoeHex: '#5a3a22',
      hasPonytail: true,
    });
    const g = rig.group;
    // Tour guide visor cap + ID lanyard badge + sculpted wavy orange flag mounted on right arm!
    const lanyard = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 6, 18), new THREE.MeshStandardMaterial({color: '#f97316', roughness: 0.6}));
    lanyard.rotation.x = 0.85;
    lanyard.position.set(0, 1.36, 0.07);
    const idCard = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.4}));
    idCard.scale.set(0.85, 1.15, 0.18);
    idCard.position.set(0, 1.24, 0.2);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.206, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), new THREE.MeshStandardMaterial({color: '#f59e0b', roughness: 0.72}));
    cap.position.set(0, 0.06, 0);
    const brim = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 8), new THREE.MeshStandardMaterial({color: '#d97706', roughness: 0.7}));
    brim.scale.set(0.95, 0.14, 0.8);
    brim.position.set(0, 0.12, 0.16);
    rig.head.add(cap, brim);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 2.0, 10), brassMat);
    pole.position.set(0.02, 0.4, 0.06);
    const flagMat = new THREE.MeshStandardMaterial({color: '#f97316', roughness: 0.68, side: THREE.DoubleSide});
    const flag = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), flagMat);
    flag.scale.set(1.35, 0.72, 0.08);
    flag.position.set(0.36, 1.2, 0.06);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), brassMat);
    finial.position.set(0.02, 1.42, 0.06);
    rig.armR.add(pole, flag, finial);
    rig.armR.rotation.x = -0.35;
    g.add(lanyard, idCard);
    return g;
  }

  if (role === 'photographer') {
    const rig = buildSculptedHuman({
      skinHex: '#e2b290',
      hairHex: '#1f1c1a',
      topHex: '#556047',
      pantHex: '#334155',
      shirtUnderHex: '#e2e8f0',
      shoeHex: '#27272a',
      isShortHair: true,
    });
    const g = rig.group;
    // Utility vest pockets + backwards cap
    [-0.12, 0.12].forEach((px) => {
      const pock = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.04, 6, 10), leatherMat);
      pock.scale.set(1.2, 0.9, 0.38);
      pock.position.set(px, 1.18, 0.19);
      g.add(pock);
    });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.208, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({color: '#1e293b', roughness: 0.72}));
    cap.position.set(0, 0.04, 0);
    const brim = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), darkMetal);
    brim.scale.set(0.95, 0.12, 0.75);
    brim.position.set(0, 0.09, -0.17);
    rig.head.add(cap, brim);

    // Real 3-leg splayed carbon-fiber tripod + DSLR camera + iconic white telephoto zoom lens w/ red ring!
    const tripodHead = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.1, 14), darkMetal);
    tripodHead.position.set(0, 1.28, 0.95);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const legPts = [
        new THREE.Vector3(0, 1.26, 0.95),
        new THREE.Vector3(Math.cos(a) * 0.42, 0.02, 0.95 + Math.sin(a) * 0.42),
      ];
      const leg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(legPts), 6, 0.024, 8, false), darkMetal);
      leg.castShadow = true;
      g.add(leg);
    }
    const camBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.09, 8, 12), darkMetal);
    camBody.rotation.z = Math.PI / 2;
    camBody.position.set(0, 1.4, 0.92);
    const lensMat = new THREE.MeshStandardMaterial({color: '#f1f5f9', metalness: 0.25, roughness: 0.28});
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.56, 18), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.4, 1.24);
    const redRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 8, 22), new THREE.MeshStandardMaterial({color: '#dc2626', roughness: 0.35}));
    redRing.position.set(0, 1.4, 1.44);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.092, 0.14, 18, 1, true), darkMetal);
    hood.rotation.x = Math.PI / 2;
    hood.position.set(0, 1.4, 1.56);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.078, 18), new THREE.MeshStandardMaterial({color: '#0ea5e9', metalness: 0.9, roughness: 0.08}));
    glass.position.set(0, 1.4, 1.525);
    g.add(tripodHead, camBody, lens, redRing, hood, glass);
    return g;
  }

  if (role === 'vendor') {
    const rig = buildSculptedHuman({
      skinHex: '#e9bda0',
      hairHex: '#1f1714',
      topHex: '#b91c1c',
      pantHex: '#1e293b',
      shirtUnderHex: '#fee2e2',
      shoeHex: '#713f12',
      hasPonytail: true,
    });
    const g = rig.group;
    // White vendor apron
    const apron = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.78}));
    apron.scale.set(0.96, 1.38, 0.42);
    apron.position.set(0, 0.98, 0.14);
    // Iconic Vietnamese woven Nón Lá conical hat + silk chin ribbon!
    const nonLaMat = new THREE.MeshStandardMaterial({map: createNonLaTexture(), roughness: 0.78, side: THREE.DoubleSide});
    const nonLa = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.28, 32, 1, true), nonLaMat);
    nonLa.position.set(0, 0.22, 0);
    const nonLaRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.014, 8, 32), leatherMat);
    nonLaRim.rotation.x = Math.PI / 2;
    nonLaRim.position.set(0, 0.082, 0);
    const chinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.08, 0.02),
      new THREE.Vector3(0, -0.16, 0.08),
      new THREE.Vector3(0.18, 0.08, 0.02),
    ]);
    const chinStrap = new THREE.Mesh(new THREE.TubeGeometry(chinCurve, 14, 0.008, 6, false), new THREE.MeshStandardMaterial({color: '#ec4899', roughness: 0.5}));
    rig.head.add(nonLa, nonLaRim, chinStrap);
    g.add(apron);

    // Detailed Vietnamese Sugarcane Juice Street Cart + stainless press rollers + cups + scalloped umbrella
    const cartMat = new THREE.MeshStandardMaterial({color: '#15803d', roughness: 0.46, metalness: 0.2});
    const steelMat = new THREE.MeshStandardMaterial({color: '#cbd5e1', metalness: 0.85, roughness: 0.22});
    const cartBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.0, 10, 16), cartMat);
    cartBody.rotation.z = Math.PI / 2;
    cartBody.scale.set(1.05, 1.0, 0.92);
    cartBody.position.set(0, 0.62, 1.15);
    cartBody.castShadow = true;
    const pressMachine = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 16), steelMat);
    pressMachine.position.set(-0.28, 1.2, 1.15);
    [-0.45, 0.45].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 20), darkMetal);
      wheel.position.set(wx, 0.26, 1.48);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), brassMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.26, 1.48);
      g.add(wheel, hub);
    });
    // Fresh green sugarcane stalks & cups sitting on counter
    for (let i = 0; i < 3; i++) {
      const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.85, 8), new THREE.MeshStandardMaterial({color: '#65a30d', roughness: 0.52}));
      cane.position.set(0.32 + i * 0.06, 1.38, 1.08);
      cane.rotation.z = -0.18 + i * 0.12;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.15, 12), new THREE.MeshStandardMaterial({color: '#fde047', roughness: 0.22, transparent: true, opacity: 0.82}));
      cup.position.set(0.02 + i * 0.13, 1.08, 1.35);
      g.add(cane, cup);
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.55, 10), steelMat);
    pole.position.set(0, 1.75, 1.12);
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.72, 0.58, 12), new THREE.MeshStandardMaterial({color: '#dc2626', roughness: 0.68}));
    umb.position.set(0, 2.95, 1.12);
    umb.castShadow = true;
    const umbValance = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.075, 8, 24), new THREE.MeshStandardMaterial({color: '#fde047', roughness: 0.7}));
    umbValance.rotation.x = Math.PI / 2;
    umbValance.position.set(0, 2.66, 1.12);
    g.add(cartBody, pressMachine, pole, umb, umbValance);
    return g;
  }

  // 'students' — Group of 3 lively articulated Vietnamese students wearing crisp white shirts & red Khăn Quàng Đỏ scarves!
  const group = new THREE.Group();
  const configs: Array<{x: number; z: number; yaw: number; scale: number; packHex: string; ponytail: boolean}> = [
    {x: 0, z: 0, yaw: 0, scale: 0.86, packHex: accentHex, ponytail: false},
    {x: -1.05, z: 0.35, yaw: 0.35, scale: 0.82, packHex: '#0284c7', ponytail: true},
    {x: 1.05, z: 0.32, yaw: -0.35, scale: 0.8, packHex: '#e11d48', ponytail: false},
  ];
  const scarfMat = new THREE.MeshStandardMaterial({color: '#dc2626', roughness: 0.68});
  configs.forEach((cfg, idx) => {
    const st = buildSculptedHuman({
      skinHex: idx === 1 ? '#f0c6ab' : '#e5b695',
      hairHex: '#1f1816',
      topHex: '#f8fafc',
      pantHex: '#1e3a5f',
      shoeHex: idx === 2 ? '#e11d48' : '#f8fafc',
      scale: cfg.scale,
      hasPonytail: cfg.ponytail,
      isShortHair: !cfg.ponytail,
    });
    // Iconic red pioneer scarf (Khăn quàng đỏ)
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.025, 8, 18), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 1.42, 0.02);
    const scarfTail = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 6), scarfMat);
    scarfTail.rotation.x = Math.PI;
    scarfTail.position.set(0, 1.27, 0.19);
    // Cute colorful school backpack
    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.16, 8, 12), new THREE.MeshStandardMaterial({color: cfg.packHex, roughness: 0.72}));
    pack.scale.set(1.05, 1.0, 0.62);
    pack.position.set(0, 1.2, -0.22);
    st.group.add(scarf, scarfTail, pack);
    st.group.position.set(cfg.x, 0, cfg.z);
    st.group.rotation.y = cfg.yaw;
    if (idx === 0) {
      st.armR.rotation.z = -0.65;
      st.armR.rotation.x = -0.45;
    } else if (idx === 1) {
      st.armL.rotation.z = 0.55;
      st.armL.rotation.x = -0.35;
    }
    group.add(st.group);
  });
  return group;
}

/** Build hyper-realistic full 360° anatomical 3D animal (zero boxy parts, smooth curved musculature, solid from every angle!) */
export function buildRealisticAnimal(sp: ZooSpeciesSpec): THREE.Group {
  const g = new THREE.Group();
  const id = sp.id;

  const pattern: 'fur' | 'stripe' | 'spot' | 'wrinkle' | 'scale' | 'feather' =
    id.includes('tiger')
      ? 'stripe'
      : id.includes('giraffe') || id.includes('leopard') || id.includes('deer') || id.includes('panther')
        ? 'spot'
        : id.includes('elephant') || id.includes('hippo') || id.includes('tortoise')
          ? 'wrinkle'
          : id.includes('croc') || id.includes('python')
            ? 'scale'
            : id.includes('flamingo') || id.includes('pelican') || id.includes('stork')
              ? 'feather'
              : 'fur';

  const skinTex = createNaturalSkinTexture(sp.color, pattern);
  const skinMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    bumpMap: skinTex,
    bumpScale: pattern === 'wrinkle' ? 0.08 : pattern === 'scale' ? 0.065 : pattern === 'feather' ? 0.04 : 0.035,
    roughness: pattern === 'scale' ? 0.46 : pattern === 'wrinkle' ? 0.86 : id === 'black_panther' ? 0.38 : 0.72,
    metalness: pattern === 'scale' || id === 'black_panther' ? 0.09 : 0.02,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color:
      id === 'white_tiger' || id === 'bunny' || id === 'sheep' || id === 'pelican'
        ? '#f5f2ea'
        : id === 'black_panther'
          ? '#242226'
          : '#ddd1bc',
    roughness: 0.82,
  });
  const darkMat = new THREE.MeshStandardMaterial({color: '#19181b', roughness: 0.42});
  const noseMat = new THREE.MeshStandardMaterial({color: '#1e1918', roughness: 0.22, metalness: 0.1});
  const hoofMat = new THREE.MeshStandardMaterial({color: '#2e2620', roughness: 0.56});
  const eyeWhiteMat = new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.14});
  const irisMat = new THREE.MeshStandardMaterial({
    color:
      id.includes('tiger') || id.includes('lion') || id.includes('leopard') || id === 'black_panther' || id === 'croc' || id === 'python'
        ? '#c28b2c'
        : id === 'white_tiger'
          ? '#38bdf8'
          : '#4a2e19',
    roughness: 0.16,
  });
  const eyeMat = new THREE.MeshStandardMaterial({color: '#09090b', roughness: 0.04, metalness: 0.55});
  const catchlightMat = new THREE.MeshBasicMaterial({color: '#ffffff'});
  const pinkMat = new THREE.MeshStandardMaterial({color: '#e5989b', roughness: 0.62});
  const ivoryMat = new THREE.MeshStandardMaterial({color: '#f4ecd6', roughness: 0.3});

  // Expose coat material so SaigonZoo3D wraps the real-life photographic fur/skin/scale texture onto every 3D part
  g.userData.coatMaterials = [skinMat];

  const addEyes = (xSpread: number, y: number, z: number, r: number) => {
    [-xSpread, xSpread].forEach((ex) => {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(r * 1.38, 12, 10), darkMat);
      socket.scale.set(1.05, 0.9, 0.72);
      socket.position.set(ex, y, z - r * 0.18);
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(r * 1.15, 12, 10), eyeWhiteMat);
      sclera.position.set(ex, y, z);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.88, 10, 8), irisMat);
      iris.position.set(ex * 1.02, y, z + r * 0.38);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.58, 10, 8), eyeMat);
      pupil.position.set(ex * 1.03, y, z + r * 0.68);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 6, 6), catchlightMat);
      glint.position.set(ex * 1.03 + r * 0.22, y + r * 0.26, z + r * 0.96);
      g.add(socket, sclera, iris, pupil, glint);
    });
  };

  const addOvalFoot = (x: number, y: number, z: number, rx: number, ry: number, rz: number, mat: THREE.Material) => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat);
    foot.scale.set(rx, ry, rz);
    foot.position.set(x, y, z);
    foot.castShadow = true;
    foot.receiveShadow = true;
    g.add(foot);
  };

  // === Flora specials (oil tree, cactus, orchid, lotus) ===
  if (id === 'oil_tree') {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 5.4, 12), skinMat);
    t.position.y = 2.7;
    t.castShadow = true;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), new THREE.MeshStandardMaterial({color: '#2d5024', roughness: 0.88}));
    crown.scale.set(1.22, 0.72, 1.22);
    crown.position.y = 6.2;
    crown.castShadow = true;
    g.add(t, crown);
    return g;
  }
  if (id === 'cactus') {
    const cMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 2.2, 10, 14), skinMat);
    cMain.position.y = 1.5;
    cMain.castShadow = true;
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.85, 8, 12), skinMat);
    armL.position.set(-0.6, 1.75, 0);
    armL.rotation.z = 0.55;
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.9, 8, 12), skinMat);
    armR.position.set(0.65, 1.9, 0);
    armR.rotation.z = -0.5;
    g.add(cMain, armL, armR);
    return g;
  }
  if (id === 'orchid' || id === 'lotus') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 8), skinMat);
      petal.scale.set(0.76, 0.24, 1.58);
      petal.position.set(Math.cos(a) * 0.55, 0.35, Math.sin(a) * 0.55);
      petal.rotation.y = -a;
      g.add(petal);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({color: '#facc15', roughness: 0.45}));
    core.position.y = 0.45;
    g.add(core);
    return g;
  }

  // === Tortoise (sculpted domed carapace with scute plates + curved neck + rounded head + 4 pillar legs w/ oval clawed feet) ===
  if (id === 'tortoise') {
    const s = 1.62;
    const carapace = new THREE.Mesh(new THREE.SphereGeometry(0.66 * s, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), skinMat);
    carapace.scale.set(1.02, 0.72, 1.25);
    carapace.position.y = 0.28 * s;
    carapace.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.65 * s, 0.075 * s, 12, 32), darkMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.02, 1.24, 1);
    rim.position.y = 0.26 * s;
    const scuteMat = new THREE.MeshStandardMaterial({color: '#4f4634', roughness: 0.78});
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 10, 8), scuteMat);
      dome.scale.set(1, 0.38, 1.12);
      dome.position.set(Math.cos(a) * 0.31 * s, 0.58 * s, Math.sin(a) * 0.39 * s);
      g.add(dome);
    }
    const centerDome = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 12, 8), scuteMat);
    centerDome.scale.set(1, 0.42, 1.2);
    centerDome.position.set(0, 0.71 * s, 0);
    const plastron = new THREE.Mesh(new THREE.CylinderGeometry(0.58 * s, 0.54 * s, 0.14 * s, 24), bellyMat);
    plastron.scale.set(1, 1, 1.22);
    plastron.position.y = 0.2 * s;
    const neckPts = [
      new THREE.Vector3(0, 0.25 * s, 0.62 * s),
      new THREE.Vector3(0, 0.29 * s, 0.78 * s),
      new THREE.Vector3(0, 0.34 * s, 0.92 * s),
    ];
    const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neckPts), 14, 0.115 * s, 12, false), skinMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165 * s, 16, 12), skinMat);
    head.scale.set(0.95, 0.84, 1.28);
    head.position.set(0, 0.35 * s, 0.96 * s);
    addEyes(0.105 * s, 0.39 * s, 1.04 * s, 0.028 * s);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.075 * s, 0.28 * s, 10), skinMat);
    tail.rotation.x = -Math.PI * 0.56;
    tail.position.set(0, 0.2 * s, -0.84 * s);
    g.add(carapace, rim, centerDome, plastron, neck, head, tail);
    [-0.42, 0.42].forEach((lx) => {
      [-0.44, 0.44].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 * s, 0.18 * s, 8, 12), skinMat);
        leg.position.set(lx * s, 0.16 * s, lz * s);
        leg.castShadow = true;
        addOvalFoot(lx * s, 0.045 * s, lz * s + 0.045 * s, 0.125 * s, 0.052 * s, 0.145 * s, hoofMat);
        for (const cx of [-0.055, 0, 0.055]) {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.02 * s, 0.07 * s, 6), ivoryMat);
          claw.rotation.x = Math.PI * 0.48;
          claw.position.set((lx + cx) * s, 0.03 * s, (lz + 0.165) * s);
          g.add(claw);
        }
        g.add(leg);
      });
    });
    return g;
  }

  // === Python (smooth muscular coiled TubeGeometry + sculpted viper-shaped head + forked tongue) ===
  if (id === 'python') {
    const s = 1.64;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const ang = t * Math.PI * 4.6;
      const rad = (0.74 - t * 0.36) * s;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, (0.14 + t * 0.48) * s, Math.sin(ang) * rad));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const coil = new THREE.Mesh(new THREE.TubeGeometry(curve, 76, 0.148 * s, 16, false), skinMat);
    coil.castShadow = true;
    const tip = pts[pts.length - 1];
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.185 * s, 16, 12), skinMat);
    head.scale.set(0.95, 0.6, 1.52);
    head.position.set(tip.x, tip.y + 0.12 * s, tip.z + 0.2 * s);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 12, 10), skinMat);
    snout.scale.set(0.95, 0.58, 1.35);
    snout.position.set(tip.x, tip.y + 0.1 * s, tip.z + 0.39 * s);
    const tonguePts = [
      new THREE.Vector3(tip.x, tip.y + 0.08 * s, tip.z + 0.47 * s),
      new THREE.Vector3(tip.x, tip.y + 0.06 * s, tip.z + 0.63 * s),
    ];
    const tongue = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tonguePts), 6, 0.012 * s, 6, false), pinkMat);
    addEyes(0.105 * s, tip.y + 0.175 * s, tip.z + 0.31 * s, 0.028 * s);
    g.add(coil, head, snout, tongue);
    return g;
  }

  // === Saltwater Crocodile (organic sculpted armored body + tapered rounded jaws + osteoderm crests + webbed oval feet) ===
  if (id === 'croc') {
    const s = 1.9;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.285 * s, 1.08 * s, 12, 20), skinMat);
    body.rotation.x = Math.PI / 2;
    body.scale.set(1.22, 1, 0.68);
    body.position.y = 0.25 * s;
    body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.25 * s, 0.98 * s, 10, 16), bellyMat);
    belly.rotation.x = Math.PI / 2;
    belly.scale.set(1.12, 1, 0.5);
    belly.position.y = 0.17 * s;

    // Sculpted domed skull & smoothly tapering upper/lower jaws (ZERO BoxGeometry!)
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 18, 14), skinMat);
    skull.scale.set(1.02, 0.58, 1.18);
    skull.position.set(0, 0.29 * s, 0.74 * s);
    const upperJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 * s, 0.58 * s, 10, 14), skinMat);
    upperJaw.rotation.x = Math.PI / 2;
    upperJaw.scale.set(1.28, 1, 0.52);
    upperJaw.position.set(0, 0.265 * s, 1.2 * s);
    const snoutTip = new THREE.Mesh(new THREE.SphereGeometry(0.125 * s, 12, 10), skinMat);
    snoutTip.scale.set(1.1, 0.55, 1.0);
    snoutTip.position.set(0, 0.275 * s, 1.5 * s);
    const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.098 * s, 0.54 * s, 8, 12), bellyMat);
    lowerJaw.rotation.x = Math.PI / 2;
    lowerJaw.scale.set(1.2, 1, 0.42);
    lowerJaw.position.set(0, 0.185 * s, 1.18 * s);

    [-0.06, 0.06].forEach((nx) => {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.032 * s, 8, 8), darkMat);
      nostril.position.set(nx * s, 0.32 * s, 1.5 * s);
      g.add(nostril);
    });
    for (let t = 0; t < 5; t++) {
      [-0.12, 0.12].forEach((tx) => {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.017 * s, 0.062 * s, 7), ivoryMat);
        tooth.rotation.x = Math.PI;
        tooth.position.set(tx * s, 0.22 * s, (0.94 + t * 0.13) * s);
        g.add(tooth);
      });
    }
    addEyes(0.135 * s, 0.4 * s, 0.78 * s, 0.034 * s);

    // Sinuous laterally-compressed tail with serrated ridge crests
    const tPts = [
      new THREE.Vector3(0, 0.23 * s, -0.58 * s),
      new THREE.Vector3(0.06 * s, 0.2 * s, -1.02 * s),
      new THREE.Vector3(-0.08 * s, 0.16 * s, -1.52 * s),
      new THREE.Vector3(0.02 * s, 0.13 * s, -1.94 * s),
    ];
    const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), 24, 0.175 * s, 12, false), skinMat);
    tail.scale.set(0.86, 0.78, 1);
    tail.castShadow = true;
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 0.56 * s, 10), skinMat);
    tailTip.rotation.x = -Math.PI / 2;
    tailTip.position.set(0.02 * s, 0.13 * s, -2.14 * s);

    for (let i = -5; i <= 2; i++) {
      [-0.085, 0.085].forEach((rx) => {
        const scute = new THREE.Mesh(new THREE.ConeGeometry(0.042 * s, 0.1 * s, 6), darkMat);
        scute.position.set(rx * s, (i < -2 ? 0.36 : 0.43) * s, i * 0.24 * s);
        g.add(scute);
      });
    }
    [-0.32, 0.32].forEach((lx) => {
      [-0.4, 0.4].forEach((lz) => {
        const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 10, 8), skinMat);
        thigh.position.set(lx * s * 0.96, 0.22 * s, lz * s);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068 * s, 0.24 * s, 8, 10), skinMat);
        leg.position.set(lx * s * 1.18, 0.15 * s, lz * s);
        leg.rotation.z = lx < 0 ? 0.62 : -0.62;
        addOvalFoot(lx * s * 1.44, 0.036 * s, lz * s + 0.04 * s, 0.105 * s, 0.032 * s, 0.13 * s, darkMat);
        g.add(thigh, leg);
      });
    });
    g.add(body, belly, skull, upperJaw, snoutTip, lowerJaw, tail, tailTip);
    return g;
  }

  // === Waterfowl (Flamingo, Pelican, Painted Stork: layered feather wings + graceful S-neck + curved bill + 3-toed webbed feet) ===
  if (id === 'flamingo' || id === 'pelican' || id === 'painted_stork') {
    const s = 1.64;
    const isPelican = id === 'pelican';
    const isStork = id === 'painted_stork';
    const beakMat = new THREE.MeshStandardMaterial({
      color: isPelican ? '#eab308' : isStork ? '#f97316' : '#f472b6',
      roughness: 0.38,
    });
    const wingTipMat = new THREE.MeshStandardMaterial({
      color: isStork ? '#ec4899' : isPelican ? '#475569' : '#be123c',
      roughness: 0.66,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32 * s, 20, 16), skinMat);
    body.scale.set(0.84, 0.78, 1.35);
    body.position.y = (isPelican ? 0.56 : 0.86) * s;
    body.castShadow = true;

    [-0.25, 0.25].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 14, 10), skinMat);
      wing.scale.set(0.34, 0.72, 1.38);
      wing.position.set(wx * s, body.position.y + 0.04 * s, -0.04 * s);
      wing.castShadow = true;
      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(new THREE.SphereGeometry((0.13 - f * 0.018) * s, 10, 8), wingTipMat);
        feather.scale.set(0.36, 0.52, 1.48);
        feather.position.set(wx * s * (0.94 - f * 0.04), body.position.y - (0.02 + f * 0.04) * s, (-0.28 - f * 0.1) * s);
        g.add(feather);
      }
      g.add(wing);
    });
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15 * s, 0.38 * s, 10), wingTipMat);
    tail.scale.set(1.2, 1, 0.45);
    tail.rotation.x = -Math.PI * 0.64;
    tail.position.set(0, body.position.y - 0.04 * s, -0.54 * s);

    const nPts = isPelican
      ? [
          new THREE.Vector3(0, body.position.y + 0.08 * s, 0.28 * s),
          new THREE.Vector3(0, body.position.y + 0.22 * s, 0.44 * s),
          new THREE.Vector3(0, body.position.y + 0.44 * s, 0.28 * s),
        ]
      : [
          new THREE.Vector3(0, body.position.y + 0.08 * s, 0.28 * s),
          new THREE.Vector3(0, body.position.y + 0.32 * s, 0.44 * s),
          new THREE.Vector3(0, body.position.y + 0.62 * s, 0.2 * s),
          new THREE.Vector3(0, body.position.y + 0.78 * s, 0.32 * s),
        ];
    const neck = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nPts), 22, (isPelican ? 0.088 : 0.056) * s, 12, false),
      skinMat,
    );
    const headPos = nPts[nPts.length - 1];
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.132 * s, 16, 12), skinMat);
    head.scale.set(0.95, 0.96, 1.15);
    head.position.copy(headPos);
    addEyes(0.082 * s, headPos.y + 0.02 * s, headPos.z + 0.075 * s, 0.024 * s);

    const beakLen = isPelican ? 0.48 : isStork ? 0.4 : 0.24;
    const beakPts = [
      new THREE.Vector3(0, headPos.y, headPos.z + 0.1 * s),
      new THREE.Vector3(0, headPos.y - (isPelican ? 0.02 : 0.05) * s, headPos.z + (0.1 + beakLen * 0.55) * s),
      new THREE.Vector3(0, headPos.y - (isPelican ? 0.08 : 0.15) * s, headPos.z + (0.1 + beakLen) * s),
    ];
    const beak = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beakPts), 14, 0.046 * s, 10, false), beakMat);
    const beakTip = new THREE.Mesh(new THREE.ConeGeometry(0.04 * s, 0.12 * s, 8), darkMat);
    beakTip.rotation.x = Math.PI * 0.78;
    beakTip.position.copy(beakPts[2]);
    g.add(body, tail, neck, head, beak, beakTip);

    if (isPelican) {
      const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s, 14, 10), new THREE.MeshStandardMaterial({color: '#f59e0b', roughness: 0.46}));
      pouch.scale.set(0.58, 0.78, 1.95);
      pouch.position.set(0, headPos.y - 0.1 * s, headPos.z + 0.3 * s);
      g.add(pouch);
    }

    const legH = isPelican ? 0.46 : 0.8;
    [-0.105, 0.105].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.024 * s, legH * s, 6, 10), beakMat);
      leg.position.set(lx * s, (legH / 2) * s, 0);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.036 * s, 8, 8), beakMat);
      knee.position.set(lx * s, legH * 0.48 * s, 0.015 * s);
      // Fan webbed foot (ZERO BoxGeometry!)
      const web = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 0.2 * s, 3), beakMat);
      web.rotation.x = -Math.PI / 2;
      web.scale.set(1.05, 1.0, 0.18);
      web.position.set(lx * s, 0.018 * s, 0.08 * s);
      g.add(leg, knee, web);
    });
    return g;
  }

  // === Primates (Macaque, Gibbon, Orangutan: muscular contoured anatomy + oval arched feet/hands) ===
  if (id === 'macaque' || id === 'gibbon' || id === 'orangutan') {
    const isOrang = id === 'orangutan';
    const isGibbon = id === 'gibbon';
    const s = isOrang ? 1.58 : isGibbon ? 1.48 : 1.18;
    const faceMat = new THREE.MeshStandardMaterial({
      color: isGibbon ? '#f5d08a' : isOrang ? '#b86843' : '#d8a684',
      roughness: 0.68,
    });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.29 * s, 0.46 * s, 12, 16), skinMat);
    torso.position.set(0, 0.74 * s, -0.02 * s);
    torso.rotation.x = 0.2;
    torso.castShadow = true;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 14, 12), skinMat);
    chest.scale.set(1.12, 0.85, 0.9);
    chest.position.set(0, 0.9 * s, 0.05 * s);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27 * s, 14, 12), skinMat);
    belly.position.set(0, 0.62 * s, 0.14 * s);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 18, 14), skinMat);
    head.position.set(0, 1.24 * s, 0.1 * s);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.175 * s, 16, 12), faceMat);
    face.scale.set(0.95, 0.88, 0.72);
    face.position.set(0, 1.22 * s, 0.24 * s);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.095 * s, 14, 10), faceMat);
    muzzle.position.set(0, 1.15 * s, 0.31 * s);
    addEyes(0.072 * s, 1.26 * s, 0.31 * s, 0.026 * s);

    if (isOrang) {
      [-0.22, 0.22].forEach((fx) => {
        const flange = new THREE.Mesh(new THREE.SphereGeometry(0.145 * s, 12, 10), faceMat);
        flange.scale.set(0.55, 1.18, 0.65);
        flange.position.set(fx * s, 1.22 * s, 0.18 * s);
        g.add(flange);
      });
    }
    [-0.2, 0.2].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 10, 8), faceMat);
      ear.scale.set(0.6, 1.0, 0.85);
      ear.position.set(ex * s, 1.26 * s, 0.05 * s);
      g.add(ear);
    });

    const armLen = isGibbon ? 0.92 : 0.64;
    [-0.31, 0.31].forEach((ax) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s, 10, 8), skinMat);
      shoulder.position.set(ax * s * 0.94, 0.94 * s, 0.04 * s);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.076 * s, armLen * s, 8, 12), skinMat);
      arm.position.set(ax * s, 0.62 * s, 0.12 * s);
      arm.rotation.z = ax < 0 ? 0.18 : -0.18;
      arm.rotation.x = -0.22;
      arm.castShadow = true;
      addOvalFoot(ax * s * 1.16, 0.22 * s, 0.2 * s, 0.078 * s, 0.068 * s, 0.1 * s, darkMat);
      g.add(shoulder, arm);
    });
    [-0.18, 0.18].forEach((lx) => {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095 * s, 0.28 * s, 8, 12), skinMat);
      thigh.position.set(lx * s, 0.28 * s, 0.04 * s);
      thigh.rotation.x = 0.45;
      addOvalFoot(lx * s, 0.042 * s, 0.17 * s, 0.08 * s, 0.04 * s, 0.125 * s, darkMat);
      g.add(thigh);
    });
    if (id === 'macaque') {
      const tPts = [
        new THREE.Vector3(0, 0.42 * s, -0.22 * s),
        new THREE.Vector3(0, 0.62 * s, -0.58 * s),
        new THREE.Vector3(0, 0.96 * s, -0.68 * s),
      ];
      const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), 16, 0.036 * s, 10, false), skinMat);
      g.add(tail);
    }
    g.add(torso, chest, belly, head, face, muzzle);
    return g;
  }

  // === Capybara (plump barrel + smooth rounded-wedge snout + dark rounded nose pad + cupped ears + oval paws) ===
  if (id === 'capybara') {
    const s = 1.5;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.38 * s, 18, 14), skinMat);
    chest.position.set(0, 0.5 * s, 0.26 * s);
    chest.scale.set(0.95, 0.94, 1.05);
    chest.castShadow = true;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.375 * s, 0.56 * s, 12, 18), skinMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.48 * s, -0.08 * s);
    body.castShadow = true;
    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.385 * s, 18, 14), skinMat);
    rump.position.set(0, 0.5 * s, -0.38 * s);

    // Rounded barrel head & blunt organic muzzle (ZERO BoxGeometry!)
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.175 * s, 0.28 * s, 10, 16), skinMat);
    head.rotation.x = Math.PI / 2;
    head.scale.set(1.0, 1.0, 0.95);
    head.position.set(0, 0.68 * s, 0.65 * s);
    head.castShadow = true;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 14, 10), noseMat);
    nose.scale.set(1.05, 0.68, 0.48);
    nose.position.set(0, 0.67 * s, 0.92 * s);
    addEyes(0.145 * s, 0.77 * s, 0.69 * s, 0.03 * s);
    [-0.12, 0.12].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 12, 10), darkMat);
      ear.scale.set(0.6, 1.05, 0.92);
      ear.position.set(ex * s, 0.87 * s, 0.46 * s);
      g.add(ear);
    });
    [-0.2, 0.2].forEach((lx) => {
      [-0.3, 0.28].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075 * s, 0.24 * s, 8, 12), skinMat);
        leg.position.set(lx * s, 0.19 * s, lz * s);
        addOvalFoot(lx * s, 0.042 * s, lz * s + 0.03 * s, 0.082 * s, 0.042 * s, 0.105 * s, hoofMat);
        g.add(leg);
      });
    });
    g.add(chest, body, rump, head, nose);
    return g;
  }

  // === Bunny (plump organic body + upright curved ears w/ pink inner + sculpted bent hind legs & paws) ===
  if (id === 'bunny') {
    const s = 1.38;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32 * s, 20, 16), skinMat);
    body.scale.set(0.95, 0.88, 1.28);
    body.position.set(0, 0.3 * s, -0.05 * s);
    body.castShadow = true;
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 14, 12), skinMat);
    haunch.position.set(0, 0.24 * s, -0.22 * s);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.215 * s, 18, 14), skinMat);
    head.position.set(0, 0.52 * s, 0.28 * s);
    const cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 14, 10), skinMat);
    cheeks.scale.set(1.22, 0.72, 0.9);
    cheeks.position.set(0, 0.46 * s, 0.32 * s);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 10, 8), pinkMat);
    nose.position.set(0, 0.49 * s, 0.49 * s);
    addEyes(0.11 * s, 0.57 * s, 0.43 * s, 0.028 * s);
    [-0.09, 0.09].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.046 * s, 0.31 * s, 8, 12), skinMat);
      ear.scale.set(1, 1, 0.45);
      ear.position.set(ex * s, 0.84 * s, 0.22 * s);
      ear.rotation.x = -0.15;
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.028 * s, 0.24 * s, 6, 10), pinkMat);
      inner.scale.set(1, 1, 0.3);
      inner.position.set(ex * s, 0.83 * s, 0.245 * s);
      inner.rotation.x = -0.15;
      g.add(ear, inner);
    });
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.125 * s, 12, 10), bellyMat);
    puff.position.set(0, 0.28 * s, -0.47 * s);
    [-0.14, 0.14].forEach((lx) => {
      const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 12, 10), skinMat);
      thigh.scale.set(0.75, 0.88, 1.2);
      thigh.position.set(lx * s * 1.15, 0.18 * s, -0.2 * s);
      const hind = new THREE.Mesh(new THREE.CapsuleGeometry(0.055 * s, 0.18 * s, 8, 10), skinMat);
      hind.rotation.x = Math.PI / 2;
      hind.position.set(lx * s, 0.055 * s, -0.1 * s);
      const front = new THREE.Mesh(new THREE.CapsuleGeometry(0.048 * s, 0.14 * s, 8, 10), skinMat);
      front.position.set(lx * s * 0.85, 0.11 * s, 0.2 * s);
      addOvalFoot(lx * s * 0.85, 0.036 * s, 0.24 * s, 0.055 * s, 0.035 * s, 0.075 * s, bellyMat);
      g.add(thigh, hind, front);
    });
    g.add(body, haunch, head, cheeks, nose, puff);
    return g;
  }

  // === Sheep (dense multi-puff 3D woolly fleece around all 360° + contoured face + hanging ears + slender hooves) ===
  if (id === 'sheep') {
    const s = 1.54;
    const faceMat = new THREE.MeshStandardMaterial({color: '#2c2623', roughness: 0.78});
    const woolOffsets: Array<[number, number, number, number]> = [
      [0, 0.62, 0, 0.42],
      [0, 0.66, 0.28, 0.36],
      [0, 0.66, -0.28, 0.36],
      [-0.22, 0.62, 0.05, 0.32],
      [0.22, 0.62, 0.05, 0.32],
      [-0.18, 0.78, -0.16, 0.25],
      [0.18, 0.78, -0.16, 0.25],
      [-0.18, 0.78, 0.18, 0.24],
      [0.18, 0.78, 0.18, 0.24],
      [0, 0.86, -0.02, 0.27],
      [0, 0.56, -0.46, 0.24],
    ];
    woolOffsets.forEach(([x, y, z, r]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), skinMat);
      puff.position.set(x * s, y * s, z * s);
      puff.castShadow = true;
      g.add(puff);
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.185 * s, 16, 12), faceMat);
    head.scale.set(0.86, 0.92, 1.35);
    head.position.set(0, 0.72 * s, 0.61 * s);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s, 10, 8), noseMat);
    nose.position.set(0, 0.67 * s, 0.82 * s);
    addEyes(0.11 * s, 0.76 * s, 0.72 * s, 0.025 * s);
    [-0.18, 0.18].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.082 * s, 10, 8), faceMat);
      ear.scale.set(1.55, 0.45, 0.62);
      ear.rotation.z = ex < 0 ? 0.3 : -0.3;
      ear.position.set(ex * s, 0.77 * s, 0.52 * s);
      g.add(ear);
    });
    [-0.19, 0.19].forEach((lx) => {
      [-0.26, 0.26].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.056 * s, 0.32 * s, 8, 10), faceMat);
        leg.position.set(lx * s, 0.22 * s, lz * s);
        leg.castShadow = true;
        addOvalFoot(lx * s, 0.045 * s, lz * s + 0.02 * s, 0.062 * s, 0.048 * s, 0.078 * s, hoofMat);
        g.add(leg);
      });
    });
    g.add(head, nose);
    return g;
  }

  // === Full 360° Hyper-Realistic Quadruped Mammals (ZERO BoxGeometry anywhere!) ===
  const isElephant = id === 'elephant';
  const isGiraffe = id === 'giraffe';
  const isHippo = id === 'hippo';
  const isLion = id === 'lion';
  const isDeer = id.includes('deer');
  const isPony = id === 'pony';
  const isGiant = isElephant || isHippo || isGiraffe;
  const s = isElephant ? 2.45 : isHippo ? 2.18 : isGiraffe ? 2.34 : id === 'kids_deer' ? 1.44 : isPony ? 1.68 : 1.82;

  const chestR = isHippo ? 0.43 : isElephant ? 0.45 : isGiraffe ? 0.31 : 0.3;
  const hipR = isHippo ? 0.41 : isElephant ? 0.42 : isGiraffe ? 0.26 : 0.285;
  const bodyY = isGiraffe ? 0.96 * s : isHippo ? 0.5 * s : isElephant ? 0.8 * s : 0.65 * s;

  // Multi-part sculpted muscular torso (ribcage + shoulders + belly + rump)
  const chest = new THREE.Mesh(new THREE.SphereGeometry(chestR * s, 20, 16), skinMat);
  chest.scale.set(0.94, 1.04, 1.15);
  chest.position.set(0, bodyY + (isGiraffe ? 0.1 * s : 0.02 * s), 0.32 * s);
  chest.castShadow = true;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry((chestR * 0.6 + hipR * 0.4) * 0.9 * s, 0.58 * s, 12, 20), skinMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(0.95, 1, isHippo ? 1.02 : 0.94);
  torso.position.set(0, bodyY, 0);
  torso.castShadow = true;
  const rump = new THREE.Mesh(new THREE.SphereGeometry(hipR * s, 20, 16), skinMat);
  rump.scale.set(0.96, 1.02, 1.12);
  rump.position.set(0, bodyY - (isGiraffe ? 0.08 * s : 0.01 * s), -0.34 * s);
  rump.castShadow = true;
  const spineHump = new THREE.Mesh(new THREE.SphereGeometry(chestR * 0.58 * s, 14, 10), skinMat);
  spineHump.scale.set(0.82, 0.65, 1.25);
  spineHump.position.set(0, bodyY + chestR * 0.68 * s, 0.28 * s);
  g.add(chest, torso, rump, spineHump);

  // Gracefully arched curved TubeGeometry neck blending seamlessly from chest into skull
  const headY = bodyY + (isHippo ? 0.14 * s : isGiraffe ? 1.22 * s : isPony || isDeer ? 0.46 * s : 0.31 * s);
  const headZ = (isHippo ? 0.76 : isGiraffe ? 0.72 : isPony || isDeer ? 0.72 : 0.6) * s;
  const neckPts = [
    new THREE.Vector3(0, bodyY + 0.04 * s, 0.32 * s),
    new THREE.Vector3(0, (bodyY + headY) * 0.52, (0.32 * s + headZ) * 0.5 + (isGiraffe ? 0.08 * s : 0.04 * s)),
    new THREE.Vector3(0, headY - 0.04 * s, headZ - 0.1 * s),
  ];
  const neckR = (isGiraffe ? 0.125 : isHippo ? 0.31 : isElephant ? 0.29 : isPony ? 0.155 : isDeer ? 0.125 : 0.165) * s;
  const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neckPts), 18, neckR, 16, false), skinMat);
  neck.castShadow = true;
  g.add(neck);

  // Sculpted organic head + smoothly tapered muzzle/snout + wet rounded nose pad (ZERO BoxGeometry!)
  const headR = isElephant ? 0.32 : isHippo ? 0.28 : isGiraffe ? 0.145 : 0.21;
  const head = new THREE.Mesh(new THREE.SphereGeometry(headR * s, 20, 16), skinMat);
  head.scale.set(0.95, 0.96, 1.12);
  head.position.set(0, headY, headZ);
  head.castShadow = true;

  const snoutLen = isHippo ? 0.36 : isPony ? 0.26 : isDeer ? 0.24 : 0.17;
  const snoutR = isHippo ? 0.19 : isElephant ? 0.125 : isGiraffe ? 0.068 : 0.095;
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(snoutR * s, snoutLen * s, 10, 14), skinMat);
  snout.rotation.x = Math.PI / 2 + (isPony || isDeer || isGiraffe ? 0.28 : 0.08);
  snout.scale.set(isHippo ? 1.24 : 1.0, 1.0, 0.84);
  snout.position.set(0, headY - (isHippo ? 0.05 : 0.06) * s, headZ + snoutLen * 0.72 * s);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(snoutR * 0.62 * s, 12, 10), noseMat);
  nose.scale.set(1.22, 0.76, 0.68);
  nose.position.set(0, headY - (isPony || isDeer || isGiraffe ? 0.09 : 0.025) * s, headZ + snoutLen * 1.22 * s);
  addEyes(headR * 0.6 * s, headY + 0.055 * s, headZ + headR * 0.74 * s, (isGiant ? 0.03 : 0.028) * s);
  g.add(head, snout, nose);

  // Full lush multi-layered Lion mane encircling head, throat, and chest
  if (isLion) {
    const maneMat = new THREE.MeshStandardMaterial({color: '#6b3e1b', roughness: 0.92});
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry((0.15 + (i % 2) * 0.02) * s, 10, 8), maneMat);
      tuft.position.set(Math.cos(a) * 0.22 * s, headY + Math.sin(a) * 0.21 * s, headZ - 0.08 * s);
      g.add(tuft);
    }
    const bib = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 14, 10), maneMat);
    bib.scale.set(0.96, 1.18, 0.78);
    bib.position.set(0, headY - 0.21 * s, headZ - 0.06 * s);
    g.add(bib);
  }

  // Flowing curved Pony mane hair locks + lush tail plume (ZERO BoxGeometry!)
  if (isPony) {
    const maneMat = new THREE.MeshStandardMaterial({color: '#3b2416', roughness: 0.82});
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.042 * s, 0.16 * s, 6, 8), maneMat);
      lock.position.set(
        (i % 2 === 0 ? 0.02 : -0.02) * s,
        bodyY + (0.2 + t * 0.34) * s,
        (0.36 + t * 0.3) * s,
      );
      lock.rotation.x = 0.65;
      g.add(lock);
    }
    const tailPts = [
      new THREE.Vector3(0, bodyY + 0.06 * s, -0.56 * s),
      new THREE.Vector3(0, bodyY - 0.18 * s, -0.72 * s),
      new THREE.Vector3(0, bodyY - 0.44 * s, -0.76 * s),
    ];
    const pTail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 14, 0.068 * s, 10, false), maneMat);
    g.add(pTail);
  }

  // Curved branching Deer antlers
  if (isDeer && id !== 'kids_deer') {
    [-0.085, 0.085].forEach((ax) => {
      const side = ax < 0 ? -1 : 1;
      const beamPts = [
        new THREE.Vector3(ax * s, headY + 0.14 * s, headZ - 0.02 * s),
        new THREE.Vector3(ax * 2.1 * s, headY + 0.38 * s, headZ - 0.08 * s),
        new THREE.Vector3(ax * 2.6 * s, headY + 0.6 * s, headZ + 0.04 * s),
      ];
      const beam = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beamPts), 14, 0.02 * s, 8, false), ivoryMat);
      const tine1 = new THREE.Mesh(new THREE.ConeGeometry(0.017 * s, 0.2 * s, 7), ivoryMat);
      tine1.position.set(side * 0.19 * s, headY + 0.42 * s, headZ + 0.06 * s);
      tine1.rotation.x = 0.65;
      tine1.rotation.z = side * -0.25;
      const tine2 = new THREE.Mesh(new THREE.ConeGeometry(0.014 * s, 0.16 * s, 7), ivoryMat);
      tine2.position.set(side * 0.24 * s, headY + 0.56 * s, headZ - 0.02 * s);
      tine2.rotation.x = 0.4;
      g.add(beam, tine1, tine2);
    });
  }

  if (isGiraffe) {
    [-0.06, 0.06].forEach((ox) => {
      const oss = new THREE.Mesh(new THREE.CapsuleGeometry(0.018 * s, 0.14 * s, 6, 8), darkMat);
      oss.position.set(ox * s, headY + 0.18 * s, headZ - 0.04 * s);
      g.add(oss);
    });
  }

  // Smooth sinuous Elephant trunk + graceful curved tusks
  if (isElephant) {
    const trPts = [
      new THREE.Vector3(0, headY - 0.04 * s, headZ + 0.22 * s),
      new THREE.Vector3(0, headY - 0.32 * s, headZ + 0.39 * s),
      new THREE.Vector3(0, headY - 0.62 * s, headZ + 0.34 * s),
      new THREE.Vector3(0, headY - 0.72 * s, headZ + 0.26 * s),
    ];
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trPts), 22, 0.082 * s, 14, false), skinMat);
    trunk.castShadow = true;
    g.add(trunk);
    [-0.14, 0.14].forEach((tx) => {
      const side = tx < 0 ? -1 : 1;
      const tuskPts = [
        new THREE.Vector3(tx * s, headY - 0.12 * s, headZ + 0.2 * s),
        new THREE.Vector3(tx * 1.18 * s, headY - 0.22 * s, headZ + 0.38 * s),
        new THREE.Vector3(tx * 1.24 * s, headY - 0.14 * s, headZ + 0.56 * s),
      ];
      const tusk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tuskPts), 14, 0.03 * s, 10, false), ivoryMat);
      tusk.rotation.z = side * 0.04;
      g.add(tusk);
    });
  }

  // Sculpted ears
  [-headR * 0.85, headR * 0.85].forEach((ex) => {
    if (isElephant) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.3 * s, 16, 12), skinMat);
      ear.scale.set(0.18, 1.16, 0.94);
      ear.position.set(ex * 1.48 * s, headY + 0.02 * s, headZ - 0.08 * s);
      ear.rotation.y = ex < 0 ? -0.35 : 0.35;
      g.add(ear);
    } else {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 10, 8), skinMat);
      ear.scale.set(0.62, 1.42, 0.88);
      ear.position.set(ex * s, headY + 0.16 * s, headZ - 0.04 * s);
      ear.rotation.z = ex < 0 ? 0.34 : -0.34;
      g.add(ear);
    }
  });

  // Curved natural tail with tuft
  if (!isPony) {
    const tLen = isHippo ? 0.22 : isElephant ? 0.54 : 0.58;
    const tPts = [
      new THREE.Vector3(0, bodyY + 0.02 * s, -0.5 * s),
      new THREE.Vector3(0, bodyY - tLen * 0.42 * s, (-0.5 - tLen * 0.38) * s),
      new THREE.Vector3(0, bodyY - tLen * 0.82 * s, (-0.5 - tLen * 0.55) * s),
    ];
    const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), 14, (isHippo ? 0.036 : 0.032) * s, 10, false), skinMat);
    g.add(tail);
    if (isLion || isGiraffe || isElephant) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 10, 8), darkMat);
      tuft.scale.set(0.85, 1.25, 0.85);
      tuft.position.copy(tPts[2]);
      g.add(tuft);
    }
  }

  // Articulated 4 muscular legs with shoulder/thigh swells, knee joints & oval padded paws/hooves
  const legH = isGiraffe ? 0.9 : isHippo ? 0.38 : isElephant ? 0.72 : 0.58;
  const legR = isElephant ? 0.115 : isHippo ? 0.125 : isGiraffe ? 0.056 : 0.072;
  const legX = isHippo ? 0.26 : isElephant ? 0.24 : 0.18;
  const legZs = [0.3, -0.32];
  [-legX, legX].forEach((lx) => {
    legZs.forEach((lz) => {
      const upperSwell = new THREE.Mesh(new THREE.SphereGeometry(legR * 1.4 * s, 12, 10), skinMat);
      upperSwell.scale.set(0.86, 1.2, 1.15);
      upperSwell.position.set(lx * s, legH * 0.78 * s, lz * s);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(legR * 0.95 * s, legH * 0.45 * s, 8, 12), skinMat);
      upper.position.set(lx * s, legH * 0.62 * s, lz * s);
      upper.castShadow = true;
      const knee = new THREE.Mesh(new THREE.SphereGeometry(legR * 0.96 * s, 10, 8), skinMat);
      knee.position.set(lx * s, legH * 0.42 * s, (lz + 0.02) * s);
      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(legR * 0.78 * s, legH * 0.4 * s, 8, 12), skinMat);
      lower.position.set(lx * s, legH * 0.22 * s, lz * s);
      lower.castShadow = true;
      addOvalFoot(lx * s, 0.048 * s, lz * s + 0.028 * s, legR * 1.08 * s, 0.052 * s, legR * 1.28 * s, hoofMat);
      g.add(upperSwell, upper, knee, lower);
    });
  });

  return g;
}

/** Build photorealistic sculpted human explorer avatar (zero BoxGeometry, fabric weave PBR, detailed face, crossbody camera, contoured backpack & wide-brim Safari hat) */
export function buildExplorerAvatar(jacketHex = '#2c5e4f'): THREE.Group {
  const rig = buildSculptedHuman({
    skinHex: '#e6b89a',
    hairHex: '#1f1916',
    topHex: jacketHex,
    pantHex: '#4b4135',
    shirtUnderHex: '#efe7d6',
    shoeHex: '#3b2619',
    irisHex: '#3e2d20',
    isShortHair: true,
  });
  const g = rig.group;
  const beltMat = new THREE.MeshStandardMaterial({color: '#3f2818', roughness: 0.5});
  const brassMat = new THREE.MeshStandardMaterial({color: '#eab308', metalness: 0.84, roughness: 0.26});
  const packMat = new THREE.MeshStandardMaterial({map: createFabricWeaveTex('#8b4e24', 0.11), roughness: 0.74});
  const packFlapMat = new THREE.MeshStandardMaterial({color: '#6e3a18', roughness: 0.72});
  const hatMat = new THREE.MeshStandardMaterial({map: createNonLaTexture(), roughness: 0.76});
  const darkMetal = new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.78, roughness: 0.28});

  // Safari vest breast pockets + brass compass badge pin
  [-0.105, 0.105].forEach((px) => {
    const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.042, 8, 10), packFlapMat);
    pocket.scale.set(1.22, 0.92, 0.36);
    pocket.position.set(px, 1.23, 0.184);
    g.add(pocket);
  });
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 14), brassMat);
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0.115, 1.32, 0.194);
  g.add(pin);

  // Crossbody DSLR explorer camera slung comfortably at right hip!
  const camStrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 1.44, -0.02),
    new THREE.Vector3(0.04, 1.26, 0.19),
    new THREE.Vector3(0.24, 1.0, 0.08),
  ]);
  const camStrap = new THREE.Mesh(new THREE.TubeGeometry(camStrapCurve, 14, 0.013, 8, false), new THREE.MeshStandardMaterial({color: '#dc2626', roughness: 0.65}));
  const hipCam = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.06, 8, 10), darkMetal);
  hipCam.rotation.z = Math.PI / 2;
  hipCam.position.set(0.25, 0.98, 0.09);
  const hipLens = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.055, 12), new THREE.MeshStandardMaterial({color: '#0ea5e9', metalness: 0.85, roughness: 0.12}));
  hipLens.rotation.x = Math.PI / 2;
  hipLens.position.set(0.25, 0.98, 0.14);
  g.add(camStrap, hipCam, hipLens);

  // Contoured rounded leather & canvas backpack with stitched straps, brass clasp, bedroll & canteen bottle
  const packBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.168, 0.21, 12, 18), packMat);
  packBody.scale.set(1.08, 1.0, 0.62);
  packBody.position.set(0, 1.21, -0.24);
  packBody.castShadow = true;
  const packFlap = new THREE.Mesh(new THREE.SphereGeometry(0.162, 16, 12), packFlapMat);
  packFlap.scale.set(1.12, 0.56, 0.72);
  packFlap.position.set(0, 1.37, -0.24);
  const packBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 16), brassMat);
  packBuckle.position.set(0, 1.26, -0.345);
  const bedroll = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.28, 10, 14), hatMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 1.02, -0.32);
  const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.12, 8, 12), new THREE.MeshStandardMaterial({color: '#0284c7', roughness: 0.28, metalness: 0.2}));
  bottle.position.set(0.19, 1.14, -0.24);
  [-0.145, 0.145].forEach((sx) => {
    const strapPts = [
      new THREE.Vector3(sx, 1.38, -0.18),
      new THREE.Vector3(sx, 1.43, 0.02),
      new THREE.Vector3(sx, 1.22, 0.18),
      new THREE.Vector3(sx, 1.04, 0.12),
    ];
    const strap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strapPts), 14, 0.022, 8, false), beltMat);
    g.add(strap);
  });

  // Classic wide-brim woven Safari Sun Hat mounted cleanly on sculpted head group
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.028, 30), hatMat);
  brim.scale.set(0.95, 1, 1.08);
  brim.position.set(0, 0.15, 0);
  brim.castShadow = true;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.195, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hatMat);
  crown.scale.set(0.95, 0.85, 1.04);
  crown.position.set(0, 0.15, 0);
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 26), beltMat);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.scale.set(0.96, 1.04, 1);
  hatBand.position.set(0, 0.17, 0);
  rig.head.add(brim, crown, hatBand);

  g.add(packBody, packFlap, packBuckle, bedroll, bottle);
  return g;
}

/** Build interactive Indochine History Museum (Bảo tàng Lịch sử TP.HCM) landmark inside the game world */
export function buildMuseumBuilding(plaster: PBRSet, tiles: PBRSet): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#e6c97a',
    map: plaster.map,
    bumpMap: plaster.bumpMap,
    bumpScale: 0.08,
    roughness: 0.85,
  });
  const tileMat = new THREE.MeshStandardMaterial({
    color: '#a84528',
    map: tiles.map,
    bumpMap: tiles.bumpMap,
    bumpScale: 0.12,
    roughness: 0.72,
  });
  const stoneMat = new THREE.MeshStandardMaterial({color: '#d6d0c4', roughness: 0.82});

  const base = new THREE.Mesh(new THREE.BoxGeometry(16, 1.0, 12), stoneMat);
  base.position.y = 0.5;
  base.receiveShadow = true;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(14, 6.8, 10), wallMat);
  hall.position.y = 4.4;
  hall.castShadow = true;
  hall.receiveShadow = true;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, 9.2, 8), wallMat);
  tower.position.set(0, 5.6, 0.4);
  tower.castShadow = true;
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 3.4, 8), tileMat);
  towerRoof.position.set(0, 11.8, 0.4);
  towerRoof.castShadow = true;
  const mainRoof = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.2, 11.6), tileMat);
  mainRoof.position.y = 8.4;
  g.add(base, hall, tower, towerRoof, mainRoof);

  [-4.2, -1.4, 1.4, 4.2].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.8, 10), stoneMat);
    col.position.set(px, 3.9, 5.3);
    g.add(col);
  });
  return g;
}

/** Build physical in-world Food & Sugarcane Juice Kiosk stall */
export function buildFoodKiosk(tiles: PBRSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({color: '#6b4226', roughness: 0.78});
  const counterMat = new THREE.MeshStandardMaterial({color: '#e5e0d4', roughness: 0.55});
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#15803d',
    map: tiles.map,
    bumpMap: tiles.bumpMap,
    bumpScale: 0.08,
    roughness: 0.65,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 1.5,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.5, 4.0), woodMat);
  base.position.y = 0.75;
  base.castShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, 4.4), counterMat);
  top.position.y = 1.62;
  [-2.9, 2.9].forEach((px) => {
    [-1.6, 1.6].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.0, 8), woodMat);
      post.position.set(px, 3.0, pz);
      g.add(post);
    });
  });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.0, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.4;
  roof.castShadow = true;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 0.18), glowMat);
  sign.position.set(0, 4.05, 2.08);
  g.add(base, top, roof, sign);
  return g;
}

