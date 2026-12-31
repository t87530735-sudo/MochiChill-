import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {CheckCircle2, Palette, RotateCcw} from 'lucide-react';
import {
  ART_LEVELS,
  ART_PALETTE,
  ART_ROOM_LABELS,
  CLAY_COLORS,
  type ArtRoomMode,
} from '../../data/artLabLevels';
import {loadDoneLevels, saveDoneLevels} from '../../data/labLevels';
import {soundEngine} from '../../utils/soundEngine';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

const GRID_N = 5;
const RGB_STEPS = [0, 128, 255];

export const ArtLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState(ART_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('art'));
  const [justCleared, setJustCleared] = useState(false);

  // Canvas room state (5x5 grid)
  const [brushColor, setBrushColor] = useState(ART_PALETTE[0].hex);
  const [cells, setCells] = useState<string[]>(() => Array(GRID_N * GRID_N).fill(''));

  // Sculpture room state
  const [clayHeight, setClayHeight] = useState(1);
  const [clayWidth, setClayWidth] = useState(1);
  const [clayColor, setClayColor] = useState(CLAY_COLORS[0].hex);

  // Prism RGB room state
  const [rgb, setRgb] = useState<[number, number, number]>([0, 0, 0]);

  // Gallery room state
  const [spotAngle, setSpotAngle] = useState(30);
  const [pedestal, setPedestal] = useState<'marble' | 'wood' | 'obsidian'>('wood');

  const current = ART_LEVELS.find((l) => l.id === activeLevelId) ?? ART_LEVELS[0];
  const mode: ArtRoomMode = current.roomMode;

  const stateRef = useRef({
    mode,
    cells,
    clayHeight,
    clayWidth,
    clayColor,
    rgb,
    spotAngle,
    pedestal,
    brushColor,
    levelId: current.id,
    levelIdx: ART_LEVELS.findIndex((l) => l.id === current.id),
  });
  stateRef.current = {
    mode,
    cells,
    clayHeight,
    clayWidth,
    clayColor,
    rgb,
    spotAngle,
    pedestal,
    brushColor,
    levelId: current.id,
    levelIdx: ART_LEVELS.findIndex((l) => l.id === current.id),
  };

  // Reset per level room switch gently
  const handleReset = () => {
    soundEngine.playUiTap(0.95);
    setCells(Array(GRID_N * GRID_N).fill(''));
    setClayHeight(1);
    setClayWidth(1);
    setClayColor(CLAY_COLORS[0].hex);
    setRgb([0, 0, 0]);
    setSpotAngle(30);
    setPedestal('wood');
    setJustCleared(false);
  };

  useEffect(() => {
    setJustCleared(false);
  }, [activeLevelId]);

  // Evaluate mission completion
  useEffect(() => {
    if (doneIds.includes(current.id)) return;
    let ok = false;
    if (current.roomMode === 'canvas') {
      const painted = cells.filter(Boolean).length;
      const colorOk = !current.targetColor || cells.some((c) => c === current.targetColor);
      const countOk = !current.minPaintedCells || painted >= current.minPaintedCells;
      ok = colorOk && countOk;
    } else if (current.roomMode === 'sculpture') {
      const hOk = current.needHeight === undefined || clayHeight === current.needHeight;
      const wOk = current.needWidth === undefined || clayWidth === current.needWidth;
      const cOk = !current.needClayColor || clayColor === current.needClayColor;
      ok = hOk && wOk && cOk;
    } else if (current.roomMode === 'prism' && current.targetRgb) {
      ok =
        rgb[0] === current.targetRgb[0] &&
        rgb[1] === current.targetRgb[1] &&
        rgb[2] === current.targetRgb[2];
    } else if (current.roomMode === 'gallery') {
      const aOk = current.needSpotAngle === undefined || spotAngle === current.needSpotAngle;
      const pOk = !current.needPedestal || pedestal === current.needPedestal;
      ok = aOk && pOk;
    }
    if (ok) {
      const next = [...doneIds, current.id];
      setDoneIds(next);
      saveDoneLevels('art', next);
      setJustCleared(true);
      soundEngine.playCelebrate();
    }
  }, [cells, clayHeight, clayWidth, clayColor, rgb, spotAngle, pedestal, current, doneIds]);

  const paintCell = (idx: number) => {
    soundEngine.playUiTap(1.05 + (idx % 5) * 0.04);
    setCells((prev) => {
      const next = [...prev];
      next[idx] = prev[idx] === brushColor ? '' : brushColor;
      return next;
    });
  };

  // Three.js scene with 4 distinct room groups toggled per level
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const width = el.clientWidth || 640;
    const height = el.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1B1714');
    scene.fog = new THREE.Fog('#1B1714', 10, 26);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 2.3, 6.2);

    const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = false;
    el.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight('#FFFBEB', '#1E293B', 1.15);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.5);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight('#C084FC', 0.65);
    fillLight.position.set(-4, 3, -3);
    scene.add(fillLight);

    const themeRig = createRoomThemeRig(scene, {radius: 5.2, floorY: -1.45, keyLight, fillLight, subject: 'art'});

    // Studio floor
    const floorGeo = new THREE.CircleGeometry(6.5, 48);
    const floorMat = new THREE.MeshStandardMaterial({color: '#26211C', roughness: 0.78, metalness: 0.08});
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.46;
    scene.add(floor);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 12;
    controls.target.set(0, 0.25, 0);

    // ===== ROOM 1: CANVAS EASEL =====
    const canvasGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({color: '#7C4A26', roughness: 0.65});
    const legGeo = new THREE.BoxGeometry(0.14, 3.6, 0.14);
    const leftLeg = new THREE.Mesh(legGeo, woodMat);
    leftLeg.position.set(-1.15, 0.15, -0.15);
    leftLeg.rotation.z = -0.09;
    const rightLeg = new THREE.Mesh(legGeo, woodMat);
    rightLeg.position.set(1.15, 0.15, -0.15);
    rightLeg.rotation.z = 0.09;
    const backLeg = new THREE.Mesh(legGeo, woodMat);
    backLeg.position.set(0, 0.1, -0.95);
    backLeg.rotation.x = 0.35;
    const frameGeo = new THREE.BoxGeometry(2.75, 2.75, 0.12);
    const frame = new THREE.Mesh(frameGeo, new THREE.MeshStandardMaterial({color: '#F5EFE6', roughness: 0.85}));
    frame.position.set(0, 0.55, 0);
    canvasGroup.add(leftLeg, rightLeg, backLeg, frame);

    const cellGeo = new THREE.BoxGeometry(0.46, 0.46, 0.06);
    const cellMeshes: THREE.Mesh[] = [];
    for (let r = 0; r < GRID_N; r++) {
      for (let c = 0; c < GRID_N; c++) {
        const idx = r * GRID_N + c;
        const m = new THREE.Mesh(
          cellGeo,
          new THREE.MeshStandardMaterial({color: '#E2E8F0', roughness: 0.7}),
        );
        m.position.set((c - 2) * 0.5, (2 - r) * 0.5 + 0.55, 0.08);
        m.userData.cellIdx = idx;
        canvasGroup.add(m);
        cellMeshes.push(m);
      }
    }
    scene.add(canvasGroup);

    // ===== ROOM 2: SCULPTURE / POTTERY WHEEL =====
    const sculptureGroup = new THREE.Group();
    const wheelBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.65, 0.35, 32),
      new THREE.MeshStandardMaterial({color: '#475569', roughness: 0.4, metalness: 0.6}),
    );
    wheelBase.position.y = -1.25;
    const clayMat = new THREE.MeshStandardMaterial({color: CLAY_COLORS[0].hex, roughness: 0.42, metalness: 0.08});
    const vaseProfile = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.65, 0),
      new THREE.Vector2(0.85, 0.45),
      new THREE.Vector2(0.55, 1.05),
      new THREE.Vector2(0.7, 1.45),
      new THREE.Vector2(0.58, 1.45),
    ];
    const vaseMesh = new THREE.Mesh(new THREE.LatheGeometry(vaseProfile, 36), clayMat);
    vaseMesh.position.y = -1.06;
    sculptureGroup.add(wheelBase, vaseMesh);
    scene.add(sculptureGroup);

    // ===== ROOM 3: PRISM RGB LIGHT STUDIO =====
    const prismGroup = new THREE.Group();
    const orbMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#000000',
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.1,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(1.15, 36, 28), orbMat);
    orb.position.y = 0.25;
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.85, 0.9, 24),
      new THREE.MeshStandardMaterial({color: '#334155', roughness: 0.35, metalness: 0.7}),
    );
    stand.position.y = -1.0;
    const lampGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const rLamp = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({color: '#EF4444'}));
    rLamp.position.set(-2.2, 1.4, 1.4);
    const gLamp = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({color: '#22C55E'}));
    gLamp.position.set(0, 2.3, 1.4);
    const bLamp = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({color: '#3B82F6'}));
    bLamp.position.set(2.2, 1.4, 1.4);
    prismGroup.add(orb, stand, rLamp, gLamp, bLamp);
    scene.add(prismGroup);

    // ===== ROOM 4: GALLERY & PEDESTAL =====
    const galleryGroup = new THREE.Group();
    const pedMat = new THREE.MeshStandardMaterial({color: '#7C4A26', roughness: 0.5, metalness: 0.15});
    const pedMesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.45, 1.6), pedMat);
    pedMesh.position.y = -0.72;
    const statueMesh = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.56, 0.18, 96, 16),
      new THREE.MeshStandardMaterial({color: '#FBBF24', roughness: 0.22, metalness: 0.88}),
    );
    statueMesh.position.y = 0.85;
    const spotBulb = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.48, 16),
      new THREE.MeshStandardMaterial({color: '#FEF3C7', emissive: '#FBBF24', emissiveIntensity: 0.9}),
    );
    const spotBeam = new THREE.PointLight('#FFFBEB', 4.5, 14);
    galleryGroup.add(pedMesh, statueMesh, spotBulb, spotBeam);
    scene.add(galleryGroup);

    renderer.compile(scene, camera);

    // Pointer click raycast for 3D Canvas easel
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (stateRef.current.mode !== 'canvas') return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(cellMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.cellIdx;
        if (typeof idx === 'number') paintCell(idx);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const onResize = () => {
      const w = el.clientWidth || 640;
      const h = el.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let lastThemeKey = '';
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = stateRef.current;

      const themeKey = `${s.levelId}-${s.mode}`;
      if (themeKey !== lastThemeKey) {
        lastThemeKey = themeKey;
        themeRig.apply(pickRoomTheme(s.levelId, s.levelIdx));
      }

      canvasGroup.visible = s.mode === 'canvas';
      sculptureGroup.visible = s.mode === 'sculpture';
      prismGroup.visible = s.mode === 'prism';
      galleryGroup.visible = s.mode === 'gallery';

      if (s.mode === 'canvas') {
        for (let i = 0; i < cellMeshes.length; i++) {
          const mat = cellMeshes[i].material as THREE.MeshStandardMaterial;
          mat.color.set(s.cells[i] || '#E2E8F0');
        }
      } else if (s.mode === 'sculpture') {
        vaseMesh.rotation.y += dt * 1.3;
        const targetH = 0.65 + s.clayHeight * 0.42;
        const targetW = 0.72 + s.clayWidth * 0.25;
        vaseMesh.scale.y += (targetH - vaseMesh.scale.y) * Math.min(1, dt * 8);
        vaseMesh.scale.x += (targetW - vaseMesh.scale.x) * Math.min(1, dt * 8);
        vaseMesh.scale.z = vaseMesh.scale.x;
        clayMat.color.set(s.clayColor);
      } else if (s.mode === 'prism') {
        const [r, g, b] = s.rgb;
        const hex = (r << 16) | (g << 8) | b;
        orbMat.emissive.setHex(hex);
        orbMat.color.setHex(hex === 0 ? 0x334155 : hex);
        rLamp.scale.setScalar(0.6 + (r / 255) * 0.7);
        gLamp.scale.setScalar(0.6 + (g / 255) * 0.7);
        bLamp.scale.setScalar(0.6 + (b / 255) * 0.7);
      } else if (s.mode === 'gallery') {
        statueMesh.rotation.y += dt * 0.65;
        const pCol =
          s.pedestal === 'marble' ? '#E2E8F0' : s.pedestal === 'obsidian' ? '#0F172A' : '#7C4A26';
        pedMat.color.set(pCol);
        pedMat.roughness = s.pedestal === 'obsidian' ? 0.18 : s.pedestal === 'marble' ? 0.3 : 0.65;
        const rad = (s.spotAngle * Math.PI) / 180;
        const bx = Math.cos(rad) * 2.8;
        const by = 1.2 + Math.sin(rad) * 2.1;
        spotBulb.position.set(bx, by, 1.4);
        spotBulb.lookAt(0, 0.85, 0);
        spotBeam.position.set(bx, by, 1.4);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      themeRig.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const paintedCount = cells.filter(Boolean).length;
  const rgbHex = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
  const targetRgbHex = current.targetRgb
    ? `rgb(${current.targetRgb[0]}, ${current.targetRgb[1]}, ${current.targetRgb[2]})`
    : null;

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="art"
        levels={ART_LEVELS}
        activeId={current.id}
        doneIds={doneIds}
        accent="#F472B6"
        onSelect={setActiveLevelId}
      />

      <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-slate-950 shadow-2xl">
        <div ref={mountRef} className="w-full h-[56vh] min-h-[360px] max-h-[540px] touch-none" />

        {/* Room indicator badge */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950/85 border border-pink-400/40 px-2.5 py-1 text-[11px] font-black text-pink-200">
            <Palette className="w-3.5 h-3.5" />
            {ART_ROOM_LABELS[mode]}
          </span>
          {mode === 'canvas' && (
            <span className="rounded-xl bg-slate-950/85 border border-white/15 px-2.5 py-1 text-[11px] font-black tabular-nums text-white">
              {paintedCount}/{GRID_N * GRID_N} ô
            </span>
          )}
          {mode === 'prism' && targetRgbHex && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950/85 border border-white/15 px-2.5 py-1 text-[11px] font-black text-white">
              Mục tiêu:
              <span className="w-3.5 h-3.5 rounded-full border border-white/50" style={{backgroundColor: targetRgbHex}} />
            </span>
          )}
        </div>

        {/* Target chips */}
        <div className="pointer-events-none absolute top-3 right-3 flex flex-wrap justify-end gap-1.5 max-w-[55%]">
          {current.goalChips.map((chip) => (
            <span
              key={chip}
              className="rounded-lg bg-pink-500/90 text-slate-950 px-2 py-1 text-[11px] font-black tabular-nums shadow"
            >
              {chip}
            </span>
          ))}
        </div>

        {justCleared && (
          <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 text-slate-950 px-4 py-2 text-sm font-black shadow-xl">
              <CheckCircle2 className="w-4 h-4" />
              Hoàn thành tác phẩm!
            </div>
          </div>
        )}

        {/* Bottom Studio Control Dock matched to the active room */}
        <div className="absolute inset-x-0 bottom-0 bg-slate-950/92 border-t border-white/12 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2">
          {mode === 'canvas' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {ART_PALETTE.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => {
                    soundEngine.playUiTap(1.08);
                    setBrushColor(c.hex);
                  }}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer transition ${
                    brushColor === c.hex ? 'border-white scale-115 shadow' : 'border-white/25'
                  }`}
                  style={{backgroundColor: c.hex}}
                />
              ))}
              <button
                type="button"
                onClick={() => {
                  const next = cells.findIndex((c) => c !== brushColor);
                  if (next >= 0) paintCell(next);
                }}
                className="rounded-lg bg-pink-500 hover:bg-pink-400 px-2.5 py-1.5 text-[11px] font-black text-slate-950 cursor-pointer"
              >
                + Tô ô tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.1);
                  setCells(Array(GRID_N * GRID_N).fill(brushColor));
                }}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-white border border-white/15 cursor-pointer"
              >
                Phủ nền
              </button>
            </div>
          )}

          {mode === 'sculpture' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold text-slate-400 mr-1">Cao:</span>
                {[1, 2, 3].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1 + h * 0.06);
                      setClayHeight(h);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-black cursor-pointer ${
                      clayHeight === h ? 'bg-pink-500 text-slate-950' : 'bg-slate-800 text-white'
                    }`}
                  >
                    H{h}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold text-slate-400 mr-1">Rộng:</span>
                {[1, 2, 3].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1 + w * 0.06);
                      setClayWidth(w);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-black cursor-pointer ${
                      clayWidth === w ? 'bg-pink-500 text-slate-950' : 'bg-slate-800 text-white'
                    }`}
                  >
                    W{w}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {CLAY_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onClick={() => {
                      soundEngine.playUiTap(1.1);
                      setClayColor(c.hex);
                    }}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      clayColor === c.hex ? 'border-white scale-115' : 'border-white/25'
                    }`}
                    style={{backgroundColor: c.hex}}
                  />
                ))}
              </div>
            </div>
          )}

          {mode === 'prism' && (
            <div className="flex flex-wrap items-center gap-2.5">
              {(['R', 'G', 'B'] as const).map((ch, idx) => (
                <div key={ch} className="flex items-center gap-1">
                  <span
                    className={`text-xs font-black ${
                      idx === 0 ? 'text-rose-400' : idx === 1 ? 'text-emerald-400' : 'text-sky-400'
                    }`}
                  >
                    {ch}
                  </span>
                  {RGB_STEPS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.0 + val / 1000);
                        setRgb((prev) => {
                          const next: [number, number, number] = [...prev];
                          next[idx] = val;
                          return next;
                        });
                      }}
                      className={`rounded-lg px-2 py-1 text-[11px] font-black tabular-nums cursor-pointer ${
                        rgb[idx] === val ? 'bg-white text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              ))}
              <span
                className="w-6 h-6 rounded-full border border-white/40"
                style={{backgroundColor: rgbHex}}
                title={rgbHex}
              />
            </div>
          )}

          {mode === 'gallery' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold text-slate-400 mr-1">Góc đèn:</span>
                {[30, 45, 60, 75, 90].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.0 + a / 400);
                      setSpotAngle(a);
                    }}
                    className={`rounded-lg px-2 py-1 text-xs font-black tabular-nums cursor-pointer ${
                      spotAngle === a ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-white'
                    }`}
                  >
                    {a}°
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold text-slate-400 mr-1">Bệ tượng:</span>
                {(
                  [
                    {id: 'wood', label: 'Gỗ'},
                    {id: 'marble', label: 'Đá trắng'},
                    {id: 'obsidian', label: 'Đá đen'},
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.08);
                      setPedestal(p.id);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                      pedestal === p.id ? 'bg-pink-500 text-slate-950' : 'bg-slate-800 text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};
