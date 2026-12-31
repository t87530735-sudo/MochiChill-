import React, {useEffect, useState} from 'react';
import {CheckCircle2, ExternalLink, Flame, RefreshCw} from 'lucide-react';
import type {StreakCompetitionState} from '../types/hub';
import {soundEngine} from '../utils/soundEngine';

function getLocalDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLast7Days(): Array<{date: string; shortLabel: string}> {
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const out: Array<{date: string; shortLabel: string}> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    out.push({date: `${y}-${m}-${day}`, shortLabel: days[d.getDay()]});
  }
  return out;
}

interface LiveStreakWidgetViewProps {
  streakState: StreakCompetitionState | null;
  onRefresh: () => Promise<void>;
  onCheckIn: () => Promise<void>;
  onOpenApp: () => void;
}

export const LiveStreakWidgetView: React.FC<LiveStreakWidgetViewProps> = ({
  streakState,
  onRefresh,
  onCheckIn,
  onOpenApp,
}) => {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'}),
  );
  const [checkingIn, setCheckingIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const clockTimer = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'}));
    }, 15000);
    const syncTimer = window.setInterval(() => {
      void onRefresh();
    }, 60000);
    return () => {
      window.clearInterval(clockTimer);
      window.clearInterval(syncTimer);
    };
  }, [onRefresh]);

  const streakDays = streakState?.streakDays ?? 0;
  const checkedInToday = Boolean(streakState?.checkedInToday);
  const rank = streakState?.rank ?? 1;
  const score = streakState?.competitionScore ?? 0;
  const historySet = new Set(streakState?.historyDates ?? []);
  const last7 = getLast7Days();
  const todayStr = getLocalDateString();

  return (
    <main className="min-h-screen w-full bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-[2rem] bg-gradient-to-br from-orange-500 via-amber-500 to-rose-500 p-[2px] shadow-2xl">
        <div className="rounded-[calc(2rem-2px)] bg-slate-900 p-5 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                MochiChill · Live Widget
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold tabular-nums text-slate-300">{clock}</span>
              <button
                type="button"
                aria-label="Làm mới dữ liệu"
                onClick={async () => {
                  setRefreshing(true);
                  try {
                    await onRefresh();
                  } finally {
                    setRefreshing(false);
                  }
                }}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Big Live Streak */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 shadow-lg flex items-center justify-center">
                <Flame className="w-8 h-8 fill-white text-white" />
              </div>
              <div>
                <p className="text-4xl font-black font-display tabular-nums leading-none">
                  {streakDays}
                  <span className="ml-1.5 text-base font-bold text-amber-300">ngày</span>
                </p>
                <p className="mt-1 text-xs font-bold text-slate-300 tabular-nums">
                  Hạng #{rank} · {score} điểm
                </p>
              </div>
            </div>
          </div>

          {/* Live 7-day strip */}
          <div className="grid grid-cols-7 gap-1.5">
            {last7.map((d) => {
              const done = historySet.has(d.date) || (d.date === todayStr && checkedInToday);
              return (
                <div
                  key={d.date}
                  className={`rounded-xl py-2 text-center text-[11px] font-extrabold ${
                    done
                      ? 'bg-gradient-to-b from-orange-400 to-orange-500 text-slate-950 shadow'
                      : 'bg-white/8 text-slate-400'
                  }`}
                >
                  {d.shortLabel}
                </div>
              );
            })}
          </div>

          {/* Interactive Actions */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={checkedInToday || checkingIn}
              onClick={async () => {
                setCheckingIn(true);
                try {
                  soundEngine.playCelebrate();
                  await onCheckIn();
                } finally {
                  setCheckingIn(false);
                }
              }}
              className={`w-full rounded-2xl py-3 text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
                checkedInToday
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                  : 'bg-orange-500 hover:bg-orange-400 text-slate-950 shadow-lg'
              }`}
            >
              {checkedInToday ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Đã điểm danh hôm nay</span>
                </>
              ) : (
                <>
                  <Flame className="w-4 h-4 fill-current" />
                  <span>{checkingIn ? 'Đang điểm danh...' : 'Điểm danh ngay (+25đ)'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenApp}
              className="w-full rounded-2xl py-2.5 bg-white/10 hover:bg-white/15 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <span>Mở MochiChill (Game & Lab 3D)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
