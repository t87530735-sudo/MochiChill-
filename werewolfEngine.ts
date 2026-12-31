import crypto from 'crypto';
import type {
  RoomSlot,
  WerewolfEventId,
  WerewolfLogEntry,
  WerewolfPublicState,
  WerewolfRole,
  WerewolfVariant,
} from './src/types/hub.ts';

export interface WerewolfEventMeta {
  id: WerewolfEventId;
  title: string;
  desc: string;
}

export const WEREWOLF_EVENTS: WerewolfEventMeta[] = [
  {id: 'blood-moon', title: '🌕 Trăng Máu', desc: 'Sói khát máu! Nếu bị Trăng Máu, Bảo vệ không thể chặn cắn.'},
  {id: 'blackout', title: '🌑 Đêm Mất Điện', desc: 'Bầu trời tối mịt — Tiên tri không thể soi vai trò đêm nay.'},
  {id: 'double-vote', title: '⚖️ Phiếu Đôi', desc: 'Một dân làng ngẫu nhiên có phiếu bầu tính gấp đôi hôm nay!'},
  {id: 'double-guard', title: '🛡️ Bảo Vệ Kép', desc: 'Bảo vệ che chở cả mục tiêu đã chọn lẫn 1 người ngẫu nhiên khác.'},
  {id: 'hunter-revenge', title: '🎯 Bắn Trả Thù', desc: 'Người bị loại hôm nay sẽ kéo ngẫu nhiên 1 nghi phạm đi cùng!'},
  {id: 'speed-trial', title: '⚡ Phán Xét Nhanh', desc: 'Nếu hòa phiếu ban ngày, cả làng đều bình an qua đêm.'},
];

export interface InternalWerewolfState {
  activeSlots: RoomSlot[];
  variant: WerewolfVariant;
  randomEventsEnabled: boolean;
  day: number;
  phase: 'night' | 'day';
  aliveSlots: RoomSlot[];
  roles: Record<number, WerewolfRole>;
  revealedRoles: Record<number, WerewolfRole>;
  activeEvent: WerewolfEventMeta | null;
  doubleVoteSlot: RoomSlot | null;
  nightWolfTargets: Record<number, RoomSlot>;
  nightGuardTarget: RoomSlot | null;
  nightSeerTarget: RoomSlot | null;
  nightWitchSave: boolean;
  nightWitchKillTarget: RoomSlot | null;
  witchSaveUsed: boolean;
  witchKillUsed: boolean;
  seerResults: Record<number, {slot: RoomSlot; isWolf: boolean}>;
  nightActed: Record<number, boolean>;
  dayVotes: Record<number, RoomSlot | 'skip'>;
  logs: WerewolfLogEntry[];
  lastSummary: string;
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildRoles(count: number, variant: WerewolfVariant): WerewolfRole[] {
  const roles: WerewolfRole[] = [];
  const wolfCount =
    variant === 'chaos'
      ? Math.max(2, Math.min(4, Math.floor(count / 2.6)))
      : count >= 8
        ? 3
        : 2;

  for (let i = 0; i < wolfCount; i++) roles.push('wolf');
  roles.push('seer');
  roles.push('guard');
  if (variant !== 'classic' && count >= 6) roles.push('witch');
  if (variant === 'chaos' && count >= 7) roles.push('hunter');
  if (variant === 'full-village' && count >= 8) roles.push('hunter');
  while (roles.length < count) roles.push('villager');
  return shuffle(roles.slice(0, count));
}

function rollRandomEvent(enabled: boolean): WerewolfEventMeta | null {
  if (!enabled) return null;
  if (crypto.randomInt(0, 100) < 62) {
    return WEREWOLF_EVENTS[crypto.randomInt(0, WEREWOLF_EVENTS.length)];
  }
  return null;
}

export function createInitialWerewolf(
  activeSlots: RoomSlot[],
  variant: WerewolfVariant = 'classic',
  randomEventsEnabled = true,
): InternalWerewolfState {
  const shuffledRoles = buildRoles(activeSlots.length, variant);
  const roles: Record<number, WerewolfRole> = {};
  activeSlots.forEach((s, i) => {
    roles[s] = shuffledRoles[i] ?? 'villager';
  });

  const event = rollRandomEvent(randomEventsEnabled);
  const logs: WerewolfLogEntry[] = [
    {
      day: 1,
      phase: 'night',
      text: `Đêm 1 bắt đầu (${activeSlots.length} người chơi, chế độ ${
        variant === 'classic' ? 'Cơ bản' : variant === 'full-village' ? 'Làng Đầy Đủ' : 'Hỗn Loạn'
      }).`,
    },
  ];
  if (event) {
    logs.push({day: 1, phase: 'event', text: `Sự kiện: ${event.title} — ${event.desc}`});
  }

  return {
    activeSlots: [...activeSlots],
    variant,
    randomEventsEnabled,
    day: 1,
    phase: 'night',
    aliveSlots: [...activeSlots],
    roles,
    revealedRoles: {},
    activeEvent: event,
    doubleVoteSlot: null,
    nightWolfTargets: {},
    nightGuardTarget: null,
    nightSeerTarget: null,
    nightWitchSave: false,
    nightWitchKillTarget: null,
    witchSaveUsed: false,
    witchKillUsed: false,
    seerResults: {},
    nightActed: {},
    dayVotes: {},
    logs,
    lastSummary: event
      ? `Đêm 1 (${event.title}): Hãy thực hiện hành động vai trò của bạn!`
      : 'Đêm 1 đã buông xuống. Hãy chọn mục tiêu bí mật của bạn!',
  };
}

export function checkWerewolfWinner(
  state: InternalWerewolfState,
): {finished: boolean; winner: 'wolves' | 'village' | null; reason: string | null} {
  let wolves = 0;
  let villagers = 0;
  for (const s of state.aliveSlots) {
    if (state.roles[s] === 'wolf') wolves += 1;
    else villagers += 1;
  }
  if (wolves === 0) {
    return {finished: true, winner: 'village', reason: 'Phe Dân Làng chiến thắng! Toàn bộ Ma Sói đã bị tiêu diệt.'};
  }
  if (wolves >= villagers) {
    return {finished: true, winner: 'wolves', reason: 'Phe Ma Sói chiến thắng! Làng đã bị sói chiếm lĩnh.'};
  }
  return {finished: false, winner: null, reason: null};
}

function needNightAction(state: InternalWerewolfState, slot: RoomSlot): boolean {
  if (!state.aliveSlots.includes(slot)) return false;
  const r = state.roles[slot];
  if (r === 'wolf' || r === 'seer' || r === 'guard') return true;
  if (r === 'witch') return !state.witchSaveUsed || !state.witchKillUsed;
  return false;
}

function getPendingNightSlots(state: InternalWerewolfState): RoomSlot[] {
  return state.aliveSlots.filter((s) => needNightAction(state, s) && !state.nightActed[s]);
}

function getPendingDaySlots(state: InternalWerewolfState): RoomSlot[] {
  return state.aliveSlots.filter((s) => state.dayVotes[s] === undefined);
}

function resolveNight(
  state: InternalWerewolfState,
  getNick: (s: RoomSlot) => string,
): {finished: boolean; winner: 'wolves' | 'village' | null; reason: string | null} {
  // Determine wolf target (majority among wolf votes)
  const tally = new Map<RoomSlot, number>();
  for (const target of Object.values(state.nightWolfTargets)) {
    tally.set(target, (tally.get(target) ?? 0) + 1);
  }
  let victim: RoomSlot | null = null;
  let maxVotes = 0;
  for (const [slot, count] of tally.entries()) {
    if (count > maxVotes) {
      maxVotes = count;
      victim = slot;
    }
  }

  const protectedSlots = new Set<RoomSlot>();
  if (state.nightGuardTarget !== null && state.activeEvent?.id !== 'blood-moon') {
    protectedSlots.add(state.nightGuardTarget);
    if (state.activeEvent?.id === 'double-guard') {
      const others = state.aliveSlots.filter((s) => s !== state.nightGuardTarget);
      if (others.length > 0) {
        protectedSlots.add(others[crypto.randomInt(0, others.length)]);
      }
    }
  }

  // Seer check
  if (state.nightSeerTarget !== null) {
    const seerSlot = state.aliveSlots.find((s) => state.roles[s] === 'seer');
    if (seerSlot !== undefined) {
      if (state.activeEvent?.id === 'blackout') {
        state.seerResults[seerSlot] = {slot: state.nightSeerTarget, isWolf: false};
      } else {
        state.seerResults[seerSlot] = {
          slot: state.nightSeerTarget,
          isWolf: state.roles[state.nightSeerTarget] === 'wolf',
        };
      }
    }
  }

  const killed: RoomSlot[] = [];
  if (victim !== null && state.aliveSlots.includes(victim)) {
    if (state.nightWitchSave && !state.witchSaveUsed) {
      state.witchSaveUsed = true;
    } else if (!protectedSlots.has(victim)) {
      killed.push(victim);
    }
  }

  if (
    state.nightWitchKillTarget !== null &&
    !state.witchKillUsed &&
    state.aliveSlots.includes(state.nightWitchKillTarget) &&
    !killed.includes(state.nightWitchKillTarget)
  ) {
    state.witchKillUsed = true;
    killed.push(state.nightWitchKillTarget);
  }

  // Apply deaths
  const hunterDeaths: RoomSlot[] = [];
  for (const d of killed) {
    state.aliveSlots = state.aliveSlots.filter((s) => s !== d);
    state.revealedRoles[d] = state.roles[d];
    if (state.roles[d] === 'hunter') hunterDeaths.push(d);
  }

  let msg = '';
  if (killed.length === 0) {
    msg = `Bình minh Đêm ${state.day}: Một đêm yên bình, không ai thiệt mạng!`;
  } else {
    msg = `Bình minh Đêm ${state.day}: ${killed.map((s) => getNick(s)).join(', ')} đã bị loại!`;
  }

  // Hunter passive shot on death
  for (const _h of hunterDeaths) {
    const candidates = state.aliveSlots;
    if (candidates.length > 0) {
      const shot = candidates[crypto.randomInt(0, candidates.length)];
      state.aliveSlots = state.aliveSlots.filter((s) => s !== shot);
      state.revealedRoles[shot] = state.roles[shot];
      msg += ` Thợ săn kịp nổ súng kéo theo ${getNick(shot)}!`;
    }
  }

  state.logs.push({day: state.day, phase: 'day', text: msg});
  state.lastSummary = msg;

  const win = checkWerewolfWinner(state);
  if (win.finished) {
    state.aliveSlots.forEach((s) => {
      state.revealedRoles[s] = state.roles[s];
    });
    return win;
  }

  // Transition to Day voting
  state.phase = 'day';
  state.dayVotes = {};
  state.nightWolfTargets = {};
  state.nightGuardTarget = null;
  state.nightSeerTarget = null;
  state.nightWitchSave = false;
  state.nightWitchKillTarget = null;
  state.nightActed = {};

  const dayEvent = rollRandomEvent(state.randomEventsEnabled);
  state.activeEvent = dayEvent;
  state.doubleVoteSlot =
    dayEvent?.id === 'double-vote' && state.aliveSlots.length > 0
      ? state.aliveSlots[crypto.randomInt(0, state.aliveSlots.length)]
      : null;
  if (dayEvent) {
    state.logs.push({day: state.day, phase: 'event', text: `Sự kiện ngày: ${dayEvent.title} — ${dayEvent.desc}`});
  }
  return {finished: false, winner: null, reason: null};
}

function resolveDay(
  state: InternalWerewolfState,
  getNick: (s: RoomSlot) => string,
): {finished: boolean; winner: 'wolves' | 'village' | null; reason: string | null} {
  const tally = new Map<RoomSlot, number>();
  let skips = 0;
  for (const [voterStr, target] of Object.entries(state.dayVotes)) {
    const voter = Number(voterStr);
    const weight = state.doubleVoteSlot === voter ? 2 : 1;
    if (target === 'skip') skips += weight;
    else tally.set(target, (tally.get(target) ?? 0) + weight);
  }

  let bestSlot: RoomSlot | null = null;
  let bestCount = skips;
  let tied = false;
  for (const [s, count] of tally.entries()) {
    if (count > bestCount) {
      bestCount = count;
      bestSlot = s;
      tied = false;
    } else if (count === bestCount && count > skips) {
      tied = true;
    }
  }

  let msg = '';
  if (bestSlot === null || tied) {
    msg = tied
      ? `Ngày ${state.day}: Hòa phiếu! Không ai bị treo cổ.`
      : `Ngày ${state.day}: Cả làng quyết định bỏ qua phiếu bầu.`;
  } else {
    state.aliveSlots = state.aliveSlots.filter((s) => s !== bestSlot);
    state.revealedRoles[bestSlot] = state.roles[bestSlot];
    msg = `Ngày ${state.day}: Cả làng đã biểu quyết loại ${getNick(bestSlot)}!`;
    if (
      (state.roles[bestSlot] === 'hunter' || state.activeEvent?.id === 'hunter-revenge') &&
      state.aliveSlots.length > 0
    ) {
      const extra = state.aliveSlots[crypto.randomInt(0, state.aliveSlots.length)];
      state.aliveSlots = state.aliveSlots.filter((s) => s !== extra);
      state.revealedRoles[extra] = state.roles[extra];
      msg += ` Hiệu ứng trả thù kéo theo ${getNick(extra)}!`;
    }
  }

  state.logs.push({day: state.day, phase: 'day', text: msg});
  state.lastSummary = msg;

  const win = checkWerewolfWinner(state);
  if (win.finished) {
    state.aliveSlots.forEach((s) => {
      state.revealedRoles[s] = state.roles[s];
    });
    return win;
  }

  // Next Night
  state.day += 1;
  state.phase = 'night';
  state.dayVotes = {};
  state.nightActed = {};
  state.doubleVoteSlot = null;
  const nightEvent = rollRandomEvent(state.randomEventsEnabled);
  state.activeEvent = nightEvent;
  if (nightEvent) {
    state.logs.push({day: state.day, phase: 'event', text: `Sự kiện đêm: ${nightEvent.title} — ${nightEvent.desc}`});
  }
  return {finished: false, winner: null, reason: null};
}

export function applyWerewolfAction(
  state: InternalWerewolfState,
  slot: RoomSlot,
  action: {type: 'night'; target?: RoomSlot | 'skip'; witchSave?: boolean} | {type: 'vote'; target: RoomSlot | 'skip'},
  getNick: (s: RoomSlot) => string,
): {ok: boolean; error?: string; finished: boolean; winner: 'wolves' | 'village' | null; reason: string | null} {
  if (!state.aliveSlots.includes(slot)) {
    return {ok: false, error: 'Bạn đã bị loại khỏi ván chơi.', finished: false, winner: null, reason: null};
  }

  if (state.phase === 'night' && action.type === 'night') {
    const role = state.roles[slot];
    if (role === 'wolf' && typeof action.target === 'number' && state.aliveSlots.includes(action.target)) {
      state.nightWolfTargets[slot] = action.target;
    } else if (role === 'guard' && typeof action.target === 'number' && state.aliveSlots.includes(action.target)) {
      state.nightGuardTarget = action.target;
    } else if (role === 'seer' && typeof action.target === 'number' && state.aliveSlots.includes(action.target)) {
      state.nightSeerTarget = action.target;
    } else if (role === 'witch') {
      if (action.witchSave && !state.witchSaveUsed) state.nightWitchSave = true;
      if (typeof action.target === 'number' && state.aliveSlots.includes(action.target) && !state.witchKillUsed) {
        state.nightWitchKillTarget = action.target;
      }
    }
    state.nightActed[slot] = true;

    if (getPendingNightSlots(state).length === 0) {
      const res = resolveNight(state, getNick);
      return {ok: true, ...res};
    }
    return {ok: true, finished: false, winner: null, reason: null};
  }

  if (state.phase === 'day' && action.type === 'vote') {
    if (action.target !== 'skip' && !state.aliveSlots.includes(action.target)) {
      return {ok: false, error: 'Mục tiêu không hợp lệ.', finished: false, winner: null, reason: null};
    }
    state.dayVotes[slot] = action.target;
    if (getPendingDaySlots(state).length === 0) {
      const res = resolveDay(state, getNick);
      return {ok: true, ...res};
    }
    return {ok: true, finished: false, winner: null, reason: null};
  }

  return {ok: false, error: 'Hành động không phù hợp với pha hiện tại.', finished: false, winner: null, reason: null};
}

export function stepWerewolfBots(
  state: InternalWerewolfState,
  isBot: (s: RoomSlot) => boolean,
  getNick: (s: RoomSlot) => string,
): {acted: boolean; finished: boolean; winner: 'wolves' | 'village' | null; reason: string | null} {
  if (state.phase === 'night') {
    const pendingBots = getPendingNightSlots(state).filter(isBot);
    if (pendingBots.length === 0) return {acted: false, finished: false, winner: null, reason: null};
    const b = pendingBots[0];
    const role = state.roles[b];
    const others = state.aliveSlots.filter((s) => s !== b);
    const nonWolves = others.filter((s) => state.roles[s] !== 'wolf');
    if (role === 'wolf' && nonWolves.length > 0) {
      const r = applyWerewolfAction(state, b, {type: 'night', target: nonWolves[crypto.randomInt(0, nonWolves.length)]}, getNick);
      return {acted: true, finished: r.finished, winner: r.winner, reason: r.reason};
    }
    if (role === 'guard') {
      const t = state.aliveSlots[crypto.randomInt(0, state.aliveSlots.length)];
      const r = applyWerewolfAction(state, b, {type: 'night', target: t}, getNick);
      return {acted: true, finished: r.finished, winner: r.winner, reason: r.reason};
    }
    if (role === 'seer' && others.length > 0) {
      const r = applyWerewolfAction(state, b, {type: 'night', target: others[crypto.randomInt(0, others.length)]}, getNick);
      return {acted: true, finished: r.finished, winner: r.winner, reason: r.reason};
    }
    const r = applyWerewolfAction(state, b, {type: 'night', target: 'skip', witchSave: !state.witchSaveUsed && Math.random() < 0.4}, getNick);
    return {acted: true, finished: r.finished, winner: r.winner, reason: r.reason};
  }

  const pendingBots = getPendingDaySlots(state).filter(isBot);
  if (pendingBots.length === 0) return {acted: false, finished: false, winner: null, reason: null};
  const b = pendingBots[0];
  const others = state.aliveSlots.filter((s) => s !== b);
  const role = state.roles[b];
  let target: RoomSlot | 'skip' = 'skip';
  if (others.length > 0 && Math.random() < 0.82) {
    const pool = role === 'wolf' ? others.filter((s) => state.roles[s] !== 'wolf') : others;
    target = (pool.length > 0 ? pool : others)[crypto.randomInt(0, (pool.length > 0 ? pool : others).length)];
  }
  const r = applyWerewolfAction(state, b, {type: 'vote', target}, getNick);
  return {acted: true, finished: r.finished, winner: r.winner, reason: r.reason};
}

export function toPublicWerewolfState(
  state: InternalWerewolfState,
  viewerSlot: RoomSlot,
): WerewolfPublicState {
  const myRole = state.roles[viewerSlot] ?? null;
  const knownWolfSlots =
    myRole === 'wolf' ? state.activeSlots.filter((s) => state.roles[s] === 'wolf') : [];
  const voteCounts: Record<number, number> = {};
  if (state.phase === 'day') {
    for (const [voterStr, target] of Object.entries(state.dayVotes)) {
      if (target !== 'skip') {
        const w = state.doubleVoteSlot === Number(voterStr) ? 2 : 1;
        voteCounts[target] = (voteCounts[target] ?? 0) + w;
      }
    }
  }
  const pendingActionsCount =
    state.phase === 'night' ? getPendingNightSlots(state).length : getPendingDaySlots(state).length;

  return {
    activeSlots: [...state.activeSlots],
    variant: state.variant,
    randomEventsEnabled: state.randomEventsEnabled,
    day: state.day,
    phase: state.phase,
    aliveSlots: [...state.aliveSlots],
    myRole,
    knownWolfSlots,
    revealedRoles: {...state.revealedRoles},
    activeEvent: state.activeEvent ? {...state.activeEvent} : null,
    doubleVoteSlot: state.doubleVoteSlot,
    hasActedThisPhase:
      state.phase === 'night' ? Boolean(state.nightActed[viewerSlot]) : state.dayVotes[viewerSlot] !== undefined,
    pendingActionsCount,
    myWitchSaveUsed: state.witchSaveUsed,
    myWitchKillUsed: state.witchKillUsed,
    mySeerResult: state.seerResults[viewerSlot] ?? null,
    voteCounts,
    myVoteTarget: state.dayVotes[viewerSlot] ?? null,
    logs: state.logs.slice(-14),
    lastSummary: state.lastSummary,
  };
}
