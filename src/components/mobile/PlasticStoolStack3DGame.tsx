import React, {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Play, RotateCcw, Trophy} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {
  detectSoftwareWebGL,
  makeProceduralCanvasTexture,
  scheduleNextThreeFrame,
} from '../../utils/threeHelpers';

const BEST_SCORE_KEY = 'mochichill_mobile_plastic_stool_best';
const STOOL_HEIGHT = 0.68;
const STOOL_NEST_STEP = 0.64;
const SUPPORT_HALF = 0.56;
const TABLE_TOP_Y = 0.72;
const TABLE_HALF_W = 1.08;
const SETTLE_REQUIRED_SEC = 2.0;

type GamePhase = 'start' | 'playing' | 'gameover';

interface StoolBody {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  theta: number; // tilt around Z axis
  omega: number;
  rx: number;
  ry: number;
  rxVel: number;
  ryVel: number;
  state: 'falling' | 'resting' | 'tumbling';
  settledSec: number;
  scored: boolean;
  mesh: THREE.Group;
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
    // ignore storage error
  }
}

function createPlasticStoolMesh(sharedMats: {
  red: THREE.MeshStandardMaterial;
  ribRed: THREE.MeshStandardMaterial;
  holeMat: THREE.MeshStandardMaterial;
}): THREE.Group {
  const g = new THREE.Group();

  // Molded rounded-square red plastic seat top
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 1.06), sharedMats.red);
  seat.position.y = STOOL_HEIGHT / 2 - 0.05;
  g.add(seat);

  // Thick underside lip skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.12), sharedMats.ribRed);
  skirt.position.y = STOOL_HEIGHT / 2 - 0.11;
  g.add(skirt);

  // Signature finger grip slot in the middle of the red sidewalk stool
  const hole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.11), sharedMats.holeMat);
  hole.position.y = STOOL_HEIGHT / 2 - 0.04;
  g.add(hole);

  // Four flared plastic legs + lower structural ring brace
  const legGeo = new THREE.CylinderGeometry(0.065, 0.052, STOOL_HEIGHT - 0.08, 8);
  const legOffsets: Array<[number, number, number, number]> = [
    [-0.42, -0.42, 0.12, -0.12],
    [0.42, -0.42, -0.12, -0.12],
    [-0.42, 0.42, 0.12, 0.12],
    [0.42, 0.42, -0.12, 0.12],
  ];
  for (const [lx, lz, rz, rx] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, sharedMats.red);
    leg.position.set(lx, -0.04, lz);
    leg.rotation.z = rz;
    leg.rotation.x = rx;
    g.add(leg);
  }

  // Molded inner brace ring
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.055, 0.84), sharedMats.ribRed);
  brace.position.y = -0.06;
  g.add(brace);

  return g;
}

export const PlasticStoolStack3DGame: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('start');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(readBestScore);
  const [settleProgress, setSettleProgress] = useState(0);
  const [stackedCount, setStackedCount] = useState(0);
  const [statusNotice, setStatusNotice] = useState<string>('Bấm chuột hoặc Space để thả ghế đỏ!');

  const engineRef = useRef<{
    phase: GamePhase;
    score: number;
    stools: StoolBody[];
    craneX: number;
    craneY: number;
    swingTime: number;
    dropCooldown: number;
    gameOverDelay: number;
    triggerDrop: () => void;
    resetGame: () => void;
  }>({
    phase: 'start',
    score: 0,
    stools: [],
    craneX: 0,
    craneY: TABLE_TOP_Y + 3.1,
    swingTime: 0,
    dropCooldown: 0,
    gameOverDelay: 0,
    triggerDrop: () => {},
    resetGame: () => {},
  });

  const startGame = useCallback(() => {
    soundEngine.playDuelBell(false);
    engineRef.current.resetGame();
    engineRef.current.phase = 'playing';
    setPhase('playing');
    setScore(0);
    setStackedCount(0);
    setSettleProgress(0);
    setStatusNotice('Canh chuẩn tâm & thả! Đứng yên 2 giây = +1 điểm');
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth || 640);
    const height = Math.max(360, container.clientHeight || 500);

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
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfef3c7);
    scene.fog = new THREE.Fog(0xfef3c7, 18, 45);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 80);
    camera.position.set(0, 3.2, 8.6);
    camera.lookAt(0, 2.0, 0);

    // Warm golden-hour Vietnamese street lighting
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x78716c, 0.92);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffedd5, 1.45);
    sun.position.set(7, 14, 9);
    scene.add(sun);

    // Sidewalk red brick tile texture
    const tileTex = makeProceduralCanvasTexture(
      256,
      (ctx, s) => {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(0, 0, s, s);
        const step = 64;
        for (let y = 0; y < s; y += step) {
          for (let x = 0; x < s; x += step) {
            ctx.fillStyle = (x + y) % 128 === 0 ? '#c2410c' : '#9a3412';
            ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
          }
        }
      },
      {repeat: [12, 12]},
    );

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({map: tileTex, roughness: 0.85}),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // Background Vietnamese sidewalk shop backdrop
    const wallMat = new THREE.MeshStandardMaterial({color: 0xfde68a, roughness: 0.8});
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 0.6), wallMat);
    backWall.position.set(0, 7, -5.2);
    scene.add(backWall);

    const bannerTex = makeProceduralCanvasTexture(512, (ctx, s) => {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, s - 20, s - 20);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('QUÁN VỈA HÈ', s / 2, s * 0.38);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('GHẾ NHỰA ĐỎ · TRÀ ĐÁ', s / 2, s * 0.68);
    });
    const shopBanner = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.85, 0.18),
      new THREE.MeshStandardMaterial({map: bannerTex, roughness: 0.4}),
    );
    shopBanner.position.set(0, 4.6, -4.82);
    scene.add(shopBanner);

    // Sidewalk low stainless/blue nhậu table platform (stacking pedestal)
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.32,
      metalness: 0.25,
    });
    const tableRimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.85,
    });
    const pedestal = new THREE.Group();
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(TABLE_HALF_W * 2, 0.12, 1.65), tableMat);
    tTop.position.y = TABLE_TOP_Y - 0.06;
    pedestal.add(tTop);
    const tRim = new THREE.Mesh(
      new THREE.BoxGeometry(TABLE_HALF_W * 2 + 0.06, 0.05, 1.7),
      tableRimMat,
    );
    tRim.position.y = TABLE_TOP_Y - 0.02;
    pedestal.add(tRim);
    const legGeo = new THREE.CylinderGeometry(0.05, 0.05, TABLE_TOP_Y - 0.08, 8);
    for (const [lx, lz] of [
      [-0.88, -0.65],
      [0.88, -0.65],
      [-0.88, 0.65],
      [0.88, 0.65],
    ]) {
      const l = new THREE.Mesh(legGeo, tableRimMat);
      l.position.set(lx, (TABLE_TOP_Y - 0.08) / 2, lz);
      pedestal.add(l);
    }
    scene.add(pedestal);

    const stoolMats = {
      red: new THREE.MeshStandardMaterial({color: 0xdc2626, roughness: 0.28, metalness: 0.06}),
      ribRed: new THREE.MeshStandardMaterial({color: 0xb91c1c, roughness: 0.35, metalness: 0.06}),
      holeMat: new THREE.MeshStandardMaterial({color: 0x450a0a, roughness: 0.85}),
    };

    // Swinging overhead hook + preview hanging red stool
    const craneGroup = new THREE.Group();
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8),
      new THREE.MeshStandardMaterial({color: 0x78350f, roughness: 0.85}),
    );
    rope.position.y = 1.92;
    craneGroup.add(rope);
    const hangingStool = createPlasticStoolMesh(stoolMats);
    craneGroup.add(hangingStool);
    scene.add(craneGroup);

    const eng = engineRef.current;
    let nextStoolId = 1;

    const clearStools = () => {
      for (const s of eng.stools) {
        scene.remove(s.mesh);
      }
      eng.stools = [];
    };

    eng.resetGame = () => {
      clearStools();
      nextStoolId = 1;
      eng.score = 0;
      eng.swingTime = 0;
      eng.dropCooldown = 0.25;
      eng.gameOverDelay = 0;
      eng.craneX = 0;
      eng.craneY = TABLE_TOP_Y + 3.0;
      craneGroup.visible = true;
    };

    eng.triggerDrop = () => {
      if (eng.phase !== 'playing' || eng.dropCooldown > 0) return;
      // Don't drop a new stool while an older stool is mid-air falling
      if (eng.stools.some((s) => s.state === 'falling')) return;

      const mesh = createPlasticStoolMesh(stoolMats);
      mesh.position.set(eng.craneX, eng.craneY, 0);
      scene.add(mesh);

      eng.stools.push({
        id: nextStoolId++,
        x: eng.craneX,
        y: eng.craneY,
        z: 0,
        vx: 0,
        vy: -1.4,
        vz: 0,
        theta: Math.sin(eng.swingTime * 2.2) * 0.04,
        omega: 0,
        rx: 0,
        ry: 0,
        rxVel: 0,
        ryVel: 0,
        state: 'falling',
        settledSec: 0,
        scored: false,
        mesh,
      });

      eng.dropCooldown = 0.35;
      soundEngine.playPop(3);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (eng.phase === 'start') startGame();
        else if (eng.phase === 'playing') eng.triggerDrop();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (eng.phase === 'playing') {
        e.preventDefault();
        eng.triggerDrop();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      const w = Math.max(320, container.clientWidth || 640);
      const h = Math.max(360, container.clientHeight || 500);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let lastMs = performance.now();
    let camY = 3.2;
    let hudTimer = 0;
    let frameHandle: {rafId: number | null; timerId: number | null} = {rafId: null, timerId: null};

    const stepPhysics = (dt: number) => {
      const substeps = 6;
      const subDt = dt / substeps;

      for (let step = 0; step < substeps; step++) {
        // Compute current highest resting stool to determine stack support
        for (let i = 0; i < eng.stools.length; i++) {
          const s = eng.stools[i];

          if (s.state === 'tumbling') {
            s.vy -= 18.5 * subDt;
            s.x += s.vx * subDt;
            s.y += s.vy * subDt;
            s.z += s.vz * subDt;
            s.theta += s.omega * subDt;
            s.rx += s.rxVel * subDt;
            s.ry += s.ryVel * subDt;

            // Check table deck grazing bounce
            if (
              s.y <= TABLE_TOP_Y + STOOL_HEIGHT * 0.42 &&
              s.y >= TABLE_TOP_Y - 0.1 &&
              Math.abs(s.x) < TABLE_HALF_W &&
              s.vy < 0
            ) {
              s.y = TABLE_TOP_Y + STOOL_HEIGHT * 0.42;
              s.vy = Math.abs(s.vy) * 0.25;
              s.vx += Math.sign(s.x || 1) * 1.1;
            }

            // Touching sidewalk ground triggers Game Over!
            if (s.y <= STOOL_HEIGHT * 0.42) {
              s.y = STOOL_HEIGHT * 0.42;
              s.vy = 0;
              s.vx *= 0.92;
              s.vz *= 0.92;
              s.omega *= 0.9;
              if (eng.gameOverDelay === 0) {
                eng.gameOverDelay = 0.55;
                soundEngine.playUiTap(0.5);
                setStatusNotice('Ôi! Ghế đỏ đã rơi xuống vỉa hè!');
              }
            }
            continue;
          }

          // Falling or resting: determine support body immediately underneath index i
          const sup = i > 0 ? eng.stools[i - 1] : null;
          if (sup && sup.state === 'tumbling') {
            // Support below collapsed! Upper stool must collapse too
            s.state = 'tumbling';
            s.vx += -Math.sin(sup.theta) * 2.5 + (Math.random() - 0.5) * 0.9;
            s.vz += (Math.random() - 0.5) * 1.2;
            s.omega += (Math.random() - 0.5) * 5.0;
            s.rxVel = (Math.random() - 0.5) * 4.0;
            s.ryVel = (Math.random() - 0.5) * 3.5;
            s.settledSec = 0;
            continue;
          }

          const supX = sup ? sup.x - Math.sin(sup.theta) * (STOOL_NEST_STEP * 0.5) : 0;
          const supTopY = sup ? sup.y + Math.cos(sup.theta) * (STOOL_NEST_STEP * 0.5) : TABLE_TOP_Y;
          const supportLimit = sup ? SUPPORT_HALF : TABLE_HALF_W;

          if (s.state === 'falling') {
            s.vy -= 18.5 * subDt;
            s.x += s.vx * subDt;
            s.y += s.vy * subDt;
            s.theta += s.omega * subDt;

            const bottomY = s.y - STOOL_HEIGHT * 0.5;
            if (bottomY <= supTopY + 0.03 && s.vy <= 0) {
              const offset = s.x - supX;
              if (Math.abs(offset) > supportLimit + 0.14) {
                // Missed support completely -> tumble off!
                s.state = 'tumbling';
                s.vx = Math.sign(offset || 1) * 2.1;
                s.vz = (Math.random() - 0.5) * 1.1;
                s.omega = -Math.sign(offset || 1) * 5.4;
                s.rxVel = (Math.random() - 0.5) * 3.6;
                soundEngine.playUiTap(0.65);
              } else {
                // Landed on support
                s.state = 'resting';
                s.y = supTopY + STOOL_NEST_STEP * 0.5;
                s.vy = 0;
                // Impact impulse imparts proportional tilt angular velocity
                s.omega -= offset * 2.8;
                soundEngine.playUiTap(Math.min(1.5, 0.8 + i * 0.05));
              }
            } else if (bottomY <= 0.02) {
              s.state = 'tumbling';
            }
          } else if (s.state === 'resting') {
            // Keep seated smoothly along tilted lower stool
            const seatedX = s.x;
            const localOffset = seatedX - supX;
            s.y = supTopY + STOOL_NEST_STEP * 0.5;

            // Compute cumulative Center-of-Mass of stools [i .. topResting]
            let sumX = 0;
            let count = 0;
            for (let k = i; k < eng.stools.length; k++) {
              if (eng.stools[k].state === 'resting') {
                sumX += eng.stools[k].x;
                count++;
              }
            }
            const comX = count > 0 ? sumX / count : s.x;
            const comOffsetFromSup = comX - supX;

            // Physical balance check: if CoM overhangs past stool footprint or tilts too far -> collapse!
            const critLimit = sup ? SUPPORT_HALF * 0.82 : TABLE_HALF_W * 0.88;
            if (Math.abs(comOffsetFromSup) > critLimit || Math.abs(s.theta) > 0.34) {
              // Real gravitational overturning torque!
              const torqueDir = Math.sign(comOffsetFromSup || -s.theta || 1);
              s.omega -= torqueDir * (8.5 + Math.abs(comOffsetFromSup) * 14) * subDt;
              s.theta += s.omega * subDt;
              s.x += -Math.sin(s.theta) * 0.9 * subDt;
              s.settledSec = 0;

              if (Math.abs(s.theta) > 0.38 || Math.abs(localOffset) > supportLimit * 1.05) {
                s.state = 'tumbling';
                s.vx = Math.sign(comOffsetFromSup || -s.theta || 1) * 2.3;
                s.vz = (Math.random() - 0.5) * 1.3;
                s.omega = -Math.sign(comOffsetFromSup || -s.theta || 1) * 5.2;
                s.rxVel = (Math.random() - 0.5) * 3.8;
                s.ryVel = (Math.random() - 0.5) * 3.2;
                setStatusNotice('Chồng ghế nghiêng quá nặng — Sập tháp rồi!');
                soundEngine.playUiTap(0.58);
              }
            } else {
              // Stable polygon: gentle lean under off-center weight + spring-damped recovery
              const targetTilt = -comOffsetFromSup * 0.22;
              const springAccel = (targetTilt - s.theta) * 24 - s.omega * 6.8;
              s.omega += springAccel * subDt;
              s.theta += s.omega * subDt;
            }
          }
        }
      }

      // Check 2.0s stationary scoring rule
      for (const s of eng.stools) {
        if (
          s.state === 'resting' &&
          Math.abs(s.vx) < 0.08 &&
          Math.abs(s.vy) < 0.08 &&
          Math.abs(s.omega) < 0.14 &&
          Math.abs(s.theta) < 0.3
        ) {
          s.settledSec += dt;
          if (!s.scored && s.settledSec >= SETTLE_REQUIRED_SEC) {
            s.scored = true;
            eng.score += 1;
            setScore(eng.score);
            soundEngine.playPop(Math.min(7, (eng.score % 6) + 2));
            if (eng.score > readBestScore()) {
              writeBestScore(eng.score);
              setBestScore(eng.score);
            }
          }
        } else if (s.state !== 'resting') {
          s.settledSec = 0;
        }
      }
    };

    const tick = (nowMs: number) => {
      if (disposed) return;
      const rawDt = (nowMs - lastMs) / 1000;
      lastMs = nowMs;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (eng.phase === 'playing') {
        if (eng.dropCooldown > 0) eng.dropCooldown = Math.max(0, eng.dropCooldown - dt);
        eng.swingTime += dt;

        // Height of stack determines crane altitude
        let highestY = TABLE_TOP_Y;
        for (const s of eng.stools) {
          if (s.state === 'resting') {
            highestY = Math.max(highestY, s.y + STOOL_HEIGHT * 0.5);
          }
        }
        const targetCraneY = highestY + 2.45;
        eng.craneY += (targetCraneY - eng.craneY) * Math.min(1, dt * 5);

        const swingSpeed = Math.min(3.4, 1.8 + eng.score * 0.08);
        const swingAmp = 1.65;
        eng.craneX = Math.sin(eng.swingTime * swingSpeed) * swingAmp;
        craneGroup.position.set(eng.craneX, eng.craneY, 0);
        craneGroup.rotation.z = -Math.cos(eng.swingTime * swingSpeed) * 0.08;
        craneGroup.visible = !eng.stools.some((s) => s.state === 'falling');

        stepPhysics(dt);

        // Sync Three.js meshes
        for (const s of eng.stools) {
          s.mesh.position.set(s.x, s.y, s.z);
          s.mesh.rotation.set(s.rx, s.ry, s.theta);
        }

        // Handle delayed Game Over after watching tumble
        if (eng.gameOverDelay > 0) {
          eng.gameOverDelay -= dt;
          if (eng.gameOverDelay <= 0) {
            eng.phase = 'gameover';
            if (eng.score > readBestScore()) {
              writeBestScore(eng.score);
              setBestScore(eng.score);
            }
            setPhase('gameover');
          }
        }

        // Smooth vertical camera follow
        const desiredCamY = Math.max(3.2, highestY + 1.35);
        camY += (desiredCamY - camY) * Math.min(1, dt * 4);
        camera.position.set(0, camY, 8.6 + Math.min(3.2, eng.score * 0.14));
        camera.lookAt(0, Math.max(1.8, camY - 1.1), 0);

        hudTimer += dt;
        if (hudTimer >= 0.08) {
          hudTimer = 0;
          const resting = eng.stools.filter((s) => s.state === 'resting');
          setStackedCount(resting.length);
          const pending = [...resting].reverse().find((s) => !s.scored);
          setSettleProgress(pending ? Math.min(1, pending.settledSec / SETTLE_REQUIRED_SEC) : 0);
        }
      } else {
        // Gentle idle swing before start
        eng.swingTime += dt;
        craneGroup.visible = eng.phase === 'start';
        craneGroup.position.set(Math.sin(eng.swingTime * 1.6) * 1.2, TABLE_TOP_Y + 3.0, 0);
        craneGroup.rotation.z = -Math.cos(eng.swingTime * 1.6) * 0.07;
      }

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
      tileTex.dispose();
      bannerTex.dispose();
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
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-[10px] font-bold text-[var(--text-muted)]">Điểm (đứng yên 2s)</p>
            <p className="text-lg font-black text-rose-600 dark:text-rose-400 tabular-nums leading-none">
              {score} ghế
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-[var(--text-muted)]">Đang chồng</p>
            <p className="text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
              {stackedCount} cái
            </p>
          </div>
        </div>

        <div className="flex-1 max-w-[180px] min-w-[120px] space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold text-[var(--text-muted)]">
            <span>Giữ thăng bằng 2s</span>
            <span className="tabular-nums">{Math.round(settleProgress * 100)}%</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-cartoon)] overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-75"
              style={{width: `${Math.round(settleProgress * 100)}%`}}
            />
          </div>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-bold text-[var(--text-muted)]">Điểm cao nhất</p>
          <p className="inline-flex items-center gap-1 text-sm font-black text-amber-600 dark:text-amber-400 tabular-nums">
            <Trophy className="w-3.5 h-3.5" />
            {bestScore}
          </p>
        </div>
      </div>

      {/* Khung 3D */}
      <div className="relative w-full h-[56vh] min-h-[380px] max-h-[540px] rounded-3xl overflow-hidden border-2 border-[var(--border-cartoon)] bg-amber-100 shadow-lg">
        <div ref={mountRef} className="w-full h-full touch-none cursor-pointer" />

        {phase === 'playing' && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-950/75 text-white px-4 py-1 text-[11px] font-bold shadow">
            {statusNotice}
          </div>
        )}

        {phase === 'start' && (
          <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center p-5">
            <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] p-6 text-center space-y-4 shadow-2xl">
              <div className="text-4xl">🪑🍺</div>
              <div className="space-y-1">
                <h3 className="text-xl font-black font-display text-[var(--text-primary)]">
                  Xếp Ghế Nhựa Đỏ Vỉa Hè 3D
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Ghế nhựa đỏ treo trên cao đung đưa qua lại. Bấm <strong>chuột / màn hình</strong>{' '}
                  hoặc <strong>phím Space</strong> để thả! Xếp lệch quá chồng ghế sẽ nghiêng và đổ
                  theo vật lý.
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                Mỗi ghế đứng yên đủ <strong>2 giây = +1 điểm</strong> · Rơi xuống đất là thua
              </div>
              {bestScore > 0 && (
                <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                  🏆 Kỷ lục cao nhất: {bestScore} ghế
                </p>
              )}
              <button
                type="button"
                onClick={startGame}
                className="cartoon-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-black cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Bắt đầu xếp ghế</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/75 flex items-center justify-center p-5">
            <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] p-6 text-center space-y-4 shadow-2xl">
              <div className="text-4xl">💥🪑</div>
              <div className="space-y-1">
                <h3 className="text-xl font-black font-display text-rose-600 dark:text-rose-400">
                  Đổ Ghế Xuống Đất Rồi!
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Tháp ghế nhựa đỏ nghiêng quá trọng tâm nên đã sập xuống vỉa hè.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3">
                  <p className="text-[10px] font-bold text-[var(--text-muted)]">Điểm lượt này</p>
                  <p className="text-xl font-black text-rose-600 dark:text-rose-400 tabular-nums">
                    {score}
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--bg-elevated)] border border-emerald-400/50 p-3">
                  <p className="text-[10px] font-bold text-[var(--text-muted)]">Điểm cao nhất</p>
                  <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {bestScore}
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

      <button
        type="button"
        onClick={() => engineRef.current.triggerDrop()}
        disabled={phase !== 'playing'}
        className="w-full rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-[0.99] text-white py-3 text-sm font-black shadow-md cursor-pointer disabled:opacity-45 transition"
      >
        🪑 Thả Ghế Nhựa Đỏ (Hoặc bấm chuột / phím Space)
      </button>
    </div>
  );
};
