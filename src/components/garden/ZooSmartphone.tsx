import React, {useEffect, useState} from 'react';
import {
  BookOpen,
  Camera,
  Compass,
  Droplets,
  MapPin,
  Radio,
  Send,
  Smartphone,
  Sparkles,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  SAIGON_ZOO_ZONES,
  ZOO_NPCS,
  ZOO_PHOTO_QUESTS,
  ZOO_SPECIES,
  ZOO_UTILITY_POINTS,
  ZOO_WORLD_HALF,
  type SaigonZooSave,
  type TimeOfDay,
  type WeatherMode,
  type ZooZoneSpec,
} from '../../data/saigonZooData';
import {EXTRA_ENCLOSURE_SPECS, GLASSHOUSE_POS} from './SaigonZooHabitats';
import {Phone3DViewer} from './ZooDevice3D';
import type {ZooRoomMetaClient} from './ZooRoomModal';

export type PhoneAppTab = 'camera' | 'zoodex' | 'map' | 'quests' | 'coop';

export interface ZooRemoteMember {
  id: string;
  name: string;
  color: string;
  skinId?: string;
  sitting?: boolean;
  x: number;
  z: number;
  yaw: number;
  score: number;
  rareCount: number;
  onFootMeters: number;
  emote?: string;
  emoteAt?: number;
}

export interface ZooSharedPinClient {
  id: string;
  byName: string;
  label: string;
  kind: 'shelter' | 'shade' | 'animal';
  x: number;
  z: number;
}

export interface ZooChatLine {
  fromName: string;
  text: string;
  dist: number;
  at: number;
}

export interface ZooPostcard {
  fromName: string;
  speciesName: string;
  dataUrl: string;
  at: number;
}

export interface ZooSmartphoneProps {
  open: boolean;
  initialTab?: PhoneAppTab;
  onClose: () => void;
  save: SaigonZooSave;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  playerPos: {x: number; z: number};
  nearestZone: ZooZoneSpec | null;
  // Camera & AR Lens
  zoom: number;
  onZoomChange: (z: number) => void;
  doodleFrame: 'none' | 'polaroid' | 'film' | 'capy';
  onDoodleChange: (f: 'none' | 'polaroid' | 'film' | 'capy') => void;
  onCapturePhoto: () => void;
  // Teleport / Shuttle
  onShuttleTo: (x: number, z: number, label: string) => void;
  // Multiplayer
  mpConnected: boolean;
  mpRoomCode: string;
  roomMeta: ZooRoomMetaClient;
  mpName: string;
  onMpJoin: (roomCode: string, name: string, password?: string) => void;
  onMpLeave: () => void;
  onOpenRoomManager: () => void;
  mpMembers: ZooRemoteMember[];
  mpPins: ZooSharedPinClient[];
  mpChat: ZooChatLine[];
  mpPostcards: ZooPostcard[];
  onMpChat: (text: string) => void;
  onMpEmote: (emote: string) => void;
  onMpPin: (kind: 'shelter' | 'shade' | 'animal', label: string) => void;
  onMpShareWater: () => void;
  onMpPostcard: (speciesName: string) => void;
}

const EMOTES = ['👋', '📸', '☔', '💧', '🐯', '🦫', '🔥', '❤️'];

export const ZooSmartphone: React.FC<ZooSmartphoneProps> = ({
  open,
  initialTab = 'map',
  onClose,
  save,
  timeOfDay,
  weather,
  playerPos,
  nearestZone,
  zoom,
  onZoomChange,
  doodleFrame,
  onDoodleChange,
  onCapturePhoto,
  onShuttleTo,
  mpConnected,
  mpRoomCode,
  roomMeta,
  mpName,
  onMpJoin,
  onMpLeave,
  onOpenRoomManager,
  mpMembers,
  mpPins,
  mpChat,
  mpPostcards,
  onMpChat,
  onMpEmote,
  onMpPin,
  onMpShareWater,
  onMpPostcard,
}) => {
  const [tab, setTab] = useState<PhoneAppTab>(initialTab);
  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);
  const [codeInput, setCodeInput] = useState(mpRoomCode || 'SGZOO');
  const [passInput, setPassInput] = useState('');
  const [nameInput, setNameInput] = useState(mpName || 'Nhà Nhiếp Ảnh');
  useEffect(() => {
    if (open) {
      setCodeInput(mpRoomCode || 'SGZOO');
      setNameInput(mpName || 'Nhà Nhiếp Ảnh');
    }
  }, [open, mpRoomCode, mpName]);
  const [chatInput, setChatInput] = useState('');
  const [dexFilter, setDexFilter] = useState<'all' | 'friendly' | 'fierce'>('all');
  const [audioSpeaking, setAudioSpeaking] = useState(false);
  const [tilt, setTilt] = useState<{rx: number; ry: number}>({rx: 2, ry: -6});

  if (!open) return null;

  const speakLog = (text: string) => {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'vi-VN';
      u.rate = 0.98;
      u.onend = () => setAudioSpeaking(false);
      u.onerror = () => setAudioSpeaking(false);
      setAudioSpeaking(true);
      window.speechSynthesis.speak(u);
    } catch {
      setAudioSpeaking(false);
    }
  };

  const toPct = (v: number) => `${Math.max(4, Math.min(96, ((v + ZOO_WORLD_HALF) / (ZOO_WORLD_HALF * 2)) * 100))}%`;

  const filteredSpecies = ZOO_SPECIES.filter((s) =>
    dexFilter === 'all' ? true : dexFilter === 'friendly' ? s.temperament === 'friendly' : s.temperament === 'fierce',
  );

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[60] flex items-center justify-end p-2 sm:p-3 overflow-hidden"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
        setTilt({rx: Math.max(-5, Math.min(5, -ny * 3.5)), ry: Math.max(-9, Math.min(2, -4 + nx * 5))});
      }}
    >
      {/* Interactive ZooOS screen strictly docked inside the game frame alongside the 3D hand-held phone */}
      <div
        className="pointer-events-auto relative w-[312px] max-w-[66%] sm:max-w-[54%] h-[96%] max-h-[580px] transition-transform duration-150 ease-out"
        style={{
          transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Physical titanium side volume & power buttons */}
        <span className="pointer-events-none absolute -left-[4px] top-20 h-9 w-[4px] rounded-l bg-slate-500 shadow" />
        <span className="pointer-events-none absolute -left-[4px] top-32 h-11 w-[4px] rounded-l bg-slate-500 shadow" />
        <span className="pointer-events-none absolute -right-[4px] top-24 h-14 w-[4px] rounded-r bg-emerald-400/80 shadow" />

        <div className="w-full h-full rounded-[1.85rem] border-[5px] border-slate-700 bg-slate-950/94 backdrop-blur-md text-white shadow-[14px_20px_42px_-10px_rgba(0,0,0,0.9),0_0_0_1px_rgba(148,163,184,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] flex flex-col overflow-hidden relative">
          {/* Dynamic notch + live spinning 3D titanium phone emblem */}
          <div className="px-3 pt-2 pb-1.5 flex items-center justify-between text-[10px] font-bold text-slate-300 border-b border-slate-800/80 bg-gradient-to-b from-slate-900 to-slate-950">
            <div className="inline-flex items-center gap-1.5">
              <Phone3DViewer className="w-7 h-7 rounded-lg bg-slate-900/80 border border-emerald-500/30 overflow-hidden shrink-0" />
              <div className="leading-tight">
                <div className="inline-flex items-center gap-1 text-emerald-300 font-black">
                  <Smartphone className="w-2.5 h-2.5" />
                  <span>ZooOS 3D</span>
                </div>
                <div className="text-[9px] text-slate-400">
                  {weather === 'rain' ? 'Mưa rào' : 'Nắng đẹp'} · {timeOfDay === 'morning' ? '07:30' : timeOfDay === 'noon' ? '12:30' : '17:15'}
                </div>
              </div>
            </div>
            <div className="w-12 h-3.5 rounded-full bg-black border border-slate-800 hidden sm:block" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng điện thoại"
              className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 border border-white/15 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

        {/* Phone Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {tab === 'camera' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-2">
                <p className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                  <Camera className="w-4 h-4" />
                  Camera RAW & AR Lens
                </p>
                <p className="text-[11px] text-slate-300">
                  Khu hiện tại: <span className="font-bold text-white">{nearestZone?.name || 'Đường mòn công viên'}</span>
                </p>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400">
                    <span>Ống kính Tele Zoom</span>
                    <span className="text-emerald-300 tabular-nums">{zoom.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={4}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => onZoomChange(Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400">Khung Doodle / AR:</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        {id: 'none', label: 'RAW Tự nhiên'},
                        {id: 'polaroid', label: 'Polaroid'},
                        {id: 'film', label: '35mm Film'},
                        {id: 'capy', label: 'Capy Frame'},
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onDoodleChange(f.id)}
                        className={`rounded-xl py-1.5 text-[11px] font-bold cursor-pointer border ${
                          doodleFrame === f.id ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-slate-800 border-slate-700 text-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCapturePhoto();
                    onClose();
                  }}
                  className="w-full mt-1 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 py-2.5 text-xs font-black shadow-lg cursor-pointer hover:brightness-110"
                >
                  📸 Chụp ngay & Chấm điểm độ hiếm
                </button>
              </div>
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3 text-[11px] text-slate-300 space-y-1">
                <p className="font-black text-white">Mẹo từ Nhiếp Ảnh Gia Tele:</p>
                <p>• Kéo tele 2.5×–3.5× để chụp Cá Sấu, Hồng Hạc, Giang Sen rõ nét hơn và tăng cơ hội đạt hạng <span className="text-amber-300 font-black">S</span>.</p>
                <p>• Mèo lớn (Hổ, Sư tử, Báo) thường ngủ trưa — canh <span className="text-amber-300">Sáng sớm</span> hoặc <span className="text-orange-300">Chiều tà</span>!</p>
              </div>
            </div>
          )}

          {tab === 'zoodex' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-black text-emerald-300">
                  ZooDex ({save.unlockedSpecies.length}/{ZOO_SPECIES.length})
                </p>
                <div className="flex gap-1">
                  {(['all', 'friendly', 'fierce'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDexFilter(k)}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                        dexFilter === k ? 'bg-white text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {k === 'all' ? 'Tất cả' : k === 'friendly' ? 'Hiền' : 'Dữ'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {filteredSpecies.map((sp) => {
                  const unlocked = save.unlockedSpecies.includes(sp.id);
                  const photo = save.photoAlbum[sp.id];
                  const napping = sp.napTime === timeOfDay;
                  return (
                    <div
                      key={sp.id}
                      className={`rounded-2xl border p-2.5 flex gap-2.5 ${
                        unlocked ? 'bg-slate-900 border-emerald-500/35' : 'bg-slate-900/50 border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center text-2xl">
                        {photo ? (
                          <img src={photo.dataUrl} alt={sp.name} className="w-full h-full object-cover" />
                        ) : unlocked ? (
                          sp.emoji
                        ) : (
                          '❓'
                        )}
                      </div>
                      <div className="min-w-0 flex-1 text-[10px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-black text-white text-xs truncate">
                            {unlocked ? sp.name : 'Chưa chụp'}
                          </span>
                          {photo && (
                            <span className="rounded bg-amber-400 text-slate-950 px-1.5 font-black">{photo.grade}</span>
                          )}
                        </div>
                        <p className="text-slate-400 italic truncate">{sp.scientific}</p>
                        <p className="text-slate-300 mt-0.5">
                          <span className={sp.temperament === 'fierce' ? 'text-rose-300' : 'text-emerald-300'}>
                            {sp.temperament === 'fierce' ? 'Hung dữ' : sp.temperament === 'friendly' ? 'Thân thiện' : 'Trung lập'}
                          </span>
                          {' · '}
                          {sp.rarity}
                          {napping ? ' · 💤 Ngủ trưa' : ''}
                        </p>
                        {unlocked && <p className="text-slate-400 mt-0.5 line-clamp-2">{sp.biome} — {sp.fact}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'map' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-black text-sky-300 inline-flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" />
                  Radar 440×440m
                </span>
                <span className={weather === 'rain' ? 'text-sky-300 font-bold' : 'text-emerald-300 font-bold'}>
                  {weather === 'rain' ? '🌧️ Mưa rào đang đổ' : '☀️ Trời quang mây'}
                </span>
              </div>
              <div className="relative w-full aspect-square rounded-2xl border border-slate-700 bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 overflow-hidden">
                {/* Rain radar sweep overlay */}
                {weather === 'rain' && (
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_40%,rgba(56,189,248,0.28),transparent_60%)] animate-pulse" />
                )}

                {/* 8 Massive Zones */}
                {SAIGON_ZOO_ZONES.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    title={`Xe điện đến ${z.name}`}
                    onClick={() => {
                      onShuttleTo(z.x, z.z + Math.min(18, z.radius * 0.55), z.name);
                      onClose();
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-sm shadow cursor-pointer hover:scale-110 transition border border-white/40"
                    style={{
                      left: toPct(z.x),
                      top: toPct(z.z),
                      width: 28,
                      height: 28,
                      backgroundColor: `${z.borderColor}CC`,
                    }}
                  >
                    {z.emoji}
                  </button>
                ))}

                {/* New Glasshouse Conservatory & Butterfly Garden marker */}
                <button
                  type="button"
                  title={`Xe điện đến ${GLASSHOUSE_POS.name}`}
                  onClick={() => {
                    onShuttleTo(GLASSHOUSE_POS.x + 22, GLASSHOUSE_POS.z, GLASSHOUSE_POS.name);
                    onClose();
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-xs shadow cursor-pointer hover:scale-125 transition border border-emerald-200 bg-emerald-600/90"
                  style={{left: toPct(GLASSHOUSE_POS.x), top: toPct(GLASSHOUSE_POS.z), width: 24, height: 24}}
                >
                  {GLASSHOUSE_POS.emoji}
                </button>

                {/* 5 New fenced animal enclosure markers */}
                {EXTRA_ENCLOSURE_SPECS.map((es) => (
                  <button
                    key={es.id}
                    type="button"
                    title={`Xe điện đến ${es.name}`}
                    onClick={() => {
                      onShuttleTo(es.x, es.z + es.radius + 4, es.name);
                      onClose();
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-[10px] shadow cursor-pointer hover:scale-125 transition border border-amber-200/80 bg-amber-900/85"
                    style={{left: toPct(es.x), top: toPct(es.z), width: 20, height: 20}}
                  >
                    {es.emoji}
                  </button>
                ))}

                {/* Utility Points (WC / Shelter / Water) */}
                {ZOO_UTILITY_POINTS.map((u) => (
                  <span
                    key={u.id}
                    title={u.label}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[9px] font-black rounded px-1 py-0.2 bg-slate-950/90 text-white border border-white/25"
                    style={{left: toPct(u.x), top: toPct(u.z)}}
                  >
                    {u.kind === 'wc' ? 'WC' : u.kind === 'shelter' ? '☂' : '💧'}
                  </span>
                ))}

                {/* NPC icons */}
                {ZOO_NPCS.map((n) => (
                  <span
                    key={n.id}
                    title={n.name}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[10px]"
                    style={{left: toPct(n.x), top: toPct(n.z)}}
                  >
                    {n.emoji}
                  </span>
                ))}

                {/* Shared Co-op Pins */}
                {mpPins.map((p) => (
                  <span
                    key={p.id}
                    title={`${p.byName}: ${p.label}`}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xs drop-shadow"
                    style={{left: toPct(p.x), top: toPct(p.z)}}
                  >
                    📍
                  </span>
                ))}

                {/* Remote teammates */}
                {mpMembers.map((m) => (
                  <span
                    key={m.id}
                    title={m.name}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-white shadow"
                    style={{left: toPct(m.x), top: toPct(m.z), backgroundColor: m.color}}
                  />
                ))}

                {/* Self position */}
                <span
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-white shadow-lg"
                  style={{left: toPct(playerPos.x), top: toPct(playerPos.z)}}
                />
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-2 text-[10px] text-slate-300 space-y-1">
                <p>Chạm biểu tượng khu để gọi <strong className="text-amber-300">Xe điện nhanh</strong> (không cộng vào km đi bộ Photo Hunt).</p>
                <p>Đi bộ thực tế: <strong className="text-emerald-300 tabular-nums">{Math.round(save.onFootMeters)} m</strong> · WC · ☂ Mái che mưa · 💧 Trạm nước</p>
              </div>
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-slate-900 border border-emerald-500/30 p-3 space-y-2">
                <p className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4" />
                  Audio Log Thuyết Minh
                </p>
                <p className="text-[11px] text-slate-200 leading-relaxed">
                  {nearestZone?.audioLog ?? 'Hãy tiến vào một trong 8 khu vực chính để nghe thuyết minh lịch sử & sinh thái Thảo Cầm Viên.'}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    speakLog(
                      nearestZone?.audioLog ??
                        'Chào mừng bạn đến Thảo Cầm Viên Sài Gòn hơn 160 năm tuổi.',
                    )
                  }
                  className="rounded-xl bg-emerald-500 text-slate-950 px-3 py-1.5 text-[11px] font-black cursor-pointer"
                >
                  {audioSpeaking ? '🔊 Đang phát...' : '▶️ Nghe thuyết minh'}
                </button>
              </div>

              <p className="text-xs font-black text-amber-300">Nhiệm vụ Nhiếp Ảnh ({save.questsDone.length}/{ZOO_PHOTO_QUESTS.length})</p>
              {ZOO_PHOTO_QUESTS.map((q) => {
                const done = save.questsDone.includes(q.id);
                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl border p-2.5 text-[11px] ${
                      done ? 'bg-emerald-950/60 border-emerald-500/40' : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-white">{done ? '✅ ' : '📷 '}{q.title}</span>
                      <span className="text-amber-300 font-black">+{q.reward}đ</span>
                    </div>
                    <p className="text-slate-400 text-[10px] mt-0.5">{q.hint}</p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'coop' && (
            <div className="space-y-2.5">
              {!mpConnected ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-2">
                  <p className="text-xs font-black text-sky-300 flex items-center gap-1.5">
                    <Radio className="w-4 h-4" />
                    Co-op & Phòng nhiều người
                  </p>
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Tên hiển thị"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
                  />
                  <input
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Mã phòng (vd: SGZOO)"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white uppercase tracking-wider"
                  />
                  <input
                    type="password"
                    value={passInput}
                    onChange={(e) => setPassInput(e.target.value)}
                    placeholder="Mật khẩu (nếu phòng riêng)"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => onMpJoin(codeInput.trim() || 'SGZOO', nameInput.trim() || 'Du khách', passInput.trim() || undefined)}
                    className="w-full rounded-xl bg-sky-500 text-slate-950 py-2 text-xs font-black cursor-pointer hover:bg-sky-400"
                  >
                    Vào phòng dạo chơi thật
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRoomManager();
                    }}
                    className="w-full rounded-xl bg-slate-800 border border-slate-700 text-slate-200 py-1.5 text-[11px] font-bold cursor-pointer hover:bg-slate-700"
                  >
                    Tạo Phòng Riêng / Chung / 24P
                  </button>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl bg-slate-900 border border-sky-500/35 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] min-w-0">
                        <p className="font-black text-sky-300 truncate">
                          {roomMeta.code} ({mpMembers.length}/{roomMeta.maxPlayers})
                        </p>
                        <p className="text-slate-400 text-[10px]">
                          {roomMeta.roomType === 'public-lowperf'
                            ? '⚡ Công cộng 24P · Hiệu năng thấp · Không mời'
                            : roomMeta.roomType === 'private'
                              ? '🔒 Phòng riêng 2–10P · Có mật khẩu'
                              : '🔓 Phòng chung 2–10P · Không mật khẩu'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onMpLeave}
                        className="rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 px-2 py-1 text-[10px] font-bold cursor-pointer shrink-0"
                      >
                        Rời
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenRoomManager();
                      }}
                      className="w-full rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 py-1 text-[10px] font-black cursor-pointer"
                    >
                      Đổi / Tạo Phòng (Riêng · Chung · 24P)
                    </button>
                  </div>

                  {/* Leaderboard */}
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-2 space-y-1">
                    <p className="text-[10px] font-black text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Bảng điểm Photo Hunt
                    </p>
                    {[...mpMembers]
                      .sort((a, b) => b.score - a.score)
                      .map((m, idx) => (
                        <div key={m.id} className="flex items-center justify-between text-[10px]">
                          <span className="truncate flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: m.color}} />
                            #{idx + 1} {m.name} {m.emote && Date.now() - (m.emoteAt || 0) < 5000 ? m.emote : ''}
                          </span>
                          <span className="font-black text-emerald-300 tabular-nums">
                            {m.score}đ · {Math.round(m.onFootMeters)}m
                          </span>
                        </div>
                      ))}
                  </div>

                  {/* Quick Co-op Actions */}
                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => onMpPin('shelter', 'Mái che mưa gần đây')}
                      className="rounded-xl bg-slate-800 hover:bg-slate-700 py-1.5 font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3 text-sky-400" /> Pin mưa
                    </button>
                    <button
                      type="button"
                      onClick={onMpShareWater}
                      className="rounded-xl bg-slate-800 hover:bg-slate-700 py-1.5 font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Droplets className="w-3 h-3 text-cyan-400" /> Cho nước
                    </button>
                    <button
                      type="button"
                      onClick={() => onMpPostcard(nearestZone?.name || 'Thảo Cầm Viên')}
                      className="rounded-xl bg-slate-800 hover:bg-slate-700 py-1.5 font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      📮 Gửi ảnh
                    </button>
                  </div>

                  {/* Emotes */}
                  <div className="flex flex-wrap gap-1">
                    {EMOTES.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => onMpEmote(em)}
                        className="w-8 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-base cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>

                  {/* Proximity Chat */}
                  <div className="rounded-2xl bg-slate-900 border border-slate-800 p-2 space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400">Chat gần (≤55m):</p>
                    <div className="max-h-24 overflow-y-auto space-y-1 text-[10px]">
                      {mpChat.length === 0 ? (
                        <p className="text-slate-500 italic">Chưa có tin nhắn...</p>
                      ) : (
                        mpChat.slice(-12).map((c, idx) => (
                          <div key={idx}>
                            <span className="font-bold text-sky-300">{c.fromName}</span>
                            <span className="text-slate-500"> ({c.dist}m): </span>
                            <span className="text-white">{c.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                    <form
                      className="flex gap-1"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!chatInput.trim()) return;
                        onMpChat(chatInput.trim());
                        setChatInput('');
                      }}
                    >
                      <input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Gọi bạn ở ngã ba..."
                        className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1 text-[11px] text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-emerald-500 text-slate-950 px-2.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>

                  {/* Shared Postcards */}
                  {mpPostcards.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-rose-300">Bưu thiếp bạn bè chia sẻ:</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {mpPostcards.slice(-4).map((pc, i) => (
                          <div key={i} className="rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                            <img src={pc.dataUrl} alt={pc.speciesName} className="w-full h-16 object-cover" />
                            <p className="px-1.5 py-0.5 text-[9px] truncate text-slate-200">{pc.fromName}: {pc.speciesName}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Bottom Dock */}
        <div className="grid grid-cols-5 border-t border-slate-800 bg-slate-950 px-1 py-2">
          {(
            [
              {id: 'camera', label: 'AR Cam', icon: <Camera className="w-4 h-4" />},
              {id: 'zoodex', label: 'ZooDex', icon: <BookOpen className="w-4 h-4" />},
              {id: 'map', label: 'Bản đồ', icon: <Compass className="w-4 h-4" />},
              {id: 'quests', label: 'Quest', icon: <Volume2 className="w-4 h-4" />},
              {id: 'coop', label: 'Co-op', icon: <Users className="w-4 h-4" />},
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center gap-0.5 py-1 rounded-xl text-[9px] font-black cursor-pointer ${
                tab === item.id ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        </div>
      </div>
    </div>
  );
};
