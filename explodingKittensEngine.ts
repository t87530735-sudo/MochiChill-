import crypto from 'crypto';
import type {
  EkCard,
  EkCardKind,
  ExplodingKittensPublicState,
  RoomSlot,
} from './src/types/hub.ts';

export interface InternalExplodingKittensState {
  activeSlots: RoomSlot[];
  aliveSlots: RoomSlot[];
  deck: EkCard[];
  discardPile: EkCard[];
  hands: Record<number, EkCard[]>;
  turnsRemaining: number;
  pendingDefuseSlot: RoomSlot | null;
  peekCards: Record<number, EkCard[] | null>;
  lastAction: string;
}

let cardSeq = 1;
function makeCard(kind: EkCardKind): EkCard {
  return {id: `ek_${cardSeq++}_${crypto.randomBytes(2).toString('hex')}`, kind};
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function isCatCard(kind: EkCardKind): boolean {
  return kind.startsWith('cat-');
}

function nextAliveSlot(alive: RoomSlot[], current: RoomSlot): RoomSlot {
  if (alive.length === 0) return current;
  const idx = alive.indexOf(current);
  if (idx === -1) return alive[0];
  return alive[(idx + 1) % alive.length];
}

export function createInitialExplodingKittens(activeSlots: RoomSlot[]): InternalExplodingKittensState {
  const n = activeSlots.length;
  const scale = n > 5 ? 2 : 1;

  const baseDeck: EkCard[] = [];
  const pushMany = (kind: EkCardKind, count: number) => {
    for (let i = 0; i < count; i++) baseDeck.push(makeCard(kind));
  };

  pushMany('attack', 4 * scale);
  pushMany('skip', 4 * scale);
  pushMany('favor', 4 * scale);
  pushMany('shuffle', 4 * scale);
  pushMany('see-future', 5 * scale);
  pushMany('nope', 4 * scale);
  pushMany('cat-taco', 4 * scale);
  pushMany('cat-melon', 4 * scale);
  pushMany('cat-beard', 4 * scale);
  pushMany('cat-potato', 4 * scale);
  pushMany('cat-rainbow', 4 * scale);

  const shuffled = shuffle(baseDeck);
  const hands: Record<number, EkCard[]> = {};
  for (const s of activeSlots) {
    hands[s] = [makeCard('defuse')];
    for (let i = 0; i < 4; i++) {
      const c = shuffled.pop();
      if (c) hands[s].push(c);
    }
  }

  // Insert extra defuses and exactly (N - 1) exploding kittens into the draw deck
  const extraDefuses = Math.max(1, Math.min(3, Math.floor(n / 2)));
  for (let i = 0; i < extraDefuses; i++) shuffled.push(makeCard('defuse'));
  for (let i = 0; i < Math.max(1, n - 1); i++) shuffled.push(makeCard('exploding-kitten'));

  return {
    activeSlots: [...activeSlots],
    aliveSlots: [...activeSlots],
    deck: shuffle(shuffled),
    discardPile: [],
    hands,
    turnsRemaining: 1,
    pendingDefuseSlot: null,
    peekCards: {},
    lastAction: `Ván Mèo Nổ bắt đầu (${n} người, ${Math.max(1, n - 1)} lá Mèo Nổ trong chồng bài)!`,
  };
}

export function applyEkPlayCard(
  state: InternalExplodingKittensState,
  currentTurn: RoomSlot,
  slot: RoomSlot,
  cardId: string,
  nickname: string,
  targetSlot: RoomSlot | undefined,
  getNick: (s: RoomSlot) => string,
): {ok: boolean; error?: string; nextTurn: RoomSlot} {
  if (state.pendingDefuseSlot !== null) {
    return {ok: false, error: 'Đang chờ người chơi đặt lại Mèo Nổ vào chồng bài.', nextTurn: currentTurn};
  }
  if (currentTurn !== slot) return {ok: false, error: 'Chưa đến lượt của bạn.', nextTurn: currentTurn};
  const hand = state.hands[slot];
  if (!hand) return {ok: false, error: 'Không tìm thấy bài trên tay.', nextTurn: currentTurn};
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return {ok: false, error: 'Lá bài không có trên tay.', nextTurn: currentTurn};
  const card = hand[idx];

  if (card.kind === 'defuse' || card.kind === 'exploding-kitten' || card.kind === 'nope') {
    return {ok: false, error: 'Lá bài này chỉ dùng tự động khi gặp tình huống đặc biệt.', nextTurn: currentTurn};
  }

  // Cat pair steal
  if (isCatCard(card.kind)) {
    const pairIdx = hand.findIndex((c, i) => i !== idx && c.kind === card.kind);
    if (pairIdx === -1) {
      return {ok: false, error: 'Cần có đủ cặp 2 lá mèo giống nhau để cướp bài!', nextTurn: currentTurn};
    }
    const others = state.aliveSlots.filter((s) => s !== slot && (state.hands[s]?.length ?? 0) > 0);
    if (others.length === 0) {
      return {ok: false, error: 'Không có đối thủ nào còn bài để cướp.', nextTurn: currentTurn};
    }
    const victim = targetSlot !== undefined && others.includes(targetSlot) ? targetSlot : others[0];
    // Remove pair (remove higher index first)
    const hi = Math.max(idx, pairIdx);
    const lo = Math.min(idx, pairIdx);
    state.discardPile.push(hand.splice(hi, 1)[0], hand.splice(lo, 1)[0]);
    const vHand = state.hands[victim];
    const stolen = vHand.splice(crypto.randomInt(0, vHand.length), 1)[0];
    if (stolen) hand.push(stolen);
    state.lastAction = `${nickname} đánh cặp mèo giống nhau, cướp 1 lá bài của ${getNick(victim)}!`;
    return {ok: true, nextTurn: currentTurn};
  }

  hand.splice(idx, 1);
  state.discardPile.push(card);
  state.peekCards[slot] = null;

  if (card.kind === 'skip') {
    state.turnsRemaining -= 1;
    if (state.turnsRemaining <= 0) {
      state.turnsRemaining = 1;
      const nt = nextAliveSlot(state.aliveSlots, slot);
      state.lastAction = `${nickname} đánh Bỏ Lượt (Skip) — Không cần rút bài!`;
      return {ok: true, nextTurn: nt};
    }
    state.lastAction = `${nickname} dùng Bỏ Lượt — Còn ${state.turnsRemaining} lượt phải rút.`;
    return {ok: true, nextTurn: currentTurn};
  }

  if (card.kind === 'attack') {
    const nt = nextAliveSlot(state.aliveSlots, slot);
    const carry = state.turnsRemaining > 1 ? state.turnsRemaining : 0;
    state.turnsRemaining = carry + 2;
    state.lastAction = `${nickname} Tấn Công ${getNick(nt)} — phải rút ${state.turnsRemaining} lượt!`;
    return {ok: true, nextTurn: nt};
  }

  if (card.kind === 'shuffle') {
    state.deck = shuffle(state.deck);
    state.lastAction = `${nickname} đã xào trộn lại chồng bài!`;
    return {ok: true, nextTurn: currentTurn};
  }

  if (card.kind === 'see-future') {
    state.peekCards[slot] = state.deck.slice(-3).reverse();
    state.lastAction = `${nickname} đang soi trước 3 lá trên cùng chồng bài!`;
    return {ok: true, nextTurn: currentTurn};
  }

  if (card.kind === 'favor') {
    const others = state.aliveSlots.filter((s) => s !== slot && (state.hands[s]?.length ?? 0) > 0);
    if (others.length > 0) {
      const victim = targetSlot !== undefined && others.includes(targetSlot) ? targetSlot : others[crypto.randomInt(0, others.length)];
      const vHand = state.hands[victim];
      const taken = vHand.splice(crypto.randomInt(0, vHand.length), 1)[0];
      if (taken) hand.push(taken);
      state.lastAction = `${nickname} dùng Xin Bài (Favor) từ ${getNick(victim)}!`;
    } else {
      state.lastAction = `${nickname} dùng Xin Bài nhưng không ai còn bài.`;
    }
    return {ok: true, nextTurn: currentTurn};
  }

  return {ok: true, nextTurn: currentTurn};
}

export function applyEkDrawCard(
  state: InternalExplodingKittensState,
  currentTurn: RoomSlot,
  slot: RoomSlot,
  nickname: string,
): {ok: boolean; error?: string; nextTurn: RoomSlot; finished: boolean; winner: RoomSlot | null; reason: string | null} {
  if (state.pendingDefuseSlot !== null) {
    return {ok: false, error: 'Đang chờ đặt lại lá Mèo Nổ.', nextTurn: currentTurn, finished: false, winner: null, reason: null};
  }
  if (currentTurn !== slot) {
    return {ok: false, error: 'Chưa đến lượt của bạn.', nextTurn: currentTurn, finished: false, winner: null, reason: null};
  }
  state.peekCards[slot] = null;
  const drawn = state.deck.pop();
  if (!drawn) {
    const nt = nextAliveSlot(state.aliveSlots, slot);
    return {ok: true, nextTurn: nt, finished: false, winner: null, reason: null};
  }

  const hand = state.hands[slot] ?? [];
  if (drawn.kind === 'exploding-kitten') {
    const defuseIdx = hand.findIndex((c) => c.kind === 'defuse');
    if (defuseIdx !== -1) {
      const defuse = hand.splice(defuseIdx, 1)[0];
      state.discardPile.push(defuse);
      state.pendingDefuseSlot = slot;
      state.lastAction = `${nickname} rút trúng MÈO NỔ 💣 nhưng đã GỠ BOM thành công! Hãy giấu lại vào chồng bài.`;
      return {ok: true, nextTurn: currentTurn, finished: false, winner: null, reason: null};
    }

    // BOOM! Player eliminated
    state.discardPile.push(drawn);
    state.aliveSlots = state.aliveSlots.filter((s) => s !== slot);
    state.turnsRemaining = 1;
    state.lastAction = `💥 BÙM! ${nickname} rút trúng Mèo Nổ mà không có Gỡ Bom — Bị loại!`;
    if (state.aliveSlots.length <= 1) {
      return {
        ok: true,
        nextTurn: state.aliveSlots[0] ?? slot,
        finished: true,
        winner: state.aliveSlots[0] ?? slot,
        reason: `Người sống sót cuối cùng trong ván Mèo Nổ!`,
      };
    }
    return {ok: true, nextTurn: nextAliveSlot(state.aliveSlots, slot), finished: false, winner: null, reason: null};
  }

  hand.push(drawn);
  state.turnsRemaining -= 1;
  if (state.turnsRemaining <= 0) {
    state.turnsRemaining = 1;
    const nt = nextAliveSlot(state.aliveSlots, slot);
    state.lastAction = `${nickname} rút 1 lá an toàn và kết thúc lượt.`;
    return {ok: true, nextTurn: nt, finished: false, winner: null, reason: null};
  }
  state.lastAction = `${nickname} rút 1 lá an toàn — Vẫn còn ${state.turnsRemaining} lượt rút!`;
  return {ok: true, nextTurn: currentTurn, finished: false, winner: null, reason: null};
}

export function applyEkDefuseInsert(
  state: InternalExplodingKittensState,
  slot: RoomSlot,
  positionFromTop: number,
  nickname: string,
): {ok: boolean; error?: string; nextTurn: RoomSlot} {
  if (state.pendingDefuseSlot !== slot) {
    return {ok: false, error: 'Bạn không có Mèo Nổ cần giấu lại.', nextTurn: slot};
  }
  const safeOffset = Math.max(0, Math.min(state.deck.length, Math.floor(positionFromTop)));
  const insertAt = Math.max(0, state.deck.length - safeOffset);
  state.deck.splice(insertAt, 0, makeCard('exploding-kitten'));
  state.pendingDefuseSlot = null;

  state.turnsRemaining -= 1;
  if (state.turnsRemaining <= 0) {
    state.turnsRemaining = 1;
    const nt = nextAliveSlot(state.aliveSlots, slot);
    state.lastAction = `${nickname} đã bí mật nhét lại Mèo Nổ vào chồng bài!`;
    return {ok: true, nextTurn: nt};
  }
  state.lastAction = `${nickname} đã giấu lại Mèo Nổ (còn ${state.turnsRemaining} lượt rút).`;
  return {ok: true, nextTurn: slot};
}

export function stepEkBot(
  state: InternalExplodingKittensState,
  botSlot: RoomSlot,
  nickname: string,
  getNick: (s: RoomSlot) => string,
): {acted: boolean; nextTurn: RoomSlot; finished: boolean; winner: RoomSlot | null; reason: string | null} {
  if (state.pendingDefuseSlot === botSlot) {
    const pos = crypto.randomInt(0, state.deck.length + 1);
    const r = applyEkDefuseInsert(state, botSlot, pos, nickname);
    return {acted: true, nextTurn: r.nextTurn, finished: false, winner: null, reason: null};
  }

  const hand = state.hands[botSlot] ?? [];
  const skipCard = hand.find((c) => c.kind === 'skip');
  const attackCard = hand.find((c) => c.kind === 'attack');
  const shuffleCard = hand.find((c) => c.kind === 'shuffle');
  const peekCard = hand.find((c) => c.kind === 'see-future');

  const topIsBomb = state.deck.length > 0 && state.deck[state.deck.length - 1].kind === 'exploding-kitten';
  if (topIsBomb && skipCard) {
    const r = applyEkPlayCard(state, botSlot, botSlot, skipCard.id, nickname, undefined, getNick);
    return {acted: true, nextTurn: r.nextTurn, finished: false, winner: null, reason: null};
  }
  if (topIsBomb && attackCard) {
    const r = applyEkPlayCard(state, botSlot, botSlot, attackCard.id, nickname, undefined, getNick);
    return {acted: true, nextTurn: r.nextTurn, finished: false, winner: null, reason: null};
  }
  if (topIsBomb && shuffleCard) {
    const r = applyEkPlayCard(state, botSlot, botSlot, shuffleCard.id, nickname, undefined, getNick);
    return {acted: true, nextTurn: r.nextTurn, finished: false, winner: null, reason: null};
  }
  if (peekCard && Math.random() < 0.25) {
    const r = applyEkPlayCard(state, botSlot, botSlot, peekCard.id, nickname, undefined, getNick);
    return {acted: true, nextTurn: r.nextTurn, finished: false, winner: null, reason: null};
  }
  const drawRes = applyEkDrawCard(state, botSlot, botSlot, nickname);
  return {acted: true, ...drawRes};
}

export function toPublicExplodingKittensState(
  state: InternalExplodingKittensState,
  viewerSlot: RoomSlot,
): ExplodingKittensPublicState {
  const handCounts: Record<number, number> = {};
  for (const s of state.activeSlots) {
    handCounts[s] = state.hands[s]?.length ?? 0;
  }
  return {
    activeSlots: [...state.activeSlots],
    aliveSlots: [...state.aliveSlots],
    deckCount: state.deck.length,
    turnsRemaining: state.turnsRemaining,
    topDiscard: state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1] : null,
    discardCount: state.discardPile.length,
    handCounts,
    myHand: [...(state.hands[viewerSlot] ?? [])],
    pendingDefuseSlot: state.pendingDefuseSlot,
    peekCards: state.peekCards[viewerSlot] ? [...(state.peekCards[viewerSlot] as EkCard[])] : null,
    lastAction: state.lastAction,
  };
}
