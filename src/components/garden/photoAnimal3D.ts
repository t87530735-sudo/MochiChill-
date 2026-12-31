import * as THREE from 'three';

interface AnimalPhotoSpec {
  sheet: string;
  col: 0 | 1;
  row: 0 | 1;
  /** Optional relative crop box [x0, y0, x1, y1] inside quadrant for torso fur/skin texture sampling */
  patch?: [number, number, number, number];
}

const SHEETS = {
  bigcats: '/assets/zoo/bigcats.jpg',
  giants: '/assets/zoo/giants.jpg',
  primates: '/assets/zoo/primates.jpg',
  reptiles: '/assets/zoo/reptiles.jpg',
  birdsDeer: '/assets/zoo/birds_deer.jpg',
  petting: '/assets/zoo/petting.jpg',
};

export const ANIMAL_PHOTO_SPECS: Record<string, AnimalPhotoSpec> = {
  // Big Cats (sheet: bigcats.jpg)
  bengal_tiger: {sheet: SHEETS.bigcats, col: 0, row: 0, patch: [0.34, 0.34, 0.68, 0.62]},
  white_tiger: {sheet: SHEETS.bigcats, col: 1, row: 0, patch: [0.34, 0.34, 0.68, 0.62]},
  lion: {sheet: SHEETS.bigcats, col: 0, row: 1, patch: [0.28, 0.38, 0.62, 0.62]},
  leopard: {sheet: SHEETS.bigcats, col: 1, row: 1, patch: [0.33, 0.35, 0.66, 0.62]},

  // Gentle Giants & Black Panther (sheet: giants.jpg)
  elephant: {sheet: SHEETS.giants, col: 0, row: 0, patch: [0.28, 0.32, 0.62, 0.64]},
  giraffe: {sheet: SHEETS.giants, col: 1, row: 0, patch: [0.3, 0.44, 0.56, 0.64]},
  hippo: {sheet: SHEETS.giants, col: 0, row: 1, patch: [0.32, 0.36, 0.66, 0.66]},
  black_panther: {sheet: SHEETS.giants, col: 1, row: 1, patch: [0.32, 0.34, 0.65, 0.6]},

  // Primates & Spotted Deer (sheet: primates.jpg)
  spotted_deer: {sheet: SHEETS.primates, col: 0, row: 0, patch: [0.3, 0.42, 0.64, 0.64]},
  macaque: {sheet: SHEETS.primates, col: 1, row: 0, patch: [0.36, 0.42, 0.64, 0.7]},
  gibbon: {sheet: SHEETS.primates, col: 0, row: 1, patch: [0.38, 0.42, 0.62, 0.66]},
  orangutan: {sheet: SHEETS.primates, col: 1, row: 1, patch: [0.34, 0.4, 0.66, 0.68]},

  // Reptiles & Painted Stork (sheet: reptiles.jpg)
  croc: {sheet: SHEETS.reptiles, col: 0, row: 0, patch: [0.28, 0.46, 0.68, 0.62]},
  tortoise: {sheet: SHEETS.reptiles, col: 1, row: 0, patch: [0.32, 0.32, 0.68, 0.6]},
  python: {sheet: SHEETS.reptiles, col: 0, row: 1, patch: [0.3, 0.4, 0.7, 0.68]},
  painted_stork: {sheet: SHEETS.reptiles, col: 1, row: 1, patch: [0.34, 0.36, 0.62, 0.56]},

  // Birds, Sambar Deer & Pony (sheet: birds_deer.jpg)
  flamingo: {sheet: SHEETS.birdsDeer, col: 0, row: 0, patch: [0.36, 0.34, 0.62, 0.52]},
  pelican: {sheet: SHEETS.birdsDeer, col: 1, row: 0, patch: [0.34, 0.4, 0.62, 0.64]},
  sambar_deer: {sheet: SHEETS.birdsDeer, col: 0, row: 1, patch: [0.32, 0.42, 0.64, 0.64]},
  pony: {sheet: SHEETS.birdsDeer, col: 1, row: 1, patch: [0.32, 0.4, 0.64, 0.62]},

  // Petting Zoo Friendly Stars (sheet: petting.jpg)
  capybara: {sheet: SHEETS.petting, col: 0, row: 0, patch: [0.32, 0.38, 0.68, 0.66]},
  bunny: {sheet: SHEETS.petting, col: 1, row: 0, patch: [0.38, 0.46, 0.66, 0.74]},
  sheep: {sheet: SHEETS.petting, col: 0, row: 1, patch: [0.3, 0.34, 0.68, 0.64]},
  kids_deer: {sheet: SHEETS.petting, col: 1, row: 1, patch: [0.34, 0.42, 0.64, 0.64]},
};

const imagePromiseCache = new Map<string, Promise<HTMLImageElement>>();
const furTextureCache = new Map<string, THREE.CanvasTexture>();
const cutoutCache = new Map<string, string>();

function loadSheetImage(url: string): Promise<HTMLImageElement> {
  const cached = imagePromiseCache.get(url);
  if (cached) return cached;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
  imagePromiseCache.set(url, p);
  return p;
}

/**
 * Extracts a seamless mirrored real-life fur/skin/stripe/spot/scale/feather CanvasTexture
 * straight from the interior torso of each real wildlife photograph (avoiding white studio background).
 */
export async function getRealAnimalSkinTexture(speciesId: string): Promise<THREE.CanvasTexture | null> {
  const cached = furTextureCache.get(speciesId);
  if (cached) return cached;
  const spec = ANIMAL_PHOTO_SPECS[speciesId];
  if (!spec) return null;

  try {
    const img = await loadSheetImage(spec.sheet);
    const halfW = img.naturalWidth / 2;
    const halfH = img.naturalHeight / 2;
    const [x0, y0, x1, y1] = spec.patch ?? [0.33, 0.36, 0.67, 0.64];
    const sx = spec.col * halfW + x0 * halfW;
    const sy = spec.row * halfH + y0 * halfH;
    const sw = Math.max(24, (x1 - x0) * halfW);
    const sh = Math.max(24, (y1 - y0) * halfH);

    // Build a 256×256 seamless mirrored tile so stripes/spots/fur wrap smoothly around 360° 3D body parts!
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 256;
    const ctx = tile.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 128, 128);
    ctx.save();
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 128, 128);
    ctx.restore();
    ctx.save();
    ctx.translate(0, 256);
    ctx.scale(1, -1);
    ctx.drawImage(tile, 0, 0, 256, 128, 0, 0, 256, 128);
    ctx.restore();

    const tex = new THREE.CanvasTexture(tile);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    furTextureCache.set(speciesId, tex);

    // Also cache a clean quadrant thumbnail for the Zone Detail Modal cards
    if (!cutoutCache.has(speciesId)) {
      const thumb = document.createElement('canvas');
      thumb.width = 180;
      thumb.height = 180;
      const tCtx = thumb.getContext('2d');
      if (tCtx) {
        const inset = halfW * 0.036;
        tCtx.fillStyle = '#ffffff';
        tCtx.fillRect(0, 0, 180, 180);
        tCtx.drawImage(img, spec.col * halfW + inset, spec.row * halfH + inset, halfW - inset * 2, halfH - inset * 2, 0, 0, 180, 180);
        cutoutCache.set(speciesId, thumb.toDataURL('image/jpeg', 0.86));
      }
    }
    return tex;
  } catch {
    return null;
  }
}

/** Retrieve real photo thumbnail URL for Zone Detail / ZooDex cards */
export function getCachedAnimalCutoutUrl(speciesId: string): string | null {
  return cutoutCache.get(speciesId) ?? null;
}
