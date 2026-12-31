import crypto from 'crypto';
import type {WebSocket} from 'ws';

export type ZooRoomType = 'private' | 'shared' | 'public-lowperf';

export interface ZooRoomMeta {
  code: string;
  title: string;
  roomType: ZooRoomType;
  maxPlayers: number;
  hasPassword: boolean;
  allowInvite: boolean;
  lowPerf: boolean;
}

export interface ZooRoomSummary extends ZooRoomMeta {
  playerCount: number;
}

export interface ZooMember {
  id: string;
  name: string;
  color: string;
  skinId: string;
  x: number;
  z: number;
  yaw: number;
  sitting?: boolean;
  score: number;
  rareCount: number;
  onFootMeters: number;
  emote?: string;
  emoteAt?: number;
  ws: WebSocket;
}

export interface ZooChatRecord {
  id: string;
  fromId: string;
  fromName: string;
  fromColor: string;
  text: string;
  dist: number;
  at: number;
}

export interface ZooSharedPin {
  id: string;
  byName: string;
  label: string;
  kind: 'shelter' | 'shade' | 'animal';
  x: number;
  z: number;
  createdAt: number;
}

export interface ZooRoom {
  code: string;
  title: string;
  roomType: ZooRoomType;
  maxPlayers: number;
  passwordHash: string | null; // salted scrypt hash "saltHex:hashHex", never leaked to client
  allowInvite: boolean;
  lowPerf: boolean;
  persistent?: boolean;
  createdAt: number;
  members: Map<string, ZooMember>;
  pins: ZooSharedPin[];
  chatHistory: ZooChatRecord[];
}

const zooRooms = new Map<string, ZooRoom>();
const MAX_CHAT_HISTORY = 40;
const PUBLIC_MAX_PLAYERS = 24;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash) return true;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hex] = parts;
  if (!salt || !hex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 32);
    const expected = Buffer.from(hex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function normalizeRoomCode(raw: unknown, fallbackPrefix = 'ZOO'): string {
  const clean = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 12);
  if (clean) return clean;
  const rnd = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${fallbackPrefix}${rnd}`;
}

function clampTeamCapacity(raw: unknown, fallback = 6): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(2, Math.min(10, Math.round(n)));
}

function getRoomMeta(room: ZooRoom): ZooRoomMeta {
  return {
    code: room.code,
    title: room.title,
    roomType: room.roomType,
    maxPlayers: room.maxPlayers,
    hasPassword: Boolean(room.passwordHash),
    allowInvite: room.allowInvite,
    lowPerf: room.lowPerf,
  };
}

function ensureDefaultPublicRooms(): void {
  if (!zooRooms.has('SGZOO')) {
    zooRooms.set('SGZOO', {
      code: 'SGZOO',
      title: 'Sảnh Công Cộng Thảo Cầm Viên (24P)',
      roomType: 'public-lowperf',
      maxPlayers: PUBLIC_MAX_PLAYERS,
      passwordHash: null,
      allowInvite: false,
      lowPerf: true,
      persistent: true,
      createdAt: Date.now(),
      members: new Map(),
      pins: [],
      chatHistory: [],
    });
  }
}

ensureDefaultPublicRooms();

export function listZooRooms(): ZooRoomSummary[] {
  ensureDefaultPublicRooms();
  const order: Record<ZooRoomType, number> = {
    'public-lowperf': 0,
    shared: 1,
    private: 2,
  };
  return Array.from(zooRooms.values())
    .sort((a, b) => {
      if (order[a.roomType] !== order[b.roomType]) {
        return order[a.roomType] - order[b.roomType];
      }
      return b.members.size - a.members.size || a.createdAt - b.createdAt;
    })
    .map((r) => ({
      ...getRoomMeta(r),
      playerCount: r.members.size,
    }));
}

function serializeMembers(room: ZooRoom) {
  return Array.from(room.members.values()).map((m) => ({
    id: m.id,
    name: m.name,
    color: m.color,
    skinId: m.skinId,
    x: m.x,
    z: m.z,
    yaw: m.yaw,
    sitting: Boolean(m.sitting),
    score: m.score,
    rareCount: m.rareCount,
    onFootMeters: m.onFootMeters,
    emote: m.emote,
    emoteAt: m.emoteAt,
  }));
}

function broadcast(room: ZooRoom, payload: Record<string, unknown>, excludeId?: string) {
  const raw = JSON.stringify(payload);
  for (const m of room.members.values()) {
    if (excludeId && m.id === excludeId) continue;
    if (m.ws.readyState === 1) {
      try {
        m.ws.send(raw);
      } catch {
        // ignore closed socket
      }
    }
  }
}

function createZooRoomRecord(opts: {
  code: string;
  title?: string;
  roomType: ZooRoomType;
  maxPlayers?: number;
  password?: string;
}): ZooRoom {
  const isPublicLowPerf = opts.roomType === 'public-lowperf' || opts.code.startsWith('SGZOO');
  const roomType: ZooRoomType = isPublicLowPerf ? 'public-lowperf' : opts.roomType;
  const maxPlayers = roomType === 'public-lowperf' ? PUBLIC_MAX_PLAYERS : clampTeamCapacity(opts.maxPlayers, 6);
  const rawPass = typeof opts.password === 'string' ? opts.password.trim().slice(0, 48) : '';
  const finalType: ZooRoomType = roomType === 'private' && !rawPass ? 'shared' : roomType;
  const defaultTitle =
    finalType === 'public-lowperf'
      ? `Phòng Công Cộng ${opts.code} (${PUBLIC_MAX_PLAYERS}P)`
      : finalType === 'private'
        ? `Phòng Riêng ${opts.code}`
        : `Phòng Chung ${opts.code}`;
  return {
    code: opts.code,
    title: String(opts.title || defaultTitle).trim().slice(0, 40) || defaultTitle,
    roomType: finalType,
    maxPlayers,
    passwordHash: finalType === 'private' && rawPass ? hashPassword(rawPass) : null,
    allowInvite: finalType !== 'public-lowperf',
    lowPerf: finalType === 'public-lowperf',
    persistent: opts.code === 'SGZOO',
    createdAt: Date.now(),
    members: new Map(),
    pins: [],
    chatHistory: [],
  };
}

export interface ZooSocketBinding {
  roomCode: string | null;
  memberId: string | null;
}

function joinValidatedRoom(
  ws: WebSocket,
  binding: ZooSocketBinding,
  room: ZooRoom,
  msg: Record<string, unknown>,
) {
  const name = String(msg.name || 'Du khách').trim().slice(0, 24) || 'Du khách';
  const color = String(msg.color || '#10B981').slice(0, 16);
  const skinId = String(msg.skinId || 'explorer-m').replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'explorer-m';
  const memberId = String(msg.memberId || `p_${Math.random().toString(36).slice(2, 9)}`);

  if (!room.members.has(memberId) && room.members.size >= room.maxPlayers) {
    ws.send(
      JSON.stringify({
        type: 'zoo:error',
        code: 'ROOM_FULL',
        roomCode: room.code,
        error: `Phòng ${room.code} đã đầy (${room.members.size}/${room.maxPlayers} người chơi).`,
      }),
    );
    return;
  }

  // Leave prior room if switching
  if (binding.roomCode && binding.memberId && (binding.roomCode !== room.code || binding.memberId !== memberId)) {
    handleZooDisconnect(binding);
  }

  const member: ZooMember = {
    id: memberId,
    name,
    color,
    skinId,
    x: typeof msg.x === 'number' ? msg.x : 0,
    z: typeof msg.z === 'number' ? msg.z : 106,
    yaw: typeof msg.yaw === 'number' ? msg.yaw : Math.PI,
    sitting: Boolean(msg.sitting),
    score: typeof msg.score === 'number' ? msg.score : 0,
    rareCount: typeof msg.rareCount === 'number' ? msg.rareCount : 0,
    onFootMeters: typeof msg.onFootMeters === 'number' ? msg.onFootMeters : 0,
    ws,
  };
  room.members.set(memberId, member);
  binding.roomCode = room.code;
  binding.memberId = memberId;

  const meta = getRoomMeta(room);
  ws.send(
    JSON.stringify({
      type: 'zoo:state',
      roomCode: room.code,
      roomMeta: meta,
      selfId: memberId,
      members: serializeMembers(room),
      pins: room.pins.slice(-12),
      chatHistory: room.chatHistory.slice(-MAX_CHAT_HISTORY),
    }),
  );
  broadcast(
    room,
    {
      type: 'zoo:presence',
      roomMeta: meta,
      members: serializeMembers(room),
      systemNote: `${name} đã vào ${room.title}!`,
    },
    memberId,
  );
}

export function handleZooMessage(
  ws: WebSocket,
  binding: ZooSocketBinding,
  msg: Record<string, unknown>,
): boolean {
  const type = typeof msg.type === 'string' ? msg.type : '';
  if (!type.startsWith('zoo:')) return false;

  if (type === 'zoo:list-rooms') {
    ws.send(JSON.stringify({type: 'zoo:rooms', rooms: listZooRooms()}));
    return true;
  }

  if (type === 'zoo:create') {
    const requestedType: ZooRoomType =
      msg.roomType === 'private' || msg.roomType === 'shared' || msg.roomType === 'public-lowperf'
        ? msg.roomType
        : 'shared';
    const password = typeof msg.password === 'string' ? msg.password.trim() : '';
    if (requestedType === 'private' && password.length < 2) {
      ws.send(
        JSON.stringify({
          type: 'zoo:error',
          code: 'INVALID_PASSWORD',
          error: 'Phòng riêng cần mật khẩu ít nhất 2 ký tự.',
        }),
      );
      return true;
    }

    const prefix = requestedType === 'public-lowperf' ? 'PUB' : requestedType === 'private' ? 'PRV' : 'SHR';
    let code = normalizeRoomCode(msg.roomCode, prefix);
    if (zooRooms.has(code)) {
      code = normalizeRoomCode(`${code.slice(0, 6)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`, prefix);
    }

    const room = createZooRoomRecord({
      code,
      title: typeof msg.title === 'string' ? msg.title : undefined,
      roomType: requestedType,
      maxPlayers: typeof msg.maxPlayers === 'number' ? msg.maxPlayers : undefined,
      password,
    });
    zooRooms.set(room.code, room);
    joinValidatedRoom(ws, binding, room, msg);
    return true;
  }

  if (type === 'zoo:join') {
    ensureDefaultPublicRooms();
    const code = normalizeRoomCode(msg.roomCode || 'SGZOO', 'SGZOO');
    let room = zooRooms.get(code);
    if (!room) {
      const requestedType: ZooRoomType =
        msg.roomType === 'private' || msg.roomType === 'shared' || msg.roomType === 'public-lowperf'
          ? msg.roomType
          : code.startsWith('SGZOO')
            ? 'public-lowperf'
            : 'shared';
      room = createZooRoomRecord({
        code,
        title: typeof msg.title === 'string' ? msg.title : undefined,
        roomType: requestedType,
        maxPlayers: typeof msg.maxPlayers === 'number' ? msg.maxPlayers : undefined,
        password: typeof msg.password === 'string' ? msg.password : undefined,
      });
      zooRooms.set(code, room);
    } else if (room.passwordHash) {
      const suppliedPassword = typeof msg.password === 'string' ? msg.password.trim() : '';
      if (!verifyPassword(suppliedPassword, room.passwordHash)) {
        ws.send(
          JSON.stringify({
            type: 'zoo:error',
            code: 'WRONG_PASSWORD',
            roomCode: room.code,
            error: suppliedPassword
              ? 'Mật khẩu phòng riêng không đúng!'
              : `Phòng ${room.code} có mật khẩu. Vui lòng nhập mật khẩu để vào.`,
          }),
        );
        return true;
      }
    }

    joinValidatedRoom(ws, binding, room, msg);
    return true;
  }

  if (!binding.roomCode || !binding.memberId) return true;
  const room = zooRooms.get(binding.roomCode);
  if (!room) return true;
  const self = room.members.get(binding.memberId);
  if (!self) return true;

  if (type === 'zoo:invite') {
    if (!room.allowInvite) {
      ws.send(
        JSON.stringify({
          type: 'zoo:error',
          code: 'INVITE_DISABLED',
          error: 'Phòng công cộng 24 người (hiệu năng thấp) không cho phép mời người khác.',
        }),
      );
      return true;
    }
    ws.send(
      JSON.stringify({
        type: 'zoo:invite-ready',
        roomCode: room.code,
        roomType: room.roomType,
        hasPassword: Boolean(room.passwordHash),
      }),
    );
    return true;
  }

  if (type === 'zoo:update-profile') {
    const nextName = String(msg.name || self.name).trim().slice(0, 24);
    const nextSkin = String(msg.skinId || self.skinId).replace(/[^a-z0-9_-]/gi, '').slice(0, 32);
    const nextColor = typeof msg.color === 'string' ? msg.color.slice(0, 16) : self.color;
    const prevName = self.name;
    if (nextName) self.name = nextName;
    if (nextSkin) self.skinId = nextSkin;
    self.color = nextColor;
    broadcast(room, {
      type: 'zoo:presence',
      roomMeta: getRoomMeta(room),
      members: serializeMembers(room),
      systemNote: prevName !== self.name ? `${prevName} đổi tên thành ${self.name}` : undefined,
    });
    return true;
  }

  if (type === 'zoo:pos') {
    self.x = typeof msg.x === 'number' ? Math.max(-200, Math.min(200, msg.x)) : self.x;
    self.z = typeof msg.z === 'number' ? Math.max(-200, Math.min(200, msg.z)) : self.z;
    self.yaw = typeof msg.yaw === 'number' ? msg.yaw : self.yaw;
    if (typeof msg.sitting === 'boolean') self.sitting = msg.sitting;
    if (typeof msg.score === 'number') self.score = msg.score;
    if (typeof msg.rareCount === 'number') self.rareCount = msg.rareCount;
    if (typeof msg.onFootMeters === 'number') self.onFootMeters = msg.onFootMeters;
    broadcast(room, {
      type: 'zoo:presence',
      roomMeta: getRoomMeta(room),
      members: serializeMembers(room),
    });
    return true;
  }

  if (type === 'zoo:chat') {
    const text = String(msg.text || '').trim().slice(0, 240);
    if (!text) return true;
    const now = Date.now();
    const record: ZooChatRecord = {
      id: `c_${now}_${Math.random().toString(36).slice(2, 6)}`,
      fromId: self.id,
      fromName: self.name,
      fromColor: self.color,
      text,
      dist: 0,
      at: now,
    };
    room.chatHistory = [...room.chatHistory.slice(-(MAX_CHAT_HISTORY - 1)), record];

    for (const m of room.members.values()) {
      const dist = Math.round(Math.hypot(m.x - self.x, m.z - self.z));
      if (m.ws.readyState === 1) {
        try {
          m.ws.send(
            JSON.stringify({
              type: 'zoo:chat',
              id: record.id,
              fromId: self.id,
              fromName: self.name,
              fromColor: self.color,
              text,
              dist,
              at: now,
            }),
          );
        } catch {
          // ignore closed socket
        }
      }
    }
    return true;
  }

  if (type === 'zoo:emote') {
    const emote = String(msg.emote || '👋').slice(0, 8);
    self.emote = emote;
    self.emoteAt = Date.now();
    broadcast(room, {
      type: 'zoo:presence',
      roomMeta: getRoomMeta(room),
      members: serializeMembers(room),
    });
    return true;
  }

  if (type === 'zoo:pin') {
    const pin: ZooSharedPin = {
      id: `pin_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      byName: self.name,
      label: String(msg.label || 'Điểm bóng râm').slice(0, 40),
      kind: msg.kind === 'shelter' || msg.kind === 'animal' ? msg.kind : 'shade',
      x: self.x,
      z: self.z,
      createdAt: Date.now(),
    };
    room.pins = [...room.pins.slice(-11), pin];
    broadcast(room, {type: 'zoo:pin', pin, pins: room.pins});
    return true;
  }

  if (type === 'zoo:share-water') {
    const targetId = String(msg.targetId || '');
    const target = targetId ? room.members.get(targetId) : undefined;
    if (target && target.ws.readyState === 1) {
      target.ws.send(JSON.stringify({type: 'zoo:water-buff', fromName: self.name}));
    } else {
      for (const m of room.members.values()) {
        if (m.id === self.id) continue;
        if (Math.hypot(m.x - self.x, m.z - self.z) <= 55 && m.ws.readyState === 1) {
          m.ws.send(JSON.stringify({type: 'zoo:water-buff', fromName: self.name}));
        }
      }
    }
    return true;
  }

  if (type === 'zoo:postcard') {
    const dataUrl = typeof msg.dataUrl === 'string' && msg.dataUrl.length < 180000 ? msg.dataUrl : '';
    const speciesName = String(msg.speciesName || 'Khoảnh khắc Thảo Cầm Viên').slice(0, 48);
    if (!dataUrl) return true;
    broadcast(room, {
      type: 'zoo:postcard',
      fromName: self.name,
      speciesName,
      dataUrl,
      at: Date.now(),
    });
    return true;
  }

  if (type === 'zoo:leave') {
    handleZooDisconnect(binding);
    return true;
  }

  return true;
}

export function handleZooDisconnect(binding: ZooSocketBinding): void {
  if (!binding.roomCode || !binding.memberId) return;
  const room = zooRooms.get(binding.roomCode);
  if (room) {
    const departed = room.members.get(binding.memberId);
    room.members.delete(binding.memberId);
    if (room.members.size === 0 && !room.persistent) {
      zooRooms.delete(binding.roomCode);
    } else {
      broadcast(room, {
        type: 'zoo:presence',
        roomMeta: getRoomMeta(room),
        members: serializeMembers(room),
        systemNote: `${departed?.name || 'Bạn đồng hành'} đã rời công viên.`,
      });
    }
  }
  binding.roomCode = null;
  binding.memberId = null;
}
