import crypto from 'crypto';
import type {
  LudoState,
  RoomSlot,
  TruthOrDareState,
  UnoCard,
  UnoCardKind,
  UnoColor,
  UnoPublicState,
} from './src/types/hub.ts';

// --- INTERNAL UNO STATE (KEEPS HANDS & DECK SECRET ON SERVER) ---
export interface InternalUnoState {
  activeSlots: RoomSlot[];
  direction: 1 | -1;
  currentColor: UnoColor;
  deck: UnoCard[];
  discardPile: UnoCard[];
  hands: Record<number, UnoCard[]>;
  pendingDrawnCardId: string | null;
  unoAlertSlots: RoomSlot[];
  lastAction: string;
}

export interface InternalTruthOrDareState extends TruthOrDareState {
  usedTruthIdx: number[];
  usedDareIdx: number[];
}

export const LUDO_COLORS: Record<RoomSlot, string> = {
  0: 'Đỏ',
  1: 'Xanh dương',
  2: 'Xanh lá',
  3: 'Vàng',
};

const LUDO_START_OFFSETS: Record<RoomSlot, number> = {
  0: 0,
  1: 10,
  2: 20,
  3: 30,
};

function ludoGlobalIndex(slot: RoomSlot, pos: number): number {
  return (LUDO_START_OFFSETS[slot] + pos) % 40;
}

export function getNextSlot(activeSlots: RoomSlot[], current: RoomSlot, step: 1 | -1 = 1): RoomSlot {
  if (activeSlots.length === 0) return 0;
  const idx = activeSlots.indexOf(current);
  if (idx === -1) return activeSlots[0];
  const nextIdx = (idx + step + activeSlots.length) % activeSlots.length;
  return activeSlots[nextIdx];
}

// ============================================================
// CỜ CÁ NGỰA (LUDO 2-4 NGƯỜI)
// ============================================================
export function createInitialLudo(activeSlots: RoomSlot[]): LudoState {
  const horses: Record<number, [number, number, number, number]> = {};
  for (const s of activeSlots) {
    horses[s] = [-1, -1, -1, -1];
  }
  return {
    activeSlots: [...activeSlots],
    horses,
    dice: null,
    phase: 'roll',
    movableHorseIds: [],
    consecutiveSixes: 0,
    lastAction: 'Ván mới bắt đầu! Đổ 1 hoặc 6 để ra quân.',
  };
}

export function getMovableLudoHorses(state: LudoState, slot: RoomSlot, dice: number): number[] {
  const myHorses = state.horses[slot];
  if (!myHorses) return [];
  const movable: number[] = [];

  for (let i = 0; i < 4; i++) {
    const pos = myHorses[i];
    if (pos === 45) continue; // Already finished
    if (pos === -1) {
      // Can exit barn on 1 or 6 if start square isn't blocked by own horse
      if ((dice === 1 || dice === 6) && !myHorses.some((p, j) => j !== i && p === 0)) {
        movable.push(i);
      }
    } else {
      const target = pos + dice;
      if (target > 45) continue; // Must hit finish exactly
      // Cannot land on own horse unless target is finish (45)
      if (target < 45 && myHorses.some((p, j) => j !== i && p === target)) continue;
      // Vietnamese Cờ Cá Ngựa rule: cannot jump over any horse (own or opponent) on the path!
      let blocked = false;
      for (let step = pos + 1; step < target; step++) {
        if (step <= 39) {
          const gIdx = ludoGlobalIndex(slot, step);
          for (const other of state.activeSlots) {
            const otherHorses = state.horses[other];
            if (!otherHorses) continue;
            if (
              otherHorses.some(
                (p, j) =>
                  !(other === slot && j === i) &&
                  p >= 0 &&
                  p <= 39 &&
                  ludoGlobalIndex(other, p) === gIdx,
              )
            ) {
              blocked = true;
              break;
            }
          }
          if (blocked) break;
        } else if (step >= 40 && step < 45) {
          if (myHorses.some((p, j) => j !== i && p === step)) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) continue;
      movable.push(i);
    }
  }
  return movable;
}

export function applyLudoRoll(
  state: LudoState,
  activeSlots: RoomSlot[],
  currentTurn: RoomSlot,
  slot: RoomSlot,
  nickname: string,
): {ok: boolean; error?: string; nextTurn: RoomSlot; dice?: number} {
  if (currentTurn !== slot) return {ok: false, error: 'Chưa đến lượt của bạn.', nextTurn: currentTurn};
  if (state.phase !== 'roll') return {ok: false, error: 'Hãy chọn quân ngựa để di chuyển.', nextTurn: currentTurn};

  const dice = crypto.randomInt(1, 7);
  state.dice = dice;

  if (dice === 6) {
    state.consecutiveSixes += 1;
  } else {
    state.consecutiveSixes = 0;
  }

  // Classic fun rule: 3 sixes in a row skips turn
  if (state.consecutiveSixes >= 3) {
    state.consecutiveSixes = 0;
    state.movableHorseIds = [];
    state.phase = 'roll';
    state.lastAction = `${nickname} đổ ba lần số 6 liên tiếp — Mất lượt!`;
    return {ok: true, nextTurn: getNextSlot(activeSlots, slot, 1), dice};
  }

  const movable = getMovableLudoHorses(state, slot, dice);
  state.movableHorseIds = movable;

  if (movable.length === 0) {
    state.phase = 'roll';
    if (dice === 6) {
      state.lastAction = `${nickname} đổ được ${dice} nhưng không có quân đi — Đổ lại!`;
      return {ok: true, nextTurn: slot, dice};
    }
    state.lastAction = `${nickname} đổ được ${dice} nhưng chưa đi được nước nào.`;
    return {ok: true, nextTurn: getNextSlot(activeSlots, slot, 1), dice};
  }

  state.phase = 'move';
  state.lastAction = `${nickname} đổ được ${dice} — Chọn quân ngựa sáng đèn để đi!`;
  return {ok: true, nextTurn: slot, dice};
}

export function applyLudoMoveHorse(
  state: LudoState,
  activeSlots: RoomSlot[],
  currentTurn: RoomSlot,
  slot: RoomSlot,
  nickname: string,
  horseId: number,
  getNick: (s: RoomSlot) => string,
): {ok: boolean; error?: string; nextTurn: RoomSlot; won: boolean} {
  if (currentTurn !== slot) {
    return {ok: false, error: 'Chưa đến lượt của bạn.', nextTurn: currentTurn, won: false};
  }
  if (state.phase !== 'move' || state.dice === null) {
    return {ok: false, error: 'Hãy đổ xúc xắc trước khi đi.', nextTurn: currentTurn, won: false};
  }
  if (!state.movableHorseIds.includes(horseId)) {
    return {ok: false, error: 'Quân ngựa này không đi được với số điểm hiện tại.', nextTurn: currentTurn, won: false};
  }

  const myHorses = state.horses[slot];
  const prevPos = myHorses[horseId];
  const dice = state.dice;
  const newPos = prevPos === -1 ? 0 : prevPos + dice;
  myHorses[horseId] = newPos;

  let capturedMsg = '';
  if (newPos >= 0 && newPos <= 39) {
    const gIdx = ludoGlobalIndex(slot, newPos);
    for (const other of activeSlots) {
      if (other === slot) continue;
      const otherHorses = state.horses[other];
      for (let j = 0; j < 4; j++) {
        if (otherHorses[j] >= 0 && otherHorses[j] <= 39 && ludoGlobalIndex(other, otherHorses[j]) === gIdx) {
          otherHorses[j] = -1;
          capturedMsg = ` Đá văng ngựa ${LUDO_COLORS[other]} của ${getNick(other)} về chuồng!`;
        }
      }
    }
  }

  const won = myHorses.every((p) => p === 45);
  state.movableHorseIds = [];
  state.phase = 'roll';

  if (won) {
    state.lastAction = `${nickname} đưa cả 4 quân ngựa ${LUDO_COLORS[slot]} về Đích!`;
    return {ok: true, nextTurn: slot, won: true};
  }

  if (newPos === 45) {
    state.lastAction = `${nickname} đưa thêm 1 quân về Đích!${capturedMsg}`;
  } else if (prevPos === -1) {
    state.lastAction = `${nickname} xuất chuồng 1 quân ngựa ${LUDO_COLORS[slot]}!${capturedMsg}`;
  } else {
    state.lastAction = `${nickname} di chuyển ngựa #${horseId + 1} (${dice} bước).${capturedMsg}`;
  }

  const bonusTurn = dice === 6;
  if (bonusTurn) {
    state.lastAction += ' Thưởng thêm 1 lượt đổ!';
    return {ok: true, nextTurn: slot, won: false};
  }
  return {ok: true, nextTurn: getNextSlot(activeSlots, slot, 1), won: false};
}

// ============================================================
// UNO (2-4 NGƯỜI, SERVER HIDES OPPONENTS' HANDS)
// ============================================================
const UNO_COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue'];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = [];
  let seq = 0;
  for (const color of UNO_COLORS) {
    deck.push({id: `u${seq++}`, color, kind: '0'});
    const nums: UnoCardKind[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2'];
    for (const k of nums) {
      deck.push({id: `u${seq++}`, color, kind: k});
      deck.push({id: `u${seq++}`, color, kind: k});
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({id: `u${seq++}`, color: 'wild', kind: 'wild'});
    deck.push({id: `u${seq++}`, color: 'wild', kind: 'wild4'});
  }
  return shuffle(deck);
}

function drawFromUnoDeck(state: InternalUnoState, count: number): UnoCard[] {
  const drawn: UnoCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discardPile.length <= 1) break;
      const top = state.discardPile.pop()!;
      state.deck = shuffle(state.discardPile);
      state.discardPile = [top];
    }
    const card = state.deck.pop();
    if (card) drawn.push(card);
  }
  return drawn;
}

export function isUnoCardPlayable(card: UnoCard, top: UnoCard | null, currentColor: UnoColor): boolean {
  if (card.color === 'wild') return true;
  if (!top) return true;
  if (card.color === currentColor) return true;
  if (card.kind === top.kind) return true;
  return false;
}

export function createInitialUno(activeSlots: RoomSlot[]): InternalUnoState {
  const deck = buildUnoDeck();
  const hands: Record<number, UnoCard[]> = {};
  for (const s of activeSlots) {
    hands[s] = [];
  }
  for (let r = 0; r < 7; r++) {
    for (const s of activeSlots) {
      const c = deck.pop();
      if (c) hands[s].push(c);
    }
  }
  // Pick a non-wild starting card
  let firstIdx = deck.length - 1;
  while (firstIdx >= 0 && deck[firstIdx].color === 'wild') {
    firstIdx -= 1;
  }
  const starter = firstIdx >= 0 ? deck.splice(firstIdx, 1)[0] : deck.pop()!;
  const currentColor: UnoColor = starter.color === 'wild' ? 'red' : starter.color;

  return {
    activeSlots: [...activeSlots],
    direction: 1,
    currentColor,
    deck,
    discardPile: [starter],
    hands,
    pendingDrawnCardId: null,
    unoAlertSlots: [],
    lastAction: 'Đã chia 7 lá mỗi người. Đến lượt người đi đầu tiên!',
  };
}

export function toPublicUnoState(state: InternalUnoState, viewerSlot: RoomSlot): UnoPublicState {
  const handCounts: Record<number, number> = {};
  for (const s of state.activeSlots) {
    handCounts[s] = state.hands[s]?.length ?? 0;
  }
  return {
    activeSlots: [...state.activeSlots],
    direction: state.direction,
    currentColor: state.currentColor,
    discardTop: state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1] : null,
    deckCount: state.deck.length,
    handCounts,
    myHand: state.hands[viewerSlot] ? [...state.hands[viewerSlot]] : [],
    pendingDrawnCardId: state.pendingDrawnCardId,
    unoAlertSlots: [...state.unoAlertSlots],
    lastAction: state.lastAction,
  };
}

const COLOR_VN: Record<UnoColor, string> = {
  red: 'Đỏ',
  yellow: 'Vàng',
  green: 'Xanh lá',
  blue: 'Xanh dương',
};

const KIND_VN: Record<UnoCardKind, string> = {
  '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
  '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  skip: 'Cấm lượt',
  reverse: 'Đổi chiều',
  draw2: '+2 lá',
  wild: 'Đổi màu',
  wild4: '+4 Đổi màu',
};

export function applyUnoPlayCard(
  state: InternalUnoState,
  activeSlots: RoomSlot[],
  currentTurn: RoomSlot,
  slot: RoomSlot,
  nickname: string,
  cardId: string,
  chosenColor: unknown,
  getNick: (s: RoomSlot) => string,
): {ok: boolean; error?: string; nextTurn: RoomSlot; won: boolean} {
  if (currentTurn !== slot) {
    return {ok: false, error: 'Chưa đến lượt đánh bài của bạn.', nextTurn: currentTurn, won: false};
  }
  const hand = state.hands[slot];
  if (!hand) return {ok: false, error: 'Không tìm thấy bài trên tay.', nextTurn: currentTurn, won: false};
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return {ok: false, error: 'Lá bài không nằm trong tay bạn.', nextTurn: currentTurn, won: false};

  if (state.pendingDrawnCardId && state.pendingDrawnCardId !== cardId) {
    return {ok: false, error: 'Bạn chỉ có thể đánh lá vừa rút hoặc nhấn Qua lượt.', nextTurn: currentTurn, won: false};
  }

  const card = hand[idx];
  const top = state.discardPile[state.discardPile.length - 1] ?? null;
  if (!isUnoCardPlayable(card, top, state.currentColor)) {
    return {ok: false, error: 'Lá bài không cùng màu hoặc cùng số/hiệu ứng!', nextTurn: currentTurn, won: false};
  }

  let nextColor: UnoColor = state.currentColor;
  if (card.color === 'wild') {
    const validColors: UnoColor[] = ['red', 'yellow', 'green', 'blue'];
    if (typeof chosenColor !== 'string' || !validColors.includes(chosenColor as UnoColor)) {
      return {ok: false, error: 'Hãy chọn một màu mới cho lá đổi màu.', nextTurn: currentTurn, won: false};
    }
    nextColor = chosenColor as UnoColor;
  } else {
    nextColor = card.color;
  }

  hand.splice(idx, 1);
  state.discardPile.push(card);
  state.currentColor = nextColor;
  state.pendingDrawnCardId = null;

  // Update UNO alert
  state.unoAlertSlots = state.unoAlertSlots.filter((s) => s !== slot);
  if (hand.length === 1) {
    state.unoAlertSlots.push(slot);
  }

  if (hand.length === 0) {
    state.lastAction = `${nickname} đánh hết bài và hô UNO CHIẾN THẮNG!`;
    return {ok: true, nextTurn: slot, won: true};
  }

  const cardLabel = card.color === 'wild'
    ? `${KIND_VN[card.kind]} (${COLOR_VN[nextColor]})`
    : `${KIND_VN[card.kind]} ${COLOR_VN[card.color]}`;

  let nextTurn = getNextSlot(activeSlots, slot, state.direction);
  let extra = '';

  if (card.kind === 'reverse') {
    state.direction = state.direction === 1 ? -1 : 1;
    if (activeSlots.length === 2) {
      // In 2-player UNO, Reverse acts like Skip
      nextTurn = slot;
      extra = ' — Đổi chiều & đi tiếp!';
    } else {
      nextTurn = getNextSlot(activeSlots, slot, state.direction);
      extra = ' — Đổi chiều vòng đánh!';
    }
  } else if (card.kind === 'skip') {
    const skipped = nextTurn;
    nextTurn = getNextSlot(activeSlots, skipped, state.direction);
    extra = ` — ${getNick(skipped)} bị bỏ lượt!`;
  } else if (card.kind === 'draw2') {
    const victim = nextTurn;
    const drew = drawFromUnoDeck(state, 2);
    state.hands[victim]?.push(...drew);
    state.unoAlertSlots = state.unoAlertSlots.filter((s) => s !== victim);
    nextTurn = getNextSlot(activeSlots, victim, state.direction);
    extra = ` — ${getNick(victim)} rút 2 lá & mất lượt!`;
  } else if (card.kind === 'wild4') {
    const victim = nextTurn;
    const drew = drawFromUnoDeck(state, 4);
    state.hands[victim]?.push(...drew);
    state.unoAlertSlots = state.unoAlertSlots.filter((s) => s !== victim);
    nextTurn = getNextSlot(activeSlots, victim, state.direction);
    extra = ` — ${getNick(victim)} rút 4 lá & mất lượt!`;
  }

  const unoShout = hand.length === 1 ? ' (UNO! Còn 1 lá!)' : '';
  state.lastAction = `${nickname} đánh ${cardLabel}${extra}${unoShout}`;
  return {ok: true, nextTurn, won: false};
}

export function applyUnoDrawCard(
  state: InternalUnoState,
  activeSlots: RoomSlot[],
  currentTurn: RoomSlot,
  slot: RoomSlot,
  nickname: string,
): {ok: boolean; error?: string; nextTurn: RoomSlot} {
  if (currentTurn !== slot) {
    return {ok: false, error: 'Chưa đến lượt của bạn.', nextTurn: currentTurn};
  }
  if (state.pendingDrawnCardId) {
    return {ok: false, error: 'Bạn đã rút bài rồi! Đánh lá đó hoặc bấm Qua lượt.', nextTurn: currentTurn};
  }
  const drawn = drawFromUnoDeck(state, 1);
  if (drawn.length === 0) {
    state.lastAction = 'Bộ bài đã cạn, chuyển lượt tiếp theo.';
    return {ok: true, nextTurn: getNextSlot(activeSlots, slot, state.direction)};
  }
  const card = drawn[0];
  state.hands[slot].push(card);
  state.unoAlertSlots = state.unoAlertSlots.filter((s) => s !== slot);

  const top = state.discardPile[state.discardPile.length - 1] ?? null;
  if (isUnoCardPlayable(card, top, state.currentColor)) {
    state.pendingDrawnCardId = card.id;
    state.lastAction = `${nickname} vừa rút 1 lá có thể đánh ngay hoặc qua lượt.`;
    return {ok: true, nextTurn: slot};
  }
  state.lastAction = `${nickname} rút 1 lá và chuyển lượt.`;
  return {ok: true, nextTurn: getNextSlot(activeSlots, slot, state.direction)};
}

export function applyUnoPassTurn(
  state: InternalUnoState,
  activeSlots: RoomSlot[],
  currentTurn: RoomSlot,
  slot: RoomSlot,
  nickname: string,
): {ok: boolean; error?: string; nextTurn: RoomSlot} {
  if (currentTurn !== slot) {
    return {ok: false, error: 'Chưa đến lượt của bạn.', nextTurn: currentTurn};
  }
  if (!state.pendingDrawnCardId) {
    return {ok: false, error: 'Hãy rút bài trước khi qua lượt.', nextTurn: currentTurn};
  }
  state.pendingDrawnCardId = null;
  state.lastAction = `${nickname} giữ lá vừa rút và qua lượt.`;
  return {ok: true, nextTurn: getNextSlot(activeSlots, slot, state.direction)};
}

// ============================================================
// THẬT HAY THÁCH (TRUTH OR DARE 2-4 NGƯỜI)
// ============================================================
const TRUTH_PROMPTS: string[] = [
  'Kể tên món ăn bạn từng lén ăn lúc nửa đêm mà không ai biết?',
  'Lần gần nhất bạn cười ra nước mắt là vì chuyện gì?',
  'Nếu được chọn 1 siêu năng lực trong 24 giờ, bạn sẽ chọn gì?',
  'Bạn sợ nhất điều gì tưởng chừng rất nhỏ bé (như con gián, bóng tối...)?',
  'Món quà ý nghĩa nhất bạn từng nhận được là gì?',
  'Thói quen dễ thương hoặc kỳ lạ nhất của bạn khi ở một mình?',
  'Bạn đã bao giờ nhắn nhầm tin nhắn cho người khác chưa? Kể lại đi!',
  'Nếu được đi du lịch miễn phí ngay ngày mai, bạn chọn đi đâu?',
  'Biệt danh thời thơ ấu buồn cười nhất của bạn là gì?',
  'Bài hát nào bạn nghe đi nghe lại cả trăm lần vẫn không chán?',
  'Bạn nghĩ ấn tượng đầu tiên của mọi người về mình là gì?',
  'Kỷ niệm đáng nhớ nhất với nhóm bạn thân của bạn là gì?',
  'Bộ phim nào khiến bạn xem xong vẫn nghĩ mãi suốt cả tuần?',
  'Bạn có bí quyết gì mỗi khi muốn xả stress nhanh nhất?',
  'Điều dũng cảm nhất bạn từng tự mình làm trong năm qua?',
  'Nếu phải ăn đúng 1 món suốt 1 tháng, bạn chọn món nào?',
  'Người bạn muốn cảm ơn nhất ngay lúc này là ai và vì sao?',
  'Lần gần nhất bạn nói "chắc chắn 5 phút nữa tới" nhưng thật ra mới ngủ dậy?',
  'Bạn thích buổi sáng tinh mơ hay buổi tối yên tĩnh hơn?',
  'Một kỹ năng mới bạn rất muốn học trong năm 2027?',
  'Trong phòng này, theo bạn ai là người hay thả thính/đùa vui nhất?',
  'Lần mua sắm online nào bạn cảm thấy "hối hận nhưng buồn cười" nhất?',
  'Mùi hương nào khiến bạn thấy bình yên ngay lập tức?',
  'Ước mơ hồi bé của bạn là làm nghề gì?',
];

const DARE_PROMPTS: string[] = [
  'Nói 1 câu khen thật lòng dành cho từng người đang chơi trong phòng!',
  'Đọc nhanh câu líu lưỡi "Nồi đồng nấu ốc, nồi đất nấu ếch" 3 lần liên tiếp!',
  'Bắt chước tiếng mèo kêu Mochi thật đáng yêu trong 5 giây!',
  'Tạo một biểu cảm selfie siêu ngầu hoặc siêu cute trong 5 giây!',
  'Gõ 1 câu thơ 2 dòng ngẫu hứng tặng người ở lượt trước bạn!',
  'Hát ngân nga giai điệu 1 bài hát thiếu nhi bất kỳ mà bạn nhớ!',
  'Uống ngay 1 ngụm nước lọc rồi hít thở sâu 3 lần thật thư giãn!',
  'Kể tên 5 món ăn vặt bắt đầu bằng âm "B" trong vòng 10 giây!',
  'Xoay cổ và vươn vai thật thoải mái trong 10 giây để bớt mỏi!',
  'Giả giọng MC truyền hình giới thiệu một trận đấu MochiChill siêu kịch tính!',
  'Gửi lời chúc may mắn thật ấm áp đến người bên trái vòng chơi!',
  'Đếm ngược từ 20 về 1 theo nhịp rap vui nhộn!',
  'Tạo 1 cái tên ban nhạc siêu lầy cho tất cả người chơi trong phòng!',
  'Cười ha hả kiểu nhân vật hoạt hình vui tính trong 4 giây!',
  'Kể 3 điều tốt đẹp bạn thích nhất về ngày hôm nay!',
  'Mô tả bộ phim yêu thích bằng đúng 3 từ để mọi người đoán!',
  'Nhắm mắt 5 giây và đoán xem hiện giờ đang là mấy giờ phút!',
  'Kể 1 câu chuyện cười ngắn nhất bạn từng nghe!',
  'Chọn 1 người trong phòng và cùng đặt tên đôi ngộ nghĩnh cho cả hai!',
  'Thử không chớp mắt lâu nhất có thể (hoặc 10 giây vui vẻ)!',
  'Đọc 1 khẩu hiệu cổ vũ siêu năng lượng cho cả phòng!',
  'Nói "Mình dễ thương nhất hôm nay" bằng giọng thật nghiêm túc!',
  'Kể nhanh 4 loại trái cây màu vàng trong vòng 8 giây!',
  'Thả tim trên màn hình hoặc giơ tay làm biểu tượng trái tim 3 giây!',
];

export function createInitialTruthOrDare(activeSlots: RoomSlot[]): InternalTruthOrDareState {
  const scores: Record<number, number> = {};
  for (const s of activeSlots) {
    scores[s] = 0;
  }
  return {
    activeSlots: [...activeSlots],
    scores,
    phase: 'choose',
    currentChoice: null,
    currentPrompt: null,
    round: 1,
    maxRounds: Math.max(8, activeSlots.length * 4),
    history: [],
    usedTruthIdx: [],
    usedDareIdx: [],
    lastAction: 'Chạm "Thật" hoặc "Thách" để lật thẻ câu hỏi!',
  };
}

export function toPublicTruthOrDareState(state: InternalTruthOrDareState): TruthOrDareState {
  return {
    activeSlots: [...state.activeSlots],
    scores: {...state.scores},
    phase: state.phase,
    currentChoice: state.currentChoice,
    currentPrompt: state.currentPrompt,
    round: state.round,
    maxRounds: state.maxRounds,
    history: [...state.history],
    lastAction: state.lastAction,
  };
}

function drawPrompt(bank: string[], used: number[]): string {
  if (used.length >= bank.length) used.length = 0;
  const available: number[] = [];
  for (let i = 0; i < bank.length; i++) {
    if (!used.includes(i)) available.push(i);
  }
  const pick = available[crypto.randomInt(0, available.length)];
  used.push(pick);
  return bank[pick];
}

export function applyTruthOrDareChoice(
  state: InternalTruthOrDareState,
  currentTurn: RoomSlot,
  slot: RoomSlot,
  nickname: string,
  choice: 'truth' | 'dare',
): {ok: boolean; error?: string} {
  if (currentTurn !== slot) return {ok: false, error: 'Chưa đến lượt chọn của bạn.'};
  if (state.phase !== 'choose') return {ok: false, error: 'Hãy hoàn thành hoặc bỏ qua câu hỏi hiện tại trước.'};

  state.currentChoice = choice;
  state.currentPrompt = choice === 'truth'
    ? drawPrompt(TRUTH_PROMPTS, state.usedTruthIdx)
    : drawPrompt(DARE_PROMPTS, state.usedDareIdx);
  state.phase = 'reveal';
  state.lastAction = `${nickname} đã chọn ${choice === 'truth' ? 'THẬT' : 'THÁCH'}!`;
  return {ok: true};
}

export function applyTruthOrDareResolve(
  state: InternalTruthOrDareState,
  activeSlots: RoomSlot[],
  currentTurn: RoomSlot,
  slot: RoomSlot,
  nickname: string,
  completed: boolean,
): {ok: boolean; error?: string; nextTurn: RoomSlot; finished: boolean; winner: RoomSlot | 'draw' | null; reason?: string} {
  if (currentTurn !== slot) {
    return {ok: false, error: 'Chưa đến lượt của bạn.', nextTurn: currentTurn, finished: false, winner: null};
  }
  if (state.phase !== 'reveal' || !state.currentPrompt || !state.currentChoice) {
    return {ok: false, error: 'Hãy chọn Thật hoặc Thách trước.', nextTurn: currentTurn, finished: false, winner: null};
  }

  if (completed) {
    state.scores[slot] = (state.scores[slot] || 0) + 1;
  }

  state.history.unshift({
    slot,
    nickname,
    choice: state.currentChoice,
    prompt: state.currentPrompt,
    completed,
    at: new Date().toISOString(),
  });
  state.history = state.history.slice(0, 12);

  state.currentChoice = null;
  state.currentPrompt = null;
  state.phase = 'choose';
  state.lastAction = completed
    ? `${nickname} đã hoàn thành thử thách (+1 điểm)!`
    : `${nickname} đã bỏ qua lượt này.`;

  if (state.round >= state.maxRounds) {
    let bestScore = -1;
    let winners: RoomSlot[] = [];
    for (const s of activeSlots) {
      const sc = state.scores[s] || 0;
      if (sc > bestScore) {
        bestScore = sc;
        winners = [s];
      } else if (sc === bestScore) {
        winners.push(s);
      }
    }
    const winner: RoomSlot | 'draw' = winners.length === 1 ? winners[0] : 'draw';
    return {
      ok: true,
      nextTurn: slot,
      finished: true,
      winner,
      reason: `Hết ${state.maxRounds} lượt — Điểm cao nhất: ${bestScore}đ!`,
    };
  }

  state.round += 1;
  return {
    ok: true,
    nextTurn: getNextSlot(activeSlots, slot, 1),
    finished: false,
    winner: null,
  };
}
