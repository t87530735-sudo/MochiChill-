import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Play, RotateCcw, Trophy} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';

const W = 340;
const H = 420;
const BIRD_X = 86;
const GRAVITY = 0.42;
const JUMP = -7.1;
const PIPE_W = 54;
const GAP = 128;
const GROUND_Y = H - 36;
const BEST_KEY = 'mochichill_mobile_flappy_best';

interface Pipe {
  x: number;
  topH: number;
  scored: boolean;
}

interface PuffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rot: number;
  vrot: number;
  kind: 'feather' | 'confetti';
}

interface FloatScore {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
}

export const FlappyMochiGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });

  const yRef = useRef(H / 2);
  const vyRef = useRef(0);
  const spinRef = useRef(0);
  const pipesRef = useRef<Pipe[]>([]);
  const scoreRef = useRef(0);
  const bestRef = useRef(best);
  const frameRef = useRef(0);
  const spawnAccumRef = useRef(0);
  const phaseRef = useRef<'ready' | 'playing' | 'over'>('ready');
  const wingPhaseRef = useRef(0);
  const squashRef = useRef(0); // >0 = stretched vertically on flap
  const blinkTimerRef = useRef(1.8);
  const shakeTimerRef = useRef(0);
  const scrollDistRef = useRef(0);
  const particlesRef = useRef<PuffParticle[]>([]);
  const floatScoresRef = useRef<FloatScore[]>([]);

  bestRef.current = best;

  const emitFlapPuffs = (by: number) => {
    for (let i = 0; i < 6; i++) {
      particlesRef.current.push({
        x: BIRD_X - 8 + (Math.random() - 0.5) * 14,
        y: by + 6 + Math.random() * 8,
        vx: -1.4 - Math.random() * 1.4,
        vy: 0.9 + Math.random() * 1.6,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        size: 3.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(254,243,199,0.9)',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 4,
        kind: 'feather',
      });
    }
  };

  const emitScoreConfetti = (x: number, y: number) => {
    const colors = ['#FDE047', '#FB7185', '#34D399', '#38BDF8', '#FDBA74'];
    for (let i = 0; i < 14; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 3.2;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.2,
        life: 0,
        maxLife: 0.72 + Math.random() * 0.25,
        size: 3 + Math.random() * 3,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        kind: 'confetti',
      });
    }
    floatScoresRef.current.push({
      x: BIRD_X + 6,
      y: Math.max(40, yRef.current - 26),
      text: '+1',
      life: 0,
      maxLife: 0.78,
    });
  };

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scroll = scrollDistRef.current;
    const t = frameRef.current * 0.016;

    ctx.save();
    // Subtle crash screen shake
    if (shakeTimerRef.current > 0) {
      const mag = shakeTimerRef.current * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Warm sunlit sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0EA5E9');
    sky.addColorStop(0.54, '#BAE6FD');
    sky.addColorStop(0.86, '#FEF3C7');
    sky.addColorStop(1, '#FDE68A');
    ctx.fillStyle = sky;
    ctx.fillRect(-10, -10, W + 20, H + 20);

    // Sun glow with gentle halo pulse
    const sunPulse = 68 + Math.sin(t * 2.1) * 6;
    const sun = ctx.createRadialGradient(268, 72, 10, 268, 72, sunPulse);
    sun.addColorStop(0, 'rgba(255,253,240,0.98)');
    sun.addColorStop(0.45, 'rgba(253,224,71,0.38)');
    sun.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(268, 72, sunPulse, 0, Math.PI * 2);
    ctx.fill();

    // Parallax Layer 1: Soft volumetric clouds
    const cloudOffset = scroll * 0.16;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (let i = 0; i < 4; i++) {
      const span = W + 140;
      const cx = ((i * 125 - cloudOffset) % span + span) % span - 70;
      const cy = 54 + (i % 3) * 34;
      const sc = 0.85 + (i % 2) * 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy, 16 * sc, 0, Math.PI * 2);
      ctx.arc(cx + 16 * sc, cy - 6 * sc, 20 * sc, 0, Math.PI * 2);
      ctx.arc(cx + 36 * sc, cy - 2 * sc, 15 * sc, 0, Math.PI * 2);
      ctx.arc(cx + 22 * sc, cy + 5 * sc, 14 * sc, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax Layer 2: Distant misty rolling hills
    const hillOffset = scroll * 0.28;
    ctx.fillStyle = '#93C5B6';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= W; x += 8) {
      const hy =
        GROUND_Y -
        56 -
        Math.sin((x + hillOffset) * 0.015) * 24 -
        Math.cos((x + hillOffset) * 0.029) * 10;
      ctx.lineTo(x, hy);
    }
    ctx.lineTo(W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Parallax Layer 3: Mid-ground swaying bamboo silhouettes
    const bgBambooOffset = scroll * 0.52;
    ctx.fillStyle = 'rgba(46, 125, 84, 0.34)';
    const bgSpan = 420;
    for (let i = 0; i < 9; i++) {
      const bx = ((i * 48 - bgBambooOffset) % bgSpan + bgSpan) % bgSpan - 40;
      const sway = Math.sin(t * 2 + i * 1.1) * 5;
      const bw = 6 + (i % 3) * 3;
      const bh = 110 + (i % 4) * 32;
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2, GROUND_Y);
      ctx.quadraticCurveTo(bx + sway * 0.5, GROUND_Y - bh * 0.5, bx + sway, GROUND_Y - bh);
      ctx.lineTo(bx + sway + bw * 0.7, GROUND_Y - bh);
      ctx.quadraticCurveTo(bx + sway * 0.5 + bw, GROUND_Y - bh * 0.5, bx + bw / 2, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }

    // Foreground bamboo obstacle pillars
    for (const p of pipesRef.current) {
      const drawBamboo = (x: number, y: number, h: number, isTop: boolean) => {
        if (h <= 0) return;
        const bg = ctx.createLinearGradient(x, 0, x + PIPE_W, 0);
        bg.addColorStop(0, '#14532D');
        bg.addColorStop(0.28, '#4ADE80');
        bg.addColorStop(0.55, '#22C55E');
        bg.addColorStop(0.84, '#15803D');
        bg.addColorStop(1, '#052E16');
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, PIPE_W, h);

        // Specular highlight strip
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(x + 11, y, 7, h);

        // Bamboo node rings
        ctx.fillStyle = 'rgba(20,83,45,0.5)';
        for (let ry = y + 32; ry < y + h - 10; ry += 38) {
          ctx.fillRect(x - 2, ry, PIPE_W + 4, 4);
        }

        // Lip cap
        const capY = isTop ? y + h - 18 : y;
        ctx.fillStyle = bg;
        ctx.fillRect(x - 4, capY, PIPE_W + 8, 18);
        ctx.strokeStyle = '#052E16';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 4, capY, PIPE_W + 8, 18);
      };

      drawBamboo(p.x, 0, p.topH, true);
      drawBamboo(p.x, p.topH + GAP, GROUND_Y - (p.topH + GAP), false);
    }

    // Scrolling ground strip with moving grass blades & soil pebbles
    ctx.fillStyle = '#65A30D';
    ctx.fillRect(0, GROUND_Y, W, 11);
    ctx.fillStyle = '#4D7C0F';
    const bladeOffset = scroll % 24;
    for (let x = -bladeOffset; x < W + 24; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 2);
      ctx.lineTo(x + 6, GROUND_Y - 5);
      ctx.lineTo(x + 10, GROUND_Y + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#92400E';
    ctx.fillRect(0, GROUND_Y + 11, W, H - (GROUND_Y + 11));
    ctx.fillStyle = 'rgba(69,26,3,0.45)';
    for (let x = -bladeOffset * 1.1; x < W + 24; x += 24) {
      ctx.fillRect(x, GROUND_Y + 18, 9, 4);
      ctx.fillRect(x + 12, GROUND_Y + 26, 6, 3);
    }

    // Feather puffs & golden confetti behind/around hero
    for (const pt of particlesRef.current) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'feather') {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * (0.45 + 0.55 * alpha), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.65);
      }
      ctx.restore();
    }

    // Mochi cat hero with squash-and-stretch, fluttering wings, ear sway, blink & dizzy state
    const by = yRef.current;
    const isOver = phaseRef.current === 'over';
    const tilt = isOver
      ? spinRef.current
      : Math.max(-0.48, Math.min(0.68, vyRef.current * 0.062));
    const stretch = squashRef.current;
    const scaleX = 1 - stretch * 0.14;
    const scaleY = 1 + stretch * 0.18;
    const earLag = Math.max(-4, Math.min(5, vyRef.current * 0.55));
    const wingAngle =
      phaseRef.current === 'ready'
        ? Math.sin(t * 7.5) * 0.45
        : Math.sin(wingPhaseRef.current) * 0.85;

    ctx.save();
    ctx.translate(BIRD_X, by);
    ctx.rotate(tilt);
    ctx.scale(scaleX, scaleY);

    // Back fluttering little wing/paw
    ctx.save();
    ctx.translate(-3, 2);
    ctx.rotate(-0.2 + wingAngle);
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-6, 0, 8.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Soft drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bouncy ears reacting to vertical velocity
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.lineTo(-14 - earLag * 0.5, -22 + earLag * 0.4);
    ctx.lineTo(-2, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(12, -8);
    ctx.lineTo(14 + earLag * 0.5, -22 + earLag * 0.4);
    ctx.lineTo(2, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pink inner ears
    ctx.fillStyle = 'rgba(251,113,133,0.45)';
    ctx.beginPath();
    ctx.moveTo(-10, -11);
    ctx.lineTo(-11 - earLag * 0.3, -18 + earLag * 0.3);
    ctx.lineTo(-5, -13);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -11);
    ctx.lineTo(11 + earLag * 0.3, -18 + earLag * 0.3);
    ctx.lineTo(5, -13);
    ctx.closePath();
    ctx.fill();

    // Round plump mochi body
    const mg = ctx.createRadialGradient(-5, -6, 3, 0, 0, 19);
    mg.addColorStop(0, '#FFFFFF');
    mg.addColorStop(0.72, '#FEF3C7');
    mg.addColorStop(1, '#FDE68A');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front fluttering wing/paw
    ctx.save();
    ctx.translate(-4, 4);
    ctx.rotate(0.15 - wingAngle);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-5, 0, 8.2, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Pink rosy cheeks
    ctx.fillStyle = 'rgba(251,113,133,0.52)';
    ctx.beginPath();
    ctx.ellipse(-8, 3.5, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(9, 3.5, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes: dizzy X eyes on crash, blink intermittently while flying
    if (isOver) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      const drawX = (ex: number, ey: number) => {
        ctx.beginPath();
        ctx.moveTo(ex - 2.6, ey - 2.6);
        ctx.lineTo(ex + 2.6, ey + 2.6);
        ctx.moveTo(ex + 2.6, ey - 2.6);
        ctx.lineTo(ex - 2.6, ey + 2.6);
        ctx.stroke();
      };
      drawX(-5, -2);
      drawX(6, -2);
    } else if (blinkTimerRef.current <= 0.11) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7.5, -2);
      ctx.lineTo(-2.5, -2);
      ctx.moveTo(3.5, -2);
      ctx.lineTo(8.5, -2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(-5, -2, 2.4, 0, Math.PI * 2);
      ctx.arc(6, -2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-5.7, -2.8, 0.85, 0, Math.PI * 2);
      ctx.arc(5.3, -2.8, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny smile or surprised 'o' on crash
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.6;
    if (isOver) {
      ctx.beginPath();
      ctx.arc(0.5, 4, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0.5, 2, 3, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.restore();

    // Floating +1 popups
    for (const fs of floatScoresRef.current) {
      const alpha = Math.max(0, 1 - fs.life / fs.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15,23,42,0.38)';
      ctx.fillText(fs.text, fs.x + 1, fs.y + 1);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(fs.text, fs.x, fs.y);
    }
    ctx.globalAlpha = 1;

    // Crisp score watermark
    if (phaseRef.current === 'playing') {
      ctx.font = '800 38px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15,23,42,0.28)';
      ctx.fillText(String(scoreRef.current), W / 2 + 2, 58);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(String(scoreRef.current), W / 2, 56);
    }

    ctx.restore();
  }, []);

  const startGame = () => {
    soundEngine.playUiTap(1.1);
    yRef.current = H / 2 - 20;
    vyRef.current = JUMP * 0.7;
    spinRef.current = 0;
    squashRef.current = 0.85;
    wingPhaseRef.current = 0;
    pipesRef.current = [];
    particlesRef.current = [];
    floatScoresRef.current = [];
    scoreRef.current = 0;
    spawnAccumRef.current = 0;
    frameRef.current = 0;
    shakeTimerRef.current = 0;
    phaseRef.current = 'playing';
    emitFlapPuffs(yRef.current);
    setScore(0);
    setPhase('playing');
  };

  const flap = useCallback(() => {
    if (phaseRef.current === 'ready') {
      startGame();
      return;
    }
    if (phaseRef.current === 'playing') {
      vyRef.current = JUMP;
      squashRef.current = 1;
      wingPhaseRef.current = 1.6;
      emitFlapPuffs(yRef.current);
      soundEngine.playUiTap(1.25);
    }
  }, []);

  useEffect(() => {
    let raf = 0;
    let prev = performance.now();

    const triggerCrash = () => {
      if (phaseRef.current === 'over') return;
      phaseRef.current = 'over';
      shakeTimerRef.current = 0.34;
      vyRef.current = Math.min(vyRef.current, -3.2);
      setPhase('over');
      soundEngine.playUiTap(0.5);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const step = dt * 60; // normalized to 60fps reference

      frameRef.current += step;

      // Update eye blink timer
      blinkTimerRef.current -= dt;
      if (blinkTimerRef.current <= 0) {
        blinkTimerRef.current = 2.1 + Math.random() * 2.4;
      }

      // Decay squash-and-stretch spring
      squashRef.current *= Math.pow(0.001, dt);
      if (squashRef.current < 0.01) squashRef.current = 0;

      // Decay screen impact shake
      if (shakeTimerRef.current > 0) {
        shakeTimerRef.current = Math.max(0, shakeTimerRef.current - dt);
      }

      // Update feather & confetti particles
      if (particlesRef.current.length > 0) {
        const nextP: PuffParticle[] = [];
        for (const p of particlesRef.current) {
          p.life += dt;
          if (p.life < p.maxLife) {
            p.x += p.vx * step;
            p.y += p.vy * step;
            p.vy += (p.kind === 'confetti' ? 0.14 : 0.02) * step;
            p.rot += p.vrot * dt;
            nextP.push(p);
          }
        }
        particlesRef.current = nextP;
      }

      // Update floating +1 text
      if (floatScoresRef.current.length > 0) {
        const nextF: FloatScore[] = [];
        for (const fs of floatScoresRef.current) {
          fs.life += dt;
          if (fs.life < fs.maxLife) {
            fs.y -= 1.05 * step;
            nextF.push(fs);
          }
        }
        floatScoresRef.current = nextF;
      }

      if (phaseRef.current === 'ready') {
        scrollDistRef.current += 0.9 * step;
        yRef.current = H / 2 + Math.sin(frameRef.current * 0.08) * 11;
      } else if (phaseRef.current === 'playing') {
        scrollDistRef.current += 2.35 * step;
        wingPhaseRef.current += (vyRef.current < 0 ? 0.52 : 0.18) * step;
        vyRef.current += GRAVITY * step;
        yRef.current += vyRef.current * step;

        spawnAccumRef.current += step;
        if (spawnAccumRef.current >= 98) {
          spawnAccumRef.current = 0;
          const topH = 54 + Math.random() * (H - GAP - 160);
          pipesRef.current.push({x: W + 10, topH, scored: false});
        }

        for (const p of pipesRef.current) {
          p.x -= 2.35 * step;
          if (!p.scored && p.x + PIPE_W < BIRD_X - 10) {
            p.scored = true;
            scoreRef.current += 1;
            setScore(scoreRef.current);
            emitScoreConfetti(BIRD_X + 12, yRef.current - 12);
            soundEngine.playCelebrate();
            if (scoreRef.current > bestRef.current) {
              setBest(scoreRef.current);
              try {
                localStorage.setItem(BEST_KEY, String(scoreRef.current));
              } catch {
                // ignore
              }
            }
          }
          // Collision
          if (BIRD_X + 14 > p.x && BIRD_X - 14 < p.x + PIPE_W) {
            if (yRef.current - 12 < p.topH || yRef.current + 12 > p.topH + GAP) {
              triggerCrash();
            }
          }
        }
        pipesRef.current = pipesRef.current.filter((p) => p.x + PIPE_W > -20);

        if (yRef.current > GROUND_Y - 12 || yRef.current < 10) {
          triggerCrash();
        }
      } else if (phaseRef.current === 'over') {
        // Tumbling realistic fall to the grass floor
        if (yRef.current < GROUND_Y - 14) {
          vyRef.current += GRAVITY * 1.15 * step;
          yRef.current = Math.min(GROUND_Y - 14, yRef.current + vyRef.current * step);
          spinRef.current += 0.14 * step;
        }
      }

      drawScene();
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [drawScene]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (phaseRef.current === 'over') startGame();
        else flap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flap]);

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <div className="w-full max-w-[340px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Điểm</p>
            <p className="text-lg font-extrabold font-display tabular-nums text-[var(--text-primary)] leading-none mt-0.5">
              {score}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Kỷ lục</p>
              <p className="text-lg font-extrabold font-display tabular-nums text-amber-800 dark:text-amber-200 leading-none mt-0.5">
                {best}
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={startGame}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Bay lại</span>
        </button>
      </div>

      <div
        onPointerDown={(e) => {
          e.preventDefault();
          flap();
        }}
        className="relative rounded-3xl overflow-hidden border-4 border-[#166534] shadow-[0_18px_40px_rgba(15,23,42,0.32)] cursor-pointer touch-none"
      >
        <canvas ref={canvasRef} width={W} height={H} className="block max-w-full h-auto" />
        {phase !== 'playing' && (
          <div className="absolute inset-0 bg-slate-950/45 flex flex-col items-center justify-center gap-3 p-6 text-center pointer-events-none">
            <p className="text-xl font-extrabold font-display text-white drop-shadow">
              {phase === 'ready' ? 'Flappy Mochi' : `Bay qua ${score} cột tre!`}
            </p>
            <p className="text-xs font-medium text-white/90">
              Chạm màn hình hoặc nhấn phím Space để bay lên
            </p>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="pointer-events-auto cartoon-btn-primary inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{phase === 'ready' ? 'Bắt đầu bay' : 'Chơi lại'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
