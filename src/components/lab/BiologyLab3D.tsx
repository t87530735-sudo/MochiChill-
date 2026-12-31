import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {CheckCircle2, ChevronDown, ChevronUp, Layers, RotateCcw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {
  BIO_LEVELS,
  ORGAN_BADGE,
  loadDoneLevels,
  saveDoneLevels,
  type OrganId,
} from '../../data/labLevels';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

const ORGAN_IDS: OrganId[] = ['brain', 'heart', 'lungs', 'liver', 'stomach', 'kidneys'];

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

export const BiologyLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState<string>(BIO_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('biology'));
  const [stepIdx, setStepIdx] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [justCleared, setJustCleared] = useState(false);
  const [showRibs, setShowRibs] = useState(true);
  const [lastPicked, setLastPicked] = useState<OrganId>('heart');
  const [dockOpen, setDockOpen] = useState(true);

  const currentLevel = BIO_LEVELS.find((l) => l.id === activeLevelId) ?? BIO_LEVELS[0];
  const roomThemeRef = useRef<((id: string, idx: number) => void) | null>(null);
  useEffect(() => {
    const idx = BIO_LEVELS.findIndex((l) => l.id === activeLevelId);
    roomThemeRef.current?.(activeLevelId, Math.max(0, idx));
  }, [activeLevelId]);

  const refs = useRef({
    targetOrgan: currentLevel.sequence[0] as OrganId,
    lastPicked: 'heart' as OrganId,
    showRibs: true,
    celebrateTimer: 0,
  });

  useEffect(() => {
    refs.current.targetOrgan = currentLevel.sequence[Math.min(stepIdx, currentLevel.sequence.length - 1)];
    refs.current.lastPicked = lastPicked;
    refs.current.showRibs = showRibs;
  }, [currentLevel, stepIdx, lastPicked, showRibs]);

  const selectLevel = (id: string) => {
    setActiveLevelId(id);
    setStepIdx(0);
    setJustCleared(false);
    setWrongFlash(false);
  };

  const handleOrganPickRef = useRef<(id: OrganId) => void>(() => {});
  handleOrganPickRef.current = (id: OrganId) => {
    setLastPicked(id);
    if (justCleared) return;

    const ribsOk =
      (!currentLevel.requireRibsHidden || !showRibs) &&
      (!currentLevel.requireRibsShown || showRibs);
    const expected = currentLevel.sequence[stepIdx];

    if (!ribsOk) {
      soundEngine.playUiTap(0.75);
      setWrongFlash(true);
      window.setTimeout(() => setWrongFlash(false), 320);
      return;
    }

    if (id === expected) {
      const nextStep = stepIdx + 1;
      if (nextStep >= currentLevel.sequence.length) {
        soundEngine.playCelebrate();
        refs.current.celebrateTimer = 1.3;
        setJustCleared(true);
        setStepIdx(nextStep);
        if (!doneIds.includes(currentLevel.id)) {
          const nextDone = [...doneIds, currentLevel.id];
          setDoneIds(nextDone);
          saveDoneLevels('biology', nextDone);
        }
        const idx = BIO_LEVELS.findIndex((l) => l.id === currentLevel.id);
        if (idx >= 0 && idx < BIO_LEVELS.length - 1) {
          window.setTimeout(() => {
            setActiveLevelId(BIO_LEVELS[idx + 1].id);
            setStepIdx(0);
            setJustCleared(false);
          }, 850);
        }
      } else {
        soundEngine.playUiTap(1.22);
        setStepIdx(nextStep);
      }
    } else {
      soundEngine.playUiTap(0.75);
      setWrongFlash(true);
      window.setTimeout(() => setWrongFlash(false), 320);
    }
  };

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
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E1624');
    scene.fog = new THREE.Fog('#0E1624', 12, 28);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.85;

    const disposables: Array<{dispose: () => void}> = [envTarget, pmrem];

    scene.add(new THREE.HemisphereLight('#E0F2FE', '#0F172A', 0.95));
    const key = new THREE.DirectionalLight('#FFFFFF', 2.2);
    key.position.set(4, 7, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#FB7185', 1.0);
    rim.position.set(-5, 4, -5);
    scene.add(rim);

    const themeRig = createRoomThemeRig(scene, {radius: 5.0, floorY: 0.01, keyLight: key, fillLight: rim, subject: 'biology'});
    disposables.push(themeRig);
    roomThemeRef.current = (id, idx) => themeRig.apply(pickRoomTheme(id, idx));
    roomThemeRef.current(activeLevelId, Math.max(0, BIO_LEVELS.findIndex((l) => l.id === activeLevelId)));

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    camera.position.set(0, 3.2, 7.6);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.09;
    controls.target.set(0, 2.7, 0);
    controls.minDistance = 4;
    controls.maxDistance = 12;
    controls.update();

    const pedMat = new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.35, metalness: 0.72});
    const pedGeo = new THREE.CylinderGeometry(1.7, 1.95, 0.45, 24);
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = 0.22;
    scene.add(pedestal);
    disposables.push(pedMat, pedGeo);

    const torsoShellMat = new THREE.MeshPhysicalMaterial({
      color: '#BAE6FD',
      roughness: 0.2,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const torsoGeo = new THREE.CapsuleGeometry(1.15, 2.4, 8, 18);
    const torso = new THREE.Mesh(torsoGeo, torsoShellMat);
    torso.position.set(0, 2.6, 0);
    scene.add(torso);
    const headGeo = new THREE.SphereGeometry(0.66, 16, 12);
    const headShell = new THREE.Mesh(headGeo, torsoShellMat);
    headShell.position.set(0, 4.7, 0);
    scene.add(headShell);
    disposables.push(torsoShellMat, torsoGeo, headGeo);

    const pickables: THREE.Object3D[] = [];
    const organMats = new Map<OrganId, THREE.MeshPhysicalMaterial>();

    const makeOrganMat = (id: OrganId, hex: string) => {
      const m = new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.65,
        clearcoatRoughness: 0.2,
      });
      organMats.set(id, m);
      disposables.push(m);
      return m;
    };

    const tagOrgan = (obj: THREE.Object3D, id: OrganId) => {
      obj.userData.organId = id;
      pickables.push(obj);
    };

    const brainMat = makeOrganMat('brain', '#F9A8D4');
    const brainGeo = new THREE.SphereGeometry(0.36, 14, 12);
    const bl = new THREE.Mesh(brainGeo, brainMat);
    bl.scale.set(0.85, 0.9, 1.15);
    bl.position.set(-0.18, 4.74, 0.02);
    const br = bl.clone();
    br.position.x = 0.18;
    scene.add(bl, br);
    tagOrgan(bl, 'brain');
    tagOrgan(br, 'brain');

    const lungMat = makeOrganMat('lungs', '#FB7185');
    const lungGeo = new THREE.CapsuleGeometry(0.36, 0.72, 8, 14);
    const lungL = new THREE.Mesh(lungGeo, lungMat);
    lungL.position.set(-0.52, 3.05, 0.04);
    const lungR = lungL.clone();
    lungR.position.x = 0.52;
    scene.add(lungL, lungR);
    tagOrgan(lungL, 'lungs');
    tagOrgan(lungR, 'lungs');

    const heartMat = makeOrganMat('heart', '#E11D48');
    const heartGeo = new THREE.SphereGeometry(0.34, 14, 12);
    const heart = new THREE.Mesh(heartGeo, heartMat);
    heart.scale.set(0.95, 1.15, 0.9);
    heart.position.set(0.14, 2.98, 0.36);
    scene.add(heart);
    tagOrgan(heart, 'heart');

    const liverMat = makeOrganMat('liver', '#9A3412');
    const liverGeo = new THREE.BoxGeometry(0.88, 0.44, 0.52);
    const liver = new THREE.Mesh(liverGeo, liverMat);
    liver.position.set(-0.28, 2.25, 0.25);
    liver.rotation.z = 0.15;
    scene.add(liver);
    tagOrgan(liver, 'liver');

    const stomachMat = makeOrganMat('stomach', '#F59E0B');
    const stomachGeo = new THREE.TorusGeometry(0.28, 0.16, 10, 16, Math.PI * 1.25);
    const stomach = new THREE.Mesh(stomachGeo, stomachMat);
    stomach.position.set(0.32, 2.15, 0.22);
    stomach.rotation.z = -1.6;
    scene.add(stomach);
    tagOrgan(stomach, 'stomach');

    const kidneyMat = makeOrganMat('kidneys', '#7C2D12');
    const kidneyGeo = new THREE.CapsuleGeometry(0.14, 0.24, 6, 10);
    const kL = new THREE.Mesh(kidneyGeo, kidneyMat);
    kL.position.set(-0.42, 1.85, -0.32);
    const kR = kL.clone();
    kR.position.x = 0.42;
    scene.add(kL, kR);
    tagOrgan(kL, 'kidneys');
    tagOrgan(kR, 'kidneys');

    const boneMat = new THREE.MeshStandardMaterial({color: '#F1F5F9', roughness: 0.45, metalness: 0.05});
    const ribGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const rg = new THREE.TorusGeometry(0.92 - Math.abs(i - 2.5) * 0.06, 0.05, 6, 18, Math.PI * 1.35);
      const rib = new THREE.Mesh(rg, boneMat);
      rib.position.set(0, 2.58 + i * 0.18, 0.02);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = Math.PI * 0.82;
      ribGroup.add(rib);
      disposables.push(rg);
    }
    const sternumGeo = new THREE.BoxGeometry(0.18, 1.12, 0.08);
    const sternum = new THREE.Mesh(sternumGeo, boneMat);
    sternum.position.set(0, 3.02, 0.94);
    ribGroup.add(sternum);
    scene.add(ribGroup);

    const haloGeo = new THREE.TorusGeometry(1.75, 0.06, 8, 28);
    const haloMat = new THREE.MeshBasicMaterial({color: '#34D399', transparent: true, opacity: 0});
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 2.6, 0);
    halo.visible = false;
    scene.add(halo);

    disposables.push(
      brainGeo,
      lungGeo,
      heartGeo,
      liverGeo,
      stomachGeo,
      kidneyGeo,
      boneMat,
      sternumGeo,
      haloGeo,
      haloMat,
    );

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const oid = hits[0].object.userData.organId as OrganId | undefined;
        if (oid) handleOrganPickRef.current(oid);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      const nw = Math.max(320, container.clientWidth);
      const nh = Math.max(260, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    if (!isSoftwareGl) renderer.compile(scene, camera);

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
      const r = refs.current;

      const beat = 1 + Math.pow(Math.max(0, Math.sin(tSec * 4.8)), 6) * 0.14;
      heart.scale.set(0.95 * beat, 1.15 * beat, 0.9 * beat);

      const breath = 1 + Math.sin(tSec * 1.9) * 0.08;
      lungL.scale.set(breath, 1 + (breath - 1) * 0.4, breath);
      lungR.scale.set(breath, 1 + (breath - 1) * 0.4, breath);

      ribGroup.visible = r.showRibs;
      const targetRibY = r.showRibs ? 0 : 0.8;
      ribGroup.position.y = THREE.MathUtils.damp(ribGroup.position.y, targetRibY, 8, dt);

      organMats.forEach((mat, id) => {
        const isTarget = r.targetOrgan === id;
        mat.emissive.set(isTarget ? mat.color.getHex() : 0x000000);
        mat.emissiveIntensity = isTarget ? 0.35 + Math.sin(tSec * 5.2) * 0.18 : 0;
      });

      if (r.celebrateTimer > 0) {
        r.celebrateTimer = Math.max(0, r.celebrateTimer - dt);
        halo.visible = true;
        const p = 1 - r.celebrateTimer / 1.3;
        halo.scale.setScalar(0.85 + p * 0.75);
        haloMat.opacity = (1 - p) * 0.95;
      } else {
        halo.visible = false;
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="biology"
        levels={BIO_LEVELS}
        activeId={currentLevel.id}
        doneIds={doneIds}
        accent="#F43F5E"
        onSelect={selectLevel}
      />

      <div className="relative w-full h-[68vh] min-h-[430px] max-h-[720px] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl select-none">
        <div ref={mountRef} className="absolute inset-0" />

        {/* Icon-Only Level Progress HUD (ZERO text) */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="rounded-xl bg-slate-950/88 border border-white/15 px-3 py-1.5 text-xs font-black tabular-nums text-rose-300">
            G{currentLevel.grade}-L{currentLevel.level} · {Math.min(stepIdx, currentLevel.sequence.length)}/{currentLevel.sequence.length}
          </div>

          <div
            className={`flex flex-wrap items-center justify-end gap-1 rounded-xl border px-2.5 py-1.5 text-sm font-black transition ${
              justCleared
                ? 'bg-emerald-950/92 border-emerald-400 text-emerald-300'
                : wrongFlash
                  ? 'bg-rose-950/95 border-rose-500 text-rose-200'
                  : 'bg-slate-950/88 border-rose-400/45 text-white'
            }`}
          >
            {justCleared && <CheckCircle2 className="w-4 h-4 text-emerald-400 mr-0.5" />}
            {currentLevel.requireRibsHidden && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${
                  !showRibs ? 'bg-emerald-500/30 text-emerald-300' : 'bg-white/12 text-amber-300'
                }`}
              >
                🩻✕
              </span>
            )}
            {currentLevel.requireRibsShown && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${
                  showRibs ? 'bg-emerald-500/30 text-emerald-300' : 'bg-white/12 text-amber-300'
                }`}
              >
                🩻✓
              </span>
            )}
            {currentLevel.sequence.map((org, idx) => (
              <span
                key={`${org}-${idx}`}
                className={`rounded-md px-1.5 py-0.5 text-sm leading-none ${
                  idx < stepIdx
                    ? 'bg-emerald-500/35 ring-1 ring-emerald-400'
                    : idx === stepIdx && !justCleared
                      ? 'bg-white/20 ring-1 ring-rose-300 scale-105'
                      : 'bg-white/10 opacity-60'
                }`}
              >
                {ORGAN_BADGE[org].emoji}
              </span>
            ))}
          </div>
        </div>

        {/* Collapsible Bottom Dock */}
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
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.0);
                    setShowRibs((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black border cursor-pointer ${
                    showRibs
                      ? 'bg-slate-200 border-white text-slate-950'
                      : 'bg-slate-800 border-white/15 text-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{showRibs ? '🩻 ON' : '🩻 OFF'}</span>
                </button>
                <button
                  type="button"
                  aria-label="Reset"
                  onClick={() => {
                    soundEngine.playUiTap(0.92);
                    setStepIdx(0);
                    setJustCleared(false);
                  }}
                  className="inline-flex items-center justify-center rounded-lg bg-slate-800 border border-white/15 w-9 h-8 text-rose-300 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {ORGAN_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleOrganPickRef.current(id)}
                    className={`rounded-xl border py-2 text-lg leading-none cursor-pointer transition active:scale-95 ${
                      lastPicked === id
                        ? 'bg-rose-950 border-rose-400'
                        : 'bg-slate-900 border-white/15 hover:border-white/40'
                    }`}
                  >
                    {ORGAN_BADGE[id].emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
