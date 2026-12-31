import * as THREE from 'three';
import {ZOO_FOOD_ITEMS} from '../../data/saigonZooData';

/** Collect emissive-capable materials so hover glow lights up only the selected stacked item. */
function tagItemGroup(group: THREE.Group, itemId: string, mats: THREE.MeshStandardMaterial[]): THREE.Group {
  group.userData.itemId = itemId;
  group.userData.emissiveMats = mats;
  group.userData.baseScales = group.scale.clone();
  group.traverse((obj) => {
    obj.userData.itemId = itemId;
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });
  return group;
}

function makeMat(
  params: THREE.MeshStandardMaterialParameters,
  bucket: THREE.MeshStandardMaterial[],
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  bucket.push(m);
  return m;
}

/**
 * Build a distinct, multi-part, organic 3D miniature prop for every Zoo inventory item.
 * Zero bare BoxGeometry placeholders; each material is tracked for hover emissive highlight.
 */
export function build3DItemMesh(itemId: string): THREE.Group {
  const g = new THREE.Group();
  const mats: THREE.MeshStandardMaterial[] = [];

  if (itemId === 'sugarcane_juice' || itemId === 'kumquat_tea') {
    const isTea = itemId === 'kumquat_tea';
    const cupMat = makeMat({color: '#e8f4f8', roughness: 0.14, metalness: 0.05, transparent: true, opacity: 0.62}, mats);
    const liquidMat = makeMat({color: isTea ? '#d97706' : '#a3be47', roughness: 0.25}, mats);
    const lidMat = makeMat({color: '#f1f5f9', roughness: 0.22, transparent: true, opacity: 0.78}, mats);
    const strawMat = makeMat({color: isTea ? '#f97316' : '#16a34a', roughness: 0.42}, mats);
    const iceMat = makeMat({color: '#e0f2fe', roughness: 0.12, transparent: true, opacity: 0.8}, mats);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.042, 0.145, 18), cupMat);
    cup.position.y = 0.072;
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.039, 0.112, 18), liquidMat);
    liquid.position.y = 0.058;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), lidMat);
    dome.position.y = 0.144;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.006, 8, 20), lidMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.144;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 8), strawMat);
    straw.position.set(0.012, 0.14, 0.006);
    straw.rotation.z = -0.14;
    g.add(cup, liquid, dome, rim, straw);

    for (let i = 0; i < 3; i++) {
      const ice = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), iceMat);
      ice.position.set(Math.cos(i * 2.1) * 0.024, 0.112 + (i % 2) * 0.01, Math.sin(i * 2.1) * 0.022);
      g.add(ice);
    }
    if (isTea) {
      const limeMat = makeMat({color: '#65a30d', roughness: 0.48}, mats);
      const lime = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 14), limeMat);
      lime.rotation.z = 0.45;
      lime.position.set(-0.02, 0.118, 0.016);
      g.add(lime);
    }
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'water') {
    const plasticMat = makeMat({color: '#bae6fd', roughness: 0.15, transparent: true, opacity: 0.72}, mats);
    const labelMat = makeMat({color: '#0284c7', roughness: 0.42}, mats);
    const capMat = makeMat({color: '#0369a1', roughness: 0.32}, mats);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.095, 10, 16), plasticMat);
    body.position.y = 0.088;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0435, 0.0435, 0.055, 16), labelMat);
    label.position.y = 0.085;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.032, 0.036, 14), plasticMat);
    neck.position.y = 0.165;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 14), capMat);
    cap.position.y = 0.188;
    g.add(body, label, neck, cap);
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'ice_cream') {
    const coneMat = makeMat({color: '#c68b52', roughness: 0.85}, mats);
    const scoop1Mat = makeMat({color: '#fef3c7', roughness: 0.62}, mats);
    const scoop2Mat = makeMat({color: '#f472b6', roughness: 0.6}, mats);
    const cherryMat = makeMat({color: '#dc2626', roughness: 0.25}, mats);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.135, 16), coneMat);
    cone.rotation.x = Math.PI;
    cone.position.y = 0.068;
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), scoop1Mat);
    s1.position.y = 0.145;
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), scoop2Mat);
    s2.position.set(0.008, 0.195, -0.004);
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 10), cherryMat);
    cherry.position.set(0.01, 0.232, 0);
    g.add(cone, s1, s2, cherry);
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'fan') {
    const bambooMat = makeMat({color: '#d4a359', roughness: 0.72}, mats);
    const paperMat = makeMat({color: '#fde68a', roughness: 0.78, side: THREE.DoubleSide}, mats);
    const rimMat = makeMat({color: '#b91c1c', roughness: 0.62}, mats);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.07, 6, 10), bambooMat);
    handle.position.y = 0.04;
    const fanArc = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.025, 0.01, 18, 1, false, -Math.PI * 0.42, Math.PI * 0.84), paperMat);
    fanArc.rotation.x = Math.PI / 2;
    fanArc.position.set(0, 0.1, 0);
    const border = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.007, 8, 20, Math.PI * 0.84), rimMat);
    border.rotation.z = Math.PI * 0.08;
    border.position.set(0, 0.1, 0);
    g.add(handle, fanArc, border);
    for (let i = -3; i <= 3; i++) {
      const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.095, 4, 6), bambooMat);
      rib.position.set(Math.sin(i * 0.2) * 0.055, 0.105, 0.004);
      rib.rotation.z = -i * 0.2;
      g.add(rib);
    }
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'banh_mi') {
    const crustMat = makeMat({color: '#d9913b', roughness: 0.76}, mats);
    const crumbMat = makeMat({color: '#f5deb3', roughness: 0.88}, mats);
    const lettuceMat = makeMat({color: '#4d7c0f', roughness: 0.72}, mats);
    const meatMat = makeMat({color: '#991b1b', roughness: 0.65}, mats);
    const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.14, 10, 18), crustMat);
    loaf.rotation.z = Math.PI / 2;
    loaf.scale.set(0.86, 1.0, 1.0);
    loaf.position.y = 0.046;
    const filling = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.11, 8, 12), crumbMat);
    filling.rotation.z = Math.PI / 2;
    filling.position.set(0, 0.062, 0.014);
    const greens = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.115, 6, 10), lettuceMat);
    greens.rotation.z = Math.PI / 2;
    greens.position.set(0, 0.068, 0.03);
    const pate = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.1, 6, 8), meatMat);
    pate.rotation.z = Math.PI / 2;
    pate.position.set(0, 0.055, 0.032);
    g.add(loaf, filling, greens, pate);
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'corn') {
    const cobMat = makeMat({color: '#facc15', roughness: 0.56}, mats);
    const huskMat = makeMat({color: '#65a30d', roughness: 0.74}, mats);
    const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.135, 10, 16), cobMat);
    cob.position.y = 0.1;
    cob.rotation.z = 0.12;
    g.add(cob);
    [-0.028, 0.028].forEach((hx, idx) => {
      const husk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.095, 8), huskMat);
      husk.position.set(hx, 0.055, idx === 0 ? 0.012 : -0.012);
      husk.rotation.z = idx === 0 ? 0.5 : -0.45;
      g.add(husk);
    });
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'fruit_cup') {
    const cupMat = makeMat({color: '#f8fafc', roughness: 0.2, transparent: true, opacity: 0.65}, mats);
    const melonMat = makeMat({color: '#e11d48', roughness: 0.52}, mats);
    const mangoMat = makeMat({color: '#fbbf24', roughness: 0.48}, mats);
    const kiwiMat = makeMat({color: '#65a30d', roughness: 0.58}, mats);
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.088, 18), cupMat);
    tub.position.y = 0.044;
    const melon = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), melonMat);
    melon.position.set(-0.022, 0.072, 0.01);
    const mango = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), mangoMat);
    mango.position.set(0.024, 0.076, -0.008);
    const kiwi = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), kiwiMat);
    kiwi.position.set(0.002, 0.088, 0.02);
    g.add(tub, melon, mango, kiwi);
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'carrot') {
    const rootMat = makeMat({color: '#f97316', roughness: 0.62}, mats);
    const leafMat = makeMat({color: '#16a34a', roughness: 0.72}, mats);
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.175, 16), rootMat);
    root.rotation.x = Math.PI;
    root.position.y = 0.09;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), rootMat);
    cap.scale.set(1, 0.55, 1);
    cap.position.y = 0.175;
    g.add(root, cap);
    for (let i = 0; i < 4; i++) {
      const frond = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.055, 5, 8), leafMat);
      frond.position.set(Math.cos(i * 1.57) * 0.016, 0.21, Math.sin(i * 1.57) * 0.016);
      frond.rotation.z = Math.cos(i * 1.57) * 0.45;
      frond.rotation.x = Math.sin(i * 1.57) * 0.45;
      g.add(frond);
    }
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'hay') {
    const strawMat = makeMat({color: '#d4b44b', roughness: 0.92}, mats);
    const twineMat = makeMat({color: '#78350f', roughness: 0.85}, mats);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stalk = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.135, 6, 10), strawMat);
      stalk.rotation.z = Math.PI / 2;
      stalk.position.set(0, 0.048 + Math.sin(a) * 0.018, Math.cos(a) * 0.022);
      g.add(stalk);
    }
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.009, 8, 18), twineMat);
    band.rotation.y = Math.PI / 2;
    band.position.set(0, 0.048, 0);
    g.add(band);
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'sugarcane') {
    const caneMat = makeMat({color: '#65a30d', roughness: 0.48}, mats);
    const nodeMat = makeMat({color: '#4d7c0f', roughness: 0.6}, mats);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.24, 14), caneMat);
    stalk.position.y = 0.12;
    g.add(stalk);
    for (const ny of [0.05, 0.11, 0.17, 0.22]) {
      const node = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.004, 6, 14), nodeMat);
      node.rotation.x = Math.PI / 2;
      node.position.y = ny;
      g.add(node);
    }
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'banana') {
    const skinMat = makeMat({color: '#facc15', roughness: 0.5}, mats);
    const tipMat = makeMat({color: '#713f12', roughness: 0.85}, mats);
    for (let i = -1; i <= 1; i++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(i * 0.024, 0.02, -0.02),
        new THREE.Vector3(i * 0.028, 0.095, 0.032),
        new THREE.Vector3(i * 0.015, 0.165, -0.008),
      ]);
      const banana = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.018, 10, false), skinMat);
      g.add(banana);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.032, 8), tipMat);
    stem.position.set(0, 0.175, -0.012);
    g.add(stem);
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'meat') {
    const meatMat = makeMat({color: '#b91c1c', roughness: 0.52}, mats);
    const fatMat = makeMat({color: '#fde2d2', roughness: 0.6}, mats);
    const boneMat = makeMat({color: '#f5f5f4', roughness: 0.45}, mats);
    const slab = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), meatMat);
    slab.scale.set(1.25, 0.55, 0.92);
    slab.position.set(0, 0.044, 0);
    const marbling = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), fatMat);
    marbling.scale.set(1.05, 0.4, 0.68);
    marbling.position.set(-0.012, 0.056, 0);
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.09, 10), boneMat);
    bone.rotation.z = Math.PI / 2;
    bone.position.set(0.068, 0.044, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), boneMat);
    knob.position.set(0.112, 0.044, 0);
    g.add(slab, marbling, bone, knob);
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'fish') {
    const scaleMat = makeMat({color: '#60a5fa', roughness: 0.25, metalness: 0.62}, mats);
    const bellyMat = makeMat({color: '#e2e8f0', roughness: 0.22, metalness: 0.45}, mats);
    const finMat = makeMat({color: '#3b82f6', roughness: 0.42}, mats);
    const eyeMat = makeMat({color: '#0f172a', roughness: 0.1}, mats);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), scaleMat);
    body.scale.set(1.85, 0.72, 0.42);
    body.position.set(0, 0.055, 0);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), bellyMat);
    belly.scale.set(1.55, 0.45, 0.38);
    belly.position.set(0, 0.04, 0);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.065, 3), finMat);
    tail.rotation.z = Math.PI / 2;
    tail.scale.set(1, 1, 0.25);
    tail.position.set(-0.105, 0.055, 0);
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.045, 3), finMat);
    dorsal.position.set(0, 0.098, 0);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), eyeMat);
    eye.position.set(0.064, 0.062, 0.018);
    g.add(body, belly, tail, dorsal, eye);
    return tagItemGroup(g, itemId, mats);
  }

  if (itemId === 'capy_keychain') {
    const furMat = makeMat({color: '#9a6e47', roughness: 0.85}, mats);
    const noseMat = makeMat({color: '#3f2e21', roughness: 0.7}, mats);
    const goldMat = makeMat({color: '#fbbf24', roughness: 0.24, metalness: 0.85}, mats);
    const plush = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), furMat);
    plush.scale.set(1.15, 0.9, 0.95);
    plush.position.y = 0.058;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), noseMat);
    snout.position.set(0.048, 0.052, 0);
    [-0.022, 0.022].forEach((ez) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), furMat);
      ear.position.set(-0.012, 0.1, ez);
      g.add(ear);
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 20), goldMat);
    ring.position.set(-0.015, 0.135, 0);
    g.add(plush, snout, ring);
    return tagItemGroup(g, itemId, mats);
  }

  // postcard_pack (and safe fallback)
  const cardMat = makeMat({color: '#f5efe1', roughness: 0.75}, mats);
  const ribbonMat = makeMat({color: '#dc2626', roughness: 0.55}, mats);
  const stampMat = makeMat({color: '#0f766e', roughness: 0.6}, mats);
  for (let i = 0; i < 3; i++) {
    const card = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.008, 4), cardMat);
    card.rotation.y = Math.PI / 4 + i * 0.16;
    card.scale.set(1.15, 1, 0.8);
    card.position.set(0, 0.02 + i * 0.01, 0);
    g.add(card);
  }
  const seal = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), ribbonMat);
  seal.scale.set(1, 0.45, 1);
  seal.position.set(0, 0.048, 0);
  const stamp = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), stampMat);
  stamp.scale.set(1.1, 0.25, 0.9);
  stamp.position.set(0.036, 0.048, 0.02);
  g.add(seal, stamp);
  return tagItemGroup(g, itemId, mats);
}

/**
 * Smooth sculpted anatomical right forearm + palm + thumb + 4 slightly curled fingers.
 * Zero BoxGeometry. Used for the backpack reaching hand, phone grip, and held-item viewmodel.
 */
export function buildSculptedRightHand(sleeveHex = '#2c5e4f'): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({color: '#e5b293', roughness: 0.64});
  const nailMat = new THREE.MeshStandardMaterial({color: '#f7d6c4', roughness: 0.35});
  const sleeveMat = new THREE.MeshStandardMaterial({color: sleeveHex, roughness: 0.82});
  const cuffMat = new THREE.MeshStandardMaterial({color: '#20453a', roughness: 0.85});

  // Forearm angled back toward bottom-right
  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.15, 10, 14), skinMat);
  forearm.rotation.x = Math.PI * 0.48;
  forearm.position.set(0, -0.02, 0.12);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.14, 16), sleeveMat);
  sleeve.rotation.x = Math.PI * 0.48;
  sleeve.position.set(0, -0.03, 0.21);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 18), cuffMat);
  cuff.position.set(0, -0.025, 0.145);

  // Palm cushion + wrist taper
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), skinMat);
  palm.scale.set(1.05, 0.56, 1.18);
  palm.position.set(0, 0.005, 0.01);

  // Thumb angled inward
  const thumbBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.042, 6, 10), skinMat);
  thumbBase.position.set(-0.048, 0.008, 0.01);
  thumbBase.rotation.z = 0.72;
  thumbBase.rotation.x = -0.35;
  const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), nailMat);
  thumbTip.position.set(-0.068, 0.022, -0.01);

  // Four gently curled fingers
  const fingerX = [-0.032, -0.01, 0.013, 0.034];
  const fingerLen = [0.05, 0.06, 0.054, 0.042];
  fingerX.forEach((fx, i) => {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, fingerLen[i], 6, 10), skinMat);
    f.position.set(fx, 0.006, -0.058 - fingerLen[i] * 0.22);
    f.rotation.x = Math.PI * 0.58;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), nailMat);
    tip.position.set(fx, -0.004, -0.088 - fingerLen[i] * 0.28);
    g.add(f, tip);
  });

  g.add(forearm, sleeve, cuff, palm, thumbBase, thumbTip);
  return g;
}

/** Build a sleek miniature canvas screen texture for the 3D hand-held Smartphone */
function createPhoneScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0f2925');
    grad.addColorStop(0.5, '#0b1c26');
    grad.addColorStop(1, '#07111a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    // Status bar
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('ZooOS 3D', 20, 42);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px sans-serif';
    ctx.fillText('100% 🔋', 176, 42);

    // Radar map graphic inside 3D phone screen
    ctx.fillStyle = '#064e3b';
    ctx.beginPath();
    ctx.roundRect(18, 68, 220, 220, 22);
    ctx.fill();
    ctx.strokeStyle = '#34d39966';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Radar rings
    ctx.strokeStyle = '#10b98155';
    for (const r of [35, 68, 95]) {
      ctx.beginPath();
      ctx.arc(128, 178, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Dots for zones
    const dots = [
      [128, 178, '#f43f5e'],
      [82, 132, '#f59e0b'],
      [178, 130, '#38bdf8'],
      [85, 220, '#ef4444'],
      [175, 222, '#ec4899'],
    ] as const;
    for (const [dx, dy, col] of dots) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(dx, dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // App grid tiles
    const tiles = [
      ['📷', '#0ea5e9'],
      ['📘', '#10b981'],
      ['🗺️', '#f59e0b'],
      ['👥', '#8b5cf6'],
    ] as const;
    tiles.forEach(([em, col], idx) => {
      const tx = 24 + (idx % 2) * 108;
      const ty = 318 + Math.floor(idx / 2) * 82;
      ctx.fillStyle = `${col}33`;
      ctx.beginPath();
      ctx.roundRect(tx, ty, 96, 66, 16);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '28px serif';
      ctx.textAlign = 'center';
      ctx.fillText(em, tx + 48, ty + 43);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a sculpted open canvas & leather explorer backpack ready to hold stacked 3D items */
function buildOpenBackpackShell(): THREE.Group {
  const g = new THREE.Group();
  const canvasMat = new THREE.MeshStandardMaterial({color: '#3f623d', roughness: 0.88});
  const innerMat = new THREE.MeshStandardMaterial({color: '#1b1e1b', roughness: 0.96, side: THREE.DoubleSide});
  const leatherMat = new THREE.MeshStandardMaterial({color: '#714021', roughness: 0.62});
  const brassMat = new THREE.MeshStandardMaterial({color: '#eab308', metalness: 0.82, roughness: 0.28});

  // Main rounded outer shell (open at the top)
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.34, 24, 1, true), canvasMat);
  shell.scale.set(1.22, 1, 0.78);
  shell.position.y = 0.17;

  // Solid leather reinforced bottom base
  const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.265, 22, 12), leatherMat);
  bottom.scale.set(1.22, 0.26, 0.78);
  bottom.position.y = 0.025;

  // Dark inner cavity wall + floor so stacked items sit inside a real cozy interior
  const innerWall = new THREE.Mesh(new THREE.CylinderGeometry(0.272, 0.242, 0.32, 22, 1, true), innerMat);
  innerWall.scale.set(1.2, 1, 0.75);
  innerWall.position.y = 0.175;
  const innerFloor = new THREE.Mesh(new THREE.CircleGeometry(0.245, 22), innerMat);
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.scale.set(1.2, 0.75, 1);
  innerFloor.position.y = 0.085;

  // Padded rolled fabric collar around the wide-open mouth
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.028, 12, 28), leatherMat);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.22, 0.78, 1);
  collar.position.y = 0.335;

  // Top flap folded wide back behind the opening so every stacked item stays visible!
  const flap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 12), leatherMat);
  flap.scale.set(1.18, 0.14, 0.88);
  flap.position.set(0, 0.43, -0.26);
  flap.rotation.x = -0.82;

  // Front pouch + brass clasp buckle facing the player
  const pouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.14, 8, 14), leatherMat);
  pouch.rotation.z = Math.PI / 2;
  pouch.scale.set(0.85, 1, 0.56);
  pouch.position.set(0, 0.14, 0.22);
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16), brassMat);
  buckle.position.set(0, 0.2, 0.265);

  // Side accent straps
  [-0.24, 0.24].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.22, 6, 10), leatherMat);
    strap.position.set(sx, 0.18, 0.16);
    strap.rotation.z = sx < 0 ? 0.14 : -0.14;
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), brassMat);
    clasp.position.set(sx * 0.96, 0.27, 0.18);
    g.add(strap, clasp);
  });

  g.add(shell, bottom, innerWall, innerFloor, collar, flap, pouch, buckle);
  return g;
}

/** Build the 3D hand-held titanium Smartphone */
function buildHandHeldPhone(): {group: THREE.Group; screenTex: THREE.CanvasTexture} {
  const group = new THREE.Group();
  const titaniumMat = new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.88, roughness: 0.22});
  const bezelMat = new THREE.MeshStandardMaterial({color: '#0b0f14', roughness: 0.18, metalness: 0.35});
  const screenTex = createPhoneScreenTexture();
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: '#ffffff',
    emissiveMap: screenTex,
    emissiveIntensity: 0.65,
    roughness: 0.12,
  });

  // Smooth titanium chassis framed by rounded side rails and curved corner cylinders
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.274, 0.018), titaniumMat);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(0.134, 0.272), bezelMat);
  bezel.position.z = 0.0096;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.122, 0.256), screenMat);
  screen.position.z = 0.0102;
  const pill = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.022, 4, 8), bezelMat);
  pill.rotation.z = Math.PI / 2;
  pill.position.set(0, 0.118, 0.011);

  [-0.068, 0.068].forEach((sx) => {
    const sideRail = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.258, 6, 10), titaniumMat);
    sideRail.position.set(sx, 0, 0);
    group.add(sideRail);
  });
  [-0.137, 0.137].forEach((sy) => {
    const endRail = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.122, 6, 10), titaniumMat);
    endRail.rotation.z = Math.PI / 2;
    endRail.position.set(0, sy, 0);
    group.add(endRail);
  });

  // Sculpted hand gripping bottom-right corner of the phone
  const hand = buildSculptedRightHand();
  hand.position.set(0.06, -0.09, -0.03);
  hand.rotation.set(-0.35, -0.35, 0.18);
  hand.scale.setScalar(1.02);

  group.add(body, bezel, screen, pill, hand);
  return {group, screenTex};
}

/** Dispose all geometries & materials cleanly inside a subtree */
function disposeSubtree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m?.dispose?.());
    }
  });
}

export interface StackedItemEntry {
  itemId: string;
  mesh: THREE.Group;
  basePos: THREE.Vector3;
  baseScale: number;
  baseRotY: number;
  emissiveMats: THREE.MeshStandardMaterial[];
}

export interface FirstPersonRigController {
  syncInventory: (inventory: Record<string, number>) => void;
  setHovered: (itemId: string | null) => void;
  pickItemAtNDC: (ndcX: number, ndcY: number, camera: THREE.PerspectiveCamera) => string | null;
  update: (
    dt: number,
    t: number,
    mode: 'none' | 'phone' | 'backpack',
    heldItemId: string | null,
    isWalking: boolean,
    pointerNDC: {x: number; y: number},
  ) => void;
  dispose: () => void;
}

/** Attach/swap a real 3D held item inside the third-person explorer avatar's right arm */
export function syncAvatarThirdPersonHeldItem(avatar: THREE.Group, itemId: string | null): void {
  const curId = avatar.userData.heldItemId as string | null | undefined;
  if (curId === itemId) return;
  avatar.userData.heldItemId = itemId;

  const anchor =
    (avatar.userData.handAnchor as THREE.Group | undefined) ??
    (avatar.userData.limbs as {armR: THREE.Group} | undefined)?.armR;
  if (!anchor) return;

  const prev = avatar.userData.heldMesh as THREE.Group | undefined;
  const prevParent = avatar.userData.heldMeshParent as THREE.Group | undefined;
  if (prev && prevParent) {
    prevParent.remove(prev);
    disposeSubtree(prev);
    avatar.userData.heldMesh = undefined;
    avatar.userData.heldMeshParent = undefined;
  }

  if (itemId) {
    const mesh = build3DItemMesh(itemId);
    mesh.scale.setScalar(1.38);
    if (avatar.userData.handAnchor) {
      mesh.position.set(0, 0, 0);
      mesh.rotation.set(0.22, 0.35, -0.08);
    } else {
      mesh.position.set(0.02, -0.48, 0.16);
      mesh.rotation.set(0.25, 0.4, -0.1);
    }
    anchor.add(mesh);
    avatar.userData.heldMesh = mesh;
    avatar.userData.heldMeshParent = anchor;
  }
}

/**
 * Create the camera-locked First-Person 3D Rig holding:
 * - Open Backpack with ALL owned inventory items physically stacked on top of each other
 * - Sculpted 3D Right Hand cursor that makes the nearest/hovered item glow warmly
 * - 3D Hand-held Smartphone (when Phone is open)
 * - 3D Held Item in the player's right hand (when walking after taking an item out)
 */
export function createFirstPersonRig(camera: THREE.PerspectiveCamera, scene: THREE.Scene): FirstPersonRigController {
  if (!camera.parent) {
    scene.add(camera);
  }

  const rigRoot = new THREE.Group();
  camera.add(rigRoot);

  // Soft warm key light locked in front of camera so stacked items, hand & held props look sculpted and crisp
  const fpLight = new THREE.PointLight('#fff3d1', 1.45, 3.2);
  fpLight.position.set(0.18, 0.36, -0.22);
  rigRoot.add(fpLight);

  // 1. First-person Open Backpack + Stacked Items + 3D Hand Cursor
  const backpackGroup = new THREE.Group();
  backpackGroup.visible = false;
  const bpShell = buildOpenBackpackShell();
  backpackGroup.add(bpShell);
  const itemsPileGroup = new THREE.Group();
  backpackGroup.add(itemsPileGroup);
  const cursorHand = buildSculptedRightHand();
  cursorHand.scale.setScalar(1.15);
  cursorHand.position.set(0.26, 0.56, 0.2);
  backpackGroup.add(cursorHand);
  // Base resting pose angled nicely up toward the eye inside the viewport
  backpackGroup.position.set(0, -0.34, -0.84);
  backpackGroup.rotation.set(0.46, 0, 0);
  rigRoot.add(backpackGroup);

  // 2. First-person 3D Hand-Held Smartphone (positioned left-center so ZooOS UI sits right inside game frame!)
  const {group: phoneGroup, screenTex: phoneScreenTex} = buildHandHeldPhone();
  phoneGroup.visible = false;
  phoneGroup.position.set(-0.28, -0.15, -0.6);
  phoneGroup.rotation.set(-0.08, 0.34, 0.03);
  rigRoot.add(phoneGroup);

  // 3. First-person Held 3D Item in Player's Right Hand
  const heldGroup = new THREE.Group();
  heldGroup.visible = false;
  const heldHand = buildSculptedRightHand();
  heldHand.scale.setScalar(1.18);
  heldHand.position.set(0.0, -0.02, 0.04);
  heldHand.rotation.set(-0.22, -0.45, 0.14);
  heldGroup.add(heldHand);
  const heldItemSlot = new THREE.Group();
  heldItemSlot.position.set(-0.012, 0.02, -0.035);
  heldItemSlot.rotation.set(0.14, -0.55, 0.08);
  heldGroup.add(heldItemSlot);
  heldGroup.position.set(0.32, -0.24, -0.56);
  rigRoot.add(heldGroup);

  let stackedEntries: StackedItemEntry[] = [];
  let hoveredId: string | null = null;
  let lastInventorySig = '';
  let currentHeldId: string | null = null;
  let currentHeldMesh: THREE.Group | null = null;

  const raycaster = new THREE.Raycaster();
  const ndcVec = new THREE.Vector2();
  const glowColor = new THREE.Color('#fde047');
  const zeroColor = new THREE.Color('#000000');
  const tmpScaleVec = new THREE.Vector3();
  const tmpHandVec = new THREE.Vector3();

  const clearPile = () => {
    while (itemsPileGroup.children.length > 0) {
      const ch = itemsPileGroup.children[0];
      itemsPileGroup.remove(ch);
      disposeSubtree(ch);
    }
    stackedEntries = [];
  };

  const syncInventory = (inventory: Record<string, number>) => {
    // Expand owned items into a rich physical stack (up to 2 copies per owned item so duplicates pile visually too!)
    const expanded: string[] = [];
    for (const spec of ZOO_FOOD_ITEMS) {
      const qty = inventory[spec.id] ?? 0;
      if (qty <= 0) continue;
      const copies = Math.min(qty, 2);
      for (let c = 0; c < copies; c++) {
        expanded.push(spec.id);
      }
    }
    const sig = expanded.join('|');
    if (sig === lastInventorySig) return;
    lastInventorySig = sig;
    clearPile();

    // Arrange stacked items in cozy rising organic layers inside the wide-open backpack mouth!
    const total = expanded.length;
    expanded.forEach((itemId, idx) => {
      const mesh = build3DItemMesh(itemId);
      const layer = Math.floor(idx / 5);
      const slot = idx % 5;
      const layerCount = Math.min(5, total - layer * 5);
      const angle = (slot / Math.max(1, layerCount)) * Math.PI * 2 + layer * 0.65;
      const ringR = layerCount === 1 ? 0 : layer === 0 ? 0.145 : layer === 1 ? 0.115 : 0.08;
      const px = Math.cos(angle) * ringR * 1.25;
      const pz = Math.sin(angle) * ringR * 0.72;
      const py = 0.24 + layer * 0.095 + (slot % 2) * 0.018;
      const rotY = angle * 0.7 + idx * 0.45;
      const baseScale = itemId === 'banana' || itemId === 'sugarcane' ? 0.92 : 1.04;

      mesh.position.set(px, py, pz);
      mesh.rotation.set((idx % 3 - 1) * 0.14, rotY, (idx % 2 === 0 ? 1 : -1) * 0.12);
      mesh.scale.setScalar(baseScale);
      itemsPileGroup.add(mesh);

      stackedEntries.push({
        itemId,
        mesh,
        basePos: mesh.position.clone(),
        baseScale,
        baseRotY: rotY,
        emissiveMats: (mesh.userData.emissiveMats as THREE.MeshStandardMaterial[]) || [],
      });
    });
  };

  const setHovered = (itemId: string | null) => {
    hoveredId = itemId;
  };

  const pickItemAtNDC = (ndcX: number, ndcY: number, cam: THREE.PerspectiveCamera): string | null => {
    if (!backpackGroup.visible || stackedEntries.length === 0) return null;
    ndcVec.set(ndcX, ndcY);
    raycaster.setFromCamera(ndcVec, cam);
    const hits = raycaster.intersectObjects(itemsPileGroup.children, true);
    if (hits.length === 0) return null;
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      if (typeof obj.userData?.itemId === 'string') {
        return obj.userData.itemId as string;
      }
      obj = obj.parent;
    }
    return null;
  };

  const update = (
    dt: number,
    t: number,
    mode: 'none' | 'phone' | 'backpack',
    heldItemId: string | null,
    isWalking: boolean,
    pointerNDC: {x: number; y: number},
  ) => {
    const showBp = mode === 'backpack';
    const showPh = mode === 'phone';
    const showHeld = mode === 'none' && Boolean(heldItemId);

    backpackGroup.visible = showBp;
    phoneGroup.visible = showPh;
    heldGroup.visible = showHeld;

    // Gentle camera-locked light intensity boost while inspecting items
    fpLight.intensity = showBp ? 2.1 : showPh ? 1.5 : showHeld ? 1.35 : 0;

    if (showBp) {
      backpackGroup.position.y = THREE.MathUtils.lerp(backpackGroup.position.y, -0.34 + Math.sin(t * 1.6) * 0.008, Math.min(1, dt * 10));
      let hoveredEntry: StackedItemEntry | null = null;
      for (const e of stackedEntries) {
        const isSel = hoveredId !== null && e.itemId === hoveredId;
        if (isSel && !hoveredEntry) hoveredEntry = e;
        const targetScale = isSel ? e.baseScale * 1.24 : e.baseScale;
        const targetY = isSel ? e.basePos.y + 0.075 + Math.sin(t * 5.2) * 0.012 : e.basePos.y;
        tmpScaleVec.set(targetScale, targetScale, targetScale);
        e.mesh.scale.lerp(tmpScaleVec, Math.min(1, dt * 12));
        e.mesh.position.y = THREE.MathUtils.lerp(e.mesh.position.y, targetY, Math.min(1, dt * 12));
        if (isSel) {
          e.mesh.rotation.y += dt * 1.8;
        } else {
          e.mesh.rotation.y = THREE.MathUtils.lerp(e.mesh.rotation.y, e.baseRotY, Math.min(1, dt * 8));
        }
        const emTarget = isSel ? 0.65 + Math.sin(t * 6.5) * 0.2 : 0;
        for (const m of e.emissiveMats) {
          m.emissive.copy(emTarget > 0.01 ? glowColor : zeroColor);
          m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, emTarget, Math.min(1, dt * 14));
        }
      }

      // 3D sculpted right hand glides smoothly over the open backpack & reaches right to the glowing item!
      const targetHx = hoveredEntry ? hoveredEntry.basePos.x + 0.075 : THREE.MathUtils.clamp(pointerNDC.x * 0.34, -0.28, 0.32);
      const targetHy = hoveredEntry ? hoveredEntry.basePos.y + 0.14 : THREE.MathUtils.clamp(0.46 + pointerNDC.y * 0.18, 0.32, 0.64);
      const targetHz = hoveredEntry ? hoveredEntry.basePos.z + 0.06 : 0.16;
      tmpHandVec.set(targetHx, targetHy, targetHz);
      cursorHand.position.lerp(tmpHandVec, Math.min(1, dt * 14));
      cursorHand.rotation.set(
        hoveredEntry ? 0.28 : 0.12,
        hoveredEntry ? -0.25 : -pointerNDC.x * 0.22,
        hoveredEntry ? -0.18 : 0.08,
      );
    } else if (showPh) {
      phoneGroup.position.y = -0.15 + Math.sin(t * 1.9) * 0.006;
      phoneGroup.rotation.y = 0.34 + Math.sin(t * 0.9) * 0.02;
    }

    // Update held 3D item in the player's first-person right hand
    if (heldItemId !== currentHeldId) {
      currentHeldId = heldItemId;
      if (currentHeldMesh) {
        heldItemSlot.remove(currentHeldMesh);
        disposeSubtree(currentHeldMesh);
        currentHeldMesh = null;
      }
      if (heldItemId) {
        const mesh = build3DItemMesh(heldItemId);
        mesh.scale.setScalar(1.08);
        heldItemSlot.add(mesh);
        currentHeldMesh = mesh;
      }
    }
    if (showHeld) {
      const bob = isWalking ? Math.sin(t * 8.5) * 0.022 : Math.sin(t * 1.8) * 0.006;
      const sway = isWalking ? Math.cos(t * 4.25) * 0.018 : 0;
      heldGroup.position.set(0.32 + sway, -0.24 + bob, -0.56);
    }
  };

  const dispose = () => {
    clearPile();
    if (currentHeldMesh) {
      heldItemSlot.remove(currentHeldMesh);
      disposeSubtree(currentHeldMesh);
      currentHeldMesh = null;
    }
    phoneScreenTex.dispose();
    camera.remove(rigRoot);
    disposeSubtree(rigRoot);
  };

  return {
    syncInventory,
    setHovered,
    pickItemAtNDC,
    update,
    dispose,
  };
}
