import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {CheckCircle2, ChevronDown, ChevronUp, Fan, Lightbulb, Power} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {CIRCUIT_LEVELS, loadDoneLevels, saveDoneLevels} from '../../data/labLevels';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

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

const RESISTOR_OPTIONS = [100, 220, 470, 1000] as const;

export const CircuitLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState<string>(CIRCUIT_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('circuit'));
  const [justCleared, setJustCleared] = useState(false);

  const [voltage, setVoltage] = useState<number>(9);
  const [switchClosed, setSwitchClosed] = useState<boolean>(false);
  const [resistance, setResistance] = useState<number>(470);
  const [fanEnabled, setFanEnabled] = useState<boolean>(true);
  const [ledColor, setLedColor] = useState<string>('#22D3EE');
  const [dockOpen, setDockOpen] = useState(true);

  const currentLevel = CIRCUIT_LEVELS.find((l) => l.id === activeLevelId) ?? CIRCUIT_LEVELS[0];
  const roomThemeRef = useRef<((id: string, idx: number) => void) | null>(null);
  useEffect(() => {
    const idx = CIRCUIT_LEVELS.findIndex((l) => l.id === activeLevelId);
    roomThemeRef.current?.(activeLevelId, Math.max(0, idx));
  }, [activeLevelId]);

  const effectiveR = resistance + (fanEnabled ? 120 : 0);
  const currentMa = switchClosed ? Math.max(0, ((voltage - 2.0) / effectiveR) * 1000) : 0;
  const isOverloaded = currentMa > 28;
  const isLit = switchClosed && currentMa >= 2.5 && !isOverloaded;
  const powerMw = switchClosed ? voltage * currentMa : 0;

  const stateRef = useRef({
    switchClosed,
    currentMa,
    isLit,
    isOverloaded,
    fanEnabled,
    ledColor,
    celebrateTimer: 0,
  });

  useEffect(() => {
    stateRef.current.switchClosed = switchClosed;
    stateRef.current.currentMa = currentMa;
    stateRef.current.isLit = isLit;
    stateRef.current.isOverloaded = isOverloaded;
    stateRef.current.fanEnabled = fanEnabled;
    stateRef.current.ledColor = ledColor;
  }, [switchClosed, currentMa, isLit, isOverloaded, fanEnabled, ledColor]);

  // Automatic 3D level completion check
  useEffect(() => {
    if (justCleared) return;
    if (switchClosed !== currentLevel.needSwitch) return;
    if (currentLevel.needVoltage !== undefined && voltage !== currentLevel.needVoltage) return;
    if (currentLevel.needResistance !== undefined && resistance !== currentLevel.needResistance) return;
    if (currentLevel.needFan !== undefined && fanEnabled !== currentLevel.needFan) return;
    if (currentLevel.needLedColor !== undefined && ledColor !== currentLevel.needLedColor) return;
    if (currentLevel.requireOverload !== undefined && isOverloaded !== currentLevel.requireOverload) return;
    if (currentLevel.minMa !== undefined && currentMa < currentLevel.minMa) return;
    if (currentLevel.maxMa !== undefined && currentMa > currentLevel.maxMa) return;
    if (currentLevel.minMw !== undefined && powerMw < currentLevel.minMw) return;

    soundEngine.playCelebrate();
    stateRef.current.celebrateTimer = 1.25;
    setJustCleared(true);
    if (!doneIds.includes(currentLevel.id)) {
      const next = [...doneIds, currentLevel.id];
      setDoneIds(next);
      saveDoneLevels('circuit', next);
    }
    const idx = CIRCUIT_LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (idx >= 0 && idx < CIRCUIT_LEVELS.length - 1) {
      const t = window.setTimeout(() => {
        setActiveLevelId(CIRCUIT_LEVELS[idx + 1].id);
        setJustCleared(false);
      }, 900);
      return () => window.clearTimeout(t);
    }
  }, [
    switchClosed,
    voltage,
    resistance,
    fanEnabled,
    ledColor,
    currentMa,
    powerMw,
    isOverloaded,
    currentLevel,
    justCleared,
    doneIds,
  ]);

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
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131110');
    scene.fog = new THREE.Fog('#131110', 14, 30);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.88;

    const disposables: Array<{dispose: () => void}> = [envTarget, pmrem];

    scene.add(new THREE.HemisphereLight('#FEF3C7', '#1E293B', 0.9));
    const key = new THREE.DirectionalLight('#FFFBEB', 2.2);
    key.position.set(5, 8, 5);
    scene.add(key);
    const coolRim = new THREE.DirectionalLight('#38BDF8', 0.9);
    coolRim.position.set(-5, 5, -6);
    scene.add(coolRim);

    const ledPointLight = new THREE.PointLight('#22D3EE', 0, 7);
    ledPointLight.position.set(2.1, 1.35, -0.4);
    scene.add(ledPointLight);

    const themeRig = createRoomThemeRig(scene, {radius: 5.5, floorY: 0.01, keyLight: key, fillLight: coolRim, subject: 'circuit'});
    disposables.push(themeRig);
    roomThemeRef.current = (id, idx) => themeRig.apply(pickRoomTheme(id, idx));
    roomThemeRef.current(activeLevelId, Math.max(0, CIRCUIT_LEVELS.findIndex((l) => l.id === activeLevelId)));

    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 60);
    camera.position.set(0.2, 5.4, 7.6);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.09;
    controls.target.set(0, 0.7, 0);
    controls.minDistance = 4;
    controls.maxDistance = 13;
    controls.update();

    const woodMat = new THREE.MeshStandardMaterial({color: '#5C3A21', roughness: 0.72, metalness: 0.05});
    const benchGeo = new THREE.BoxGeometry(12, 0.45, 7);
    const bench = new THREE.Mesh(benchGeo, woodMat);
    bench.position.y = -0.22;
    scene.add(bench);

    const boardMat = new THREE.MeshStandardMaterial({color: '#E2E8F0', roughness: 0.55});
    const boardGeo = new THREE.BoxGeometry(7.2, 0.28, 3.6);
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.set(0, 0.14, 0);
    scene.add(board);

    const batBodyMat = new THREE.MeshStandardMaterial({color: '#1E293B', roughness: 0.36, metalness: 0.35});
    const batCapMat = new THREE.MeshStandardMaterial({color: '#D97706', roughness: 0.28, metalness: 0.65});
    const batGeo = new THREE.BoxGeometry(1.1, 1.35, 1.5);
    const battery = new THREE.Mesh(batGeo, batBodyMat);
    battery.position.set(-2.5, 0.96, 0);
    const batTopGeo = new THREE.BoxGeometry(1.12, 0.25, 1.52);
    const batTop = new THREE.Mesh(batTopGeo, batCapMat);
    batTop.position.set(-2.5, 1.7, 0);
    scene.add(battery, batTop);

    const switchBaseGeo = new THREE.BoxGeometry(1.0, 0.32, 0.65);
    const switchBase = new THREE.Mesh(switchBaseGeo, batBodyMat);
    switchBase.position.set(-0.6, 0.44, 0.95);
    const leverGeo = new THREE.BoxGeometry(0.16, 0.62, 0.16);
    const leverMat = new THREE.MeshStandardMaterial({color: '#CBD5E1', roughness: 0.2, metalness: 0.9});
    const switchLever = new THREE.Mesh(leverGeo, leverMat);
    switchLever.position.set(-0.6, 0.78, 0.95);
    scene.add(switchBase, switchLever);

    const resGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.25, 12);
    const resMat = new THREE.MeshStandardMaterial({color: '#FDE68A', roughness: 0.55});
    const resBody = new THREE.Mesh(resGeo, resMat);
    resBody.rotation.z = Math.PI / 2;
    resBody.position.set(-0.3, 0.62, -0.9);
    scene.add(resBody);

    const bandGeo = new THREE.CylinderGeometry(0.255, 0.255, 0.11, 12);
    bandGeo.rotateZ(Math.PI / 2);
    ['#EF4444', '#A855F7', '#B45309', '#FACC15'].forEach((col, i) => {
      const bm = new THREE.MeshStandardMaterial({color: col, roughness: 0.4});
      const b = new THREE.Mesh(bandGeo, bm);
      b.position.set(-0.65 + i * 0.24, 0.62, -0.9);
      scene.add(b);
      disposables.push(bm);
    });

    const ledMat = new THREE.MeshPhysicalMaterial({
      color: '#22D3EE',
      emissive: '#22D3EE',
      emissiveIntensity: 0.2,
      roughness: 0.12,
      transparent: true,
      opacity: 0.92,
      clearcoat: 1.0,
    });
    const ledDomeGeo = new THREE.SphereGeometry(0.45, 16, 12);
    const ledDome = new THREE.Mesh(ledDomeGeo, ledMat);
    ledDome.position.set(2.1, 1.15, -0.45);
    const ledBaseGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.22, 16);
    const ledBase = new THREE.Mesh(ledBaseGeo, batBodyMat);
    ledBase.position.set(2.1, 0.55, -0.45);
    scene.add(ledDome, ledBase);

    const motorGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.55, 12);
    const motorHousing = new THREE.Mesh(motorGeo, batBodyMat);
    motorHousing.position.set(1.65, 0.56, 0.95);
    const fanHub = new THREE.Group();
    fanHub.position.set(1.65, 0.95, 0.95);
    const bladeMat = new THREE.MeshStandardMaterial({color: '#F59E0B', roughness: 0.35});
    const bladeGeo = new THREE.BoxGeometry(0.95, 0.06, 0.2);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.rotation.y = (i * Math.PI) / 2;
      fanHub.add(blade);
    }
    scene.add(motorHousing, fanHub);

    const copperMat = new THREE.MeshStandardMaterial({color: '#EA580C', roughness: 0.25, metalness: 0.85});
    const wirePaths = [
      [new THREE.Vector3(-2.5, 1.65, -0.4), new THREE.Vector3(-1.8, 1.2, -0.9), new THREE.Vector3(-0.92, 0.62, -0.9)],
      [new THREE.Vector3(0.32, 0.62, -0.9), new THREE.Vector3(1.2, 0.65, -0.75), new THREE.Vector3(2.1, 0.6, -0.45)],
      [new THREE.Vector3(2.1, 0.5, -0.1), new THREE.Vector3(1.9, 0.42, 0.45), new THREE.Vector3(1.65, 0.55, 0.95)],
      [new THREE.Vector3(1.25, 0.52, 0.95), new THREE.Vector3(0.3, 0.45, 0.95), new THREE.Vector3(-0.15, 0.45, 0.95)],
      [new THREE.Vector3(-1.05, 0.45, 0.95), new THREE.Vector3(-2.0, 0.6, 0.85), new THREE.Vector3(-2.5, 1.5, 0.4)],
    ];
    wirePaths.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 12, 0.055, 6, false);
      scene.add(new THREE.Mesh(geo, copperMat));
      disposables.push(geo);
    });

    const dotCount = 16;
    const electronMeshes: THREE.Mesh[] = [];
    const loopCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-2.5, 1.65, -0.4),
        new THREE.Vector3(-0.3, 0.72, -0.9),
        new THREE.Vector3(2.1, 0.72, -0.45),
        new THREE.Vector3(1.65, 0.68, 0.95),
        new THREE.Vector3(-0.6, 0.56, 0.95),
        new THREE.Vector3(-2.5, 1.55, 0.4),
      ],
      true,
    );
    const dotGeo = new THREE.SphereGeometry(0.08, 6, 6);
    const dotMat = new THREE.MeshBasicMaterial({color: '#38BDF8'});
    for (let i = 0; i < dotCount; i++) {
      const dm = new THREE.Mesh(dotGeo, dotMat);
      scene.add(dm);
      electronMeshes.push(dm);
    }

    const haloGeo = new THREE.TorusGeometry(2.6, 0.08, 8, 32);
    const haloMat = new THREE.MeshBasicMaterial({color: '#34D399', transparent: true, opacity: 0});
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.1, 0);
    halo.visible = false;
    scene.add(halo);

    disposables.push(
      woodMat,
      benchGeo,
      boardMat,
      boardGeo,
      batBodyMat,
      batCapMat,
      batGeo,
      batTopGeo,
      switchBaseGeo,
      leverGeo,
      leverMat,
      resGeo,
      resMat,
      bandGeo,
      ledMat,
      ledDomeGeo,
      ledBaseGeo,
      motorGeo,
      bladeMat,
      bladeGeo,
      copperMat,
      dotGeo,
      dotMat,
      haloGeo,
      haloMat,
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

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let ePhase = 0;
    const _pt = new THREE.Vector3();
    const burnoutColor = new THREE.Color('#1F2937');
    const overloadEmissive = new THREE.Color('#EF4444');
    const activeColor = new THREE.Color();

    const afterDraw = (fn: (ts: number) => void) => {
      rafId = window.setTimeout(() => fn(performance.now()), 80);
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.002, (now - lastTs) / 1000));
      lastTs = now;
      const s = stateRef.current;

      const targetRot = s.switchClosed ? 0.38 : -0.45;
      switchLever.rotation.z = THREE.MathUtils.damp(switchLever.rotation.z, targetRot, 14, dt);

      activeColor.set(s.ledColor);
      ledMat.color.copy(s.isOverloaded ? burnoutColor : activeColor);
      if (s.isLit) {
        const bright = Math.min(2.6, s.currentMa / 8.5);
        ledMat.emissive.copy(activeColor);
        ledMat.emissiveIntensity = bright;
        ledPointLight.color.copy(activeColor);
        ledPointLight.intensity = bright * 2.2;
      } else if (s.isOverloaded) {
        ledMat.emissive.copy(overloadEmissive);
        ledMat.emissiveIntensity = 0.6 + Math.sin(now * 0.04) * 0.5;
        ledPointLight.intensity = 0;
      } else {
        ledMat.emissiveIntensity = 0.08;
        ledPointLight.intensity = 0;
      }

      fanHub.visible = s.fanEnabled;
      if (s.fanEnabled && s.switchClosed && s.currentMa > 0.5) {
        fanHub.rotation.y += dt * Math.min(28, s.currentMa * 0.9);
      }

      const flowOn = s.switchClosed && s.currentMa > 0.5;
      if (flowOn) {
        ePhase = (ePhase + dt * Math.min(0.65, s.currentMa * 0.015)) % 1;
      }
      for (let i = 0; i < dotCount; i++) {
        const m = electronMeshes[i];
        m.visible = flowOn;
        if (flowOn) {
          loopCurve.getPointAt((ePhase + i / dotCount) % 1, _pt);
          m.position.copy(_pt);
        }
      }

      if (s.celebrateTimer > 0) {
        s.celebrateTimer = Math.max(0, s.celebrateTimer - dt);
        halo.visible = true;
        const p = 1 - s.celebrateTimer / 1.25;
        halo.scale.setScalar(0.8 + p * 0.6);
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
      controls.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="circuit"
        levels={CIRCUIT_LEVELS}
        activeId={currentLevel.id}
        doneIds={doneIds}
        accent="#F59E0B"
        onSelect={(id) => {
          setActiveLevelId(id);
          setJustCleared(false);
        }}
      />

      <div className="relative w-full h-[68vh] min-h-[430px] max-h-[720px] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl select-none">
        <div ref={mountRef} className="absolute inset-0" />

        {/* Live Numeric Readout & Icon-Only Target Chips (ZERO sentences) */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-950/92 border border-amber-400/40 px-3 py-1.5 text-xs font-black tabular-nums">
            <span className="text-amber-300">{voltage}V</span>
            <span className="text-white/25">|</span>
            <span className="text-cyan-300">{effectiveR}Ω</span>
            <span className="text-white/25">|</span>
            <span className={isOverloaded ? 'text-rose-400' : 'text-emerald-300'}>
              {currentMa.toFixed(1)} mA
            </span>
            <span className="hidden sm:inline text-white/25">|</span>
            <span className="hidden sm:inline text-slate-300">{powerMw.toFixed(0)} mW</span>
          </div>

          <div
            className={`flex flex-wrap items-center justify-end gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black ${
              justCleared || doneIds.includes(currentLevel.id)
                ? 'bg-emerald-950/92 border-emerald-400 text-emerald-300'
                : 'bg-slate-950/88 border-amber-400/50 text-white'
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

        {/* Collapsible Bottom Circuit Dock */}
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
            <div className="w-full max-w-3xl rounded-2xl bg-slate-950/92 border border-white/15 p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xl">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.05);
                    setSwitchClosed((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-black border cursor-pointer ${
                    switchClosed
                      ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                      : 'bg-slate-800 border-white/15 text-slate-200'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{switchClosed ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.0);
                    setFanEnabled((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-black border cursor-pointer ${
                    fanEnabled
                      ? 'bg-amber-400 border-amber-200 text-slate-950'
                      : 'bg-slate-800 border-white/15 text-slate-200'
                  }`}
                >
                  <Fan className="w-3.5 h-3.5" />
                  <span>{fanEnabled ? 'ON' : 'OFF'}</span>
                </button>

                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-2 py-1">
                  {[5, 9, 12].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVoltage(v)}
                      className={`rounded px-1.5 py-0.5 text-[11px] font-black cursor-pointer ${
                        voltage === v ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      {v}V
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-2 py-1">
                  {RESISTOR_OPTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setResistance(r)}
                      className={`rounded px-1.5 py-0.5 text-[11px] font-black cursor-pointer ${
                        resistance === r ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'
                      }`}
                    >
                      {r}Ω
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-2 py-1">
                  <Lightbulb className="w-3 h-3 text-slate-300" />
                  {['#22D3EE', '#22C55E', '#F43F5E', '#FACC15'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`LED ${c}`}
                      onClick={() => setLedColor(c)}
                      style={{backgroundColor: c}}
                      className={`w-4 h-4 rounded-full border-2 cursor-pointer ${
                        ledColor === c ? 'border-white scale-110' : 'border-transparent'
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
