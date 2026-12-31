import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {CheckCircle2, ChevronDown, ChevronUp, Flame, RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {CHEM_LEVELS, loadDoneLevels, saveDoneLevels} from '../../data/labLevels';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

interface ChemicalSpec {
  id: string;
  formula: string;
  color: string;
  ph: number;
}

const CHEMICALS: ChemicalSpec[] = [
  {id: 'H2O', formula: 'H₂O', color: '#BAE6FD', ph: 7.0},
  {id: 'HCl', formula: 'HCl', color: '#FEF3C7', ph: 1.5},
  {id: 'NaOH', formula: 'NaOH', color: '#E0E7FF', ph: 13.0},
  {id: 'CuSO4', formula: 'CuSO₄', color: '#0284C7', ph: 4.8},
  {id: 'PhP', formula: 'PhP', color: '#F1F5F9', ph: 7.0},
  {id: 'NaHCO3', formula: 'NaHCO₃', color: '#FFFFFF', ph: 8.5},
  {id: 'H2O2', formula: 'H₂O₂', color: '#E0F2FE', ph: 5.5},
  {id: 'KI', formula: 'KI', color: '#FEF9C3', ph: 7.0},
  {id: 'Na', formula: 'Na', color: '#94A3B8', ph: 12.5},
  {id: 'AgNO3', formula: 'AgNO₃', color: '#CBD5E1', ph: 6.2},
];

interface ReactionResult {
  key: string;
  liquidColor: string;
  fizz: boolean;
  smoke: boolean;
  flash: boolean;
  tempDelta: number;
}

const REACTIONS: ReactionResult[] = [
  {key: 'Na+H2O', liquidColor: '#E2E8F0', fizz: true, smoke: true, flash: true, tempDelta: 46},
  {key: 'HCl+NaHCO3', liquidColor: '#F8FAFC', fizz: true, smoke: false, flash: false, tempDelta: -3},
  {key: 'NaOH+PhP', liquidColor: '#EC4899', fizz: false, smoke: false, flash: false, tempDelta: 2},
  {key: 'CuSO4+NaOH', liquidColor: '#1D4ED8', fizz: false, smoke: false, flash: false, tempDelta: 4},
  {key: 'H2O2+KI', liquidColor: '#FDE047', fizz: true, smoke: true, flash: false, tempDelta: 34},
  {key: 'AgNO3+HCl', liquidColor: '#F1F5F9', fizz: false, smoke: false, flash: false, tempDelta: 2},
  {key: 'HCl+NaOH', liquidColor: '#E0F2FE', fizz: false, smoke: false, flash: false, tempDelta: 11},
  {key: 'CuSO4+H2O', liquidColor: '#0EA5E9', fizz: false, smoke: false, flash: false, tempDelta: 1},
];

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const str = `${gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)} ${gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)}`;
      if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(str)) return true;
    }
  } catch {
    // ignore
  }
  return false;
}

function makeBenchTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.strokeStyle = 'rgba(148,163,184,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

export const ChemistryLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState<string>(CHEM_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('chemistry'));
  const [justCleared, setJustCleared] = useState(false);

  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [liquidColor, setLiquidColor] = useState('#BAE6FD');
  const [fillLevel, setFillLevel] = useState(0);
  const [temperature, setTemperature] = useState(25);
  const [burnerOn, setBurnerOn] = useState(false);
  const [stirring, setStirring] = useState(false);
  const [phVal, setPhVal] = useState(7.0);
  const [dockOpen, setDockOpen] = useState(true);

  const currentLevel = CHEM_LEVELS.find((l) => l.id === activeLevelId) ?? CHEM_LEVELS[0];

  const simRef = useRef({
    liquidColor: '#BAE6FD',
    fillLevel: 0,
    burnerOn: false,
    stirring: false,
    fizz: false,
    smoke: false,
    flashTimer: 0,
    temp: 25,
    celebrateTimer: 0,
  });
  const roomThemeRef = useRef<((id: string, idx: number) => void) | null>(null);
  useEffect(() => {
    const idx = CHEM_LEVELS.findIndex((l) => l.id === activeLevelId);
    roomThemeRef.current?.(activeLevelId, Math.max(0, idx));
  }, [activeLevelId]);

  useEffect(() => {
    simRef.current.liquidColor = liquidColor;
    simRef.current.fillLevel = fillLevel;
    simRef.current.burnerOn = burnerOn;
    simRef.current.stirring = stirring;
    simRef.current.temp = temperature;
  }, [liquidColor, fillLevel, burnerOn, stirring, temperature]);

  // Thermal update loop runs only when actively heating or cooling
  useEffect(() => {
    const needHeat = burnerOn && fillLevel > 0 && temperature < 100;
    const needCool = !burnerOn && temperature > 25;
    if (!needHeat && !needCool) return;

    const id = window.setInterval(() => {
      setTemperature((prev) => {
        if (burnerOn && fillLevel > 0) {
          const next = Math.min(100, prev + 3.0);
          if (next >= 96) simRef.current.smoke = true;
          return next;
        }
        return Math.max(25, prev - 1.8);
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [burnerOn, fillLevel, temperature > 25, temperature >= 100]);

  // Check active 3D level goal automatically
  useEffect(() => {
    if (justCleared) return;
    const hasAllChems = currentLevel.needChems.every((c) => addedIds.includes(c));
    if (!hasAllChems) return;
    if (currentLevel.needBurner && !burnerOn) return;
    if (currentLevel.needStir && !stirring) return;
    if (currentLevel.minTemp !== undefined && temperature < currentLevel.minTemp) return;
    if (currentLevel.minPh !== undefined && phVal < currentLevel.minPh) return;
    if (currentLevel.maxPh !== undefined && phVal > currentLevel.maxPh) return;

    soundEngine.playCelebrate();
    simRef.current.celebrateTimer = 1.4;
    setJustCleared(true);
    if (!doneIds.includes(currentLevel.id)) {
      const next = [...doneIds, currentLevel.id];
      setDoneIds(next);
      saveDoneLevels('chemistry', next);
    }
    const idx = CHEM_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (idx >= 0 && idx < CHEM_LEVELS.length - 1) {
      const t = window.setTimeout(() => {
        resetBeaker();
        setActiveLevelId(CHEM_LEVELS[idx + 1].id);
        setJustCleared(false);
      }, 950);
      return () => window.clearTimeout(t);
    }
  }, [addedIds, burnerOn, stirring, temperature, phVal, currentLevel, justCleared, doneIds]);

  const addChemical = (chem: ChemicalSpec) => {
    soundEngine.playUiTap(1.12);
    const nextList = addedIds.includes(chem.id) ? addedIds : [...addedIds, chem.id];
    setAddedIds(nextList);
    setFillLevel(Math.min(0.92, Math.max(0.24, fillLevel + 0.19)));

    const avgPh =
      nextList.reduce((sum, id) => {
        const spec = CHEMICALS.find((c) => c.id === id);
        return sum + (spec?.ph ?? 7);
      }, 0) / nextList.length;
    setPhVal(Number(avgPh.toFixed(1)));

    let matched: ReactionResult | null = null;
    for (const r of REACTIONS) {
      const [a, b] = r.key.split('+');
      if (nextList.includes(a) && nextList.includes(b)) {
        matched = r;
        break;
      }
    }

    if (matched) {
      setLiquidColor(matched.liquidColor);
      setTemperature((t) => Math.max(10, Math.min(100, t + matched!.tempDelta)));
      simRef.current.fizz = matched.fizz;
      simRef.current.smoke = matched.smoke;
      simRef.current.flashTimer = matched.flash ? 1.0 : 0;
    } else {
      setLiquidColor(chem.color);
    }
  };

  const resetBeaker = () => {
    setAddedIds([]);
    setFillLevel(0);
    setLiquidColor('#BAE6FD');
    setPhVal(7.0);
    setTemperature(25);
    setBurnerOn(false);
    setStirring(false);
    setJustCleared(false);
    simRef.current.fizz = false;
    simRef.current.smoke = false;
    simRef.current.flashTimer = 0;
  };

  const handleSelectLevel = (id: string) => {
    resetBeaker();
    setActiveLevelId(id);
  };

  // Three.js 144Hz-Optimized Single-Pass PBR Chemistry Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(260, container.clientHeight);
    const probeCanvas = document.createElement('canvas');
    const probeGl = (probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl')) as WebGLRenderingContext | null;
    const isSoftwareGl = detectSoftwareGl(probeGl);
    probeGl?.getExtension('WEBGL_lose_context')?.loseContext();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'default' : 'high-performance',
      alpha: false,
      stencil: false,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = false; // Zero shadow-pass cost for locked 144 FPS
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1220');
    scene.fog = new THREE.Fog('#0B1220', 14, 32);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.95;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const disposables: Array<{dispose: () => void}> = [envTarget, pmrem];

    scene.add(new THREE.HemisphereLight('#E0F2FE', '#0F172A', 0.95));
    const keyLight = new THREE.DirectionalLight('#FFF7ED', 2.4);
    keyLight.position.set(5, 9, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.2);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    const flameLight = new THREE.PointLight('#F97316', 0, 8);
    flameLight.position.set(0, 0.9, 0);
    scene.add(flameLight);

    const themeRig = createRoomThemeRig(scene, {radius: 5.5, floorY: 0.02, keyLight, fillLight: rimLight, subject: 'chemistry'});
    disposables.push(themeRig);
    roomThemeRef.current = (id, idx) => themeRig.apply(pickRoomTheme(id, idx));
    roomThemeRef.current(activeLevelId, Math.max(0, CHEM_LEVELS.findIndex((l) => l.id === activeLevelId)));

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    camera.position.set(0.4, 4.3, 8.4);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.09;
    controls.target.set(0, 2.0, 0);
    controls.minDistance = 4.2;
    controls.maxDistance = 13.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();

    const benchTex = makeBenchTexture(maxAniso);
    const benchMat = new THREE.MeshStandardMaterial({map: benchTex, roughness: 0.42, metalness: 0.22});
    const benchGeo = new THREE.BoxGeometry(16, 0.5, 8);
    const bench = new THREE.Mesh(benchGeo, benchMat);
    bench.position.set(0, -0.25, 0);
    scene.add(bench);

    const backWallGeo = new THREE.PlaneGeometry(24, 12);
    const backWallMat = new THREE.MeshStandardMaterial({color: '#111827', roughness: 0.85});
    const backWall = new THREE.Mesh(backWallGeo, backWallMat);
    backWall.position.set(0, 5, -4.1);
    scene.add(backWall);

    const shelfMat = new THREE.MeshStandardMaterial({color: '#334155', roughness: 0.35, metalness: 0.65});
    const shelfGeo = new THREE.BoxGeometry(10.5, 0.16, 1.3);
    const shelf = new THREE.Mesh(shelfGeo, shelfMat);
    shelf.position.set(0, 3.6, -3.2);
    scene.add(shelf);
    const bottleColors = ['#0284C7', '#EC4899', '#10B981', '#F59E0B', '#A855F7', '#EF4444'];
    const bottleGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.9, 10);
    const capGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.22, 8);
    bottleColors.forEach((col, i) => {
      const bm = new THREE.MeshStandardMaterial({color: col, roughness: 0.22, metalness: 0.15});
      const b = new THREE.Mesh(bottleGeo, bm);
      b.position.set(-3.8 + i * 1.5, 4.13, -3.2);
      const cap = new THREE.Mesh(capGeo, shelfMat);
      cap.position.set(-3.8 + i * 1.5, 4.68, -3.2);
      scene.add(b, cap);
      disposables.push(bm);
    });
    disposables.push(benchTex, benchMat, benchGeo, backWallGeo, backWallMat, shelfMat, shelfGeo, bottleGeo, capGeo);

    const ironMat = new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.38, metalness: 0.85});
    const ringGeo = new THREE.TorusGeometry(1.15, 0.08, 8, 24);
    const tripodRing = new THREE.Mesh(ringGeo, ironMat);
    tripodRing.rotation.x = Math.PI / 2;
    tripodRing.position.set(0, 1.35, 0);
    scene.add(tripodRing);
    const legGeo = new THREE.CylinderGeometry(0.06, 0.07, 1.45, 6);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(legGeo, ironMat);
      leg.position.set(Math.cos(a) * 1.15, 0.68, Math.sin(a) * 1.15);
      scene.add(leg);
    }

    const burnerBaseGeo = new THREE.CylinderGeometry(0.45, 0.58, 0.22, 12);
    const burnerTubeGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.8, 10);
    const burnerBase = new THREE.Mesh(burnerBaseGeo, ironMat);
    burnerBase.position.set(0, 0.11, 0);
    const burnerTube = new THREE.Mesh(burnerTubeGeo, ironMat);
    burnerTube.position.set(0, 0.58, 0);
    scene.add(burnerBase, burnerTube);

    const flameMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const flameGeo = new THREE.ConeGeometry(0.22, 0.62, 10);
    const flameOuter = new THREE.Mesh(flameGeo, flameMat);
    flameOuter.position.set(0, 1.25, 0);
    flameOuter.visible = false;
    scene.add(flameOuter);

    // Single-pass glossy borosilicate glass (NO heavy double-render transmission buffer!)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#E0F2FE',
      roughness: 0.05,
      metalness: 0.08,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      envMapIntensity: 1.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const wallGeo = new THREE.CylinderGeometry(1.05, 1.02, 2.35, 24, 1, true);
    const beakerWall = new THREE.Mesh(wallGeo, glassMat);
    beakerWall.position.set(0, 2.55, 0);
    beakerWall.renderOrder = 3;
    const rimGeo = new THREE.TorusGeometry(1.05, 0.055, 8, 24);
    const beakerRim = new THREE.Mesh(rimGeo, glassMat);
    beakerRim.rotation.x = Math.PI / 2;
    beakerRim.position.set(0, 3.72, 0);
    const baseGeo = new THREE.CylinderGeometry(1.02, 1.02, 0.08, 24);
    const beakerBase = new THREE.Mesh(baseGeo, glassMat);
    beakerBase.position.set(0, 1.4, 0);
    scene.add(beakerWall, beakerRim, beakerBase);

    // Dynamic Liquid Cylinder
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: '#BAE6FD',
      roughness: 0.14,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
      clearcoat: 0.85,
    });
    const liquidGeo = new THREE.CylinderGeometry(0.96, 0.94, 2.0, 20);
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.position.set(0, 1.45, 0);
    liquidMesh.scale.set(1, 0.001, 1);
    liquidMesh.visible = false;
    liquidMesh.renderOrder = 1;
    scene.add(liquidMesh);

    const stirGeo = new THREE.CylinderGeometry(0.04, 0.04, 3.2, 8);
    const stirRod = new THREE.Mesh(stirGeo, glassMat);
    stirRod.position.set(0.35, 3.0, 0);
    stirRod.rotation.z = -0.18;
    stirRod.visible = false;
    scene.add(stirRod);

    // Celebration Halo Ring
    const haloGeo = new THREE.TorusGeometry(1.45, 0.07, 8, 32);
    const haloMat = new THREE.MeshBasicMaterial({color: '#34D399', transparent: true, opacity: 0});
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 2.6, 0);
    halo.visible = false;
    scene.add(halo);

    // Pre-allocated Bubbles & Steam Particles
    const bubbleCount = 54;
    const bPos = new Float32Array(bubbleCount * 3);
    const bVel = new Float32Array(bubbleCount);
    for (let i = 0; i < bubbleCount; i++) {
      const r = Math.random() * 0.78;
      const a = Math.random() * Math.PI * 2;
      bPos[i * 3] = Math.cos(a) * r;
      bPos[i * 3 + 1] = 1.45 + Math.random() * 1.4;
      bPos[i * 3 + 2] = Math.sin(a) * r;
      bVel[i] = 0.8 + Math.random() * 1.4;
    }
    const bGeo = new THREE.BufferGeometry();
    const bAttr = new THREE.BufferAttribute(bPos, 3);
    bGeo.setAttribute('position', bAttr);
    const bMat = new THREE.PointsMaterial({color: '#FFFFFF', size: 0.14, transparent: true, opacity: 0.9});
    const bubbles = new THREE.Points(bGeo, bMat);
    bubbles.visible = false;
    scene.add(bubbles);

    const smokeCount = 42;
    const sPos = new Float32Array(smokeCount * 3);
    for (let i = 0; i < smokeCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 1.1;
      sPos[i * 3 + 1] = 3.6 + Math.random() * 2.2;
      sPos[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
    }
    const sGeo = new THREE.BufferGeometry();
    const sAttr = new THREE.BufferAttribute(sPos, 3);
    sGeo.setAttribute('position', sAttr);
    const sMat = new THREE.PointsMaterial({color: '#E2E8F0', size: 0.45, transparent: true, opacity: 0.45});
    const smoke = new THREE.Points(sGeo, sMat);
    smoke.visible = false;
    scene.add(smoke);

    disposables.push(
      ironMat,
      ringGeo,
      legGeo,
      burnerBaseGeo,
      burnerTubeGeo,
      flameGeo,
      flameMat,
      glassMat,
      wallGeo,
      rimGeo,
      baseGeo,
      liquidMat,
      liquidGeo,
      stirGeo,
      haloGeo,
      haloMat,
      bGeo,
      bMat,
      sGeo,
      sMat,
    );

    const onResize = () => {
      const nw = Math.max(320, container.clientWidth);
      const nh = Math.max(260, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Pre-compile WebGL shaders before first frame to eliminate stutter
    if (!isSoftwareGl) renderer.compile(scene, camera);

    const targetColor = new THREE.Color();
    const flameBlue = new THREE.Color('#38BDF8');
    const flameOrange = new THREE.Color('#FB923C');
    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();

    const afterDraw = (fn: (ts: number) => void) => {
      rafId = window.setTimeout(() => fn(performance.now()), 80);
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.002, (now - lastTs) / 1000));
      lastTs = now;
      const tSec = now * 0.001;
      const sim = simRef.current;

      const curFill = sim.fillLevel;
      liquidMesh.visible = curFill > 0.02;
      if (liquidMesh.visible) {
        const nextSy = THREE.MathUtils.damp(liquidMesh.scale.y, curFill, 6.0, dt);
        liquidMesh.scale.y = nextSy;
        liquidMesh.position.y = 1.44 + nextSy * 1.0;
        targetColor.set(sim.liquidColor);
        liquidMat.color.lerp(targetColor, Math.min(1, 5.0 * dt));
      }

      flameOuter.visible = sim.burnerOn;
      if (sim.burnerOn) {
        const s = 0.85 + Math.sin(tSec * 28) * 0.16;
        flameOuter.scale.set(0.95 + Math.sin(tSec * 21) * 0.08, s, 0.95);
        flameLight.intensity = 3.2 + Math.sin(tSec * 25) * 0.6;
        flameMat.color.copy(sim.temp > 75 ? flameOrange : flameBlue);
      } else {
        flameLight.intensity = sim.flashTimer > 0 ? 4.5 : 0;
      }
      if (sim.flashTimer > 0) sim.flashTimer = Math.max(0, sim.flashTimer - dt);

      if (sim.celebrateTimer > 0) {
        sim.celebrateTimer = Math.max(0, sim.celebrateTimer - dt);
        halo.visible = true;
        const p = 1 - sim.celebrateTimer / 1.4;
        halo.scale.setScalar(0.8 + p * 0.8);
        haloMat.opacity = (1 - p) * 0.95;
      } else {
        halo.visible = false;
      }

      stirRod.visible = sim.stirring && curFill > 0.02;
      if (stirRod.visible) {
        stirRod.position.x = Math.cos(tSec * 5.2) * 0.42;
        stirRod.position.z = Math.sin(tSec * 5.2) * 0.42;
        stirRod.rotation.z = Math.sin(tSec * 5.2) * 0.16;
      }

      const showBubbles = curFill > 0.05 && (sim.fizz || sim.temp >= 85 || sim.stirring);
      bubbles.visible = showBubbles;
      if (showBubbles) {
        const maxY = 1.44 + curFill * 2.0;
        const speedMul = sim.fizz ? 1.8 : 1.0;
        for (let i = 0; i < bubbleCount; i++) {
          const yi = i * 3 + 1;
          bPos[yi] += bVel[i] * dt * speedMul;
          if (bPos[yi] > maxY) {
            bPos[yi] = 1.46;
            const r = Math.random() * 0.78;
            const a = Math.random() * Math.PI * 2;
            bPos[i * 3] = Math.cos(a) * r;
            bPos[i * 3 + 2] = Math.sin(a) * r;
          }
        }
        bAttr.needsUpdate = true;
      }

      const showSmoke = curFill > 0.05 && (sim.smoke || sim.temp >= 88);
      smoke.visible = showSmoke;
      if (showSmoke) {
        for (let i = 0; i < smokeCount; i++) {
          const xi = i * 3;
          sPos[xi + 1] += dt * 1.45;
          sPos[xi] += Math.sin(tSec * 2 + i) * dt * 0.25;
          if (sPos[xi + 1] > 6.2) {
            sPos[xi + 1] = 3.55;
            sPos[xi] = (Math.random() - 0.5) * 0.9;
            sPos[xi + 2] = (Math.random() - 0.5) * 0.9;
          }
        }
        sAttr.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);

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
      controls.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="chemistry"
        levels={CHEM_LEVELS}
        activeId={currentLevel.id}
        doneIds={doneIds}
        accent="#06B6D4"
        onSelect={handleSelectLevel}
      />

      <div className="relative w-full h-[68vh] min-h-[430px] max-h-[720px] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl select-none">
        <div ref={mountRef} className="absolute inset-0" />

        {/* Minimal Numeric & Icon-Only Target HUD (ZERO sentences) */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-950/88 border border-white/15 px-3 py-1.5 text-white text-xs font-black tabular-nums">
            <span className="text-cyan-300">G{currentLevel.grade}-L{currentLevel.level}</span>
            <span className="text-white/25">|</span>
            <span className="text-amber-300">{temperature.toFixed(0)}°C</span>
            <span className="text-white/25">|</span>
            <span className="text-pink-300">pH {phVal.toFixed(1)}</span>
          </div>

          <div
            className={`flex flex-wrap items-center justify-end gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black ${
              justCleared || doneIds.includes(currentLevel.id)
                ? 'bg-emerald-950/92 border-emerald-400 text-emerald-300'
                : 'bg-slate-950/88 border-cyan-400/50 text-white'
            }`}
          >
            {justCleared && <CheckCircle2 className="w-4 h-4 text-emerald-400 mr-0.5" />}
            {currentLevel.goalChips.map((chip) => (
              <span
                key={chip}
                className="rounded-md bg-white/12 px-2 py-0.5 text-[11px] font-black tracking-wide"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        {/* Collapsible Bottom Reagent Dock */}
        <div className="absolute inset-x-2.5 bottom-2.5 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            aria-label="Toggle dock"
            className="mb-1 inline-flex items-center justify-center rounded-t-xl bg-slate-900/92 border border-b-0 border-white/15 w-12 h-6 text-slate-200 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>

          {dockOpen && (
            <div className="w-full max-w-4xl rounded-2xl bg-slate-950/92 border border-white/15 p-2.5 space-y-2 shadow-2xl">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.05);
                      setBurnerOn((b) => !b);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-black cursor-pointer border ${
                      burnerOn
                        ? 'bg-orange-500 border-orange-300 text-slate-950'
                        : 'bg-slate-800 border-white/15 text-slate-200'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>{burnerOn ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.05);
                      setStirring((s) => !s);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-black cursor-pointer border ${
                      stirring
                        ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                        : 'bg-slate-800 border-white/15 text-slate-200'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{stirring ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(0.9);
                    resetBeaker();
                  }}
                  aria-label="Reset"
                  className="inline-flex items-center justify-center rounded-lg bg-slate-800 border border-white/15 w-9 h-8 text-rose-300 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {CHEMICALS.map((c) => {
                  const picked = addedIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => addChemical(c)}
                      className={`shrink-0 rounded-xl border px-3 py-2 cursor-pointer transition active:scale-95 flex items-center gap-1.5 ${
                        picked
                          ? 'bg-cyan-950 border-cyan-400 text-white'
                          : 'bg-slate-900 border-white/15 text-slate-200 hover:border-white/40'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/30"
                        style={{backgroundColor: c.color}}
                      />
                      <span className="text-xs font-black">{c.formula}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
