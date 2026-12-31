import * as THREE from 'three';

/** Detect software WebGL (SwiftShader/llvmpipe) to keep rendering fast everywhere while preserving identical scene content. */
export function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PBRSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  dispose: () => void;
}

function setupRepeat(tex: THREE.CanvasTexture, rx: number, ry: number, srgb = false) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Lush tropical park grass with soil speckles, blades, damp moss & dry litter */
export function createGrassPBR(repeatX = 12, repeatY = 12): PBRSet {
  const size = 256;
  const rnd = mulberry32(101);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rCtx = r.getContext('2d')!;

  ctx.fillStyle = '#2d4a26';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, size, size);

  // Soft mossy soil variation patches
  for (let i = 0; i < 65; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const rad = 14 + rnd() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const soil = rnd() < 0.25;
    g.addColorStop(0, soil ? 'rgba(66,52,32,0.42)' : rnd() < 0.5 ? 'rgba(58,92,42,0.4)' : 'rgba(28,56,28,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    rCtx.fillStyle = soil ? 'rgba(245,245,245,0.3)' : 'rgba(185,185,185,0.22)';
    rCtx.beginPath();
    rCtx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Thousands of fine grass blades
  for (let i = 0; i < 2200; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const len = 4 + rnd() * 9;
    const ang = -Math.PI / 2 + (rnd() - 0.5) * 1.1;
    const hue = 84 + rnd() * 34;
    const lit = 18 + rnd() * 24;
    ctx.strokeStyle = `hsla(${hue}, 42%, ${lit}%, 0.78)`;
    ctx.lineWidth = 0.8 + rnd() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    const bv = Math.floor(110 + rnd() * 130);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = 1;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();
  }

  // Scattered fallen dry leaves for photorealistic ground break-up
  for (let i = 0; i < 40; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(138,102,48,0.55)' : 'rgba(106,68,36,0.5)';
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + rnd() * 3, 1.4 + rnd() * 1.5, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = setupRepeat(new THREE.CanvasTexture(c), repeatX, repeatY, true);
  const bumpMap = setupRepeat(new THREE.CanvasTexture(b), repeatX, repeatY, false);
  const roughnessMap = setupRepeat(new THREE.CanvasTexture(r), repeatX, repeatY, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/** Weathered Saigon cobblestone / heritage sandstone boulevard */
export function createStonePathPBR(repeatX = 2, repeatY = 12): PBRSet {
  const size = 256;
  const rnd = mulberry32(202);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = size;
  r.height = size;
  const rCtx = r.getContext('2d')!;

  ctx.fillStyle = '#47423a';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#252525';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f0f0f0';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const cellH = size / rows;
  const cellW = size / cols;
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 0 ? 0 : cellW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cellW + offset + 3;
      const y = row * cellH + 3;
      const w = cellW - 6;
      const h = cellH - 6;
      const shade = 148 + (rnd() - 0.5) * 44;
      const warm = 8 + rnd() * 14;
      ctx.fillStyle = `rgb(${Math.round(shade + warm)}, ${Math.round(shade + warm * 0.55)}, ${Math.round(shade - 6)})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();

      // Micro speckles & weathering cracks
      for (let s = 0; s < 16; s++) {
        ctx.fillStyle = rnd() < 0.5 ? 'rgba(60,54,46,0.2)' : 'rgba(235,228,215,0.18)';
        ctx.fillRect(x + rnd() * w, y + rnd() * h, 2 + rnd() * 3, 2);
      }

      const bv = Math.floor(175 + rnd() * 65);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 4);
      bCtx.fill();

      const rv = Math.floor(145 + rnd() * 75);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.beginPath();
      rCtx.roundRect(x, y, w, h, 4);
      rCtx.fill();
    }
  }

  // Subtle moss creeping into mortar joints
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = 'rgba(54,82,42,0.28)';
    ctx.beginPath();
    ctx.arc(rnd() * size, Math.floor(rnd() * rows) * cellH, 3 + rnd() * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = setupRepeat(new THREE.CanvasTexture(c), repeatX, repeatY, true);
  const bumpMap = setupRepeat(new THREE.CanvasTexture(b), repeatX, repeatY, false);
  const roughnessMap = setupRepeat(new THREE.CanvasTexture(r), repeatX, repeatY, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/** Deep furrowed ancient tropical tree bark with moss/lichen patches */
export function createBarkPBR(): PBRSet {
  const size = 256;
  const rnd = mulberry32(303);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = '#3b2c20';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = rnd() * size;
    const w = 2 + rnd() * 6;
    const dark = rnd() < 0.45;
    ctx.fillStyle = dark ? 'rgba(28,19,13,0.75)' : 'rgba(92,70,52,0.52)';
    ctx.fillRect(x, 0, w, size);

    const bv = dark ? 35 : 195;
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, w * 0.85, size);
  }
  for (let i = 0; i < 50; i++) {
    ctx.fillStyle = 'rgba(72,96,52,0.32)';
    ctx.beginPath();
    ctx.ellipse(rnd() * size, rnd() * size, 6 + rnd() * 14, 4 + rnd() * 8, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = setupRepeat(new THREE.CanvasTexture(c), 2, 2, true);
  const bumpMap = setupRepeat(new THREE.CanvasTexture(b), 2, 2, false);
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/** Layered organic foliage leaf canopy texture */
export function createFoliagePBR(): PBRSet {
  const size = 256;
  const rnd = mulberry32(404);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = '#365314';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const radX = 5 + rnd() * 9;
    const radY = 2.6 + rnd() * 4.5;
    const ang = rnd() * Math.PI * 2;
    const lit = 24 + rnd() * 42;
    ctx.fillStyle = `hsl(${92 + (rnd() - 0.5) * 28}, 34%, ${lit}%)`;
    ctx.beginPath();
    ctx.ellipse(x, y, radX, radY, ang, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.floor(80 + rnd() * 170);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.ellipse(x, y, radX, radY, ang, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = setupRepeat(new THREE.CanvasTexture(c), 2, 2, true);
  const bumpMap = setupRepeat(new THREE.CanvasTexture(b), 2, 2, false);
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/** Aged French Indochine colonial plaster with rain streaks & warm patina */
export function createColonialPlasterPBR(tintHex = '#d4b46a'): PBRSet {
  const size = 256;
  const rnd = mulberry32(505);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const s = 1 + rnd() * 5;
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(65,48,26,0.12)' : 'rgba(255,248,225,0.1)';
    ctx.fillRect(x, y, s, s);
    const bv = Math.floor(110 + rnd() * 60);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, s, s);
  }
  // Vertical tropical rain streaks
  for (let i = 0; i < 28; i++) {
    const x = rnd() * size;
    const g = ctx.createLinearGradient(x, 0, x, size * (0.4 + rnd() * 0.5));
    g.addColorStop(0, 'rgba(60,48,30,0.28)');
    g.addColorStop(1, 'rgba(60,48,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 4 + rnd() * 10, size);
  }

  const map = setupRepeat(new THREE.CanvasTexture(c), 1, 1, true);
  const bumpMap = setupRepeat(new THREE.CanvasTexture(b), 1, 1, false);
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/** Curved antique terracotta roof tiles */
export function createTerracottaTilePBR(): PBRSet {
  const size = 256;
  const rnd = mulberry32(606);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = '#5c2618';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);

  const cols = 10;
  const rows = 8;
  const cw = size / cols;
  const ch = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = r * ch;
      const g = ctx.createLinearGradient(x, y, x + cw, y);
      const l = 34 + (rnd() - 0.5) * 14;
      g.addColorStop(0, `hsl(14, 58%, ${l - 12}%)`);
      g.addColorStop(0.5, `hsl(16, 62%, ${l + 8}%)`);
      g.addColorStop(1, `hsl(14, 58%, ${l - 12}%)`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y + 2, cw - 1, ch - 3);
      if (rnd() < 0.22) {
        ctx.fillStyle = 'rgba(42,68,36,0.34)';
        ctx.fillRect(x, y + ch * 0.6, cw, ch * 0.4);
      }

      const bg = bCtx.createLinearGradient(x, y, x + cw, y);
      bg.addColorStop(0, '#404040');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1, '#404040');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x, y + 2, cw - 1, ch - 3);
    }
  }

  const map = setupRepeat(new THREE.CanvasTexture(c), 2, 2, true);
  const bumpMap = setupRepeat(new THREE.CanvasTexture(b), 2, 2, false);
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/** Organic natural animal skin / hide / coat / scale textures */
export function createNaturalSkinTexture(
  baseHex: string,
  pattern: 'fur' | 'stripe' | 'spot' | 'wrinkle' | 'scale' | 'feather',
): THREE.CanvasTexture {
  const size = 128;
  const rnd = mulberry32(baseHex.charCodeAt(1) * 31 + pattern.charCodeAt(0) * 17);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic skin pores & directional micro-grain
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2, 1 + rnd() * 4);
  }

  if (pattern === 'stripe') {
    ctx.fillStyle = 'rgba(20,16,12,0.72)';
    for (let i = 0; i < 12; i++) {
      const y = (i / 12) * size;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(size * 0.5, y + (rnd() - 0.5) * 18, size, y + (rnd() - 0.5) * 10);
      ctx.lineWidth = 3 + rnd() * 4;
      ctx.strokeStyle = 'rgba(22,16,10,0.75)';
      ctx.stroke();
    }
  } else if (pattern === 'spot') {
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = 'rgba(42,26,12,0.68)';
      ctx.beginPath();
      ctx.ellipse(rnd() * size, rnd() * size, 5 + rnd() * 7, 4 + rnd() * 6, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'wrinkle') {
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = 'rgba(18,18,18,0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const y = rnd() * size;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + (rnd() - 0.5) * 12, size * 0.7, y + (rnd() - 0.5) * 12, size, y);
      ctx.stroke();
    }
  } else if (pattern === 'scale') {
    for (let y = 0; y < size; y += 10) {
      for (let x = 0; x < size; x += 10) {
        ctx.strokeStyle = 'rgba(0,0,0,0.26)';
        ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        ctx.beginPath();
        ctx.arc(x + ((y / 10) % 2) * 5, y, 5.5, 0, Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (pattern === 'feather') {
    for (let i = 0; i < 160; i++) {
      ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.12)';
      ctx.beginPath();
      const x = rnd() * size;
      const y = rnd() * size;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 4, y + 7);
      ctx.stroke();
    }
  } else {
    // fur micro-strands
    for (let i = 0; i < 650; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      ctx.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 3, y + 4 + rnd() * 4);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Moody architectural concrete PBR for photorealistic 3D Lab rooms */
export function createLabConcretePBR(baseHex = '#1f2937'): PBRSet {
  const size = 256;
  const rnd = mulberry32(707 + baseHex.charCodeAt(1));
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle formwork panel seams
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Pitting, damp stains & concrete aggregate grain
  for (let i = 0; i < 1200; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const s = 1 + rnd() * 3.5;
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, s, s);
    const bv = Math.floor(95 + rnd() * 70);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 18; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const rad = 18 + rnd() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rnd() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  const map = setupRepeat(new THREE.CanvasTexture(c), 4, 2, true);
  const bumpMap = setupRepeat(new THREE.CanvasTexture(b), 4, 2, false);
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/** Soft wispy smoke/mist sprite texture (for incense & locomotive steam) */
export function createSoftSmokeTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(248,245,238,0.85)');
  g.addColorStop(0.45, 'rgba(226,232,240,0.38)');
  g.addColorStop(1, 'rgba(226,232,240,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft round dust/leaf bokeh sprite */
export function createBokehDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,250,235,1)');
  g.addColorStop(0.5, 'rgba(255,236,185,0.45)');
  g.addColorStop(1, 'rgba(255,236,185,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Atmospheric Rayleigh/Mie scattering sky dome with sun glow & drifting volumetric clouds */
export function createAtmosphericSkyDome(radius = 88): {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  dispose: () => void;
} {
  const uniforms: Record<string, THREE.IUniform> = {
    uTopColor: {value: new THREE.Color('#275d8c')},
    uHorizonColor: {value: new THREE.Color('#f4d8ad')},
    uGroundColor: {value: new THREE.Color('#1f2d20')},
    uSunColor: {value: new THREE.Color('#fff2cc')},
    uSunDir: {value: new THREE.Vector3(0.7, 0.35, 0.45).normalize()},
    uCloudOpacity: {value: 0.42},
    uCloudDark: {value: new THREE.Color('#ffffff')},
    uTime: {value: 0},
  };

  const geo = new THREE.SphereGeometry(radius, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uCloudOpacity;
      uniform vec3 uCloudDark;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = d.y;
        vec3 sky = mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55));
        if (h < 0.0) {
          sky = mix(uHorizonColor, uGroundColor, clamp(-h * 4.0, 0.0, 1.0));
        }

        // Mie sun halo + crisp solar disk
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        sky += uSunColor * pow(sunAmt, 14.0) * 0.45;
        sky += uSunColor * pow(sunAmt, 220.0) * 1.15;

        // Soft drifting clouds
        if (h > 0.02) {
          vec2 uv = d.xz / (h + 0.28) * 1.65 + vec2(uTime * 0.012, uTime * 0.005);
          float cl = smoothstep(0.44, 0.82, fbm(uv));
          float horizonFade = smoothstep(0.02, 0.22, h);
          vec3 cloudCol = mix(uCloudDark, uSunColor, pow(sunAmt, 6.0) * 0.65);
          sky = mix(sky, cloudCol, cl * uCloudOpacity * horizonFade);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return {
    mesh,
    uniforms,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/** True silky soft-edged Fresnel volumetric god-ray beam material */
export function createVolumetricGodRayMaterial(colorHex = '#ffe7a6', opacity = 0.22): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: {value: new THREE.Color(colorHex)},
      uOpacity: {value: opacity},
      uTime: {value: 0},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float edgeFade = pow(abs(dot(vNormalView, viewDir)), 1.9);
        float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float shimmer = 0.85 + 0.15 * sin(vUv.y * 9.0 - uTime * 1.1 + vUv.x * 6.28);
        float alpha = edgeFade * vFade * uOpacity * shimmer;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

/** Realistic animated GLSL water shader with Fresnel sky reflection, ripple normals & sun glints */
export function createRealisticWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: {value: 0},
      uSunDir: {value: new THREE.Vector3(0.7, 0.35, 0.45).normalize()},
      uSunColor: {value: new THREE.Color('#fff2cc')},
      uSkyColor: {value: new THREE.Color('#7ca8c9')},
      uDeepColor: {value: new THREE.Color('#0c3b36')},
      uRainBoost: {value: 0},
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 2.1 + uTime * 1.6) * 0.014 + cos(p.z * 2.4 - uTime * 1.3) * 0.012;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeepColor;
      uniform float uRainBoost;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 3.8 + uTime * 1.9) * cos(p.y * 3.2 - uTime * 1.5);
        float w2 = sin((p.x + p.y) * 6.5 - uTime * 2.6);
        float ring = sin(length(vUv - 0.5) * 42.0 - uTime * (2.6 + uRainBoost * 3.5)) * (0.35 + uRainBoost * 0.65);
        vec3 n = normalize(vec3((w1 + w2 * 0.4 + ring * 0.25) * 0.14, 1.0, (w1 - w2 * 0.4 + ring * 0.2) * 0.14));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.2);
        vec3 col = mix(uDeepColor, uSkyColor, clamp(fresnel * 1.15 + 0.18, 0.0, 1.0));

        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 92.0);
        col += uSunColor * spec * 1.25;

        float distEdge = length(vUv - 0.5) * 2.0;
        float alpha = 0.88 - smoothstep(0.92, 1.0, distEdge) * 0.35;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/** High-resolution Google Maps–style aerial satellite ground map for Thảo Cầm Viên Sài Gòn (1024×1024) */
export function createSaigonZooAerialGroundTexture(): THREE.CanvasTexture {
  const size = 1024;
  const rnd = mulberry32(1864);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Base sunlit tropical emerald lawn
  ctx.fillStyle = '#3f6c36';
  ctx.fillRect(0, 0, size, size);

  // Subtle manicured lawn mowing stripes (classic Google Maps aerial park aesthetic)
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92,148,68,0.14)' : 'rgba(28,56,28,0.12)';
    ctx.fillRect(i * (size / 64), 0, size / 64, size);
  }

  // Organic sunlit/shaded vegetation patches across the entire botanical park
  for (let i = 0; i < 260; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const rad = 24 + rnd() * 88;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    const kind = rnd();
    if (kind < 0.45) {
      g.addColorStop(0, 'rgba(96,154,66,0.28)');
    } else if (kind < 0.78) {
      g.addColorStop(0, 'rgba(30,62,30,0.34)');
    } else {
      // Sun-dappled warm earth / fallen leaf bed
      g.addColorStop(0, 'rgba(118,98,62,0.22)');
    }
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Subtle winding botanical dirt footpaths connecting outer quadrants
  ctx.strokeStyle = 'rgba(196,182,148,0.42)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  const drawLoop = (rx: number, ry: number) => {
    ctx.beginPath();
    ctx.ellipse(size / 2, size / 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  };
  drawLoop(240, 210);
  drawLoop(340, 325);

  // Crisp bright paved central courtyard plaza & avenue shoulders (matching world mainAve & crossAve)
  const cx = size / 2;
  const cy = size / 2;
  const plazaGrad = ctx.createRadialGradient(cx, cy + 28, 12, cx, cy + 28, 118);
  plazaGrad.addColorStop(0, 'rgba(218,210,194,0.88)');
  plazaGrad.addColorStop(0.75, 'rgba(196,188,172,0.72)');
  plazaGrad.addColorStop(1, 'rgba(196,188,172,0)');
  ctx.fillStyle = plazaGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + 28, 118, 0, Math.PI * 2);
  ctx.fill();

  // Avenue gravel border shoulders
  ctx.fillStyle = 'rgba(210,202,184,0.65)';
  ctx.fillRect(cx - 22, cy - 340, 44, 680);
  ctx.fillRect(cx - 330, cy + 8, 660, 40);

  // Decorative bright green manicured hedges & soft tree-canopy ambient shadows
  for (let i = 0; i < 110; i++) {
    const a = rnd() * Math.PI * 2;
    const d = 100 + rnd() * 380;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const r = 12 + rnd() * 24;
    ctx.fillStyle = 'rgba(18,38,18,0.22)';
    ctx.beginPath();
    ctx.arc(x + 6, y + 6, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine satellite grain speckles for photographic authenticity
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,230,0.06)' : 'rgba(10,24,10,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
