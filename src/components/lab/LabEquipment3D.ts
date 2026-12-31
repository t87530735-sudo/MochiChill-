import * as THREE from 'three';
import type {LabSubjectId} from '../../data/labLevels';
import {CATEGORY_META, PERIODIC_ELEMENTS} from '../../data/periodicTableData';

function makeScreenTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 160): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBenchBase(disposables: Array<{dispose: () => void}>, width = 1.65, height = 0.85, depth = 0.8, topColor = '#1e293b', legColor = '#475569'): THREE.Group {
  const g = new THREE.Group();
  const topGeo = new THREE.BoxGeometry(width, 0.08, depth);
  const topMat = new THREE.MeshStandardMaterial({color: topColor, roughness: 0.35, metalness: 0.15});
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = height;
  g.add(top);

  const legGeo = new THREE.BoxGeometry(0.08, height, 0.08);
  const legMat = new THREE.MeshStandardMaterial({color: legColor, roughness: 0.4, metalness: 0.65});
  const ox = width * 0.44;
  const oz = depth * 0.4;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(sx * ox, height * 0.5, sz * oz);
      g.add(leg);
    }
  }
  const shelfGeo = new THREE.BoxGeometry(width * 0.88, 0.04, depth * 0.78);
  const shelf = new THREE.Mesh(shelfGeo, legMat);
  shelf.position.y = 0.22;
  g.add(shelf);

  disposables.push(topGeo, topMat, legGeo, legMat, shelfGeo);
  return g;
}

function buildStation(subject: LabSubjectId, id: string, accent: string, disposables: Array<{dispose: () => void}>): THREE.Group {
  const st = new THREE.Group();
  st.userData.equipmentId = id;

  const track = <T extends THREE.Object3D>(obj: T): T => obj;
  const reg = <T extends {dispose: () => void}>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // --- PHYSICS ---
  if (subject === 'physics') {
    if (id === 'mechanics') {
      const bench = makeBenchBase(disposables, 1.5, 0.78, 0.78, '#1e293b');
      // Pendulum gantry frame + brass bob
      const postGeo = reg(new THREE.CylinderGeometry(0.03, 0.035, 1.05, 12));
      const steel = reg(new THREE.MeshStandardMaterial({color: '#cbd5e1', metalness: 0.85, roughness: 0.25}));
      const l = new THREE.Mesh(postGeo, steel);
      l.position.set(-0.42, 1.32, 0);
      const r = new THREE.Mesh(postGeo, steel);
      r.position.set(0.42, 1.32, 0);
      const barGeo = reg(new THREE.BoxGeometry(0.96, 0.05, 0.06));
      const bar = new THREE.Mesh(barGeo, steel);
      bar.position.set(0, 1.84, 0);
      const rodGeo = reg(new THREE.CylinderGeometry(0.008, 0.008, 0.65, 8));
      const rod = new THREE.Mesh(rodGeo, steel);
      rod.position.set(0, 1.5, 0);
      const bobGeo = reg(new THREE.SphereGeometry(0.11, 20, 16));
      const brass = reg(new THREE.MeshStandardMaterial({color: '#eab308', metalness: 0.88, roughness: 0.22}));
      const bob = new THREE.Mesh(bobGeo, brass);
      bob.position.set(0.12, 1.18, 0);
      rod.rotation.z = 0.2;
      // Pulley weight set
      const wGeo = reg(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 16));
      const w = new THREE.Mesh(wGeo, brass);
      w.position.set(-0.28, 0.89, 0.18);
      st.add(bench, l, r, bar, rod, bob, w);
    } else if (id === 'em') {
      const bench = makeBenchBase(disposables, 1.5, 0.78, 0.78, '#1e293b');
      // Copper coil + horseshoe magnet + analog meter
      const coilGeo = reg(new THREE.TorusGeometry(0.18, 0.06, 12, 24));
      const copper = reg(new THREE.MeshStandardMaterial({color: '#d97706', metalness: 0.85, roughness: 0.28}));
      const coil = new THREE.Mesh(coilGeo, copper);
      coil.position.set(-0.3, 1.0, 0);
      const magGeo = reg(new THREE.TorusGeometry(0.16, 0.045, 10, 18, Math.PI));
      const red = reg(new THREE.MeshStandardMaterial({color: '#dc2626', roughness: 0.35, metalness: 0.4}));
      const mag = new THREE.Mesh(magGeo, red);
      mag.position.set(0.28, 0.94, 0.1);
      const meterGeo = reg(new THREE.BoxGeometry(0.32, 0.3, 0.2));
      const meterMat = reg(new THREE.MeshStandardMaterial({color: '#0f172a', roughness: 0.3, metalness: 0.5}));
      const meter = new THREE.Mesh(meterGeo, meterMat);
      meter.position.set(0.02, 0.96, -0.18);
      st.add(bench, coil, mag, meter);
    } else if (id === 'optics') {
      const bench = makeBenchBase(disposables, 1.75, 0.78, 0.7, '#0f172a');
      const railGeo = reg(new THREE.BoxGeometry(1.5, 0.06, 0.14));
      const steel = reg(new THREE.MeshStandardMaterial({color: '#94a3b8', metalness: 0.8, roughness: 0.25}));
      const rail = new THREE.Mesh(railGeo, steel);
      rail.position.set(0, 0.85, 0);
      const laserGeo = reg(new THREE.CylinderGeometry(0.055, 0.065, 0.3, 16));
      const dark = reg(new THREE.MeshStandardMaterial({color: '#334155', metalness: 0.7, roughness: 0.3}));
      const laser = new THREE.Mesh(laserGeo, dark);
      laser.rotation.z = Math.PI / 2;
      laser.position.set(-0.56, 1.05, 0);
      const prismGeo = reg(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 3));
      const glass = reg(new THREE.MeshPhysicalMaterial({color: '#bae6fd', transparent: true, opacity: 0.72, roughness: 0.08, transmission: 0.6}));
      const prism = new THREE.Mesh(prismGeo, glass);
      prism.position.set(0, 1.05, 0);
      const beamGeo = reg(new THREE.CylinderGeometry(0.012, 0.012, 1.12, 8));
      const beamMat = reg(new THREE.MeshBasicMaterial({color: '#38bdf8'}));
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.rotation.z = Math.PI / 2;
      beam.position.set(0.02, 1.05, 0);
      const screenGeo = reg(new THREE.BoxGeometry(0.04, 0.42, 0.42));
      const screenMat = reg(new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.7}));
      const screen = new THREE.Mesh(screenGeo, screenMat);
      screen.position.set(0.62, 1.06, 0);
      st.add(bench, rail, laser, prism, beam, screen);
    } else if (id === 'thermo') {
      const bench = makeBenchBase(disposables, 1.4, 0.78, 0.76, '#1e293b');
      const calGeo = reg(new THREE.CylinderGeometry(0.18, 0.2, 0.38, 20));
      const steel = reg(new THREE.MeshStandardMaterial({color: '#cbd5e1', metalness: 0.85, roughness: 0.22}));
      const cal = new THREE.Mesh(calGeo, steel);
      cal.position.set(-0.22, 1.0, 0);
      const thGeo = reg(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 10));
      const thMat = reg(new THREE.MeshStandardMaterial({color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.6}));
      const th = new THREE.Mesh(thGeo, thMat);
      th.position.set(-0.22, 1.28, 0);
      const heaterGeo = reg(new THREE.BoxGeometry(0.38, 0.12, 0.34));
      const glow = reg(new THREE.MeshStandardMaterial({color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.9}));
      const plate = new THREE.Mesh(heaterGeo, glow);
      plate.position.set(0.28, 0.87, 0);
      st.add(bench, cal, th, plate);
    } else {
      // Acoustics
      const bench = makeBenchBase(disposables, 1.45, 0.78, 0.75, '#1e293b');
      const tubeGeo = reg(new THREE.CylinderGeometry(0.075, 0.075, 0.92, 18));
      const glass = reg(new THREE.MeshStandardMaterial({color: '#bae6fd', transparent: true, opacity: 0.55, roughness: 0.15}));
      const tube = new THREE.Mesh(tubeGeo, glass);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(0, 1.06, 0);
      const forkMat = reg(new THREE.MeshStandardMaterial({color: '#e2e8f0', metalness: 0.9, roughness: 0.18}));
      const forkGeo = reg(new THREE.BoxGeometry(0.05, 0.34, 0.03));
      const f1 = new THREE.Mesh(forkGeo, forkMat);
      f1.position.set(-0.46, 1.05, 0.18);
      const f2 = new THREE.Mesh(forkGeo, forkMat);
      f2.position.set(-0.36, 1.05, 0.18);
      const waveGeo = reg(new THREE.TorusGeometry(0.18, 0.015, 8, 24));
      const waveMat = reg(new THREE.MeshBasicMaterial({color: '#38bdf8', transparent: true, opacity: 0.75}));
      const wave = new THREE.Mesh(waveGeo, waveMat);
      wave.rotation.y = Math.PI / 2;
      wave.position.set(0.45, 1.06, 0);
      st.add(bench, tube, f1, f2, wave);
    }
  }

  // --- CHEMISTRY ---
  else if (subject === 'chemistry') {
    if (id === 'fume-hood') {
      const base = new THREE.Mesh(reg(new THREE.BoxGeometry(1.75, 0.85, 0.9)), reg(new THREE.MeshStandardMaterial({color: '#334155', roughness: 0.45, metalness: 0.3})));
      base.position.y = 0.425;
      const body = new THREE.Mesh(reg(new THREE.BoxGeometry(1.75, 1.45, 0.86)), reg(new THREE.MeshStandardMaterial({color: '#e2e8f0', roughness: 0.5, metalness: 0.2})));
      body.position.set(0, 1.57, -0.02);
      const cavity = new THREE.Mesh(reg(new THREE.BoxGeometry(1.48, 0.98, 0.62)), reg(new THREE.MeshStandardMaterial({color: '#0f172a', emissive: '#0891b2', emissiveIntensity: 0.18})));
      cavity.position.set(0, 1.45, 0.14);
      const sash = new THREE.Mesh(reg(new THREE.BoxGeometry(1.52, 0.66, 0.03)), reg(new THREE.MeshStandardMaterial({color: '#bae6fd', transparent: true, opacity: 0.38, roughness: 0.08})));
      sash.position.set(0, 1.56, 0.42);
      const duct = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.2, 0.24, 0.95, 14)), reg(new THREE.MeshStandardMaterial({color: '#64748b', metalness: 0.8, roughness: 0.35})));
      duct.position.set(0, 2.75, -0.1);
      st.add(base, body, cavity, sash, duct);
    } else if (id === 'chem-cabinet') {
      const cab = new THREE.Mesh(reg(new THREE.BoxGeometry(1.35, 2.05, 0.58)), reg(new THREE.MeshStandardMaterial({color: '#facc15', roughness: 0.4, metalness: 0.35})));
      cab.position.y = 1.025;
      const line = new THREE.Mesh(reg(new THREE.BoxGeometry(0.03, 1.85, 0.6)), reg(new THREE.MeshStandardMaterial({color: '#713f12'})));
      line.position.y = 1.025;
      const sign = new THREE.Mesh(reg(new THREE.BoxGeometry(0.45, 0.22, 0.03)), reg(new THREE.MeshStandardMaterial({color: '#ef4444', emissive: '#b91c1c', emissiveIntensity: 0.35})));
      sign.position.set(0, 1.58, 0.3);
      st.add(cab, line, sign);
    } else if (id === 'eyewash') {
      const pole = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.045, 0.05, 2.25, 14)), reg(new THREE.MeshStandardMaterial({color: '#10b981', metalness: 0.5, roughness: 0.35})));
      pole.position.y = 1.125;
      const bowl = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.26, 0.12, 0.16, 18)), reg(new THREE.MeshStandardMaterial({color: '#22c55e', roughness: 0.28, metalness: 0.35})));
      bowl.position.set(0, 1.08, 0.2);
      const shower = new THREE.Mesh(reg(new THREE.ConeGeometry(0.22, 0.24, 16)), reg(new THREE.MeshStandardMaterial({color: '#16a34a', roughness: 0.3, metalness: 0.45})));
      shower.position.set(0, 2.15, 0.26);
      const cross = new THREE.Mesh(reg(new THREE.BoxGeometry(0.32, 0.32, 0.04)), reg(new THREE.MeshStandardMaterial({color: '#f8fafc', emissive: '#10b981', emissiveIntensity: 0.3})));
      cross.position.set(0, 1.72, 0.08);
      st.add(pole, bowl, shower, cross);
    } else if (id === 'glassware') {
      const bench = makeBenchBase(disposables, 1.5, 0.82, 0.72, '#0f172a');
      const colors = ['#06b6d4', '#22c55e', '#f59e0b', '#ec4899'];
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Mesh(reg(new THREE.ConeGeometry(0.11, 0.34, 16)), reg(new THREE.MeshStandardMaterial({color: colors[i], transparent: true, opacity: 0.78, roughness: 0.12, emissive: colors[i], emissiveIntensity: 0.25})));
        f.position.set(-0.45 + i * 0.3, 1.02, 0);
        st.add(f);
      }
      st.add(bench);
    } else if (id === 'periodic-table') {
      // Standing glowing IUPAC 118-element Periodic Table board
      const steel = reg(new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.78, roughness: 0.3}));
      const legGeo = reg(new THREE.BoxGeometry(0.08, 1.35, 0.08));
      const l = new THREE.Mesh(legGeo, steel);
      l.position.set(-0.92, 0.675, 0);
      const r = new THREE.Mesh(legGeo, steel);
      r.position.set(0.92, 0.675, 0);
      const footGeo = reg(new THREE.BoxGeometry(0.18, 0.06, 0.56));
      const fl = new THREE.Mesh(footGeo, steel);
      fl.position.set(-0.92, 0.03, 0);
      const fr = new THREE.Mesh(footGeo, steel);
      fr.position.set(0.92, 0.03, 0);
      const frame = new THREE.Mesh(reg(new THREE.BoxGeometry(2.42, 1.34, 0.08)), reg(new THREE.MeshStandardMaterial({color: '#0f172a', metalness: 0.65, roughness: 0.3})));
      frame.position.set(0, 1.62, 0);
      const tex = reg(makeScreenTexture((ctx, w, h) => {
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#22d3ee';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BẢNG TUẦN HOÀN HÓA HỌC — 118 NGUYÊN TỐ', w / 2, 24);
        const padX = 14;
        const padY = 34;
        const cellW = (w - padX * 2) / 18;
        const cellH = (h - padY - 12) / 9.4;
        for (const el of PERIODIC_ELEMENTS) {
          const cat = CATEGORY_META[el.category];
          const x = padX + (el.col - 1) * cellW;
          const yOffset = el.row >= 8 ? cellH * 0.35 : 0;
          const y = padY + (el.row - 1) * cellH + yOffset;
          ctx.fillStyle = cat.bg;
          ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
          ctx.strokeStyle = cat.border;
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);
          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText(el.symbol, x + cellW / 2, y + cellH * 0.68);
        }
      }, 512, 280));
      const scr = new THREE.Mesh(reg(new THREE.PlaneGeometry(2.3, 1.22)), reg(new THREE.MeshBasicMaterial({map: tex})));
      scr.position.set(0, 1.62, 0.045);
      st.add(l, r, fl, fr, frame, scr);
    } else {
      const bench = makeBenchBase(disposables, 1.85, 0.84, 0.82, '#111827', '#334155');
      const rack = new THREE.Mesh(reg(new THREE.BoxGeometry(1.6, 0.55, 0.18)), reg(new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.65, roughness: 0.35})));
      rack.position.set(0, 1.15, -0.28);
      const bottle = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 12)), reg(new THREE.MeshStandardMaterial({color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.3})));
      bottle.position.set(-0.4, 1.55, -0.28);
      const bottle2 = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 12)), reg(new THREE.MeshStandardMaterial({color: '#f43f5e', emissive: '#e11d48', emissiveIntensity: 0.3})));
      bottle2.position.set(0.4, 1.55, -0.28);
      st.add(bench, rack, bottle, bottle2);
    }
  }

  // --- BIOLOGY ---
  else if (subject === 'biology') {
    if (id === 'microscope') {
      const bench = makeBenchBase(disposables, 1.55, 0.82, 0.78, '#1e293b');
      for (const ox of [-0.36, 0.36]) {
        const base = new THREE.Mesh(reg(new THREE.BoxGeometry(0.26, 0.06, 0.32)), reg(new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.3})));
        base.position.set(ox, 0.89, 0);
        const arm = new THREE.Mesh(reg(new THREE.BoxGeometry(0.07, 0.48, 0.08)), reg(new THREE.MeshStandardMaterial({color: '#e2e8f0', metalness: 0.5, roughness: 0.3})));
        arm.position.set(ox, 1.12, -0.1);
        const tube = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.04, 0.045, 0.36, 12)), reg(new THREE.MeshStandardMaterial({color: '#0f172a', metalness: 0.75, roughness: 0.25})));
        tube.rotation.x = 0.4;
        tube.position.set(ox, 1.32, 0.04);
        const stage = new THREE.Mesh(reg(new THREE.BoxGeometry(0.22, 0.03, 0.22)), reg(new THREE.MeshStandardMaterial({color: '#334155'})));
        stage.position.set(ox, 1.04, 0.04);
        st.add(base, arm, tube, stage);
      }
      st.add(bench);
    } else if (id === 'dissection') {
      const bench = makeBenchBase(disposables, 1.5, 0.82, 0.78, '#334155');
      const tray = new THREE.Mesh(reg(new THREE.BoxGeometry(0.76, 0.08, 0.5)), reg(new THREE.MeshStandardMaterial({color: '#cbd5e1', metalness: 0.85, roughness: 0.22})));
      tray.position.set(-0.1, 0.9, 0);
      const lamp = new THREE.Mesh(reg(new THREE.SphereGeometry(0.11, 14, 10)), reg(new THREE.MeshStandardMaterial({color: '#fef08a', emissive: '#fde047', emissiveIntensity: 0.8})));
      lamp.position.set(0.42, 1.24, -0.12);
      st.add(bench, tray, lamp);
    } else if (id === 'bio-models') {
      const ped = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.42, 0.46, 0.92, 18)), reg(new THREE.MeshStandardMaterial({color: '#1e293b', roughness: 0.4})));
      ped.position.y = 0.46;
      const dnaA = reg(new THREE.MeshStandardMaterial({color: '#f43f5e', emissive: '#e11d48', emissiveIntensity: 0.45}));
      const dnaB = reg(new THREE.MeshStandardMaterial({color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45}));
      const sph = reg(new THREE.SphereGeometry(0.065, 10, 10));
      for (let i = 0; i < 10; i++) {
        const y = 1.05 + i * 0.14;
        const a = i * 0.65;
        const s1 = new THREE.Mesh(sph, dnaA);
        s1.position.set(Math.cos(a) * 0.22, y, Math.sin(a) * 0.22);
        const s2 = new THREE.Mesh(sph, dnaB);
        s2.position.set(-Math.cos(a) * 0.22, y, -Math.sin(a) * 0.22);
        st.add(s1, s2);
      }
      st.add(ped);
    } else {
      // Cryo storage cabinet
      const fridge = new THREE.Mesh(reg(new THREE.BoxGeometry(1.25, 2.05, 0.72)), reg(new THREE.MeshStandardMaterial({color: '#e2e8f0', metalness: 0.45, roughness: 0.3})));
      fridge.position.y = 1.025;
      const win = new THREE.Mesh(reg(new THREE.BoxGeometry(0.95, 1.35, 0.05)), reg(new THREE.MeshStandardMaterial({color: '#0ea5e9', emissive: '#0369a1', emissiveIntensity: 0.38, transparent: true, opacity: 0.85})));
      win.position.set(0, 1.15, 0.36);
      st.add(fridge, win);
    }
  }

  // --- CIRCUIT / ELECTRONICS ---
  else if (subject === 'circuit') {
    if (id === 'esd-bench' || id === 'breadboard') {
      const bench = makeBenchBase(disposables, 1.65, 0.82, 0.82, '#064e3b', '#334155');
      const bb = new THREE.Mesh(reg(new THREE.BoxGeometry(0.7, 0.05, 0.42)), reg(new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.55})));
      bb.position.set(-0.22, 0.88, 0.08);
      const bin = new THREE.Mesh(reg(new THREE.BoxGeometry(0.45, 0.3, 0.28)), reg(new THREE.MeshStandardMaterial({color: '#3b82f6', roughness: 0.4})));
      bin.position.set(0.44, 1.01, -0.16);
      st.add(bench, bb, bin);
    } else if (id === 'oscilloscope') {
      const bench = makeBenchBase(disposables, 1.45, 0.82, 0.76, '#1e293b');
      const body = new THREE.Mesh(reg(new THREE.BoxGeometry(0.76, 0.46, 0.36)), reg(new THREE.MeshStandardMaterial({color: '#e2e8f0', roughness: 0.35, metalness: 0.3})));
      body.position.set(0, 1.09, -0.05);
      const tex = reg(makeScreenTexture((ctx, w, h) => {
        ctx.fillStyle = '#052e16';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 1;
        for (let i = 0; i < w; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke(); }
        for (let j = 0; j < h; j += 32) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(w, j); ctx.stroke(); }
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x < w; x += 2) {
          const y = h / 2 + Math.sin(x * 0.09) * 42;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }));
      const scr = new THREE.Mesh(reg(new THREE.PlaneGeometry(0.46, 0.3)), reg(new THREE.MeshBasicMaterial({map: tex})));
      scr.position.set(-0.08, 1.1, 0.14);
      st.add(bench, body, scr);
    } else if (id === 'dc-psu') {
      const bench = makeBenchBase(disposables, 1.35, 0.82, 0.72, '#1e293b');
      const psu = new THREE.Mesh(reg(new THREE.BoxGeometry(0.62, 0.42, 0.42)), reg(new THREE.MeshStandardMaterial({color: '#cbd5e1', metalness: 0.65, roughness: 0.3})));
      psu.position.set(0, 1.07, 0);
      const led = new THREE.Mesh(reg(new THREE.BoxGeometry(0.28, 0.1, 0.03)), reg(new THREE.MeshBasicMaterial({color: '#f59e0b'})));
      led.position.set(-0.1, 1.16, 0.21);
      st.add(bench, psu, led);
    } else if (id === 'vom') {
      const bench = makeBenchBase(disposables, 1.3, 0.82, 0.72, '#1e293b');
      const vom = new THREE.Mesh(reg(new THREE.BoxGeometry(0.32, 0.48, 0.14)), reg(new THREE.MeshStandardMaterial({color: '#facc15', roughness: 0.35})));
      vom.rotation.x = -0.35;
      vom.position.set(0, 1.06, 0.04);
      const lcd = new THREE.Mesh(reg(new THREE.BoxGeometry(0.24, 0.14, 0.03)), reg(new THREE.MeshBasicMaterial({color: '#94a3b8'})));
      lcd.rotation.x = -0.35;
      lcd.position.set(0, 1.18, 0.09);
      st.add(bench, vom, lcd);
    } else {
      // Soldering + fume extractor
      const bench = makeBenchBase(disposables, 1.45, 0.82, 0.76, '#1e293b');
      const iron = new THREE.Mesh(reg(new THREE.BoxGeometry(0.38, 0.22, 0.3)), reg(new THREE.MeshStandardMaterial({color: '#2563eb', roughness: 0.35})));
      iron.position.set(-0.26, 0.97, 0);
      const hood = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.18, 0.08, 0.36, 14)), reg(new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.8, roughness: 0.3})));
      hood.rotation.x = 0.75;
      hood.position.set(0.28, 1.42, -0.05);
      const arm = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 10)), reg(new THREE.MeshStandardMaterial({color: '#334155', metalness: 0.7})));
      arm.position.set(0.28, 1.15, -0.22);
      st.add(bench, iron, hood, arm);
    }
  }

  // --- MATH ---
  else if (subject === 'math') {
    if (id === 'smartboard') {
      const frame = new THREE.Mesh(reg(new THREE.BoxGeometry(2.15, 1.25, 0.08)), reg(new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.6, roughness: 0.3})));
      frame.position.y = 1.65;
      const tex = reg(makeScreenTexture((ctx, w, h) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#334155';
        for (let i = 0; i < w; i += 24) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke(); }
        for (let j = 0; j < h; j += 24) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(w, j); ctx.stroke(); }
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x < w; x += 2) {
          const nx = (x - w / 2) / 38;
          const y = h / 2 - nx * nx * 18 + 38;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }, 320, 180));
      const scr = new THREE.Mesh(reg(new THREE.PlaneGeometry(1.98, 1.1)), reg(new THREE.MeshBasicMaterial({map: tex})));
      scr.position.set(0, 1.65, 0.05);
      const stand = new THREE.Mesh(reg(new THREE.BoxGeometry(1.5, 0.08, 0.6)), reg(new THREE.MeshStandardMaterial({color: '#475569'})));
      stand.position.y = 0.04;
      const legL = new THREE.Mesh(reg(new THREE.BoxGeometry(0.08, 1.1, 0.08)), reg(new THREE.MeshStandardMaterial({color: '#475569'})));
      legL.position.set(-0.68, 0.55, 0);
      const legR = legL.clone();
      legR.position.x = 0.68;
      st.add(frame, scr, stand, legL, legR);
    } else if (id === 'geo-models') {
      const bench = makeBenchBase(disposables, 1.65, 0.82, 0.78, '#1e1b4b');
      const m1 = new THREE.Mesh(reg(new THREE.ConeGeometry(0.18, 0.42, 18)), reg(new THREE.MeshStandardMaterial({color: '#818cf8', transparent: true, opacity: 0.75, roughness: 0.15})));
      m1.position.set(-0.46, 1.07, 0);
      const m2 = new THREE.Mesh(reg(new THREE.IcosahedronGeometry(0.2, 0)), reg(new THREE.MeshStandardMaterial({color: '#38bdf8', transparent: true, opacity: 0.78, roughness: 0.15})));
      m2.position.set(0, 1.07, 0);
      const m3 = new THREE.Mesh(reg(new THREE.TorusGeometry(0.16, 0.06, 12, 24)), reg(new THREE.MeshStandardMaterial({color: '#f472b6', roughness: 0.25})));
      m3.position.set(0.46, 1.07, 0);
      st.add(bench, m1, m2, m3);
    } else if (id === 'measure-tools') {
      const bench = makeBenchBase(disposables, 1.5, 0.82, 0.78, '#1e293b');
      const brass = reg(new THREE.MeshStandardMaterial({color: '#eab308', metalness: 0.88, roughness: 0.22}));
      const post = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.03, 0.04, 0.62, 12)), brass);
      post.position.set(-0.22, 1.15, 0);
      const beam = new THREE.Mesh(reg(new THREE.BoxGeometry(0.7, 0.035, 0.04)), brass);
      beam.position.set(-0.22, 1.44, 0);
      const panGeo = reg(new THREE.CylinderGeometry(0.13, 0.09, 0.04, 14));
      const pL = new THREE.Mesh(panGeo, brass);
      pL.position.set(-0.55, 1.24, 0);
      const pR = new THREE.Mesh(panGeo, brass);
      pR.position.set(0.11, 1.24, 0);
      const ruler = new THREE.Mesh(reg(new THREE.BoxGeometry(0.95, 0.03, 0.12)), reg(new THREE.MeshStandardMaterial({color: '#f59e0b', roughness: 0.4})));
      ruler.position.set(0.2, 0.88, 0.22);
      st.add(bench, post, beam, pL, pR, ruler);
    } else {
      // GeoGebra PC
      const bench = makeBenchBase(disposables, 1.45, 0.82, 0.75, '#0f172a');
      const mon = new THREE.Mesh(reg(new THREE.BoxGeometry(0.95, 0.56, 0.05)), reg(new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.6})));
      mon.position.set(0, 1.28, -0.14);
      const scr = new THREE.Mesh(reg(new THREE.PlaneGeometry(0.86, 0.48)), reg(new THREE.MeshBasicMaterial({color: '#6366f1'})));
      scr.position.set(0, 1.28, -0.11);
      st.add(bench, mon, scr);
    }
  }

  // --- ASTRONOMY / EARTH / ENV ---
  else if (subject === 'astronomy') {
    if (id === 'telescope') {
      const tripodMat = reg(new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.7, roughness: 0.35}));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.03, 0.025, 1.45, 8)), tripodMat);
        leg.position.set(Math.cos(a) * 0.36, 0.68, Math.sin(a) * 0.36);
        leg.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
        st.add(leg);
      }
      const tube = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.11, 0.14, 1.45, 16)), reg(new THREE.MeshStandardMaterial({color: '#f8fafc', metalness: 0.5, roughness: 0.25})));
      tube.rotation.z = -0.85;
      tube.position.set(0, 1.55, 0);
      st.add(tube);
    } else if (id === 'orrery') {
      const ped = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.32, 0.38, 1.0, 16)), reg(new THREE.MeshStandardMaterial({color: '#1e293b', roughness: 0.4})));
      ped.position.y = 0.5;
      const sun = new THREE.Mesh(reg(new THREE.SphereGeometry(0.18, 16, 12)), reg(new THREE.MeshBasicMaterial({color: '#fde047'})));
      sun.position.y = 1.45;
      const ring = new THREE.Mesh(reg(new THREE.TorusGeometry(0.55, 0.015, 8, 28)), reg(new THREE.MeshBasicMaterial({color: '#38bdf8'})));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.45;
      const planet = new THREE.Mesh(reg(new THREE.SphereGeometry(0.09, 12, 10)), reg(new THREE.MeshStandardMaterial({color: '#22c55e'})));
      planet.position.set(0.55, 1.45, 0);
      st.add(ped, sun, ring, planet);
    } else if (id === 'globe') {
      const ped = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.28, 0.34, 0.9, 14)), reg(new THREE.MeshStandardMaterial({color: '#334155', metalness: 0.6})));
      ped.position.y = 0.45;
      const earth = new THREE.Mesh(reg(new THREE.SphereGeometry(0.42, 20, 16)), reg(new THREE.MeshStandardMaterial({color: '#0284c7', roughness: 0.45})));
      earth.position.y = 1.42;
      const ring = new THREE.Mesh(reg(new THREE.TorusGeometry(0.49, 0.025, 8, 28)), reg(new THREE.MeshStandardMaterial({color: '#eab308', metalness: 0.85, roughness: 0.25})));
      ring.rotation.z = 0.41;
      ring.position.y = 1.42;
      st.add(ped, earth, ring);
    } else if (id === 'weather-station') {
      const mast = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.035, 0.045, 2.25, 10)), reg(new THREE.MeshStandardMaterial({color: '#cbd5e1', metalness: 0.8, roughness: 0.3})));
      mast.position.y = 1.125;
      const solar = new THREE.Mesh(reg(new THREE.BoxGeometry(0.55, 0.04, 0.36)), reg(new THREE.MeshStandardMaterial({color: '#1d4ed8', metalness: 0.7, roughness: 0.2})));
      solar.rotation.x = 0.5;
      solar.position.set(0, 1.35, 0.22);
      const cupMat = reg(new THREE.MeshStandardMaterial({color: '#f8fafc'}));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const c = new THREE.Mesh(reg(new THREE.SphereGeometry(0.07, 8, 8)), cupMat);
        c.position.set(Math.cos(a) * 0.28, 2.28, Math.sin(a) * 0.28);
        st.add(c);
      }
      st.add(mast, solar);
    } else {
      // Mineral specimens or water/air env kit
      const bench = makeBenchBase(disposables, 1.55, 0.82, 0.78, '#064e3b');
      const cols = id === 'minerals' ? ['#94a3b8', '#a855f7', '#d97706', '#64748b'] : ['#06b6d4', '#10b981', '#eab308', '#38bdf8'];
      for (let i = 0; i < 4; i++) {
        const rock = new THREE.Mesh(
          reg(id === 'minerals' ? new THREE.DodecahedronGeometry(0.14, 0) : new THREE.CylinderGeometry(0.08, 0.08, 0.32, 12)),
          reg(new THREE.MeshStandardMaterial({color: cols[i], roughness: 0.4, metalness: 0.25})),
        );
        rock.position.set(-0.46 + i * 0.3, 1.0, 0);
        st.add(rock);
      }
      st.add(bench);
    }
  }

  // --- ART STUDIO ---
  else if (subject === 'art') {
    if (id === 'easel') {
      const wood = reg(new THREE.MeshStandardMaterial({color: '#a16207', roughness: 0.72}));
      const l = new THREE.Mesh(reg(new THREE.BoxGeometry(0.06, 1.9, 0.06)), wood);
      l.position.set(-0.34, 0.92, 0);
      l.rotation.z = -0.14;
      const r = l.clone();
      r.position.x = 0.34;
      r.rotation.z = 0.14;
      const canvas = new THREE.Mesh(reg(new THREE.BoxGeometry(0.95, 0.72, 0.04)), reg(new THREE.MeshStandardMaterial({color: '#fdf2f8', roughness: 0.85})));
      canvas.position.set(0, 1.32, 0.06);
      canvas.rotation.x = -0.12;
      st.add(l, r, canvas);
    } else if (id === 'drafting-desk') {
      const bench = makeBenchBase(disposables, 1.7, 0.82, 0.85, '#78350f', '#475569');
      const lamp = new THREE.Mesh(reg(new THREE.BoxGeometry(0.9, 0.06, 0.14)), reg(new THREE.MeshStandardMaterial({color: '#fffbeb', emissive: '#fef3c7', emissiveIntensity: 1.1})));
      lamp.position.set(0, 1.75, 0);
      st.add(bench, lamp);
    } else if (id === 'brush-sink') {
      const body = new THREE.Mesh(reg(new THREE.BoxGeometry(1.1, 0.88, 0.72)), reg(new THREE.MeshStandardMaterial({color: '#cbd5e1', metalness: 0.8, roughness: 0.28})));
      body.position.y = 0.44;
      const faucet = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 10)), reg(new THREE.MeshStandardMaterial({color: '#e2e8f0', metalness: 0.95, roughness: 0.15})));
      faucet.position.set(0, 1.06, -0.22);
      st.add(body, faucet);
    } else if (id === 'paper-cabinet') {
      const cab = new THREE.Mesh(reg(new THREE.BoxGeometry(1.5, 1.3, 0.75)), reg(new THREE.MeshStandardMaterial({color: '#451a03', roughness: 0.7})));
      cab.position.y = 0.65;
      st.add(cab);
    } else if (id === 'pottery-zone') {
      const wheel = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.45, 0.5, 0.75, 18)), reg(new THREE.MeshStandardMaterial({color: '#64748b', roughness: 0.5})));
      wheel.position.y = 0.375;
      const vase = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 16)), reg(new THREE.MeshStandardMaterial({color: '#c2410c', roughness: 0.72})));
      vase.position.y = 0.98;
      st.add(wheel, vase);
    } else {
      // Ventilation grille
      const vent = new THREE.Mesh(reg(new THREE.BoxGeometry(1.15, 0.85, 0.16)), reg(new THREE.MeshStandardMaterial({color: '#94a3b8', metalness: 0.85, roughness: 0.32})));
      vent.position.y = 1.95;
      st.add(vent);
    }
  }

  // --- MUSIC & PERFORMING ARTS ---
  else if (subject === 'music') {
    if (id === 'acoustic') {
      const panel = new THREE.Mesh(reg(new THREE.BoxGeometry(1.65, 1.95, 0.14)), reg(new THREE.MeshStandardMaterial({color: '#1e1b4b', roughness: 0.95})));
      panel.position.y = 1.25;
      const foam = reg(new THREE.ConeGeometry(0.12, 0.14, 4));
      const fMat = reg(new THREE.MeshStandardMaterial({color: '#312e81', roughness: 0.98}));
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const p = new THREE.Mesh(foam, fMat);
          p.rotation.x = Math.PI / 2;
          p.position.set(-0.55 + c * 0.37, 0.7 + r * 0.38, 0.11);
          st.add(p);
        }
      }
      st.add(panel);
    } else if (id === 'instruments') {
      // Upright piano + guitar silhouette
      const piano = new THREE.Mesh(reg(new THREE.BoxGeometry(1.55, 1.22, 0.56)), reg(new THREE.MeshStandardMaterial({color: '#0f172a', roughness: 0.18, metalness: 0.3})));
      piano.position.set(-0.22, 0.61, 0);
      const keys = new THREE.Mesh(reg(new THREE.BoxGeometry(1.4, 0.08, 0.24)), reg(new THREE.MeshStandardMaterial({color: '#f8fafc', roughness: 0.2})));
      keys.position.set(-0.22, 0.76, 0.34);
      const guitar = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 16)), reg(new THREE.MeshStandardMaterial({color: '#b45309', roughness: 0.45})));
      guitar.rotation.x = Math.PI / 2;
      guitar.position.set(0.82, 0.68, 0.06);
      st.add(piano, keys, guitar);
    } else if (id === 'pa-system') {
      const spkMat = reg(new THREE.MeshStandardMaterial({color: '#111827', roughness: 0.65}));
      const coneMat = reg(new THREE.MeshStandardMaterial({color: '#ec4899', emissive: '#db2777', emissiveIntensity: 0.35}));
      for (const ox of [-0.52, 0.52]) {
        const cab = new THREE.Mesh(reg(new THREE.BoxGeometry(0.52, 1.1, 0.45)), spkMat);
        cab.position.set(ox, 0.55, 0);
        const w = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16)), coneMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(ox, 0.42, 0.23);
        st.add(cab, w);
      }
    } else if (id === 'microphones') {
      const stand = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.025, 0.03, 1.65, 10)), reg(new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.85})));
      stand.position.y = 0.825;
      const mic = new THREE.Mesh(reg(new THREE.CapsuleGeometry(0.06, 0.18, 6, 12)), reg(new THREE.MeshStandardMaterial({color: '#e2e8f0', metalness: 0.9, roughness: 0.2})));
      mic.position.set(0, 1.68, 0.12);
      st.add(stand, mic);
    } else {
      // DAW PC workstation
      const bench = makeBenchBase(disposables, 1.55, 0.82, 0.76, '#0f172a');
      const scrTex = reg(makeScreenTexture((ctx, w, h) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
        const colors = ['#ec4899', '#a855f7', '#38bdf8', '#22c55e'];
        for (let t = 0; t < 4; t++) {
          ctx.fillStyle = colors[t];
          for (let x = 8; x < w - 8; x += 14) {
            const hh = 6 + ((x * (t + 3)) % 18);
            ctx.fillRect(x, 20 + t * 34 + (20 - hh) / 2, 10, hh);
          }
        }
      }));
      const scr = new THREE.Mesh(reg(new THREE.PlaneGeometry(1.1, 0.56)), reg(new THREE.MeshBasicMaterial({map: scrTex})));
      scr.position.set(0, 1.25, -0.1);
      st.add(bench, scr);
    }
  }

  // --- COMPUTER SCIENCE & ROBOTICS ---
  else if (subject === 'cs') {
    if (id === 'workstation') {
      const bench = makeBenchBase(disposables, 1.75, 0.82, 0.76, '#0f172a');
      for (const ox of [-0.42, 0.42]) {
        const mon = new THREE.Mesh(reg(new THREE.BoxGeometry(0.7, 0.44, 0.04)), reg(new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.7})));
        mon.position.set(ox, 1.22, -0.15);
        const scr = new THREE.Mesh(reg(new THREE.PlaneGeometry(0.64, 0.38)), reg(new THREE.MeshBasicMaterial({color: '#14b8a6'})));
        scr.position.set(ox, 1.22, -0.125);
        st.add(mon, scr);
      }
      st.add(bench);
    } else if (id === 'projector') {
      const scr = new THREE.Mesh(reg(new THREE.BoxGeometry(2.1, 1.22, 0.08)), reg(new THREE.MeshStandardMaterial({color: '#0f172a', emissive: '#0d9488', emissiveIntensity: 0.35})));
      scr.position.y = 1.7;
      const post = new THREE.Mesh(reg(new THREE.BoxGeometry(0.14, 1.2, 0.14)), reg(new THREE.MeshStandardMaterial({color: '#475569'})));
      post.position.y = 0.6;
      st.add(scr, post);
    } else if (id === 'arduino-kit') {
      const bench = makeBenchBase(disposables, 1.45, 0.82, 0.75, '#0f172a');
      const board = new THREE.Mesh(reg(new THREE.BoxGeometry(0.45, 0.04, 0.32)), reg(new THREE.MeshStandardMaterial({color: '#0d9488', roughness: 0.35})));
      board.position.set(-0.26, 0.88, 0.08);
      const bot = new THREE.Mesh(reg(new THREE.BoxGeometry(0.32, 0.24, 0.32)), reg(new THREE.MeshStandardMaterial({color: '#38bdf8', metalness: 0.5, roughness: 0.3})));
      bot.position.set(0.32, 0.98, 0.04);
      st.add(bench, board, bot);
    } else {
      // Enclosed 3D printer
      const box = new THREE.Mesh(reg(new THREE.BoxGeometry(0.95, 1.15, 0.85)), reg(new THREE.MeshStandardMaterial({color: '#1e293b', metalness: 0.65, roughness: 0.3})));
      box.position.y = 0.575;
      const chamber = new THREE.Mesh(reg(new THREE.BoxGeometry(0.75, 0.72, 0.05)), reg(new THREE.MeshStandardMaterial({color: '#2dd4bf', emissive: '#0f766e', emissiveIntensity: 0.5, transparent: true, opacity: 0.45})));
      chamber.position.set(0, 0.64, 0.43);
      const printObj = new THREE.Mesh(reg(new THREE.ConeGeometry(0.14, 0.26, 12)), reg(new THREE.MeshStandardMaterial({color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.35})));
      printObj.position.set(0, 0.42, 0);
      st.add(box, chamber, printObj);
    }
  }

  // Subtle floor ring accent beneath each station (highlights when inspected!)
  const haloGeo = reg(new THREE.RingGeometry(0.78, 0.92, 24));
  const haloMat = reg(new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
  }));
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.025;
  halo.userData.isHalo = true;
  st.add(halo);

  return track(st);
}

const SUBJECT_STATION_IDS: Record<LabSubjectId, string[]> = {
  physics: ['mechanics', 'em', 'optics', 'thermo', 'acoustics'],
  chemistry: ['chem-bench', 'fume-hood', 'chem-cabinet', 'glassware', 'eyewash', 'periodic-table'],
  biology: ['microscope', 'dissection', 'bio-models', 'cryo-storage'],
  circuit: ['esd-bench', 'dc-psu', 'vom', 'oscilloscope', 'breadboard', 'soldering'],
  math: ['geo-models', 'measure-tools', 'smartboard', 'geogebra-pc'],
  astronomy: ['telescope', 'orrery', 'globe', 'minerals', 'weather-station', 'env-kit'],
  art: ['easel', 'drafting-desk', 'brush-sink', 'paper-cabinet', 'pottery-zone', 'ventilation'],
  music: ['acoustic', 'instruments', 'pa-system', 'microphones', 'daw-pc'],
  cs: ['workstation', 'projector', 'arduino-kit', 'printer-3d'],
};

export interface LabEquipmentRigHandle {
  group: THREE.Group;
  highlight: (equipmentId: string | null) => void;
  showOnly: (equipmentId: string | null) => void;
  dispose: () => void;
}

/**
 * Builds full procedural 3D equipment furnishings for the active subject.
 * By default in level-locked mode, `showOnly(equipmentId)` displays ONLY the
 * equipment assigned to the current Grade/Level prominently behind the center
 * apparatus, hiding all other stations so learners cannot freely switch equipment.
 */
export function buildLabEquipmentRig(
  subject: LabSubjectId,
  radius: number,
  floorY: number,
  accent: string,
): LabEquipmentRigHandle {
  const group = new THREE.Group();
  const disposables: Array<{dispose: () => void}> = [];
  const ids = SUBJECT_STATION_IDS[subject] ?? [];
  const baseScale = Math.max(0.78, Math.min(2.15, radius / 5.5));
  const ringR = radius * 0.9;
  const featuredZ = -radius * 0.72;
  const stationMap = new Map<string, {obj: THREE.Group; halo: THREE.MeshBasicMaterial; arcPos: THREE.Vector3}>();

  const count = ids.length;
  ids.forEach((id, idx) => {
    const t = count <= 1 ? 0.5 : idx / (count - 1);
    const angle = Math.PI * 1.06 + t * Math.PI * 0.88;
    const arcPos = new THREE.Vector3(Math.cos(angle) * ringR, floorY, Math.sin(angle) * ringR);
    const st = buildStation(subject, id, accent, disposables);
    st.position.copy(arcPos);
    st.lookAt(0, floorY, 0);
    st.scale.setScalar(baseScale);
    // Start hidden until level equipment focus event locks onto the active station
    st.visible = false;

    let haloMat: THREE.MeshBasicMaterial | null = null;
    st.traverse((child) => {
      if (child instanceof THREE.Mesh && child.userData.isHalo && child.material instanceof THREE.MeshBasicMaterial) {
        haloMat = child.material;
      }
    });
    if (haloMat) {
      stationMap.set(id, {obj: st, halo: haloMat, arcPos});
    }
    group.add(st);
  });

  const showOnly = (equipmentId: string | null) => {
    stationMap.forEach(({obj, halo}, id) => {
      const match = Boolean(equipmentId && id === equipmentId);
      obj.visible = match;
      if (match) {
        // Place the unlocked equipment station front-and-center behind the apparatus facing the camera
        obj.position.set(0, floorY, featuredZ);
        obj.lookAt(0, floorY, 4);
        obj.scale.setScalar(baseScale * 1.24);
        halo.color.set('#fde047');
        halo.opacity = 0.72;
      } else {
        halo.color.set(accent);
        halo.opacity = 0.16;
      }
    });
  };

  const highlight = (equipmentId: string | null) => {
    showOnly(equipmentId);
  };

  return {
    group,
    highlight,
    showOnly,
    dispose() {
      for (const d of disposables) d.dispose();
      stationMap.clear();
    },
  };
}
