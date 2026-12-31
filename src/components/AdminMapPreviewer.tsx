import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {
  Compass,
  Eye,
  Flag,
  Layers,
  Map as MapIcon,
  RotateCcw,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {ArenaHazardZone, ArenaMapId, ArenaObstacle} from '../types/hub';
import {ARENA_MAP_IDS, ARENA_MAP_OPTIONS} from '../data/shopItems';
import {getCompiledTrack} from '../data/blockyRaceTracks';
import {
  SAIGON_ZOO_ZONES,
  ZOO_NPCS,
  ZOO_SPECIES,
  ZOO_UTILITY_POINTS,
  ZOO_WORLD_HALF,
} from '../data/saigonZooData';
import {detectSoftwareWebGL} from '../utils/cinematicTextures';

type PreviewGameId = 'blocky-race' | 'snake-vs-worm' | 'paper-io' | 'saigon-zoo';

const PREVIEW_GAMES: Array<{id: PreviewGameId; label: string; emoji: string}> = [
  {id: 'blocky-race', label: 'Blocky Race 3D', emoji: '🏎️'},
  {id: 'snake-vs-worm', label: 'Snake vs Worm', emoji: '🐍'},
  {id: 'paper-io', label: 'Paper.io 2', emoji: '🟩'},
  {id: 'saigon-zoo', label: 'Thảo Cầm Viên Co-op', emoji: '🦁'},
];

const MAP_THEME_BG: Record<ArenaMapId, {bg: string; grid: string; wall: string}> = {
  classic: {bg: '#133126', grid: 'rgba(167,243,208,0.14)', wall: '#10b981'},
  volcano: {bg: '#2b1111', grid: 'rgba(252,165,165,0.14)', wall: '#ef4444'},
  ice: {bg: '#0f2742', grid: 'rgba(186,230,253,0.18)', wall: '#38bdf8'},
  neon: {bg: '#090914', grid: 'rgba(192,132,252,0.18)', wall: '#a855f7'},
  sakura: {bg: '#2e1623', grid: 'rgba(249,168,212,0.18)', wall: '#f472b6'},
  swamp: {bg: '#1a2912', grid: 'rgba(190,242,100,0.14)', wall: '#84cc16'},
};

// Mirror exact server coordinates from snakeWormEngine.ts
function getSnakeLayout(mapId: ArenaMapId, big: boolean) {
  const W = big ? 1220 : 1000;
  const H = big ? 780 : 640;
  const cx = W / 2;
  const cy = H / 2;
  const obstacles: ArenaObstacle[] =
    mapId === 'volcano'
      ? [
          {x: cx, y: cy, r: 44},
          {x: W * 0.25, y: H * 0.3, r: 28},
          {x: W * 0.75, y: H * 0.7, r: 28},
        ]
      : mapId === 'ice'
        ? [
            {x: cx - 170, y: cy, r: 30},
            {x: cx + 170, y: cy, r: 30},
            {x: cx, y: cy - 140, r: 26},
            {x: cx, y: cy + 140, r: 26},
          ]
        : mapId === 'neon'
          ? [
              {x: W * 0.22, y: cy, r: 28},
              {x: W * 0.78, y: cy, r: 28},
              {x: cx, y: H * 0.22, r: 28},
              {x: cx, y: H * 0.78, r: 28},
            ]
          : mapId === 'sakura'
            ? [
                {x: cx, y: cy, r: 34},
                {x: W * 0.73, y: H * 0.28, r: 24},
                {x: W * 0.27, y: H * 0.72, r: 24},
              ]
            : mapId === 'swamp'
              ? [
                  {x: cx - 120, y: cy - 85, r: 26},
                  {x: cx + 120, y: cy + 85, r: 26},
                ]
              : [];

  const hazards: ArenaHazardZone[] =
    mapId === 'volcano'
      ? [
          {x: cx, y: cy, r: 92, kind: 'lava'},
          {x: W * 0.25, y: H * 0.3, r: 72, kind: 'lava'},
          {x: W * 0.75, y: H * 0.7, r: 72, kind: 'lava'},
          {x: W * 0.74, y: H * 0.26, r: 58, kind: 'lava'},
          {x: W * 0.26, y: H * 0.74, r: 58, kind: 'lava'},
        ]
      : mapId === 'swamp'
        ? [
            {x: cx, y: cy, r: 96, kind: 'mud'},
            {x: W * 0.22, y: cy, r: 76, kind: 'mud'},
            {x: W * 0.78, y: cy, r: 76, kind: 'mud'},
            {x: cx, y: H * 0.2, r: 64, kind: 'mud'},
            {x: cx, y: H * 0.8, r: 64, kind: 'mud'},
          ]
        : [];

  const visionRadius = mapId === 'neon' ? 215 : undefined;
  const maxFood = mapId === 'sakura' ? Math.round((big ? 78 : 58) * 0.52) : big ? 78 : 58;
  const xpMult = mapId === 'sakura' ? 0.65 : 1;
  return {W, H, obstacles, hazards, visionRadius, maxFood, xpMult};
}

// Mirror exact server coordinates from paperIoEngine.ts
function getPaperLayout(mapId: ArenaMapId, big: boolean) {
  const G = big ? 60 : 52;
  const c = G / 2;
  const obstacles: ArenaObstacle[] =
    mapId === 'volcano'
      ? [
          {x: c, y: c, r: 3.1},
          {x: G * 0.28, y: G * 0.28, r: 2.0},
          {x: G * 0.72, y: G * 0.72, r: 2.0},
        ]
      : mapId === 'ice'
        ? [
            {x: c - G * 0.17, y: c, r: 2.2},
            {x: c + G * 0.17, y: c, r: 2.2},
            {x: c, y: c - G * 0.22, r: 1.8},
            {x: c, y: c + G * 0.22, r: 1.8},
          ]
        : mapId === 'neon'
          ? [
              {x: G * 0.22, y: c, r: 2.1},
              {x: G * 0.78, y: c, r: 2.1},
              {x: c, y: G * 0.22, r: 2.1},
              {x: c, y: G * 0.78, r: 2.1},
            ]
          : mapId === 'sakura'
            ? [
                {x: c, y: c, r: 2.4},
                {x: G * 0.72, y: G * 0.28, r: 1.8},
                {x: G * 0.28, y: G * 0.72, r: 1.8},
              ]
            : mapId === 'swamp'
              ? [
                  {x: c - G * 0.16, y: c - G * 0.16, r: 1.9},
                  {x: c + G * 0.16, y: c + G * 0.16, r: 1.9},
                ]
              : [];

  const hazards: ArenaHazardZone[] =
    mapId === 'volcano'
      ? [
          {x: c, y: c, r: 5.8, kind: 'lava'},
          {x: G * 0.28, y: G * 0.28, r: 4.5, kind: 'lava'},
          {x: G * 0.72, y: G * 0.72, r: 4.5, kind: 'lava'},
          {x: G * 0.72, y: G * 0.28, r: 3.6, kind: 'lava'},
          {x: G * 0.28, y: G * 0.72, r: 3.6, kind: 'lava'},
        ]
      : mapId === 'swamp'
        ? [
            {x: c, y: c, r: 6.2, kind: 'mud'},
            {x: G * 0.22, y: c, r: 4.4, kind: 'mud'},
            {x: G * 0.78, y: c, r: 4.4, kind: 'mud'},
            {x: c, y: G * 0.22, r: 4.0, kind: 'mud'},
            {x: c, y: G * 0.78, r: 4.0, kind: 'mud'},
          ]
        : [];

  return {G, obstacles, hazards};
}

export const AdminMapPreviewer: React.FC = () => {
  const [game, setGame] = useState<PreviewGameId>('blocky-race');
  const [mapId, setMapId] = useState<ArenaMapId>('classic');
  const [bigLobby, setBigLobby] = useState(false);

  // Layer toggles
  const [showGrid, setShowGrid] = useState(true);
  const [showHazards, setShowHazards] = useState(true);
  const [showObstacles, setShowObstacles] = useState(true);
  const [showSpawns, setShowSpawns] = useState(true);
  const [showItems, setShowItems] = useState(true);

  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const orbitRef = useRef({yaw: 0.65, pitch: 0.72, radius: 290});
  const dragRef = useRef<{id: number; x: number; y: number} | null>(null);

  const compiledTrack = useMemo(() => getCompiledTrack(mapId), [mapId]);
  const snakeLayout = useMemo(() => getSnakeLayout(mapId, bigLobby), [mapId, bigLobby]);
  const paperLayout = useMemo(() => getPaperLayout(mapId, bigLobby), [mapId, bigLobby]);
  const mapInfo = ARENA_MAP_OPTIONS.find((m) => m.id === mapId) ?? ARENA_MAP_OPTIONS[1];

  // ===== 3D Orbitable Preview for Blocky Race Tracks =====
  useEffect(() => {
    if (game !== 'blocky-race') return;
    const el = threeMountRef.current;
    if (!el) return;

    const w = el.clientWidth || 720;
    const h = el.clientHeight || 420;
    const isSw = detectSoftwareWebGL();
    const track = compiledTrack;
    const cfg = track.config;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(cfg.fogColor);
    scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear * 1.4, cfg.fogFar * 2.2);

    const camera = new THREE.PerspectiveCamera(46, w / h, 1, 1800);
    const renderer = new THREE.WebGLRenderer({antialias: !isSw, powerPreference: 'high-performance'});
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#ffffff', '#334155', 1.1);
    const sun = new THREE.DirectionalLight('#fff7ed', 1.6);
    sun.position.set(160, 260, 120);
    scene.add(hemi, sun);

    // Center track around origin for smooth orbiting
    const samples = track.samples;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    samples.forEach((s) => {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.z < minZ) minZ = s.z;
      if (s.z > maxZ) maxZ = s.z;
    });
    const centerX = (minX + maxX) / 2;
    const centerZ = (minZ + maxZ) / 2;
    const span = Math.max(maxX - minX, maxZ - minZ, 120);
    orbitRef.current.radius = Math.max(180, span * 1.18);

    const root = new THREE.Group();
    root.position.set(-centerX, 0, -centerZ);
    scene.add(root);

    // Ground & optional grid
    if (showGrid) {
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(span * 2.8, span * 2.8),
        new THREE.MeshStandardMaterial({color: cfg.groundColor, roughness: 0.95}),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(centerX, -1.2, centerZ);
      root.add(ground);

      const grid = new THREE.GridHelper(Math.ceil(span * 2.2), 28, '#ffffff', '#94a3b8');
      grid.position.set(centerX, -0.9, centerZ);
      (grid.material as THREE.Material).transparent = true;
      (grid.material as THREE.Material).opacity = 0.25;
      root.add(grid);
    }

    // Build exact closed road ribbon from real track samples!
    const halfW = cfg.roadWidth / 2;
    const roadPos: number[] = [];
    const roadIdx: number[] = [];
    const curbPosL: number[] = [];
    const curbPosR: number[] = [];
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      roadPos.push(s.x - s.nx * halfW, s.y + 0.1, s.z - s.nz * halfW);
      roadPos.push(s.x + s.nx * halfW, s.y + 0.1, s.z + s.nz * halfW);
      curbPosL.push(s.x - s.nx * (halfW + 1.2), s.y + 0.4, s.z - s.nz * (halfW + 1.2));
      curbPosR.push(s.x + s.nx * (halfW + 1.2), s.y + 0.4, s.z + s.nz * (halfW + 1.2));
      const n = (i + 1) % samples.length;
      const a = i * 2;
      const b = a + 1;
      const c = n * 2;
      const d = c + 1;
      roadIdx.push(a, c, b, b, c, d);
    }
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setIndex(roadIdx);
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(
      roadGeo,
      new THREE.MeshStandardMaterial({color: cfg.roadColor, roughness: 0.85, side: THREE.DoubleSide}),
    );
    root.add(roadMesh);

    // Guardrail curb lines
    curbPosL.push(curbPosL[0], curbPosL[1], curbPosL[2]);
    curbPosR.push(curbPosR[0], curbPosR[1], curbPosR[2]);
    const railMatA = new THREE.LineBasicMaterial({color: cfg.curbA});
    const railMatB = new THREE.LineBasicMaterial({color: cfg.curbB});
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPosL, 3));
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPosR, 3));
    root.add(new THREE.Line(lGeo, railMatA), new THREE.Line(rGeo, railMatB));

    // Start / Finish Gate marker
    if (showSpawns && samples.length > 0) {
      const s0 = samples[0];
      const gate = new THREE.Group();
      gate.position.set(s0.x, s0.y, s0.z);
      gate.rotation.y = Math.atan2(s0.tx, s0.tz);
      const pillarMat = new THREE.MeshStandardMaterial({color: '#facc15', roughness: 0.4});
      const pL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 12, 1.8), pillarMat);
      pL.position.set(-halfW - 1.5, 6, 0);
      const pR = pL.clone();
      pR.position.x = halfW + 1.5;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(cfg.roadWidth + 5, 2.2, 1.4), new THREE.MeshStandardMaterial({color: '#0f172a'}));
      bar.position.set(0, 11.5, 0);
      gate.add(pL, pR, bar);
      root.add(gate);
    }

    // Boost Pads
    if (showItems) {
      const boostMat = new THREE.MeshBasicMaterial({color: '#22d3ee'});
      for (const bp of track.boostPads) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(halfW * 0.72, 0.5, 7), boostMat);
        pad.position.set(bp.x, bp.y + 0.45, bp.z);
        pad.rotation.y = bp.angle;
        root.add(pad);
      }
      // Item boxes
      const boxMat = new THREE.MeshStandardMaterial({color: '#fbbf24', emissive: '#d97706', emissiveIntensity: 0.5});
      const boxGeo = new THREE.BoxGeometry(2.4, 2.4, 2.4);
      for (const ib of track.itemBoxes) {
        const m = new THREE.Mesh(boxGeo, boxMat);
        m.position.set(ib.x, ib.y + 2.2, ib.z);
        root.add(m);
      }
    }

    // Hazard zones (Lava / Mud)
    if (showHazards) {
      for (const hz of track.hazardZones) {
        const hm = new THREE.Mesh(
          new THREE.CylinderGeometry(hz.radius, hz.radius, 0.6, 18),
          new THREE.MeshBasicMaterial({
            color: hz.kind === 'lava' ? '#ef4444' : '#65a30d',
            transparent: true,
            opacity: 0.72,
          }),
        );
        hm.position.set(hz.x, hz.y + 0.4, hz.z);
        root.add(hm);
      }
    }

    // Dynamic obstacles (Sweeper / Bumper / Spinner)
    if (showObstacles) {
      for (const ob of track.obstacles) {
        const color = ob.kind === 'sweeper' ? '#f43f5e' : ob.kind === 'spinner' ? '#a855f7' : '#f97316';
        const mesh = new THREE.Mesh(
          ob.kind === 'bumper'
            ? new THREE.CylinderGeometry(ob.radius, ob.radius, 4.5, 14)
            : new THREE.BoxGeometry(ob.radius * 2.2, 3.2, ob.radius * 0.9),
          new THREE.MeshStandardMaterial({color, roughness: 0.4}),
        );
        mesh.position.set(ob.baseX + ob.nx * ob.lateralBasePx, ob.baseY + 2.4, ob.baseZ + ob.nz * ob.lateralBasePx);
        root.add(mesh);
      }
    }

    const onDown = (e: PointerEvent) => {
      dragRef.current = {id: e.pointerId, x: e.clientX, y: e.clientY};
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.id !== e.pointerId) return;
      orbitRef.current.yaw -= (e.clientX - d.x) * 0.008;
      orbitRef.current.pitch = Math.max(0.18, Math.min(1.48, orbitRef.current.pitch + (e.clientY - d.y) * 0.007));
      d.x = e.clientX;
      d.y = e.clientY;
    };
    const onUp = () => {
      dragRef.current = null;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbitRef.current.radius = Math.max(70, Math.min(820, orbitRef.current.radius + e.deltaY * 0.35));
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointercancel', onUp);
    renderer.domElement.addEventListener('wheel', onWheel, {passive: false});

    const onResize = () => {
      const nw = el.clientWidth || 720;
      const nh = el.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const obs = new ResizeObserver(onResize);
    obs.observe(el);

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      const {yaw, pitch, radius} = orbitRef.current;
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * radius,
        Math.sin(pitch) * radius,
        Math.cos(yaw) * Math.cos(pitch) * radius,
      );
      camera.lookAt(0, 2, 0);
      renderer.render(scene, camera);
    };
    render();

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointercancel', onUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [game, compiledTrack, showGrid, showHazards, showObstacles, showSpawns, showItems]);

  // ===== 2D Exact Blueprint Canvas for Snake / Paper.io / Saigon Zoo =====
  useEffect(() => {
    if (game === 'blocky-race') return;
    const canvas = canvas2dRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 720;
    const h = canvas.clientHeight || 420;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const theme = MAP_THEME_BG[mapId];
    ctx.fillStyle = game === 'saigon-zoo' ? '#1c2b1e' : theme.bg;
    ctx.fillRect(0, 0, w, h);

    if (game === 'snake-vs-worm') {
      const {W, H, obstacles, hazards, visionRadius} = snakeLayout;
      const pad = 26;
      const scale = Math.min((w - pad * 2) / W, (h - pad * 2) / H);
      const ox = (w - W * scale) / 2;
      const oy = (h - H * scale) / 2;

      if (showGrid) {
        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= W; gx += 100) {
          ctx.beginPath();
          ctx.moveTo(ox + gx * scale, oy);
          ctx.lineTo(ox + gx * scale, oy + H * scale);
          ctx.stroke();
        }
        for (let gy = 0; gy <= H; gy += 100) {
          ctx.beginPath();
          ctx.moveTo(ox, oy + gy * scale);
          ctx.lineTo(ox + W * scale, oy + gy * scale);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = theme.wall;
      ctx.lineWidth = 3;
      ctx.strokeRect(ox, oy, W * scale, H * scale);

      if (showHazards) {
        for (const hz of hazards) {
          ctx.beginPath();
          ctx.arc(ox + hz.x * scale, oy + hz.y * scale, hz.r * scale, 0, Math.PI * 2);
          ctx.fillStyle = hz.kind === 'lava' ? 'rgba(239,68,68,0.42)' : 'rgba(132,204,22,0.38)';
          ctx.fill();
          ctx.strokeStyle = hz.kind === 'lava' ? '#f87171' : '#a3e635';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      if (showObstacles) {
        for (const ob of obstacles) {
          ctx.beginPath();
          ctx.arc(ox + ob.x * scale, oy + ob.y * scale, ob.r * scale, 0, Math.PI * 2);
          ctx.fillStyle = '#334155';
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      if (showSpawns) {
        const count = bigLobby ? 10 : 4;
        for (let i = 0; i < count; i++) {
          const theta = (i / count) * Math.PI * 2;
          const sx = W / 2 + Math.cos(theta) * W * 0.36;
          const sy = H / 2 + Math.sin(theta) * H * 0.36;
          if (i === 0 && visionRadius) {
            ctx.beginPath();
            ctx.arc(ox + sx * scale, oy + sy * scale, visionRadius * scale, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(192,132,252,0.85)';
            ctx.setLineDash([5, 5]);
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.beginPath();
          ctx.arc(ox + sx * scale, oy + sy * scale, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(i + 1), ox + sx * scale, oy + sy * scale);
        }
      }
    } else if (game === 'paper-io') {
      const {G, obstacles, hazards} = paperLayout;
      const pad = 26;
      const size = Math.min(w - pad * 2, h - pad * 2);
      const cell = size / G;
      const ox = (w - size) / 2;
      const oy = (h - size) / 2;

      if (showGrid) {
        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 0.7;
        for (let i = 0; i <= G; i += 2) {
          ctx.beginPath();
          ctx.moveTo(ox + i * cell, oy);
          ctx.lineTo(ox + i * cell, oy + size);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(ox, oy + i * cell);
          ctx.lineTo(ox + size, oy + i * cell);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = theme.wall;
      ctx.lineWidth = 3;
      ctx.strokeRect(ox, oy, size, size);

      if (showHazards) {
        for (const hz of hazards) {
          ctx.beginPath();
          ctx.arc(ox + hz.x * cell, oy + hz.y * cell, hz.r * cell, 0, Math.PI * 2);
          ctx.fillStyle = hz.kind === 'lava' ? 'rgba(239,68,68,0.44)' : 'rgba(132,204,22,0.38)';
          ctx.fill();
        }
      }

      if (showObstacles) {
        for (const ob of obstacles) {
          ctx.beginPath();
          ctx.arc(ox + ob.x * cell, oy + ob.y * cell, ob.r * cell, 0, Math.PI * 2);
          ctx.fillStyle = '#334155';
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      if (showSpawns) {
        const count = bigLobby ? 10 : 4;
        for (let i = 0; i < count; i++) {
          const theta = (i / count) * Math.PI * 2;
          const gx = G / 2 + Math.cos(theta) * G * 0.34;
          const gy = G / 2 + Math.sin(theta) * G * 0.34;
          ctx.fillStyle = 'rgba(56,189,248,0.5)';
          ctx.fillRect(ox + (gx - 1.5) * cell, oy + (gy - 1.5) * cell, cell * 3, cell * 3);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(ox + (gx - 1.5) * cell, oy + (gy - 1.5) * cell, cell * 3, cell * 3);
        }
      }
    } else {
      // Saigon Zoo 440x440m Master Map Blueprint
      const pad = 26;
      const size = Math.min(w - pad * 2, h - pad * 2);
      const scale = size / (ZOO_WORLD_HALF * 2);
      const sx = (x: number) => w / 2 + x * scale;
      const sy = (z: number) => h / 2 + z * scale;

      if (showGrid) {
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        for (let d = -180; d <= 180; d += 40) {
          ctx.beginPath();
          ctx.moveTo(sx(d), sy(-ZOO_WORLD_HALF));
          ctx.lineTo(sx(d), sy(ZOO_WORLD_HALF));
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(sx(-ZOO_WORLD_HALF), sy(d));
          ctx.lineTo(sx(ZOO_WORLD_HALF), sy(d));
          ctx.stroke();
        }
      }

      // Cobblestone avenues & r=148m train loop
      ctx.fillStyle = 'rgba(203,194,180,0.45)';
      ctx.fillRect(sx(-5), sy(-146), 10 * scale, 300 * scale);
      ctx.fillRect(sx(-140), sy(7.5), 280 * scale, 9 * scale);
      ctx.beginPath();
      ctx.arc(sx(0), sy(0), 148 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(250,204,21,0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const z of SAIGON_ZOO_ZONES) {
        ctx.beginPath();
        ctx.arc(sx(z.x), sy(z.z), z.radius * scale, 0, Math.PI * 2);
        ctx.fillStyle = z.groundColor;
        ctx.globalAlpha = 0.72;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = z.borderColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '14px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(z.emoji, sx(z.x), sy(z.z));
      }

      if (showItems) {
        // Museum & Food Kiosk buildings
        ctx.fillStyle = '#facc15';
        ctx.fillRect(sx(-24) - 6, sy(112) - 5, 12, 10);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(sx(20) - 4, sy(108) - 4, 8, 8);
        ctx.fillRect(sx(24) - 4, sy(24) - 4, 8, 8);
      }

      if (showObstacles) {
        for (const u of ZOO_UTILITY_POINTS) {
          ctx.fillStyle = u.kind === 'wc' ? '#0284c7' : u.kind === 'shelter' ? '#a78bfa' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(sx(u.x), sy(u.z), 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (showSpawns) {
        for (const n of ZOO_NPCS) {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(sx(n.x), sy(n.z), 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, [game, mapId, bigLobby, snakeLayout, paperLayout, showGrid, showHazards, showObstacles, showSpawns, showItems]);

  return (
    <div className="cartoon-card rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold font-display flex items-center gap-2 text-[var(--text-primary)]">
            <MapIcon className="w-5 h-5 text-[var(--accent-primary)]" />
            Xem trước Map Multiplayer (Chế độ Quản trị solo)
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Kiểm tra cấu tạo đường đua 3D, bẫy, vật cản, điểm xuất hiện &amp; kích thước bản đồ mà không cần vào phòng đông người.
          </p>
        </div>

        {game !== 'saigon-zoo' && (
          <button
            type="button"
            onClick={() => setBigLobby((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>{bigLobby ? 'Bố cục 7–10 người' : 'Bố cục 2–6 người'}</span>
          </button>
        )}
      </div>

      {/* Game Selector */}
      <div className="flex flex-wrap gap-2">
        {PREVIEW_GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGame(g.id)}
            className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold border transition cursor-pointer ${
              game === g.id
                ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
                : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
            }`}
          >
            {g.emoji} {g.label}
          </button>
        ))}
      </div>

      {/* Arena Map Theme Selector */}
      {game !== 'saigon-zoo' && (
        <div className="flex flex-wrap gap-1.5">
          {ARENA_MAP_IDS.map((id) => {
            const opt = ARENA_MAP_OPTIONS.find((m) => m.id === id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMapId(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                  mapId === id
                    ? 'border-amber-400 bg-slate-900 text-amber-300 shadow'
                    : 'border-[var(--border-cartoon)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                <span className="w-3 h-3 rounded-full" style={{background: opt?.swatch}} />
                <span>{opt?.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Layer Toggles */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
          <Layers className="w-3.5 h-3.5" /> Lớp hiển thị:
        </span>
        {[
          {label: 'Nền & Lưới', val: showGrid, set: setShowGrid},
          {label: 'Bẫy (Lava/Bùn)', val: showHazards, set: setShowHazards},
          {label: 'Vật cản / Tiện ích', val: showObstacles, set: setShowObstacles},
          {label: 'Vị trí xuất hiện / NPC', val: showSpawns, set: setShowSpawns},
          {label: 'Boost / Item / Quầy', val: showItems, set: setShowItems},
        ].map((ly) => (
          <button
            key={ly.label}
            type="button"
            onClick={() => ly.set((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 border cursor-pointer ${
              ly.val
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] text-[var(--text-secondary)] line-through opacity-70'
            }`}
          >
            <Eye className="w-3 h-3" />
            {ly.label}
          </button>
        ))}
      </div>

      {/* Viewport */}
      <div className="relative w-full h-[380px] sm:h-[440px] rounded-2xl overflow-hidden border border-[var(--border-cartoon)] bg-slate-950">
        {game === 'blocky-race' ? (
          <>
            <div ref={threeMountRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />
            <div className="absolute top-3 right-3 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => (orbitRef.current.radius = Math.max(70, orbitRef.current.radius - 45))}
                title="Phóng to"
                className="w-8 h-8 rounded-full bg-slate-950/75 text-white border border-white/25 flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => (orbitRef.current.radius = Math.min(820, orbitRef.current.radius + 45))}
                title="Thu nhỏ"
                className="w-8 h-8 rounded-full bg-slate-950/75 text-white border border-white/25 flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => (orbitRef.current = {yaw: 0, pitch: 1.46, radius: 340})}
                title="Nhìn thẳng từ trên xuống"
                className="w-8 h-8 rounded-full bg-slate-950/75 text-white border border-white/25 flex items-center justify-center cursor-pointer"
              >
                <Compass className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => (orbitRef.current = {yaw: 0.65, pitch: 0.72, radius: 290})}
                title="Đặt lại góc nhìn"
                className="w-8 h-8 rounded-full bg-slate-950/75 text-white border border-white/25 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <div className="pointer-events-none absolute bottom-2.5 left-3 rounded-full bg-slate-950/75 text-white text-[10px] font-bold px-3 py-1">
              Kéo chuột / vuốt để xoay 360° · Cuộn để zoom
            </div>
          </>
        ) : (
          <canvas ref={canvas2dRef} className="w-full h-full block" />
        )}
      </div>

      {/* Exact Map Telemetry / Spec Sheet */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {game === 'blocky-race' && (
          <>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Đường đua</span>
              <strong className="font-extrabold">{compiledTrack.config.name}</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Chiều dài · Số vòng</span>
              <strong className="font-extrabold">{Math.round(compiledTrack.totalLength)}m · {compiledTrack.config.totalLaps} vòng</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Rộng · Độ bám</span>
              <strong className="font-extrabold">{compiledTrack.config.roadWidth}m · {Math.round(compiledTrack.config.grip * 100)}%</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block flex items-center gap-1"><Flag className="w-3 h-3" /> Cấu kiện</span>
              <strong className="font-extrabold">
                {compiledTrack.obstacles.length} cản · {compiledTrack.boostPads.length} boost · {compiledTrack.hazardZones.length} bẫy
              </strong>
            </div>
          </>
        )}
        {game === 'snake-vs-worm' && (
          <>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Đấu trường</span>
              <strong className="font-extrabold">{mapInfo.name} ({snakeLayout.W}×{snakeLayout.H})</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Vật cản / Bẫy</span>
              <strong className="font-extrabold">{snakeLayout.obstacles.length} trụ · {snakeLayout.hazards.length} vùng nguy hiểm</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Hạt thức ăn · EXP</span>
              <strong className="font-extrabold">{snakeLayout.maxFood} hạt · ×{snakeLayout.xpMult}</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Tầm nhìn</span>
              <strong className="font-extrabold">{snakeLayout.visionRadius ? `${snakeLayout.visionRadius}px (Sương mù)` : 'Toàn bản đồ'}</strong>
            </div>
          </>
        )}
        {game === 'paper-io' && (
          <>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Lưới ô</span>
              <strong className="font-extrabold">{paperLayout.G}×{paperLayout.G} ({paperLayout.G * paperLayout.G} ô)</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Chủ đề</span>
              <strong className="font-extrabold">{mapInfo.name}</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Vật cản</span>
              <strong className="font-extrabold">{paperLayout.obstacles.length} cột chắn</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Vùng bẫy</span>
              <strong className="font-extrabold">{paperLayout.hazards.length} vũng</strong>
            </div>
          </>
        )}
        {game === 'saigon-zoo' && (
          <>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Diện tích</span>
              <strong className="font-extrabold">{ZOO_WORLD_HALF * 2}×{ZOO_WORLD_HALF * 2}m · Tàu r=148m</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Khu vực</span>
              <strong className="font-extrabold">{SAIGON_ZOO_ZONES.length} khu · {ZOO_SPECIES.length} loài</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">NPC tương tác</span>
              <strong className="font-extrabold">{ZOO_NPCS.length} nhân vật (đỏ)</strong>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-2.5">
              <span className="text-[10px] text-[var(--text-secondary)] block">Công trình &amp; Tiện ích</span>
              <strong className="font-extrabold">{ZOO_UTILITY_POINTS.length} WC/chòi/nước · 3 trạm</strong>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
