import React, {useEffect, useRef, useState} from 'react';
import {Droplets, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {emitVictoryParticles} from '../../utils/particles';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';
import {getCachedTextureImage} from '../../data/textures';

interface KoiFish {
  x: number;
  y: number;
  angle: number;
  speed: number;
  targetX: number;
  targetY: number;
  size: number;
  bodyColor: string;
  spotColor: string;
  phase: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

const INITIAL_KOI: KoiFish[] = [
  {x: 150, y: 120, angle: 0.4, speed: 1.35, targetX: 380, targetY: 200, size: 1.05, bodyColor: '#FB923C', spotColor: '#FFFFFF', phase: 0},
  {x: 360, y: 210, angle: 2.6, speed: 1.15, targetX: 120, targetY: 160, size: 0.95, bodyColor: '#F8FAFC', spotColor: '#EF4444', phase: 1.8},
  {x: 260, y: 80, angle: 1.2, speed: 1.25, targetX: 320, targetY: 260, size: 0.9, bodyColor: '#FDE047', spotColor: '#F97316', phase: 3.1},
  {x: 110, y: 240, angle: -0.6, speed: 1.4, targetX: 400, targetY: 110, size: 1.0, bodyColor: '#F43F5E', spotColor: '#FFF1F2', phase: 4.5},
  {x: 410, y: 95, angle: 3.0, speed: 1.1, targetX: 170, targetY: 250, size: 0.85, bodyColor: '#FFFFFF', spotColor: '#1E293B', phase: 2.2},
];

export const KoiPondGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rippleCount, setRippleCount] = useState(0);
  const [nightMode, setNightMode] = useState(false);

  const koiRef = useRef<KoiFish[]>(INITIAL_KOI.map((k) => ({...k})));
  const ripplesRef = useRef<Ripple[]>([]);
  const nightRef = useRef(false);

  useEffect(() => {
    nightRef.current = nightMode;
  }, [nightMode]);

  useEffect(() => {
    let rafId: number;
    let t = 0;

    const waterImg = getCachedTextureImage('waterCaustics');

    const drawLotusLeaf = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, notchAngle: number, hasFlower: boolean) => {
      ctx.save();
      ctx.translate(x, y);

      // Bóng lá sen in xuống đáy hồ có sỏi
      ctx.fillStyle = nightRef.current ? 'rgba(2, 6, 23, 0.45)' : 'rgba(8, 51, 68, 0.28)';
      ctx.beginPath();
      ctx.moveTo(4, 7);
      ctx.arc(4, 7, r, notchAngle + 0.25, notchAngle + Math.PI * 2 - 0.25);
      ctx.closePath();
      ctx.fill();

      // Mặt lá sen có độ bóng xanh tự nhiên
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, notchAngle + 0.25, notchAngle + Math.PI * 2 - 0.25);
      ctx.closePath();
      const leafGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, 2, 0, 0, r);
      if (nightRef.current) {
        leafGrad.addColorStop(0, '#2E7D4F');
        leafGrad.addColorStop(0.7, '#165232');
        leafGrad.addColorStop(1, '#0B2D1B');
      } else {
        leafGrad.addColorStop(0, '#4ADE80');
        leafGrad.addColorStop(0.55, '#16A34A');
        leafGrad.addColorStop(1, '#14532D');
      }
      ctx.fillStyle = leafGrad;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(20, 83, 45, 0.72)';
      ctx.stroke();

      // Gân lá tỏa tròn từ tâm
      ctx.strokeStyle = 'rgba(220, 252, 231, 0.34)';
      ctx.lineWidth = 0.9;
      for (let v = 0; v < 9; v++) {
        const va = notchAngle + 0.5 + (v / 8) * (Math.PI * 2 - 1.0);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(va) * r * 0.88, Math.sin(va) * r * 0.88);
        ctx.stroke();
      }

      // Giọt sương lấp lánh trên lá
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(-r * 0.32, r * 0.22, 2.2, 0, Math.PI * 2);
      ctx.arc(r * 0.18, -r * 0.35, 1.4, 0, Math.PI * 2);
      ctx.fill();

      if (hasFlower) {
        for (let layer = 0; layer < 2; layer++) {
          const petals = layer === 0 ? 8 : 6;
          const len = layer === 0 ? 11.5 : 8;
          for (let i = 0; i < petals; i++) {
            ctx.save();
            ctx.rotate((i * Math.PI * 2) / petals + layer * 0.4);
            ctx.beginPath();
            ctx.ellipse(0, -len * 0.85, layer === 0 ? 4.8 : 3.6, len, 0, 0, Math.PI * 2);
            const pg = ctx.createLinearGradient(0, -len * 1.8, 0, 0);
            pg.addColorStop(0, layer === 0 ? '#FDF2F8' : '#FCE7F3');
            pg.addColorStop(1, '#F472B6');
            ctx.fillStyle = pg;
            ctx.fill();
            ctx.restore();
          }
        }
        const centerGrad = ctx.createRadialGradient(-1, -1, 1, 0, 0, 5.2);
        centerGrad.addColorStop(0, '#FEF9C3');
        centerGrad.addColorStop(1, '#EAB308');
        ctx.beginPath();
        ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = centerGrad;
        ctx.fill();
      }
      ctx.restore();
    };

    const drawKoi = (ctx: CanvasRenderingContext2D, fish: KoiFish) => {
      ctx.save();
      ctx.translate(fish.x, fish.y);
      ctx.rotate(fish.angle);
      ctx.scale(fish.size, fish.size);

      const wag = Math.sin(fish.phase) * 5.2;

      // Bóng cá đổ sâu xuống đáy sỏi dưới ánh nắng
      ctx.fillStyle = nightRef.current ? 'rgba(2, 6, 23, 0.38)' : 'rgba(6, 52, 74, 0.28)';
      ctx.beginPath();
      ctx.ellipse(-4, 10, 22, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vây ngực trong mờ mềm mại
      ctx.save();
      ctx.globalAlpha = 0.72;
      const finGrad = ctx.createLinearGradient(-4, -14, 10, 14);
      finGrad.addColorStop(0, 'rgba(255,255,255,0.9)');
      finGrad.addColorStop(1, fish.spotColor);
      ctx.fillStyle = finGrad;
      ctx.beginPath();
      ctx.ellipse(3, -11, 5.5, 10.5, -0.45 + wag * 0.02, 0, Math.PI * 2);
      ctx.ellipse(3, 11, 5.5, 10.5, 0.45 - wag * 0.02, 0, Math.PI * 2);
      ctx.fill();

      // Đuôi voan uyển chuyển
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.quadraticCurveTo(-27, -11 + wag, -34, -9 + wag);
      ctx.quadraticCurveTo(-27, wag * 0.45, -34, 9 + wag);
      ctx.quadraticCurveTo(-27, 11 + wag, -16, 0);
      ctx.fillStyle = finGrad;
      ctx.fill();
      ctx.restore();

      // Thân cá Koi đổ khối 3D ánh sáng tự nhiên
      ctx.beginPath();
      ctx.moveTo(21, 0);
      ctx.quadraticCurveTo(9, -11.5, -18, wag * 0.35);
      ctx.quadraticCurveTo(9, 11.5, 21, 0);
      const bodyGrad = ctx.createLinearGradient(0, -11, 0, 11);
      bodyGrad.addColorStop(0, fish.bodyColor);
      bodyGrad.addColorStop(0.58, fish.bodyColor);
      bodyGrad.addColorStop(1, 'rgba(30, 41, 59, 0.78)');
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Vết sáng dọc sống lưng ướt nước
      ctx.save();
      ctx.clip();
      ctx.fillStyle = fish.spotColor;
      ctx.beginPath();
      ctx.ellipse(2, -2, 7.5, 4.8, 0.2, 0, Math.PI * 2);
      ctx.ellipse(-9, 2, 4.8, 3.4, -0.3, 0, Math.PI * 2);
      ctx.fill();
      const sheen = ctx.createLinearGradient(0, -11, 0, 11);
      sheen.addColorStop(0, 'rgba(255,255,255,0.48)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(15,23,42,0.34)');
      ctx.fillStyle = sheen;
      ctx.fillRect(-24, -14, 50, 28);
      ctx.restore();

      // Mắt cá long lanh
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(13.5, -3.5, 1.6, 0, Math.PI * 2);
      ctx.arc(13.5, 3.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(14, -4, 0.55, 0, Math.PI * 2);
      ctx.arc(14, 3, 0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const tick = () => {
      t += 0.03;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (waterImg.complete && waterImg.naturalWidth > 0) {
            ctx.drawImage(waterImg, 0, 0, 520, 320);
          } else {
            const grad = ctx.createLinearGradient(0, 0, 520, 320);
            grad.addColorStop(0, '#0C7489');
            grad.addColorStop(1, '#1595B0');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 520, 320);
          }

          // Phủ sắc ánh trăng đêm hoặc nắng sớm pha lê
          if (nightRef.current) {
            ctx.fillStyle = 'rgba(7, 17, 38, 0.62)';
            ctx.fillRect(0, 0, 520, 320);
            const moonReflect = ctx.createRadialGradient(340, 90, 10, 340, 90, 170);
            moonReflect.addColorStop(0, 'rgba(224, 242, 254, 0.24)');
            moonReflect.addColorStop(1, 'rgba(224, 242, 254, 0)');
            ctx.fillStyle = moonReflect;
            ctx.fillRect(0, 0, 520, 320);
          } else {
            const sunPool = ctx.createRadialGradient(130, 60, 18, 220, 140, 380);
            sunPool.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
            sunPool.addColorStop(1, 'rgba(12, 74, 110, 0.14)');
            ctx.fillStyle = sunPool;
            ctx.fillRect(0, 0, 520, 320);
          }

          // Tia khúc xạ ánh sáng mặt nước chuyển động nhẹ
          ctx.save();
          ctx.strokeStyle = nightRef.current ? 'rgba(186,230,253,0.08)' : 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 2;
          for (let i = 0; i < 6; i++) {
            const cxLine = 50 + i * 85 + Math.sin(t * 0.9 + i) * 14;
            ctx.beginPath();
            ctx.moveTo(cxLine, 0);
            ctx.quadraticCurveTo(cxLine + Math.cos(t + i) * 24, 160, cxLine - Math.sin(t * 0.7 + i) * 18, 320);
            ctx.stroke();
          }
          ctx.restore();

          // Cập nhật cá Koi bơi mượt
          koiRef.current.forEach((fish) => {
            fish.phase += 0.16;
            const dx = fish.targetX - fish.x;
            const dy = fish.targetY - fish.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 24) {
              fish.targetX = 48 + Math.random() * 424;
              fish.targetY = 48 + Math.random() * 224;
            }
            const desiredAngle = Math.atan2(dy, dx);
            let diff = desiredAngle - fish.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            fish.angle += diff * 0.045;
            fish.x += Math.cos(fish.angle) * fish.speed;
            fish.y += Math.sin(fish.angle) * fish.speed;
            drawKoi(ctx, fish);
          });

          // Vẽ gợn sóng đồng tâm
          ripplesRef.current = ripplesRef.current.filter((rp) => rp.alpha > 0.03);
          ripplesRef.current.forEach((rp) => {
            rp.r += 1.65;
            rp.alpha *= 0.962;
            ctx.strokeStyle = `rgba(255, 255, 255, ${rp.alpha})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.stroke();

            if (rp.r > 18) {
              ctx.strokeStyle = `rgba(255, 255, 255, ${rp.alpha * 0.55})`;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(rp.x, rp.y, rp.r - 14, 0, Math.PI * 2);
              ctx.stroke();
            }
          });

          // Lá sen nổi nhẹ nhàng
          drawLotusLeaf(ctx, 84, 72 + Math.sin(t) * 2.5, 28, 0.7, true);
          drawLotusLeaf(ctx, 434, 246 + Math.cos(t * 0.9) * 2.5, 32, 2.2, true);
          drawLotusLeaf(ctx, 452, 74 + Math.sin(t * 1.1) * 2, 20, 4.1, false);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const addRippleAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 520;
    const y = ((clientY - rect.top) / rect.height) * 320;

    ripplesRef.current.push({x, y, r: 4, maxR: 90, alpha: 0.9});
    soundEngine.playWaterRipple(ripplesRef.current.length);
    soundEngine.vibrate(8);

    // Cá bơi tụ nhẹ về điểm chạm như đang tìm thức ăn
    koiRef.current.forEach((fish, idx) => {
      if (idx % 2 === 0 || Math.hypot(fish.x - x, fish.y - y) < 160) {
        fish.targetX = x + (Math.random() - 0.5) * 40;
        fish.targetY = y + (Math.random() - 0.5) * 40;
      }
    });

    setRippleCount((c) => {
      const next = c + 1;
      reportGameProgress('koi-pond', 1);
      if (next % 12 === 0) {
        emitVictoryParticles();
        reportGameWin('koi-pond', 1);
      }
      return next;
    });
  };

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setNightMode((n) => !n)}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-2xl text-xs font-bold border transition cursor-pointer ${
            nightMode
              ? 'bg-indigo-600 text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{nightMode ? 'Hồ Ánh Trăng Đêm' : 'Hồ Nắng Sớm'}</span>
        </button>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] text-xs font-bold text-[var(--text-secondary)]">
          <Droplets className="w-3.5 h-3.5 text-sky-500" />
          <span>Gợn sóng đã tạo: {rippleCount}</span>
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={320}
        onPointerDown={(e) => addRippleAt(e.clientX, e.clientY)}
        className="w-full max-w-[520px] h-auto rounded-[2rem] border-2 border-[var(--border-cartoon)] shadow-md touch-none cursor-pointer"
      />

      <p className="text-xs text-[var(--text-muted)] text-center">
        Chạm nhẹ mặt nước để nghe tiếng nước rơi êm và gọi đàn cá Koi bơi lại gần.
      </p>
    </div>
  );
};
