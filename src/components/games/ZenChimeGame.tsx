import React, {useState, useEffect} from 'react';
import {Sparkles, Play, Pause} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type ChimeMode = 'woodblock' | 'bowl' | 'windchime';

const BOWL_TONES = [
  {label: '256Hz Trầm Ấm', freq: 256},
  {label: '396Hz Thư Thái', freq: 396},
  {label: '528Hz Tĩnh Tâm', freq: 528},
];

export const ZenChimeGame: React.FC = () => {
  const [mode, setMode] = useState<ChimeMode>('woodblock');
  const [bowlFreq, setBowlFreq] = useState(256);
  const [beats, setBeats] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);
  const [autoBeat, setAutoBeat] = useState(false);
  const [milestoneMsg, setMilestoneMsg] = useState<string | null>(null);

  const strike = (clientX?: number, clientY?: number, noteIndex?: number) => {
    setRippleKey((k) => k + 1);
    if (mode === 'woodblock') {
      soundEngine.playWoodenFish();
    } else if (mode === 'bowl') {
      soundEngine.playSingingBowl(bowlFreq);
    } else {
      soundEngine.playWindChime(noteIndex ?? beats);
    }
    soundEngine.vibrate(12);
    reportGameProgress('zen-chime', 1);

    setBeats((prev) => {
      const next = prev + 1;
      if (next > 0 && next % 12 === 0) {
        setMilestoneMsg(`Tuyệt vời! Bạn đã đạt ${next} nhịp tịnh tâm`);
        soundEngine.playCelebrate();
        reportGameWin('zen-chime', 0, clientX, clientY);
        setTimeout(() => setMilestoneMsg(null), 2600);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!autoBeat) return;
    const iv = setInterval(() => {
      strike();
    }, mode === 'bowl' ? 2800 : 1200);
    return () => clearInterval(iv);
  });

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex items-center gap-1 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
          {(
            [
              {id: 'woodblock', label: 'Mõ Gỗ Cute'},
              {id: 'bowl', label: 'Chuông Xoay Thiền'},
              {id: 'windchime', label: 'Chuông Gió Tre'},
            ] as {id: ChimeMode; label: string}[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                mode === m.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAutoBeat((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            autoBeat
              ? 'bg-[var(--accent-primary)] text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          {autoBeat ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>Gõ nhịp tự động: {autoBeat ? 'Bật' : 'Tắt'}</span>
        </button>
      </div>

      {mode === 'bowl' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {BOWL_TONES.map((t) => (
            <button
              key={t.freq}
              type="button"
              onClick={() => setBowlFreq(t.freq)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                bowlFreq === t.freq
                  ? 'bg-amber-500 text-white border-transparent'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-cartoon)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Sân khấu nhạc cụ thiền */}
      <div className="relative w-full max-w-md h-64 rounded-[2rem] bg-[var(--bg-elevated)] border-2 border-[var(--border-cartoon)] flex items-center justify-center overflow-hidden">
        {/* Sóng cộng hưởng */}
        <div
          key={rippleKey}
          className="pointer-events-none absolute w-48 h-48 rounded-full border-4 border-[var(--accent-primary)] opacity-25 animate-ping"
          style={{animationDuration: '1.1s', animationIterationCount: 1}}
        />

        {mode === 'woodblock' && (
          <button
            type="button"
            onPointerDown={(e) => strike(e.clientX, e.clientY)}
            className="relative z-10 cursor-pointer transition-transform active:scale-90 hover:scale-105 p-4"
            aria-label="Gõ mõ gỗ"
          >
            <svg viewBox="0 0 180 150" className="w-44 h-36 drop-shadow-md">
              <ellipse cx="90" cy="86" rx="68" ry="48" fill="#D97706" stroke="#334155" strokeWidth="5" />
              <ellipse cx="90" cy="78" rx="60" ry="40" fill="#F59E0B" />
              <path d="M52 84 Q90 98 128 84" fill="none" stroke="#451A03" strokeWidth="7" strokeLinecap="round" />
              <circle cx="66" cy="64" r="5" fill="#451A03" />
              <circle cx="114" cy="64" r="5" fill="#451A03" />
              <path d="M82 72 Q90 78 98 72" fill="none" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          </button>
        )}

        {mode === 'bowl' && (
          <button
            type="button"
            onPointerDown={(e) => strike(e.clientX, e.clientY)}
            className="relative z-10 cursor-pointer transition-transform active:scale-95 hover:scale-105 p-4"
            aria-label="Đánh chuông xoay"
          >
            <svg viewBox="0 0 200 150" className="w-48 h-36 drop-shadow-md">
              <path d="M32 62 Q32 128 100 128 Q168 128 168 62 Z" fill="#D97706" stroke="#334155" strokeWidth="5" />
              <ellipse cx="100" cy="62" rx="68" ry="18" fill="#FDE68A" stroke="#334155" strokeWidth="5" />
              <ellipse cx="100" cy="62" rx="52" ry="11" fill="#F59E0B" opacity="0.5" />
              <line x1="152" y1="22" x2="128" y2="58" stroke="#78350F" strokeWidth="9" strokeLinecap="round" />
            </svg>
          </button>
        )}

        {mode === 'windchime' && (
          <div className="relative z-10 flex items-start justify-center gap-3 pt-2">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <button
                key={idx}
                type="button"
                onPointerDown={(e) => strike(e.clientX, e.clientY, idx)}
                onPointerEnter={(e) => {
                  if (e.buttons === 1) strike(e.clientX, e.clientY, idx);
                }}
                style={{height: `${145 - idx * 14}px`}}
                className="w-7 rounded-b-2xl bg-gradient-to-b from-amber-200 to-teal-400 border-2 border-slate-700 shadow cursor-pointer transition-transform hover:-rotate-6 active:rotate-12"
                aria-label={`Ống chuông gió ${idx + 1}`}
              />
            ))}
          </div>
        )}

        {milestoneMsg && (
          <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-center gap-1.5 rounded-2xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{milestoneMsg}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <span className="text-sm font-bold text-[var(--text-secondary)] tabular-nums">
          Số nhịp thiền: {beats} (Mốc thưởng mỗi 12 nhịp)
        </span>
        <button
          type="button"
          onClick={(e) => strike(e.clientX, e.clientY)}
          className="cartoon-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold cursor-pointer"
        >
          <span>Gõ / Đánh 1 nhịp</span>
        </button>
      </div>
    </div>
  );
};
