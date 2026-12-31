import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {CheckCircle2, ChevronDown, ChevronUp, Grid3X3} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {loadDoneLevels, saveDoneLevels} from '../../data/labLevels';
import {MATH_LEVELS, type MathShape} from '../../data/extraLabLevels';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

const SHAPES: Array<{id: MathShape; label: string}> = [
  {id: 'cube', label: 'Cube'},
  {id: 'sphere', label: 'Sphere'},
  {id: 'cylinder', label: 'Cylinder'},
  {id: 'cone', label: 'Cone'},
  {id: 'pyramid', label: 'Pyramid'},
  {id: 'torus', label: 'Torus'},
];

const COLORS = ['#6366F1', '#38BDF8', '#22C55E', '#FACC15', '#EC4899', '#A855F7'];
const SIZES = [1.5, 2, 2.5, 3];

function computeVolume(shape: MathShape, size: number): number {
  switch (shape) {
    case 'cube':
      return size * size * size;
    case 'sphere':
      return (4 / 3) * Math.PI * Math.pow(size * 0.78, 3);
    case 'cylinder':
      return Math.PI * Math.pow(size * 0.7, 2) * (size * 1.45);
    case 'cone':
      return (1 / 3) * Math.PI * Math.pow(size * 0.78, 2) * (size * 1.5);
    case 'pyramid':
      return (1 / 3) * (size * 1.35) * (size * 1.35) * (size * 1.4);
    case 'torus':
      return 2 * Math.PI * Math.PI * (size * 0.65) * Math.pow(size * 0.32, 2);
  }
}

export const MathLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState(MATH_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('math'));
  const [justCleared, setJustCleared] = useState(false);

  const [shape, setShape] = useState<MathShape>('cube');
  const [size, setSize] = useState<number>(2);
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [color, setColor] = useState<string>('#6366F1');
  const [dockOpen, setDockOpen] = useState(true);

  const currentLevel = MATH_LEVELS.find((l) => l.id === activeLevelId) ?? MATH_LEVELS[0];
  const roomThemeRef = useRef<((id: string, idx: number) => void) | null>(null);
  useEffect(() => {
    const idx = MATH_LEVELS.findIndex((l) => l.id === activeLevelId);
    roomThemeRef.current?.(activeLevelId, Math.max(0, idx));
  }, [activeLevelId]);
  const volume = useMemo(() => computeVolume(shape, size), [shape, size]);

  const stateRef = useRef({shape, size, wireframe, color, celebrateTimer: 0});
  useEffect(() => {
    stateRef.current.shape = shape;
    stateRef.current.size = size;
    stateRef.current.wireframe = wireframe;
    stateRef.current.color = color;
  }, [shape, size, wireframe, color]);

  // Auto-complete active level
  useEffect(() => {
    if (justCleared) return;
    if (shape !== currentLevel.needShape) return;
    if (currentLevel.needWire !== undefined && wireframe !== currentLevel.needWire) return;
    if (currentLevel.needSize !== undefined && size !== currentLevel.needSize) return;
    if (currentLevel.needColor !== undefined && color !== currentLevel.needColor) return;
    if (currentLevel.minVol !== undefined && volume < currentLevel.minVol) return;
    if (currentLevel.maxVol !== undefined && volume > currentLevel.maxVol) return;

    soundEngine.playCelebrate();
    stateRef.current.celebrateTimer = 1.2;
    setJustCleared(true);
    if (!doneIds.includes(currentLevel.id)) {
      const next = [...doneIds, currentLevel.id];
      setDoneIds(next);
      saveDoneLevels('math', next);
    }
    const idx = MATH_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (idx >= 0 && idx < MATH_LEVELS.length - 1) {
      const t = window.setTimeout(() => {
        setActiveLevelId(MATH_LEVELS[idx + 1].id);
        setJustCleared(false);
      }, 850);
      return () => window.clearTimeout(t);
    }
  }, [shape, size, wireframe, color, volume, currentLevel, justCleared, doneIds]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(260, container.clientHeight);
    const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance', stencil: false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1021');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.9;

    scene.add(new THREE.HemisphereLight('#E0E7FF', '#0F172A', 0.95));
    const key = new THREE.DirectionalLight('#FFFFFF', 2.2);
    key.position.set(5, 8, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#38BDF8', 1.0);
    rim.position.set(-5, 4, -5);
    scene.add(rim);

    const themeRig = createRoomThemeRig(scene, {radius: 5.5, floorY: -0.01, keyLight: key, fillLight: rim, subject: 'math'});
    roomThemeRef.current = (id, idx) => themeRig.apply(pickRoomTheme(id, idx));
    roomThemeRef.current(activeLevelId, Math.max(0, MATH_LEVELS.findIndex((l) => l.id === activeLevelId)));

    const grid = new THREE.GridHelper(12, 12, '#6366F1', '#1E293B');
    grid.position.y = -0.02;
    scene.add(grid);

    const axes = new THREE.AxesHelper(3.8);
    scene.add(axes);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    camera.position.set(5.4, 4.6, 6.2);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.target.set(0, 1.5, 0);
    controls.minDistance = 4;
    controls.maxDistance = 14;
    controls.update();

    const mat = new THREE.MeshPhysicalMaterial({
      color: '#6366F1',
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.85,
    });

    const geos: Record<MathShape, THREE.BufferGeometry> = {
      cube: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(0.65, 20, 16),
      cylinder: new THREE.CylinderGeometry(0.55, 0.55, 1.15, 20),
      cone: new THREE.ConeGeometry(0.62, 1.25, 20),
      pyramid: new THREE.ConeGeometry(0.75, 1.2, 4),
      torus: new THREE.TorusGeometry(0.55, 0.24, 12, 24),
    };

    const meshes = new Map<MathShape, THREE.Mesh>();
    (Object.keys(geos) as MathShape[]).forEach((k) => {
      const m = new THREE.Mesh(geos[k], mat);
      m.position.y = 1.65;
      m.visible = k === 'cube';
      scene.add(m);
      meshes.set(k, m);
    });

    const haloGeo = new THREE.TorusGeometry(2.2, 0.07, 8, 28);
    const haloMat = new THREE.MeshBasicMaterial({color: '#34D399', transparent: true, opacity: 0});
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.2;
    halo.visible = false;
    scene.add(halo);

    renderer.compile(scene, camera);

    const onResize = () => {
      const nw = Math.max(320, container.clientWidth);
      const nh = Math.max(260, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const targetCol = new THREE.Color();
    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.002, (now - lastTs) / 1000));
      lastTs = now;
      const s = stateRef.current;

      targetCol.set(s.color);
      mat.color.lerp(targetCol, Math.min(1, 8 * dt));
      mat.wireframe = s.wireframe;

      meshes.forEach((m, k) => {
        m.visible = k === s.shape;
        if (m.visible) {
          const cur = m.scale.x;
          const next = THREE.MathUtils.damp(cur, s.size, 8, dt);
          m.scale.setScalar(next);
          m.rotation.y += dt * 0.7;
          m.rotation.x = Math.sin(now * 0.0008) * 0.2;
          m.position.y = 1.65 + Math.sin(now * 0.0018) * 0.14;
        }
      });

      if (s.celebrateTimer > 0) {
        s.celebrateTimer = Math.max(0, s.celebrateTimer - dt);
        halo.visible = true;
        const p = 1 - s.celebrateTimer / 1.2;
        halo.scale.setScalar(0.8 + p * 0.8);
        haloMat.opacity = (1 - p) * 0.95;
      } else {
        halo.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      themeRig.dispose();
      Object.values(geos).forEach((g) => g.dispose());
      mat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="math"
        levels={MATH_LEVELS}
        activeId={currentLevel.id}
        doneIds={doneIds}
        accent="#818CF8"
        onSelect={(id) => {
          setActiveLevelId(id);
          setJustCleared(false);
        }}
      />

      <div className="relative w-full h-[68vh] min-h-[430px] max-h-[720px] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl select-none">
        <div ref={mountRef} className="absolute inset-0" />

        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-950/90 border border-indigo-400/40 px-3 py-1.5 text-xs font-black tabular-nums text-white">
            <span className="text-indigo-300">{shape.toUpperCase()}</span>
            <span className="text-white/25">|</span>
            <span>a={size}</span>
            <span className="text-white/25">|</span>
            <span className="text-cyan-300">V={volume.toFixed(1)}</span>
          </div>

          <div
            className={`flex flex-wrap items-center justify-end gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black ${
              justCleared || doneIds.includes(currentLevel.id)
                ? 'bg-emerald-950/92 border-emerald-400 text-emerald-300'
                : 'bg-slate-950/88 border-indigo-400/50 text-white'
            }`}
          >
            {justCleared && <CheckCircle2 className="w-4 h-4 text-emerald-400 mr-0.5" />}
            {currentLevel.goalChips.map((chip) => (
              <span key={chip} className="rounded-md bg-white/12 px-2 py-0.5 text-[11px] font-black">
                {chip}
              </span>
            ))}
          </div>
        </div>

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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {SHAPES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap(1.06);
                        setShape(s.id);
                      }}
                      className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-black border cursor-pointer ${
                        shape === s.id
                          ? 'bg-indigo-400 border-indigo-200 text-slate-950'
                          : 'bg-slate-900 border-white/15 text-slate-200'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.05);
                    setWireframe((w) => !w);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-black border cursor-pointer ${
                    wireframe
                      ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                      : 'bg-slate-800 border-white/15 text-slate-200'
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  <span>{wireframe ? 'Wire' : 'Solid'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-2 py-1">
                  {SIZES.map((sv) => (
                    <button
                      key={sv}
                      type="button"
                      onClick={() => setSize(sv)}
                      className={`rounded px-2 py-0.5 text-[11px] font-black cursor-pointer ${
                        size === sv ? 'bg-indigo-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      {sv}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-slate-900 border border-white/15 px-2 py-1">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Color ${c}`}
                      onClick={() => setColor(c)}
                      style={{backgroundColor: c}}
                      className={`w-4 h-4 rounded-full border-2 cursor-pointer ${
                        color === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
