import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Crown,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Swords,
  Timer,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  ChallengeGameMode,
  ChallengeRecord,
  ChallengesPayload,
  OnlineGameType,
  RoomVisibility,
  StreakCompetitionState,
} from '../types/hub';
import {soundEngine} from '../utils/soundEngine';
import {ChallengeThumbnail} from './ChallengeThumbnails';
import {GamePickerModal, type ArenaGameMeta} from './GamePickerModal';
import {RoomsLobby} from './RoomsLobby';
import {BoatRaceDuel} from './challenges/BoatRaceDuel';
import {TreeClimbDuel} from './challenges/TreeClimbDuel';
import {CampingDuel} from './challenges/CampingDuel';
import {FarmFishDuel} from './challenges/FarmFishDuel';
import {REAL_TEXTURES} from '../data/textures';

interface ChallengeArenaProps {
  onStreakUpdated: (next: StreakCompetitionState) => void;
  onRefreshStreak?: () => void;
  adminToken?: string | null;
}

const MODE_META: Record<
  ChallengeGameMode,
  {label: string; short: string; desc: string; accent: string; exclusive?: boolean}
> = {
  'boat-race': {
    label: 'Đua Thuyền Chèo Tay 30s',
    short: 'Đua Thuyền',
    desc: 'Luân phiên chèo trái/phải vượt sóng, tránh phao đỏ & nhặt sao tăng tốc',
    accent: '#0284C7',
    exclusive: true,
  },
  'tree-climb': {
    label: 'Leo Cây Hái Quả 30s',
    short: 'Leo Cây',
    desc: 'Bám thân cây leo thật nhanh né cành ngang và hái quả vàng thưởng điểm',
    accent: '#15803D',
    exclusive: true,
  },
  'camping-cozy': {
    label: 'Cắm Trại Đốt Lửa Đêm 30s',
    short: 'Cắm Trại',
    desc: 'Bắt đom đóm phát sáng, châm củi giữ lửa ấm & canh kẹo marshmallow vàng giòn',
    accent: '#EA580C',
    exclusive: true,
  },
  'farm-fish': {
    label: 'Trồng Cây & Nuôi Cá 30s',
    short: 'Nông Trại',
    desc: 'Gieo hạt, tưới nước thu hoạch rau củ và thả cám cho đàn cá Koi trong ao',
    accent: '#0D9488',
    exclusive: true,
  },
  'bubble-blitz': {
    label: 'Bóp Xốp Hơi 30s',
    short: 'Xốp Hơi',
    desc: 'Bóp nhanh các bóng khí nổi trong khay silicon thực tế',
    accent: '#0EA5E9',
  },
  'reaction-bell': {
    label: 'Bấm Chuông Phản Xạ 30s',
    short: 'Chuông Đồng',
    desc: 'Chạm trúng chiếc chuông quầy bằng đồng sáng bóng khi nó đổi vị trí',
    accent: '#F59E0B',
  },
  'matcha-foam': {
    label: 'Đánh Bọt Matcha 30s',
    short: 'Matcha',
    desc: 'Vuốt tròn thật nhanh trong bát gốm để tạo tối đa lớp bọt trà xanh',
    accent: '#16A34A',
  },
  'fruit-slice': {
    label: 'Chém Cam Tươi 30s',
    short: 'Chém Cam',
    desc: 'Chạm chém thật nhanh những quả cam mọng nước bật lên trên thớt gỗ',
    accent: '#F97316',
  },
};

const EXCLUSIVE_MODES: ChallengeGameMode[] = ['boat-race', 'tree-climb', 'camping-cozy', 'farm-fish'];
const CLASSIC_MODES: ChallengeGameMode[] = ['bubble-blitz', 'reaction-bell', 'matcha-foam', 'fruit-slice'];

function getLocalDateString(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const ChallengeArena: React.FC<ChallengeArenaProps> = ({
  onStreakUpdated,
  onRefreshStreak,
  adminToken = null,
}) => {
  const [arenaTab, setArenaTab] = useState<'duel30' | 'rooms'>('duel30');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [onlineGameType, setOnlineGameType] = useState<OnlineGameType>('caro');

  const [data, setData] = useState<ChallengesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [joinNeedsPassword, setJoinNeedsPassword] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [nicknameInput, setNicknameInput] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Instant room creation state
  const [createMode, setCreateMode] = useState<ChallengeGameMode>('boat-race');
  const [createVisibility, setCreateVisibility] = useState<RoomVisibility>('public');
  const [createPassword, setCreatePassword] = useState('');
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [createdRoomBanner, setCreatedRoomBanner] = useState<ChallengeRecord | null>(null);

  // Active duel run state
  const [selectedMode, setSelectedMode] = useState<ChallengeGameMode>('boat-race');
  const [targetChallenge, setTargetChallenge] = useState<ChallengeRecord | null>(null);
  const [creatorRoomTarget, setCreatorRoomTarget] = useState<ChallengeRecord | null>(null);
  const [activeJoinPassword, setActiveJoinPassword] = useState('');
  const [phase, setPhase] = useState<'idle' | 'playing' | 'submitting' | 'result'>('idle');
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [lastResult, setLastResult] = useState<{
    challenge: ChallengeRecord;
    kind: 'create' | 'creator-score' | 'accept';
  } | null>(null);

  // Mini-game interactive states
  const [poppedSet, setPoppedSet] = useState<boolean[]>(() => Array(16).fill(false));
  const [targetPos, setTargetPos] = useState({x: 50, y: 50});
  const [orangePos, setOrangePos] = useState({x: 50, y: 52, splash: false});
  const matchaSwirlRef = useRef({lastX: 0, lastY: 0, acc: 0});
  const scoreRef = useRef(0);
  const phaseRef = useRef(phase);
  const finishedRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const loadChallenges = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/challenges');
      if (!res.ok) throw new Error('Không tải được danh sách thách đấu.');
      const payload = (await res.json()) as ChallengesPayload;
      setData(payload);
      setNicknameInput((prev) => prev || payload.viewerNickname || '');
    } catch {
      setErrorMsg('Không thể kết nối máy chủ thách đấu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  const submitDuelScore = useCallback(
    async (
      finalScore: number,
      mode: ChallengeGameMode,
      acceptTarget: ChallengeRecord | null,
      creatorTarget: ChallengeRecord | null,
      passwordForAccept: string,
    ) => {
      setPhase('submitting');
      setErrorMsg(null);
      try {
        if (creatorTarget) {
          const res = await fetch(
            `/api/challenges/${encodeURIComponent(creatorTarget.code)}/creator-score`,
            {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({
                score: finalScore,
                nickname: nicknameInput.trim() || undefined,
                date: getLocalDateString(),
              }),
            },
          );
          const body = (await res.json()) as {
            challenge?: ChallengeRecord;
            state?: ChallengesPayload;
            streakState?: StreakCompetitionState;
            error?: string;
          };
          if (!res.ok || !body.challenge || !body.state) {
            setErrorMsg(body.error || 'Không lưu được điểm chủ phòng.');
            setPhase('idle');
            return;
          }
          setData(body.state);
          if (body.streakState) onStreakUpdated(body.streakState);
          setCreatedRoomBanner(null);
          setLastResult({challenge: body.challenge, kind: 'creator-score'});
          setPhase('result');
          soundEngine.playCelebrate();
        } else if (acceptTarget) {
          const res = await fetch(`/api/challenges/${encodeURIComponent(acceptTarget.code)}/accept`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              score: finalScore,
              nickname: nicknameInput.trim() || undefined,
              date: getLocalDateString(),
              password: passwordForAccept || undefined,
            }),
          });
          const body = (await res.json()) as {
            challenge?: ChallengeRecord;
            state?: ChallengesPayload;
            streakState?: StreakCompetitionState;
            error?: string;
            needsPassword?: boolean;
          };
          if (!res.ok || !body.challenge || !body.state) {
            if (body.needsPassword) {
              setJoinNeedsPassword(true);
              setCodeInput(acceptTarget.code);
            }
            setErrorMsg(body.error || 'Không gửi được kết quả thách đấu.');
            setPhase('idle');
            return;
          }
          setData(body.state);
          if (body.streakState) onStreakUpdated(body.streakState);
          setJoinPassword('');
          setJoinNeedsPassword(false);
          setActiveJoinPassword('');
          setLastResult({challenge: body.challenge, kind: 'accept'});
          setPhase('result');
          soundEngine.playCelebrate();
        } else {
          if (finalScore <= 0) {
            setErrorMsg('Bạn cần ghi ít nhất 1 điểm để tạo lời thách đấu.');
            setPhase('idle');
            return;
          }
          const res = await fetch('/api/challenges', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              mode,
              score: finalScore,
              nickname: nicknameInput.trim() || undefined,
              visibility: 'public',
            }),
          });
          const body = (await res.json()) as {
            challenge?: ChallengeRecord;
            state?: ChallengesPayload;
            error?: string;
          };
          if (!res.ok || !body.challenge || !body.state) {
            setErrorMsg(body.error || 'Không tạo được mã thách đấu.');
            setPhase('idle');
            return;
          }
          setData(body.state);
          setLastResult({challenge: body.challenge, kind: 'create'});
          setPhase('result');
          soundEngine.playCelebrate();
        }
      } catch {
        setErrorMsg('Mất kết nối khi gửi kết quả. Vui lòng thử lại.');
        setPhase('idle');
      }
    },
    [nicknameInput, onStreakUpdated],
  );

  // 30-second countdown timer
  useEffect(() => {
    if (phase !== 'playing') return;
    const iv = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(iv);
          if (!finishedRef.current) {
            finishedRef.current = true;
            submitDuelScore(
              scoreRef.current,
              selectedMode,
              targetChallenge,
              creatorRoomTarget,
              activeJoinPassword,
            );
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [phase, selectedMode, submitDuelScore, targetChallenge, creatorRoomTarget, activeJoinPassword]);

  const startDuel = (
    mode: ChallengeGameMode,
    options?: {
      acceptTarget?: ChallengeRecord | null;
      creatorTarget?: ChallengeRecord | null;
      passwordForAccept?: string;
    },
  ) => {
    setSelectedMode(mode);
    setTargetChallenge(options?.acceptTarget ?? null);
    setCreatorRoomTarget(options?.creatorTarget ?? null);
    setActiveJoinPassword(options?.passwordForAccept ?? '');
    setScore(0);
    scoreRef.current = 0;
    setTimeLeft(30);
    setPoppedSet(Array(16).fill(false));
    setTargetPos({x: 20 + Math.random() * 60, y: 20 + Math.random() * 60});
    setOrangePos({x: 20 + Math.random() * 60, y: 25 + Math.random() * 50, splash: false});
    matchaSwirlRef.current = {lastX: 0, lastY: 0, acc: 0};
    setErrorMsg(null);
    setStatusMsg(null);
    setLastResult(null);
    finishedRef.current = false;
    setPhase('playing');
    soundEngine.playDuelBell();
  };

  const handleCreateInstantRoom = async () => {
    setCreatingRoom(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/challenges', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          mode: createMode,
          visibility: createVisibility,
          password: createVisibility === 'private' ? createPassword.trim() : undefined,
          nickname: nicknameInput.trim() || undefined,
        }),
      });
      const body = (await res.json()) as {
        challenge?: ChallengeRecord;
        state?: ChallengesPayload;
        error?: string;
      };
      if (!res.ok || !body.challenge || !body.state) {
        setErrorMsg(body.error || 'Không tạo được phòng thách đấu.');
        return;
      }
      setData(body.state);
      setCreatedRoomBanner(body.challenge);
      setCreatePassword('');
      setStatusMsg(
        `Đã tạo phòng thách đấu ${body.challenge.code}! Gửi mã này cho bạn bè hoặc bấm "Chơi lượt của bạn" ngay.`,
      );
      soundEngine.playCelebrate();
    } catch {
      setErrorMsg('Mất kết nối khi tạo phòng thách đấu.');
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      soundEngine.playUiTap(1.1);
      setTimeout(() => setCopiedCode((cur) => (cur === code ? null : cur)), 2000);
    } catch {
      setStatusMsg(`Mã phòng thách đấu của bạn: ${code}`);
    }
  };

  const handleJoinByCode = async () => {
    const clean = codeInput.trim().toUpperCase();
    if (!clean) {
      setErrorMsg('Vui lòng nhập mã phòng thách đấu (ví dụ: MC-8K2P).');
      return;
    }
    setLookingUp(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/challenges/${encodeURIComponent(clean)}/lookup`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({password: joinPassword.trim() || undefined}),
      });
      const body = (await res.json()) as {
        challenge?: ChallengeRecord;
        error?: string;
        needsPassword?: boolean;
      };
      if (!res.ok || !body.challenge) {
        if (body.needsPassword) {
          setJoinNeedsPassword(true);
        }
        setErrorMsg(body.error || 'Không tìm thấy phòng thách đấu này.');
        return;
      }
      const found = body.challenge;
      if (found.status !== 'open') {
        setErrorMsg('Phòng thách đấu này đã hoàn thành.');
        return;
      }
      if (found.canSubmitCreatorScore) {
        setJoinNeedsPassword(false);
        startDuel(found.mode, {creatorTarget: found});
        return;
      }
      if (!found.canAccept) {
        setErrorMsg(
          found.isCreator
            ? 'Đây là phòng của chính bạn. Hãy chia sẻ mã phòng cho bạn bè nhé!'
            : 'Phòng thách đấu này đã có người tham gia lượt đối thủ.',
        );
        return;
      }
      setJoinNeedsPassword(false);
      startDuel(found.mode, {acceptTarget: found, passwordForAccept: joinPassword.trim()});
    } catch {
      setErrorMsg('Không thể kiểm tra mã phòng lúc này. Vui lòng thử lại.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleCancelChallenge = async (code: string) => {
    try {
      const res = await fetch(`/api/challenges/${encodeURIComponent(code)}`, {method: 'DELETE'});
      const body = (await res.json()) as ChallengesPayload & {error?: string};
      if (!res.ok) {
        setErrorMsg(body.error || 'Không thể huỷ lời thách đấu.');
        return;
      }
      setData(body);
      setCreatedRoomBanner((cur) => (cur?.code === code ? null : cur));
      soundEngine.playUiTap(0.9);
      setStatusMsg(`Đã huỷ phòng thách đấu ${code}.`);
    } catch {
      setErrorMsg('Không huỷ được phòng thách đấu lúc này.');
    }
  };

  const handlePopBubble = (idx: number) => {
    if (phase !== 'playing') return;
    soundEngine.playPop(idx % 5, false);
    soundEngine.vibrate(10);
    setScore((s) => s + 1);
    setPoppedSet((prev) => {
      const next = [...prev];
      next[idx] = true;
      if (next.every(Boolean)) {
        setTimeout(() => setPoppedSet(Array(16).fill(false)), 120);
      }
      return next;
    });
  };

  const handleHitBell = () => {
    if (phase !== 'playing') return;
    soundEngine.playServiceBell();
    soundEngine.vibrate(12);
    setScore((s) => s + 1);
    setTargetPos({x: 16 + Math.random() * 68, y: 18 + Math.random() * 64});
  };

  const handleMatchaMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'playing') return;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const m = matchaSwirlRef.current;
    if (m.lastX === 0 && m.lastY === 0) {
      m.lastX = x;
      m.lastY = y;
      return;
    }
    const dist = Math.hypot(x - m.lastX, y - m.lastY);
    m.lastX = x;
    m.lastY = y;
    m.acc += dist;
    if (m.acc >= 36) {
      m.acc = 0;
      setScore((s) => s + 1);
      soundEngine.playMatchaWhisk(0.8);
    }
  };

  const handleSliceOrange = () => {
    if (phase !== 'playing') return;
    soundEngine.playFruitSlice();
    soundEngine.vibrate(14);
    setScore((s) => s + 1);
    setOrangePos({
      x: 16 + Math.random() * 68,
      y: 20 + Math.random() * 60,
      splash: true,
    });
    setTimeout(() => setOrangePos((p) => ({...p, splash: false})), 180);
  };

  const formatTimeAgo = (iso: string) => {
    const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 1) return 'Vừa xong';
    if (mins < 60) return `${mins} phút trước`;
    const hrs = Math.floor(mins / 60);
    return `${hrs} giờ trước`;
  };

  const handlePickerSelect = (picked: ArenaGameMeta) => {
    if (picked.kind === 'duel') {
      setCreateMode(picked.id as ChallengeGameMode);
      setArenaTab('duel30');
    } else {
      setOnlineGameType(picked.id as OnlineGameType);
      setArenaTab('rooms');
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner Đấu trường Thách đấu hợp nhất (30s + Cờ & Nối từ Online) */}
      <section className="cartoon-card rounded-3xl p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
              <Swords className="w-4 h-4" />
              <span>Đấu trường &amp; Phòng chơi người thật · Không bot</span>
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[var(--text-primary)] leading-tight">
              Thách đấu 30s &amp; Phòng Cờ, Nối Từ Online
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Tạo phòng bình thường hoặc phòng riêng có mật khẩu để so tài 8 trò thách đấu 30 giây (gồm 4 trò đặc quyền) hay 4 trò Cờ &amp; Nối Từ trực tuyến. Người thắng nhận{' '}
              <span className="font-bold text-amber-600 dark:text-amber-400">+35đ</span> bảng xếp hạng 2027.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-center">
              <p className="text-xl font-extrabold font-display text-emerald-700 dark:text-emerald-300 tabular-nums">
                {data?.stats.wins ?? 0}
              </p>
              <p className="text-[11px] font-semibold text-emerald-700/80 dark:text-emerald-300/80">Thắng</p>
            </div>
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-center">
              <p className="text-xl font-extrabold font-display text-rose-700 dark:text-rose-300 tabular-nums">
                {data?.stats.losses ?? 0}
              </p>
              <p className="text-[11px] font-semibold text-rose-700/80 dark:text-rose-300/80">Thua</p>
            </div>
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-center">
              <p className="text-xl font-extrabold font-display text-amber-700 dark:text-amber-300 tabular-nums">
                {data?.stats.draws ?? 0}
              </p>
              <p className="text-[11px] font-semibold text-amber-700/80 dark:text-amber-300/80">Hòa</p>
            </div>
          </div>
        </div>

        {/* Thanh chuyển chế độ hợp nhất + nút mở bộ chọn game 12 trò */}
        {phase === 'idle' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[var(--border-cartoon)]">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)]">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.0);
                  setArenaTab('duel30');
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition whitespace-nowrap ${
                  arenaTab === 'duel30'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Swords className="w-3.5 h-3.5 text-rose-500" />
                <span>Thách đấu 30s (8 trò)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.0);
                  setArenaTab('rooms');
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition whitespace-nowrap ${
                  arenaTab === 'rooms'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-emerald-500" />
                <span>Phòng Cờ &amp; Nối Từ (4 trò)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.08);
                setPickerOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2 text-xs font-extrabold text-[var(--accent-primary)] hover:border-[var(--accent-primary)] cursor-pointer transition"
            >
              <span>Mở bảng chọn 12 trò chơi</span>
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {arenaTab === 'rooms' && phase === 'idle' ? (
        <RoomsLobby
          embedded
          onRefreshStreak={onRefreshStreak}
          externalGameType={onlineGameType}
          onExternalGameTypeChange={setOnlineGameType}
          onOpenPicker={() => setPickerOpen(true)}
          adminToken={adminToken}
        />
      ) : (
        <>

      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Trạng thái đang thi đấu trực tiếp 30 giây */}
      {phase === 'playing' && (
        <section className="cartoon-card rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold font-display text-[var(--text-primary)]">
                {MODE_META[selectedMode].label}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {creatorRoomTarget
                  ? `Phòng ${creatorRoomTarget.code} — Chơi lượt chủ phòng để chốt điểm`
                  : targetChallenge
                    ? targetChallenge.creatorScore !== null
                      ? `Phòng ${targetChallenge.code} · Đối đầu ${targetChallenge.creatorNickname} (Mục tiêu: ${targetChallenge.creatorScore}đ)`
                      : `Phòng ${targetChallenge.code} · Ghi điểm trước khi ${targetChallenge.creatorNickname} chơi lượt chủ phòng`
                    : 'Đạt điểm càng cao để mở kèo công khai hấp dẫn'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 px-3.5 py-1.5 text-sm font-bold tabular-nums">
                <Timer className="w-4 h-4" />
                {timeLeft}s
              </span>
              <span className="rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] px-4 py-1.5 text-sm font-extrabold tabular-nums">
                {score} điểm
              </span>
            </div>
          </div>

          {selectedMode === 'bubble-blitz' && (
            <div
              className="max-w-md mx-auto p-3 rounded-[2rem] bg-cover bg-center photo-stage-frame shadow-[0_22px_44px_-12px_rgba(14,165,233,0.45)]"
              style={{backgroundImage: `url(${REAL_TEXTURES.honedMarble})`}}
            >
              <div className="grid grid-cols-4 gap-3 p-4 rounded-[1.5rem] bg-sky-50/65 dark:bg-slate-900/70 backdrop-blur-[2px] ring-1 ring-white/80 shadow-inner">
                {poppedSet.map((isPopped, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onPointerDown={() => !isPopped && handlePopBubble(idx)}
                    aria-label={`Bóng khí ${idx + 1}`}
                    className={`aspect-square rounded-full transition-all duration-75 cursor-pointer ${
                      isPopped
                        ? 'scale-90 bg-sky-200/45 dark:bg-slate-700/45 shadow-inner border border-sky-300/40'
                        : 'bg-[radial-gradient(circle_at_30%_26%,#ffffff_0%,#bae6fd_52%,#0ea5e9_100%)] shadow-[0_7px_14px_rgba(2,132,199,0.34),inset_0_-4px_7px_rgba(3,105,161,0.28)] border border-white/90 hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {selectedMode === 'reaction-bell' && (
            <div
              className="max-w-lg mx-auto p-3 rounded-[2rem] bg-cover bg-center photo-stage-frame-dark photo-stage-frame shadow-[0_22px_46px_-12px_rgba(46,26,12,0.58)]"
              style={{backgroundImage: `url(${REAL_TEXTURES.walnutWood})`}}
            >
              <div className="relative h-72 w-full rounded-[1.5rem] overflow-hidden shadow-inner ring-1 ring-amber-200/40 bg-[radial-gradient(circle_at_50%_20%,rgba(255,251,235,0.18)_0%,rgba(28,16,8,0.48)_100%)]">
                <button
                  type="button"
                  onPointerDown={handleHitBell}
                  style={{left: `${targetPos.x}%`, top: `${targetPos.y}%`}}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-[radial-gradient(circle_at_34%_26%,#ffffff_0%,#fef08a_28%,#f59e0b_62%,#78350f_100%)] border-2 border-amber-100 shadow-[0_14px_26px_rgba(12,6,2,0.62),inset_0_2px_4px_rgba(255,255,255,0.82)] cursor-pointer active:scale-90 transition-transform flex items-center justify-center"
                  aria-label="Chạm chuông đồng"
                >
                  <span className="w-5 h-5 rounded-full bg-gradient-to-b from-amber-900 to-stone-950 shadow-inner ring-1 ring-amber-300/40" />
                </button>
              </div>
            </div>
          )}

          {selectedMode === 'matcha-foam' && (
            <div
              className="max-w-lg mx-auto p-3 rounded-[2rem] bg-cover bg-center photo-stage-frame shadow-[0_22px_44px_-12px_rgba(20,83,45,0.45)]"
              style={{backgroundImage: `url(${REAL_TEXTURES.lightOak})`}}
            >
              <div
                onPointerMove={handleMatchaMove}
                onPointerDown={() => {
                  setScore((s) => s + 1);
                  soundEngine.playMatchaWhisk(0.75);
                }}
                className="relative h-72 w-full rounded-[1.5rem] bg-[radial-gradient(circle_at_50%_40%,rgba(255,251,235,0.28)_0%,rgba(120,83,44,0.24)_100%)] flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none shadow-inner ring-1 ring-white/50"
              >
                <div className="w-56 h-56 rounded-full bg-[radial-gradient(circle_at_32%_28%,#f5efe6,#a8957e_72%,#574c40_100%)] p-4 shadow-[0_20px_36px_rgba(28,25,23,0.52)]">
                  <div className="w-full h-full rounded-full bg-[radial-gradient(circle_at_38%_32%,#d9f99d_0%,#65a30d_46%,#14532d_100%)] shadow-inner flex flex-col items-center justify-center text-white font-bold text-center px-4 ring-1 ring-white/30">
                    <span className="text-4xl font-extrabold tabular-nums drop-shadow">{score}</span>
                    <span className="text-xs opacity-95 mt-1">Vuốt tròn thật nhanh!</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedMode === 'fruit-slice' && (
            <div
              className="max-w-lg mx-auto p-3 rounded-[2rem] bg-cover bg-center photo-stage-frame-dark photo-stage-frame shadow-[0_22px_46px_-12px_rgba(67,20,7,0.62)]"
              style={{backgroundImage: `url(${REAL_TEXTURES.walnutWood})`}}
            >
              <div className="relative h-72 w-full rounded-[1.5rem] bg-[radial-gradient(circle_at_50%_20%,rgba(255,247,237,0.2)_0%,rgba(28,12,4,0.56)_100%)] overflow-hidden select-none shadow-inner ring-1 ring-amber-200/35">
                <button
                  type="button"
                  onPointerDown={handleSliceOrange}
                  style={{left: `${orangePos.x}%`, top: `${orangePos.y}%`}}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-[radial-gradient(circle_at_30%_26%,#fef9c3_0%,#fb923c_46%,#c2410c_100%)] border-2 border-orange-100/90 shadow-[0_16px_28px_rgba(0,0,0,0.55),inset_0_2px_6px_rgba(255,255,255,0.62)] cursor-pointer transition-transform ${
                    orangePos.splash ? 'scale-125' : 'active:scale-90'
                  }`}
                  aria-label="Chém quả cam"
                >
                  <span className="absolute -top-2 right-5 w-5 h-3 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-700 rotate-25 shadow-sm" />
                </button>
              </div>
            </div>
          )}
          {selectedMode === 'boat-race' && (
            <BoatRaceDuel
              active={phase === 'playing'}
              onScoreChange={(s) => {
                scoreRef.current = s;
                setScore(s);
              }}
            />
          )}

          {selectedMode === 'tree-climb' && (
            <TreeClimbDuel
              active={phase === 'playing'}
              onScoreChange={(s) => {
                scoreRef.current = s;
                setScore(s);
              }}
            />
          )}

          {selectedMode === 'camping-cozy' && (
            <CampingDuel
              active={phase === 'playing'}
              onScoreChange={(s) => {
                scoreRef.current = s;
                setScore(s);
              }}
            />
          )}

          {selectedMode === 'farm-fish' && (
            <FarmFishDuel
              active={phase === 'playing'}
              onScoreChange={(s) => {
                scoreRef.current = s;
                setScore(s);
              }}
            />
          )}
        </section>
      )}

      {/* Trạng thái nộp bài / Kết quả */}
      {phase === 'submitting' && (
        <div className="cartoon-card rounded-3xl p-8 text-center text-sm font-semibold text-[var(--text-secondary)]">
          Đang lưu kết quả lên máy chủ...
        </div>
      )}

      {phase === 'result' && lastResult && (
        <section className="cartoon-card rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center">
            <Trophy className="w-6 h-6 text-amber-500" />
          </div>

          {lastResult.kind === 'create' ||
          (lastResult.kind === 'creator-score' && lastResult.challenge.status === 'open') ? (
            <>
              <h2 className="text-xl font-extrabold font-display text-[var(--text-primary)]">
                {lastResult.kind === 'create'
                  ? 'Đã tạo phòng thách đấu thành công!'
                  : 'Đã lưu điểm lượt chủ phòng!'}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Điểm của bạn: <strong className="tabular-nums">{lastResult.challenge.creatorScore}đ</strong> (
                {MODE_META[lastResult.challenge.mode].label}). Chia sẻ mã phòng này cho bạn bè nhé:
              </p>
              <div className="inline-flex items-center gap-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-5 py-3">
                <span className="text-2xl font-extrabold font-display tracking-wider text-[var(--accent-primary)] font-mono">
                  {lastResult.challenge.code}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(lastResult.challenge.code)}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-cartoon)] cursor-pointer"
                >
                  {copiedCode === lastResult.challenge.code ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : lastResult.challenge.status === 'open' ? (
            <>
              <h2 className="text-xl font-extrabold font-display text-[var(--text-primary)]">
                Đã ghi điểm lượt của bạn!
              </h2>
              <p className="text-sm text-[var(--text-secondary)] tabular-nums">
                Bạn ghi được <strong>{lastResult.challenge.opponentScore}đ</strong> ở phòng{' '}
                <strong className="font-mono">{lastResult.challenge.code}</strong>. Đang chờ{' '}
                <strong>{lastResult.challenge.creatorNickname}</strong> hoàn thành lượt chủ phòng để chốt kết quả!
              </p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-extrabold font-display text-[var(--text-primary)]">
                {lastResult.challenge.winner === 'draw'
                  ? 'Hòa nhau ngang tài! (+15đ BXH)'
                  : (lastResult.challenge.winner === 'opponent' && lastResult.kind === 'accept') ||
                      (lastResult.challenge.winner === 'creator' && lastResult.kind === 'creator-score')
                    ? 'Chiến thắng rực rỡ! (+35đ BXH)'
                    : 'Tiếc quá, đối thủ thắng lần này!'}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] tabular-nums">
                {lastResult.challenge.creatorNickname}: <strong>{lastResult.challenge.creatorScore}đ</strong> —{' '}
                {lastResult.challenge.opponentNickname}: <strong>{lastResult.challenge.opponentScore}đ</strong>
              </p>
            </>
          )}

          <div>
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="cartoon-btn-primary rounded-full px-6 py-2.5 text-xs font-semibold cursor-pointer"
            >
              Về đấu trường
            </button>
          </div>
        </section>
      )}

      {/* Tạo phòng thách đấu có mã ngay & Nhập mã bạn bè */}
      {phase === 'idle' && (
        <div className="space-y-5">
          {/* Card nổi bật khi vừa tạo mã phòng thách đấu */}
          {createdRoomBanner && (
            <section className="rounded-3xl bg-gradient-to-r from-amber-50 via-orange-50/70 to-rose-50/70 dark:from-amber-950/50 dark:via-slate-900 dark:to-rose-950/40 border-2 border-amber-400/70 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <span>Mã phòng thách đấu của bạn đã sẵn sàng</span>
                  {createdRoomBanner.visibility === 'private' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/10 dark:bg-white/10 px-2 py-0.5 text-[11px]">
                      <EyeOff className="w-3 h-3" />
                      Riêng tư
                    </span>
                  )}
                  {createdRoomBanner.hasPassword && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px]">
                      <Lock className="w-3 h-3" />
                      Có mật khẩu
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-3xl font-extrabold font-mono tracking-widest text-[var(--accent-primary)]">
                    {createdRoomBanner.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(createdRoomBanner.code)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent-primary)]"
                  >
                    {copiedCode === createdRoomBanner.code ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép mã</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Trò chơi: <strong>{MODE_META[createdRoomBanner.mode].label}</strong>. Gửi mã cho bạn bè rồi bấm chơi lượt của bạn!
                </p>
              </div>
              <button
                type="button"
                onClick={() => startDuel(createdRoomBanner.mode, {creatorTarget: createdRoomBanner})}
                className="cartoon-btn-primary inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Chơi lượt của bạn (30s)</span>
              </button>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Tạo phòng có mã ngay */}
            <div className="lg:col-span-2 cartoon-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold font-display text-[var(--text-primary)] flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>Tạo phòng thách đấu có mã ngay</span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Nhận mã <span className="font-mono font-bold">MC-XXXX</span> ngay lập tức trước khi chơi — chọn phòng thường hoặc phòng riêng có mật khẩu tùy chọn.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">Biệt danh của bạn</span>
                  <input
                    type="text"
                    value={nicknameInput}
                    onChange={(e) => setNicknameInput(e.target.value.slice(0, 28))}
                    placeholder="Biệt danh của bạn"
                    className="w-full rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] min-h-[52px]"
                  />
                </label>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">Chọn trò chơi thách đấu</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap(1.08);
                      setPickerOpen(true);
                    }}
                    className="w-full min-h-[52px] rounded-2xl bg-[var(--bg-elevated)] border-2 border-[var(--border-cartoon)] hover:border-[var(--accent-primary)] px-3 py-1.5 flex items-center justify-between gap-2.5 text-left cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ChallengeThumbnail id={createMode} className="w-9 h-9" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                          {MODE_META[createMode].label}
                        </p>
                        <p className="text-[10px] font-medium text-[var(--text-muted)] truncate">
                          {MODE_META[createMode].exclusive ? 'Đặc quyền Thách đấu' : 'Phản xạ nhanh'} · Bấm để đổi
                        </p>
                      </div>
                    </div>
                    <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCreateVisibility('public');
                      setCreatePassword('');
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-bold cursor-pointer transition ${
                      createVisibility === 'public'
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Phòng thường</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateVisibility('private')}
                    className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-bold cursor-pointer transition ${
                      createVisibility === 'private'
                        ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Phòng riêng</span>
                  </button>
                </div>

                {createVisibility === 'private' ? (
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={createPassword}
                      onChange={(e) => setCreatePassword(e.target.value.slice(0, 32))}
                      placeholder="Mật khẩu (bỏ trống = không khóa)"
                      className="w-full rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] pl-9 pr-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={creatingRoom}
                    onClick={handleCreateInstantRoom}
                    className="cartoon-btn-primary rounded-2xl px-4 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {creatingRoom ? 'Đang tạo mã...' : 'Tạo mã phòng ngay'}
                  </button>
                )}
              </div>

              {createVisibility === 'private' && (
                <button
                  type="button"
                  disabled={creatingRoom}
                  onClick={handleCreateInstantRoom}
                  className="cartoon-btn-primary w-full rounded-2xl px-4 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {creatingRoom
                    ? 'Đang tạo mã phòng riêng...'
                    : createPassword.trim()
                      ? 'Tạo mã phòng riêng (có mật khẩu)'
                      : 'Tạo mã phòng riêng (không mật khẩu)'}
                </button>
              )}
            </div>

            {/* Vào bằng mã phòng */}
            <div className="cartoon-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h2 className="text-base font-bold font-display text-[var(--text-primary)]">
                  Vào bằng mã phòng
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Nhập mã <span className="font-mono font-bold">MC-XXXX</span> bạn bè gửi (hỗ trợ cả phòng riêng &amp; phòng có mật khẩu).
                </p>
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value.toUpperCase().slice(0, 8));
                    setJoinNeedsPassword(false);
                  }}
                  placeholder="VD: MC-8K2P"
                  className="w-full rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2.5 text-sm font-mono font-bold tracking-wider text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={joinPassword}
                    onChange={(e) => setJoinPassword(e.target.value.slice(0, 32))}
                    placeholder={
                      joinNeedsPassword
                        ? 'Nhập mật khẩu để mở khóa phòng!'
                        : 'Mật khẩu phòng (nếu có)'
                    }
                    className={`w-full rounded-2xl bg-[var(--bg-elevated)] border pl-9 pr-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:ring-2 ${
                      joinNeedsPassword
                        ? 'border-amber-500 ring-1 ring-amber-400 focus:ring-amber-500'
                        : 'border-[var(--border-cartoon)] focus:ring-[var(--accent-primary)]'
                    }`}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={lookingUp}
                onClick={handleJoinByCode}
                className="cartoon-btn-primary w-full rounded-2xl py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {lookingUp ? 'Đang kiểm tra mã...' : 'Vào phòng & So tài'}
              </button>
            </div>
          </div>

          {/* Chơi nhanh 30s để mở kèo công khai */}
          <div className="cartoon-card rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base sm:text-lg font-bold font-display text-[var(--text-primary)]">
              Hoặc bấm chơi nhanh 30s để mở kèo công khai
            </h2>

            <div className="space-y-4">
              <div className="space-y-2.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Đặc quyền chỉ có tại Đấu trường Thách đấu</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {EXCLUSIVE_MODES.map((mode) => {
                    const info = MODE_META[mode];
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => startDuel(mode)}
                        className="cartoon-card-interactive rounded-2xl bg-gradient-to-br from-amber-50/90 via-[var(--bg-elevated)] to-[var(--bg-surface)] dark:from-amber-950/30 dark:via-[var(--bg-elevated)] dark:to-[var(--bg-surface)] border border-amber-300/70 dark:border-amber-700/60 p-4 text-left hover:border-amber-500 transition cursor-pointer group flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <ChallengeThumbnail
                            id={mode}
                            className="w-13 h-13 transition-transform duration-200 group-hover:scale-105"
                          />
                          <span style={{color: info.accent}} className="text-[10px] font-extrabold uppercase tracking-wide">
                            Đặc quyền
                          </span>
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold font-display text-[var(--text-primary)]">
                            {info.label}
                          </h3>
                          <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                            {info.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  Thử thách phản xạ nhanh 30 giây
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {CLASSIC_MODES.map((mode) => {
                    const info = MODE_META[mode];
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => startDuel(mode)}
                        className="cartoon-card-interactive rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 text-left hover:border-[var(--accent-primary)] transition cursor-pointer group flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <ChallengeThumbnail
                            id={mode}
                            className="w-13 h-13 transition-transform duration-200 group-hover:scale-105"
                          />
                          <span style={{color: info.accent}} className="text-[10px] font-extrabold uppercase tracking-wide">
                            30 giây
                          </span>
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold font-display text-[var(--text-primary)]">
                            {info.label}
                          </h3>
                          <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                            {info.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bảng phòng thách đấu đang mở */}
      <section className="cartoon-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-base font-bold font-display text-[var(--text-primary)]">
              Phòng thách đấu đang mở ({data?.openChallenges.length ?? 0})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => loadChallenges()}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        {!loading && (data?.openChallenges.length ?? 0) === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-cartoon)] p-8 text-center space-y-1.5">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              Chưa có phòng thách đấu công khai nào
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              MochiChill không thêm bot giả. Hãy tạo mã phòng ở trên để mời bạn bè so tài ngay nhé!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data?.openChallenges.map((c) => (
              <div
                key={c.code}
                className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChallengeThumbnail id={c.mode} className="w-11 h-11" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-mono font-extrabold tracking-wider">
                        {c.code}
                      </span>
                      <span className="text-[11px] font-bold text-[var(--text-muted)]">
                        {MODE_META[c.mode].short} · {formatTimeAgo(c.createdAt)}
                      </span>
                      {c.visibility === 'private' && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          <EyeOff className="w-3 h-3" /> Riêng
                        </span>
                      )}
                      {c.hasPassword && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          <Lock className="w-3 h-3" /> Khóa
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {c.creatorNickname}
                      {c.creatorScore !== null
                        ? ` — ${c.creatorScore}đ`
                        : c.waitingForCreator
                          ? ' — Chờ chủ phòng chơi'
                          : ' — Chưa chơi lượt đầu'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(c.code)}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    {copiedCode === c.code ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Mã</span>
                      </>
                    )}
                  </button>

                  {c.canSubmitCreatorScore ? (
                    <button
                      type="button"
                      onClick={() => startDuel(c.mode, {creatorTarget: c})}
                      className="cartoon-btn-primary rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      Chơi lượt bạn
                    </button>
                  ) : c.canAccept ? (
                    <button
                      type="button"
                      onClick={() => startDuel(c.mode, {acceptTarget: c})}
                      className="cartoon-btn-primary rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      Thách đấu
                    </button>
                  ) : null}

                  {c.canCancel && (
                    <button
                      type="button"
                      onClick={() => handleCancelChallenge(c.code)}
                      aria-label={`Huỷ phòng thách đấu ${c.code}`}
                      className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Kết quả đối đầu gần đây */}
      {(data?.recentMatches.length ?? 0) > 0 && (
        <section className="cartoon-card rounded-3xl p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-bold font-display text-[var(--text-primary)]">
            Trận đấu gần đây
          </h2>
          <div className="divide-y divide-[var(--border-cartoon)]">
            {data?.recentMatches.slice(0, 8).map((m) => (
              <div key={m.code} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-[var(--text-muted)]">{MODE_META[m.mode].short}</span>
                  <span className="font-semibold text-[var(--text-primary)] truncate">
                    {m.creatorNickname} ({m.creatorScore}đ) vs {m.opponentNickname} ({m.opponentScore}đ)
                  </span>
                </div>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {m.winner === 'draw'
                    ? 'Hòa'
                    : m.winner === 'creator'
                      ? `${m.creatorNickname} thắng`
                      : `${m.opponentNickname} thắng`}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
        </>
      )}

      <GamePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selectedId={arenaTab === 'rooms' ? onlineGameType : createMode}
        onSelect={handlePickerSelect}
      />
    </div>
  );
};
