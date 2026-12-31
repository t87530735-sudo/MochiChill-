import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {loadDoneLevels, saveDoneLevels} from '../../data/labLevels';
import {CS_LEVELS} from '../../data/extraLabLevels';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

type Cmd = 'F' | 'L' | 'R';
const DIRS: Array<[number, number]> = [
  [1, 0],  // 0: +X
  [0, 1],  // 1: +Z
  [-1, 0], // 2: -X
  [0, -1], // 3: -Z
];

export const CsLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState(CS_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('cs'));
  const [queue, setQueue] = useState<Cmd[]>([]);
  const [running, setRunning] = useState(false);
  const [justCleared, setJustCleared] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);

  const currentLevel = CS_LEVELS.find((l) => l.id === activeLevelId) ?? CS_LEVELS[0];
  const roomThemeRef = useRef<((id: string, idx: number) => void) | null>(null);
  useEffect(() => {
    const idx = CS_LEVELS.findIndex((l) => l.id === activeLevelId);
    roomThemeRef.current?.(activeLevelId, Math.max(0, idx));
  }, [activeLevelId]);

  const robotRef = useRef({
    gx: currentLevel.startX,
    gz: currentLevel.startZ,
    dir: currentLevel.startDir,
    celebrateTimer: 0,
  });
  const levelRef = useRef(currentLevel);
  levelRef.current = currentLevel;

  const resetRobot = (lv = currentLevel) => {
    robotRef.current.gx = lv.startX;
    robotRef.current.gz = lv.startZ;
    robotRef.current.dir = lv.startDir;
    setRunning(false);
    setJustCleared(false);
  };

  const selectLevel = (id: string) => {
    const lv = CS_LEVELS.find((l) => l.id === id) ?? CS_LEVELS[0];
    setActiveLevelId(lv.id);
    setQueue([]);
    resetRobot(lv);
  };

  const addCmd = (c: Cmd) => {
    if (running || queue.length >= currentLevel.maxSteps) return;
    soundEngine.playUiTap(1.1);
    setQueue((q) => [...q, c]);
  };

  const runQueue = () => {
    if (running || queue.length === 0) return;
    setRunning(true);
    let gx = currentLevel.startX;
    let gz = currentLevel.startZ;
    let dir = currentLevel.startDir;
    robotRef.current.gx = gx;
    robotRef.current.gz = gz;
    robotRef.current.dir = dir;

    const obsSet = new Set(currentLevel.obstacles.map(([x, z]) => `${x},${z}`));
    let step = 0;

    const timer = window.setInterval(() => {
      if (step >= queue.length) {
        window.clearInterval(timer);
        setRunning(false);
        return;
      }
      const cmd = queue[step++];
      soundEngine.playUiTap(1.04);
      if (cmd === 'L') {
        dir = (dir + 3) % 4;
      } else if (cmd === 'R') {
        dir = (dir + 1) % 4;
      } else {
        const [dx, dz] = DIRS[dir];
        const nx = gx + dx;
        const nz = gz + dz;
        if (nx >= 0 && nx < 5 && nz >= 0 && nz < 5 && !obsSet.has(`${nx},${nz}`)) {
          gx = nx;
          gz = nz;
        }
      }
      robotRef.current.gx = gx;
      robotRef.current.gz = gz;
      robotRef.current.dir = dir;

      if (gx === currentLevel.targetX && gz === currentLevel.targetZ) {
        window.clearInterval(timer);
        soundEngine.playCelebrate();
        robotRef.current.celebrateTimer = 1.25;
        setJustCleared(true);
        setRunning(false);
        if (!doneIds.includes(currentLevel.id)) {
          const next = [...doneIds, currentLevel.id];
          setDoneIds(next);
          saveDoneLevels('cs', next);
        }
        const idx = CS_LEVELS.findIndex((l) => l.id === currentLevel.id);
        if (idx >= 0 && idx < CS_LEVELS.length - 1) {
          window.setTimeout(() => {
            selectLevel(CS_LEVELS[idx + 1].id);
          }, 950);
        }
      }
    }, 340);
  };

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
    scene.background = new THREE.Color('#091318');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.88;

    scene.add(new THREE.HemisphereLight('#CCFBF1', '#0F172A', 0.95));
    const key = new THREE.DirectionalLight('#FFFFFF', 2.2);
    key.position.set(6, 10, 6);
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    camera.position.set(0, 8.2, 8.8);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.target.set(0, 0.4, 0);
    controls.minDistance = 5;
    controls.maxDistance = 16;
    controls.update();

    const disposables: Array<{dispose: () => void}> = [envTarget, pmrem];
    const themeRig = createRoomThemeRig(scene, {radius: 5.5, floorY: -0.1, keyLight: key, subject: 'cs'});
    disposables.push(themeRig);
    roomThemeRef.current = (id, idx) => themeRig.apply(pickRoomTheme(id, idx));
    roomThemeRef.current(activeLevelId, Math.max(0, CS_LEVELS.findIndex((l) => l.id === activeLevelId)));

    // 5×5 Tile Grid
    const tileGeo = new THREE.BoxGeometry(1.12, 0.18, 1.12);
    const tileA = new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.5});
    const tileB = new THREE.MeshStandardMaterial({color: '#0F172A', roughness: 0.5});
    for (let x = 0; x < 5; x++) {
      for (let z = 0; z < 5; z++) {
        const m = new THREE.Mesh(tileGeo, (x + z) % 2 === 0 ? tileA : tileB);
        m.position.set((x - 2) * 1.2, -0.09, (z - 2) * 1.2);
        scene.add(m);
      }
    }
    disposables.push(tileGeo, tileA, tileB);

    // Dynamic Obstacle Pool
    const obsGroup = new THREE.Group();
    scene.add(obsGroup);
    const obsGeo = new THREE.BoxGeometry(0.92, 0.9, 0.92);
    const obsMat = new THREE.MeshStandardMaterial({color: '#475569', roughness: 0.45, metalness: 0.35});
    disposables.push(obsGeo, obsMat);

    // Target Crystal
    const gemGeo = new THREE.OctahedronGeometry(0.42, 0);
    const gemMat = new THREE.MeshPhysicalMaterial({color: '#2DD4BF', emissive: '#14B8A6', emissiveIntensity: 0.9, roughness: 0.1, clearcoat: 1.0});
    const gem = new THREE.Mesh(gemGeo, gemMat);
    scene.add(gem);
    disposables.push(gemGeo, gemMat);

    // Blocky Robot Avatar
    const robotGroup = new THREE.Group();
    const rBodyMat = new THREE.MeshPhysicalMaterial({color: '#38BDF8', roughness: 0.25, clearcoat: 0.85});
    const rHeadMat = new THREE.MeshStandardMaterial({color: '#F8FAFC', roughness: 0.3});
    const rEyeMat = new THREE.MeshBasicMaterial({color: '#0F172A'});
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.58, 0.52), rBodyMat);
    body.position.y = 0.38;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.48), rHeadMat);
    head.position.y = 0.88;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.18), rEyeMat);
    nose.position.set(0.28, 0.88, 0); // points +X (dir 0)
    robotGroup.add(body, head, nose);
    scene.add(robotGroup);
    disposables.push(rBodyMat, rHeadMat, rEyeMat);

    let lastLevelId = '';
    const syncObstacles = (lvId: string, obs: Array<[number, number]>) => {
      if (lastLevelId === lvId) return;
      lastLevelId = lvId;
      while (obsGroup.children.length > 0) obsGroup.remove(obsGroup.children[0]);
      obs.forEach(([x, z]) => {
        const m = new THREE.Mesh(obsGeo, obsMat);
        m.position.set((x - 2) * 1.2, 0.45, (z - 2) * 1.2);
        obsGroup.add(m);
      });
    };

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

    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.002, (now - lastTs) / 1000));
      lastTs = now;
      const lv = levelRef.current;
      const rb = robotRef.current;

      syncObstacles(lv.id, lv.obstacles);

      const tx = (rb.gx - 2) * 1.2;
      const tz = (rb.gz - 2) * 1.2;
      robotGroup.position.x = THREE.MathUtils.damp(robotGroup.position.x, tx, 12, dt);
      robotGroup.position.z = THREE.MathUtils.damp(robotGroup.position.z, tz, 12, dt);
      const targetYaw = -rb.dir * (Math.PI / 2);
      robotGroup.rotation.y = THREE.MathUtils.damp(robotGroup.rotation.y, targetYaw, 14, dt);

      gem.position.set((lv.targetX - 2) * 1.2, 0.72 + Math.sin(now * 0.004) * 0.14, (lv.targetZ - 2) * 1.2);
      gem.rotation.y += dt * 2.2;

      if (rb.celebrateTimer > 0) {
        rb.celebrateTimer = Math.max(0, rb.celebrateTimer - dt);
        robotGroup.position.y = Math.abs(Math.sin(now * 0.018)) * 0.7;
      } else {
        robotGroup.position.y = 0;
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
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="cs"
        levels={CS_LEVELS}
        activeId={currentLevel.id}
        doneIds={doneIds}
        accent="#2DD4BF"
        onSelect={selectLevel}
      />

      <div className="relative w-full h-[68vh] min-h-[430px] max-h-[720px] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl select-none">
        <div ref={mountRef} className="absolute inset-0" />

        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="rounded-xl bg-slate-950/90 border border-teal-400/40 px-3 py-1.5 text-xs font-black tabular-nums text-teal-300">
            G{currentLevel.grade}-L{currentLevel.level} · {queue.length}/{currentLevel.maxSteps}
          </div>

          <div
            className={`flex flex-wrap items-center justify-end gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black ${
              justCleared || doneIds.includes(currentLevel.id)
                ? 'bg-emerald-950/92 border-emerald-400 text-emerald-300'
                : 'bg-slate-950/88 border-teal-400/50 text-white'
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
            <div className="w-full max-w-3xl rounded-2xl bg-slate-950/92 border border-white/15 p-2.5 space-y-2 shadow-2xl">
              {/* Program Queue Strip */}
              <div className="flex items-center gap-1 overflow-x-auto min-h-[28px] rounded-xl bg-slate-900 border border-white/10 px-2 py-1">
                {queue.length === 0 ? (
                  <span className="text-[11px] font-bold text-slate-500">↑ ↺ ↻ ...</span>
                ) : (
                  queue.map((c, idx) => (
                    <span
                      key={idx}
                      className="shrink-0 rounded-md bg-teal-400/20 border border-teal-400/40 px-2 py-0.5 text-xs font-black text-teal-200"
                    >
                      {c === 'F' ? '↑' : c === 'L' ? '↺' : '↻'}
                    </span>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => addCmd('F')}
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-500 hover:bg-sky-400 px-3 py-2 text-xs font-black text-slate-950 cursor-pointer disabled:opacity-50"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => addCmd('L')}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-800 border border-white/15 px-3 py-2 text-xs font-black text-white cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => addCmd('R')}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-800 border border-white/15 px-3 py-2 text-xs font-black text-white cursor-pointer disabled:opacity-50"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Clear"
                    disabled={running}
                    onClick={() => {
                      setQueue([]);
                      resetRobot();
                    }}
                    className="inline-flex items-center justify-center rounded-xl bg-slate-800 border border-white/15 w-9 h-9 text-rose-300 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={running || queue.length === 0}
                    onClick={runQueue}
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-400 hover:bg-teal-300 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Run</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
