import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {getCachedTextureImage} from '../../data/textures';

interface TreeClimbDuelProps {
  active: boolean;
  onScoreChange: (score: number) => void;
}

interface TreeSegment {
  branch: 'none' | 'left' | 'right';
  fruit: 'none' | 'left' | 'right';
}

interface LeafParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  color: string;
}

const VISIBLE_SEGMENTS = 7;

export const TreeClimbDuel: React.FC<TreeClimbDuelProps> = ({active, onScoreChange}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stunned, setStunned] = useState(false);

  const playerSideRef = useRef<'left' | 'right'>('left');
  const climbScoreRef = useRef(0);
  const stunUntilRef = useRef(0);
  const hopAnimRef = useRef(0);
  const shakeRef = useRef(0);
  const leavesRef = useRef<LeafParticle[]>([]);
  const segmentsRef = useRef<TreeSegment[]>([]);
  const activeRef = useRef(active);
  const onScoreRef = useRef(onScoreChange);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    onScoreRef.current = onScoreChange;
  }, [onScoreChange]);

  const makeSegment = (prevBranch: TreeSegment['branch']): TreeSegment => {
    const r = Math.random();
    let branch: TreeSegment['branch'] = 'none';
    if (prevBranch === 'none') {
      if (r < 0.38) branch = 'left';
      else if (r < 0.76) branch = 'right';
    } else if (r < 0.36) {
      branch = prevBranch === 'left' ? 'right' : 'left';
    }
    let fruit: TreeSegment['fruit'] = 'none';
    if (Math.random() < 0.42) {
      fruit = branch === 'left' ? 'right' : branch === 'right' ? 'left' : Math.random() < 0.5 ? 'left' : 'right';
    }
    return {branch, fruit};
  };

  useEffect(() => {
    const init: TreeSegment[] = [{branch: 'none', fruit: 'none'}];
    for (let i = 1; i < VISIBLE_SEGMENTS + 3; i++) {
      init.push(makeSegment(init[i - 1].branch));
    }
    segmentsRef.current = init;
  }, []);

  const spawnLeaves = (cx: number, cy: number, count = 6) => {
    for (let i = 0; i < count; i++) {
      leavesRef.current.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 4,
        vy: -1.5 + Math.random() * 2.5,
        angle: Math.random() * Math.PI * 2,
        color: i % 2 === 0 ? '#4ADE80' : '#16A34A',
      });
    }
  };

  const climb = useCallback((side: 'left' | 'right') => {
    if (!activeRef.current) return;
    if (performance.now() < stunUntilRef.current) return;

    playerSideRef.current = side;
    const nextSeg = segmentsRef.current[1];

    if (nextSeg && nextSeg.branch === side) {
      // Gentle bonk on branch (0.38s stun)
      stunUntilRef.current = performance.now() + 380;
      shakeRef.current = 1;
      setStunned(true);
      spawnLeaves(240 + (side === 'left' ? -54 : 54), 215, 10);
      soundEngine.playWoodenFish();
      soundEngine.vibrate([18, 22, 18]);
      setTimeout(() => setStunned(false), 380);
      return;
    }

    // Climb up 1 segment!
    segmentsRef.current.shift();
    const last = segmentsRef.current[segmentsRef.current.length - 1];
    segmentsRef.current.push(makeSegment(last ? last.branch : 'none'));
    hopAnimRef.current = 1;

    let add = 1;
    if (segmentsRef.current[0]?.fruit === side) {
      add += 3;
      segmentsRef.current[0].fruit = 'none';
      soundEngine.playPop(5, false);
    } else {
      soundEngine.playWoodCarve();
    }

    climbScoreRef.current += add;
    onScoreRef.current(climbScoreRef.current);
    spawnLeaves(240 + (side === 'left' ? -44 : 44), 240, 3);
    soundEngine.vibrate(10);
  }, []);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        climb('left');
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        climb('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, climb]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 480;
    const H = 330;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const grassImg = getCachedTextureImage('meadowGrass');
    const barkImg = getCachedTextureImage('walnutWood');
    const cx = W / 2;
    const trunkW = 72;
    const segH = 44;
    const baseY = 266;
    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;
      hopAnimRef.current *= 0.8;
      shakeRef.current *= 0.84;
      const sx = shakeRef.current * Math.sin(frame * 1.4) * 6;

      // Sunlit sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#60A5FA');
      sky.addColorStop(0.55, '#BAE6FD');
      sky.addColorStop(1, '#ECFCCB');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Soft puffy clouds
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      const drawCloud = (x: number, y: number, r: number) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.arc(x + r * 0.9, y + 2, r * 0.78, 0, Math.PI * 2);
        ctx.arc(x - r * 0.9, y + 4, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(((frame * 0.2) % (W + 120)) - 60, 56, 20);
      drawCloud(((frame * 0.12 + 240) % (W + 120)) - 60, 108, 16);

      // Distant lush hillside using real meadowGrass photo
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(120, H + 10, 210, 76, 0, 0, Math.PI * 2);
      ctx.ellipse(390, H + 18, 220, 82, 0, 0, Math.PI * 2);
      ctx.clip();
      if (grassImg.complete && grassImg.naturalWidth > 0) {
        ctx.drawImage(grassImg, 0, H - 90, W, 110);
        ctx.fillStyle = 'rgba(220, 252, 231, 0.25)';
        ctx.fillRect(0, H - 90, W, 110);
      } else {
        ctx.fillStyle = '#86EFAC';
        ctx.fillRect(0, H - 90, W, 110);
      }
      ctx.restore();

      ctx.save();
      ctx.translate(sx, 0);

      // Textured bark tree trunk overlaid with real walnut wood macro grain
      const offset = (climbScoreRef.current * 14) % H;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - trunkW / 2, 0, trunkW, H);
      ctx.clip();
      if (barkImg.complete && barkImg.naturalWidth > 0) {
        ctx.drawImage(barkImg, cx - trunkW / 2 - 40, offset - H, trunkW + 80, H);
        ctx.drawImage(barkImg, cx - trunkW / 2 - 40, offset, trunkW + 80, H);
      }
      const barkShade = ctx.createLinearGradient(cx - trunkW / 2, 0, cx + trunkW / 2, 0);
      barkShade.addColorStop(0, 'rgba(34, 19, 9, 0.72)');
      barkShade.addColorStop(0.28, 'rgba(180, 120, 68, 0.22)');
      barkShade.addColorStop(0.55, 'rgba(254, 243, 199, 0.14)');
      barkShade.addColorStop(1, 'rgba(24, 12, 4, 0.78)');
      ctx.fillStyle = barkShade;
      ctx.fillRect(cx - trunkW / 2, 0, trunkW, H);
      ctx.restore();

      // Subtle carved bark notches for motion clarity
      ctx.fillStyle = 'rgba(28, 15, 5, 0.34)';
      const notchOff = (climbScoreRef.current * 14) % 44;
      for (let y = -44; y < H + 44; y += 44) {
        const yy = y + notchOff;
        ctx.fillRect(cx - 22, yy, 6, 16);
        ctx.fillRect(cx + 8, yy + 18, 7, 14);
      }

      // Draw branches & golden fruits
      const segs = segmentsRef.current;
      for (let i = 0; i < Math.min(segs.length, VISIBLE_SEGMENTS); i++) {
        const seg = segs[i];
        const y = baseY - i * segH + hopAnimRef.current * 10;

        if (seg.branch !== 'none') {
          const dir = seg.branch === 'left' ? -1 : 1;
          const bxStart = cx + dir * (trunkW / 2 - 4);
          const bxEnd = cx + dir * (trunkW / 2 + 86);
          ctx.fillStyle = '#6E4223';
          ctx.beginPath();
          ctx.roundRect(Math.min(bxStart, bxEnd), y - 8, 88, 16, 8);
          ctx.fill();

          // Lush leaf cluster at end of branch
          ctx.fillStyle = '#15803D';
          ctx.beginPath();
          ctx.arc(bxEnd, y - 4, 18, 0, Math.PI * 2);
          ctx.arc(bxEnd - dir * 16, y - 10, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4ADE80';
          ctx.beginPath();
          ctx.arc(bxEnd + dir * 4, y - 8, 9, 0, Math.PI * 2);
          ctx.fill();
        }

        if (seg.fruit !== 'none') {
          const dir = seg.fruit === 'left' ? -1 : 1;
          const fx = cx + dir * (trunkW / 2 + 30);
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(fx, y - 2, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(fx - 3, y - 5, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#16A34A';
          ctx.beginPath();
          ctx.ellipse(fx + 3, y - 13, 5, 2.5, -0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cute Mochi Cat climber clinging to the trunk
      const pDir = playerSideRef.current === 'left' ? -1 : 1;
      const px = cx + pDir * (trunkW / 2 + 22);
      const py = baseY - hopAnimRef.current * 14;

      ctx.save();
      ctx.translate(px, py);
      if (performance.now() < stunUntilRef.current) {
        ctx.globalAlpha = 0.72;
      }
      // Body
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 18, pDir * -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Ears
      ctx.beginPath();
      ctx.moveTo(-11, -10);
      ctx.lineTo(-14, -22);
      ctx.lineTo(-3, -14);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(11, -10);
      ctx.lineTo(14, -22);
      ctx.lineTo(3, -14);
      ctx.fill();
      ctx.stroke();
      // Little scarf
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(-13, 3, 26, 6);
      // Eyes
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(-5, -5, 2.2, 0, Math.PI * 2);
      ctx.arc(5, -5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // Falling leaves
      for (let i = leavesRef.current.length - 1; i >= 0; i--) {
        const l = leavesRef.current[i];
        l.x += l.vx;
        l.y += l.vy;
        l.vy += 0.14;
        l.angle += 0.1;
        if (l.y > H + 20) {
          leavesRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.angle);
        ctx.fillStyle = l.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 w-full select-none">
      <div className="relative w-full max-w-[500px] p-1.5 rounded-[2rem] bg-gradient-to-b from-emerald-700 via-emerald-800 to-green-950 shadow-[0_18px_36px_-10px_rgba(20,83,45,0.42),inset_0_1px_1px_rgba(255,255,255,0.28)]">
        <div className="relative rounded-[1.6rem] overflow-hidden bg-[#BAE6FD] ring-1 ring-white/25">
          <canvas ref={canvasRef} className="w-full aspect-[480/330] block" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_8%,rgba(254,249,195,0.34),transparent_42%)] shadow-[inset_0_0_24px_rgba(20,83,45,0.18)]"
          />
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-bold">
            <span className="px-3 py-1 rounded-xl bg-slate-950/50 text-white/95 backdrop-blur-md ring-1 ring-white/20">
              Né cành cây · Hái quả vàng (+3đ)
            </span>
            {stunned && (
              <span className="px-2.5 py-1 rounded-xl bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-sm ring-1 ring-rose-300/60">
                Va cành!
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full max-w-[500px]">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            climb('left');
          }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 text-white py-3.5 px-4 text-sm font-extrabold cursor-pointer active:scale-95 active:translate-y-0.5 transition shadow-[0_6px_0_#065f46,0_10px_18px_rgba(5,150,105,0.28)] ring-1 ring-emerald-200/50"
        >
          <ChevronLeft className="w-5 h-5" />
          <span>Leo Trái (A)</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            climb('right');
          }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 text-white py-3.5 px-4 text-sm font-extrabold cursor-pointer active:scale-95 active:translate-y-0.5 transition shadow-[0_6px_0_#065f46,0_10px_18px_rgba(5,150,105,0.28)] ring-1 ring-emerald-200/50"
        >
          <span>Leo Phải (D)</span>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
