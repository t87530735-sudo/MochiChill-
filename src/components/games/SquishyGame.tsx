import React, {useState, useEffect, useRef} from 'react';
import {soundEngine} from '../../utils/soundEngine';
import {reportGameProgress} from '../../utils/gameProgress';

type SquishyModel = 'mochi-cat' | 'donut' | 'jelly' | 'panda' | 'peach' | 'reindeer' | 'sakura-mochi';
type MaterialType = 'foam' | 'rubber' | 'slime';

const MODELS: {id: SquishyModel; name: string}[] = [
  {id: 'mochi-cat', name: 'Mèo Mochi'},
  {id: 'donut', name: 'Donut Dâu'},
  {id: 'jelly', name: 'Thạch Jelly'},
  {id: 'panda', name: 'Gấu Trúc Ngủ'},
  {id: 'peach', name: 'Quả Đào Mềm'},
  {id: 'reindeer', name: 'Tuần Lộc Noel'},
  {id: 'sakura-mochi', name: 'Bánh Hoa Đào'},
];

const MATERIALS: {id: MaterialType; label: string; desc: string}[] = [
  {id: 'foam', label: 'Slow-rising (3-4s)', desc: 'Phồng lại siêu chậm kèm vết nhăn'},
  {id: 'rubber', label: 'Đàn hồi nhanh', desc: 'Nảy bật trở lại tức thì'},
  {id: 'slime', label: 'Slime gel mềm', desc: 'Dẻo quánh, giãn rộng theo tay'},
];

const SIZE = 340;
const CX = SIZE / 2;
const CY = SIZE / 2 + 12;

export const SquishyGame: React.FC = () => {
  const [model, setModel] = useState<SquishyModel>('mochi-cat');
  const [material, setMaterial] = useState<MaterialType>('foam');
  const [squishPct, setSquishPct] = useState(0);
  const [count, setCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    pressing: false,
    px: CX,
    py: CY,
    depth: 0, // 0..1
    dragX: 0,
    dragY: 0,
    model: 'mochi-cat' as SquishyModel,
    material: 'foam' as MaterialType,
  });

  useEffect(() => {
    stateRef.current.model = model;
  }, [model]);

  useEffect(() => {
    stateRef.current.material = material;
  }, [material]);

  const lastPctRef = useRef(-1);

  useEffect(() => {
    let rafId: number;
    const render = () => {
      const st = stateRef.current;
      // Tốc độ hồi phục theo chất liệu
      if (st.pressing) {
        const compressRate = st.material === 'slime' ? 0.11 : 0.08;
        st.depth = Math.min(1, st.depth + compressRate);
      } else {
        const recoverRate =
          st.material === 'foam' ? 0.0052 : st.material === 'slime' ? 0.018 : 0.075;
        st.depth = Math.max(0, st.depth - recoverRate);
        st.dragX *= 0.9;
        st.dragY *= 0.9;
      }

      const nextPct = Math.round(st.depth * 100);
      if (nextPct !== lastPctRef.current) {
        lastPctRef.current = nextPct;
        setSquishPct(nextPct);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawSquishyScene(ctx, st);
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const drawSquishyScene = (
    ctx: CanvasRenderingContext2D,
    st: typeof stateRef.current,
  ) => {
    ctx.clearRect(0, 0, SIZE, SIZE);

    // Bóng đổ dưới sàn giãn theo lực ép
    const shadowScale = 1 + st.depth * 0.34;
    ctx.save();
    ctx.translate(CX + st.dragX * 0.2, CY + 96);
    ctx.scale(shadowScale, 0.22);
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.fill();
    ctx.restore();

    // Tính toán biến dạng bảo toàn thể tích quanh điểm chạm
    const offsetX = (st.px - CX) / 100;
    const offsetY = (st.py - CY) / 100;
    const bulgeFactor = st.material === 'slime' ? 0.36 : 0.25;
    const squashFactor = st.material === 'slime' ? 0.38 : 0.31;

    const scaleX = 1 + st.depth * bulgeFactor;
    const scaleY = 1 - st.depth * squashFactor;
    const shiftX = st.dragX * 0.28 + offsetX * st.depth * -10;
    const shiftY = st.depth * 26 + st.dragY * 0.18 + offsetY * st.depth * -8;

    ctx.save();
    ctx.translate(CX + shiftX, CY + shiftY);
    ctx.scale(scaleX, scaleY);

    // Vẽ từng mẫu squishy nhiều lớp
    if (st.model === 'mochi-cat') {
      // Tai mèo
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-60, -45);
      ctx.lineTo(-76, -98);
      ctx.lineTo(-24, -74);
      ctx.quadraticCurveTo(0, -82, 24, -74);
      ctx.lineTo(76, -98);
      ctx.lineTo(60, -45);
      ctx.quadraticCurveTo(96, -12, 92, 34);
      ctx.quadraticCurveTo(88, 84, 0, 84);
      ctx.quadraticCurveTo(-88, 84, -92, 34);
      ctx.quadraticCurveTo(-96, -12, -60, -45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tai hồng trong
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.moveTo(-54, -52);
      ctx.lineTo(-64, -82);
      ctx.lineTo(-34, -66);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(54, -52);
      ctx.lineTo(64, -82);
      ctx.lineTo(34, -66);
      ctx.closePath();
      ctx.fill();

      // Má hồng
      ctx.fillStyle = 'rgba(253, 164, 175, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-52, 22, 16, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(52, 22, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Biểu cảm mắt
      drawCuteEyes(ctx, st.depth > 0.25, 0, 6);
    } else if (st.model === 'donut') {
      // Vỏ bánh vàng
      ctx.fillStyle = '#FCD34D';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Kem dâu chảy
      ctx.fillStyle = '#F9A8D4';
      ctx.beginPath();
      ctx.arc(0, -4, 78, Math.PI, 0);
      for (let a = 0; a <= Math.PI; a += Math.PI / 6) {
        const waveR = 72 + (Math.round((a * 6) / Math.PI) % 2 === 0 ? 12 : -4);
        ctx.lineTo(Math.cos(a) * waveR, Math.sin(a) * waveR * 0.48 + 8);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lỗ donut giữa
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Kẹo cốm
      const sprinkles = [
        [-45, -36, '#FFF', 0.4],
        [40, -42, '#60A5FA', -0.5],
        [-58, -8, '#34D399', -0.2],
        [56, -12, '#FDE047', 0.6],
      ] as const;
      sprinkles.forEach(([sx, sy, col, rot]) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.fillRect(-7, -2.5, 14, 5);
        ctx.restore();
      });

      drawCuteEyes(ctx, st.depth > 0.25, 0, 44);
    } else if (st.model === 'jelly') {
      // Khối thạch trong suốt lấp lánh
      const grad = ctx.createLinearGradient(-75, -80, 75, 80);
      grad.addColorStop(0, 'rgba(110, 231, 183, 0.88)');
      grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.85)');
      grad.addColorStop(1, 'rgba(192, 132, 252, 0.88)');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(-78, -68, 156, 148, 38);
      ctx.fill();
      ctx.stroke();

      // Ánh lấp lánh thạch
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(-36, -34, 22, 9, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(42, -32, 6, 0, Math.PI * 2);
      ctx.fill();

      drawCuteEyes(ctx, st.depth > 0.25, 0, 12);
    } else if (st.model === 'panda') {
      // Tai đen
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(-58, -58, 24, 0, Math.PI * 2);
      ctx.arc(58, -58, 24, 0, Math.PI * 2);
      ctx.fill();

      // Đầu trắng tròn
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 8, 86, 76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Quầng mắt đen
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(-34, 2, 20, 16, -0.25, 0, Math.PI * 2);
      ctx.ellipse(34, 2, 20, 16, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Mắt ngủ gật
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-42, 4);
      ctx.quadraticCurveTo(-34, 12, -26, 4);
      ctx.moveTo(26, 4);
      ctx.quadraticCurveTo(34, 12, 42, 4);
      ctx.stroke();

      // Mũi & má
      ctx.fillStyle = '#FDA4AF';
      ctx.beginPath();
      ctx.ellipse(-54, 26, 13, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(54, 26, 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(0, 20, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (st.model === 'peach') {
      // Quả đào mềm
      const grad = ctx.createRadialGradient(-20, -24, 12, 0, 10, 95);
      grad.addColorStop(0, '#FECDD3');
      grad.addColorStop(0.65, '#FDA4AF');
      grad.addColorStop(1, '#FB7185');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.bezierCurveTo(60, -82, 96, -12, 74, 48);
      ctx.quadraticCurveTo(45, 84, 0, 82);
      ctx.quadraticCurveTo(-45, 84, -74, 48);
      ctx.bezierCurveTo(-96, -12, -60, -82, 0, -56);
      ctx.fill();
      ctx.stroke();

      // Lá xanh
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(18, -68, 22, 10, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawCuteEyes(ctx, st.depth > 0.25, 0, 14);
    } else if (st.model === 'reindeer') {
      // Sừng tuần lộc
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-36, -64);
      ctx.lineTo(-56, -104);
      ctx.moveTo(-48, -86);
      ctx.lineTo(-30, -96);
      ctx.moveTo(36, -64);
      ctx.lineTo(56, -104);
      ctx.moveTo(48, -86);
      ctx.lineTo(30, -96);
      ctx.stroke();

      // Thân đầu nâu ấm
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 8, 86, 74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mũi đỏ phát sáng
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(0, 22, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawCuteEyes(ctx, st.depth > 0.25, 0, -8);
    } else {
      // Bánh Mochi Hoa Đào
      ctx.fillStyle = '#FBCFE8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 12, 88, 68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lá xanh bọc bánh
      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.ellipse(0, 62, 68, 20, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();

      // Hoa đào trên đỉnh
      ctx.fillStyle = '#F472B6';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 10, -48 + Math.sin(a) * 10, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, -48, 5, 0, Math.PI * 2);
      ctx.fill();

      drawCuteEyes(ctx, st.depth > 0.25, 0, 6);
    }

    // Hiệu ứng nếp nhăn bề mặt khi Slow-rising foam đang hồi phục từ từ
    if (st.material === 'foam' && st.depth > 0.12 && !st.pressing) {
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.22)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let w = -1; w <= 1; w++) {
        ctx.beginPath();
        ctx.moveTo(w * 28 - 10, -32);
        ctx.quadraticCurveTo(w * 28, -24 + st.depth * 8, w * 28 + 10, -32);
        ctx.stroke();
      }
    }

    // Vệt sáng bóng phản chiếu
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-18, -16, 44, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();

    ctx.restore();

    // Vùng lún cục bộ ngay tại điểm nhấn (tạo chiều sâu xúc giác)
    if (st.depth > 0.08) {
      const dentR = 26 + st.depth * 20;
      const g = ctx.createRadialGradient(st.px, st.py, 2, st.px, st.py, dentR);
      g.addColorStop(0, `rgba(15, 23, 42, ${st.depth * 0.22})`);
      g.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(st.px, st.py, dentR, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawCuteEyes = (
    ctx: CanvasRenderingContext2D,
    squinted: boolean,
    ox: number,
    oy: number,
  ) => {
    ctx.strokeStyle = '#334155';
    ctx.fillStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (squinted) {
      ctx.beginPath();
      ctx.moveTo(ox - 40, oy - 6);
      ctx.lineTo(ox - 26, oy);
      ctx.lineTo(ox - 40, oy + 6);
      ctx.moveTo(ox + 40, oy - 6);
      ctx.lineTo(ox + 26, oy);
      ctx.lineTo(ox + 40, oy + 6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(ox - 32, oy, 6.5, 0, Math.PI * 2);
      ctx.arc(ox + 32, oy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(ox - 34, oy - 2.5, 2.3, 0, Math.PI * 2);
      ctx.arc(ox + 30, oy - 2.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(ox - 9, oy + 13);
    ctx.quadraticCurveTo(ox, oy + 21, ox + 9, oy + 13);
    ctx.stroke();
  };

  const updatePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * SIZE;
    stateRef.current.dragX = x - CX;
    stateRef.current.dragY = y - CY;
    stateRef.current.px = Math.max(85, Math.min(SIZE - 85, x));
    stateRef.current.py = Math.max(85, Math.min(SIZE - 75, y));
  };

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      {/* Chọn 5 mẫu Squishy */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-elevated)] p-1.5 border border-[var(--border-cartoon)]">
        {MODELS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setModel(m.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              model === m.id
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>

      {/* Chọn 3 loại chất liệu */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {MATERIALS.map((mat) => (
          <button
            key={mat.id}
            type="button"
            onClick={() => setMaterial(mat.id)}
            title={mat.desc}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              material === mat.id
                ? 'bg-[var(--accent-primary)] text-white border-transparent'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-cartoon)]'
            }`}
          >
            {mat.label}
          </button>
        ))}
      </div>

      {/* Canvas mô phỏng biến dạng mềm */}
      <div className="relative w-full max-w-sm rounded-[2rem] bg-[var(--bg-elevated)] border-2 border-[var(--border-cartoon)] flex flex-col items-center p-3">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            updatePointer(e);
            if (!stateRef.current.pressing) {
              stateRef.current.pressing = true;
              setCount((c) => c + 1);
              reportGameProgress('squishy', 1);
              soundEngine.playSquish(true, material);
              soundEngine.vibrate(18);
            }
          }}
          onPointerMove={(e) => {
            if (stateRef.current.pressing) updatePointer(e);
          }}
          onPointerUp={() => {
            if (stateRef.current.pressing) {
              stateRef.current.pressing = false;
              soundEngine.playSquish(false, material);
            }
          }}
          onPointerCancel={() => {
            stateRef.current.pressing = false;
          }}
          className="w-72 h-72 sm:w-80 sm:h-80 touch-none cursor-grab active:cursor-grabbing"
        />

        <div className="w-full px-4 pb-2 flex items-center gap-3 text-xs font-bold text-[var(--text-muted)]">
          <span>Lực nén</span>
          <div className="flex-1 h-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-cartoon)] overflow-hidden">
            <div style={{width: `${squishPct}%`}} className="h-full bg-amber-400 rounded-full" />
          </div>
          <span className="tabular-nums w-9 text-right">{squishPct}%</span>
        </div>
      </div>

      <p className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)] text-center">
        Nhấn giữ hoặc kéo trên bề mặt để tạo vết lún · {MATERIALS.find((m) => m.id === material)?.desc} · Lượt bóp: {count}
      </p>
    </div>
  );
};
