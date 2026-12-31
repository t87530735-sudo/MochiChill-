import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {CheckCircle2, ChevronDown, ChevronUp} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {loadDoneLevels, saveDoneLevels} from '../../data/labLevels';
import {ASTRO_LEVELS, type PlanetId} from '../../data/extraLabLevels';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

const PLANETS: Array<{id: PlanetId; label: string; radius: number; dist: number; speed: number; color: string}> = [
  {id: 'sun', label: 'Sun', radius: 1.6, dist: 0, speed: 0, color: '#FBBF24'},
  {id: 'mercury', label: 'Mercury', radius: 0.28, dist: 2.8, speed: 1.9, color: '#94A3B8'},
  {id: 'venus', label: 'Venus', radius: 0.44, dist: 3.9, speed: 1.35, color: '#F59E0B'},
  {id: 'earth', label: 'Earth', radius: 0.52, dist: 5.2, speed: 1.0, color: '#0EA5E9'},
  {id: 'mars', label: 'Mars', radius: 0.38, dist: 6.5, speed: 0.78, color: '#EF4444'},
  {id: 'jupiter', label: 'Jupiter', radius: 0.92, dist: 8.4, speed: 0.48, color: '#D97706'},
  {id: 'saturn', label: 'Saturn', radius: 0.78, dist: 10.7, speed: 0.32, color: '#FDE68A'},
];

const SPEEDS = [0, 1, 2, 3];

export const AstronomyLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState(ASTRO_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('astronomy'));
  const [justCleared, setJustCleared] = useState(false);

  const [selected, setSelected] = useState<PlanetId>('earth');
  const [co2, setCo2] = useState<number>(420);
  const [orbitSpeed, setOrbitSpeed] = useState<number>(1);
  const [dockOpen, setDockOpen] = useState(true);

  const currentLevel = ASTRO_LEVELS.find((l) => l.id === activeLevelId) ?? ASTRO_LEVELS[0];
  const roomThemeRef = useRef<((id: string, idx: number) => void) | null>(null);
  useEffect(() => {
    const idx = ASTRO_LEVELS.findIndex((l) => l.id === activeLevelId);
    roomThemeRef.current?.(activeLevelId, Math.max(0, idx));
  }, [activeLevelId]);
  const tempC = (14 + (co2 - 280) * 0.0085).toFixed(1);

  const stateRef = useRef({selected, co2, orbitSpeed, celebrateTimer: 0});
  useEffect(() => {
    stateRef.current.selected = selected;
    stateRef.current.co2 = co2;
    stateRef.current.orbitSpeed = orbitSpeed;
  }, [selected, co2, orbitSpeed]);

  useEffect(() => {
    if (justCleared) return;
    if (currentLevel.needPlanet !== undefined && selected !== currentLevel.needPlanet) return;
    if (currentLevel.maxCo2 !== undefined && co2 > currentLevel.maxCo2) return;
    if (currentLevel.minCo2 !== undefined && co2 < currentLevel.minCo2) return;
    if (currentLevel.needSpeed !== undefined && orbitSpeed !== currentLevel.needSpeed) return;

    soundEngine.playCelebrate();
    stateRef.current.celebrateTimer = 1.2;
    setJustCleared(true);
    if (!doneIds.includes(currentLevel.id)) {
      const next = [...doneIds, currentLevel.id];
      setDoneIds(next);
      saveDoneLevels('astronomy', next);
    }
    const idx = ASTRO_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (idx >= 0 && idx < ASTRO_LEVELS.length - 1) {
      const t = window.setTimeout(() => {
        setActiveLevelId(ASTRO_LEVELS[idx + 1].id);
        setJustCleared(false);
      }, 900);
      return () => window.clearTimeout(t);
    }
  }, [selected, co2, orbitSpeed, currentLevel, justCleared, doneIds]);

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
    scene.background = new THREE.Color('#040712');

    // Starfield
    const starCount = 220;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 34 + Math.random() * 20;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({color: '#FFFFFF', size: 0.25, transparent: true, opacity: 0.85});
    scene.add(new THREE.Points(starGeo, starMat));

    scene.add(new THREE.AmbientLight('#94A3B8', 0.45));
    const sunLight = new THREE.PointLight('#FFF7ED', 5.2, 60, 0.4);
    scene.add(sunLight);

    const themeRig = createRoomThemeRig(scene, {radius: 17, floorY: -4.2, keyLight: sunLight, subject: 'astronomy'});
    roomThemeRef.current = (id, idx) => themeRig.apply(pickRoomTheme(id, idx));
    roomThemeRef.current(activeLevelId, Math.max(0, ASTRO_LEVELS.findIndex((l) => l.id === activeLevelId)));

    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 120);
    camera.position.set(0, 11.5, 19.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.minDistance = 5;
    controls.maxDistance = 38;
    controls.update();

    const disposables: Array<{dispose: () => void}> = [starGeo, starMat];
    const planetMeshes = new Map<PlanetId, THREE.Mesh>();
    const angles = new Map<PlanetId, number>();

    let earthAtmoMat: THREE.MeshBasicMaterial | null = null;

    PLANETS.forEach((p, idx) => {
      angles.set(p.id, idx * 0.9);
      const geo = new THREE.SphereGeometry(p.radius, 20, 16);
      const mat =
        p.id === 'sun'
          ? new THREE.MeshBasicMaterial({color: p.color})
          : new THREE.MeshStandardMaterial({color: p.color, roughness: 0.55, metalness: 0.08});
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.planetId = p.id;
      scene.add(mesh);
      planetMeshes.set(p.id, mesh);
      disposables.push(geo, mat);

      if (p.dist > 0) {
        const orbitGeo = new THREE.RingGeometry(p.dist - 0.03, p.dist + 0.03, 48);
        orbitGeo.rotateX(-Math.PI / 2);
        const orbitMat = new THREE.MeshBasicMaterial({color: '#334155', side: THREE.DoubleSide, transparent: true, opacity: 0.55});
        scene.add(new THREE.Mesh(orbitGeo, orbitMat));
        disposables.push(orbitGeo, orbitMat);
      }

      if (p.id === 'earth') {
        const atmoGeo = new THREE.SphereGeometry(p.radius * 1.24, 16, 12);
        earthAtmoMat = new THREE.MeshBasicMaterial({color: '#38BDF8', transparent: true, opacity: 0.28, depthWrite: false});
        mesh.add(new THREE.Mesh(atmoGeo, earthAtmoMat));
        disposables.push(atmoGeo, earthAtmoMat);
      }

      if (p.id === 'saturn') {
        const ringGeo = new THREE.RingGeometry(p.radius * 1.32, p.radius * 1.98, 32);
        ringGeo.rotateX(-Math.PI / 2.4);
        const ringMat = new THREE.MeshBasicMaterial({color: '#FDE68A', side: THREE.DoubleSide, transparent: true, opacity: 0.65});
        mesh.add(new THREE.Mesh(ringGeo, ringMat));
        disposables.push(ringGeo, ringMat);
      }
    });

    // Selection target ring
    const selGeo = new THREE.TorusGeometry(1.15, 0.055, 8, 28);
    selGeo.rotateX(Math.PI / 2);
    const selMat = new THREE.MeshBasicMaterial({color: '#34D399'});
    const selRing = new THREE.Mesh(selGeo, selMat);
    scene.add(selRing);
    disposables.push(selGeo, selMat);

    // Raycaster tap planet
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pickables = Array.from(planetMeshes.values());
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.planetId as PlanetId | undefined;
        if (pid) {
          soundEngine.playUiTap(1.1);
          setSelected(pid);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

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

    const hotCol = new THREE.Color('#FB7185');
    const coolCol = new THREE.Color('#38BDF8');
    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.002, (now - lastTs) / 1000));
      lastTs = now;
      const s = stateRef.current;

      PLANETS.forEach((p) => {
        const mesh = planetMeshes.get(p.id)!;
        if (p.dist > 0) {
          const a = (angles.get(p.id) ?? 0) + p.speed * s.orbitSpeed * dt * 0.45;
          angles.set(p.id, a);
          mesh.position.set(Math.cos(a) * p.dist, 0, Math.sin(a) * p.dist);
        }
        mesh.rotation.y += dt * 0.5;
        if (p.id === s.selected) {
          selRing.position.copy(mesh.position);
          const sc = p.radius * 1.15 + Math.sin(now * 0.005) * 0.08;
          selRing.scale.setScalar(sc);
        }
      });

      if (earthAtmoMat) {
        const t = THREE.MathUtils.clamp((s.co2 - 280) / 520, 0, 1);
        earthAtmoMat.color.lerpColors(coolCol, hotCol, t);
        earthAtmoMat.opacity = 0.24 + t * 0.32;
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      themeRig.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="astronomy"
        levels={ASTRO_LEVELS}
        activeId={currentLevel.id}
        doneIds={doneIds}
        accent="#34D399"
        onSelect={(id) => {
          setActiveLevelId(id);
          setJustCleared(false);
        }}
      />

      <div className="relative w-full h-[68vh] min-h-[430px] max-h-[720px] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl select-none">
        <div ref={mountRef} className="absolute inset-0" />

        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-950/90 border border-emerald-400/40 px-3 py-1.5 text-xs font-black tabular-nums text-white">
            <span className="text-emerald-300">{selected.toUpperCase()}</span>
            <span className="text-white/25">|</span>
            <span className={co2 >= 600 ? 'text-rose-400' : 'text-cyan-300'}>{co2} ppm</span>
            <span className="text-white/25">|</span>
            <span className="text-amber-300">{tempC}°C</span>
          </div>

          <div
            className={`flex flex-wrap items-center justify-end gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black ${
              justCleared || doneIds.includes(currentLevel.id)
                ? 'bg-emerald-950/92 border-emerald-400 text-emerald-300'
                : 'bg-slate-950/88 border-emerald-400/50 text-white'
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
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {PLANETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.06);
                      setSelected(p.id);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-black border cursor-pointer ${
                      selected === p.id
                        ? 'bg-emerald-400 border-emerald-200 text-slate-950'
                        : 'bg-slate-900 border-white/15 text-slate-200'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: p.color}} />
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                  <span className="text-[11px] font-black text-cyan-300 shrink-0">CO₂</span>
                  <input
                    type="range"
                    min={260}
                    max={800}
                    step={10}
                    value={co2}
                    onChange={(e) => setCo2(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-2 py-1">
                  {SPEEDS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setOrbitSpeed(sp)}
                      className={`rounded px-2 py-0.5 text-[11px] font-black cursor-pointer ${
                        orbitSpeed === sp ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      {sp}x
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
