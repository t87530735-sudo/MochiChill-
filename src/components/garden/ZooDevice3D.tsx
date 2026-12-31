import React, {useEffect, useRef} from 'react';
import * as THREE from 'three';

/** Real-time interactive 3D sculpted leather & canvas explorer backpack (drag to rotate 360°) */
export const Backpack3DViewer: React.FC<{className?: string}> = ({className = ''}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const w = el.clientWidth || 260;
    const h = el.clientHeight || 150;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
    camera.position.set(0, 0.35, 3.3);

    const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#fff7e6', '#2a332b', 1.25);
    const key = new THREE.DirectionalLight('#fff2d6', 2.0);
    key.position.set(3, 4, 4);
    const rim = new THREE.DirectionalLight('#7dd3fc', 0.9);
    rim.position.set(-3, 2, -3);
    scene.add(hemi, key, rim);

    const pack = new THREE.Group();
    const canvasMat = new THREE.MeshStandardMaterial({color: '#2c5e4f', roughness: 0.78});
    const leatherMat = new THREE.MeshStandardMaterial({color: '#7c431f', roughness: 0.56});
    const strapMat = new THREE.MeshStandardMaterial({color: '#4e2b16', roughness: 0.62});
    const brassMat = new THREE.MeshStandardMaterial({color: '#f5b82e', metalness: 0.85, roughness: 0.25});
    const rollMat = new THREE.MeshStandardMaterial({color: '#d9c08a', roughness: 0.84});
    const bottleMat = new THREE.MeshStandardMaterial({color: '#0284c7', metalness: 0.2, roughness: 0.28});
    const capMat = new THREE.MeshStandardMaterial({color: '#0f172a', roughness: 0.45});

    // Main sculpted rounded rucksack body
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 0.68, 14, 22), canvasMat);
    body.scale.set(1.02, 1.0, 0.66);
    body.position.y = 0.04;
    // Upper domed leather flap
    const flap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), leatherMat);
    flap.scale.set(1.05, 0.56, 0.76);
    flap.position.set(0, 0.46, 0.01);
    // Front rounded utility pocket + zipper accent
    const frontPocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.24, 10, 16), leatherMat);
    frontPocket.scale.set(1.24, 0.9, 0.42);
    frontPocket.position.set(0, -0.16, 0.36);
    // Twin vertical leather straps & brass buckles
    for (const sx of [-0.26, 0.26]) {
      const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.72, 6, 10), strapMat);
      strap.scale.set(1.0, 1.0, 0.45);
      strap.position.set(sx, 0.28, 0.38);
      const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 16), brassMat);
      buckle.position.set(sx, 0.08, 0.42);
      pack.add(strap, buckle);
    }
    // Side pockets: water bottle on right, rolled map pouch on left
    const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 10, 14), bottleMat);
    bottle.position.set(0.62, -0.05, 0.02);
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.08, 12), capMat);
    bCap.position.set(0.62, 0.26, 0.02);
    const sidePocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.3, 8, 12), canvasMat);
    sidePocket.position.set(-0.6, -0.12, 0.02);
    // Bedroll strapped beneath pack
    const bedroll = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.86, 10, 16), rollMat);
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, -0.68, 0.02);
    // Curved rear shoulder straps
    for (const sx of [-0.32, 0.32]) {
      const pts = [
        new THREE.Vector3(sx, 0.54, -0.26),
        new THREE.Vector3(sx * 1.15, 0.24, -0.58),
        new THREE.Vector3(sx * 1.05, -0.32, -0.46),
        new THREE.Vector3(sx, -0.46, -0.24),
      ];
      const sh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.058, 10, false), strapMat);
      pack.add(sh);
    }
    // Top grab handle
    const handlePts = [
      new THREE.Vector3(-0.18, 0.72, -0.06),
      new THREE.Vector3(0, 0.9, -0.06),
      new THREE.Vector3(0.18, 0.72, -0.06),
    ];
    const handle = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePts), 12, 0.036, 8, false), strapMat);

    // Subtle soft glowing pedestal disc
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.02, 0.05, 32),
      new THREE.MeshStandardMaterial({color: '#10b981', transparent: true, opacity: 0.16, roughness: 0.4}),
    );
    base.position.y = -0.9;

    pack.add(body, flap, frontPocket, bottle, bCap, sidePocket, bedroll, handle);
    scene.add(pack, base);

    let dragId: number | null = null;
    let lastX = 0;
    let rotY = 0.42;
    let autoSpin = true;

    const onDown = (e: PointerEvent) => {
      dragId = e.pointerId;
      lastX = e.clientX;
      autoSpin = false;
    };
    const onMove = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      rotY += (e.clientX - lastX) * 0.015;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragId = null;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.elapsedTime;
      if (autoSpin) rotY += 0.008;
      pack.rotation.y = rotY;
      pack.position.y = Math.sin(t * 2.0) * 0.05;
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`relative cursor-grab active:cursor-grabbing select-none ${className}`}
      title="Kéo để xoay ba lô 3D 360°"
    />
  );
};

/** Real-time interactive 3D titanium smartphone model (front screen + back triple-lens camera island) */
export const Phone3DViewer: React.FC<{className?: string}> = ({className = ''}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const w = el.clientWidth || 120;
    const h = el.clientHeight || 110;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 20);
    camera.position.set(0, 0.1, 3.0);

    const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#ffffff', '#1e293b', 1.4);
    const key = new THREE.DirectionalLight('#e0f2fe', 2.2);
    key.position.set(2, 3, 4);
    const rim = new THREE.DirectionalLight('#34d399', 1.2);
    rim.position.set(-2, -1, -3);
    scene.add(hemi, key, rim);

    const phone = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.9, roughness: 0.2});
    const bodyMat = new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.72, roughness: 0.26});
    const lensRingMat = new THREE.MeshStandardMaterial({color: '#94a3b8', metalness: 0.92, roughness: 0.18});
    const lensGlassMat = new THREE.MeshStandardMaterial({color: '#0f172a', metalness: 0.95, roughness: 0.05});

    // Screen canvas texture
    const sc = document.createElement('canvas');
    sc.width = 256;
    sc.height = 512;
    const ctx = sc.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#064e3b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ZooOS 3D', 128, 120);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '68px sans-serif';
    ctx.fillText('🦋', 128, 260);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('5G · LIVE MAP', 128, 360);
    const screenTex = new THREE.CanvasTexture(sc);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    const screenMat = new THREE.MeshBasicMaterial({map: screenTex});

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.72, 0.1), frameMat);
    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.66, 0.02), bodyMat);
    backPlate.position.z = -0.05;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.62), screenMat);
    screen.position.z = 0.052;
    // Camera bump island & triple lenses on back
    const bump = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.04), frameMat);
    bump.position.set(-0.2, 0.6, -0.072);
    const lensOffsets: Array<[number, number]> = [
      [-0.27, 0.68],
      [-0.27, 0.52],
      [-0.13, 0.6],
    ];
    for (const [lx, ly] of lensOffsets) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 14), lensRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(lx, ly, -0.095);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.034, 12), lensGlassMat);
      glass.rotation.x = Math.PI / 2;
      glass.position.set(lx, ly, -0.098);
      phone.add(ring, glass);
    }

    phone.add(chassis, backPlate, screen, bump);
    phone.rotation.x = 0.12;
    scene.add(phone);

    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.elapsedTime;
      phone.rotation.y = t * 0.9;
      phone.position.y = Math.sin(t * 2.4) * 0.04;
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      screenTex.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className={className} />;
};
