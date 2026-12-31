import type {ArenaMapId} from '../types/hub.ts';

export interface TrackHazardSpec {
  u: number;
  lateral: number; // fraction of halfWidth, e.g. -0.45 .. +0.45
  radius: number;
  kind: 'lava' | 'mud';
}

export interface TrackObstacleSpec {
  id?: number;
  u: number;
  kind: 'sweeper' | 'bumper' | 'spinner';
  lateralBase: number; // fraction of halfRoad (-0.5..0.5)
  amplitude: number; // fraction of halfRoad for sweeper motion
  speed: number; // rad/s
  phase: number;
  radius: number;
}

export interface TrackItemBoxRing {
  u: number;
  offsets: number[]; // fraction of halfWidth, e.g. [-0.55, -0.18, 0.18, 0.55]
}

export interface TrackSample {
  s: number; // arc distance 0..totalLength
  u: number; // 0..1
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  nx: number; // right-hand horizontal normal (-tz_horiz, 0, tx_horiz)
  nz: number;
}

export interface BlockyTrackConfig {
  id: ArenaMapId;
  name: string;
  subtitle: string;
  effectBadge: string;
  totalLaps: number;
  roadWidth: number;
  barrierWidth: number; // matches physical visible guardrail distance
  grip: number; // 1.0 normal, ~0.58 ice
  nightFog: boolean;
  xpMult: number;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  groundColor: string;
  groundAccent: string;
  roadColor: string;
  roadEdgeColor: string;
  curbA: string;
  curbB: string;
  propTheme: 'pine' | 'volcano' | 'ice' | 'neon' | 'sakura' | 'swamp';
  controlPoints: Array<[number, number, number]>;
  boostPadUs: number[];
  hazards: TrackHazardSpec[];
  obstacles: TrackObstacleSpec[];
  itemBoxRings: TrackItemBoxRing[];
}

export interface CompiledTrackObstacle {
  id: number;
  u: number;
  kind: 'sweeper' | 'bumper' | 'spinner';
  baseX: number;
  baseY: number;
  baseZ: number;
  nx: number;
  nz: number;
  tx: number;
  tz: number;
  lateralBasePx: number;
  amplitudePx: number;
  speed: number;
  phase: number;
  radius: number;
}

export interface CompiledTrack {
  config: BlockyTrackConfig;
  totalLength: number;
  samples: TrackSample[];
  itemBoxes: Array<{id: number; x: number; y: number; z: number; u: number}>;
  boostPads: Array<{id: number; x: number; y: number; z: number; tx: number; tz: number; angle: number; u: number}>;
  hazardZones: Array<{x: number; y: number; z: number; radius: number; kind: 'lava' | 'mud'}>;
  obstacles: CompiledTrackObstacle[];
}

export const BLOCKY_RACE_TRACKS: Record<ArenaMapId, BlockyTrackConfig> = {
  classic: {
    id: 'classic',
    name: 'Vịnh Mây Ngàn',
    subtitle: 'Đường đua ven biển uốn lượn gấp khúc chữ S, có chướng ngại vật con lắc & khán đài lớn',
    effectBadge: '🏁 Kỹ thuật',
    totalLaps: 3,
    roadWidth: 24,
    barrierWidth: 28,
    grip: 1.0,
    nightFog: false,
    xpMult: 1.0,
    skyTop: '#1D4ED8',
    skyBottom: '#FDE68A',
    fogColor: '#DCEBFA',
    fogNear: 155,
    fogFar: 560,
    groundColor: '#3B8A49',
    groundAccent: '#2C6C38',
    roadColor: '#343A46',
    roadEdgeColor: '#F8FAFC',
    curbA: '#DC2626',
    curbB: '#FFFFFF',
    propTheme: 'pine',
    controlPoints: [
      [0, 0, 0],
      [92, 0.5, -10],
      [172, 4.0, 26],
      [196, 6.5, 98],
      [130, 3.0, 128],
      [148, 5.0, 196],
      [68, 2.0, 214],
      [8, 0.5, 148],
      [-56, 3.5, 206],
      [-148, 6.5, 184],
      [-190, 4.0, 110],
      [-126, 2.0, 74],
      [-164, 1.0, 14],
      [-86, 0, -14],
    ],
    boostPadUs: [0.09, 0.30, 0.56, 0.84],
    hazards: [],
    obstacles: [
      {u: 0.22, kind: 'sweeper', lateralBase: 0, amplitude: 0.62, speed: 1.45, phase: 0, radius: 2.3},
      {u: 0.45, kind: 'bumper', lateralBase: -0.34, amplitude: 0, speed: 0, phase: 0, radius: 2.4},
      {u: 0.47, kind: 'bumper', lateralBase: 0.34, amplitude: 0, speed: 0, phase: 0, radius: 2.4},
      {u: 0.71, kind: 'spinner', lateralBase: 0, amplitude: 0.48, speed: 1.85, phase: 1.4, radius: 2.2},
    ],
    itemBoxRings: [
      {u: 0.06, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.28, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.54, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.79, offsets: [-0.52, -0.17, 0.17, 0.52]},
    ],
  },
  volcano: {
    id: 'volcano',
    name: 'Hẻm Núi Hỏa Long',
    subtitle: 'Khúc cua tử thần trên miệng núi lửa, bẫy dung nham rực cháy & trụ đá quay liên hoàn',
    effectBadge: '🔥 Dung nham & Bẫy',
    totalLaps: 3,
    roadWidth: 24,
    barrierWidth: 28,
    grip: 0.94,
    nightFog: false,
    xpMult: 1.15,
    skyTop: '#3B0808',
    skyBottom: '#F97316',
    fogColor: '#6B2212',
    fogNear: 120,
    fogFar: 460,
    groundColor: '#36201A',
    groundAccent: '#1F120F',
    roadColor: '#272322',
    roadEdgeColor: '#FB923C',
    curbA: '#EA580C',
    curbB: '#18181B',
    propTheme: 'volcano',
    controlPoints: [
      [0, 0, 0],
      [96, 3.0, -14],
      [182, 9.0, 28],
      [188, 7.5, 118],
      [108, 3.0, 122],
      [134, 8.0, 200],
      [48, 10.0, 212],
      [-2, 3.5, 134],
      [-62, 7.5, 198],
      [-156, 9.5, 174],
      [-192, 4.5, 88],
      [-118, 1.5, 58],
      [-152, 0.5, -2],
      [-74, 0, -12],
    ],
    boostPadUs: [0.12, 0.42, 0.72],
    hazards: [
      {u: 0.21, lateral: -0.35, radius: 4.1, kind: 'lava'},
      {u: 0.36, lateral: 0.32, radius: 4.0, kind: 'lava'},
      {u: 0.52, lateral: 0.35, radius: 4.3, kind: 'lava'},
      {u: 0.69, lateral: -0.25, radius: 4.2, kind: 'lava'},
      {u: 0.88, lateral: 0.36, radius: 4.0, kind: 'lava'},
    ],
    obstacles: [
      {u: 0.27, kind: 'sweeper', lateralBase: 0, amplitude: 0.65, speed: 1.75, phase: 0.2, radius: 2.35},
      {u: 0.58, kind: 'spinner', lateralBase: 0, amplitude: 0.58, speed: 2.1, phase: 1.1, radius: 2.3},
      {u: 0.77, kind: 'sweeper', lateralBase: 0, amplitude: 0.62, speed: 1.9, phase: 2.4, radius: 2.35},
    ],
    itemBoxRings: [
      {u: 0.08, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.32, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.56, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.82, offsets: [-0.52, -0.17, 0.17, 0.52]},
    ],
  },
  ice: {
    id: 'ice',
    name: 'Đèo Bạch Tuyết',
    subtitle: 'Đường băng trơn gắt, cua kẹp tóc zíc zắc với trụ băng di chuyển đầy thử thách',
    effectBadge: '❄️ Trượt băng',
    totalLaps: 3,
    roadWidth: 25,
    barrierWidth: 29,
    grip: 0.58,
    nightFog: false,
    xpMult: 1.1,
    skyTop: '#0369A1',
    skyBottom: '#E0F2FE',
    fogColor: '#C9E6FA',
    fogNear: 145,
    fogFar: 520,
    groundColor: '#E2EEF8',
    groundAccent: '#BCD4E8',
    roadColor: '#75C9F4',
    roadEdgeColor: '#FFFFFF',
    curbA: '#0284C7',
    curbB: '#F8FAFC',
    propTheme: 'ice',
    controlPoints: [
      [0, 0, 0],
      [98, 0.5, -4],
      [184, 3.0, 48],
      [164, 6.0, 128],
      [100, 3.5, 118],
      [112, 6.5, 198],
      [26, 2.0, 210],
      [-26, 1.0, 144],
      [-92, 5.0, 198],
      [-178, 6.0, 146],
      [-186, 2.5, 62],
      [-122, 1.5, 42],
      [-138, 0.5, -14],
      [-68, 0, -10],
    ],
    boostPadUs: [0.13, 0.40, 0.67, 0.89],
    hazards: [],
    obstacles: [
      {u: 0.24, kind: 'bumper', lateralBase: 0, amplitude: 0, speed: 0, phase: 0, radius: 2.5},
      {u: 0.48, kind: 'sweeper', lateralBase: 0, amplitude: 0.60, speed: 1.4, phase: 0.5, radius: 2.3},
      {u: 0.74, kind: 'spinner', lateralBase: 0, amplitude: 0.52, speed: 1.75, phase: 2.1, radius: 2.25},
    ],
    itemBoxRings: [
      {u: 0.07, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.29, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.55, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.80, offsets: [-0.52, -0.17, 0.17, 0.52]},
    ],
  },
  neon: {
    id: 'neon',
    name: 'Phố Đêm Quang Tử',
    subtitle: 'Đại lộ tương lai ban đêm rực đèn sân vận động, chicane gắt & rào chắn năng lượng quét ngang',
    effectBadge: '🌑 Đêm tốc độ',
    totalLaps: 3,
    roadWidth: 24,
    barrierWidth: 28,
    grip: 1.02,
    nightFog: true,
    xpMult: 1.2,
    skyTop: '#020617',
    skyBottom: '#2E1065',
    fogColor: '#0F172A',
    fogNear: 90,
    fogFar: 340,
    groundColor: '#0A1020',
    groundAccent: '#1E1B4B',
    roadColor: '#1E293B',
    roadEdgeColor: '#22D3EE',
    curbA: '#E879F9',
    curbB: '#06B6D4',
    propTheme: 'neon',
    controlPoints: [
      [0, 0, 0],
      [108, 1.0, -8],
      [194, 5.5, 42],
      [162, 8.0, 128],
      [88, 3.0, 110],
      [96, 6.0, 194],
      [14, 7.0, 198],
      [-28, 2.0, 118],
      [-86, 6.5, 190],
      [-172, 4.5, 168],
      [-192, 1.5, 80],
      [-126, 2.5, 48],
      [-156, 0.5, -14],
      [-80, 0, -6],
    ],
    boostPadUs: [0.09, 0.28, 0.50, 0.76, 0.90],
    hazards: [],
    obstacles: [
      {u: 0.19, kind: 'sweeper', lateralBase: 0, amplitude: 0.64, speed: 1.95, phase: 0, radius: 2.3},
      {u: 0.39, kind: 'spinner', lateralBase: 0, amplitude: 0.56, speed: 2.25, phase: 0.9, radius: 2.3},
      {u: 0.62, kind: 'sweeper', lateralBase: 0, amplitude: 0.66, speed: 2.0, phase: 1.9, radius: 2.3},
      {u: 0.83, kind: 'bumper', lateralBase: -0.32, amplitude: 0, speed: 0, phase: 0, radius: 2.4},
      {u: 0.85, kind: 'bumper', lateralBase: 0.32, amplitude: 0, speed: 0, phase: 0, radius: 2.4},
    ],
    itemBoxRings: [
      {u: 0.06, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.34, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.59, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.80, offsets: [-0.52, -0.17, 0.17, 0.52]},
    ],
  },
  sakura: {
    id: 'sakura',
    name: 'Thung Lũng Hoa Mơ',
    subtitle: 'Đường đèo uốn lượn như dải lụa giữa rừng hoa hồng phấn & cổng đèn lồng thử thách',
    effectBadge: '🌸 Cua lụa',
    totalLaps: 3,
    roadWidth: 24,
    barrierWidth: 28,
    grip: 0.98,
    nightFog: false,
    xpMult: 0.95,
    skyTop: '#EC4899',
    skyBottom: '#FCE7F3',
    fogColor: '#FAD4E8',
    fogNear: 150,
    fogFar: 520,
    groundColor: '#6EB161',
    groundAccent: '#F9A8D4',
    roadColor: '#484152',
    roadEdgeColor: '#FDF2F8',
    curbA: '#EC4899',
    curbB: '#FFFFFF',
    propTheme: 'sakura',
    controlPoints: [
      [0, 0, 0],
      [94, 2.0, 14],
      [176, 6.0, 56],
      [168, 4.0, 142],
      [96, 1.5, 134],
      [104, 5.5, 206],
      [20, 2.0, 204],
      [-28, 5.0, 128],
      [-94, 7.0, 194],
      [-174, 4.0, 140],
      [-176, 1.5, 58],
      [-114, 1.0, 42],
      [-128, 0.5, -18],
      [-64, 0, -10],
    ],
    boostPadUs: [0.11, 0.34, 0.57, 0.82],
    hazards: [],
    obstacles: [
      {u: 0.23, kind: 'sweeper', lateralBase: 0, amplitude: 0.56, speed: 1.5, phase: 0.4, radius: 2.25},
      {u: 0.49, kind: 'bumper', lateralBase: -0.30, amplitude: 0, speed: 0, phase: 0, radius: 2.3},
      {u: 0.51, kind: 'bumper', lateralBase: 0.30, amplitude: 0, speed: 0, phase: 0, radius: 2.3},
      {u: 0.72, kind: 'spinner', lateralBase: 0, amplitude: 0.50, speed: 1.7, phase: 1.8, radius: 2.2},
    ],
    itemBoxRings: [
      {u: 0.08, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.28, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.53, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.76, offsets: [-0.52, -0.17, 0.17, 0.52]},
    ],
  },
  swamp: {
    id: 'swamp',
    name: 'Đầm Lục Sương',
    subtitle: 'Địa hình đầm lầy quanh co, nhiều vũng bùn xanh làm chậm xe & chốt gỗ chắn ngang',
    effectBadge: '☠️ Bùn độc & Bẫy',
    totalLaps: 3,
    roadWidth: 24,
    barrierWidth: 28,
    grip: 0.91,
    nightFog: false,
    xpMult: 1.15,
    skyTop: '#14532D',
    skyBottom: '#BEF264',
    fogColor: '#365314',
    fogNear: 120,
    fogFar: 440,
    groundColor: '#3B5928',
    groundAccent: '#253B18',
    roadColor: '#3E3A37',
    roadEdgeColor: '#BEF264',
    curbA: '#84CC16',
    curbB: '#1C1917',
    propTheme: 'swamp',
    controlPoints: [
      [0, 0, 0],
      [92, 0.5, -16],
      [176, 2.5, 28],
      [182, 4.0, 122],
      [112, 1.5, 118],
      [126, 3.0, 198],
      [38, 1.0, 206],
      [-18, 1.0, 128],
      [-80, 3.5, 194],
      [-168, 4.5, 160],
      [-186, 2.0, 72],
      [-118, 1.0, 48],
      [-146, 0.5, -12],
      [-72, 0, -10],
    ],
    boostPadUs: [0.14, 0.44, 0.75],
    hazards: [
      {u: 0.20, lateral: 0.34, radius: 4.3, kind: 'mud'},
      {u: 0.35, lateral: -0.32, radius: 4.2, kind: 'mud'},
      {u: 0.50, lateral: -0.34, radius: 4.4, kind: 'mud'},
      {u: 0.67, lateral: 0.30, radius: 4.2, kind: 'mud'},
      {u: 0.88, lateral: -0.32, radius: 4.3, kind: 'mud'},
    ],
    obstacles: [
      {u: 0.28, kind: 'sweeper', lateralBase: 0, amplitude: 0.62, speed: 1.65, phase: 0.8, radius: 2.3},
      {u: 0.57, kind: 'spinner', lateralBase: 0, amplitude: 0.55, speed: 1.9, phase: 1.2, radius: 2.3},
      {u: 0.79, kind: 'bumper', lateralBase: 0, amplitude: 0, speed: 0, phase: 0, radius: 2.5},
    ],
    itemBoxRings: [
      {u: 0.08, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.32, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.59, offsets: [-0.52, -0.17, 0.17, 0.52]},
      {u: 0.82, offsets: [-0.52, -0.17, 0.17, 0.52]},
    ],
  },
};

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function evalClosedSpline(pts: Array<[number, number, number]>, uRaw: number): [number, number, number] {
  const n = pts.length;
  const u = ((uRaw % 1) + 1) % 1;
  const scaled = u * n;
  const i = Math.floor(scaled) % n;
  const t = scaled - Math.floor(scaled);
  const p0 = pts[(i - 1 + n) % n];
  const p1 = pts[i];
  const p2 = pts[(i + 1) % n];
  const p3 = pts[(i + 2) % n];
  return [
    catmullRom(p0[0], p1[0], p2[0], p3[0], t),
    catmullRom(p0[1], p1[1], p2[1], p3[1], t),
    catmullRom(p0[2], p1[2], p2[2], p3[2], t),
  ];
}

const COMPILED_CACHE = new Map<ArenaMapId, CompiledTrack>();

export function getCompiledTrack(trackId: ArenaMapId): CompiledTrack {
  const existing = COMPILED_CACHE.get(trackId);
  if (existing) return existing;

  const cfg = BLOCKY_RACE_TRACKS[trackId] ?? BLOCKY_RACE_TRACKS.classic;
  const RAW_STEPS = 840;
  const rawPts: Array<[number, number, number]> = [];
  const cumLen: number[] = [0];
  let totalLength = 0;

  for (let i = 0; i <= RAW_STEPS; i++) {
    const pt = evalClosedSpline(cfg.controlPoints, i / RAW_STEPS);
    rawPts.push(pt);
    if (i > 0) {
      const prev = rawPts[i - 1];
      const dx = pt[0] - prev[0];
      const dy = pt[1] - prev[1];
      const dz = pt[2] - prev[2];
      totalLength += Math.hypot(dx, dy, dz);
      cumLen.push(totalLength);
    }
  }

  const LUT_COUNT = 420;
  const samples: TrackSample[] = [];
  let rawIdx = 0;

  for (let i = 0; i < LUT_COUNT; i++) {
    const targetS = (i / LUT_COUNT) * totalLength;
    while (rawIdx < RAW_STEPS - 1 && cumLen[rawIdx + 1] < targetS) {
      rawIdx++;
    }
    const segLen = Math.max(1e-6, cumLen[rawIdx + 1] - cumLen[rawIdx]);
    const frac = Math.max(0, Math.min(1, (targetS - cumLen[rawIdx]) / segLen));
    const a = rawPts[rawIdx];
    const b = rawPts[rawIdx + 1];
    samples.push({
      s: targetS,
      u: i / LUT_COUNT,
      x: a[0] + (b[0] - a[0]) * frac,
      y: a[1] + (b[1] - a[1]) * frac,
      z: a[2] + (b[2] - a[2]) * frac,
      tx: 1,
      ty: 0,
      tz: 0,
      nx: 0,
      nz: 1,
    });
  }

  for (let i = 0; i < LUT_COUNT; i++) {
    const prev = samples[(i - 1 + LUT_COUNT) % LUT_COUNT];
    const next = samples[(i + 1) % LUT_COUNT];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const dz = next.z - prev.z;
    const len3 = Math.max(1e-6, Math.hypot(dx, dy, dz));
    const len2 = Math.max(1e-6, Math.hypot(dx, dz));
    const htx = dx / len2;
    const htz = dz / len2;
    samples[i].tx = dx / len3;
    samples[i].ty = dy / len3;
    samples[i].tz = dz / len3;
    samples[i].nx = -htz;
    samples[i].nz = htx;
  }

  const compiled: CompiledTrack = {
    config: cfg,
    totalLength,
    samples,
    itemBoxes: [],
    boostPads: [],
    hazardZones: [],
    obstacles: [],
  };

  const halfRoad = cfg.roadWidth * 0.5;
  let boxId = 1;
  for (const ring of cfg.itemBoxRings) {
    const sp = sampleTrackByU(compiled, ring.u);
    for (const off of ring.offsets) {
      compiled.itemBoxes.push({
        id: boxId++,
        x: sp.x + sp.nx * (off * halfRoad),
        y: sp.y + 1.35,
        z: sp.z + sp.nz * (off * halfRoad),
        u: ring.u,
      });
    }
  }

  let padId = 1;
  for (const u of cfg.boostPadUs) {
    const sp = sampleTrackByU(compiled, u);
    compiled.boostPads.push({
      id: padId++,
      x: sp.x,
      y: sp.y + 0.08,
      z: sp.z,
      tx: sp.tx,
      tz: sp.tz,
      angle: Math.atan2(sp.tz, sp.tx),
      u,
    });
  }

  for (const hz of cfg.hazards) {
    const sp = sampleTrackByU(compiled, hz.u);
    compiled.hazardZones.push({
      x: sp.x + sp.nx * (hz.lateral * halfRoad),
      y: sp.y + 0.06,
      z: sp.z + sp.nz * (hz.lateral * halfRoad),
      radius: hz.radius,
      kind: hz.kind,
    });
  }

  let obsId = 1;
  for (const obs of cfg.obstacles) {
    const sp = sampleTrackByU(compiled, obs.u);
    compiled.obstacles.push({
      id: obsId++,
      u: obs.u,
      kind: obs.kind,
      baseX: sp.x,
      baseY: sp.y,
      baseZ: sp.z,
      nx: sp.nx,
      nz: sp.nz,
      tx: sp.tx,
      tz: sp.tz,
      lateralBasePx: obs.lateralBase * halfRoad,
      amplitudePx: obs.amplitude * halfRoad,
      speed: obs.speed,
      phase: obs.phase,
      radius: obs.radius,
    });
  }

  COMPILED_CACHE.set(trackId, compiled);
  return compiled;
}

export function getObstaclePositionAtTime(
  obs: CompiledTrackObstacle,
  elapsedSec: number,
): {x: number; y: number; z: number} {
  const lat =
    obs.kind === 'bumper'
      ? obs.lateralBasePx
      : obs.lateralBasePx + Math.sin(elapsedSec * obs.speed + obs.phase) * obs.amplitudePx;
  return {
    x: obs.baseX + obs.nx * lat,
    y: obs.baseY,
    z: obs.baseZ + obs.nz * lat,
  };
}

export function sampleTrackByU(track: CompiledTrack, uRaw: number): TrackSample {
  const n = track.samples.length;
  const u = ((uRaw % 1) + 1) % 1;
  const f = u * n;
  const i0 = Math.floor(f) % n;
  const i1 = (i0 + 1) % n;
  const t = f - Math.floor(f);
  const a = track.samples[i0];
  const b = track.samples[i1];
  const tx = a.tx + (b.tx - a.tx) * t;
  const ty = a.ty + (b.ty - a.ty) * t;
  const tz = a.tz + (b.tz - a.tz) * t;
  const hLen = Math.max(1e-6, Math.hypot(tx, tz));
  return {
    s: u * track.totalLength,
    u,
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    tx,
    ty,
    tz,
    nx: -tz / hLen,
    nz: tx / hLen,
  };
}

export function sampleTrackByS(track: CompiledTrack, s: number): TrackSample {
  return sampleTrackByU(track, s / Math.max(1, track.totalLength));
}

export function projectOntoTrack(
  track: CompiledTrack,
  x: number,
  z: number,
  hintU?: number,
): {u: number; s: number; lateral: number; sample: TrackSample} {
  const samples = track.samples;
  const n = samples.length;
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintU !== undefined) {
    const center = Math.floor((((hintU % 1) + 1) % 1) * n);
    const window = 32;
    for (let d = -window; d <= window; d++) {
      const idx = (center + d + n) % n;
      const sp = samples[idx];
      const dx = x - sp.x;
      const dz = z - sp.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
    if (bestDistSq > 45 * 45) {
      for (let i = 0; i < n; i++) {
        const sp = samples[i];
        const dx = x - sp.x;
        const dz = z - sp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      const sp = samples[i];
      const dx = x - sp.x;
      const dz = z - sp.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
  }

  const sp = samples[bestIdx];
  const dx = x - sp.x;
  const dz = z - sp.z;
  const hLen = Math.max(1e-6, Math.hypot(sp.tx, sp.tz));
  const htx = sp.tx / hLen;
  const htz = sp.tz / hLen;
  const along = dx * htx + dz * htz;
  const u = (((sp.s + along) / track.totalLength) % 1 + 1) % 1;
  const refined = sampleTrackByU(track, u);
  const rdx = x - refined.x;
  const rdz = z - refined.z;
  const lateral = rdx * refined.nx + rdz * refined.nz;
  return {
    u,
    s: u * track.totalLength,
    lateral,
    sample: refined,
  };
}
