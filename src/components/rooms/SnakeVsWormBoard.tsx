import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, Clock, Crosshair, Crown, Eye, Shield, Sparkles, Zap} from 'lucide-react';
import type {ArenaMapId, RoomSlot, SnakeArenaState} from '../../types/hub';
import {getShopEffectById} from '../../data/shopItems';
import {useGameStageView} from './GameFullscreenStage';

interface SnakeVsWormBoardProps {
  arena: SnakeArenaState;
  mySlot: RoomSlot;
  status: 'waiting' | 'playing' | 'finished';
  showNames?: boolean;
  onSteer: (angle: number, boosting: boolean) => void;
  onShoot?: () => void;
}

const SNAKE_MAP_THEMES: Record<
  ArenaMapId,
  {outer: string; inner: string; outerGrad: string; grid: string; border: string; obFill: string; obStroke: string; label: string}
> = {
  classic: {
    outer: '#091A12',
    inner: '#14532D',
    outerGrad: '#052E16',
    grid: 'rgba(134, 239, 172, 0.1)',
    border: 'rgba(52, 211, 153, 0.65)',
    obFill: '#44403C',
    obStroke: '#A8A29E',
    label: 'Cỏ Xanh',
  },
  volcano: {
    outer: '#180907',
    inner: '#450A0A',
    outerGrad: '#1F0706',
    grid: 'rgba(251, 146, 60, 0.12)',
    border: 'rgba(249, 115, 22, 0.8)',
    obFill: '#7C2D12',
    obStroke: '#FB923C',
    label: 'Dung Nham',
  },
  ice: {
    outer: '#081826',
    inner: '#0C4A6E',
    outerGrad: '#082F49',
    grid: 'rgba(186, 230, 253, 0.13)',
    border: 'rgba(56, 189, 248, 0.78)',
    obFill: '#0284C7',
    obStroke: '#BAE6FD',
    label: 'Băng Tuyết',
  },
  neon: {
    outer: '#090617',
    inner: '#1E1B4B',
    outerGrad: '#0F0A28',
    grid: 'rgba(192, 132, 252, 0.15)',
    border: 'rgba(168, 85, 247, 0.82)',
    obFill: '#3B0764',
    obStroke: '#E879F9',
    label: 'Neon Đêm',
  },
  sakura: {
    outer: '#1F0C18',
    inner: '#500724',
    outerGrad: '#2E0A1C',
    grid: 'rgba(249, 168, 212, 0.12)',
    border: 'rgba(244, 114, 182, 0.78)',
    obFill: '#831843',
    obStroke: '#FBCFE8',
    label: 'Anh Đào · Ít EXP',
  },
  swamp: {
    outer: '#0D1709',
    inner: '#1A2E05',
    outerGrad: '#122008',
    grid: 'rgba(163, 230, 53, 0.1)',
    border: 'rgba(132, 204, 22, 0.7)',
    obFill: '#3F6212',
    obStroke: '#A3E635',
    label: 'Đầm Lầy · Làm chậm',
  },
};

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

export const SnakeVsWormBoard: React.FC<SnakeVsWormBoardProps> = ({
  arena,
  mySlot,
  status,
  showNames = true,
  onSteer,
  onShoot,
}) => {
  const {isFullscreen, isCssRotated} = useGameStageView();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSendRef = useRef<number>(0);
  const angleRef = useRef<number>(arena.players[mySlot]?.angle ?? 0);
  const boostRef = useRef<boolean>(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const [boostingUi, setBoostingUi] = useState(false);
  const [spectateSlot, setSpectateSlot] = useState<number | null>(null);
  const [spectateOverview, setSpectateOverview] = useState(false);

  // 60 FPS Snapshot interpolation & offscreen static layer refs
  const prevArenaRef = useRef<SnakeArenaState>(arena);
  const currArenaRef = useRef<SnakeArenaState>(arena);
  const snapAtRef = useRef<number>(performance.now());
  const bgCacheRef = useRef<HTMLCanvasElement | null>(null);
  const bgKeyRef = useRef<string>('');
  const camRef = useRef<{x: number; y: number; zoom: number}>({
    x: arena.arenaW / 2,
    y: arena.arenaH / 2,
    zoom: 1,
  });

  const me = arena.players[mySlot];
  const myBuffs = me?.buffs;
  const isSpectating = status === 'playing' && Boolean(me && !me.alive);
  const mapTheme = SNAKE_MAP_THEMES[arena.mapId ?? 'classic'] ?? SNAKE_MAP_THEMES.classic;

  const ranked = useMemo(
    () =>
      [...arena.activeSlots]
        .map((s) => arena.players[s])
        .filter(Boolean)
        .sort((a, b) => Number(b.alive) - Number(a.alive) || b.score - a.score),
    [arena.activeSlots, arena.players],
  );
  const aliveOpponents = useMemo(
    () => ranked.filter((p) => p.alive && p.slot !== mySlot),
    [ranked, mySlot],
  );

  useEffect(() => {
    if (!isSpectating) {
      setSpectateSlot(null);
      setSpectateOverview(false);
      return;
    }
    if (spectateOverview) return;
    if (spectateSlot === null || !aliveOpponents.some((p) => p.slot === spectateSlot)) {
      setSpectateSlot(aliveOpponents[0]?.slot ?? null);
    }
  }, [isSpectating, spectateOverview, spectateSlot, aliveOpponents]);

  const activePovPlayer =
    isSpectating && !spectateOverview && spectateSlot !== null
      ? aliveOpponents.find((p) => p.slot === spectateSlot) ?? null
      : null;

  const configRef = useRef({
    mySlot,
    activePovSlot: activePovPlayer?.slot ?? null,
    showNames,
    mapTheme,
  });
  configRef.current = {
    mySlot,
    activePovSlot: activePovPlayer?.slot ?? null,
    showNames,
    mapTheme,
  };

  // Sync latest snapshot + rebuild static background offscreen cache only when map/size changes
  useEffect(() => {
    prevArenaRef.current = currArenaRef.current;
    currArenaRef.current = arena;
    snapAtRef.current = performance.now();

    const obSig = (arena.obstacles ?? []).map((o) => `${o.x},${o.y},${o.r}`).join(';');
    const bgKey = `${arena.arenaW}x${arena.arenaH}:${arena.mapId ?? 'classic'}:${obSig}`;
    if (bgKeyRef.current !== bgKey) {
      const theme = SNAKE_MAP_THEMES[arena.mapId ?? 'classic'] ?? SNAKE_MAP_THEMES.classic;
      let cache = bgCacheRef.current;
      if (!cache) {
        cache = document.createElement('canvas');
        bgCacheRef.current = cache;
      }
      cache.width = arena.arenaW;
      cache.height = arena.arenaH;
      const cctx = cache.getContext('2d', {alpha: false});
      if (cctx) {
        const W = arena.arenaW;
        const H = arena.arenaH;
        const bg = cctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * 0.72);
        bg.addColorStop(0, theme.inner);
        bg.addColorStop(1, theme.outerGrad);
        cctx.fillStyle = bg;
        cctx.fillRect(0, 0, W, H);

        cctx.strokeStyle = theme.grid;
        cctx.lineWidth = 1;
        cctx.beginPath();
        for (let x = 0; x <= W; x += 40) {
          cctx.moveTo(x, 0);
          cctx.lineTo(x, H);
        }
        for (let y = 0; y <= H; y += 40) {
          cctx.moveTo(0, y);
          cctx.lineTo(W, y);
        }
        cctx.stroke();

        if (arena.mapId === 'ice') {
          cctx.strokeStyle = 'rgba(224, 242, 254, 0.14)';
          cctx.lineWidth = 3;
          for (let i = -H; i < W + H; i += 95) {
            cctx.beginPath();
            cctx.moveTo(i, 0);
            cctx.lineTo(i - 120, H);
            cctx.stroke();
          }
        }

        cctx.strokeStyle = theme.border;
        cctx.lineWidth = 8;
        cctx.strokeRect(4, 4, W - 8, H - 8);

        for (const ob of arena.obstacles ?? []) {
          cctx.fillStyle = 'rgba(0,0,0,0.35)';
          cctx.beginPath();
          cctx.arc(ob.x + 4, ob.y + 6, ob.r, 0, Math.PI * 2);
          cctx.fill();
          cctx.fillStyle = theme.obFill;
          cctx.strokeStyle = theme.obStroke;
          cctx.lineWidth = 4;
          cctx.beginPath();
          cctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
          cctx.fill();
          cctx.stroke();
        }
      }
      bgKeyRef.current = bgKey;
    }
  }, [arena]);

  const cyclePov = (dir: 1 | -1) => {
    if (aliveOpponents.length === 0) return;
    setSpectateOverview(false);
    const idx = aliveOpponents.findIndex((p) => p.slot === spectateSlot);
    const nextIdx = idx === -1 ? 0 : (idx + dir + aliveOpponents.length) % aliveOpponents.length;
    setSpectateSlot(aliveOpponents[nextIdx].slot);
  };

  const sendInput = (force = false) => {
    if (status !== 'playing') return;
    const now = performance.now();
    if (!force && now - lastSendRef.current < 34) return;
    lastSendRef.current = now;
    onSteer(angleRef.current, boostRef.current);
  };

  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) =>
      el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      (el instanceof HTMLElement && el.isContentEditable);

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const k = e.key.toLowerCase();
      if (status === 'playing' && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      keysRef.current[k] = true;
      if ((k === ' ' || k === 'shift') && status === 'playing' && me?.alive) {
        boostRef.current = true;
        setBoostingUi(true);
        sendInput(true);
      }
      if ((k === 'f' || k === 'e') && status === 'playing' && me?.alive && onShoot && (me.buffs?.arrows ?? 0) > 0) {
        onShoot();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = false;
      if (k === ' ' || k === 'shift') {
        boostRef.current = false;
        setBoostingUi(false);
        sendInput(true);
      }
    };
    const onBlur = () => {
      keysRef.current = {};
      if (boostRef.current) {
        boostRef.current = false;
        setBoostingUi(false);
        sendInput(true);
      }
    };
    window.addEventListener('keydown', onKeyDown, {passive: false});
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, me?.alive, me?.buffs?.arrows, onShoot]);

  useEffect(() => {
    if (status !== 'playing') return;
    const id = setInterval(() => {
      const k = keysRef.current;
      let dx = 0;
      let dy = 0;
      if (k.arrowleft || k.a) dx -= 1;
      if (k.arrowright || k.d) dx += 1;
      if (k.arrowup || k.w) dy -= 1;
      if (k.arrowdown || k.s) dy += 1;
      if (dx !== 0 || dy !== 0) {
        angleRef.current = Math.atan2(dy, dx);
        sendInput(false);
      }
    }, 36);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const steerTowardPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const curMe = currArenaRef.current.players[mySlot];
    if (!canvas || !curMe || !curMe.alive || status !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    let nx: number;
    let ny: number;
    if (isCssRotated) {
      const sdx = clientX - (rect.left + rect.width / 2);
      const sdy = clientY - (rect.top + rect.height / 2);
      nx = (sdy + rect.height / 2) / rect.height;
      ny = (-sdx + rect.width / 2) / rect.width;
    } else {
      nx = (clientX - rect.left) / rect.width;
      ny = (clientY - rect.top) / rect.height;
    }
    const wx = nx * currArenaRef.current.arenaW;
    const wy = ny * currArenaRef.current.arenaH;
    const head = curMe.segments[0];
    if (!head) return;
    const dx = wx - head[0];
    const dy = wy - head[1];
    if (dx * dx + dy * dy > 16) {
      angleRef.current = Math.atan2(dy, dx);
      sendInput(false);
    }
  };

  // Continuous 60 FPS interpolated Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', {alpha: false});
    if (!ctx) return;

    let rafId = 0;
    let lastMs = performance.now();

    const drawFrame = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
      lastMs = nowMs;
      const nowT = nowMs / 1000;

      const cur = currArenaRef.current;
      const prev = prevArenaRef.current;
      const {mySlot: slotId, activePovSlot, showNames: namesVisible, mapTheme: theme} = configRef.current;
      const W = cur.arenaW;
      const H = cur.arenaH;
      const alpha = Math.max(0, Math.min(1.15, (nowMs - snapAtRef.current) / 34));

      const povPlayer = activePovSlot !== null ? cur.players[activePovSlot] : null;
      const povPrev = activePovSlot !== null ? prev.players[activePovSlot] : null;
      let targetX = W / 2;
      let targetY = H / 2;
      let targetZoom = 1;
      if (povPlayer && povPlayer.alive && povPlayer.segments[0]) {
        const curH = povPlayer.segments[0];
        const prevH = povPrev?.segments[0] ?? curH;
        targetX = prevH[0] + (curH[0] - prevH[0]) * alpha;
        targetY = prevH[1] + (curH[1] - prevH[1]) * alpha;
        targetZoom = 1.65;
      }

      const camK = 1 - Math.exp(-12 * dt);
      camRef.current.x += (targetX - camRef.current.x) * camK;
      camRef.current.y += (targetY - camRef.current.y) * camK;
      camRef.current.zoom += (targetZoom - camRef.current.zoom) * camK;

      const zoom = camRef.current.zoom;
      const halfViewW = W / (2 * zoom);
      const halfViewH = H / (2 * zoom);
      const camX = Math.max(halfViewW, Math.min(W - halfViewW, camRef.current.x));
      const camY = Math.max(halfViewH, Math.min(H - halfViewH, camRef.current.y));

      ctx.fillStyle = theme.outer;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-camX, -camY);

      // Blit cached background + grid + static obstacles in 1 call
      if (bgCacheRef.current) {
        ctx.drawImage(bgCacheRef.current, 0, 0);
      }

      // Environmental hazard zones (Volcano lava / Swamp mud)
      for (const hz of cur.hazardZones ?? []) {
        ctx.save();
        const pulse = 1 + Math.sin(nowT * 3.2 + hz.x) * 0.04;
        const g = ctx.createRadialGradient(hz.x, hz.y, hz.r * 0.15, hz.x, hz.y, hz.r * pulse);
        if (hz.kind === 'lava') {
          g.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
          g.addColorStop(0.42, 'rgba(249, 115, 22, 0.78)');
          g.addColorStop(0.82, 'rgba(185, 28, 28, 0.55)');
          g.addColorStop(1, 'rgba(127, 29, 29, 0)');
        } else {
          g.addColorStop(0, 'rgba(163, 230, 53, 0.52)');
          g.addColorStop(0.55, 'rgba(77, 124, 15, 0.58)');
          g.addColorStop(1, 'rgba(54, 83, 20, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.r * pulse, 0, Math.PI * 2);
        ctx.fill();

        for (let b = 0; b < 3; b++) {
          const ang = nowT * 0.7 + b * 2.1 + hz.y;
          const rad = hz.r * 0.45 * (0.4 + 0.6 * Math.abs(Math.sin(nowT * 0.9 + b)));
          const bx = hz.x + Math.cos(ang) * rad;
          const by = hz.y + Math.sin(ang) * rad;
          ctx.fillStyle = hz.kind === 'lava' ? 'rgba(254,240,138,0.55)' : 'rgba(217,249,157,0.45)';
          ctx.beginPath();
          ctx.arc(bx, by, 3.5 + Math.sin(nowT * 4 + b) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Food orbs (zero shadowBlur bottleneck: clean additive outer halo + bright core)
      for (const f of cur.food) {
        if (f.value > 1) {
          ctx.fillStyle = f.color;
          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r + 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Power-ups (Shield / Golden Apple Enchant / Bow)
      for (const pw of cur.powerUps ?? []) {
        const pulse = 1 + Math.sin(nowT * 5 + pw.id) * 0.14;
        const glow =
          pw.kind === 'shield' ? '#38BDF8' : pw.kind === 'golden-apple' ? '#FACC15' : '#FB7185';
        const glyph = pw.kind === 'shield' ? '🛡' : pw.kind === 'golden-apple' ? '🍎' : '🏹';
        ctx.save();
        ctx.translate(pw.x, pw.y);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = pw.kind === 'golden-apple' ? '#FEF08A' : 'rgba(15,23,42,0.92)';
        ctx.strokeStyle = glow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '19px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glyph, 0, 1);
        ctx.restore();
      }

      // Interpolated flying arrows
      for (const pr of cur.projectiles ?? []) {
        const pPr = prev.projectiles?.find((x) => x.id === pr.id);
        const ix = pPr ? pPr.x + (pr.x - pPr.x) * alpha : pr.x;
        const iy = pPr ? pPr.y + (pr.y - pPr.y) * alpha : pr.y;
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(pr.angle);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(8, -6);
        ctx.lineTo(8, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Interpolated viewer head for Neon fog calculation
      const curMe = cur.players[slotId];
      const viewerCur = povPlayer && povPlayer.alive ? povPlayer : curMe?.alive ? curMe : null;
      let viewerHx = W / 2;
      let viewerHy = H / 2;
      if (viewerCur && viewerCur.segments[0]) {
        const vp = prev.players[viewerCur.slot];
        const p0 = vp?.segments[0] ?? viewerCur.segments[0];
        viewerHx = p0[0] + (viewerCur.segments[0][0] - p0[0]) * alpha;
        viewerHy = p0[1] + (viewerCur.segments[0][1] - p0[1]) * alpha;
      }

      // Snakes + Shop Effects + Buff domes
      for (const s of cur.activeSlots) {
        const p = cur.players[s];
        if (!p || !p.alive || p.segments.length === 0) continue;
        const pp = prev.players[s];
        const canInterpSegs = pp && pp.alive && pp.segments.length === p.segments.length;
        const eff = getShopEffectById(p.effectId);

        if (eff) {
          ctx.save();
          for (let i = 2; i < p.segments.length; i += 3) {
            const curS = p.segments[i];
            const prevS = canInterpSegs ? pp.segments[i] : curS;
            const sx = prevS[0] + (curS[0] - prevS[0]) * alpha;
            const sy = prevS[1] + (curS[1] - prevS[1]) * alpha;
            const ox = Math.sin(nowT * 5 + i + s) * 8;
            const oy = Math.cos(nowT * 4 + i + s) * 8;
            ctx.fillStyle = i % 6 === 0 ? eff.primary : eff.secondary;
            ctx.globalAlpha = 0.72 * (1 - i / p.segments.length);
            ctx.beginPath();
            ctx.arc(sx + ox, sy + oy, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        for (let i = p.segments.length - 1; i >= 0; i--) {
          const curS = p.segments[i];
          const prevS = canInterpSegs ? pp.segments[i] : curS;
          const sx = prevS[0] + (curS[0] - prevS[0]) * alpha;
          const sy = prevS[1] + (curS[1] - prevS[1]) * alpha;
          const t = 1 - i / p.segments.length;
          const r = 7 + t * 5.5;
          ctx.fillStyle = i % 2 === 0 ? p.color : p.accent;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }

        const curH = p.segments[0];
        const prevH = pp && pp.alive && pp.segments[0] ? pp.segments[0] : curH;
        const hx = prevH[0] + (curH[0] - prevH[0]) * alpha;
        const hy = prevH[1] + (curH[1] - prevH[1]) * alpha;
        const hang = pp && pp.alive ? lerpAngle(pp.angle, p.angle, alpha) : p.angle;

        if ((p.buffs?.goldenSec ?? 0) > 0) {
          ctx.save();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(hx, hy, 22 + Math.sin(nowT * 9) * 2.5, nowT * 2, nowT * 2 + Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if ((p.buffs?.shieldSec ?? 0) > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(hx, hy, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        if ((p.buffs?.burnSec ?? 0) > 0) {
          ctx.save();
          for (let fl = 0; fl < 4; fl++) {
            const fx = hx + Math.cos(nowT * 10 + fl * 1.6) * 14;
            const fy = hy + Math.sin(nowT * 12 + fl * 1.6) * 14 - 4;
            ctx.fillStyle = fl % 2 === 0 ? '#F97316' : '#FDE047';
            ctx.beginPath();
            ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if ((p.buffs?.slowSec ?? 0) > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(163, 230, 53, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(hx, hy, 18, nowT * 1.2, nowT * 1.2 + Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(hang);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(5, -4.5, 3.2, 0, Math.PI * 2);
        ctx.arc(5, 4.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(6.2, -4.5, 1.5, 0, Math.PI * 2);
        ctx.arc(6.2, 4.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (namesVisible) {
          const vr = cur.visionRadius
            ? cur.visionRadius * ((viewerCur?.buffs?.goldenSec ?? 0) > 0 ? 1.4 : 1)
            : Infinity;
          const canSee =
            s === slotId || !viewerCur || Math.hypot(hx - viewerHx, hy - viewerHy) <= vr + 16;

          if (canSee) {
            const isFocused = activePovSlot === s || s === slotId;
            const prefix =
              (p.buffs?.burnSec ?? 0) > 0
                ? '🔥 '
                : (p.buffs?.slowSec ?? 0) > 0
                  ? '☠ '
                  : '';
            const label = `${prefix}${p.nickname}`;
            ctx.save();
            ctx.font = 'bold 11.5px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const tw = ctx.measureText(label).width;
            const bx = hx - tw / 2 - 6;
            const by = hy - 33;
            ctx.fillStyle = isFocused ? 'rgba(15, 23, 42, 0.88)' : 'rgba(2, 6, 23, 0.68)';
            ctx.beginPath();
            ctx.roundRect(bx, by, tw + 12, 18, 9);
            ctx.fill();
            if (isFocused) {
              ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
            ctx.fillStyle = isFocused ? '#FEF08A' : '#FFFFFF';
            ctx.fillText(label, hx, by + 9.5);
            ctx.restore();
          }
        }
      }

      // Falling sakura petals
      if (cur.mapId === 'sakura') {
        ctx.save();
        for (let i = 0; i < 20; i++) {
          const px = ((i * 137 + nowT * (18 + (i % 5) * 6)) % (W + 40)) - 20;
          const py = ((i * 93 + nowT * (24 + (i % 4) * 5)) % (H + 40)) - 20;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(nowT * 1.4 + i);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(251,207,232,0.58)' : 'rgba(244,114,182,0.48)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // Neon Night Vision circle
      if (cur.mapId === 'neon' && cur.visionRadius && viewerCur && viewerCur.segments[0]) {
        const r = cur.visionRadius * ((viewerCur.buffs?.goldenSec ?? 0) > 0 ? 1.4 : 1);
        ctx.save();
        const fog = ctx.createRadialGradient(viewerHx, viewerHy, r * 0.42, viewerHx, viewerHy, r * 1.08);
        fog.addColorStop(0, 'rgba(3, 2, 12, 0)');
        fog.addColorStop(0.75, 'rgba(3, 2, 12, 0.72)');
        fog.addColorStop(1, 'rgba(3, 2, 12, 0.96)');
        ctx.fillStyle = fog;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(viewerHx, viewerHy, r * 0.95, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className={
        isFullscreen
          ? 'w-full h-full flex flex-col items-center justify-center gap-2 min-h-0'
          : 'w-full space-y-3'
      }
    >
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-amber-300 px-3 py-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{arena.remainingSec}s</span>
            </div>
            <span className="inline-flex items-center rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-2.5 py-1 text-[11px] text-[var(--text-primary)]">
              Map: {mapTheme.label}
            </span>
          </div>
          <span className="text-[11px] text-[var(--text-secondary)] truncate max-w-md">
            {arena.lastEvent}
          </span>
        </div>
      )}

      <div
        className={
          isFullscreen
            ? 'relative flex-1 min-h-0 w-full flex items-center justify-center rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-950 touch-none select-none'
            : 'relative rounded-3xl overflow-hidden border-2 border-slate-700 shadow-2xl bg-slate-950 touch-none select-none'
        }
      >
        <canvas
          ref={canvasRef}
          width={arena.arenaW}
          height={arena.arenaH}
          className={
            isFullscreen
              ? 'max-w-full max-h-full w-auto h-auto block cursor-crosshair'
              : 'w-full h-auto block cursor-crosshair'
          }
          onPointerMove={(e) => {
            if (e.buttons === 1 || e.pointerType === 'mouse' || e.pointerType === 'touch') {
              steerTowardPointer(e.clientX, e.clientY);
            }
          }}
          onPointerDown={(e) => {
            steerTowardPointer(e.clientX, e.clientY);
          }}
        />

        {/* Active Buff HUD */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {isFullscreen && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/78 backdrop-blur-sm border border-white/10 text-amber-300 px-3 py-1 text-xs font-extrabold tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{arena.remainingSec}s · {mapTheme.label}</span>
            </div>
          )}
          {(myBuffs?.shieldSec ?? 0) > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full bg-sky-500/90 text-white px-2.5 py-0.5 text-[10px] font-extrabold shadow tabular-nums">
              <Shield className="w-3 h-3" />
              <span>Khiên {myBuffs!.shieldSec.toFixed(1)}s</span>
            </div>
          )}
          {(myBuffs?.goldenSec ?? 0) > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 text-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold shadow tabular-nums">
              <Sparkles className="w-3 h-3" />
              <span>Enchant {myBuffs!.goldenSec.toFixed(1)}s</span>
            </div>
          )}
          {(myBuffs?.burnSec ?? 0) > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full bg-orange-600/95 text-white px-2.5 py-0.5 text-[10px] font-extrabold shadow tabular-nums animate-pulse">
              <span>🔥 Cháy {myBuffs!.burnSec!.toFixed(1)}s</span>
            </div>
          )}
          {(myBuffs?.slowSec ?? 0) > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full bg-lime-700/95 text-lime-100 px-2.5 py-0.5 text-[10px] font-extrabold shadow tabular-nums">
              <span>☠ Chậm {myBuffs!.slowSec!.toFixed(1)}s</span>
            </div>
          )}
          {arena.mapId === 'ice' && (
            <div className="inline-flex items-center gap-1 rounded-full bg-sky-900/85 text-sky-100 px-2.5 py-0.5 text-[10px] font-bold shadow">
              <span>❄️ Mặt băng trượt</span>
            </div>
          )}
          {arena.mapId === 'neon' && (
            <div className="inline-flex items-center gap-1 rounded-full bg-purple-950/90 text-purple-200 px-2.5 py-0.5 text-[10px] font-bold shadow">
              <span>🌑 Tầm nhìn hẹp</span>
            </div>
          )}
          {arena.mapId === 'sakura' && (
            <div className="inline-flex items-center gap-1 rounded-full bg-pink-900/85 text-pink-100 px-2.5 py-0.5 text-[10px] font-bold shadow">
              <span>🌸 Ít EXP (×{arena.xpMult ?? 0.65})</span>
            </div>
          )}
        </div>

        {/* Mini Leaderboard */}
        <div
          className={`absolute top-2.5 right-2.5 rounded-2xl bg-slate-950/78 backdrop-blur-sm border border-white/10 px-3 py-2 text-[11px] text-white space-y-1 min-w-[144px] ${
            isSpectating ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {isSpectating && (
            <p className="text-[9px] font-bold uppercase tracking-wider text-sky-300 pb-0.5 flex items-center gap-1">
              <Eye className="w-3 h-3" />
              Chạm để xem POV
            </p>
          )}
          {ranked.slice(0, 6).map((p, idx) => {
            const canPick = isSpectating && p.alive && p.slot !== mySlot;
            const isPicked = activePovPlayer?.slot === p.slot;
            return (
              <div
                key={p.slot}
                onClick={
                  canPick
                    ? () => {
                        setSpectateOverview(false);
                        setSpectateSlot(p.slot);
                      }
                    : undefined
                }
                className={`flex items-center justify-between gap-2 rounded-md px-1 py-0.5 transition ${
                  canPick ? 'cursor-pointer hover:bg-white/15' : ''
                } ${isPicked ? 'bg-sky-500/30 ring-1 ring-sky-300/70' : ''} ${
                  !p.alive ? 'opacity-45 line-through' : p.slot === mySlot ? 'font-extrabold text-amber-200' : ''
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {idx === 0 && <Crown className="w-3 h-3 text-amber-300 shrink-0" />}
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{backgroundColor: p.color}} />
                  <span className="truncate">{p.nickname}</span>
                </span>
                <span className="tabular-nums">{p.score}</span>
              </div>
            );
          })}
          {ranked.length > 6 && !ranked.slice(0, 6).some((p) => p.slot === mySlot) && me && (
            <div className="border-t border-white/15 mt-1 pt-1 flex items-center justify-between gap-2 font-extrabold text-amber-200">
              <span className="truncate">#{ranked.findIndex((p) => p.slot === mySlot) + 1} {me.nickname}</span>
              <span className="tabular-nums">{me.score}</span>
            </div>
          )}
        </div>

        {/* Floating action buttons in fullscreen */}
        {isFullscreen && !isSpectating && (
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            {onShoot && (myBuffs?.arrows ?? 0) > 0 && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onShoot();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white px-4 py-3 text-xs font-extrabold shadow-lg cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
                <span>Bắn ({myBuffs!.arrows})</span>
              </button>
            )}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                boostRef.current = true;
                setBoostingUi(true);
                sendInput(true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                boostRef.current = false;
                setBoostingUi(false);
                sendInput(true);
              }}
              onPointerLeave={() => {
                if (boostRef.current) {
                  boostRef.current = false;
                  setBoostingUi(false);
                  sendInput(true);
                }
              }}
              onPointerCancel={() => {
                if (boostRef.current) {
                  boostRef.current = false;
                  setBoostingUi(false);
                  sendInput(true);
                }
              }}
              disabled={!me?.alive || status !== 'playing'}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-xs font-extrabold transition cursor-pointer shadow-lg ${
                boostingUi
                  ? 'bg-amber-400 text-slate-950 scale-95'
                  : 'bg-gradient-to-r from-amber-500 to-rose-500 text-white'
              } disabled:opacity-40`}
            >
              <Zap className="w-4 h-4 fill-current" />
              BOOST
            </button>
          </div>
        )}

        {/* Opponent POV spectator bar when eliminated */}
        {isSpectating && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[96%] flex items-center gap-1.5 rounded-full bg-slate-950/90 backdrop-blur-md border border-white/15 px-2.5 py-1.5 text-white shadow-xl">
            <button
              type="button"
              onClick={() => cyclePov(-1)}
              disabled={aliveOpponents.length <= 1}
              aria-label="Xem đối thủ trước"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer disabled:opacity-35 shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-1.5 text-center min-w-[130px] max-w-[220px]">
              <span className="block text-[9px] font-bold uppercase tracking-wider text-rose-300 leading-none">
                Đã bị loại · {spectateOverview ? 'Toàn cảnh' : 'POV đối thủ'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold truncate max-w-full">
                {activePovPlayer && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{backgroundColor: activePovPlayer.color}}
                  />
                )}
                <span className="truncate">
                  {activePovPlayer
                    ? `${activePovPlayer.nickname} (${activePovPlayer.score}đ)`
                    : 'Bản đồ toàn cảnh'}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => cyclePov(1)}
              disabled={aliveOpponents.length <= 1}
              aria-label="Xem đối thủ tiếp theo"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer disabled:opacity-35 shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSpectateOverview((v) => !v)}
              className={`ml-0.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold cursor-pointer whitespace-nowrap transition ${
                spectateOverview
                  ? 'bg-sky-500 text-white'
                  : 'bg-white/12 hover:bg-white/22 text-white/90'
              }`}
            >
              {spectateOverview ? 'Xem POV' : 'Toàn cảnh'}
            </button>
          </div>
        )}
      </div>

      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-[var(--text-muted)]">
            Vật phẩm mỗi 8–10s: 🛡 Khiên · 🍎 Táo Vàng Enchant · 🏹 Cung (phím F/E để bắn)!
          </p>
          <div className="flex items-center gap-2">
            {onShoot && (myBuffs?.arrows ?? 0) > 0 && (
              <button
                type="button"
                onClick={onShoot}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 text-xs font-extrabold shadow cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
                <span>Bắn ({myBuffs!.arrows})</span>
              </button>
            )}
            <button
              type="button"
              onPointerDown={() => {
                boostRef.current = true;
                setBoostingUi(true);
                sendInput(true);
              }}
              onPointerUp={() => {
                boostRef.current = false;
                setBoostingUi(false);
                sendInput(true);
              }}
              onPointerLeave={() => {
                if (boostRef.current) {
                  boostRef.current = false;
                  setBoostingUi(false);
                  sendInput(true);
                }
              }}
              onPointerCancel={() => {
                if (boostRef.current) {
                  boostRef.current = false;
                  setBoostingUi(false);
                  sendInput(true);
                }
              }}
              disabled={!me?.alive || status !== 'playing'}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-extrabold transition cursor-pointer ${
                boostingUi
                  ? 'bg-amber-400 text-slate-950 scale-95 shadow-inner'
                  : 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow'
              } disabled:opacity-45`}
            >
              <Zap className="w-4 h-4 fill-current" />
              BOOST
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
