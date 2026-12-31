import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {CheckCircle2, ChevronDown, ChevronUp, RotateCcw, Sparkles} from 'lucide-react';
import {loadDoneLevels, saveDoneLevels} from '../../data/labLevels';
import {MUSIC_COLORS, MUSIC_LEVELS, MUSIC_NOTE_NAMES} from '../../data/extraLabLevels';
import {LabLevelBar} from './LabLevelBar';
import {createRoomThemeRig, pickRoomTheme} from './LabRoomBackdrop';

const FREQS = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];

function playTone(freq: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.58);
    window.setTimeout(() => void ctx.close().catch(() => {}), 700);
  } catch {
    // ignore audio errors
  }
}

export const MusicArtLab3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeLevelId, setActiveLevelId] = useState(MUSIC_LEVELS[0].id);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneLevels('music'));
  const [stepIdx, setStepIdx] = useState(0);
  const [justCleared, setJustCleared] = useState(false);
  const [mode, setMode] = useState<'bars' | 'prism'>('bars');
  const [dockOpen, setDockOpen] = useState(true);

  const currentLevel = MUSIC_LEVELS.find((l) => l.id === activeLevelId) ?? MUSIC_LEVELS[0];
  const roomThemeRef = useRef<((id: string, idx: number) => void) | null>(null);
  useEffect(() => {
    const idx = MUSIC_LEVELS.findIndex((l) => l.id === activeLevelId);
    roomThemeRef.current?.(activeLevelId, Math.max(0, idx));
  }, [activeLevelId]);
  const barEnergyRef = useRef<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const stateRef = useRef({mode: 'bars' as 'bars' | 'prism', lastColor: '#EC4899', celebrateTimer: 0});

  useEffect(() => {
    stateRef.current.mode = mode;
  }, [mode]);

  const handlePlayNote = (noteIdx: number) => {
    playTone(FREQS[noteIdx]);
    barEnergyRef.current[noteIdx] = 1.0;
    stateRef.current.lastColor = MUSIC_COLORS[noteIdx];

    if (justCleared) return;
    if (currentLevel.needMode && mode !== currentLevel.needMode) return;
    const expected = currentLevel.sequence[stepIdx];
    if (noteIdx === expected) {
      const nextStep = stepIdx + 1;
      if (nextStep >= currentLevel.sequence.length) {
        stateRef.current.celebrateTimer = 1.25;
        setStepIdx(nextStep);
        setJustCleared(true);
        if (!doneIds.includes(currentLevel.id)) {
          const next = [...doneIds, currentLevel.id];
          setDoneIds(next);
          saveDoneLevels('music', next);
        }
        const idx = MUSIC_LEVELS.findIndex((l) => l.id === currentLevel.id);
        if (idx >= 0 && idx < MUSIC_LEVELS.length - 1) {
          window.setTimeout(() => {
            setActiveLevelId(MUSIC_LEVELS[idx + 1].id);
            setStepIdx(0);
            setJustCleared(false);
          }, 900);
        }
      } else {
        setStepIdx(nextStep);
      }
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
    scene.background = new THREE.Color('#130A1F');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.9;

    scene.add(new THREE.HemisphereLight('#F5D0FE', '#0F172A', 0.95));
    const key = new THREE.DirectionalLight('#FFFFFF', 2.2);
    key.position.set(4, 9, 6);
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    camera.position.set(0, 4.8, 10.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.target.set(0, 1.2, 0);
    controls.minDistance = 5;
    controls.maxDistance = 18;
    controls.update();

    const disposables: Array<{dispose: () => void}> = [envTarget, pmrem];
    const themeRig = createRoomThemeRig(scene, {radius: 6.5, floorY: -0.02, keyLight: key, subject: 'music'});
    disposables.push(themeRig);
    roomThemeRef.current = (id, idx) => themeRig.apply(pickRoomTheme(id, idx));
    roomThemeRef.current(activeLevelId, Math.max(0, MUSIC_LEVELS.findIndex((l) => l.id === activeLevelId)));

    // 8 glowing 3D marimba/synth bars
    const barMeshes: THREE.Mesh[] = [];
    const barMats: THREE.MeshPhysicalMaterial[] = [];
    const barGeo = new THREE.BoxGeometry(0.76, 1.0, 2.2);
    disposables.push(barGeo);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.MeshPhysicalMaterial({
        color: MUSIC_COLORS[i],
        emissive: MUSIC_COLORS[i],
        emissiveIntensity: 0.25,
        roughness: 0.18,
        clearcoat: 0.9,
      });
      const mesh = new THREE.Mesh(barGeo, m);
      mesh.position.set(-3.5 + i * 1.0, 0.5, 0);
      scene.add(mesh);
      barMeshes.push(mesh);
      barMats.push(m);
      disposables.push(m);
    }

    // Orbiting Art Color Prism
    const prismGeo = new THREE.OctahedronGeometry(1.15, 0);
    const prismMat = new THREE.MeshPhysicalMaterial({
      color: '#EC4899',
      emissive: '#EC4899',
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.3,
      clearcoat: 1.0,
    });
    const prism = new THREE.Mesh(prismGeo, prismMat);
    prism.position.set(0, 3.3, 0);
    scene.add(prism);
    disposables.push(prismGeo, prismMat);

    const haloGeo = new THREE.TorusGeometry(2.8, 0.07, 8, 32);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({color: '#34D399', transparent: true, opacity: 0});
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 0.2;
    halo.visible = false;
    scene.add(halo);
    disposables.push(haloGeo, haloMat);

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

      for (let i = 0; i < 8; i++) {
        barEnergyRef.current[i] = Math.max(0, barEnergyRef.current[i] - dt * 2.4);
        const e = barEnergyRef.current[i];
        const baseH = 0.55 + i * 0.14;
        const curH = baseH + e * 2.1;
        barMeshes[i].scale.y = curH;
        barMeshes[i].position.y = curH * 0.5;
        barMats[i].emissiveIntensity = 0.22 + e * 2.1;
      }

      prism.visible = s.mode === 'prism';
      if (prism.visible) {
        prism.rotation.y += dt * 1.4;
        prism.rotation.x += dt * 0.7;
        targetCol.set(s.lastColor);
        prismMat.color.lerp(targetCol, Math.min(1, 8 * dt));
        prismMat.emissive.copy(prismMat.color);
      }

      if (s.celebrateTimer > 0) {
        s.celebrateTimer = Math.max(0, s.celebrateTimer - dt);
        halo.visible = true;
        const p = 1 - s.celebrateTimer / 1.25;
        halo.scale.setScalar(0.8 + p * 0.7);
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
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="space-y-3">
      <LabLevelBar
        subject="music"
        levels={MUSIC_LEVELS}
        activeId={currentLevel.id}
        doneIds={doneIds}
        accent="#EC4899"
        onSelect={(id) => {
          setActiveLevelId(id);
          setStepIdx(0);
          setJustCleared(false);
        }}
      />

      <div className="relative w-full h-[68vh] min-h-[430px] max-h-[720px] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl select-none">
        <div ref={mountRef} className="absolute inset-0" />

        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="rounded-xl bg-slate-950/90 border border-pink-400/40 px-3 py-1.5 text-xs font-black tabular-nums text-pink-300">
            G{currentLevel.grade}-L{currentLevel.level} · {Math.min(stepIdx, currentLevel.sequence.length)}/{currentLevel.sequence.length}
          </div>

          <div
            className={`flex flex-wrap items-center justify-end gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black ${
              justCleared
                ? 'bg-emerald-950/92 border-emerald-400 text-emerald-300'
                : 'bg-slate-950/88 border-pink-400/50 text-white'
            }`}
          >
            {justCleared && <CheckCircle2 className="w-4 h-4 text-emerald-400 mr-0.5" />}
            {currentLevel.needMode === 'prism' && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${
                  mode === 'prism' ? 'bg-emerald-500/35 text-emerald-300' : 'bg-white/12 text-amber-300'
                }`}
              >
                ◆ Prism
              </span>
            )}
            {currentLevel.sequence.map((n, idx) => (
              <span
                key={`${n}-${idx}`}
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${
                  idx < stepIdx
                    ? 'bg-emerald-500/35 text-emerald-200'
                    : idx === stepIdx && !justCleared
                      ? 'bg-white text-slate-950'
                      : 'bg-white/10 text-slate-300'
                }`}
              >
                {MUSIC_NOTE_NAMES[n]}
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
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setMode((m) => (m === 'bars' ? 'prism' : 'bars'))}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black border cursor-pointer ${
                    mode === 'prism'
                      ? 'bg-pink-400 border-pink-200 text-slate-950'
                      : 'bg-slate-800 border-white/15 text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{mode === 'prism' ? '◆ Prism' : '▮ Bars'}</span>
                </button>
                <button
                  type="button"
                  aria-label="Reset"
                  onClick={() => {
                    setStepIdx(0);
                    setJustCleared(false);
                  }}
                  className="inline-flex items-center justify-center rounded-lg bg-slate-800 border border-white/15 w-9 h-8 text-rose-300 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-8 gap-1">
                {MUSIC_NOTE_NAMES.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handlePlayNote(i)}
                    style={{backgroundColor: MUSIC_COLORS[i]}}
                    className="rounded-xl py-3 text-[11px] font-black text-slate-950 cursor-pointer active:scale-95 transition shadow"
                  >
                    {name}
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
