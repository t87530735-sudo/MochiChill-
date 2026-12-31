import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Droplets, Heart, RotateCcw, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type BowlStyle = 'stone' | 'celadon' | 'kyoto';
type LatteArtStyle = 'heart' | 'cat' | 'leaf';

interface FoamBubble {
  x: number;
  y: number;
  r: number;
  alpha: number;
  vx: number;
  vy: number;
  phase: number;
}

interface SteamPuff {
  x: number;
  y: number;
  r: number;
  vy: number;
  alpha: number;
  drift: number;
}

const BOWL_STYLES: Record<
  BowlStyle,
  {label: string; outer: string; inner: string; rim: string; speckle: string}
> = {
  stone: {
    label: 'Gốm Kem Mộc',
    outer: '#D7CBB9',
    inner: '#EFE7DA',
    rim: '#A6957E',
    speckle: 'rgba(92, 74, 56, 0.25)',
  },
  celadon: {
    label: 'Men Ngọc Bích',
    outer: '#9AB8A6',
    inner: '#DCE9DF',
    rim: '#6F8F7D',
    speckle: 'rgba(46, 79, 60, 0.22)',
  },
  kyoto: {
    label: 'Gốm Đen Kyoto',
    outer: '#2F2E32',
    inner: '#49474E',
    rim: '#6B5E51',
    speckle: 'rgba(218, 198, 168, 0.24)',
  },
};

export const MatchaWhiskGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bowlStyle, setBowlStyle] = useState<BowlStyle>('stone');
  const [stage, setStage] = useState<'empty' | 'powder' | 'ready' | 'done'>('ready');
  const [foamPct, setFoamPct] = useState(0);
  const [artStyle, setArtStyle] = useState<LatteArtStyle>('heart');
  const [showArt, setShowArt] = useState(false);

  const stageRef = useRef(stage);
  const bowlRef = useRef(bowlStyle);
  const foamRef = useRef(0);
  const showArtRef = useRef(false);
  const artStyleRef = useRef<LatteArtStyle>('heart');
  const pointerRef = useRef({x: 240, y: 210, down: false, prevX: 240, prevY: 210, angle: 0});
  const bubblesRef = useRef<FoamBubble[]>([]);
  const steamRef = useRef<SteamPuff[]>([]);
  const lastSoundRef = useRef(0);
  const swirlEnergyRef = useRef(0);
  const progressAccumRef = useRef(0);
  const celebratedRef = useRef(false);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);
  useEffect(() => {
    bowlRef.current = bowlStyle;
  }, [bowlStyle]);
  useEffect(() => {
    showArtRef.current = showArt;
  }, [showArt]);
  useEffect(() => {
    artStyleRef.current = artStyle;
  }, [artStyle]);

  const resetBowl = useCallback((nextStage: 'empty' | 'ready' = 'empty') => {
    setStage(nextStage);
    stageRef.current = nextStage;
    setFoamPct(0);
    foamRef.current = 0;
    setShowArt(false);
    showArtRef.current = false;
    bubblesRef.current = [];
    swirlEnergyRef.current = 0;
    progressAccumRef.current = 0;
    celebratedRef.current = false;
    soundEngine.playUiTap(1.0);
  }, []);

  const addMatchaPowder = () => {
    setStage('powder');
    stageRef.current = 'powder';
    soundEngine.playChalkStroke(0.45);
  };

  const pourHotWater = () => {
    setStage('ready');
    stageRef.current = 'ready';
    soundEngine.playWaterPour();
  };

  const pourArt = (style: LatteArtStyle) => {
    setArtStyle(style);
    artStyleRef.current = style;
    setShowArt(true);
    showArtRef.current = true;
    soundEngine.playWaterPour();
    soundEngine.playCelebrate();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 480;
    const H = 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = W / 2;
    const cy = H / 2 + 10;
    const outerR = 148;
    const liquidR = 122;

    // Seed static ceramic speckles once
    const speckles = Array.from({length: 90}, (_, i) => {
      const a = (i * 2.39996) % (Math.PI * 2);
      const r = liquidR + 4 + ((i * 19) % 21);
      return {x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, s: (i % 3) * 0.6 + 0.8};
    });

    let rafId = 0;
    let frame = 0;

    const drawLatteArt = (context: CanvasRenderingContext2D, style: LatteArtStyle) => {
      context.save();
      context.translate(cx, cy);
      context.fillStyle = 'rgba(248, 252, 240, 0.9)';
      context.shadowColor = 'rgba(255,255,255,0.4)';
      context.shadowBlur = 8;

      if (style === 'heart') {
        context.beginPath();
        context.moveTo(0, 34);
        context.bezierCurveTo(-48, 4, -50, -34, -22, -34);
        context.bezierCurveTo(-6, -34, 0, -20, 0, -14);
        context.bezierCurveTo(0, -20, 6, -34, 22, -34);
        context.bezierCurveTo(50, -34, 48, 4, 0, 34);
        context.fill();
        context.beginPath();
        context.arc(0, -48, 6, 0, Math.PI * 2);
        context.fill();
      } else if (style === 'cat') {
        // Mèo Mochi cute milk art
        context.beginPath();
        context.ellipse(0, 6, 36, 30, 0, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.moveTo(-28, -12);
        context.lineTo(-22, -40);
        context.lineTo(-6, -20);
        context.fill();
        context.beginPath();
        context.moveTo(28, -12);
        context.lineTo(22, -40);
        context.lineTo(6, -20);
        context.fill();
        context.shadowBlur = 0;
        context.fillStyle = '#3B5E2B';
        context.beginPath();
        context.arc(-12, 2, 3.2, 0, Math.PI * 2);
        context.arc(12, 2, 3.2, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#3B5E2B';
        context.lineWidth = 2.4;
        context.beginPath();
        context.arc(-4, 11, 4, 0, Math.PI);
        context.arc(4, 11, 4, 0, Math.PI);
        context.stroke();
      } else {
        // Rosetta leaf
        for (let i = -3; i <= 3; i++) {
          const y = i * 11;
          const w = (4 - Math.abs(i)) * 10 + 4;
          context.beginPath();
          context.ellipse(-w * 0.45, y, w * 0.6, 5.5, -0.35, 0, Math.PI * 2);
          context.ellipse(w * 0.45, y, w * 0.6, 5.5, 0.35, 0, Math.PI * 2);
          context.fill();
        }
        context.strokeStyle = 'rgba(248, 252, 240, 0.92)';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(0, -44);
        context.lineTo(0, 46);
        context.stroke();
      }
      context.restore();
    };

    const drawChasenWhisk = (context: CanvasRenderingContext2D, wx: number, wy: number, wobble: number) => {
      context.save();
      context.translate(wx, wy);

      // Soft contact shadow inside bowl
      context.fillStyle = 'rgba(20, 42, 18, 0.2)';
      context.beginPath();
      context.ellipse(6, 12, 24, 18, 0.15, 0, Math.PI * 2);
      context.fill();

      // Rotate slightly according to whisking motion
      context.rotate(wobble * 0.16);

      // 36 visible bamboo curved prongs
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const r = 21 + (i % 2) * 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.82;
        context.strokeStyle = i % 2 === 0 ? '#E8CF9C' : '#CFA96D';
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(px * 0.38, py * 0.38 - 18);
        context.quadraticCurveTo(px * 1.05, py * 0.7 - 6, px, py);
        context.stroke();
      }

      // Inner ring of curled prongs
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.15;
        context.strokeStyle = '#F2DCAC';
        context.lineWidth = 1.4;
        context.beginPath();
        context.arc(Math.cos(a) * 10, Math.sin(a) * 8, 3, 0, Math.PI * 1.4);
        context.stroke();
      }

      // Top bamboo handle (top-down angled)
      const handleGrad = context.createLinearGradient(-16, -68, 18, -16);
      handleGrad.addColorStop(0, '#F3DFB4');
      handleGrad.addColorStop(0.5, '#D7B377');
      handleGrad.addColorStop(1, '#A6824B');
      context.fillStyle = handleGrad;
      context.beginPath();
      context.ellipse(0, -34, 15, 19, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#8C6B3A';
      context.lineWidth = 1.2;
      context.stroke();

      // Black silk cord knot
      context.strokeStyle = '#2B2520';
      context.lineWidth = 2.6;
      context.beginPath();
      context.ellipse(0, -18, 14, 5, 0, 0, Math.PI * 2);
      context.stroke();

      // Top hollow ring of bamboo stem
      context.fillStyle = '#9D7B47';
      context.beginPath();
      context.ellipse(0, -39, 9, 6.5, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#C6A065';
      context.beginPath();
      context.ellipse(0, -39, 6, 4.2, 0, 0, Math.PI * 2);
      context.fill();

      context.restore();
    };

    const render = () => {
      frame += 1;
      const bowl = BOWL_STYLES[bowlRef.current];
      const f = foamRef.current; // 0..100
      const st = stageRef.current;

      // Wooden tea mat background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#EFE4D2');
      bgGrad.addColorStop(0.5, '#E4D3B7');
      bgGrad.addColorStop(1, '#D7C1A1');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(130, 95, 62, 0.08)';
      ctx.lineWidth = 2;
      for (let y = 14; y < H; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(W * 0.3, y + Math.sin(y) * 5, W * 0.7, y - Math.cos(y) * 5, W, y + 2);
        ctx.stroke();
      }

      // Soft woven linen coaster underneath
      ctx.fillStyle = 'rgba(255, 251, 245, 0.45)';
      ctx.beginPath();
      ctx.roundRect(cx - 172, cy - 166, 344, 332, 32);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160, 130, 95, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Drop shadow under ceramic bowl
      ctx.save();
      ctx.fillStyle = 'rgba(65, 45, 25, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx + 12, cy + 16, outerR + 4, outerR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Bowl outer body
      const outerGrad = ctx.createRadialGradient(cx - 48, cy - 48, 40, cx, cy, outerR);
      outerGrad.addColorStop(0, bowl.inner);
      outerGrad.addColorStop(0.75, bowl.outer);
      outerGrad.addColorStop(1, bowl.rim);
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fill();

      // Bowl rim highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - 4, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();

      // Glaze speckles
      ctx.fillStyle = bowl.speckle;
      for (const sp of speckles) {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner ceramic well
      const innerGrad = ctx.createRadialGradient(cx, cy, liquidR * 0.4, cx, cy, liquidR + 6);
      innerGrad.addColorStop(0, bowl.inner);
      innerGrad.addColorStop(0.92, bowl.rim);
      innerGrad.addColorStop(1, 'rgba(30,25,20,0.45)');
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, liquidR + 4, 0, Math.PI * 2);
      ctx.fill();

      // Contents inside bowl
      if (st === 'powder') {
        // Sifted bright ceremonial matcha powder mound
        const pGrad = ctx.createRadialGradient(cx - 12, cy - 10, 6, cx, cy, 56);
        pGrad.addColorStop(0, '#80C147');
        pGrad.addColorStop(0.7, '#4F8F2F');
        pGrad.addColorStop(1, '#366520');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 54, 0, Math.PI * 2);
        ctx.fill();
      } else if (st === 'ready' || st === 'done') {
        // Transition matcha liquid color -> creamy microfoam jade
        const t = Math.min(1, f / 100);
        const r = Math.round(45 + t * 102);
        const g = Math.round(104 + t * 100);
        const b = Math.round(38 + t * 70);
        const edgeR = Math.round(32 + t * 78);
        const edgeG = Math.round(80 + t * 88);
        const edgeB = Math.round(28 + t * 60);

        const liqGrad = ctx.createRadialGradient(cx - 24, cy - 28, 18, cx, cy, liquidR);
        liqGrad.addColorStop(0, `rgb(${r + 18}, ${g + 16}, ${b + 12})`);
        liqGrad.addColorStop(0.68, `rgb(${r}, ${g}, ${b})`);
        liqGrad.addColorStop(1, `rgb(${edgeR}, ${edgeG}, ${edgeB})`);

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, liquidR, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = liqGrad;
        ctx.fillRect(cx - liquidR, cy - liquidR, liquidR * 2, liquidR * 2);

        // Swirling current arcs
        swirlEnergyRef.current *= 0.96;
        if (swirlEnergyRef.current > 0.05) {
          ctx.strokeStyle = `rgba(218, 245, 186, ${Math.min(0.45, swirlEnergyRef.current * 0.25)})`;
          ctx.lineWidth = 4;
          for (let i = 0; i < 4; i++) {
            const baseA = frame * 0.08 + (i * Math.PI) / 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 34 + i * 21, baseA, baseA + 1.15);
            ctx.stroke();
          }
        }

        // Cream foam ring & bubbles
        const bubbles = bubblesRef.current;
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const bub = bubbles[i];
          bub.x += bub.vx;
          bub.y += bub.vy;
          bub.vx *= 0.94;
          bub.vy *= 0.94;
          const dx = bub.x - cx;
          const dy = bub.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist > liquidR - bub.r - 1) {
            const pull = (liquidR - bub.r - 1) / Math.max(dist, 1);
            bub.x = cx + dx * pull;
            bub.y = cy + dy * pull;
          }
          ctx.fillStyle = `rgba(229, 248, 204, ${bub.alpha})`;
          ctx.beginPath();
          ctx.arc(bub.x, bub.y, bub.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(116, 168, 86, ${bub.alpha * 0.45})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }

        // Subtle creamy gloss crescent
        const gloss = ctx.createLinearGradient(cx - 80, cy - 110, cx + 40, cy - 20);
        gloss.addColorStop(0, 'rgba(255,255,255,0.22)');
        gloss.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gloss;
        ctx.beginPath();
        ctx.ellipse(cx - 28, cy - 62, 68, 34, -0.35, 0, Math.PI * 2);
        ctx.fill();

        if (showArtRef.current) {
          drawLatteArt(ctx, artStyleRef.current);
        }

        ctx.restore();

        // Warm steam wisps
        if (frame % 16 === 0 && steamRef.current.length < 10) {
          steamRef.current.push({
            x: cx + (Math.random() - 0.5) * 110,
            y: cy + (Math.random() - 0.5) * 60,
            r: 18 + Math.random() * 14,
            vy: -0.55 - Math.random() * 0.35,
            alpha: 0.22,
            drift: (Math.random() - 0.5) * 0.35,
          });
        }
        for (let i = steamRef.current.length - 1; i >= 0; i--) {
          const s = steamRef.current[i];
          s.y += s.vy;
          s.x += s.drift + Math.sin(frame * 0.03 + i) * 0.2;
          s.r += 0.28;
          s.alpha -= 0.0022;
          if (s.alpha <= 0) {
            steamRef.current.splice(i, 1);
            continue;
          }
          const sg = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r);
          sg.addColorStop(0, `rgba(255,255,255,${s.alpha})`);
          sg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw bamboo chasen whisk while ready
      if (st === 'ready' || (st === 'done' && !showArtRef.current)) {
        const wobble = Math.sin(frame * 0.35) * Math.min(1, swirlEnergyRef.current);
        drawChasenWhisk(ctx, pointerRef.current.x, pointerRef.current.y, wobble);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 480;
    const y = ((e.clientY - rect.top) / rect.height) * 400;
    const p = pointerRef.current;

    const dx = x - p.prevX;
    const dy = y - p.prevY;
    const dist = Math.hypot(dx, dy);

    p.prevX = x;
    p.prevY = y;
    p.x = x;
    p.y = y;

    if (!p.down || stageRef.current !== 'ready') return;

    const cx = 240;
    const cy = 210;
    const fromCenter = Math.hypot(x - cx, y - cy);
    if (fromCenter > 125 || dist < 1.5) return;

    swirlEnergyRef.current = Math.min(2.4, swirlEnergyRef.current + dist * 0.035);
    const now = performance.now();
    if (now - lastSoundRef.current > 65) {
      soundEngine.playMatchaWhisk(Math.min(1, dist / 24));
      lastSoundRef.current = now;
    }

    // Add silky micro-foam bubbles
    const count = Math.min(6, Math.max(1, Math.round(dist / 7)));
    for (let i = 0; i < count; i++) {
      if (bubblesRef.current.length > 260) bubblesRef.current.shift();
      bubblesRef.current.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y + (Math.random() - 0.5) * 44,
        r: 1.6 + Math.random() * 4.2,
        alpha: 0.45 + Math.random() * 0.45,
        vx: dx * 0.05 + (Math.random() - 0.5) * 0.6,
        vy: dy * 0.05 + (Math.random() - 0.5) * 0.6,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const nextFoam = Math.min(100, foamRef.current + dist * 0.055);
    foamRef.current = nextFoam;
    progressAccumRef.current += dist * 0.02;
    if (progressAccumRef.current >= 1) {
      reportGameProgress('matcha-whisk', 1);
      progressAccumRef.current = 0;
    }

    setFoamPct(Math.round(nextFoam));
    if (nextFoam >= 100 && !celebratedRef.current) {
      celebratedRef.current = true;
      setStage('done');
      stageRef.current = 'done';
      soundEngine.playCelebrate();
      soundEngine.vibrate([12, 24, 12]);
      reportGameWin('matcha-whisk', 0);
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-2xl select-none">
      {/* Chọn mẫu bát gốm */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {(Object.keys(BOWL_STYLES) as BowlStyle[]).map((style) => (
          <button
            key={style}
            type="button"
            onClick={() => {
              setBowlStyle(style);
              soundEngine.playUiTap(1.0);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition whitespace-nowrap ${
              bowlStyle === style
                ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] border-transparent'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-cartoon)] hover:text-[var(--text-primary)]'
            }`}
          >
            {BOWL_STYLES[style].label}
          </button>
        ))}
      </div>

      {/* Bàn trà Matcha Canvas */}
      <div className="relative w-full max-w-[480px] rounded-3xl overflow-hidden border border-[var(--border-cartoon)] shadow-lg bg-[#E4D3B7]">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            pointerRef.current.down = true;
            handlePointerMove(e);
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={() => {
            pointerRef.current.down = false;
          }}
          onPointerCancel={() => {
            pointerRef.current.down = false;
          }}
          onPointerLeave={() => {
            pointerRef.current.down = false;
          }}
          className="w-full aspect-[480/400] touch-none cursor-grab active:cursor-grabbing block"
        />

        {/* Hướng dẫn nổi nhẹ theo từng bước */}
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-white/85 text-slate-800 text-xs font-semibold shadow-sm backdrop-blur-sm whitespace-nowrap">
          {stage === 'empty' && 'Bước 1: Cho bột Matcha vào bát'}
          {stage === 'powder' && 'Bước 2: Rót nước ấm 75°C'}
          {stage === 'ready' && `Kéo chổi tre đánh chữ W · Bọt mịn: ${foamPct}%`}
          {stage === 'done' &&
            (showArt ? 'Tuyệt đẹp! Chúc bạn thư giãn ấm áp' : 'Hoàn hảo 100%! Chọn hình bọt sữa bên dưới')}
        </div>
      </div>

      {/* Thanh tiến độ bọt mịn */}
      <div className="w-full max-w-[480px] space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
          <span>Độ mịn lớp bọt trà (Micro-foam)</span>
          <span className="tabular-nums text-emerald-700 dark:text-emerald-400">{foamPct}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-cartoon)]">
          <div
            style={{width: `${foamPct}%`}}
            className="h-full rounded-full bg-gradient-to-r from-emerald-700 via-emerald-500 to-lime-400 transition-all duration-150"
          />
        </div>
      </div>

      {/* Nút thao tác thực tế */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {stage === 'empty' && (
          <button
            type="button"
            onClick={addMatchaPowder}
            className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Rây bột Matcha</span>
          </button>
        )}

        {stage === 'powder' && (
          <button
            type="button"
            onClick={pourHotWater}
            className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <Droplets className="w-4 h-4" />
            <span>Rót nước nóng 75°C</span>
          </button>
        )}

        {stage === 'done' && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(
              [
                {id: 'heart', label: 'Vẽ Trái Tim'},
                {id: 'cat', label: 'Vẽ Mèo Mochi'},
                {id: 'leaf', label: 'Vẽ Lá Dương Xỉ'},
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => pourArt(opt.id)}
                className="cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5" />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => resetBowl('empty')}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:opacity-85 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Pha bát mới</span>
        </button>
      </div>
    </div>
  );
};
