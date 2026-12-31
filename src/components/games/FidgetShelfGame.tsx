import React, {useState, useRef, useEffect} from 'react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress} from '../../utils/gameProgress';

const KALIMBA_NOTES = [
  {label: 'Đô', freq: 523.25, color: '#F43F5E'},
  {label: 'Rê', freq: 587.33, color: '#F97316'},
  {label: 'Mi', freq: 659.25, color: '#EAB308'},
  {label: 'Sol', freq: 783.99, color: '#10B981'},
  {label: 'La', freq: 880.0, color: '#0EA5E9'},
  {label: 'Đô²', freq: 1046.5, color: '#8B5CF6'},
];

export const FidgetShelfGame: React.FC = () => {
  const [switchOn, setSwitchOn] = useState(true);
  const [zipValue, setZipValue] = useState(35);
  const [bellRing, setBellRing] = useState(false);
  const [cubeClicks, setCubeClicks] = useState(0);
  const [cradleSwinging, setCradleSwinging] = useState(true);

  const cradleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cradleSwingRef = useRef(true);

  useEffect(() => {
    cradleSwingRef.current = cradleSwinging;
  }, [cradleSwinging]);

  useEffect(() => {
    const canvas = cradleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const draw = () => {
      if (cradleSwingRef.current) phase += 0.065;
      const swing = cradleSwingRef.current ? Math.sin(phase) * 0.55 : 0;

      ctx.clearRect(0, 0, 220, 120);
      ctx.fillStyle = '#475569';
      ctx.fillRect(30, 10, 160, 6);

      const spacing = 22;
      const startX = 110 - spacing * 2;
      for (let i = 0; i < 5; i++) {
        const pivotX = startX + i * spacing;
        const pivotY = 16;
        let angle = 0;
        if (i === 0 && swing < 0) angle = swing;
        if (i === 4 && swing > 0) angle = swing;

        const len = 70;
        const bx = pivotX + Math.sin(angle) * len;
        const by = pivotY + Math.cos(angle) * len;

        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bx, by);
        ctx.stroke();

        const g = ctx.createRadialGradient(bx - 3, by - 3, 2, bx, by, 10);
        g.addColorStop(0, '#F8FAFC');
        g.addColorStop(1, '#475569');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="w-full max-w-2xl space-y-4">
      <p className="text-xs text-[var(--text-muted)] text-center">
        Tủ kệ gỗ Antistress với 6 món đồ chơi cảm giác tay nhỏ xinh — chạm vào từng món để thư giãn ngay!
      </p>

      {/* Kệ gỗ 2 tầng 6 món */}
      <div className="rounded-[2rem] border-4 border-amber-900/75 bg-gradient-to-b from-amber-800 via-amber-900 to-amber-950 p-4 sm:p-6 shadow-xl space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* 1. Công tắc đèn I/O */}
          <div className="rounded-2xl bg-amber-950/55 border-2 border-amber-700/70 p-4 flex flex-col items-center justify-between gap-3">
            <span className="text-xs font-bold text-amber-200">Công tắc Đèn I/O</span>
            <button
              type="button"
              onClick={() => {
                const next = !switchOn;
                setSwitchOn(next);
                soundEngine.playSwitchClick(next);
                soundEngine.vibrate(12);
                reportGameProgress('fidget-shelf', 1);
              }}
              className={`w-20 h-24 rounded-xl border-4 flex flex-col items-center justify-center gap-1 transition cursor-pointer shadow-md ${
                switchOn
                  ? 'bg-rose-600 border-rose-300 text-white shadow-rose-500/40'
                  : 'bg-slate-800 border-slate-600 text-slate-300'
              }`}
            >
              <span className="text-base font-black">{switchOn ? 'I' : 'O'}</span>
              <span className="w-10 h-1.5 rounded-full bg-white/60" />
              <span className="text-[10px] font-bold">{switchOn ? 'ĐANG BẬT' : 'ĐANG TẮT'}</span>
            </button>
          </div>

          {/* 2. Con lắc Newton */}
          <div className="rounded-2xl bg-amber-950/55 border-2 border-amber-700/70 p-3 flex flex-col items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-200">Con lắc Newton</span>
            <button
              type="button"
              onClick={() => {
                setCradleSwinging((s) => !s);
                soundEngine.playDiceClack(0.8);
                reportGameProgress('fidget-shelf', 1);
              }}
              className="w-full flex flex-col items-center cursor-pointer"
            >
              <canvas ref={cradleCanvasRef} width={220} height={120} className="w-full max-w-[200px] h-auto" />
              <span className="text-[11px] font-semibold text-amber-300">
                {cradleSwinging ? 'Chạm để dừng' : 'Chạm để thả lắc'}
              </span>
            </button>
          </div>

          {/* 3. Chuông Quầy Lễ Tân */}
          <div className="rounded-2xl bg-amber-950/55 border-2 border-amber-700/70 p-4 flex flex-col items-center justify-between gap-3">
            <span className="text-xs font-bold text-amber-200">Chuông Quầy Ding!</span>
            <button
              type="button"
              onClick={() => {
                setBellRing(true);
                soundEngine.playServiceBell();
                soundEngine.vibrate(14);
                reportGameProgress('fidget-shelf', 1);
                setTimeout(() => setBellRing(false), 220);
              }}
              className={`relative w-24 h-24 flex flex-col items-center justify-end cursor-pointer transition-transform ${
                bellRing ? 'scale-95' : 'hover:scale-105'
              }`}
            >
              <span
                className={`w-4 h-3 rounded-t-md bg-slate-200 border border-slate-500 transition-transform ${
                  bellRing ? 'translate-y-1.5' : ''
                }`}
              />
              <span className="w-20 h-11 rounded-t-full bg-gradient-to-b from-amber-300 to-amber-500 border-2 border-amber-800 shadow-inner" />
              <span className="w-24 h-3 rounded-full bg-slate-800 border border-slate-600" />
            </button>
          </div>
        </div>

        {/* Thanh ngăn kệ gỗ */}
        <div className="h-3 rounded-full bg-amber-700 shadow-inner" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* 4. Kéo khóa Zipper */}
          <div className="rounded-2xl bg-amber-950/55 border-2 border-amber-700/70 p-4 flex flex-col items-center justify-between gap-3">
            <span className="text-xs font-bold text-amber-200">Kéo Khóa Áo Khoác</span>
            <div className="w-full px-2 space-y-2">
              <div className="h-3 rounded-full bg-slate-700 overflow-hidden border border-slate-500">
                <div style={{width: `${zipValue}%`}} className="h-full bg-amber-400" />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={zipValue}
                onChange={(e) => {
                  setZipValue(Number(e.target.value));
                  soundEngine.playChalkStroke(0.5);
                  reportGameProgress('fidget-shelf', 1);
                }}
                aria-label="Kéo khóa"
                className="w-full accent-amber-400 cursor-pointer"
              />
              <p className="text-[11px] font-bold text-amber-300 text-center tabular-nums">
                Độ kéo: {zipValue}%
              </p>
            </div>
          </div>

          {/* 5. Nút Bấm Khối Stress */}
          <div className="rounded-2xl bg-amber-950/55 border-2 border-amber-700/70 p-4 flex flex-col items-center justify-between gap-3">
            <span className="text-xs font-bold text-amber-200">Nút Bấm Giải Tỏa</span>
            <button
              type="button"
              onClick={() => {
                setCubeClicks((c) => c + 1);
                soundEngine.playPop(cubeClicks % 6);
                soundEngine.vibrate(14);
                reportGameProgress('fidget-shelf', 1);
              }}
              className="w-20 h-20 rounded-full bg-gradient-to-b from-sky-400 to-sky-600 border-4 border-white shadow-[0_6px_0_#0369a1] active:translate-y-1.5 active:shadow-none flex items-center justify-center text-white font-extrabold text-sm cursor-pointer tabular-nums"
            >
              {cubeClicks}
            </button>
          </div>

          {/* 6. Đàn Kalimba Mini */}
          <div className="rounded-2xl bg-amber-950/55 border-2 border-amber-700/70 p-4 flex flex-col items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-200">Đàn Kalimba Gỗ</span>
            <div className="flex items-start justify-center gap-1.5 pt-1">
              {KALIMBA_NOTES.map((n, i) => {
                const heightPx = 56 - Math.abs(i - 2.5) * 6;
                return (
                  <button
                    key={n.label}
                    type="button"
                    onClick={() => {
                      soundEngine.playWindChime(i);
                      reportGameProgress('fidget-shelf', 1);
                    }}
                    style={{height: `${heightPx}px`, backgroundColor: n.color}}
                    className="w-6 rounded-b-lg border border-white/60 text-[10px] font-bold text-white flex items-end justify-center pb-1 cursor-pointer active:scale-y-95 transition-transform"
                  >
                    {n.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
