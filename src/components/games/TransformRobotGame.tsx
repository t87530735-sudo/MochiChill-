import React, {useEffect, useRef, useState} from 'react';
import {Bot, Cpu, Flame, Plane, Shield, Sparkles} from 'lucide-react';
import {soundEngine} from '../../utils/soundEngine';
import {emitVictoryParticles} from '../../utils/particles';
import {reportGameProgress, reportGameWin} from '../../utils/gameProgress';

type MechaMode = 'robot' | 'jet' | 'dino';

interface ArmorSkin {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  core: string;
  bg: string;
}

const ARMOR_SKINS: ArmorSkin[] = [
  {
    id: 'titan',
    name: 'Titan Xanh Biển',
    primary: '#3B82F6',
    secondary: '#F43F5E',
    accent: '#FDE047',
    core: '#38BDF8',
    bg: '#EFF6FF',
  },
  {
    id: 'sakura',
    name: 'Mecha Anh Đào',
    primary: '#F472B6',
    secondary: '#A855F7',
    accent: '#FEF08A',
    core: '#FBCFE8',
    bg: '#FDF2F8',
  },
  {
    id: 'amber',
    name: 'Chiến Giáp Vàng',
    primary: '#F59E0B',
    secondary: '#0F766E',
    accent: '#FEF08A',
    core: '#34D399',
    bg: '#FFFBEB',
  },
  {
    id: 'stealth',
    name: 'Bóng Đêm Neon',
    primary: '#334155',
    secondary: '#6366F1',
    accent: '#22D3EE',
    core: '#A78BFA',
    bg: '#0F172A',
  },
];

interface PartTarget {
  x: number;
  y: number;
  rot: number;
  sx: number;
  sy: number;
}

type PoseMap = Record<'head' | 'torso' | 'leftArm' | 'rightArm' | 'leftWing' | 'rightWing' | 'leftLeg' | 'rightLeg', PartTarget>;

const POSES: Record<MechaMode, PoseMap> = {
  robot: {
    head: {x: 260, y: 78, rot: 0, sx: 1, sy: 1},
    torso: {x: 260, y: 155, rot: 0, sx: 1, sy: 1},
    leftArm: {x: 184, y: 156, rot: 0, sx: 1, sy: 1},
    rightArm: {x: 336, y: 156, rot: 0, sx: 1, sy: 1},
    leftWing: {x: 204, y: 132, rot: -18, sx: 0.72, sy: 0.72},
    rightWing: {x: 316, y: 132, rot: 18, sx: 0.72, sy: 0.72},
    leftLeg: {x: 230, y: 245, rot: 0, sx: 1, sy: 1},
    rightLeg: {x: 290, y: 245, rot: 0, sx: 1, sy: 1},
  },
  jet: {
    head: {x: 260, y: 92, rot: 0, sx: 0.85, sy: 1.2},
    torso: {x: 260, y: 162, rot: 0, sx: 0.82, sy: 1.15},
    leftArm: {x: 222, y: 168, rot: 22, sx: 0.85, sy: 1.1},
    rightArm: {x: 298, y: 168, rot: -22, sx: 0.85, sy: 1.1},
    leftWing: {x: 158, y: 166, rot: -62, sx: 1.35, sy: 1.18},
    rightWing: {x: 362, y: 166, rot: 62, sx: 1.35, sy: 1.18},
    leftLeg: {x: 240, y: 235, rot: 8, sx: 0.85, sy: 0.9},
    rightLeg: {x: 280, y: 235, rot: -8, sx: 0.85, sy: 0.9},
  },
  dino: {
    head: {x: 175, y: 112, rot: -18, sx: 1.18, sy: 1.05},
    torso: {x: 268, y: 174, rot: 38, sx: 1.15, sy: 0.95},
    leftArm: {x: 196, y: 182, rot: 45, sx: 0.65, sy: 0.65},
    rightArm: {x: 222, y: 196, rot: 35, sx: 0.65, sy: 0.65},
    leftWing: {x: 268, y: 120, rot: -32, sx: 0.85, sy: 0.78},
    rightWing: {x: 320, y: 146, rot: 25, sx: 0.85, sy: 0.78},
    leftLeg: {x: 264, y: 245, rot: 12, sx: 1.15, sy: 1.0},
    rightLeg: {x: 342, y: 224, rot: -68, sx: 0.9, sy: 1.2},
  },
};

const MODE_LABELS: {id: MechaMode; label: string; icon: React.ReactNode}[] = [
  {id: 'robot', label: 'Dạng Người Máy', icon: <Bot className="w-3.5 h-3.5" />},
  {id: 'jet', label: 'Dạng Phi Cơ', icon: <Plane className="w-3.5 h-3.5" />},
  {id: 'dino', label: 'Khủng Long Mecha', icon: <Flame className="w-3.5 h-3.5" />},
];

export const TransformRobotGame: React.FC = () => {
  const [mode, setMode] = useState<MechaMode>('robot');
  const [skinId, setSkinId] = useState<string>('titan');
  const [shieldActive, setShieldActive] = useState(false);
  const [boosterActive, setBoosterActive] = useState(false);
  const [transformCount, setTransformCount] = useState(0);
  const [partMessage, setPartMessage] = useState('Chạm các bộ phận hoặc chọn dạng biến hình bên trên!');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentPoseRef = useRef<PoseMap>(JSON.parse(JSON.stringify(POSES.robot)) as PoseMap);
  const targetModeRef = useRef<MechaMode>('robot');
  const skinRef = useRef<ArmorSkin>(ARMOR_SKINS[0]);
  const shieldRef = useRef(false);
  const boosterRef = useRef(false);
  const sparksRef = useRef<{x: number; y: number; vx: number; vy: number; life: number; color: string}[]>([]);

  useEffect(() => {
    targetModeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    skinRef.current = ARMOR_SKINS.find((s) => s.id === skinId) || ARMOR_SKINS[0];
  }, [skinId]);

  useEffect(() => {
    shieldRef.current = shieldActive;
  }, [shieldActive]);

  useEffect(() => {
    boosterRef.current = boosterActive;
  }, [boosterActive]);

  useEffect(() => {
    let rafId: number;
    let t = 0;

    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

    const drawRoundedBox = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      r: number,
      fill: string,
      stroke = '#1E293B',
    ) => {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    };

    const render = () => {
      t += 0.06;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const skin = skinRef.current;
          const targetPose = POSES[targetModeRef.current];
          const cur = currentPoseRef.current;

          (Object.keys(cur) as (keyof PoseMap)[]).forEach((key) => {
            cur[key].x = lerp(cur[key].x, targetPose[key].x, 0.14);
            cur[key].y = lerp(cur[key].y, targetPose[key].y, 0.14);
            cur[key].rot = lerp(cur[key].rot, targetPose[key].rot, 0.14);
            cur[key].sx = lerp(cur[key].sx, targetPose[key].sx, 0.14);
            cur[key].sy = lerp(cur[key].sy, targetPose[key].sy, 0.14);
          });

          const hoverY = targetModeRef.current === 'jet' ? Math.sin(t) * 6 : Math.sin(t * 0.7) * 2.5;

          ctx.clearRect(0, 0, 520, 320);
          ctx.fillStyle = skin.bg;
          ctx.fillRect(0, 0, 520, 320);

          // Lưới nền xưởng cơ khí
          ctx.strokeStyle = skin.id === 'stealth' ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.22)';
          ctx.lineWidth = 1.5;
          for (let gx = 40; gx < 520; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, 320);
            ctx.stroke();
          }
          for (let gy = 40; gy < 320; gy += 40) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(520, gy);
            ctx.stroke();
          }

          // Bệ phóng sàn
          ctx.beginPath();
          ctx.ellipse(260, 286, 130, 18, 0, 0, Math.PI * 2);
          ctx.fillStyle = skin.id === 'stealth' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(15, 23, 42, 0.08)';
          ctx.fill();

          const strokeColor = skin.id === 'stealth' ? '#94A3B8' : '#1E293B';

          // Cánh phản lực
          (['leftWing', 'rightWing'] as const).forEach((wKey) => {
            const p = cur[wKey];
            ctx.save();
            ctx.translate(p.x, p.y + hoverY);
            ctx.rotate((p.rot * Math.PI) / 180);
            ctx.scale(p.sx, p.sy);
            ctx.beginPath();
            ctx.moveTo(0, -34);
            ctx.lineTo(wKey === 'leftWing' ? -44 : 44, 18);
            ctx.lineTo(0, 26);
            ctx.closePath();
            ctx.fillStyle = skin.secondary;
            ctx.fill();
            ctx.lineWidth = 3.2;
            ctx.strokeStyle = strokeColor;
            ctx.stroke();
            ctx.restore();
          });

          // Chân / Đuôi
          (['leftLeg', 'rightLeg'] as const).forEach((lKey) => {
            const p = cur[lKey];
            ctx.save();
            ctx.translate(p.x, p.y + hoverY);
            ctx.rotate((p.rot * Math.PI) / 180);
            ctx.scale(p.sx, p.sy);
            drawRoundedBox(ctx, 32, 62, 10, '#64748B', strokeColor);
            drawRoundedBox(ctx, 38, 18, 8, skin.secondary, strokeColor);
            ctx.restore();

            if (boosterRef.current || targetModeRef.current === 'jet') {
              ctx.save();
              ctx.translate(p.x, p.y + hoverY + 34);
              ctx.beginPath();
              ctx.moveTo(-10, 0);
              ctx.quadraticCurveTo(0, 24 + Math.sin(t * 4) * 6, 10, 0);
              ctx.fillStyle = '#38BDF8';
              ctx.fill();
              ctx.restore();
            }
          });

          // Thân chính + Lõi năng lượng
          {
            const p = cur.torso;
            ctx.save();
            ctx.translate(p.x, p.y + hoverY);
            ctx.rotate((p.rot * Math.PI) / 180);
            ctx.scale(p.sx, p.sy);
            drawRoundedBox(ctx, 94, 88, 18, skin.primary, strokeColor);

            // Lõi ngực phát sáng nhấp nháy
            const pulse = 1 + Math.sin(t * 2.2) * 0.1;
            ctx.scale(pulse, pulse);
            ctx.beginPath();
            ctx.moveTo(0, -18);
            ctx.lineTo(18, 0);
            ctx.lineTo(0, 18);
            ctx.lineTo(-18, 0);
            ctx.closePath();
            ctx.fillStyle = skin.core;
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = strokeColor;
            ctx.stroke();
            ctx.restore();
          }

          // Tay
          (['leftArm', 'rightArm'] as const).forEach((aKey) => {
            const p = cur[aKey];
            ctx.save();
            ctx.translate(p.x, p.y + hoverY);
            ctx.rotate((p.rot * Math.PI) / 180);
            ctx.scale(p.sx, p.sy);
            drawRoundedBox(ctx, 30, 74, 12, skin.secondary, strokeColor);
            ctx.beginPath();
            ctx.arc(0, -22, 10, 0, Math.PI * 2);
            ctx.fillStyle = skin.accent;
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = strokeColor;
            ctx.stroke();
            ctx.restore();
          });

          // Đầu & Mắt kính phát sáng
          {
            const p = cur.head;
            ctx.save();
            ctx.translate(p.x, p.y + hoverY);
            ctx.rotate((p.rot * Math.PI) / 180);
            ctx.scale(p.sx, p.sy);
            // Ăng-ten
            ctx.beginPath();
            ctx.moveTo(0, -24);
            ctx.lineTo(0, -40);
            ctx.lineWidth = 4;
            ctx.strokeStyle = strokeColor;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, -42, 6, 0, Math.PI * 2);
            ctx.fillStyle = skin.accent;
            ctx.fill();
            ctx.stroke();

            drawRoundedBox(ctx, 64, 48, 14, skin.primary, strokeColor);
            drawRoundedBox(ctx, 44, 16, 6, '#0F172A', strokeColor);

            ctx.fillStyle = skin.core;
            ctx.beginPath();
            ctx.arc(-10, 0, 4.5, 0, Math.PI * 2);
            ctx.arc(10, 0, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Khiên năng lượng
          if (shieldRef.current) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(260, 165 + hoverY, 126, 0, Math.PI * 2);
            ctx.strokeStyle = skin.core;
            ctx.lineWidth = 4;
            ctx.setLineDash([12, 8]);
            ctx.lineDashOffset = -t * 25;
            ctx.stroke();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
            ctx.fill();
            ctx.restore();
          }

          // Tia lửa cơ khí khi chạm
          sparksRef.current = sparksRef.current.filter((sp) => sp.life > 0.03);
          sparksRef.current.forEach((sp) => {
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.life *= 0.91;
            ctx.globalAlpha = sp.life;
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.globalAlpha = 1;
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const triggerTransform = (nextMode: MechaMode) => {
    setMode(nextMode);
    soundEngine.playRobotTransform(false);
    soundEngine.vibrate([15, 35, 20]);
    reportGameProgress('transform-robot', 1);

    // Tạo tia sáng quanh robot
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      sparksRef.current.push({
        x: 260 + Math.cos(ang) * 40,
        y: 165 + Math.sin(ang) * 40,
        vx: Math.cos(ang) * (2.5 + Math.random() * 2.5),
        vy: Math.sin(ang) * (2.5 + Math.random() * 2.5),
        life: 1,
        color: i % 2 === 0 ? '#FDE047' : '#38BDF8',
      });
    }

    setTransformCount((c) => {
      const next = c + 1;
      if (next % 5 === 0) {
        emitVictoryParticles();
        reportGameWin('transform-robot', 1);
      }
      return next;
    });

    const msgMap: Record<MechaMode, string> = {
      robot: 'Đã lắp ráp hoàn chỉnh: Chế độ Người Máy Chiến Binh!',
      jet: 'Đã gập cánh phản lực: Chế độ Phi Cơ Siêu Thanh!',
      dino: 'Đã chuyển khớp hàm & đuôi: Chế độ Khủng Long Mecha!',
    };
    setPartMessage(msgMap[nextMode]);
  };

  const handleCanvasClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 520;
    const y = ((e.clientY - rect.top) / rect.height) * 320;

    soundEngine.playRobotTransform(true);
    soundEngine.vibrate(10);
    reportGameProgress('transform-robot', 1);

    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * (1.8 + Math.random() * 2.2),
        vy: Math.sin(ang) * (1.8 + Math.random() * 2.2),
        life: 1,
        color: '#FDE047',
      });
    }

    if (y < 115) {
      setPartMessage('Cảm biến đầu Mecha đã kích hoạt — Mắt quét năng lượng!');
    } else if (x < 210 || x > 310) {
      setPartMessage('Khớp cánh & tay pháo đã khóa vào vị trí sẵn sàng!');
    } else if (y < 205) {
      setBoosterActive((b) => !b);
      setPartMessage('Lõi năng lượng ngực đang tăng áp suất!');
    } else {
      setPartMessage('Bộ đẩy phản lực chân đã kiểm tra ổn định!');
    }
  };

  const cycleMode = () => {
    const order: MechaMode[] = ['robot', 'jet', 'dino'];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    triggerTransform(next);
  };

  return (
    <div className="flex flex-col items-center gap-5 select-none w-full">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {MODE_LABELS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => triggerTransform(m.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
              mode === m.id
                ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
            }`}
          >
            {m.icon}
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {ARMOR_SKINS.map((sk) => (
          <button
            key={sk.id}
            type="button"
            onClick={() => {
              setSkinId(sk.id);
              soundEngine.playToothClick();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              skinId === sk.id
                ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)] text-[var(--text-primary)] shadow-xs'
                : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)] text-[var(--text-secondary)]'
            }`}
          >
            <span
              style={{backgroundColor: sk.primary}}
              className="w-3 h-3 rounded-full border border-slate-700 shrink-0"
            />
            <span>{sk.name}</span>
          </button>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={320}
        onPointerDown={handleCanvasClick}
        className="w-full max-w-[520px] h-auto rounded-[2rem] border-2 border-[var(--border-cartoon)] shadow-md touch-none cursor-pointer"
      />

      <p className="text-xs font-bold text-[var(--text-secondary)] text-center">
        {partMessage} (Đã biến hình: {transformCount} lần)
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={cycleMode}
          className="cartoon-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-2xl text-xs font-bold cursor-pointer"
        >
          <Cpu className="w-4 h-4" />
          <span>Biến hình ngay!</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShieldActive((s) => !s);
            soundEngine.playRobotTransform(true);
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold border cursor-pointer ${
            shieldActive
              ? 'bg-sky-500 text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Khiên năng lượng: {shieldActive ? 'Bật' : 'Tắt'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setBoosterActive((b) => !b);
            soundEngine.playRobotTransform(true);
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold border cursor-pointer ${
            boosterActive
              ? 'bg-amber-500 text-white border-transparent'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-cartoon)]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Động cơ phản lực: {boosterActive ? 'Bật' : 'Tắt'}</span>
        </button>
      </div>
    </div>
  );
};
