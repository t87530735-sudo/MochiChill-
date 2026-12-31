import {getShopSkinById, resolveArenaMapId} from './src/data/shopItems.ts';
import {
  getCompiledTrack,
  getObstaclePositionAtTime,
  projectOntoTrack,
  sampleTrackByU,
  type CompiledTrack,
} from './src/data/blockyRaceTracks.ts';
import type {
  ArenaMapChoice,
  ArenaMapId,
  BlockyRaceItemKind,
  BlockyRaceKartState,
  BlockyRaceState,
  RoomSlot,
} from './src/types/hub.ts';

const PALETTES = [
  {color: '#EF4444', dark: '#991B1B', light: '#FCA5A5'},
  {color: '#0EA5E9', dark: '#075985', light: '#BAE6FD'},
  {color: '#10B981', dark: '#065F46', light: '#A7F3D0'},
  {color: '#F59E0B', dark: '#B45309', light: '#FDE68A'},
  {color: '#8B5CF6', dark: '#5B21B6', light: '#DDD6FE'},
  {color: '#EC4899', dark: '#9D174D', light: '#FBCFE8'},
  {color: '#14B8A6', dark: '#115E59', light: '#99F6E4'},
  {color: '#F97316', dark: '#9A3412', light: '#FED7AA'},
  {color: '#6366F1', dark: '#3730A3', light: '#C7D2FE'},
  {color: '#84CC16', dark: '#3F6212', light: '#D9F99D'},
];

export interface KartInputState {
  throttle: number; // -1..1
  steer: number; // -1..1
  drift: boolean;
}

export interface InternalBlockyRaceState {
  activeSlots: RoomSlot[];
  mapId: ArenaMapId;
  totalLaps: number;
  countdownSec: number;
  elapsedSec: number;
  remainingSec: number;
  graceFinishSec: number | null;
  boxCooldowns: Record<number, number>;
  nextEntityId: number;
  karts: Record<number, BlockyRaceKartState>;
  velocities: Record<number, {vx: number; vz: number}>;
  bumpCooldowns: Record<number, {wall: number; kart: number; hazard: number}>;
  inputs: Record<number, KartInputState>;
  adminSpeedMult?: Record<number, number>;
  botAI: Record<number, {laneBias: number; itemDelay: number; retargetIn: number}>;
  hazards: BlockyRaceState['hazards'];
  projectiles: Array<BlockyRaceState['projectiles'][number] & {ttl: number}>;
  lastEvent: string;
}

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function rollItemForRank(rank: number, totalRacers: number): BlockyRaceItemKind {
  const ratio = totalRacers <= 1 ? 0.5 : (rank - 1) / (totalRacers - 1);
  const r = Math.random();
  if (ratio <= 0.25) {
    // Leader pack: defensive banana/shield/mushroom
    if (r < 0.36) return 'banana';
    if (r < 0.66) return 'shield';
    if (r < 0.90) return 'mushroom';
    return 'shell';
  }
  if (ratio <= 0.65) {
    // Mid pack: shells, mushrooms, bananas, shield
    if (r < 0.32) return 'shell';
    if (r < 0.62) return 'mushroom';
    if (r < 0.80) return 'banana';
    if (r < 0.94) return 'shield';
    return 'lightning';
  }
  // Trailing pack: strong comeback items
  if (r < 0.34) return 'mushroom';
  if (r < 0.64) return 'shell';
  if (r < 0.84) return 'lightning';
  return 'shield';
}

export function createInitialBlockyRace(
  activeSlots: RoomSlot[],
  getNickname: (slot: RoomSlot) => string,
  options?: {
    mapChoice?: ArenaMapChoice;
    getCosmetics?: (slot: RoomSlot) => {skinId?: string; effectId?: string};
  },
): InternalBlockyRaceState {
  const mapId = resolveArenaMapId(options?.mapChoice);
  const track = getCompiledTrack(mapId);

  const karts: Record<number, BlockyRaceKartState> = {};
  const velocities: Record<number, {vx: number; vz: number}> = {};
  const inputs: Record<number, KartInputState> = {};
  const botAI: Record<number, {laneBias: number; itemDelay: number; retargetIn: number}> = {};

  // Shuffle grid order gently per match
  const shuffled = [...activeSlots].sort(() => Math.random() - 0.5);

  shuffled.forEach((slot, gridIdx) => {
    const row = Math.floor(gridIdx / 2);
    const col = gridIdx % 2 === 0 ? -1 : 1;
    const startU = (1 - (0.008 + row * 0.011) + 1) % 1;
    const sp = sampleTrackByU(track, startU);
    const latOffset = col * 3.8;
    const x = sp.x + sp.nx * latOffset;
    const z = sp.z + sp.nz * latOffset;
    const angle = Math.atan2(sp.tz, sp.tx);

    const base = PALETTES[slot % PALETTES.length];
    const cos = options?.getCosmetics?.(slot);
    const skin = getShopSkinById(cos?.skinId);

    karts[slot] = {
      slot,
      nickname: getNickname(slot),
      color: skin?.color ?? base.color,
      dark: skin?.dark ?? base.dark,
      light: skin?.light ?? base.light,
      skinId: cos?.skinId,
      effectId: cos?.effectId,
      x,
      y: sp.y,
      z,
      angle,
      speed: 0,
      steer: 0,
      drifting: false,
      driftDir: 0,
      driftCharge: 0,
      lap: 1,
      u: startU,
      progress: startU - 1, // behind finish line initially (-0.008..-0.05)
      rank: gridIdx + 1,
      finished: false,
      finishTimeSec: null,
      item: null,
      boostSec: 0,
      spinSec: 0,
      shieldSec: 0,
      tinySec: 0,
      burnSec: 0,
      mudSlowSec: 0,
      bumpSeq: 0,
      slipping: false,
    };
    velocities[slot] = {vx: 0, vz: 0};
    inputs[slot] = {throttle: 0, steer: 0, drift: false};
    botAI[slot] = {
      laneBias: (Math.random() - 0.5) * 6.5,
      itemDelay: 0.6 + Math.random() * 1.4,
      retargetIn: 1.5 + Math.random() * 2,
    };
  });

  return {
    activeSlots: [...activeSlots],
    mapId,
    totalLaps: track.config.totalLaps,
    countdownSec: 3.0,
    elapsedSec: 0,
    remainingSec: 180,
    graceFinishSec: null,
    boxCooldowns: {},
    nextEntityId: 1,
    karts,
    velocities,
    bumpCooldowns: {},
    inputs,
    botAI,
    hazards: [],
    projectiles: [],
    lastEvent: `Đường đua ${track.config.name} (${track.config.effectBadge}) — Chuẩn bị xuất phát!`,
  };
}

export function setBlockyRaceControl(
  state: InternalBlockyRaceState,
  slot: RoomSlot,
  ctrl: Partial<KartInputState>,
): void {
  const cur = state.inputs[slot];
  if (!cur) return;
  if (typeof ctrl.throttle === 'number' && Number.isFinite(ctrl.throttle)) {
    cur.throttle = Math.max(-1, Math.min(1, ctrl.throttle));
  }
  if (typeof ctrl.steer === 'number' && Number.isFinite(ctrl.steer)) {
    cur.steer = Math.max(-1, Math.min(1, ctrl.steer));
  }
  if (typeof ctrl.drift === 'boolean') {
    cur.drift = ctrl.drift;
  }
}

export function useBlockyRaceItem(state: InternalBlockyRaceState, slot: RoomSlot): boolean {
  const kart = state.karts[slot];
  if (!kart || kart.finished || !kart.item || state.countdownSec > 0) return false;

  const item = kart.item;
  kart.item = null;

  if (item === 'mushroom') {
    kart.boostSec = Math.max(kart.boostSec, 2.0);
    kart.speed = Math.max(kart.speed, 66);
    state.lastEvent = `🍄 ${kart.nickname} cắn Nấm Tăng Tốc bứt phá!`;
  } else if (item === 'shield') {
    kart.shieldSec = Math.max(kart.shieldSec, 5.2);
    kart.burnSec = 0;
    kart.mudSlowSec = 0;
    kart.tinySec = 0;
    state.lastEvent = `⭐ ${kart.nickname} kích hoạt Khiên Sao bất tử!`;
  } else if (item === 'banana') {
    const track = getCompiledTrack(state.mapId);
    const bx = kart.x - Math.cos(kart.angle) * 4.2;
    const bz = kart.z - Math.sin(kart.angle) * 4.2;
    const proj = projectOntoTrack(track, bx, bz, kart.u);
    state.hazards.push({
      id: state.nextEntityId++,
      ownerSlot: slot,
      kind: 'banana',
      x: bx,
      y: proj.sample.y,
      z: bz,
    });
    if (state.hazards.length > 26) state.hazards.shift();
    state.lastEvent = `🍌 ${kart.nickname} thả vỏ chuối trên đường đua!`;
  } else if (item === 'shell') {
    // Lock onto nearest kart ahead by rank or track distance
    let bestTarget: RoomSlot | null = null;
    let bestDelta = Infinity;
    for (const s of state.activeSlots) {
      if (s === slot) continue;
      const other = state.karts[s];
      if (!other || other.finished) continue;
      const du = (other.u - kart.u + 1) % 1;
      if (du > 0.005 && du < bestDelta) {
        bestDelta = du;
        bestTarget = s;
      }
    }
    const sx = kart.x + Math.cos(kart.angle) * 3.6;
    const sz = kart.z + Math.sin(kart.angle) * 3.6;
    state.projectiles.push({
      id: state.nextEntityId++,
      ownerSlot: slot,
      kind: 'shell',
      x: sx,
      y: kart.y + 0.7,
      z: sz,
      angle: kart.angle,
      u: kart.u,
      targetSlot: bestTarget,
      ttl: 6.5,
    });
    state.lastEvent = `🐢 ${kart.nickname} phóng Mai Xanh đuổi đối thủ!`;
  } else if (item === 'lightning') {
    let hitCount = 0;
    for (const s of state.activeSlots) {
      if (s === slot) continue;
      const other = state.karts[s];
      if (!other || other.finished || other.shieldSec > 0) continue;
      if (other.rank < kart.rank || other.progress > kart.progress) {
        other.tinySec = Math.max(other.tinySec, 3.3);
        other.speed = Math.min(other.speed, 28);
        hitCount++;
      }
    }
    state.lastEvent =
      hitCount > 0
        ? `⚡ ${kart.nickname} giật Sét Choáng làm ${hitCount} xe dẫn đầu bị thu nhỏ!`
        : `⚡ ${kart.nickname} phóng Sét Choáng!`;
  }

  return true;
}

export function updateBlockyRaceBotInputs(
  state: InternalBlockyRaceState,
  botSlots: RoomSlot[],
  dt: number,
): void {
  if (state.countdownSec > 0) {
    for (const s of botSlots) {
      if (state.inputs[s]) {
        state.inputs[s].throttle = 0;
        state.inputs[s].steer = 0;
        state.inputs[s].drift = false;
      }
    }
    return;
  }

  const track = getCompiledTrack(state.mapId);

  for (const s of botSlots) {
    const kart = state.karts[s];
    const ai = state.botAI[s];
    if (!kart || !ai) continue;

    if (kart.finished) {
      state.inputs[s] = {throttle: 0.4, steer: 0, drift: false};
      continue;
    }

    ai.retargetIn -= dt;
    if (ai.retargetIn <= 0) {
      ai.laneBias = (Math.random() - 0.5) * (track.config.roadWidth * 0.45);
      ai.retargetIn = 1.6 + Math.random() * 2.2;
    }

    // Lookahead along spline
    let desiredLateral = ai.laneBias;

    // Dodge hazards ahead
    for (const hz of state.hazards) {
      const dx = hz.x - kart.x;
      const dz = hz.z - kart.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 18) {
        const hp = projectOntoTrack(track, hz.x, hz.z, kart.u);
        desiredLateral = hp.lateral > 0 ? -5.5 : 5.5;
        break;
      }
    }

    // Steer toward available item box if empty-handed
    if (!kart.item) {
      for (const box of track.itemBoxes) {
        if ((state.boxCooldowns[box.id] || 0) > 0) continue;
        const du = (box.u - kart.u + 1) % 1;
        if (du > 0.005 && du < 0.045) {
          const bp = projectOntoTrack(track, box.x, box.z, box.u);
          desiredLateral = bp.lateral;
          break;
        }
      }
    }

    const lookU = (kart.u + 0.024) % 1;
    const sp = sampleTrackByU(track, lookU);
    const tx = sp.x + sp.nx * desiredLateral;
    const tz = sp.z + sp.nz * desiredLateral;

    const desiredAngle = Math.atan2(tz - kart.z, tx - kart.x);
    const diff = normalizeAngle(desiredAngle - kart.angle);
    const steer = Math.max(-1, Math.min(1, diff * 2.2));
    const shouldDrift = Math.abs(diff) > 0.44 && kart.speed > 34 && track.config.grip > 0.7;

    state.inputs[s] = {
      throttle: 1,
      steer,
      drift: shouldDrift,
    };

    if (kart.item) {
      ai.itemDelay -= dt;
      if (ai.itemDelay <= 0) {
        useBlockyRaceItem(state, s);
        ai.itemDelay = 0.7 + Math.random() * 1.6;
      }
    } else {
      ai.itemDelay = 0.5 + Math.random() * 1.1;
    }
  }
}

export function stepBlockyRace(
  state: InternalBlockyRaceState,
  dt: number,
): {finished: boolean; winner: RoomSlot | 'draw' | null; reason?: string} {
  const track: CompiledTrack = getCompiledTrack(state.mapId);
  const halfRoad = track.config.roadWidth * 0.5;
  const halfBarrier = track.config.barrierWidth * 0.5;

  // Countdown tick
  if (state.countdownSec > 0) {
    state.countdownSec = Math.max(0, state.countdownSec - dt);
    if (state.countdownSec === 0) {
      state.lastEvent = `🚦 XUẤT PHÁT! Chạy ${state.totalLaps} vòng quanh ${track.config.name}!`;
    }
    return {finished: false, winner: null};
  }

  state.elapsedSec += dt;
  state.remainingSec = Math.max(0, state.remainingSec - dt);

  // Decrement item box cooldowns
  for (const key of Object.keys(state.boxCooldowns)) {
    const id = Number(key);
    state.boxCooldowns[id] -= dt;
    if (state.boxCooldowns[id] <= 0) {
      delete state.boxCooldowns[id];
    }
  }

  const triggerBump = (kart: BlockyRaceKartState, kind: 'kart' | 'wall' | 'spin' | 'hazard') => {
    kart.bumpSeq = (kart.bumpSeq ?? 0) + 1;
    kart.bumpKind = kind;
  };

  // Step each kart
  for (const slot of state.activeSlots) {
    const kart = state.karts[slot];
    const inp = state.inputs[slot] ?? {throttle: 0, steer: 0, drift: false};
    const vel = state.velocities[slot] ?? {vx: 0, vz: 0};
    if (!kart) continue;
    if (!state.bumpCooldowns[slot]) {
      state.bumpCooldowns[slot] = {wall: 0, kart: 0, hazard: 0};
    }
    const cd = state.bumpCooldowns[slot];
    cd.wall = Math.max(0, cd.wall - dt);
    cd.kart = Math.max(0, cd.kart - dt);
    cd.hazard = Math.max(0, cd.hazard - dt);

    kart.boostSec = Math.max(0, kart.boostSec - dt);
    kart.spinSec = Math.max(0, kart.spinSec - dt);
    kart.shieldSec = Math.max(0, kart.shieldSec - dt);
    kart.tinySec = Math.max(0, kart.tinySec - dt);
    kart.burnSec = Math.max(0, kart.burnSec - dt);
    kart.mudSlowSec = Math.max(0, kart.mudSlowSec - dt);

    const prevProj = projectOntoTrack(track, kart.x, kart.z, kart.u);
    const onRoad = Math.abs(prevProj.lateral) <= halfRoad + 1.0;

    // Spinning out overrides steering & slows speed
    if (kart.spinSec > 0) {
      kart.drifting = false;
      kart.driftDir = 0;
      kart.driftCharge = 0;
      kart.speed *= Math.max(0, 1 - 2.6 * dt);
      kart.steer = 0;
    } else {
      const effectiveThrottle = kart.finished ? 0.35 : inp.throttle;
      const rawSteer = kart.finished ? 0 : inp.steer;
      // Smooth non-linear steering curve for easier precision at low angles
      const effectiveSteer = Math.sign(rawSteer) * Math.pow(Math.abs(rawSteer), 1.18);
      kart.steer = effectiveSteer;

      // Determine top speed with modifiers
      let maxSpd = 46;
      if (!onRoad && kart.boostSec <= 0 && kart.shieldSec <= 0) maxSpd = 31;
      if (kart.mudSlowSec > 0 && kart.boostSec <= 0 && kart.shieldSec <= 0) maxSpd = Math.min(maxSpd, 25);
      if (kart.burnSec > 0 && kart.shieldSec <= 0) maxSpd = Math.min(maxSpd, 30);
      if (kart.tinySec > 0 && kart.shieldSec <= 0) maxSpd = Math.min(maxSpd, 31);
      if (kart.shieldSec > 0) maxSpd = Math.max(maxSpd, 52);
      if (kart.boostSec > 0) maxSpd = 68;
      const adminMult = state.adminSpeedMult?.[slot] ?? 1;
      maxSpd *= adminMult;

      if (effectiveThrottle > 0) {
        const accel = (kart.boostSec > 0 ? 58 : 38) * adminMult;
        kart.speed = Math.min(maxSpd, kart.speed + accel * effectiveThrottle * dt);
        if (kart.speed > maxSpd) {
          kart.speed = Math.max(maxSpd, kart.speed - 28 * dt);
        }
      } else if (effectiveThrottle < 0) {
        kart.speed = Math.max(-18, kart.speed + 44 * effectiveThrottle * dt);
      } else {
        // Coast friction
        if (kart.speed > 0) kart.speed = Math.max(0, kart.speed - 14 * dt);
        else if (kart.speed < 0) kart.speed = Math.min(0, kart.speed + 14 * dt);
      }

      // Drift logic
      if (!kart.finished && inp.drift && kart.speed > 18 && (Math.abs(effectiveSteer) > 0.12 || kart.drifting)) {
        if (!kart.drifting) {
          kart.drifting = true;
          kart.driftDir = effectiveSteer >= 0 ? 1 : -1;
          kart.driftCharge = 0;
        }
        const turnRate = 1.85 * (kart.driftDir * 0.62 + effectiveSteer * 0.56);
        kart.angle = normalizeAngle(kart.angle + turnRate * dt);
        kart.driftCharge = Math.min(2.0, kart.driftCharge + dt * (1.05 + Math.abs(effectiveSteer) * 0.42));
      } else {
        if (kart.drifting) {
          if (kart.driftCharge >= 1.5) {
            kart.boostSec = Math.max(kart.boostSec, 1.55);
            kart.speed = Math.max(kart.speed, 65);
          } else if (kart.driftCharge >= 0.65) {
            kart.boostSec = Math.max(kart.boostSec, 0.85);
            kart.speed = Math.max(kart.speed, 59);
          }
          kart.drifting = false;
          kart.driftDir = 0;
          kart.driftCharge = 0;
        }
        const speedFactor = Math.min(1, Math.abs(kart.speed) / 14);
        const revSign = kart.speed < -0.5 ? -1 : 1;
        const turnRate = 2.15 * speedFactor * revSign;
        kart.angle = normalizeAngle(kart.angle + effectiveSteer * turnRate * dt);

        // Gentle track-flow assist when hands off steering so sweeping curves feel smooth
        if (!kart.finished && Math.abs(rawSteer) < 0.08 && kart.speed > 15 && onRoad) {
          const trackAngle = Math.atan2(prevProj.sample.tz, prevProj.sample.tx);
          const angleDiff = normalizeAngle(trackAngle - kart.angle);
          if (Math.abs(angleDiff) < 0.65) {
            kart.angle = normalizeAngle(kart.angle + angleDiff * 1.15 * dt);
          }
        }
      }
    }

    // Velocity blending (grip vs ice/drift slide)
    const desiredVx = Math.cos(kart.angle) * kart.speed;
    const desiredVz = Math.sin(kart.angle) * kart.speed;
    const gripFactor = kart.drifting ? track.config.grip * 0.48 : track.config.grip;
    const blend = Math.min(1, (5.2 + gripFactor * 12.0) * dt);
    vel.vx += (desiredVx - vel.vx) * blend;
    vel.vz += (desiredVz - vel.vz) * blend;
    state.velocities[slot] = vel;

    // Lateral slip detection for slip feedback & ice sliding
    const rightX = -Math.sin(kart.angle);
    const rightZ = Math.cos(kart.angle);
    const lateralSlipSpeed = Math.abs(vel.vx * rightX + vel.vz * rightZ);
    kart.slipping =
      kart.spinSec > 0 ||
      lateralSlipSpeed > 7.5 ||
      (track.config.id === 'ice' && Math.abs(kart.steer) > 0.25 && kart.speed > 20);

    kart.x += vel.vx * dt;
    kart.z += vel.vz * dt;

    // Project back onto track to clamp tightly against visible physical guardrails
    const proj = projectOntoTrack(track, kart.x, kart.z, prevProj.u);
    const wallLimit = halfBarrier - 1.15;
    if (Math.abs(proj.lateral) > wallLimit) {
      const clampedLat = Math.sign(proj.lateral) * wallLimit;
      kart.x = proj.sample.x + proj.sample.nx * clampedLat;
      kart.z = proj.sample.z + proj.sample.nz * clampedLat;
      // Gently steer kart back parallel to physical barrier so players never get wedged
      const trackAngle = Math.atan2(proj.sample.tz, proj.sample.tx);
      const fixDiff = normalizeAngle(trackAngle - kart.angle);
      kart.angle = normalizeAngle(kart.angle + fixDiff * Math.min(0.45, 5.0 * dt));
      if (kart.speed > 14 && cd.wall <= 0) {
        cd.wall = 0.35;
        triggerBump(kart, 'wall');
      }
      kart.speed *= 0.89;
      vel.vx *= 0.8;
      vel.vz *= 0.8;
    }

    kart.y = proj.sample.y;

    // Signed shortest delta along [0..1)
    let du = proj.u - kart.u;
    if (du < -0.5) du += 1;
    if (du > 0.5) du -= 1;

    kart.u = proj.u;
    kart.progress += du;
    const newLap = Math.max(1, Math.floor(kart.progress) + 1);
    if (newLap > kart.lap && !kart.finished) {
      kart.lap = newLap;
      if (kart.lap > state.totalLaps) {
        kart.finished = true;
        kart.finishTimeSec = Number(state.elapsedSec.toFixed(2));
        if (state.graceFinishSec === null) {
          state.graceFinishSec = 10.0;
          state.lastEvent = `🏁 ${kart.nickname} VỀ ĐÍCH HẠNG NHẤT (${kart.finishTimeSec.toFixed(1)}s)!`;
        } else {
          state.lastEvent = `🏁 ${kart.nickname} đã cán đích!`;
        }
      } else if (kart.lap === state.totalLaps) {
        state.lastEvent = `🔥 ${kart.nickname} bước vào VÒNG CUỐI!`;
      }
    }

    // Boost pads
    for (const pad of track.boostPads) {
      const d = Math.hypot(kart.x - pad.x, kart.z - pad.z);
      if (d < 4.5) {
        if (kart.boostSec < 0.9) {
          kart.boostSec = 1.2;
          kart.speed = Math.max(kart.speed, 66);
        }
      }
    }

    // Map road hazards (volcano lava / swamp mud)
    for (const hz of track.hazardZones) {
      const d = Math.hypot(kart.x - hz.x, kart.z - hz.z);
      if (d < hz.radius + 1.1 && kart.shieldSec <= 0) {
        if (hz.kind === 'lava') {
          kart.burnSec = Math.max(kart.burnSec, 1.5);
        } else {
          kart.mudSlowSec = Math.max(kart.mudSlowSec, 1.2);
        }
        if (cd.hazard <= 0) {
          cd.hazard = 0.65;
          triggerBump(kart, 'hazard');
        }
      }
    }

    // Track challenge obstacles (moving sweepers, spinning pillars, static bumpers)
    for (const obs of track.obstacles) {
      const op = getObstaclePositionAtTime(obs, state.elapsedSec);
      const dx = kart.x - op.x;
      const dz = kart.z - op.z;
      const dist = Math.hypot(dx, dz);
      const minHit = obs.radius + 1.35;
      if (dist < minHit) {
        const inv = dist > 0.01 ? 1 / dist : 1;
        const nx = dist > 0.01 ? dx * inv : obs.nx;
        const nz = dist > 0.01 ? dz * inv : obs.nz;
        kart.x = op.x + nx * (minHit + 0.15);
        kart.z = op.z + nz * (minHit + 0.15);
        if (kart.shieldSec <= 0) {
          if (obs.kind === 'spinner') {
            kart.spinSec = Math.max(kart.spinSec, 0.85);
            kart.speed *= 0.42;
            triggerBump(kart, 'spin');
          } else {
            kart.speed *= 0.52;
            vel.vx = nx * 16;
            vel.vz = nz * 16;
            if (cd.hazard <= 0) {
              cd.hazard = 0.45;
              triggerBump(kart, 'kart');
            }
          }
          state.lastEvent = `🚧 ${kart.nickname} tông phải chướng ngại vật trên đường đua!`;
        } else if (cd.hazard <= 0) {
          cd.hazard = 0.35;
          triggerBump(kart, 'kart');
        }
      }
    }

    // Item boxes pickup
    for (const box of track.itemBoxes) {
      if ((state.boxCooldowns[box.id] || 0) > 0) continue;
      const d = Math.hypot(kart.x - box.x, kart.z - box.z);
      if (d < 3.1) {
        state.boxCooldowns[box.id] = 4.5;
        if (!kart.item) {
          kart.item = rollItemForRank(kart.rank, state.activeSlots.length);
        }
      }
    }

    // Dropped banana hazards
    for (let i = state.hazards.length - 1; i >= 0; i--) {
      const hz = state.hazards[i];
      const d = Math.hypot(kart.x - hz.x, kart.z - hz.z);
      if (d < 2.3) {
        if (hz.ownerSlot === slot && kart.boostSec > 0.5) continue;
        state.hazards.splice(i, 1);
        if (kart.shieldSec <= 0) {
          kart.spinSec = Math.max(kart.spinSec, 1.2);
          kart.speed *= 0.38;
          triggerBump(kart, 'spin');
          state.lastEvent = `🍌 ${kart.nickname} trượt vỏ chuối xoay vòng!`;
        }
      }
    }
  }

  // Kart-to-kart gentle bumper push
  for (let i = 0; i < state.activeSlots.length; i++) {
    const sa = state.activeSlots[i];
    const a = state.karts[sa];
    if (!a) continue;
    for (let j = i + 1; j < state.activeSlots.length; j++) {
      const sb = state.activeSlots[j];
      const b = state.karts[sb];
      if (!b) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = 2.9;
      if (dist > 0.01 && dist < minDist) {
        const push = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const nz = dz / dist;
        a.x -= nx * push;
        a.z -= nz * push;
        b.x += nx * push;
        b.z += nz * push;

        const cda = state.bumpCooldowns[sa];
        const cdb = state.bumpCooldowns[sb];
        if (cda && cda.kart <= 0) {
          cda.kart = 0.4;
          triggerBump(a, 'kart');
        }
        if (cdb && cdb.kart <= 0) {
          cdb.kart = 0.4;
          triggerBump(b, 'kart');
        }

        // Star shield knocks opponent aside
        if (a.shieldSec > 0 && b.shieldSec <= 0 && b.spinSec <= 0) {
          b.spinSec = 0.9;
          b.speed *= 0.45;
          triggerBump(b, 'spin');
        } else if (b.shieldSec > 0 && a.shieldSec <= 0 && a.spinSec <= 0) {
          a.spinSec = 0.9;
          a.speed *= 0.45;
          triggerBump(a, 'spin');
        }
      }
    }
  }

  // Step homing shells
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.ttl -= dt;
    if (p.ttl <= 0) {
      state.projectiles.splice(i, 1);
      continue;
    }
    const proj = projectOntoTrack(track, p.x, p.z, p.u);
    p.u = proj.u;

    // Follow track tangent ahead or home directly into nearby target
    let desiredAngle = Math.atan2(proj.sample.tz, proj.sample.tx);
    const tgt = p.targetSlot !== null ? state.karts[p.targetSlot] : null;
    if (tgt && !tgt.finished) {
      const distTgt = Math.hypot(tgt.x - p.x, tgt.z - p.z);
      if (distTgt < 36) {
        desiredAngle = Math.atan2(tgt.z - p.z, tgt.x - p.x);
      } else {
        const ahead = sampleTrackByU(track, (p.u + 0.018) % 1);
        desiredAngle = Math.atan2(ahead.z - p.z, ahead.x - p.x);
      }
    }
    const da = normalizeAngle(desiredAngle - p.angle);
    p.angle = normalizeAngle(p.angle + Math.max(-4.5 * dt, Math.min(4.5 * dt, da)));

    const shellSpd = 76;
    p.x += Math.cos(p.angle) * shellSpd * dt;
    p.z += Math.sin(p.angle) * shellSpd * dt;
    p.y = proj.sample.y + 0.7;

    let hit = false;
    for (const s of state.activeSlots) {
      if (s === p.ownerSlot) continue;
      const k = state.karts[s];
      if (!k || k.finished) continue;
      if (Math.hypot(k.x - p.x, k.z - p.z) < 2.6) {
        hit = true;
        if (k.shieldSec <= 0) {
          k.spinSec = Math.max(k.spinSec, 1.45);
          k.speed *= 0.3;
          triggerBump(k, 'spin');
          state.lastEvent = `💥 ${k.nickname} trúng Mai Xanh bay màu!`;
        } else {
          triggerBump(k, 'kart');
          state.lastEvent = `🛡️ ${k.nickname} dùng Khiên Sao chặn đứng Mai Xanh!`;
        }
        break;
      }
    }
    if (hit) {
      state.projectiles.splice(i, 1);
    }
  }

  // Recompute live race rankings
  const ordered = state.activeSlots
    .map((s) => state.karts[s])
    .filter((k): k is BlockyRaceKartState => Boolean(k))
    .sort((a, b) => {
      if (a.finished && b.finished) return (a.finishTimeSec ?? 9999) - (b.finishTimeSec ?? 9999);
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      return b.progress - a.progress;
    });
  ordered.forEach((k, idx) => {
    k.rank = idx + 1;
  });

  // Check race finish
  const allFinished = ordered.length > 0 && ordered.every((k) => k.finished);
  if (state.graceFinishSec !== null) {
    state.graceFinishSec -= dt;
  }

  if (allFinished || (state.graceFinishSec !== null && state.graceFinishSec <= 0) || state.remainingSec <= 0) {
    const winnerKart = ordered[0];
    if (!winnerKart) return {finished: true, winner: 'draw', reason: 'Chặng đua kết thúc!'};
    const summary = ordered
      .slice(0, 3)
      .map((k, idx) => `${idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'} ${k.nickname}`)
      .join(' · ');
    return {
      finished: true,
      winner: winnerKart.slot,
      reason: `🏆 ${winnerKart.nickname} về nhất trên ${track.config.name}! (${summary})`,
    };
  }

  return {finished: false, winner: null};
}

export function toPublicBlockyRaceState(state: InternalBlockyRaceState): BlockyRaceState {
  const karts: Record<number, BlockyRaceKartState> = {};
  for (const s of state.activeSlots) {
    const k = state.karts[s];
    if (!k) continue;
    karts[s] = {
      ...k,
      x: Number(k.x.toFixed(2)),
      y: Number(k.y.toFixed(2)),
      z: Number(k.z.toFixed(2)),
      angle: Number(k.angle.toFixed(3)),
      speed: Number(k.speed.toFixed(1)),
      steer: Number(k.steer.toFixed(2)),
      driftCharge: Number(k.driftCharge.toFixed(2)),
      u: Number(k.u.toFixed(4)),
      progress: Number(k.progress.toFixed(4)),
    };
  }
  return {
    activeSlots: [...state.activeSlots],
    mapId: state.mapId,
    totalLaps: state.totalLaps,
    countdownSec: Number(state.countdownSec.toFixed(1)),
    elapsedSec: Number(state.elapsedSec.toFixed(1)),
    remainingSec: Math.ceil(state.remainingSec),
    disabledBoxIds: Object.keys(state.boxCooldowns).map((k) => Number(k)),
    karts,
    hazards: state.hazards.map((h) => ({...h})),
    projectiles: state.projectiles.map(({ttl: _ttl, ...p}) => ({
      ...p,
      x: Number(p.x.toFixed(2)),
      y: Number(p.y.toFixed(2)),
      z: Number(p.z.toFixed(2)),
      angle: Number(p.angle.toFixed(3)),
    })),
    lastEvent: state.lastEvent,
  };
}
