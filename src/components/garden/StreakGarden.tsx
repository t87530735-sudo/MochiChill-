import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Droplets, Eye, Heart, Sparkles, ArrowUpCircle, X} from 'lucide-react';
import type {StreakCompetitionState} from '../../types/hub';
import {
  GARDEN_STARTER_BONUS,
  GARDEN_ZONES,
  loadGardenState,
  saveGardenState,
  type GardenSaveState,
  type GardenZoneSpec,
} from '../../data/gardenData';
import {soundEngine} from '../../utils/soundEngine';

type ViewMode = '3d-fp' | '3d-back' | '3d-front' | '2d-top' | '2d-side';

const VIEW_MODES: Array<{id: ViewMode; label: string; group: '3D' | '2D'}> = [
  {id: '3d-back', label: '3D Sau→Trước', group: '3D'},
  {id: '3d-front', label: '3D Trước→Sau', group: '3D'},
  {id: '3d-fp', label: '3D Thứ nhất', group: '3D'},
  {id: '2d-top', label: '2D Từ trên', group: '2D'},
  {id: '2d-side', label: '2D Trái↔Phải', group: '2D'},
];

interface StreakGardenProps {
  streakState: StreakCompetitionState | null;
}

export const StreakGarden: React.FC<StreakGardenProps> = ({streakState}) => {
  const [garden, setGarden] = useState<GardenSaveState>(() => loadGardenState());
  const [viewMode, setViewMode] = useState<ViewMode>('3d-back');
  const [nearZoneId, setNearZoneId] = useState<string | null>(null);
  const [openZoneId, setOpenZoneId] = useState<string | null>(null);
  const [isTouch, setIsTouch] = useState(false);

  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);

  // Player position & heading shared seamlessly across 3D and 2D views
  const playerRef = useRef({x: 0, z: 3.2, yaw: 0, bob: 0});
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({dx: 0, dy: 0});
  const viewModeRef = useRef<ViewMode>(viewMode);
  const gardenRef = useRef<GardenSaveState>(garden);
  const nearZoneRef = useRef<string | null>(null);
  const isTouchRef = useRef(false);

  // Joystick visual knob state
  const [joyKnob, setJoyKnob] = useState({x: 0, y: 0});
  const joyOriginRef = useRef<{id: number; cx: number; cy: number} | null>(null);

  viewModeRef.current = viewMode;
  gardenRef.current = garden;

  useEffect(() => {
    const check = () => {
      const t =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches;
      setIsTouch(t);
      isTouchRef.current = t;
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const streakEarned =
    (streakState?.competitionScore ?? 0) +
    (streakState?.totalDays ?? 0) * 15 +
    GARDEN_STARTER_BONUS;
  const availablePoints = Math.max(0, streakEarned + garden.bonusCarePoints - garden.spentPoints);

  const updateGarden = (updater: (prev: GardenSaveState) => GardenSaveState) => {
    setGarden((prev) => {
      const next = updater(prev);
      saveGardenState(next);
      return next;
    });
  };

  const nearZone = useMemo(
    () => GARDEN_ZONES.find((z) => z.id === nearZoneId) ?? null,
    [nearZoneId],
  );
  const openZone = useMemo(
    () => GARDEN_ZONES.find((z) => z.id === openZoneId) ?? null,
    [openZoneId],
  );

  // Keyboard controls: WASD + Arrows to move, E to interact
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysRef.current.add(k);
      }
      if (k === 'e' && nearZoneRef.current) {
        e.preventDefault();
        soundEngine.playUiTap(1.1);
        setOpenZoneId(nearZoneRef.current);
      }
      if (k === 'escape') {
        setOpenZoneId(null);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Shared movement step helper
  const stepPlayer = (dt: number) => {
    const keys = keysRef.current;
    let mx = joyRef.current.dx;
    let mz = joyRef.current.dy;
    if (keys.has('w') || keys.has('arrowup')) mz -= 1;
    if (keys.has('s') || keys.has('arrowdown')) mz += 1;
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;

    const len = Math.hypot(mx, mz);
    if (len > 0.05) {
      const scale = Math.min(1, len) / len;
      mx *= scale;
      mz *= scale;
      const speed = 5.4;
      const p = playerRef.current;
      p.x = Math.max(-10.5, Math.min(10.5, p.x + mx * speed * dt));
      p.z = Math.max(-9.5, Math.min(9.5, p.z + mz * speed * dt));
      p.yaw = Math.atan2(mx, mz);
      p.bob += dt * 11;
    }

    // Nearest interactable zone check
    let closest: GardenZoneSpec | null = null;
    let bestD = Infinity;
    for (const z of GARDEN_ZONES) {
      const d = Math.hypot(playerRef.current.x - z.x, playerRef.current.z - z.z);
      if (d <= z.radius + 1.4 && d < bestD) {
        bestD = d;
        closest = z;
      }
    }
    const nextId = closest?.id ?? null;
    if (nextId !== nearZoneRef.current) {
      nearZoneRef.current = nextId;
      setNearZoneId(nextId);
    }
  };

  // ===== 3D THREE.JS RENDERER =====
  const is3D = viewMode.startsWith('3d');
  useEffect(() => {
    if (!is3D) return;
    const el = threeMountRef.current;
    if (!el) return;
    const w = el.clientWidth || 720;
    const h = el.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#CBEAFE');
    scene.fog = new THREE.Fog('#CBEAFE', 18, 42);

    const camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 80);
    const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = false;
    el.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    scene.add(new THREE.HemisphereLight('#FFFBEB', '#4ADE80', 1.1));
    const sun = new THREE.DirectionalLight('#FFF7ED', 1.8);
    sun.position.set(12, 18, 10);
    scene.add(sun);

    // Park ground & paths
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 30),
      new THREE.MeshStandardMaterial({color: '#86EFAC', roughness: 0.92}),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const pathMat = new THREE.MeshStandardMaterial({color: '#FEF3C7', roughness: 0.88});
    const pathV = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 22), pathMat);
    const pathH = new THREE.Mesh(new THREE.BoxGeometry(24, 0.04, 2.2), pathMat);
    scene.add(pathV, pathH);

    // Build each habitat / botanical zone with biome props
    const zoneGroups = new Map<string, {pad: THREE.Mesh; ringMat: THREE.MeshStandardMaterial; itemsGroup: THREE.Group; lastCount: number}>();
    const hitMeshes: THREE.Object3D[] = [];

    for (const z of GARDEN_ZONES) {
      const g = new THREE.Group();
      g.position.set(z.x, 0, z.z);

      const padMat = new THREE.MeshStandardMaterial({color: z.groundColor, roughness: 0.78});
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(z.radius, z.radius + 0.15, 0.12, 24), padMat);
      pad.position.y = 0.06;
      pad.userData.zoneId = z.id;
      g.add(pad);
      hitMeshes.push(pad);

      // Border ring that flashes WHITE when player approaches
      const ringMat = new THREE.MeshStandardMaterial({
        color: z.fenceColor,
        emissive: '#FFFFFF',
        emissiveIntensity: 0,
        roughness: 0.55,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(z.radius, 0.09, 10, 32), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.2;
      g.add(ring);

      // Biome-specific signature 3D props
      if (z.id === 'zoo-bamboo') {
        const stalkMat = new THREE.MeshStandardMaterial({color: '#65A30D', roughness: 0.6});
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2 + (i % 2) * 0.7, 8), stalkMat);
          stalk.position.set(Math.cos(a) * (z.radius * 0.72), 1.1, Math.sin(a) * (z.radius * 0.72));
          g.add(stalk);
        }
      } else if (z.id === 'zoo-ice') {
        const iceMat = new THREE.MeshStandardMaterial({color: '#E0F2FE', roughness: 0.2, metalness: 0.1});
        for (let i = 0; i < 3; i++) {
          const berg = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.5, 6), iceMat);
          berg.position.set((i - 1) * 1.15, 0.7, -1.1);
          g.add(berg);
        }
      } else if (z.id === 'zoo-desert' || z.id === 'bot-cactus') {
        const cMat = new THREE.MeshStandardMaterial({color: '#4D7C0F', roughness: 0.75});
        const cac = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.4, 8), cMat);
        cac.position.set(0.9, 0.75, -0.8);
        g.add(cac);
      } else if (z.id === 'bot-sakura') {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.2, 1.4, 8),
          new THREE.MeshStandardMaterial({color: '#78350F', roughness: 0.8}),
        );
        trunk.position.set(-0.9, 0.75, -0.8);
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.85, 0),
          new THREE.MeshStandardMaterial({color: '#F472B6', roughness: 0.7}),
        );
        crown.position.set(-0.9, 1.7, -0.8);
        g.add(trunk, crown);
      }

      const itemsGroup = new THREE.Group();
      g.add(itemsGroup);
      scene.add(g);
      zoneGroups.set(z.id, {pad, ringMat, itemsGroup, lastCount: -1});
    }

    // Cute player avatar (Mochi explorer)
    const avatar = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 0.55, 6, 12),
      new THREE.MeshStandardMaterial({color: '#F43F5E', roughness: 0.45}),
    );
    body.position.y = 0.65;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 12),
      new THREE.MeshStandardMaterial({color: '#FFFBEB', roughness: 0.5}),
    );
    head.position.y = 1.3;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.12),
      new THREE.MeshStandardMaterial({color: '#0F172A', roughness: 0.2}),
    );
    visor.position.set(0, 1.33, 0.23);
    avatar.add(body, head, visor);
    scene.add(avatar);

    renderer.compile(scene, camera);

    // Direct Tap/Click on 3D interactables
    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    const onTap = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const zId = hits[0].object.userData.zoneId as string | undefined;
        if (zId) {
          soundEngine.playUiTap(1.1);
          setOpenZoneId(zId);
        }
      }
    };
    renderer.domElement.addEventListener('pointerup', onTap);

    const onResize = () => {
      const nw = el.clientWidth || 720;
      const nh = el.clientHeight || 460;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      stepPlayer(dt);

      const p = playerRef.current;
      avatar.position.set(p.x, Math.abs(Math.sin(p.bob)) * 0.08, p.z);
      avatar.rotation.y = p.yaw;

      // Update camera based on selected 3D view mode
      const vm = viewModeRef.current;
      if (vm === '3d-fp') {
        avatar.visible = false;
        camera.position.set(p.x, 1.45, p.z);
        camera.lookAt(p.x + Math.sin(p.yaw) * 6, 1.35, p.z + Math.cos(p.yaw) * 6);
      } else if (vm === '3d-front') {
        avatar.visible = true;
        camera.position.set(p.x + Math.sin(p.yaw) * 6.5, 4.0, p.z + Math.cos(p.yaw) * 6.5);
        camera.lookAt(p.x, 1.0, p.z);
      } else {
        avatar.visible = true;
        camera.position.set(p.x - Math.sin(p.yaw) * 6.8, 4.6, p.z - Math.cos(p.yaw) * 6.8);
        camera.lookAt(p.x, 0.9, p.z);
      }

      // Sync zone entities & white proximity flash
      const activeNear = nearZoneRef.current;
      const pulse = 0.55 + Math.sin(t * 10) * 0.45;
      for (const z of GARDEN_ZONES) {
        const entry = zoneGroups.get(z.id);
        if (!entry) continue;
        const zSave = gardenRef.current.zones[z.id];
        const total = zSave ? Object.values(zSave.owned).reduce((a, b) => a + b, 0) : 0;

        if (total !== entry.lastCount) {
          entry.lastCount = total;
          while (entry.itemsGroup.children.length > 0) {
            entry.itemsGroup.remove(entry.itemsGroup.children[0]);
          }
          let idx = 0;
          if (zSave) {
            for (const sp of z.species) {
              const cnt = Math.min(6, zSave.owned[sp.id] ?? 0);
              for (let c = 0; c < cnt; c++) {
                const a = (idx / Math.max(1, total)) * Math.PI * 2;
                const dist = total === 1 ? 0 : z.radius * 0.46;
                const mesh = new THREE.Mesh(
                  z.kind === 'animal'
                    ? new THREE.SphereGeometry(0.32, 12, 10)
                    : new THREE.ConeGeometry(0.3, 0.85, 7),
                  new THREE.MeshStandardMaterial({color: sp.color, roughness: 0.48}),
                );
                mesh.position.set(Math.cos(a) * dist, z.kind === 'animal' ? 0.42 : 0.52, Math.sin(a) * dist);
                entry.itemsGroup.add(mesh);
                idx += 1;
              }
            }
          }
        }

        // Gentle animal bobbing
        entry.itemsGroup.position.y = z.kind === 'animal' ? Math.sin(t * 3.5 + z.x) * 0.08 : 0;

        // Proximity WHITE flash / blink cue
        if (activeNear === z.id) {
          entry.ringMat.color.set('#FFFFFF');
          entry.ringMat.emissiveIntensity = isTouchRef.current ? pulse * 1.4 : 0.7;
          (entry.pad.material as THREE.MeshStandardMaterial).emissive.set('#FFFFFF');
          (entry.pad.material as THREE.MeshStandardMaterial).emissiveIntensity =
            isTouchRef.current ? pulse * 0.45 : 0.16;
        } else {
          entry.ringMat.color.set(z.fenceColor);
          entry.ringMat.emissiveIntensity = 0;
          (entry.pad.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerup', onTap);
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is3D]);

  // ===== 2D CANVAS RENDERER (TOP-DOWN & SIDE VIEW) =====
  useEffect(() => {
    if (is3D) return;
    const canvas = canvas2dRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastT = performance.now();

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      const dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;
      stepPlayer(dt);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 720;
      const h = canvas.clientHeight || 440;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const vm = viewModeRef.current;
      const p = playerRef.current;
      const activeNear = nearZoneRef.current;
      const blinkWhite = 0.4 + Math.sin(now * 0.012) * 0.4;

      if (vm === '2d-top') {
        ctx.fillStyle = '#86EFAC';
        ctx.fillRect(0, 0, w, h);
        // Paths
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(w / 2 - 22, 0, 44, h);
        ctx.fillRect(0, h / 2 - 22, w, 44);

        const sx = (x: number) => w / 2 + x * (w / 24);
        const sy = (z: number) => h / 2 + z * (h / 20);

        for (const z of GARDEN_ZONES) {
          const cx = sx(z.x);
          const cy = sy(z.z);
          const r = z.radius * (Math.min(w, h) / 22);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fillStyle = z.groundColor;
          ctx.fill();
          ctx.lineWidth = activeNear === z.id ? 6 : 3;
          ctx.strokeStyle = activeNear === z.id ? `rgba(255,255,255,${blinkWhite})` : z.fenceColor;
          ctx.stroke();

          ctx.font = '24px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(z.emoji, cx, cy - 4);
          ctx.font = 'bold 11px sans-serif';
          ctx.fillStyle = '#0F172A';
          ctx.fillText(z.name, cx, cy + r - 12);

          if (activeNear === z.id && !isTouchRef.current) {
            ctx.beginPath();
            ctx.arc(cx, cy - r - 14, 14, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#0F172A';
            ctx.font = '900 13px sans-serif';
            ctx.fillText('E', cx, cy - r - 13);
          }
        }

        // Player
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.z), 12, 0, Math.PI * 2);
        ctx.fillStyle = '#F43F5E';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      } else {
        // 2D Side-scrolling left/right view
        const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
        sky.addColorStop(0, '#7DD3FC');
        sky.addColorStop(1, '#E0F2FE');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(0, h * 0.7, w, h * 0.3);

        const groundY = h * 0.7;
        const sx = (x: number) => w / 2 + (x - p.x) * 62;
        for (const z of GARDEN_ZONES) {
          const cx = sx(z.x);
          if (cx < -100 || cx > w + 100) continue;
          ctx.fillStyle = activeNear === z.id ? `rgba(255,255,255,${blinkWhite})` : z.groundColor;
          ctx.strokeStyle = activeNear === z.id ? '#FFFFFF' : z.fenceColor;
          ctx.lineWidth = activeNear === z.id ? 4 : 2;
          ctx.beginPath();
          ctx.roundRect(cx - 48, groundY - 42, 96, 46, 14);
          ctx.fill();
          ctx.stroke();

          ctx.font = '28px serif';
          ctx.textAlign = 'center';
          ctx.fillText(z.emoji, cx, groundY - 12);
          ctx.font = 'bold 10px sans-serif';
          ctx.fillStyle = '#0F172A';
          ctx.fillText(z.name, cx, groundY + 18);

          if (activeNear === z.id && !isTouchRef.current) {
            ctx.beginPath();
            ctx.arc(cx, groundY - 62, 15, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#0F172A';
            ctx.font = '900 13px sans-serif';
            ctx.fillText('E', cx, groundY - 58);
          }
        }

        // Player at center
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.roundRect(w / 2 - 14, groundY - 44, 28, 44, 12);
        ctx.fill();
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(w / 2, groundY - 54, 13, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    rafId = requestAnimationFrame(draw);

    const onTap2D = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const tx = e.clientX - rect.left;
      const ty = e.clientY - rect.top;
      const vm = viewModeRef.current;
      for (const z of GARDEN_ZONES) {
        if (vm === '2d-top') {
          const cx = rect.width / 2 + z.x * (rect.width / 24);
          const cy = rect.height / 2 + z.z * (rect.height / 20);
          if (Math.hypot(tx - cx, ty - cy) < z.radius * 26) {
            soundEngine.playUiTap(1.1);
            setOpenZoneId(z.id);
            break;
          }
        } else {
          const cx = rect.width / 2 + (z.x - playerRef.current.x) * 62;
          if (Math.abs(tx - cx) < 52 && Math.abs(ty - rect.height * 0.65) < 60) {
            soundEngine.playUiTap(1.1);
            setOpenZoneId(z.id);
            break;
          }
        }
      }
    };
    canvas.addEventListener('pointerup', onTap2D);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerup', onTap2D);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is3D]);

  // Joystick pointer handlers
  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {id: e.pointerId, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2};
  };
  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = joyOriginRef.current;
    if (!o || o.id !== e.pointerId) return;
    const maxR = 34;
    const dx = e.clientX - o.cx;
    const dy = e.clientY - o.cy;
    const dist = Math.hypot(dx, dy);
    const clamped = dist > maxR ? maxR / dist : 1;
    const kx = dx * clamped;
    const ky = dy * clamped;
    setJoyKnob({x: kx, y: ky});
    joyRef.current = {dx: kx / maxR, dy: ky / maxR};
  };
  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOriginRef.current?.id === e.pointerId) {
      joyOriginRef.current = null;
      joyRef.current = {dx: 0, dy: 0};
      setJoyKnob({x: 0, y: 0});
    }
  };

  // Economy actions
  const adoptOrPlant = (zone: GardenZoneSpec, speciesId: string, cost: number) => {
    if (availablePoints < cost) return;
    soundEngine.playCelebrate();
    updateGarden((prev) => {
      const z = prev.zones[zone.id] ?? {owned: {}, level: 1, care: 80};
      return {
        ...prev,
        spentPoints: prev.spentPoints + cost,
        zones: {
          ...prev.zones,
          [zone.id]: {
            ...z,
            owned: {...z.owned, [speciesId]: (z.owned[speciesId] ?? 0) + 1},
            care: Math.min(100, z.care + 15),
          },
        },
      };
    });
  };

  const careZone = (zone: GardenZoneSpec) => {
    soundEngine.playUiTap(1.16);
    updateGarden((prev) => {
      const z = prev.zones[zone.id] ?? {owned: {}, level: 1, care: 80};
      return {
        ...prev,
        bonusCarePoints: prev.bonusCarePoints + 3,
        zones: {
          ...prev.zones,
          [zone.id]: {...z, care: Math.min(100, z.care + 20)},
        },
      };
    });
  };

  const upgradeZone = (zone: GardenZoneSpec) => {
    const z = garden.zones[zone.id] ?? {owned: {}, level: 1, care: 80};
    const cost = z.level * 45;
    if (z.level >= 3 || availablePoints < cost) return;
    soundEngine.playCelebrate();
    updateGarden((prev) => {
      const cur = prev.zones[zone.id] ?? {owned: {}, level: 1, care: 80};
      return {
        ...prev,
        spentPoints: prev.spentPoints + cost,
        zones: {
          ...prev.zones,
          [zone.id]: {...cur, level: cur.level + 1},
        },
      };
    });
  };

  const totalOwned = Object.values(garden.zones).reduce(
    (sum, z) => sum + Object.values(z.owned).reduce((a, b) => a + b, 0),
    0,
  );

  return (
    <div className="space-y-3">
      {/* Top toolbar: Points + View Mode Switcher */}
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/20 border border-amber-400/50 px-3 py-1.5 text-xs font-black text-amber-600 dark:text-amber-300 tabular-nums">
            <Sparkles className="w-3.5 h-3.5" />
            Điểm Streak: {availablePoints}đ
          </span>
          <span className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-secondary)]">
            Sở thú & Vườn: {totalOwned} loài
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <Eye className="w-3.5 h-3.5 text-[var(--text-muted)] mr-1" />
          {VIEW_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.06);
                setViewMode(m.id);
              }}
              className={`rounded-xl px-2.5 py-1.5 text-[11px] font-black cursor-pointer transition ${
                viewMode === m.id
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-cartoon)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative rounded-3xl overflow-hidden border border-[var(--border-cartoon)] bg-sky-200 shadow-xl">
        {is3D ? (
          <div ref={threeMountRef} className="w-full h-[60vh] min-h-[380px] max-h-[560px] touch-none" />
        ) : (
          <canvas ref={canvas2dRef} className="w-full h-[60vh] min-h-[380px] max-h-[560px] block touch-none" />
        )}

        {/* Proximity Prompt */}
        {nearZone && !openZone && (
          <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-3">
            {isTouch ? (
              <button
                type="button"
                onClick={() => setOpenZoneId(nearZone.id)}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl bg-white text-slate-950 px-4 py-2 text-xs font-black shadow-2xl border-2 border-slate-900 animate-pulse cursor-pointer"
              >
                <span>{nearZone.emoji}</span>
                <span>Chạm vào {nearZone.name}</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-2.5 rounded-2xl bg-slate-950/90 text-white px-4 py-2 text-xs font-black shadow-2xl border border-white/25">
                <span className="w-7 h-7 rounded-full bg-white text-slate-950 flex items-center justify-center text-sm font-black shadow">
                  E
                </span>
                <span>
                  {nearZone.emoji} {nearZone.name} — Nhấn phím E để tương tác
                </span>
              </div>
            )}
          </div>
        )}

        {/* Mobile Virtual Joystick (always usable on touch & compact screens) */}
        <div
          onPointerDown={handleJoyStart}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyEnd}
          onPointerCancel={handleJoyEnd}
          className={`${isTouch ? 'flex' : 'flex sm:hidden'} absolute bottom-4 left-4 w-24 h-24 rounded-full bg-slate-950/45 border-2 border-white/60 items-center justify-center touch-none select-none`}
        >
          <div
            className="w-10 h-10 rounded-full bg-white/90 shadow-lg"
            style={{transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`}}
          />
        </div>

        {/* Desktop quick hint */}
        <div className="hidden sm:flex pointer-events-none absolute bottom-3 right-3 rounded-xl bg-slate-950/75 border border-white/20 px-3 py-1.5 text-[11px] font-bold text-white">
          WASD / ↑↓←→ di chuyển · E tương tác
        </div>
      </div>

      {/* Quick Zone Jump Chips */}
      <div className="flex flex-wrap gap-1.5">
        {GARDEN_ZONES.map((z) => {
          const owned = garden.zones[z.id]?.owned ?? {};
          const cnt = Object.values(owned).reduce((a, b) => a + b, 0);
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.05);
                playerRef.current.x = z.x;
                playerRef.current.z = z.z + z.radius + 0.8;
                setOpenZoneId(z.id);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-2.5 py-1.5 text-[11px] font-extrabold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <span>{z.emoji}</span>
              <span>{z.name}</span>
              <span className="text-[var(--text-muted)] tabular-nums">({cnt})</span>
            </button>
          );
        })}
      </div>

      {/* Zone Interaction Drawer */}
      {openZone && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          onClick={() => setOpenZoneId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-lg font-black font-display text-[var(--text-primary)]">
                  {openZone.emoji} {openZone.name}
                </div>
                <p className="text-xs font-bold text-[var(--accent-primary)]">
                  {openZone.biomeLabel} · Cấp khu {garden.zones[openZone.id]?.level ?? 1}/3
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{openZone.trait}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpenZoneId(null)}
                className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => careZone(openZone)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3 py-2 text-xs font-black cursor-pointer"
              >
                {openZone.kind === 'plant' ? <Droplets className="w-4 h-4" /> : <Heart className="w-4 h-4" />}
                {openZone.kind === 'plant' ? 'Tưới nước (+3đ)' : 'Cho ăn / Vuốt ve (+3đ)'}
              </button>
              <button
                type="button"
                disabled={
                  (garden.zones[openZone.id]?.level ?? 1) >= 3 ||
                  availablePoints < (garden.zones[openZone.id]?.level ?? 1) * 45
                }
                onClick={() => upgradeZone(openZone)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-3 py-2 text-xs font-black disabled:opacity-45 cursor-pointer"
              >
                <ArrowUpCircle className="w-4 h-4" />
                Nâng cấp ({(garden.zones[openZone.id]?.level ?? 1) * 45}đ)
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-black text-[var(--text-primary)]">
                {openZone.kind === 'plant' ? 'Trồng thêm thực vật:' : 'Nhận nuôi động vật:'}
              </p>
              {openZone.species.map((sp) => {
                const cnt = garden.zones[openZone.id]?.owned[sp.id] ?? 0;
                const canBuy = availablePoints >= sp.cost;
                return (
                  <div
                    key={sp.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{sp.emoji}</span>
                      <div>
                        <p className="text-xs font-black text-[var(--text-primary)]">{sp.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">Hiện có: {cnt}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => adoptOrPlant(openZone, sp.id, sp.cost)}
                      className="rounded-xl bg-[var(--accent-primary)] text-white px-3 py-1.5 text-xs font-black disabled:opacity-40 cursor-pointer"
                    >
                      {sp.cost}đ Streak
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
