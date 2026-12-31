import React, {lazy, Suspense, useEffect, useMemo, useState} from 'react';
import {
  BookOpenCheck,
  Check,
  CheckSquare,
  Clock,
  Dices,
  Droplets,
  Flame,
  MoonStar,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wind,
  Wrench,
} from 'lucide-react';
import {soundEngine} from '../utils/soundEngine';

const AmbientMixer = lazy(() =>
  import('./tools/AmbientMixer').then((m) => ({default: m.AmbientMixer})),
);

type ToolTab = 'pomodoro' | 'breathing' | 'mixer' | 'planner' | 'journal' | 'utils';

interface TodoItem {
  id: string;
  text: string;
  priority: 'high' | 'medium' | 'low';
  done: boolean;
}

interface HabitItem {
  id: string;
  title: string;
  streak: number;
  lastDoneDate: string | null;
}

interface MoodEntry {
  id: string;
  mood: 'great' | 'calm' | 'okay' | 'tired' | 'stressed';
  note: string;
  date: string;
}

const TOOL_TABS: Array<{id: ToolTab; label: string; icon: React.ReactNode}> = [
  {id: 'pomodoro', label: 'Pomodoro', icon: <Clock className="w-4 h-4" />},
  {id: 'breathing', label: 'Hít thở', icon: <Wind className="w-4 h-4" />},
  {id: 'mixer', label: 'Âm nền', icon: <Music2 className="w-4 h-4" />},
  {id: 'planner', label: 'Việc & Thói quen', icon: <CheckSquare className="w-4 h-4" />},
  {id: 'journal', label: 'Nhật ký', icon: <BookOpenCheck className="w-4 h-4" />},
  {id: 'utils', label: 'Tiện ích nhanh', icon: <Wrench className="w-4 h-4" />},
];

const MOODS: Array<{id: MoodEntry['mood']; label: string; emoji: string; color: string}> = [
  {id: 'great', label: 'Rất vui', emoji: '😄', color: '#10B981'},
  {id: 'calm', label: 'Bình yên', emoji: '😌', color: '#0EA5E9'},
  {id: 'okay', label: 'Bình thường', emoji: '🙂', color: '#64748B'},
  {id: 'tired', label: 'Mệt mỏi', emoji: '😪', color: '#F59E0B'},
  {id: 'stressed', label: 'Căng thẳng', emoji: '😣', color: '#F43F5E'},
];

const TODAY_KEY = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const YESTERDAY_KEY = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

function formatMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ToolsHub: React.FC = () => {
  const [tab, setTab] = useState<ToolTab>('pomodoro');

  // ---------- 1. POMODORO ----------
  const [pomoMode, setPomoMode] = useState<'25/5' | '50/10' | '15/3'>('25/5');
  const [pomoPhase, setPomoPhase] = useState<'focus' | 'break'>('focus');
  const [pomoRunning, setPomoRunning] = useState(false);
  const pomoDurations = useMemo(() => {
    const [f, b] = pomoMode.split('/').map(Number);
    return {focus: f * 60, break: b * 60};
  }, [pomoMode]);
  const [pomoLeft, setPomoLeft] = useState(25 * 60);
  const [pomoCount, setPomoCount] = useState<number>(() => {
    const saved = loadJson<{date: string; count: number}>('mochichill_pomo_daily', {
      date: TODAY_KEY(),
      count: 0,
    });
    return saved.date === TODAY_KEY() ? saved.count : 0;
  });

  useEffect(() => {
    if (!pomoRunning) return;
    const iv = window.setInterval(() => {
      setPomoLeft((prev) => {
        if (prev <= 1) {
          soundEngine.playCelebrate();
          if (pomoPhase === 'focus') {
            setPomoCount((c) => {
              const next = c + 1;
              saveJson('mochichill_pomo_daily', {date: TODAY_KEY(), count: next});
              return next;
            });
            setPomoPhase('break');
            return pomoDurations.break;
          }
          setPomoPhase('focus');
          setPomoRunning(false);
          return pomoDurations.focus;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [pomoRunning, pomoPhase, pomoDurations]);

  const switchPomoMode = (mode: '25/5' | '50/10' | '15/3') => {
    setPomoMode(mode);
    setPomoRunning(false);
    setPomoPhase('focus');
    const [f] = mode.split('/').map(Number);
    setPomoLeft(f * 60);
  };

  const pomoTotal = pomoPhase === 'focus' ? pomoDurations.focus : pomoDurations.break;
  const pomoProgress = Math.max(0, Math.min(1, 1 - pomoLeft / pomoTotal));
  const ringRadius = 78;
  const ringCirc = 2 * Math.PI * ringRadius;

  // ---------- 2. GUIDED BREATHING ----------
  const [breathPattern, setBreathPattern] = useState<'478' | 'box' | 'calm'>('478');
  const [breathActive, setBreathActive] = useState(false);
  const [breathPhaseIdx, setBreathPhaseIdx] = useState(0);
  const [breathSecLeft, setBreathSecLeft] = useState(4);
  const [breathCycles, setBreathCycles] = useState(0);

  const phases = useMemo(() => {
    if (breathPattern === '478') {
      return [
        {label: 'Hít vào thật sâu', secs: 4, scale: 'scale-125', color: 'from-sky-400 to-cyan-300'},
        {label: 'Giữ hơi nhẹ nhàng', secs: 7, scale: 'scale-125', color: 'from-indigo-400 to-sky-400'},
        {label: 'Thở ra chậm rãi', secs: 8, scale: 'scale-90', color: 'from-emerald-400 to-teal-300'},
      ];
    }
    if (breathPattern === 'box') {
      return [
        {label: 'Hít vào', secs: 4, scale: 'scale-125', color: 'from-sky-400 to-blue-300'},
        {label: 'Giữ hơi', secs: 4, scale: 'scale-125', color: 'from-indigo-400 to-violet-400'},
        {label: 'Thở ra', secs: 4, scale: 'scale-90', color: 'from-emerald-400 to-teal-300'},
        {label: 'Nghỉ', secs: 4, scale: 'scale-90', color: 'from-slate-400 to-sky-300'},
      ];
    }
    return [
      {label: 'Hít vào', secs: 4, scale: 'scale-125', color: 'from-sky-400 to-cyan-300'},
      {label: 'Thở ra', secs: 4, scale: 'scale-90', color: 'from-emerald-400 to-teal-300'},
    ];
  }, [breathPattern]);

  useEffect(() => {
    if (!breathActive) return;
    const iv = window.setInterval(() => {
      setBreathSecLeft((s) => {
        if (s <= 1) {
          setBreathPhaseIdx((idx) => {
            const next = (idx + 1) % phases.length;
            if (next === 0) setBreathCycles((c) => c + 1);
            setBreathSecLeft(phases[next].secs);
            return next;
          });
          soundEngine.playUiTap(1.05);
          return s;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [breathActive, phases]);

  const currentBreath = phases[breathPhaseIdx] ?? phases[0];

  // ---------- 3. TO-DO & HABITS ----------
  const [todos, setTodos] = useState<TodoItem[]>(() =>
    loadJson<TodoItem[]>('mochichill_todos', []),
  );
  const [todoText, setTodoText] = useState('');
  const [todoPriority, setTodoPriority] = useState<TodoItem['priority']>('medium');
  const [todoFilter, setTodoFilter] = useState<'all' | 'active' | 'done'>('all');

  const [habits, setHabits] = useState<HabitItem[]>(() =>
    loadJson<HabitItem[]>('mochichill_habits', [
      {id: 'h1', title: 'Uống đủ 2L nước', streak: 0, lastDoneDate: null},
      {id: 'h2', title: 'Đọc sách 20 phút', streak: 0, lastDoneDate: null},
      {id: 'h3', title: 'Vươn vai / nghỉ mắt', streak: 0, lastDoneDate: null},
    ]),
  );
  const [habitInput, setHabitInput] = useState('');

  useEffect(() => saveJson('mochichill_todos', todos), [todos]);
  useEffect(() => saveJson('mochichill_habits', habits), [habits]);

  const filteredTodos = todos.filter((t) =>
    todoFilter === 'all' ? true : todoFilter === 'done' ? t.done : !t.done,
  );

  // ---------- 4. MOOD JOURNAL ----------
  const [mood, setMood] = useState<MoodEntry['mood']>('calm');
  const [journalNote, setJournalNote] = useState('');
  const [entries, setEntries] = useState<MoodEntry[]>(() =>
    loadJson<MoodEntry[]>('mochichill_journal', []),
  );
  useEffect(() => saveJson('mochichill_journal', entries), [entries]);

  const addJournalEntry = () => {
    const trimmed = journalNote.trim();
    if (!trimmed) return;
    soundEngine.playCelebrate();
    setEntries((prev) => [
      {
        id: `${Date.now()}`,
        mood,
        note: trimmed,
        date: new Date().toLocaleString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
      ...prev,
    ]);
    setJournalNote('');
  };

  // ---------- 5. QUICK UTILS (Water, Sleep, Spinner) ----------
  const [waterState, setWaterState] = useState<{date: string; cups: number; goal: number}>(() => {
    const saved = loadJson<{date: string; cups: number; goal: number}>('mochichill_water', {
      date: TODAY_KEY(),
      cups: 0,
      goal: 8,
    });
    return saved.date === TODAY_KEY() ? saved : {date: TODAY_KEY(), cups: 0, goal: saved.goal || 8};
  });
  useEffect(() => saveJson('mochichill_water', waterState), [waterState]);

  const [wakeTime, setWakeTime] = useState('06:30');
  const sleepSuggestions = useMemo(() => {
    const [hh, mm] = wakeTime.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return [];
    const base = hh * 60 + mm;
    return [6, 5, 4].map((cycles) => {
      const totalMins = (base - cycles * 90 - 15 + 1440 * 2) % 1440;
      const sh = String(Math.floor(totalMins / 60)).padStart(2, '0');
      const sm = String(totalMins % 60).padStart(2, '0');
      return {cycles, time: `${sh}:${sm}`, hours: (cycles * 1.5).toFixed(1)};
    });
  }, [wakeTime]);

  const [choicesRaw, setChoicesRaw] = useState('Trà sữa\nBánh mì\nPhở bò\nCơm tấm');
  const [pickedChoice, setPickedChoice] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);

  const spinDecision = () => {
    const list = choicesRaw
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length === 0) return;
    soundEngine.playUiTap(1.1);
    setSpinning(true);
    window.setTimeout(() => {
      const pick = list[Math.floor(Math.random() * list.length)];
      setPickedChoice(pick);
      setSpinning(false);
      soundEngine.playCelebrate();
    }, 650);
  };

  const today = TODAY_KEY();
  const yesterday = YESTERDAY_KEY();

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="cartoon-card rounded-3xl p-5 sm:p-7 space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
          <Sparkles className="w-4 h-4" />
          <span>Góc Tiện Ích · Không phải trò chơi</span>
        </p>
        <h1 className="text-xl sm:text-2xl font-extrabold font-display text-[var(--text-primary)]">
          Tập trung, thư giãn &amp; chăm sóc bản thân mỗi ngày
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
          Toàn bộ dữ liệu (việc cần làm, thói quen, nhật ký, số ly nước, Pomodoro) được lưu tự động ngay trên thiết bị của bạn.
        </p>
      </section>

      {/* Sub-navigation */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {TOOL_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.05);
                setTab(t.id);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition ${
                active
                  ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] shadow-sm'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-cartoon)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Panel */}
      <div className="cartoon-card rounded-3xl p-5 sm:p-7">
        {/* 1. POMODORO */}
        {tab === 'pomodoro' && (
          <div className="max-w-md mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-1">
              {(['25/5', '50/10', '15/3'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchPomoMode(m)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold cursor-pointer transition ${
                    pomoMode === m
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {m} phút
                </button>
              ))}
            </div>

            <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180">
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-[var(--bg-elevated)]"
                />
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke={pomoPhase === 'focus' ? '#0EA5E9' : '#10B981'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringCirc * (1 - pomoProgress)}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {pomoPhase === 'focus' ? 'Đang tập trung' : 'Giờ nghỉ ngắn'}
                </span>
                <span className="text-4xl font-extrabold font-display tabular-nums text-[var(--text-primary)] mt-1">
                  {formatMMSS(pomoLeft)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.08);
                  setPomoRunning((r) => !r);
                }}
                className="cartoon-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-extrabold cursor-pointer"
              >
                {pomoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{pomoRunning ? 'Tạm dừng' : 'Bắt đầu'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPomoRunning(false);
                  setPomoPhase('focus');
                  setPomoLeft(pomoDurations.focus);
                }}
                aria-label="Đặt lại đồng hồ"
                className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Hoàn thành hôm nay: <strong className="text-[var(--accent-primary)] tabular-nums">{pomoCount}</strong> phiên tập trung
            </p>
          </div>
        )}

        {/* 2. BREATHING */}
        {tab === 'breathing' && (
          <div className="max-w-md mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-1">
              {(
                [
                  {id: '478' as const, label: '4-7-8 (Ngủ ngon)'},
                  {id: 'box' as const, label: '4-4-4-4 (Cân bằng)'},
                  {id: 'calm' as const, label: '4-4 (Nhanh)'},
                ]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setBreathPattern(p.id);
                    setBreathActive(false);
                    setBreathPhaseIdx(0);
                    setBreathSecLeft(4);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition whitespace-nowrap ${
                    breathPattern === p.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="h-52 flex items-center justify-center">
              <div
                className={`w-36 h-36 rounded-full bg-gradient-to-br ${currentBreath.color} flex flex-col items-center justify-center text-white shadow-xl transition-transform duration-1000 ease-in-out ${
                  breathActive ? currentBreath.scale : 'scale-100'
                }`}
              >
                <span className="text-3xl font-extrabold tabular-nums">
                  {breathActive ? breathSecLeft : '—'}
                </span>
                <span className="text-xs font-bold px-3 mt-1">
                  {breathActive ? currentBreath.label : 'Sẵn sàng'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (!breathActive) {
                    setBreathPhaseIdx(0);
                    setBreathSecLeft(phases[0].secs);
                  }
                  setBreathActive((a) => !a);
                }}
                className="cartoon-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-extrabold cursor-pointer"
              >
                {breathActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{breathActive ? 'Dừng' : 'Bắt đầu hít thở'}</span>
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Đã hoàn thành <strong className="text-[var(--accent-primary)] tabular-nums">{breathCycles}</strong> nhịp thở trong phiên này.
            </p>
          </div>
        )}

        {/* 3. AMBIENT MIXER */}
        {tab === 'mixer' && (
          <Suspense
            fallback={
              <div className="py-12 text-center text-xs font-bold text-[var(--text-muted)]">
                Đang khởi tạo bàn trộn âm thanh...
              </div>
            }
          >
            <AmbientMixer />
          </Suspense>
        )}

        {/* 4. PLANNER (To-Do + Habits) */}
        {tab === 'planner' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* To-Do List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold font-display text-[var(--text-primary)]">
                  Danh sách việc cần làm
                </h3>
                <div className="flex gap-1 text-[11px] font-bold">
                  {(['all', 'active', 'done'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTodoFilter(f)}
                      className={`px-2.5 py-1 rounded-full cursor-pointer ${
                        todoFilter === f
                          ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {f === 'all' ? 'Tất cả' : f === 'active' ? 'Chưa xong' : 'Xong'}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = todoText.trim();
                  if (!clean) return;
                  setTodos((prev) => [{id: `${Date.now()}`, text: clean, priority: todoPriority, done: false}, ...prev]);
                  setTodoText('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={todoText}
                  onChange={(e) => setTodoText(e.target.value)}
                  placeholder="Thêm việc mới..."
                  className="flex-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
                <select
                  value={todoPriority}
                  onChange={(e) => setTodoPriority(e.target.value as TodoItem['priority'])}
                  aria-label="Mức ưu tiên"
                  className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-2 text-xs font-bold text-[var(--text-primary)]"
                >
                  <option value="high">Cao</option>
                  <option value="medium">Vừa</option>
                  <option value="low">Thấp</option>
                </select>
                <button
                  type="submit"
                  aria-label="Thêm việc"
                  className="cartoon-btn-primary w-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredTodos.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] text-center py-8">
                    Chưa có công việc nào trong mục này.
                  </p>
                ) : (
                  filteredTodos.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setTodos((prev) =>
                            prev.map((t) => (t.id === item.id ? {...t, done: !t.done} : t)),
                          )
                        }
                        className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                            item.done
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-[var(--border-cartoon)] bg-[var(--bg-surface)]'
                          }`}
                        >
                          {item.done && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span
                          className={`text-xs font-semibold truncate ${
                            item.done ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {item.text}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                            item.priority === 'high'
                              ? 'bg-rose-500/15 text-rose-600'
                              : item.priority === 'medium'
                                ? 'bg-amber-500/15 text-amber-600'
                                : 'bg-sky-500/15 text-sky-600'
                          }`}
                        >
                          {item.priority === 'high' ? 'Cao' : item.priority === 'medium' ? 'Vừa' : 'Thấp'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTodos((prev) => prev.filter((t) => t.id !== item.id))}
                        aria-label="Xóa công việc"
                        className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Habits Tracker */}
            <div className="space-y-4">
              <h3 className="text-base font-extrabold font-display text-[var(--text-primary)]">
                Theo dõi thói quen hằng ngày
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = habitInput.trim();
                  if (!clean) return;
                  setHabits((prev) => [...prev, {id: `${Date.now()}`, title: clean, streak: 0, lastDoneDate: null}]);
                  setHabitInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={habitInput}
                  onChange={(e) => setHabitInput(e.target.value)}
                  placeholder="Thêm thói quen (VD: Chạy bộ 15p)..."
                  className="flex-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
                <button
                  type="submit"
                  aria-label="Thêm thói quen"
                  className="cartoon-btn-primary w-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {habits.map((h) => {
                  const doneToday = h.lastDoneDate === today;
                  return (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap(doneToday ? 0.9 : 1.15);
                          setHabits((prev) =>
                            prev.map((item) => {
                              if (item.id !== h.id) return item;
                              if (item.lastDoneDate === today) {
                                return {...item, lastDoneDate: null, streak: Math.max(0, item.streak - 1)};
                              }
                              const nextStreak = item.lastDoneDate === yesterday ? item.streak + 1 : 1;
                              return {...item, lastDoneDate: today, streak: nextStreak};
                            }),
                          );
                        }}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                            doneToday
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-[var(--border-cartoon)] bg-[var(--bg-surface)]'
                          }`}
                        >
                          {doneToday && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {h.title}
                        </span>
                      </button>

                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-orange-500 tabular-nums shrink-0">
                        <Flame className="w-3.5 h-3.5 fill-orange-400" />
                        {h.streak}
                      </span>
                      <button
                        type="button"
                        onClick={() => setHabits((prev) => prev.filter((item) => item.id !== h.id))}
                        aria-label="Xóa thói quen"
                        className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 5. MOOD JOURNAL */}
        {tab === 'journal' && (
          <div className="space-y-5 max-w-2xl mx-auto">
            <div className="space-y-3">
              <p className="text-sm font-extrabold text-[var(--text-primary)]">
                Hôm nay tâm trạng của bạn thế nào?
              </p>
              <div className="grid grid-cols-5 gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    className={`rounded-2xl py-2.5 px-1 flex flex-col items-center gap-1 border cursor-pointer transition ${
                      mood === m.id
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] scale-[1.03]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)]'
                    }`}
                  >
                    <span className="text-2xl">{m.emoji}</span>
                    <span className="text-[10px] font-bold text-[var(--text-primary)] text-center leading-tight">
                      {m.label}
                    </span>
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={journalNote}
                onChange={(e) => setJournalNote(e.target.value)}
                placeholder="Viết vài dòng ngắn về điều làm bạn vui hoặc suy nghĩ hôm nay..."
                className="w-full rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
              <button
                type="button"
                onClick={addJournalEntry}
                disabled={!journalNote.trim()}
                className="cartoon-btn-primary rounded-full px-5 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-45"
              >
                Lưu ghi chú
              </button>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {entries.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-6">
                  Chưa có dòng nhật ký nào. Ghi lại cảm xúc đầu tiên của bạn nhé!
                </p>
              ) : (
                entries.map((entry) => {
                  const meta = MOODS.find((m) => m.id === entry.mood) ?? MOODS[2];
                  return (
                    <div
                      key={entry.id}
                      className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="text-2xl leading-none shrink-0">{meta.emoji}</span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[var(--text-muted)]">
                            {meta.label} · {entry.date}
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--text-primary)] whitespace-pre-wrap mt-0.5">
                            {entry.note}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEntries((prev) => prev.filter((e) => e.id !== entry.id))}
                        aria-label="Xóa ghi chú"
                        className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 6. QUICK UTILITIES */}
        {tab === 'utils' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Water Tracker */}
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-500" />
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">Uống nước hôm nay</h3>
              </div>
              <p className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                {waterState.cups * 250}ml{' '}
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  / {waterState.goal * 250}ml
                </span>
              </p>
              <div className="h-2.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                <div
                  style={{width: `${Math.min(100, (waterState.cups / waterState.goal) * 100)}%`}}
                  className="h-full bg-gradient-to-r from-sky-400 to-cyan-500 rounded-full transition-all"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.12);
                    setWaterState((w) => ({...w, cups: w.cups + 1}));
                  }}
                  className="cartoon-btn-primary rounded-full px-4 py-1.5 text-xs font-extrabold cursor-pointer flex-1"
                >
                  +1 ly (250ml)
                </button>
                <button
                  type="button"
                  onClick={() => setWaterState((w) => ({...w, cups: Math.max(0, w.cups - 1)}))}
                  className="rounded-full bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
                >
                  -1
                </button>
              </div>
            </div>

            {/* Sleep Cycle Calculator */}
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <MoonStar className="w-4 h-4 text-indigo-500" />
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">Tính giờ ngủ lý tưởng</h3>
              </div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)]">
                Giờ muốn thức dậy:
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3 py-1.5 text-sm font-bold text-[var(--text-primary)]"
                />
              </label>
              <div className="space-y-1.5">
                {sleepSuggestions.map((s) => (
                  <div
                    key={s.cycles}
                    className="flex items-center justify-between text-xs rounded-lg bg-[var(--bg-surface)] px-3 py-1.5"
                  >
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-300 tabular-nums">
                      {s.time}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {s.hours} giờ ({s.cycles} chu kỳ)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Decision Spinner */}
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Dices className="w-4 h-4 text-rose-500" />
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">Chọn ngẫu nhiên</h3>
              </div>
              <textarea
                rows={3}
                value={choicesRaw}
                onChange={(e) => setChoicesRaw(e.target.value)}
                placeholder="Nhập mỗi lựa chọn 1 dòng..."
                className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] p-2.5 text-xs text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={spinDecision}
                disabled={spinning}
                className="cartoon-btn-primary w-full rounded-full py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {spinning ? 'Đang chọn...' : 'Quay chọn ngay'}
              </button>
              {pickedChoice && !spinning && (
                <p className="text-center text-sm font-extrabold text-[var(--accent-primary)]">
                  Kết quả: {pickedChoice}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
