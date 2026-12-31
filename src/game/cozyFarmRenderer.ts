import {
  getAquaticDef,
  getCropDef,
  getLandAnimalDef,
} from '../data/cozyFarmCatalog';
import type {
  AquaticEntity,
  CompanionPet,
  DecorationEntity,
  DecorationKind,
  LandAnimalEntity,
  PlotEntity,
  PondEntity,
  WeatherKind,
} from '../types/cozyFarm';

export interface FarmParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'splash' | 'bubble' | 'leaf' | 'sparkle' | 'heart' | 'rain';
}

export interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface RenderWorldInput {
  gridSize: number;
  plots: PlotEntity[];
  animals: LandAnimalEntity[];
  ponds: PondEntity[];
  aquatic: AquaticEntity[];
  decorations: DecorationEntity[];
  player: {
    x: number;
    y: number;
    facing: 1 | -1;
    walkPhase: number;
    actionSwing: number;
    name: string;
  };
  pet: CompanionPet;
  dayPhase: number;
  weather: WeatherKind;
  radioOn: boolean;
  camera: {x: number; y: number; zoom: number};
  hoveredTile: {gx: number; gy: number} | null;
  buildPreview: {
    active: boolean;
    kind: DecorationKind;
    variant: number;
    rotation: 0 | 1 | 2 | 3;
    gx: number;
    gy: number;
    valid: boolean;
  } | null;
  particles: FarmParticle[];
  popups: FloatingPopup[];
  nowMs: number;
  isVisitingFriend: boolean;
  moveTarget?: {x: number; y: number} | null;
}

export const BASE_TILE_W = 64;
export const BASE_TILE_H = 44; // ~43 deg oblique 2.5D top-down foreshortening

export function worldToScreen(
  wx: number,
  wy: number,
  cam: {x: number; y: number; zoom: number},
  canvasW: number,
  canvasH: number,
): {sx: number; sy: number} {
  const tw = BASE_TILE_W * cam.zoom;
  const th = BASE_TILE_H * cam.zoom;
  return {
    sx: canvasW * 0.5 + (wx - cam.x) * tw,
    sy: canvasH * 0.52 + (wy - cam.y) * th,
  };
}

export function screenToWorld(
  sx: number,
  sy: number,
  cam: {x: number; y: number; zoom: number},
  canvasW: number,
  canvasH: number,
): {wx: number; wy: number} {
  const tw = BASE_TILE_W * cam.zoom;
  const th = BASE_TILE_H * cam.zoom;
  return {
    wx: cam.x + (sx - canvasW * 0.5) / tw,
    wy: cam.y + (sy - canvasH * 0.52) / th,
  };
}

// Fixed interactive landmarks around the farm border
export const FARM_LANDMARKS = {
  farmhouse: {gx: -2.2, gy: -2.4, label: 'Nhà Nông Trại'},
  orderBoard: {gx: 0.4, gy: -0.9, label: 'Bảng Đơn Hàng'},
  waterTrough: {gx: 5.5, gy: -2.3, label: 'Máng Nước & Giếng'},
  radio: {gx: 6.8, gy: -0.8, label: 'Radio Chill'},
  npcSeeds: {gx: 1.5, gy: 7.4, label: 'Shop Hạt & Thủy Sản'},
  npcFeeds: {gx: 4.0, gy: 7.4, label: 'Shop Đồ Ăn'},
  npcSell: {gx: 6.5, gy: 7.4, label: 'Quầy Thu Mua'},
};

export function getFarmLandmarks(gridSize: number) {
  const npcY = Math.max(7.4, gridSize + 1.35);
  return {
    ...FARM_LANDMARKS,
    npcSeeds: {gx: 1.5, gy: npcY, label: 'Shop Hạt & Thủy Sản'},
    npcFeeds: {gx: 4.0, gy: npcY, label: 'Shop Đồ Ăn'},
    npcSell: {gx: 6.5, gy: npcY, label: 'Quầy Thu Mua'},
  };
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawPlot(
  ctx: CanvasRenderingContext2D,
  plot: PlotEntity,
  cam: {x: number; y: number; zoom: number},
  cw: number,
  ch: number,
  nowMs: number,
  isHovered: boolean,
) {
  const tw = BASE_TILE_W * cam.zoom;
  const th = BASE_TILE_H * cam.zoom;
  const {sx, sy} = worldToScreen(plot.gx, plot.gy, cam, cw, ch);
  const pad = 2.5 * cam.zoom;

  // Base plot cell
  drawRoundRect(ctx, sx + pad, sy + pad, tw - pad * 2, th - pad * 2, 8 * cam.zoom);
  if (plot.stage === 'empty') {
    ctx.fillStyle = (plot.gx + plot.gy) % 2 === 0 ? '#7ed975' : '#74cf6b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(1, cam.zoom);
    ctx.stroke();
  } else {
    // Soft soil rim + 2.5D bevel
    ctx.fillStyle = plot.watered ? '#4a2e18' : '#85532c';
    ctx.fill();
    drawRoundRect(
      ctx,
      sx + pad + 1.5 * cam.zoom,
      sy + pad + 1.5 * cam.zoom,
      tw - pad * 2 - 3 * cam.zoom,
      th - pad * 2 - 4.5 * cam.zoom,
      7 * cam.zoom,
    );
    ctx.fillStyle = plot.watered ? '#633f23' : '#a96f3e';
    ctx.fill();

    // Furrow lines
    ctx.strokeStyle = plot.watered ? 'rgba(30,15,5,0.35)' : 'rgba(92,50,20,0.28)';
    ctx.lineWidth = 2 * cam.zoom;
    for (let r = 1; r <= 2; r++) {
      const fy = sy + th * (0.3 + r * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx + tw * 0.2, fy);
      ctx.lineTo(sx + tw * 0.8, fy);
      ctx.stroke();
    }
  }

  if (isHovered) {
    drawRoundRect(ctx, sx + pad, sy + pad, tw - pad * 2, th - pad * 2, 8 * cam.zoom);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.6 * cam.zoom;
    ctx.stroke();
  }

  // Watered droplet indicator
  if (plot.stage === 'planted' && plot.watered && !plot.readyToHarvest) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(sx + tw * 0.82, sy + th * 0.24, 4.2 * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(sx + tw * 0.8, sy + th * 0.21, 1.5 * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw 2.5D Cartoon Crop
  if (plot.stage === 'planted' && plot.cropId) {
    const def = getCropDef(plot.cropId);
    if (def) {
      const cx = sx + tw * 0.5;
      const cy = sy + th * 0.54;
      const sway = Math.sin(nowMs * 0.003 + plot.gx * 1.1 + plot.gy) * 2.2 * cam.zoom;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4 * cam.zoom, 13 * cam.zoom, 6 * cam.zoom, 0, 0, Math.PI * 2);
      ctx.fill();

      const st = plot.readyToHarvest ? 3 : plot.cropStage;
      if (st === 0) {
        // Tiny seeds
        ctx.fillStyle = '#fde68a';
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(cx + i * 7 * cam.zoom, cy, 2.8 * cam.zoom, 2 * cam.zoom, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (st === 1) {
        // Cute twin sprout
        ctx.strokeStyle = def.leafColor;
        ctx.lineWidth = 3 * cam.zoom;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + sway * 0.4, cy - 10 * cam.zoom, cx - 6 * cam.zoom + sway, cy - 13 * cam.zoom);
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + sway * 0.4, cy - 10 * cam.zoom, cx + 6 * cam.zoom + sway, cy - 12 * cam.zoom);
        ctx.stroke();
        ctx.fillStyle = def.leafColor;
        ctx.beginPath();
        ctx.ellipse(cx - 7 * cam.zoom + sway, cy - 13 * cam.zoom, 5 * cam.zoom, 3 * cam.zoom, -0.4, 0, Math.PI * 2);
        ctx.ellipse(cx + 7 * cam.zoom + sway, cy - 12 * cam.zoom, 5 * cam.zoom, 3 * cam.zoom, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Lush leafy bush (stage 2 or ripe stage 3)
        const scale = st === 3 ? 1.15 : 0.85;
        ctx.fillStyle = def.leafColor;
        const leafR = 11 * cam.zoom * scale;
        ctx.beginPath();
        ctx.arc(cx - 7 * cam.zoom + sway * 0.6, cy - 9 * cam.zoom, leafR * 0.78, 0, Math.PI * 2);
        ctx.arc(cx + 7 * cam.zoom + sway * 0.6, cy - 9 * cam.zoom, leafR * 0.78, 0, Math.PI * 2);
        ctx.arc(cx + sway, cy - 15 * cam.zoom, leafR * 0.88, 0, Math.PI * 2);
        ctx.fill();

        if (st === 3) {
          // Ripe fruits / flower heads!
          if (def.id === 'sunflower') {
            ctx.fillStyle = def.fruitColor;
            for (let p = 0; p < 8; p++) {
              const a = (p / 8) * Math.PI * 2 + nowMs * 0.0005;
              ctx.beginPath();
              ctx.ellipse(
                cx + sway + Math.cos(a) * 9 * cam.zoom,
                cy - 20 * cam.zoom + Math.sin(a) * 7 * cam.zoom,
                5 * cam.zoom,
                3 * cam.zoom,
                a,
                0,
                Math.PI * 2,
              );
              ctx.fill();
            }
            ctx.fillStyle = def.accentColor;
            ctx.beginPath();
            ctx.arc(cx + sway, cy - 20 * cam.zoom, 6 * cam.zoom, 0, Math.PI * 2);
            ctx.fill();
          } else if (def.id === 'pumpkin') {
            ctx.fillStyle = def.fruitColor;
            ctx.beginPath();
            ctx.ellipse(cx + sway * 0.3, cy - 7 * cam.zoom, 13 * cam.zoom, 10 * cam.zoom, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#9a3412';
            ctx.lineWidth = 1.5 * cam.zoom;
            ctx.stroke();
            ctx.fillStyle = '#15803d';
            ctx.fillRect(cx - 2 * cam.zoom + sway * 0.3, cy - 19 * cam.zoom, 4 * cam.zoom, 5 * cam.zoom);
          } else if (def.id === 'carrot') {
            // Orange carrot tip peeking out of soil
            ctx.fillStyle = def.fruitColor;
            ctx.beginPath();
            ctx.ellipse(cx, cy - 3 * cam.zoom, 7 * cam.zoom, 5 * cam.zoom, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = def.leafColor;
            ctx.beginPath();
            ctx.arc(cx - 4 * cam.zoom + sway, cy - 14 * cam.zoom, 6 * cam.zoom, 0, Math.PI * 2);
            ctx.arc(cx + 4 * cam.zoom + sway, cy - 15 * cam.zoom, 6 * cam.zoom, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Multi-fruit berries / tomatoes / corn
            const pts = [
              [-7, -11],
              [6, -10],
              [0, -18],
            ];
            for (const [ox, oy] of pts) {
              ctx.fillStyle = def.fruitColor;
              ctx.beginPath();
              ctx.arc(cx + ox * cam.zoom + sway * 0.7, cy + oy * cam.zoom, 4.8 * cam.zoom, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,0.45)';
              ctx.beginPath();
              ctx.arc(cx + (ox - 1.5) * cam.zoom + sway * 0.7, cy + (oy - 1.5) * cam.zoom, 1.5 * cam.zoom, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Bouncing Ready-To-Harvest Basket Badge
          const bob = Math.sin(nowMs * 0.006 + plot.gx) * 3 * cam.zoom;
          ctx.fillStyle = '#fef9c3';
          ctx.strokeStyle = '#ca8a04';
          ctx.lineWidth = 1.6 * cam.zoom;
          ctx.beginPath();
          ctx.arc(cx, cy - 32 * cam.zoom + bob, 9.5 * cam.zoom, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = `${Math.round(11 * cam.zoom)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(def.emoji, cx, cy - 31.5 * cam.zoom + bob);
        }
      }
    }
  }
}

function drawPond(
  ctx: CanvasRenderingContext2D,
  pond: PondEntity,
  aquaticList: AquaticEntity[],
  cam: {x: number; y: number; zoom: number},
  cw: number,
  ch: number,
  nowMs: number,
) {
  const tw = BASE_TILE_W * cam.zoom;
  const th = BASE_TILE_H * cam.zoom;
  const {sx, sy} = worldToScreen(pond.gx, pond.gy, cam, cw, ch);
  const w = pond.wTiles * tw;
  const h = pond.hTiles * th;

  // Stone rim around pond
  drawRoundRect(ctx, sx - 6 * cam.zoom, sy - 6 * cam.zoom, w + 12 * cam.zoom, h + 12 * cam.zoom, 26 * cam.zoom);
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2 * cam.zoom;
  ctx.stroke();

  // Deep translucent water pool
  drawRoundRect(ctx, sx, sy, w, h, 22 * cam.zoom);
  const grad = ctx.createLinearGradient(sx, sy, sx, sy + h);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.55, '#0ea5e9');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.fill();

  // Water ripples
  ctx.save();
  drawRoundRect(ctx, sx, sy, w, h, 22 * cam.zoom);
  ctx.clip();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.6 * cam.zoom;
  for (let i = 0; i < 3; i++) {
    const phase = ((nowMs * 0.0007 + i * 0.33) % 1);
    const rx = sx + w * (0.28 + i * 0.22);
    const ry = sy + h * (0.4 + ((i * 3) % 2) * 0.22);
    ctx.globalAlpha = 1 - phase;
    ctx.beginPath();
    ctx.ellipse(rx, ry, (8 + phase * 18) * cam.zoom, (4 + phase * 10) * cam.zoom, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Draw animated swimming Fish, Crabs & Shrimp beneath water surface!
  const pondAq = aquaticList.filter((a) => a.pondId === pond.id);
  for (const aq of pondAq) {
    const def = getAquaticDef(aq.species);
    const ax = sx + w * 0.5 + aq.x * (w * 0.4);
    const ay = sy + h * 0.5 + aq.y * (h * 0.36);
    const sz = (0.78 + aq.stage * 0.18) * cam.zoom;

    ctx.save();
    ctx.translate(ax, ay);
    if (aq.species === 'crab') {
      // Sidestepping Crab near edge
      const scuttle = Math.sin(nowMs * 0.008 + aq.swimPhase) * 2 * cam.zoom;
      ctx.fillStyle = 'rgba(12,74,110,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 5 * sz, 10 * sz, 5 * sz, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, scuttle * 0.2, 9 * sz, 7 * sz, 0, 0, Math.PI * 2);
      ctx.fill();
      // Claws
      ctx.beginPath();
      ctx.arc(-9 * sz, -5 * sz + scuttle * 0.4, 3.5 * sz, 0, Math.PI * 2);
      ctx.arc(9 * sz, -5 * sz - scuttle * 0.4, 3.5 * sz, 0, Math.PI * 2);
      ctx.fill();
    } else if (aq.species === 'shrimp') {
      // Curved schooling Shrimp
      ctx.rotate(aq.swimAngle);
      ctx.fillStyle = def.bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8 * sz, 3.8 * sz, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.moveTo(-7 * sz, 0);
      ctx.lineTo(-12 * sz, -4 * sz);
      ctx.lineTo(-12 * sz, 4 * sz);
      ctx.closePath();
      ctx.fill();
    } else {
      // Swimming Golden Fish with wiggling tail
      ctx.rotate(aq.swimAngle);
      const tailWag = Math.sin(nowMs * 0.012 + aq.swimPhase) * 0.45;
      ctx.fillStyle = 'rgba(12,74,110,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 4 * sz, 11 * sz, 5 * sz, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.bodyColor;
      ctx.beginPath();
      ctx.ellipse(1 * sz, 0, 10 * sz, 5.5 * sz, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(-8 * sz, 0);
      ctx.rotate(tailWag);
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-7 * sz, -5 * sz);
      ctx.lineTo(-7 * sz, 5 * sz);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    if (aq.readyToHarvest) {
      const bob = Math.sin(nowMs * 0.006 + aq.swimPhase) * 2.5 * cam.zoom;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ax, ay - 14 * cam.zoom + bob, 6.5 * cam.zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.round(9 * cam.zoom)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✨', ax, ay - 14 * cam.zoom + bob);
    }
  }

  // Floating aquatic feed pellets on top of water
  for (const pel of pond.feedPellets) {
    const px = sx + w * 0.5 + pel.x * (w * 0.42);
    const py = sy + h * 0.5 + pel.y * (h * 0.38);
    ctx.fillStyle = '#fde68a';
    ctx.globalAlpha = Math.min(1, pel.life * 2);
    ctx.beginPath();
    ctx.arc(px, py, 3 * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Glossy water highlight arcs
  ctx.strokeStyle = 'rgba(224,242,254,0.55)';
  ctx.lineWidth = 2.5 * cam.zoom;
  ctx.beginPath();
  ctx.moveTo(sx + 16 * cam.zoom, sy + 12 * cam.zoom);
  ctx.lineTo(sx + w * 0.45, sy + 12 * cam.zoom);
  ctx.stroke();

  ctx.restore();

  // Pond label badge
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  drawRoundRect(ctx, sx + w * 0.5 - 46 * cam.zoom, sy + h - 10 * cam.zoom, 92 * cam.zoom, 18 * cam.zoom, 9 * cam.zoom);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(10 * cam.zoom)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`🐟 Ao (${pondAq.length})`, sx + w * 0.5, sy + h - 1 * cam.zoom);
}

function drawLandAnimal(
  ctx: CanvasRenderingContext2D,
  an: LandAnimalEntity,
  cam: {x: number; y: number; zoom: number},
  cw: number,
  ch: number,
  nowMs: number,
) {
  const def = getLandAnimalDef(an.species);
  const {sx, sy} = worldToScreen(an.x, an.y, cam, cw, ch);
  const z = cam.zoom;
  const bounce = an.aiState === 'wander' ? Math.abs(Math.sin(nowMs * 0.01 + an.x * 2)) * 3.5 * z : 0;

  // Soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4 * z, 13 * z, 6 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(sx, sy - bounce);
  ctx.scale(an.facing, 1);

  if (an.species === 'chicken') {
    ctx.fillStyle = def.bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, -8 * z, 10 * z, 8 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.4 * z;
    ctx.stroke();
    // Red comb + beak
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(3 * z, -17 * z, 3 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(9 * z, -10 * z);
    ctx.lineTo(14 * z, -8 * z);
    ctx.lineTo(9 * z, -6 * z);
    ctx.closePath();
    ctx.fill();
  } else if (an.species === 'cow') {
    ctx.fillStyle = '#ffffff';
    drawRoundRect(ctx, -15 * z, -20 * z, 28 * z, 16 * z, 7 * z);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4 * z;
    ctx.stroke();
    // Brown spots
    ctx.fillStyle = def.spotColor;
    ctx.beginPath();
    ctx.arc(-4 * z, -13 * z, 4.5 * z, 0, Math.PI * 2);
    ctx.arc(5 * z, -10 * z, 3.5 * z, 0, Math.PI * 2);
    ctx.fill();
    // Head + pink snout
    ctx.fillStyle = '#ffffff';
    drawRoundRect(ctx, 8 * z, -24 * z, 12 * z, 12 * z, 5 * z);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fda4af';
    drawRoundRect(ctx, 13 * z, -17 * z, 8 * z, 6 * z, 3 * z);
    ctx.fill();
  } else {
    // Fluffy Sheep
    ctx.fillStyle = '#fffbeb';
    for (const [ox, oy, r] of [
      [-6, -12, 8],
      [4, -12, 8],
      [-1, -17, 8],
    ]) {
      ctx.beginPath();
      ctx.arc(ox * z, oy * z, r * z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.ellipse(9 * z, -13 * z, 6 * z, 5 * z, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute eye
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(an.species === 'cow' ? 14 * z : 6 * z, an.species === 'cow' ? -19 * z : -12 * z, 1.5 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Status bubble (produce ready OR hungry/thirsty)
  if (an.produceReady) {
    const bob = Math.sin(nowMs * 0.006 + an.x) * 3 * z;
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.6 * z;
    ctx.beginPath();
    ctx.arc(sx, sy - 34 * z + bob, 10 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = `${Math.round(12 * z)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.produceEmoji, sx, sy - 33.5 * z + bob);
  } else if (an.hunger < 40 || an.thirst < 40) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(sx, sy - 32 * z, 8.5 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `${Math.round(10 * z)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(an.thirst < an.hunger ? '💧' : '🌾', sx, sy - 31.5 * z);
  }
}

function drawDecoration(
  ctx: CanvasRenderingContext2D,
  dec: DecorationEntity,
  cam: {x: number; y: number; zoom: number},
  cw: number,
  ch: number,
  nightFactor: number,
  alpha = 1,
) {
  const {sx, sy} = worldToScreen(dec.gx + 0.5, dec.gy + 0.65, cam, cw, ch);
  const z = cam.zoom;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2 * z, 14 * z, 6 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (dec.kind) {
    case 'power_pole': {
      // Wooden utility pole + crossarm + lantern fixture
      ctx.fillStyle = '#78350f';
      drawRoundRect(ctx, sx - 4 * z, sy - 58 * z, 8 * z, 60 * z, 3 * z);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.fillRect(sx - 14 * z, sy - 52 * z, 28 * z, 4 * z);
      // Ceramic insulators
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(sx - 11 * z, sy - 53 * z, 2.5 * z, 0, Math.PI * 2);
      ctx.arc(sx + 11 * z, sy - 53 * z, 2.5 * z, 0, Math.PI * 2);
      ctx.fill();
      // Streetlamp arm & bulb (lights up warmly at dusk/night!)
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 42 * z);
      ctx.lineTo(sx + 11 * z, sy - 44 * z);
      ctx.stroke();
      ctx.fillStyle = nightFactor > 0.18 ? '#fef08a' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(sx + 12 * z, sy - 42 * z, 4.5 * z, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lamp_post': {
      ctx.fillStyle = '#1e293b';
      drawRoundRect(ctx, sx - 3 * z, sy - 42 * z, 6 * z, 44 * z, 2 * z);
      ctx.fill();
      ctx.fillStyle = nightFactor > 0.18 ? '#fde047' : '#e2e8f0';
      drawRoundRect(ctx, sx - 6 * z, sy - 50 * z, 12 * z, 10 * z, 3 * z);
      ctx.fill();
      break;
    }
    case 'ornamental_tree': {
      ctx.fillStyle = '#78350f';
      drawRoundRect(ctx, sx - 5 * z, sy - 24 * z, 10 * z, 26 * z, 3 * z);
      ctx.fill();
      const canopyColors = [
        ['#22c55e', '#4ade80'],
        ['#f472b6', '#fbcfe8'],
        ['#16a34a', '#fb923c'],
      ];
      const [c1, c2] = canopyColors[dec.variant % canopyColors.length];
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(sx - 10 * z, sy - 28 * z, 14 * z, 0, Math.PI * 2);
      ctx.arc(sx + 10 * z, sy - 28 * z, 14 * z, 0, Math.PI * 2);
      ctx.arc(sx, sy - 38 * z, 16 * z, 0, Math.PI * 2);
      ctx.fill();
      if (dec.variant === 2) {
        // Oranges on tree
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(sx - 8 * z, sy - 28 * z, 3.5 * z, 0, Math.PI * 2);
        ctx.arc(sx + 7 * z, sy - 34 * z, 3.5 * z, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'flower_bed': {
      ctx.fillStyle = '#92400e';
      drawRoundRect(ctx, sx - 18 * z, sy - 8 * z, 36 * z, 14 * z, 5 * z);
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      drawRoundRect(ctx, sx - 15 * z, sy - 10 * z, 30 * z, 10 * z, 4 * z);
      ctx.fill();
      const flowerColors = ['#fb7185', '#facc15', '#c084fc'];
      const fc = flowerColors[dec.variant % flowerColors.length];
      for (const ox of [-9, 0, 9]) {
        ctx.fillStyle = fc;
        ctx.beginPath();
        ctx.arc(sx + ox * z, sy - 11 * z, 4.2 * z, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'wooden_bench': {
      const horiz = dec.rotation % 2 === 0;
      ctx.fillStyle = '#b45309';
      drawRoundRect(
        ctx,
        sx - (horiz ? 18 : 10) * z,
        sy - (horiz ? 12 : 18) * z,
        (horiz ? 36 : 20) * z,
        (horiz ? 14 : 24) * z,
        4 * z,
      );
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.fillRect(
        sx - (horiz ? 16 : 8) * z,
        sy - (horiz ? 18 : 22) * z,
        (horiz ? 32 : 16) * z,
        6 * z,
      );
      break;
    }
    case 'fence': {
      const horiz = dec.rotation % 2 === 0;
      ctx.fillStyle = '#b45309';
      if (horiz) {
        drawRoundRect(ctx, sx - 18 * z, sy - 18 * z, 6 * z, 20 * z, 2 * z);
        ctx.fill();
        drawRoundRect(ctx, sx + 12 * z, sy - 18 * z, 6 * z, 20 * z, 2 * z);
        ctx.fill();
        ctx.fillStyle = '#d97706';
        ctx.fillRect(sx - 20 * z, sy - 14 * z, 40 * z, 4 * z);
        ctx.fillRect(sx - 20 * z, sy - 7 * z, 40 * z, 4 * z);
      } else {
        drawRoundRect(ctx, sx - 3 * z, sy - 24 * z, 6 * z, 26 * z, 2 * z);
        ctx.fill();
      }
      break;
    }
    case 'pond': {
      ctx.fillStyle = '#38bdf8';
      drawRoundRect(ctx, sx - 20 * z, sy - 12 * z, 40 * z, 24 * z, 10 * z);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2 * z;
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawPlayerAndPet(
  ctx: CanvasRenderingContext2D,
  input: RenderWorldInput,
  cam: {x: number; y: number; zoom: number},
  cw: number,
  ch: number,
) {
  const z = cam.zoom;

  // Draw Companion Pet
  const petPos = worldToScreen(input.pet.x, input.pet.y, cam, cw, ch);
  const petHop = input.pet.happyTimer > 0 ? Math.abs(Math.sin(input.nowMs * 0.018)) * 9 * z : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.ellipse(petPos.sx, petPos.sy + 3 * z, 10 * z, 4.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(petPos.sx, petPos.sy - petHop);
  ctx.scale(input.pet.facing, 1);
  ctx.fillStyle = input.pet.kind === 'cat' ? '#fdba74' : '#d97706';
  drawRoundRect(ctx, -9 * z, -12 * z, 17 * z, 11 * z, 5 * z);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(7 * z, -13 * z, 6.5 * z, 0, Math.PI * 2);
  ctx.fill();
  // Ears
  ctx.fillStyle = input.pet.kind === 'cat' ? '#ea580c' : '#92400e';
  ctx.beginPath();
  ctx.moveTo(4 * z, -18 * z);
  ctx.lineTo(7 * z, -24 * z);
  ctx.lineTo(10 * z, -18 * z);
  ctx.fill();
  // Eye
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(9 * z, -14 * z, 1.4 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw Farmer Character
  const pPos = worldToScreen(input.player.x, input.player.y, cam, cw, ch);
  const stepBob = Math.abs(Math.sin(input.player.walkPhase)) * 3.2 * z;

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(pPos.sx, pPos.sy + 4 * z, 14 * z, 6 * z, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(pPos.sx, pPos.sy - stepBob);
  // Overalls body
  ctx.fillStyle = '#0284c7';
  drawRoundRect(ctx, -10 * z, -24 * z, 20 * z, 20 * z, 7 * z);
  ctx.fill();
  // Shirt collar
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(-6 * z, -24 * z, 12 * z, 6 * z);
  // Head
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -32 * z, 10.5 * z, 0, Math.PI * 2);
  ctx.fill();
  // Straw Hat
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(0, -38 * z, 16 * z, 5.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eab308';
  drawRoundRect(ctx, -9 * z, -45 * z, 18 * z, 8 * z, 4 * z);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-9 * z, -39 * z, 18 * z, 2.2 * z);
  // Eyes
  ctx.fillStyle = '#0f172a';
  const eyeOff = input.player.facing * 2.5 * z;
  ctx.beginPath();
  ctx.arc(-3 * z + eyeOff, -31 * z, 1.5 * z, 0, Math.PI * 2);
  ctx.arc(3 * z + eyeOff, -31 * z, 1.5 * z, 0, Math.PI * 2);
  ctx.fill();

  // Tool swing indicator
  if (input.player.actionSwing > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.arc(input.player.facing * 14 * z, -18 * z, 9 * z, -0.7, 0.9);
    ctx.stroke();
  }
  ctx.restore();

  // Farmer Nameplate
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  drawRoundRect(ctx, pPos.sx - 38 * z, pPos.sy - 64 * z, 76 * z, 15 * z, 7 * z);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(9.5 * z)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(input.player.name.slice(0, 12), pPos.sx, pPos.sy - 56.5 * z);
}

export function renderCozyFarmWorld(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  input: RenderWorldInput,
): void {
  const {camera: cam, gridSize, dayPhase, weather, nowMs} = input;
  const tw = BASE_TILE_W * cam.zoom;
  const th = BASE_TILE_H * cam.zoom;

  // Compute day/night intensity (0 = day, 1 = night)
  const nightFactor =
    dayPhase >= 0.68 && dayPhase <= 0.96
      ? Math.min(1, (dayPhase - 0.68) * 6.5, (0.96 - dayPhase) * 6.5)
      : 0;
  const sunsetFactor =
    dayPhase >= 0.56 && dayPhase < 0.72
      ? Math.sin(((dayPhase - 0.56) / 0.16) * Math.PI)
      : 0;

  // 1) Lush Meadow Background
  ctx.fillStyle = '#8be07e';
  ctx.fillRect(0, 0, cw, ch);

  // Checker grass pattern across viewport
  const topLeftW = screenToWorld(0, 0, cam, cw, ch);
  const botRightW = screenToWorld(cw, ch, cam, cw, ch);
  const minGx = Math.floor(topLeftW.wx) - 1;
  const maxGx = Math.ceil(botRightW.wx) + 1;
  const minGy = Math.floor(topLeftW.wy) - 1;
  const maxGy = Math.ceil(botRightW.wy) + 1;

  ctx.fillStyle = '#82d775';
  for (let gy = minGy; gy <= maxGy; gy++) {
    for (let gx = minGx; gx <= maxGx; gx++) {
      if ((gx + gy) % 2 === 0) {
        const p = worldToScreen(gx, gy, cam, cw, ch);
        ctx.fillRect(p.sx, p.sy, tw + 0.5, th + 0.5);
      }
    }
  }

  // Soft wooden border around farm plot zone
  const farmTopLeft = worldToScreen(0, 0, cam, cw, ch);
  drawRoundRect(
    ctx,
    farmTopLeft.sx - 8 * cam.zoom,
    farmTopLeft.sy - 8 * cam.zoom,
    gridSize * tw + 16 * cam.zoom,
    gridSize * th + 16 * cam.zoom,
    14 * cam.zoom,
  );
  ctx.fillStyle = '#b47a44';
  ctx.fill();

  // Animal Pasture fenced meadow (top north side)
  const pasturePos = worldToScreen(0.5, -3.5, cam, cw, ch);
  drawRoundRect(ctx, pasturePos.sx, pasturePos.sy, 6.2 * tw, 2.3 * th, 16 * cam.zoom);
  ctx.fillStyle = '#a3e679';
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3 * cam.zoom;
  ctx.setLineDash([10 * cam.zoom, 6 * cam.zoom]);
  ctx.stroke();
  ctx.setLineDash([]);

  // 2) Draw Plots
  for (const plot of input.plots) {
    const hovered =
      input.hoveredTile !== null &&
      input.hoveredTile.gx === plot.gx &&
      input.hoveredTile.gy === plot.gy;
    drawPlot(ctx, plot, cam, cw, ch, nowMs, hovered);
  }

  // 3) Draw Ponds & Aquatic Creatures
  for (const pond of input.ponds) {
    drawPond(ctx, pond, input.aquatic, cam, cw, ch, nowMs);
  }

  // 4) Draw Power Lines connecting nearby Power Poles!
  const poles = input.decorations.filter((d) => d.kind === 'power_pole');
  if (poles.length > 1) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8 * cam.zoom;
    for (let i = 0; i < poles.length; i++) {
      for (let j = i + 1; j < poles.length; j++) {
        const dist = Math.hypot(poles[i].gx - poles[j].gx, poles[i].gy - poles[j].gy);
        if (dist <= 7.5) {
          const p1 = worldToScreen(poles[i].gx + 0.5, poles[i].gy + 0.65, cam, cw, ch);
          const p2 = worldToScreen(poles[j].gx + 0.5, poles[j].gy + 0.65, cam, cw, ch);
          const y1 = p1.sy - 52 * cam.zoom;
          const y2 = p2.sy - 52 * cam.zoom;
          const midX = (p1.sx + p2.sx) * 0.5;
          const midY = (y1 + y2) * 0.5 + 16 * cam.zoom;
          ctx.beginPath();
          ctx.moveTo(p1.sx, y1);
          ctx.quadraticCurveTo(midX, midY, p2.sx, y2);
          ctx.stroke();
        }
      }
    }
  }

  // 5) Draw Fixed Landmarks (Farmhouse, Order Board, Water Trough, Radio, 3 Shop NPCs)
  const z = cam.zoom;

  // Farmhouse
  {
    const fh = worldToScreen(FARM_LANDMARKS.farmhouse.gx, FARM_LANDMARKS.farmhouse.gy, cam, cw, ch);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(fh.sx, fh.sy + 8 * z, 46 * z, 18 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cottage walls
    ctx.fillStyle = '#fef3c7';
    drawRoundRect(ctx, fh.sx - 38 * z, fh.sy - 46 * z, 76 * z, 52 * z, 8 * z);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2 * z;
    ctx.stroke();
    // Terracotta Roof
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(fh.sx - 46 * z, fh.sy - 42 * z);
    ctx.lineTo(fh.sx, fh.sy - 80 * z);
    ctx.lineTo(fh.sx + 46 * z, fh.sy - 42 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Door + Cozy glowing Windows at night!
    ctx.fillStyle = '#78350f';
    drawRoundRect(ctx, fh.sx - 10 * z, fh.sy - 26 * z, 20 * z, 32 * z, 4 * z);
    ctx.fill();
    ctx.fillStyle = nightFactor > 0.15 ? '#fde047' : '#bae6fd';
    drawRoundRect(ctx, fh.sx - 30 * z, fh.sy - 32 * z, 14 * z, 14 * z, 3 * z);
    ctx.fill();
    drawRoundRect(ctx, fh.sx + 16 * z, fh.sy - 32 * z, 14 * z, 14 * z, 3 * z);
    ctx.fill();
  }

  // Daily Order Board
  {
    const ob = worldToScreen(FARM_LANDMARKS.orderBoard.gx, FARM_LANDMARKS.orderBoard.gy, cam, cw, ch);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ob.sx - 16 * z, ob.sy - 26 * z, 5 * z, 28 * z);
    ctx.fillRect(ob.sx + 11 * z, ob.sy - 26 * z, 5 * z, 28 * z);
    ctx.fillStyle = '#b45309';
    drawRoundRect(ctx, ob.sx - 22 * z, ob.sy - 40 * z, 44 * z, 24 * z, 5 * z);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(ob.sx - 17 * z, ob.sy - 36 * z, 10 * z, 14 * z);
    ctx.fillRect(ob.sx - 4 * z, ob.sy - 36 * z, 10 * z, 14 * z);
    ctx.fillRect(ob.sx + 9 * z, ob.sy - 36 * z, 10 * z, 14 * z);
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold ${Math.round(9 * z)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('📋 Đơn Hàng', ob.sx, ob.sy + 12 * z);
  }

  // Water Trough & Well
  {
    const wt = worldToScreen(FARM_LANDMARKS.waterTrough.gx, FARM_LANDMARKS.waterTrough.gy, cam, cw, ch);
    ctx.fillStyle = '#64748b';
    drawRoundRect(ctx, wt.sx - 20 * z, wt.sy - 14 * z, 40 * z, 20 * z, 6 * z);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    drawRoundRect(ctx, wt.sx - 16 * z, wt.sy - 11 * z, 32 * z, 12 * z, 4 * z);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold ${Math.round(9 * z)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('💧 Máng Nước', wt.sx, wt.sy + 16 * z);
  }

  // Radio Prop
  {
    const rd = worldToScreen(FARM_LANDMARKS.radio.gx, FARM_LANDMARKS.radio.gy, cam, cw, ch);
    ctx.fillStyle = '#78350f';
    drawRoundRect(ctx, rd.sx - 12 * z, rd.sy - 16 * z, 24 * z, 18 * z, 4 * z);
    ctx.fill();
    ctx.fillStyle = input.radioOn ? '#34d399' : '#475569';
    ctx.beginPath();
    ctx.arc(rd.sx - 4 * z, rd.sy - 7 * z, 4 * z, 0, Math.PI * 2);
    ctx.fill();
    if (input.radioOn) {
      const noteY = Math.sin(nowMs * 0.008) * 4 * z;
      ctx.font = `${Math.round(12 * z)}px sans-serif`;
      ctx.fillText('🎵', rd.sx + 6 * z, rd.sy - 24 * z + noteY);
    }
  }

  // 5.5) Click/Tap-to-Move ground target ring
  if (input.moveTarget) {
    const mt = worldToScreen(input.moveTarget.x, input.moveTarget.y, cam, cw, ch);
    const pulse = 1 + Math.sin(nowMs * 0.01) * 0.16;
    ctx.save();
    ctx.strokeStyle = 'rgba(16,185,129,0.9)';
    ctx.lineWidth = 2.4 * z;
    ctx.beginPath();
    ctx.ellipse(mt.sx, mt.sy, 14 * z * pulse, 8 * z * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(52,211,153,0.35)';
    ctx.beginPath();
    ctx.ellipse(mt.sx, mt.sy, 6 * z, 3.5 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6) Y-sorted 3 Shop NPC Stands + Decorations + Land Animals + Player/Pet
  type DrawItem = {sortY: number; fn: () => void};
  const drawQueue: DrawItem[] = [];

  const lm = getFarmLandmarks(gridSize);
  const npcStalls: Array<{
    pos: {gx: number; gy: number};
    role: 'seeds' | 'feeds' | 'sell';
    awning: string;
    awningStripe: string;
    title: string;
  }> = [
    {
      pos: lm.npcSeeds,
      role: 'seeds',
      awning: '#10b981',
      awningStripe: '#d1fae5',
      title: 'Cô Lan · Hạt & Giống',
    },
    {
      pos: lm.npcFeeds,
      role: 'feeds',
      awning: '#f59e0b',
      awningStripe: '#fef3c7',
      title: 'Chú Tám · Đồ Ăn',
    },
    {
      pos: lm.npcSell,
      role: 'sell',
      awning: '#ec4899',
      awningStripe: '#fce7f3',
      title: 'Bà Bảy · Thu Mua',
    },
  ];

  for (const n of npcStalls) {
    drawQueue.push({
      sortY: n.pos.gy,
      fn: () => {
        const p = worldToScreen(n.pos.gx, n.pos.gy, cam, cw, ch);
        const bob = Math.sin(nowMs * 0.004 + n.pos.gx) * 1.6 * z;

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy + 6 * z, 28 * z, 10 * z, 0, 0, Math.PI * 2);
        ctx.fill();

        // Back stall wooden posts
        ctx.fillStyle = '#78350f';
        ctx.fillRect(p.sx - 23 * z, p.sy - 46 * z, 4.5 * z, 44 * z);
        ctx.fillRect(p.sx + 18.5 * z, p.sy - 46 * z, 4.5 * z, 44 * z);

        // Canvas-drawn NPC Character behind counter!
        ctx.save();
        ctx.translate(p.sx, p.sy - 14 * z + bob);

        // Body / Shirt
        ctx.fillStyle =
          n.role === 'seeds' ? '#fef3c7' : n.role === 'feeds' ? '#fed7aa' : '#fce7f3';
        drawRoundRect(ctx, -9 * z, -12 * z, 18 * z, 15 * z, 5 * z);
        ctx.fill();

        // Apron / Overalls
        ctx.fillStyle =
          n.role === 'seeds' ? '#059669' : n.role === 'feeds' ? '#b45309' : '#db2777';
        drawRoundRect(ctx, -7 * z, -8 * z, 14 * z, 11 * z, 3 * z);
        ctx.fill();

        // Arms & gentle waving hand
        const wave = Math.sin(nowMs * 0.005 + n.pos.gx) * 2.2 * z;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 3.6 * z;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8 * z, -9 * z);
        ctx.lineTo(-13 * z, -4 * z + wave);
        ctx.moveTo(8 * z, -9 * z);
        ctx.lineTo(13 * z, -5 * z);
        ctx.stroke();

        // Back hair (for Cô Lan & Bà Bảy)
        if (n.role === 'seeds') {
          ctx.fillStyle = '#5c3419';
          ctx.beginPath();
          ctx.arc(-8 * z, -20 * z, 5 * z, 0, Math.PI * 2);
          ctx.arc(8 * z, -20 * z, 5 * z, 0, Math.PI * 2);
          ctx.fill();
        } else if (n.role === 'sell') {
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.arc(0, -31 * z, 5.5 * z, 0, Math.PI * 2);
          ctx.fill();
        }

        // Head
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, -21 * z, 9.5 * z, 0, Math.PI * 2);
        ctx.fill();

        // Bangs / Hair top
        ctx.fillStyle =
          n.role === 'seeds' ? '#5c3419' : n.role === 'feeds' ? '#334155' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(0, -23 * z, 9.5 * z, Math.PI, Math.PI * 2);
        ctx.fill();

        // Hats / Headwear
        if (n.role === 'seeds') {
          // Straw sunhat + green ribbon
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.ellipse(0, -27 * z, 14.5 * z, 4.5 * z, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#eab308';
          drawRoundRect(ctx, -7.5 * z, -33 * z, 15 * z, 6.5 * z, 3 * z);
          ctx.fill();
          ctx.fillStyle = '#10b981';
          ctx.fillRect(-7.5 * z, -28 * z, 15 * z, 2 * z);
        } else if (n.role === 'feeds') {
          // Farmer cap
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.arc(0, -24 * z, 9.8 * z, Math.PI, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#92400e';
          ctx.fillRect(-2 * z, -26 * z, 13 * z, 3 * z);
        } else {
          // Hairpin flower accessory
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(6.5 * z, -27 * z, 3 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(6.5 * z, -27 * z, 1.2 * z, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rosy cheeks + Eyes + Warm Smile
        ctx.fillStyle = 'rgba(251,113,133,0.48)';
        ctx.beginPath();
        ctx.arc(-5 * z, -18.5 * z, 2.2 * z, 0, Math.PI * 2);
        ctx.arc(5 * z, -18.5 * z, 2.2 * z, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-3.2 * z, -20.8 * z, 1.35 * z, 0, Math.PI * 2);
        ctx.arc(3.2 * z, -20.8 * z, 1.35 * z, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = 1.4 * z;
        ctx.beginPath();
        ctx.arc(0, -18 * z, 2.8 * z, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        ctx.restore();

        // Front Wooden Stall Counter
        ctx.fillStyle = '#92400e';
        drawRoundRect(ctx, p.sx - 23 * z, p.sy - 14 * z, 46 * z, 17 * z, 4 * z);
        ctx.fill();
        ctx.fillStyle = '#b45309';
        drawRoundRect(ctx, p.sx - 25 * z, p.sy - 16 * z, 50 * z, 5 * z, 2.5 * z);
        ctx.fill();

        // Canvas Props on Counter!
        if (n.role === 'seeds') {
          // Terracotta pot + green sprout
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(p.sx + 7 * z, p.sy - 21 * z, 9 * z, 6 * z);
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(p.sx + 9 * z, p.sy - 23 * z, 3.2 * z, 0, Math.PI * 2);
          ctx.arc(p.sx + 14 * z, p.sy - 23 * z, 3.2 * z, 0, Math.PI * 2);
          ctx.fill();
        } else if (n.role === 'feeds') {
          // Golden wheat / feed sack on counter
          ctx.fillStyle = '#fde68a';
          drawRoundRect(ctx, p.sx + 6 * z, p.sy - 23 * z, 12 * z, 8 * z, 3 * z);
          ctx.fill();
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 1.4 * z;
          ctx.stroke();
        } else {
          // Harvest basket + shiny gold coin
          ctx.fillStyle = '#d97706';
          drawRoundRect(ctx, p.sx + 5 * z, p.sy - 22 * z, 13 * z, 7 * z, 3 * z);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(p.sx + 9 * z, p.sy - 23 * z, 2.6 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(p.sx + 14 * z, p.sy - 23 * z, 2.8 * z, 0, Math.PI * 2);
          ctx.fill();
        }

        // Striped Awning Canopy Roof
        ctx.fillStyle = n.awning;
        drawRoundRect(ctx, p.sx - 27 * z, p.sy - 55 * z, 54 * z, 14 * z, 5 * z);
        ctx.fill();
        ctx.fillStyle = n.awningStripe;
        for (let s = -18; s <= 14; s += 14) {
          ctx.fillRect(p.sx + s * z, p.sy - 55 * z, 6 * z, 14 * z);
        }
        ctx.strokeStyle = 'rgba(15,23,42,0.35)';
        ctx.lineWidth = 1.5 * z;
        drawRoundRect(ctx, p.sx - 27 * z, p.sy - 55 * z, 54 * z, 14 * z, 5 * z);
        ctx.stroke();

        // Nameplate
        ctx.fillStyle = 'rgba(15,23,42,0.84)';
        drawRoundRect(ctx, p.sx - 50 * z, p.sy + 8 * z, 100 * z, 16 * z, 8 * z);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(9 * z)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.title, p.sx, p.sy + 16 * z);
      },
    });
  }

  for (const dec of input.decorations) {
    drawQueue.push({
      sortY: dec.gy + 0.65,
      fn: () => drawDecoration(ctx, dec, cam, cw, ch, nightFactor, 1),
    });
  }
  for (const an of input.animals) {
    drawQueue.push({
      sortY: an.y,
      fn: () => drawLandAnimal(ctx, an, cam, cw, ch, nowMs),
    });
  }
  drawQueue.push({
    sortY: input.player.y,
    fn: () => drawPlayerAndPet(ctx, input, cam, cw, ch),
  });

  drawQueue.sort((a, b) => a.sortY - b.sortY);
  for (const item of drawQueue) item.fn();

  // 7) Build / Decorate Preview Ghost (Green/Red)
  if (input.buildPreview?.active) {
    const bp = input.buildPreview;
    const p = worldToScreen(bp.gx, bp.gy, cam, cw, ch);
    drawRoundRect(ctx, p.sx + 2 * z, p.sy + 2 * z, tw - 4 * z, th - 4 * z, 8 * z);
    ctx.fillStyle = bp.valid ? 'rgba(34,197,94,0.34)' : 'rgba(239,68,68,0.38)';
    ctx.fill();
    ctx.strokeStyle = bp.valid ? '#16a34a' : '#dc2626';
    ctx.lineWidth = 2.5 * z;
    ctx.stroke();
    drawDecoration(
      ctx,
      {id: 'preview', kind: bp.kind, variant: bp.variant, gx: bp.gx, gy: bp.gy, rotation: bp.rotation},
      cam,
      cw,
      ch,
      nightFactor,
      0.65,
    );
  }

  // 8) Weather & Gameplay Particles
  for (const pt of input.particles) {
    const p = worldToScreen(pt.x, pt.y, cam, cw, ch);
    const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.kind === 'rain') {
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - pt.z * z);
      ctx.lineTo(p.sx - 4 * z, p.sy - pt.z * z + 14 * z);
      ctx.stroke();
    } else if (pt.kind === 'heart') {
      const hx = p.sx;
      const hy = p.sy - pt.z * z;
      const hr = 4.5 * z;
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(hx - hr * 0.5, hy, hr * 0.6, 0, Math.PI * 2);
      ctx.arc(hx + hr * 0.5, hy, hr * 0.6, 0, Math.PI * 2);
      ctx.moveTo(hx - hr * 1.05, hy + hr * 0.2);
      ctx.lineTo(hx, hy + hr * 1.35);
      ctx.lineTo(hx + hr * 1.05, hy + hr * 0.2);
      ctx.fill();
    } else if (pt.kind === 'sparkle') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy - pt.z * z, pt.size * z, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy - pt.z * z, pt.size * z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Rain full-screen atmospheric streaks
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(186,230,253,0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 65; i++) {
      const rx = ((i * 97 + nowMs * 0.25) % (cw + 40)) - 20;
      const ry = ((i * 61 + nowMs * 0.72) % (ch + 40)) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 18);
    }
    ctx.stroke();
  }

  // 9) Sunset / Night Atmospheric Overlay + Warm Glowing Lights
  if (sunsetFactor > 0.02) {
    ctx.fillStyle = `rgba(249,115,22,${(sunsetFactor * 0.22).toFixed(3)})`;
    ctx.fillRect(0, 0, cw, ch);
  }
  if (nightFactor > 0.02) {
    ctx.fillStyle = `rgba(15,23,42,${(nightFactor * 0.56).toFixed(3)})`;
    ctx.fillRect(0, 0, cw, ch);

    // Warm golden glow halos around Power Poles, Lamp Posts, and Farmhouse windows!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const dec of input.decorations) {
      if (dec.kind === 'power_pole' || dec.kind === 'lamp_post') {
        const lp = worldToScreen(dec.gx + 0.5, dec.gy + 0.65, cam, cw, ch);
        const ly = dec.kind === 'power_pole' ? lp.sy - 42 * z : lp.sy - 46 * z;
        const rad = 68 * z;
        const g = ctx.createRadialGradient(lp.sx, ly, 4 * z, lp.sx, ly, rad);
        g.addColorStop(0, `rgba(253,224,71,${0.55 * nightFactor})`);
        g.addColorStop(0.5, `rgba(251,146,60,${0.22 * nightFactor})`);
        g.addColorStop(1, 'rgba(251,146,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lp.sx, ly, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const fh = worldToScreen(FARM_LANDMARKS.farmhouse.gx, FARM_LANDMARKS.farmhouse.gy, cam, cw, ch);
    const fg = ctx.createRadialGradient(fh.sx, fh.sy - 24 * z, 6 * z, fh.sx, fh.sy - 24 * z, 82 * z);
    fg.addColorStop(0, `rgba(253,224,71,${0.48 * nightFactor})`);
    fg.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(fh.sx, fh.sy - 24 * z, 82 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Twinkling fireflies at night
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 12; i++) {
      const fx = ((Math.sin(nowMs * 0.0005 + i * 2.1) * 0.4 + 0.5) * cw);
      const fy = ((Math.cos(nowMs * 0.0004 + i * 1.7) * 0.4 + 0.5) * ch);
      ctx.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(nowMs * 0.004 + i))) * nightFactor;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 10) Floating Coin / XP / Action Popups
  for (const pop of input.popups) {
    const p = worldToScreen(pop.x, pop.y, cam, cw, ch);
    ctx.save();
    ctx.globalAlpha = Math.min(1, pop.life);
    ctx.font = `900 ${Math.round(13 * Math.max(0.85, z))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(15,23,42,0.85)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(pop.text, p.sx, p.sy - (1.2 - pop.life) * 28 * z);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, p.sx, p.sy - (1.2 - pop.life) * 28 * z);
    ctx.restore();
  }
}
