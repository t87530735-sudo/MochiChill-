import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Flame, RotateCcw, Download, Upload, RefreshCw} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

interface SubjectPreset {
  id: string;
  name: string;
  short: string;
  color: string;
  glyph: string;
  doodle: string;
}

const SUBJECTS: SubjectPreset[] = [
  {id: 'math', name: 'Toán Học', short: 'TOÁN', color: '#2563EB', glyph: '📐', doodle: '∫ x² dx = ∞'},
  {id: 'lit', name: 'Ngữ Văn', short: 'VĂN', color: '#DB2777', glyph: '📚', doodle: 'Phân tích 5 trang'},
  {id: 'phys', name: 'Vật Lý', short: 'LÝ', color: '#7C3AED', glyph: '⚡', doodle: 'F = m · a'},
  {id: 'chem', name: 'Hóa Học', short: 'HÓA', color: '#059669', glyph: '🧪', doodle: 'H₂SO₄ + Zn'},
  {id: 'eng', name: 'Tiếng Anh', short: 'ANH', color: '#0284C7', glyph: '🇬🇧', doodle: 'Irregular Verbs'},
  {id: 'hist', name: 'Lịch Sử', short: 'SỬ', color: '#B45309', glyph: '🏛️', doodle: '1945 - 1975'},
  {id: 'geo', name: 'Địa Lý', short: 'ĐỊA', color: '#0D9488', glyph: '🌍', doodle: 'Atlat trang 12'},
  {id: 'bio', name: 'Sinh Học', short: 'SINH', color: '#16A34A', glyph: '🧬', doodle: 'ADN & ARN'},
  {id: 'it', name: 'Tin Học', short: 'TIN', color: '#475569', glyph: '💻', doodle: 'while(bug) fix()'},
];

type BatterStyle = 'karaage' | 'tempura' | 'cheese' | 'spicy';

const BATTERS: Array<{id: BatterStyle; name: string; base: string; crisp: string; burnt: string}> = [
  {id: 'karaage', name: 'Karaage Giòn', base: '#FDE68A', crisp: '#C26A18', burnt: '#431407'},
  {id: 'tempura', name: 'Tempura Nhật', base: '#FEF9C3', crisp: '#D99B3B', burnt: '#5C3A10'},
  {id: 'cheese', name: 'Phô Mai Lắc', base: '#FDE047', crisp: '#EA580C', burnt: '#4A1D08'},
  {id: 'spicy', name: 'Bột Ớt Cay', base: '#FCA5A5', crisp: '#B91C1C', burnt: '#3B0A0A'},
];

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  life: number;
  maxLife: number;
}

const W = 440;
const H = 340;

export const FrySubjectsGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const customImgRef = useRef<HTMLImageElement | null>(null);

  const [subject, setSubject] = useState<SubjectPreset>(SUBJECTS[0]);
  const [hasCustomImg, setHasCustomImg] = useState(false);
  const [batter, setBatter] = useState<BatterStyle>('karaage');
  const [phase, setPhase] = useState<'prep' | 'frying' | 'plated'>('prep');
  const [fryProgress, setFryProgress] = useState(0); // 0..1.4 (0.65..0.95 = perfect golden!)
  const [flips, setFlips] = useState(0);
  const [flipAnim, setFlipAnim] = useState(0);

  const phaseRef = useRef(phase);
  const fryRef = useRef(fryProgress);
  const batterRef = useRef(batter);
  const subjectRef = useRef(subject);
  const flipAnimRef = useRef(0);
  const bubblesRef = useRef<Bubble[]>([]);
  const steamRef = useRef<Array<{x: number; y: number; r: number; alpha: number}>>([]);
  const sizzleTimerRef = useRef(0);
  const bumpSeedRef = useRef<Array<{x: number; y: number; r: number; shade: number}>>(
    Array.from({length: 68}, (_, i) => ({
      x: ((i * 73) % 100) / 100 - 0.5,
      y: ((i * 41) % 100) / 100 - 0.5,
      r: 4 + (i % 7) * 2.1,
      shade: (i % 5) / 5,
    })),
  );

  phaseRef.current = phase;
  fryRef.current = fryProgress;
  batterRef.current = batter;
  subjectRef.current = subject;

  const drawSubjectContent = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const img = customImgRef.current;
    if (hasCustomImg && img && img.complete) {
      const scale = Math.min(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      return;
    }

    const s = subjectRef.current;
    // Rounded textbook card
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 18);
    ctx.fill();

    // Subtle paper spine & lines
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(-w / 2 + 12, -h / 2 + 10, 6, h - 20);
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 24, -h / 2 + 14, w - 36, h - 28, 12);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = '38px system-ui, sans-serif';
    ctx.fillText(s.glyph, 6, -12);

    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillStyle = s.color;
    ctx.fillText(s.short, 6, 22);

    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(s.doodle, 6, 40);
  }, [hasCustomImg]);

  const drawScene = useCallback((nowMs: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = nowMs * 0.001;
    const curPhase = phaseRef.current;
    const curFry = fryRef.current;
    const bCfg = BATTERS.find((b) => b.id === batterRef.current) ?? BATTERS[0];

    // Kitchen stove background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (curPhase === 'plated') {
      bg.addColorStop(0, '#FEF3C7');
      bg.addColorStop(1, '#E7D3B7');
    } else {
      bg.addColorStop(0, '#1E293B');
      bg.addColorStop(1, '#0F172A');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (curPhase === 'plated') {
      // Ceramic plate with blotting paper & lemon wedge
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2 + 16, 168, 118, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2 + 6, 164, 114, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Oil-absorbing paper napkin
      ctx.save();
      ctx.translate(W / 2, H / 2 + 4);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-108, -72, 216, 144, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Fresh lemon wedge
      ctx.save();
      ctx.translate(W / 2 + 112, H / 2 + 52);
      ctx.rotate(-0.5);
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, 0, 26, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(0, 0, 21, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Dipping sauce dish (chili mayo)
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2 - 118, H / 2 - 58, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = batterRef.current === 'spicy' ? '#DC2626' : '#F97316';
      ctx.beginPath();
      ctx.arc(W / 2 - 118, H / 2 - 58, 21, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Heavy cast-iron frying pan with shimmering golden oil
      const px = W / 2;
      const py = H / 2 + 8;

      // Subtle gas flame rim glow
      if (curPhase === 'frying') {
        const fg = ctx.createRadialGradient(px, py, 110, px, py, 178);
        fg.addColorStop(0, 'rgba(56,189,248,0.45)');
        fg.addColorStop(0.55, 'rgba(249,115,22,0.22)');
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(px, py, 178, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pan handle
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px + 125, py - 14, 98, 28, 12);
      ctx.fill();
      ctx.stroke();

      // Pan body
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(px, py, 152, 122, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hot golden cooking oil
      const oil = ctx.createRadialGradient(px - 22, py - 24, 15, px, py, 146);
      oil.addColorStop(0, '#FEF08A');
      oil.addColorStop(0.45, '#EAB308');
      oil.addColorStop(1, '#A16207');
      ctx.fillStyle = oil;
      ctx.beginPath();
      ctx.ellipse(px, py, 140, 110, 0, 0, Math.PI * 2);
      ctx.fill();

      // Oil shimmer ripples
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const rr = 65 + ((t * 28 + i * 28) % 68);
        ctx.beginPath();
        ctx.ellipse(px, py, rr, rr * 0.76, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Subject + crispy golden-brown karaage batter overlay!
    const bob = curPhase === 'frying' ? Math.sin(t * 14) * 2.4 : 0;
    const wiggle = curPhase === 'frying' ? Math.sin(t * 11) * 0.04 : 0;
    const fAnim = flipAnimRef.current;
    const scaleX = 1 - Math.sin(fAnim * Math.PI) * 0.85;

    ctx.save();
    ctx.translate(W / 2, H / 2 + 4 + bob);
    ctx.rotate(wiggle);
    ctx.scale(scaleX, 1 + Math.sin(fAnim * Math.PI) * 0.14);

    // Draw puffy crispy karaage crust silhouette behind & around the subject
    if (curFry > 0.03) {
      const crustAlpha = Math.min(1, curFry * 1.15);
      const crustColor = curFry < 0.55 ? bCfg.base : curFry < 1.05 ? bCfg.crisp : bCfg.burnt;

      ctx.save();
      ctx.globalAlpha = crustAlpha * 0.96;
      ctx.fillStyle = crustColor;
      for (const b of bumpSeedRef.current) {
        const bx = b.x * 168;
        const by = b.y * 124;
        ctx.beginPath();
        ctx.arc(bx, by, b.r * (0.9 + Math.min(0.45, curFry * 0.4)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw subject image/card
    drawSubjectContent(ctx, 146, 112);

    // Apply browning golden batter coating over the subject so it really looks deep-fried!
    if (curFry > 0.02) {
      const tint = curFry < 0.65 ? bCfg.base : curFry < 1.02 ? bCfg.crisp : bCfg.burnt;
      ctx.save();
      ctx.globalAlpha = Math.min(0.76, curFry * 0.58);
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.roundRect(-78, -60, 156, 120, 22);
      ctx.fill();

      // Crispy crunchy bump speckles on top
      ctx.globalAlpha = Math.min(0.85, curFry * 0.72);
      for (let i = 0; i < bumpSeedRef.current.length; i += 2) {
        const b = bumpSeedRef.current[i];
        ctx.fillStyle =
          b.shade > 0.55
            ? curFry > 1.02
              ? '#1C1917'
              : '#FEF08A'
            : curFry > 1.02
              ? '#292524'
              : bCfg.crisp;
        ctx.beginPath();
        ctx.arc(b.x * 140, b.y * 102, b.r * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();

    // Oil frying bubbles around the edges
    if (curPhase === 'frying') {
      for (const bub of bubblesRef.current) {
        const alpha = Math.max(0, 1 - bub.life / bub.maxLife);
        ctx.fillStyle = `rgba(255,253,235,${alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(bub.x, bub.y, bub.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(180,83,9,${alpha * 0.45})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Gentle rising steam wisps
    for (const st of steamRef.current) {
      ctx.fillStyle = `rgba(255,255,255,${st.alpha})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [drawSubjectContent]);

  useEffect(() => {
    let raf = 0;
    let prev = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;

      if (flipAnimRef.current > 0) {
        flipAnimRef.current = Math.max(0, flipAnimRef.current - dt * 2.8);
        setFlipAnim(flipAnimRef.current);
      }

      if (phaseRef.current === 'frying') {
        const nextFry = Math.min(1.38, fryRef.current + dt * 0.145);
        fryRef.current = nextFry;
        setFryProgress(nextFry);

        // Emit sizzling oil bubbles
        for (let i = 0; i < 2; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 48 + Math.random() * 68;
          bubblesRef.current.push({
            x: W / 2 + Math.cos(ang) * dist,
            y: H / 2 + 4 + Math.sin(ang) * dist * 0.72,
            r: 2.5 + Math.random() * 5.2,
            vy: -14 - Math.random() * 20,
            life: 0,
            maxLife: 0.35 + Math.random() * 0.3,
          });
        }

        // Gentle sizzle sound pulse
        sizzleTimerRef.current -= dt;
        if (sizzleTimerRef.current <= 0) {
          sizzleTimerRef.current = 0.24;
          soundEngine.playDiceClack(0.18);
        }

        // Steam wisps
        if (Math.random() < 0.25) {
          steamRef.current.push({
            x: W / 2 + (Math.random() - 0.5) * 140,
            y: H / 2 - 20,
            r: 8 + Math.random() * 12,
            alpha: 0.24,
          });
        }
      }

      // Update bubbles
      bubblesRef.current = bubblesRef.current.filter((b) => {
        b.life += dt;
        b.y += b.vy * dt;
        return b.life < b.maxLife;
      });

      // Update steam
      steamRef.current = steamRef.current.filter((s) => {
        s.y -= 32 * dt;
        s.r += 9 * dt;
        s.alpha -= 0.18 * dt;
        return s.alpha > 0.01;
      });

      drawScene(now);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [drawScene]);

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        customImgRef.current = img;
        setHasCustomImg(true);
        setPhase('prep');
        setFryProgress(0);
        soundEngine.playUiTap(1.1);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleStartFry = () => {
    soundEngine.playDuelBell(false);
    setFryProgress(0.08);
    setFlips(0);
    setPhase('frying');
    reportGameProgress('fry-subjects', 1);
  };

  const handleFlip = () => {
    if (phase !== 'frying') return;
    flipAnimRef.current = 1;
    setFlips((f) => f + 1);
    soundEngine.playWoodenFish();
  };

  const handlePullOut = () => {
    setPhase('plated');
    soundEngine.playCelebrate();
    if (fryProgress >= 0.65 && fryProgress <= 0.98) reportGameWin('fry-subjects', 2);
    else reportGameProgress('fry-subjects', 2);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    soundEngine.playUiTap(1.15);
    const link = document.createElement('a');
    link.download = `chien-${subject.id}-${batter}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const reset = () => {
    soundEngine.playUiTap(1.0);
    setPhase('prep');
    setFryProgress(0);
    setFlips(0);
    bubblesRef.current = [];
    steamRef.current = [];
  };

  const crispLabel =
    fryProgress < 0.3
      ? 'Mới nhúng bột (Sống)'
      : fryProgress < 0.65
        ? 'Đang lên màu vàng nhẹ...'
        : fryProgress <= 0.98
          ? '🌟 VÀNG RUỘM HOÀN HẢO!'
          : fryProgress <= 1.15
            ? 'Hơi xém cạnh!'
            : 'Cháy khét thành than rồi!';

  return (
    <div className="w-full max-w-2xl flex flex-col items-center gap-4 select-none">
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold font-display text-[var(--text-primary)] flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-500" />
            <span>Chiên Môn Học (Karaage Học Đường)</span>
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Chọn môn học hoặc tải ảnh bài tập lên rồi thả vào chảo dầu sôi giòn tan!
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 text-sky-500" />
          <span>Tải ảnh riêng</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUploadImage}
          className="hidden"
        />
      </div>

      {/* Crispiness Gauge */}
      <div className="w-full space-y-1">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-[var(--text-primary)]">{crispLabel}</span>
          <span className="tabular-nums text-[var(--text-muted)]">
            Lật chảo: {flips} lần · {Math.round(Math.min(100, (fryProgress / 0.95) * 100))}%
          </span>
        </div>
        <div className="relative h-3 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-cartoon)]">
          {/* Golden perfect zone marker */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-[47%] w-[24%] bg-emerald-400/35 border-x border-emerald-500/60"
          />
          <div
            style={{width: `${Math.min(100, (fryProgress / 1.38) * 100)}%`}}
            className={`h-full transition-all duration-100 ${
              fryProgress < 0.65
                ? 'bg-amber-400'
                : fryProgress <= 0.98
                  ? 'bg-emerald-500'
                  : 'bg-rose-600'
            }`}
          />
        </div>
      </div>

      {/* Frying Pan / Plate Canvas */}
      <div className="relative rounded-3xl overflow-hidden border-4 border-[#5C3A21] shadow-[0_18px_40px_rgba(15,23,42,0.34)]">
        <canvas ref={canvasRef} width={W} height={H} className="block max-w-full h-auto" />
        {flipAnim > 0 && <span className="sr-only">Đang lật</span>}
      </div>

      {/* Main action controls */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {phase === 'prep' && (
          <button
            type="button"
            onClick={handleStartFry}
            className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-extrabold cursor-pointer"
          >
            <Flame className="w-4 h-4" />
            <span>Thả vào chảo dầu sôi!</span>
          </button>
        )}
        {phase === 'frying' && (
          <>
            <button
              type="button"
              onClick={handleFlip}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-400 px-5 py-2.5 text-xs font-extrabold text-amber-800 dark:text-amber-200 cursor-pointer active:scale-95"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Lật mặt kẹp gắp</span>
            </button>
            <button
              type="button"
              onClick={handlePullOut}
              className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-extrabold cursor-pointer"
            >
              <span>Vớt ra đĩa ngay!</span>
            </button>
          </>
        )}
        {phase === 'plated' && (
          <>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Lưu ảnh thành phẩm (PNG)</span>
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Chiên môn khác</span>
            </button>
          </>
        )}
      </div>

      {/* Batter style */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2">
        {BATTERS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.05);
              setBatter(b.id);
            }}
            className={`rounded-xl border-2 px-3 py-2 text-xs font-bold cursor-pointer transition ${
              batter === b.id
                ? 'bg-orange-50 dark:bg-orange-950/50 border-orange-500 text-orange-800 dark:text-orange-200'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            {b.name}
          </button>
        ))}
      </div>

      {/* Subject picker */}
      <div className="w-full grid grid-cols-3 sm:grid-cols-5 gap-2">
        {SUBJECTS.map((s) => {
          const active = !hasCustomImg && subject.id === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                soundEngine.playUiTap(1.08);
                setHasCustomImg(false);
                setSubject(s);
                if (phase === 'plated') reset();
              }}
              className={`rounded-2xl border-2 px-2 py-2 flex flex-col items-center gap-0.5 cursor-pointer transition ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] shadow-xs'
                  : 'bg-[var(--bg-surface)] border-[var(--border-cartoon)] hover:border-[var(--accent-primary)]/40'
              }`}
            >
              <span className="text-xl leading-none">{s.glyph}</span>
              <span className="text-[11px] font-bold text-[var(--text-primary)]">{s.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
