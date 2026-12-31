import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {CheckCircle2, ChevronDown, ChevronUp, Play, RotateCcw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {loadDoneLevels, saveDoneLevels} from '../../data/labLevels';
import {PHYSICS_LEVELS} from '../../data/extraLabLevels';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

const GRAVITY_OPTS = [
  {g: 9.8, label: '🌍 9.8'},
  {g: 3.7, label: '🔴 3.7'},
  {g: 1.6, label: '🌙 1.6'},
  {g: 0, label: '🚀 0G'},
];
const ANGLES = [30, 45, 60, 75];
const SPEEDS = [8, 10, 12, 14, 16];

export const PhysicsLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState(PHYSICS_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('physics'));
  const [justCleared, setJustCleared] = useState(false);

  const [gravity, setGravity] = useState<number>(9.8);
  const [angle, setAngle] = useState<number>(45);
  const [speed, setSpeed] = useState<number>(12);
  const [launched, setLaunched] = useState<boolean>(false);
  const [dockOpen, setDockOpen] = useState(true);

  const currentLevel = PHYSICS_LEVELS.find((l) => l.id === activeLevelId) ?? PHYSICS_LEVELS[0];
  const roomThemeRef = useRef<((id: string, idx: number) => void) | null>(null);
  useEffect(() => {
    const idx = PHYSICS_LEVELS.findIndex((l) => l.id === activeLevelId);
    roomThemeRef.current?.(activeLevelId, Math.max(0, idx));
  }, [activeLevelId]);

  const {rangeM, maxHeightM} = useMemo(() => {
    const rad = (angle * Math.PI) / 180;
    if (gravity <= 0) return {rangeM: 99, maxHeightM: 99};
    const r = (speed * speed * Math.sin(2 * rad)) / gravity;
    const h = (speed * speed * Math.sin(rad) * Math.sin(rad)) / (2 * gravity);
    return {rangeM: r, maxHeightM: h};
  }, [gravity, angle, speed]);

  const simRef = useRef({
    gravity: 9.8,
    angle: 45,
    speed: 12,
    flying: false,
    t: 0,
    celebrateTimer: 0,
  });

  useEffect(() => {
    simRef.current.gravity = gravity;
    simRef.current.angle = angle;
    simRef.current.speed = speed;
  }, [gravity, angle, speed]);

  const handleLaunch = () => {
    soundEngine.playUiTap(1.18);
    simRef.current.flying = true;
    simRef.current.t = 0;
    setLaunched(true);

    if (justCleared) return;
    if (currentLevel.needGravity !== undefined && gravity !== currentLevel.needGravity) return;
    if (currentLevel.needAngle !== undefined && angle !== currentLevel.needAngle) return;
    if (currentLevel.minSpeed !== undefined && speed < currentLevel.minSpeed) return;
    if (currentLevel.minRange !== undefined && rangeM < currentLevel.minRange) return;
    if (currentLevel.maxRange !== undefined && rangeM > currentLevel.maxRange) return;
    if (currentLevel.minHeight !== undefined && maxHeightM < currentLevel.minHeight) return;

    soundEngine.playCelebrate();
    simRef.current.celebrateTimer = 1.2;
    setJustCleared(true);
    if (!doneIds.includes(currentLevel.id)) {
      const next = [...doneIds, currentLevel.id];
      setDoneIds(next);
      saveDoneLevels('physics', next);
    }
    const idx = PHYSICS_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (idx >= 0 && idx < PHYSICS_LEVELS.length - 1) {
      window.setTimeout(() => {
        setActiveLevelId(PHYSICS_LEVELS[idx + 1].id);
        setJustCleared(false);
      }, 950);
    }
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
    scene.background = new THREE.Color('#09131F');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.88;

    scene.add(new THREE.HemisphereLight('#E0F2FE', '#0F172A', 0.95));
    const key = new THREE.DirectionalLight('#FFFFFF', 2.2);
    key.position.set(8, 12, 8);
    scene.add(key);

    const themeRig = createRoomThemeRig(scene, {radius: 11, floorY: 0.02, keyLight: key, subject: 'physics'});
    roomThemeRef.current = (id, idx) => themeRig.apply(pickRoomTheme(id, idx));
    roomThemeRef.current(activeLevelId, Math.max(0, PHYSICS_LEVELS.findIndex((l) => l.id === activeLevelId)));

    const groundGeo = new THREE.PlaneGeometry(44, 16);
    const groundMat = new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.72});
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(8, 0, 0);
    scene.add(ground);

    const grid = new THREE.GridHelper(32, 32, '#0EA5E9', '#334155');
    grid.position.set(8, 0.01, 0);
    scene.add(grid);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 90);
    camera.position.set(4, 7.5, 19);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.target.set(6, 2.5, 0);
    controls.minDistance = 6;
    controls.maxDistance = 36;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    // Cannon launcher
    const cannonGroup = new THREE.Group();
    cannonGroup.position.set(-4, 0.6, 0);
    const barrelGeo = new THREE.CylinderGeometry(0.32, 0.4, 2.1, 14);
    barrelGeo.rotateZ(-Math.PI / 2);
    barrelGeo.translate(0.9, 0, 0);
    const barrelMat = new THREE.MeshStandardMaterial({color: '#38BDF8', roughness: 0.25, metalness: 0.7});
    cannonGroup.add(new THREE.Mesh(barrelGeo, barrelMat));
    scene.add(cannonGroup);

    // Projectile sphere
    const ballGeo = new THREE.SphereGeometry(0.45, 18, 14);
    const ballMat = new THREE.MeshPhysicalMaterial({color: '#F59E0B', roughness: 0.18, clearcoat: 0.9});
    const ball = new THREE.Mesh(ballGeo, ballMat);
    ball.position.set(-4, 0.6, 0);
    scene.add(ball);

    // Trajectory dotted preview curve
    const dotCount = 26;
    const trajPos = new Float32Array(dotCount * 3);
    const trajGeo = new THREE.BufferGeometry();
    const trajAttr = new THREE.BufferAttribute(trajPos, 3);
    trajGeo.setAttribute('position', trajAttr);
    const trajMat = new THREE.PointsMaterial({color: '#38BDF8', size: 0.24, transparent: true, opacity: 0.85});
    const trajPoints = new THREE.Points(trajGeo, trajMat);
    scene.add(trajPoints);

    // Celebration ring
    const haloGeo = new THREE.TorusGeometry(1.8, 0.08, 8, 28);
    const haloMat = new THREE.MeshBasicMaterial({color: '#34D399', transparent: true, opacity: 0});
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.5, 0);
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

    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.002, (now - lastTs) / 1000));
      lastTs = now;
      const s = simRef.current;

      const rad = (s.angle * Math.PI) / 180;
      cannonGroup.rotation.z = rad;
      const vx = s.speed * Math.cos(rad);
      const vy = s.speed * Math.sin(rad);

      // Update trajectory dots cleanly
      const totalT = s.gravity > 0 ? Math.min(4.2, (2 * vy) / s.gravity) : 2.2;
      for (let i = 0; i < dotCount; i++) {
        const ti = (i / (dotCount - 1)) * totalT;
        const x = -4 + vx * ti * 0.55;
        const y = Math.max(0.12, 0.6 + (vy * ti - 0.5 * s.gravity * ti * ti) * 0.55);
        trajPos[i * 3] = x;
        trajPos[i * 3 + 1] = y;
        trajPos[i * 3 + 2] = 0;
      }
      trajAttr.needsUpdate = true;

      if (s.flying) {
        s.t += dt * 1.35;
        const x = -4 + vx * s.t * 0.55;
        const y = 0.6 + (vy * s.t - 0.5 * s.gravity * s.t * s.t) * 0.55;
        if (y <= 0.45 && s.t > 0.1) {
          ball.position.set(x, 0.45, 0);
          s.flying = false;
        } else if (x > 26 || y > 22) {
          s.flying = false;
        } else {
          ball.position.set(x, y, 0);
        }
      } else if (!launched && s.t === 0) {
        ball.position.set(-4 + Math.cos(rad) * 1.4, 0.6 + Math.sin(rad) * 1.4, 0);
      }

      if (s.celebrateTimer > 0) {
        s.celebrateTimer = Math.max(0, s.celebrateTimer - dt);
        halo.visible = true;
        halo.position.set(ball.position.x, 0.25, 0);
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
      groundGeo.dispose();
      groundMat.dispose();
      barrelGeo.dispose();
      barrelMat.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      trajGeo.dispose();
      trajMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [launched]);

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="physics"
        levels={PHYSICS_LEVELS}
        activeId={currentLevel.id}
        doneIds={doneIds}
        accent="#38BDF8"
        onSelect={(id) => {
          setActiveLevelId(id);
          setJustCleared(false);
          setLaunched(false);
          simRef.current.flying = false;
          simRef.current.t = 0;
        }}
      />

      <div className="relative w-full h-[68vh] min-h-[430px] max-h-[720px] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl select-none">
        <div ref={mountRef} className="absolute inset-0" />

        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-950/90 border border-sky-400/40 px-3 py-1.5 text-xs font-black tabular-nums text-white">
            <span className="text-sky-300">g={gravity}</span>
            <span className="text-white/25">|</span>
            <span>{angle}°</span>
            <span className="text-white/25">|</span>
            <span>v={speed}</span>
            <span className="hidden sm:inline text-white/25">|</span>
            <span className="hidden sm:inline text-amber-300">
              R={rangeM >= 90 ? '∞' : `${rangeM.toFixed(1)}m`} · H={maxHeightM >= 90 ? '∞' : `${maxHeightM.toFixed(1)}m`}
            </span>
          </div>

          <div
            className={`flex flex-wrap items-center justify-end gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black ${
              justCleared || doneIds.includes(currentLevel.id)
                ? 'bg-emerald-950/92 border-emerald-400 text-emerald-300'
                : 'bg-slate-950/88 border-sky-400/50 text-white'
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
                  {GRAVITY_OPTS.map((opt) => (
                    <button
                      key={opt.g}
                      type="button"
                      onClick={() => setGravity(opt.g)}
                      className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-black border cursor-pointer ${
                        gravity === opt.g
                          ? 'bg-sky-400 border-sky-200 text-slate-950'
                          : 'bg-slate-900 border-white/15 text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleLaunch}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-400 hover:bg-amber-300 px-3.5 py-1.5 text-xs font-black text-slate-950 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Launch</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Reset"
                    onClick={() => {
                      simRef.current.flying = false;
                      simRef.current.t = 0;
                      setLaunched(false);
                    }}
                    className="inline-flex items-center justify-center rounded-lg bg-slate-800 border border-white/15 w-9 h-8 text-rose-300 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-2 py-1">
                  {ANGLES.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAngle(a)}
                      className={`rounded px-2 py-0.5 text-[11px] font-black cursor-pointer ${
                        angle === a ? 'bg-sky-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      {a}°
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-2 py-1">
                  {SPEEDS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={`rounded px-2 py-0.5 text-[11px] font-black cursor-pointer ${
                        speed === sp ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      v={sp}
                    </button>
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
