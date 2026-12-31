import React, {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {ArrowLeft, ArrowRight, Heart, Play, RotateCcw, Trophy} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {
  detectSoftwareWebGL,
  makeProceduralCanvasTexture,
  scheduleNextThreeFrame,
} from '../../utils/threeHelpers';

const BEST_SCORE_KEY = 'mochichill_mobile_boba_rush_best';
const LANE_XS = [-3.0, 0, 3.0] as const;

type GamePhase = 'start' | 'playing' | 'gameover';
type EntityKind = 'boba' | 'pothole' | 'cart' | 'car';

interface StreetEntity {
  kind: EntityKind;
  lane: number;
  z: number;
  active: boolean;
  hit: boolean;
  group: THREE.Group;
  bobSeed: number;
}

function readBestScore(): number {
  try {
    return Math.max(0, Number(localStorage.getItem(BEST_SCORE_KEY) || 0) || 0);
  } catch {
    return 0;
  }
}

function writeBestScore(val: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(val));
  } catch {
    // ignore storage errors
  }
}

function buildDeliveryScooter(): {
  root: THREE.Group;
  frontWheel: THREE.Mesh;
  rearWheel: THREE.Mesh;
} {
  const root = new THREE.Group();

  const redBodyMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.25,
    metalness: 0.15,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    roughness: 0.35,
    metalness: 0.05,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.85});
  const darkSeatMat = new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.7});
  const jacketMat = new THREE.MeshStandardMaterial({color: 0x059669, roughness: 0.55});
  const helmetMat = new THREE.MeshStandardMaterial({color: 0x10b981, roughness: 0.25, metalness: 0.1});
  const skinMat = new THREE.MeshStandardMaterial({color: 0xfcd5b5, roughness: 0.6});
  const bobaBoxMat = new THREE.MeshStandardMaterial({color: 0xf59e0b, roughness: 0.38});

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
  wheelGeo.rotateZ(Math.PI / 2);

  const frontWheel = new THREE.Mesh(wheelGeo, tireMat);
  frontWheel.position.set(0, 0.32, -0.82);
  root.add(frontWheel);

  const rearWheel = new THREE.Mesh(wheelGeo, tireMat);
  rearWheel.position.set(0, 0.32, 0.72);
  root.add(rearWheel);

  const rimGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.24, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const fRim = new THREE.Mesh(rimGeo, chromeMat);
  frontWheel.add(fRim);
  const rRim = new THREE.Mesh(rimGeo, chromeMat);
  rearWheel.add(rRim);

  // Chassis + step-through deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 1.3), creamMat);
  deck.position.set(0, 0.4, 0.05);
  root.add(deck);

  const rearCowling = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.46, 0.85), redBodyMat);
  rearCowling.position.set(0, 0.62, 0.52);
  root.add(rearCowling);

  const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.24), redBodyMat);
  frontShield.position.set(0, 0.82, -0.62);
  frontShield.rotation.x = 0.18;
  root.add(frontShield);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.82, 10), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.24, -0.68);
  root.add(handlebar);

  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.4,
      roughness: 0.1,
    }),
  );
  headlight.position.set(0, 1.12, -0.78);
  root.add(headlight);

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.1, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.2,
    }),
  );
  taillight.position.set(0, 0.72, 0.96);
  root.add(taillight);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.68), darkSeatMat);
  seat.position.set(0, 0.88, 0.3);
  root.add(seat);

  // Delivery thermal box on rear rack
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.62), bobaBoxMat);
  box.position.set(0, 1.18, 0.78);
  root.add(box);
  const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.66), creamMat);
  boxLid.position.set(0, 1.48, 0.78);
  root.add(boxLid);

  // Rider torso, arms, head + shipper helmet
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.32), jacketMat);
  torso.position.set(0, 1.28, 0.08);
  torso.rotation.x = -0.22;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
  head.position.set(0, 1.72, -0.02);
  root.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    helmetMat,
  );
  helmet.position.set(0, 1.75, -0.02);
  root.add(helmet);

  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.16), darkSeatMat);
  brim.position.set(0, 1.72, -0.24);
  root.add(brim);

  return {root, frontWheel, rearWheel};
}

function buildBobaCup(): THREE.Group {
  const g = new THREE.Group();
  const cupMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const teaMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  const pearlMat = new THREE.MeshStandardMaterial({color: 0x1c1917, roughness: 0.4});
  const lidMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.2});
  const strawMat = new THREE.MeshStandardMaterial({color: 0x10b981, roughness: 0.3});
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.26, 0.86, 16), cupMat);
  outer.position.y = 0.65;
  g.add(outer);

  const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.66, 14), teaMat);
  tea.position.y = 0.58;
  g.add(tea);

  const pearls = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.23, 0.2, 12), pearlMat);
  pearls.position.y = 0.33;
  g.add(pearls);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    lidMat,
  );
  dome.position.y = 1.07;
  g.add(dome);

  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.68, 8), strawMat);
  straw.position.set(0.07, 1.38, 0);
  straw.rotation.z = -0.14;
  g.add(straw);

  const aura = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 8, 24), ringMat);
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.1;
  g.add(aura);

  return g;
}

function buildPothole(): THREE.Group {
  const g = new THREE.Group();
  const rimMat = new THREE.MeshStandardMaterial({color: 0x64748b, roughness: 0.92});
  const pitMat = new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.95});
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
    metalness: 0.45,
  });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.12, 0.08, 16), rimMat);
  rim.position.y = 0.04;
  g.add(rim);

  const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.72, 0.09, 16), pitMat);
  pit.position.y = 0.045;
  g.add(pit);

  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.54, 14), puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(0.08, 0.095, -0.05);
  g.add(puddle);

  // Warning cones/chunks beside crater
  const chunkMat = new THREE.MeshStandardMaterial({color: 0xf97316, roughness: 0.5});
  const chunkA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16), chunkMat);
  chunkA.position.set(-0.82, 0.14, 0.25);
  g.add(chunkA);
  const chunkB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14), rimMat);
  chunkB.position.set(0.76, 0.12, -0.3);
  g.add(chunkB);

  return g;
}

function buildVendorCart(): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({color: 0xcbd5e1, roughness: 0.28, metalness: 0.75});
  const woodMat = new THREE.MeshStandardMaterial({color: 0xb45309, roughness: 0.65});
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    transparent: true,
    opacity: 0.58,
  });
  const canopyRed = new THREE.MeshStandardMaterial({color: 0xef4444, roughness: 0.55});
  const canopyYellow = new THREE.MeshStandardMaterial({color: 0xfacc15, roughness: 0.55});
  const wheelMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.85});

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.82, 1.1), woodMat);
  base.position.y = 0.68;
  g.add(base);

  const glassCase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, 0.94), glassMat);
  glassCase.position.y = 1.4;
  g.add(glassCase);

  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 1.04), steelMat);
  frameTop.position.y = 1.74;
  g.add(frameTop);

  // Two large vendor wheels
  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14);
  wGeo.rotateZ(Math.PI / 2);
  const wl = new THREE.Mesh(wGeo, wheelMat);
  wl.position.set(-0.92, 0.32, 0);
  g.add(wl);
  const wr = new THREE.Mesh(wGeo, wheelMat);
  wr.position.set(0.92, 0.32, 0);
  g.add(wr);

  // Colorful striped umbrella canopy above cart
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 8), steelMat);
  pole.position.y = 2.3;
  g.add(pole);

  const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.38, 0.52, 8), canopyRed);
  umbrella.position.y = 2.86;
  g.add(umbrella);

  const trim = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.1, 8), canopyYellow);
  trim.position.y = 2.58;
  g.add(trim);

  return g;
}

function buildSaigonCar(paletteIdx: number): THREE.Group {
  const colors = [0x2563eb, 0xf8fafc, 0x10b981, 0xf59e0b];
  const paintMat = new THREE.MeshStandardMaterial({
    color: colors[paletteIdx % colors.length],
    roughness: 0.25,
    metalness: 0.35,
  });
  const cabinGlass = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.15,
    metalness: 0.4,
  });
  const wheelMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.85});
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 1.4,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.2,
  });

  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 3.65), paintMat);
  body.position.y = 0.66;
  g.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 1.95), cabinGlass);
  cabin.position.set(0, 1.3, 0.15);
  g.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 1.75), paintMat);
  roof.position.set(0, 1.62, 0.15);
  g.add(roof);

  const wGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14);
  wGeo.rotateZ(Math.PI / 2);
  const wheelOffsets: Array<[number, number]> = [
    [-0.96, -1.1],
    [0.96, -1.1],
    [-0.96, 1.1],
    [0.96, 1.1],
  ];
  for (const [wx, wz] of wheelOffsets) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(wx, 0.36, wz);
    g.add(w);
  }

  // Headlights facing player (front of oncoming car is +Z)
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), lightMat);
  hlL.position.set(-0.62, 0.68, 1.84);
  g.add(hlL);
  const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), lightMat);
  hlR.position.set(0.62, 0.68, 1.84);
  g.add(hlR);

  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tailMat);
  tlL.position.set(-0.62, 0.7, -1.84);
  g.add(tlL);
  const tlR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tailMat);
  tlR.position.set(0.62, 0.7, -1.84);
  g.add(tlR);

  return g;
}

export const BobaRush3DGame: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('start');
  const [score, setScore] = useState(0);
  const [cupsCollected, setCupsCollected] = useState(0);
  const [lives, setLives] = useState(3);
  const [speedKmh, setSpeedKmh] = useState(34);
  const [bestScore, setBestScore] = useState<number>(readBestScore);
  const [hitBanner, setHitBanner] = useState<string | null>(null);

  const gameRef = useRef<{
    phase: GamePhase;
    lane: number;
    playerX: number;
    score: number;
    cups: number;
    lives: number;
    speed: number;
    elapsed: number;
    invulnSec: number;
    shakeSec: number;
    spawnTimer: number;
    entities: StreetEntity[];
    resetRun: () => void;
    steer: (deltaLane: -1 | 1) => void;
  }>({
    phase: 'start',
    lane: 1,
    playerX: 0,
    score: 0,
    cups: 0,
    lives: 3,
    speed: 22,
    elapsed: 0,
    invulnSec: 0,
    shakeSec: 0,
    spawnTimer: 0.4,
    entities: [],
    resetRun: () => {},
    steer: () => {},
  });

  const startGame = useCallback(() => {
    soundEngine.playDuelBell(false);
    gameRef.current.resetRun();
    gameRef.current.phase = 'playing';
    setPhase('playing');
    setScore(0);
    setCupsCollected(0);
    setLives(3);
    setSpeedKmh(34);
    setHitBanner(null);
  }, []);

  const steerLeft = useCallback(() => {
    gameRef.current.steer(-1);
  }, []);

  const steerRight = useCallback(() => {
    gameRef.current.steer(1);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth || 640);
    const height = Math.max(360, container.clientHeight || 480);

    const probeCanvas = document.createElement('canvas');
    const probeGl = (probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl')) as WebGLRenderingContext | null;
    const isSoftwareGl = detectSoftwareWebGL(probeGl);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'default' : 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbae6fd);
    scene.fog = new THREE.Fog(0xbae6fd, 34, 118);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.2, 160);
    camera.position.set(0, 4.3, 6.9);
    camera.lookAt(0, 1.3, -14);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x78716c, 0.88);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff7ed, 1.45);
    sun.position.set(16, 28, 12);
    scene.add(sun);

    // Procedural Saigon street asphalt texture
    const roadTex = makeProceduralCanvasTexture(
      512,
      (ctx, s) => {
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 900; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.22)' : 'rgba(226,232,240,0.08)';
          ctx.fillRect(Math.random() * s, Math.random() * s, 3, 3);
        }
        // White side edge lines
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(14, 0, 12, s);
        ctx.fillRect(s - 26, 0, 12, s);
        // Dashed lane dividers for 3 lanes
        ctx.fillStyle = '#fde047';
        const col1 = Math.floor(s / 3);
        const col2 = Math.floor((s * 2) / 3);
        for (let y = 16; y < s; y += 96) {
          ctx.fillRect(col1 - 5, y, 10, 52);
          ctx.fillRect(col2 - 5, y, 10, 52);
        }
      },
      {repeat: [1, 14]},
    );

    const sidewalkTex = makeProceduralCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        for (let x = 0; x <= s; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, s);
          ctx.stroke();
        }
        for (let y = 0; y <= s; y += 64) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(s, y);
          ctx.stroke();
        }
      },
      {repeat: [2, 24]},
    );

    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 150),
      new THREE.MeshStandardMaterial({map: roadTex, roughness: 0.86}),
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, -58);
    scene.add(roadMesh);

    const sideMat = new THREE.MeshStandardMaterial({map: sidewalkTex, roughness: 0.85});
    const leftWalk = new THREE.Mesh(new THREE.PlaneGeometry(10, 150), sideMat);
    leftWalk.rotation.x = -Math.PI / 2;
    leftWalk.position.set(-10.3, 0.04, -58);
    scene.add(leftWalk);

    const rightWalk = new THREE.Mesh(new THREE.PlaneGeometry(10, 150), sideMat);
    rightWalk.rotation.x = -Math.PI / 2;
    rightWalk.position.set(10.3, 0.04, -58);
    scene.add(rightWalk);

    // Repeating Vietnamese street scenery chunks (shopfronts, trees, power poles)
    const sceneryChunks: THREE.Group[] = [];
    const shopSignTexts = ['TRÀ SỮA', 'BÁNH MÌ', 'CÀ PHÊ', 'PHỞ BÒ', 'SINH TỐ', 'CƠM TẤM'];
    const shopColors = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xdcfce7, 0xffedd5, 0xf3e8ff];
    const signBgColors = ['#e11d48', '#0284c7', '#d97706', '#059669', '#7c3aed', '#dc2626'];
    const signTextures = shopSignTexts.map((txt, idx) =>
      makeProceduralCanvasTexture(256, (ctx, s) => {
        ctx.fillStyle = signBgColors[idx % signBgColors.length];
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 10;
        ctx.strokeRect(8, 8, s - 16, s - 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 42px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, s / 2, s / 2);
      }),
    );

    const trunkMat = new THREE.MeshStandardMaterial({color: 0x78350f, roughness: 0.9});
    const foliageMat = new THREE.MeshStandardMaterial({color: 0x16a34a, roughness: 0.78});
    const poleMat = new THREE.MeshStandardMaterial({color: 0x475569, roughness: 0.8});
    const awningMat = new THREE.MeshStandardMaterial({color: 0xef4444, roughness: 0.55});

    const CHUNK_LEN = 18;
    const CHUNK_COUNT = 8;
    for (let i = 0; i < CHUNK_COUNT; i++) {
      const chunk = new THREE.Group();
      chunk.position.z = 8 - i * CHUNK_LEN;

      for (const side of [-1, 1] as const) {
        const idx = (i * 2 + (side > 0 ? 1 : 0)) % shopColors.length;
        // Shop house
        const house = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 6.2 + (idx % 3) * 1.4, 11.5),
          new THREE.MeshStandardMaterial({color: shopColors[idx], roughness: 0.78}),
        );
        house.position.set(side * 10.6, 3.1, -4);
        chunk.add(house);

        // Awning + bright Vietnamese shop sign facing street
        const awning = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 8.8), awningMat);
        awning.position.set(side * 7.2, 2.75, -4);
        awning.rotation.z = side * -0.25;
        chunk.add(awning);

        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 1.35, 4.6),
          new THREE.MeshStandardMaterial({map: signTextures[idx], roughness: 0.4}),
        );
        sign.position.set(side * 7.72, 3.7, -4);
        chunk.add(sign);

        // Roadside tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.7, 8), trunkMat);
        trunk.position.set(side * 6.3, 1.35, 3.4);
        chunk.add(trunk);
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55), foliageMat);
        crown.position.set(side * 6.3, 3.4, 3.4);
        chunk.add(crown);

        // Power pole
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 5.4, 8), poleMat);
        pole.position.set(side * 5.8, 2.7, -11);
        chunk.add(pole);
      }

      scene.add(chunk);
      sceneryChunks.push(chunk);
    }

    // Player Scooter
    const scooter = buildDeliveryScooter();
    scene.add(scooter.root);

    // Pre-build pooled entity groups so zero allocation happens mid-run
    const entityPool: StreetEntity[] = [];
    for (let i = 0; i < 10; i++) {
      const g = buildBobaCup();
      g.visible = false;
      scene.add(g);
      entityPool.push({kind: 'boba', lane: 1, z: -120, active: false, hit: false, group: g, bobSeed: i});
    }
    for (let i = 0; i < 5; i++) {
      const g = buildPothole();
      g.visible = false;
      scene.add(g);
      entityPool.push({kind: 'pothole', lane: 1, z: -120, active: false, hit: false, group: g, bobSeed: i});
    }
    for (let i = 0; i < 4; i++) {
      const g = buildVendorCart();
      g.visible = false;
      scene.add(g);
      entityPool.push({kind: 'cart', lane: 1, z: -120, active: false, hit: false, group: g, bobSeed: i});
    }
    for (let i = 0; i < 5; i++) {
      const g = buildSaigonCar(i);
      g.visible = false;
      scene.add(g);
      entityPool.push({kind: 'car', lane: 1, z: -120, active: false, hit: false, group: g, bobSeed: i});
    }

    const gState = gameRef.current;
    gState.entities = entityPool;

    const spawnPattern = () => {
      // Choose lanes cleanly so there is always at least 1 safe lane!
      const lanes = [0, 1, 2];
      const safeLane = lanes[Math.floor(Math.random() * lanes.length)];
      const obstacleTypes: EntityKind[] = ['pothole', 'cart', 'car'];

      // Place a boba cup in safeLane most of the time
      if (Math.random() < 0.78) {
        const boba = entityPool.find((e) => !e.active && e.kind === 'boba');
        if (boba) {
          boba.active = true;
          boba.hit = false;
          boba.lane = safeLane;
          boba.z = -104;
          boba.group.position.set(LANE_XS[safeLane], 0, boba.z);
          boba.group.visible = true;
        }
      }

      // Place 1 or 2 obstacles on the other lanes
      const otherLanes = lanes.filter((l) => l !== safeLane);
      const numObstacles = gState.speed > 32 && Math.random() < 0.55 ? 2 : 1;
      for (let i = 0; i < numObstacles; i++) {
        const targetLane =
          numObstacles === 2 ? otherLanes[i] : otherLanes[Math.floor(Math.random() * otherLanes.length)];
        const kind = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
        const obs = entityPool.find((e) => !e.active && e.kind === kind);
        if (obs) {
          obs.active = true;
          obs.hit = false;
          obs.lane = targetLane;
          obs.z = -104 - (i === 1 ? Math.random() * 3.5 : 0);
          obs.group.position.set(LANE_XS[targetLane], 0, obs.z);
          obs.group.visible = true;
        }
      }
    };

    gState.resetRun = () => {
      gState.lane = 1;
      gState.playerX = 0;
      gState.score = 0;
      gState.cups = 0;
      gState.lives = 3;
      gState.speed = 22;
      gState.elapsed = 0;
      gState.invulnSec = 0;
      gState.shakeSec = 0;
      gState.spawnTimer = 0.25;
      for (const e of entityPool) {
        e.active = false;
        e.hit = false;
        e.group.visible = false;
      }
      scooter.root.visible = true;
      scooter.root.position.set(0, 0, 0);
      scooter.root.rotation.set(0, 0, 0);
    };

    gState.steer = (deltaLane: -1 | 1) => {
      if (gState.phase !== 'playing') return;
      const next = Math.max(0, Math.min(2, gState.lane + deltaLane));
      if (next !== gState.lane) {
        gState.lane = next;
        soundEngine.playUiTap(deltaLane < 0 ? 0.96 : 1.08);
      }
    };

    // Keyboard & swipe controls
    const onKeyDown = (e: KeyboardEvent) => {
      if (gState.phase !== 'playing') {
        if ((e.key === ' ' || e.key === 'Enter') && gState.phase === 'start') {
          e.preventDefault();
          startGame();
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        gState.steer(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        gState.steer(1);
      }
    };

    let touchStartX: number | null = null;
    const onPointerDown = (e: PointerEvent) => {
      if (gState.phase !== 'playing') return;
      touchStartX = e.clientX;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (gState.phase !== 'playing' || touchStartX === null) return;
      const dx = e.clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 24) {
        gState.steer(dx < 0 ? -1 : 1);
      } else {
        const rect = renderer.domElement.getBoundingClientRect();
        const rel = e.clientX - rect.left;
        gState.steer(rel < rect.width * 0.5 ? -1 : 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = Math.max(320, container.clientWidth || 640);
      const h = Math.max(360, container.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let lastMs = performance.now();
    let hudTimer = 0;
    let frameHandle: {rafId: number | null; timerId: number | null} = {rafId: null, timerId: null};

    const tick = (nowMs: number) => {
      if (disposed) return;
      const rawDt = (nowMs - lastMs) / 1000;
      lastMs = nowMs;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (gState.phase === 'playing') {
        gState.elapsed += dt;
        // Speed climbs smoothly over time from 22 to 54 units/sec
        gState.speed = Math.min(54, 22 + gState.elapsed * 0.65);

        if (gState.invulnSec > 0) gState.invulnSec = Math.max(0, gState.invulnSec - dt);
        if (gState.shakeSec > 0) gState.shakeSec = Math.max(0, gState.shakeSec - dt);

        // Steer player smoothly into lane
        const targetX = LANE_XS[gState.lane];
        const prevX = gState.playerX;
        gState.playerX += (targetX - gState.playerX) * Math.min(1, dt * 13);
        const lateralVel = (gState.playerX - prevX) / dt;
        scooter.root.position.x = gState.playerX;
        scooter.root.position.y = Math.abs(Math.sin(gState.elapsed * 14)) * 0.04;
        scooter.root.rotation.z = THREE.MathUtils.clamp(-lateralVel * 0.032, -0.28, 0.28);
        scooter.root.rotation.y = THREE.MathUtils.clamp(-lateralVel * 0.015, -0.15, 0.15);
        scooter.frontWheel.rotation.x -= gState.speed * dt * 2.1;
        scooter.rearWheel.rotation.x -= gState.speed * dt * 2.1;

        // Blink scooter during brief invulnerability
        scooter.root.visible =
          gState.invulnSec <= 0 || Math.floor(gState.invulnSec * 14) % 2 === 0;

        // Scroll textures + scenery chunks
        roadTex.offset.y -= gState.speed * dt * 0.095;
        sidewalkTex.offset.y -= gState.speed * dt * 0.16;
        for (const chunk of sceneryChunks) {
          chunk.position.z += gState.speed * dt;
          if (chunk.position.z > 24) {
            chunk.position.z -= CHUNK_LEN * CHUNK_COUNT;
          }
        }

        // Spawn waves
        gState.spawnTimer -= dt;
        if (gState.spawnTimer <= 0) {
          spawnPattern();
          const interval = THREE.MathUtils.clamp(1.22 - (gState.speed - 22) * 0.019, 0.52, 1.25);
          gState.spawnTimer = interval;
        }

        // Update entities & check collisions
        for (const ent of entityPool) {
          if (!ent.active) continue;
          const relSpeed = ent.kind === 'car' ? gState.speed * 1.28 : gState.speed;
          ent.z += relSpeed * dt;
          ent.group.position.z = ent.z;

          if (ent.kind === 'boba') {
            ent.group.rotation.y += dt * 2.6;
            ent.group.position.y = Math.sin(gState.elapsed * 5 + ent.bobSeed) * 0.14;
          }

          if (!ent.hit && Math.abs(ent.z) < (ent.kind === 'car' ? 1.95 : 1.05)) {
            const dx = Math.abs(ent.group.position.x - gState.playerX);
            if (dx < 1.1) {
              ent.hit = true;
              if (ent.kind === 'boba') {
                ent.active = false;
                ent.group.visible = false;
                gState.score += 10;
                gState.cups += 1;
                soundEngine.playPop(Math.min(7, (gState.cups % 6) + 2));
                setScore(gState.score);
                setCupsCollected(gState.cups);
                if (gState.score > readBestScore()) {
                  writeBestScore(gState.score);
                  setBestScore(gState.score);
                }
              } else if (gState.invulnSec <= 0) {
                gState.lives -= 1;
                gState.invulnSec = 1.25;
                gState.shakeSec = 0.36;
                setLives(gState.lives);
                const obsLabel =
                  ent.kind === 'pothole'
                    ? 'Sụp ổ gà! -1 mạng'
                    : ent.kind === 'cart'
                      ? 'Va xe đẩy hàng rong! -1 mạng'
                      : 'Va chạm xe hơi! -1 mạng';
                setHitBanner(obsLabel);
                soundEngine.playUiTap(0.55);
                if (gState.lives <= 0) {
                  gState.phase = 'gameover';
                  if (gState.score > readBestScore()) {
                    writeBestScore(gState.score);
                    setBestScore(gState.score);
                  }
                  setPhase('gameover');
                }
              }
            }
          }

          if (ent.z > 10) {
            ent.active = false;
            ent.group.visible = false;
          }
        }

        hudTimer += dt;
        if (hudTimer >= 0.25) {
          hudTimer = 0;
          setSpeedKmh(Math.round(gState.speed * 1.55));
          if (gState.invulnSec <= 0.1) setHitBanner(null);
        }
      } else {
        // Gentle idle showcase swirl on start / gameover
        roadTex.offset.y -= 6 * dt * 0.095;
        scooter.frontWheel.rotation.x -= 6 * dt * 2.1;
        scooter.rearWheel.rotation.x -= 6 * dt * 2.1;
      }

      // Camera subtle sway + impact shake
      const shakeX = gState.shakeSec > 0 ? (Math.random() - 0.5) * 0.35 : 0;
      const shakeY = gState.shakeSec > 0 ? (Math.random() - 0.5) * 0.25 : 0;
      camera.position.set(gState.playerX * 0.42 + shakeX, 4.25 + shakeY, 6.85);
      camera.lookAt(gState.playerX * 0.22, 1.2, -14);

      renderer.render(scene, camera);
      frameHandle = scheduleNextThreeFrame(isSoftwareGl, tick);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    frameHandle = scheduleNextThreeFrame(isSoftwareGl, tick);

    return () => {
      disposed = true;
      if (frameHandle.rafId !== null) cancelAnimationFrame(frameHandle.rafId);
      if (frameHandle.timerId !== null) clearTimeout(frameHandle.timerId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      roadTex.dispose();
      sidewalkTex.dispose();
      signTextures.forEach((t) => t.dispose());
      envTarget.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [startGame]);

  return (
    <div className="w-full max-w-3xl space-y-3 select-none">
      {/* HUD Điểm, Mạng & Kỷ lục */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-[10px] font-bold text-[var(--text-muted)]">Điểm</p>
            <p className="text-lg font-black text-amber-600 dark:text-amber-400 tabular-nums leading-none">
              {score}đ
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-[var(--text-muted)]">Số mạng</p>
            <div className="flex items-center gap-1 pt-0.5">
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 transition-transform ${
                    i < lives
                      ? 'text-rose-500 fill-rose-500 scale-100'
                      : 'text-slate-300 dark:text-slate-700 scale-90'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] font-bold text-[var(--text-muted)]">Tốc độ</p>
            <p className="text-xs font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
              {speedKmh} km/h
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-[var(--text-muted)]">Điểm cao nhất</p>
            <p className="inline-flex items-center gap-1 text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
              <Trophy className="w-3.5 h-3.5" />
              {bestScore}đ
            </p>
          </div>
        </div>
      </div>

      {/* Khung 3D WebGL */}
      <div className="relative w-full h-[56vh] min-h-[380px] max-h-[540px] rounded-3xl overflow-hidden border-2 border-[var(--border-cartoon)] bg-sky-200 shadow-lg">
        <div ref={mountRef} className="w-full h-full touch-none" />

        {hitBanner && phase === 'playing' && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-rose-600 text-white px-4 py-1 text-xs font-extrabold shadow-lg">
            {hitBanner}
          </div>
        )}

        {/* Màn hình bắt đầu */}
        {phase === 'start' && (
          <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center p-5">
            <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] p-6 text-center space-y-4 shadow-2xl">
              <div className="text-4xl">🛵🧋</div>
              <div className="space-y-1">
                <h3 className="text-xl font-black font-display text-[var(--text-primary)]">
                  Shipper Trà Sữa Sài Gòn 3D
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Lái xe máy né <strong>ổ gà</strong>, <strong>xe đẩy hàng rong</strong> &amp;{' '}
                  <strong>xe hơi</strong>. Nhặt mỗi ly trà sữa được <strong>+10 điểm</strong>. Bạn có{' '}
                  <strong>3 mạng</strong> — tốc độ tăng dần theo thời gian!
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                Điều khiển: Phím <strong>A / D</strong> hoặc <strong>◀ / ▶</strong> · Vuốt trái/phải
              </div>
              {bestScore > 0 && (
                <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                  🏆 Điểm cao nhất đã lưu: {bestScore} điểm
                </p>
              )}
              <button
                type="button"
                onClick={startGame}
                className="cartoon-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-black cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Bắt đầu giao trà sữa</span>
              </button>
            </div>
          </div>
        )}

        {/* Màn hình thua */}
        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/75 flex items-center justify-center p-5">
            <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] p-6 text-center space-y-4 shadow-2xl">
              <div className="text-4xl">💥🛵</div>
              <div className="space-y-1">
                <h3 className="text-xl font-black font-display text-rose-600 dark:text-rose-400">
                  Hết Mạng Rồi!
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Bạn đã giao được <strong>{cupsCollected} ly trà sữa</strong> trên phố Sài Gòn.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3">
                  <p className="text-[10px] font-bold text-[var(--text-muted)]">Điểm lượt này</p>
                  <p className="text-xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                    {score}đ
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--bg-elevated)] border border-emerald-400/50 p-3">
                  <p className="text-[10px] font-bold text-[var(--text-muted)]">Điểm cao nhất</p>
                  <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {bestScore}đ
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={startGame}
                className="cartoon-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-black cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Chơi lại ngay</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Nút điều khiển làn đường cho điện thoại & chuột */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={steerLeft}
          disabled={phase !== 'playing'}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--accent-soft)] active:scale-95 border border-[var(--border-cartoon)] py-3 text-sm font-extrabold text-[var(--text-primary)] cursor-pointer disabled:opacity-45 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Làn Trái</span>
        </button>
        <button
          type="button"
          onClick={steerRight}
          disabled={phase !== 'playing'}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--accent-soft)] active:scale-95 border border-[var(--border-cartoon)] py-3 text-sm font-extrabold text-[var(--text-primary)] cursor-pointer disabled:opacity-45 transition"
        >
          <span>Làn Phải</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
