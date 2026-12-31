import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, Clock, Crosshair, Crown, Eye, Shield, Sparkles} from 'lucide-react';
import type {ArenaMapId, PaperIoArenaState, RoomSlot} from '../../types/hub';
import {getShopEffectById} from '../../data/shopItems';
import {useGameStageView} from './GameFullscreenStage';

interface PaperIoBoardProps {
  state: PaperIoArenaState;
  mySlot: RoomSlot;
  status: 'waiting' | 'playing' | 'finished';
  showNames?: boolean;
  onSteer: (angle: number) => void;
  onShoot?: () => void;
}

const ARENA_PX = 624;

const PAPER_MAP_THEMES: Record<
  ArenaMapId,
  {bg: string; outer: string; grid: string; obFill: string; obStroke: string; label: string}
> = {
  classic: {
    bg: '#F4F7EF',
    outer: '#D9E5CC',
    grid: 'rgba(100, 116, 139, 0.2)',
    obFill: '#57534E',
    obStroke: '#292524',
    label: 'Cỏ Xanh',
  },
  volcano: {
    bg: '#2A1614',
    outer: '#1C0B0A',
    grid: 'rgba(249, 115, 22, 0.16)',
    obFill: '#7C2D12',
    obStroke: '#FB923C',
    label: 'Dung Nham',
  },
  ice: {
    bg: '#E8F4FC',
    outer: '#CBE3F5',
    grid: 'rgba(14, 165, 233, 0.18)',
    obFill: '#38BDF8',
    obStroke: '#0284C7',
    label: 'Băng Tuyết',
  },
  neon: {
    bg: '#0E1024',
    outer: '#070815',
    grid: 'rgba(168, 85, 247, 0.22)',
    obFill: '#3B0764',
    obStroke: '#C084FC',
    label: 'Neon Đêm',
  },
  sakura: {
    bg: '#FDF2F7',
    outer: '#F5DCE8',
    grid: 'rgba(236, 72, 153, 0.14)',
    obFill: '#9D174D',
    obStroke: '#F472B6',
    label: 'Anh Đào · Ít EXP',
  },
  swamp: {
    bg: '#1A2614',
    outer: '#0F180B',
    grid: 'rgba(163, 230, 53, 0.13)',
    obFill: '#3F6212',
    obStroke: '#A3E635',
    label: 'Đầm Lầy · Làm chậm',
  },
};

function decodeRleGrid(encoded: string, size: number): Uint8Array {
  const out = new Uint8Array(size * size);
  if (!encoded) return out;
  if (!encoded.includes(':')) {
    for (let i = 0; i < Math.min(out.length, encoded.length); i++) {
      out[i] = parseInt(encoded[i], 36) || 0;
    }
    return out;
  }
  let pos = 0;
  const parts = encoded.split(',');
  for (let i = 0; i < parts.length; i++) {
    const colon = parts[i].indexOf(':');
    if (colon === -1) continue;
    const val = parseInt(parts[i].slice(0, colon), 36) || 0;
    const run = parseInt(parts[i].slice(colon + 1), 10) || 0;
    if (run > 0) {
      out.fill(val, pos, Math.min(out.length, pos + run));
      pos += run;
    }
  }
  return out;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

export const PaperIoBoard: React.FC<PaperIoBoardProps> = ({
  state,
  mySlot,
  status,
  showNames = true,
  onSteer,
  onShoot,
}) => {
  const {isFullscreen, isCssRotated} = useGameStageView();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSendRef = useRef<number>(0);
  const angleRef = useRef<number>(state.players[mySlot]?.angle ?? 0);
  const keysRef = useRef<Record<string, boolean>>({});
  const pointerDownRef = useRef(false);
  const [spectateSlot, setSpectateSlot] = useState<number | null>(null);
  const [spectateOverview, setSpectateOverview] = useState(false);

  // 60 FPS Snapshot interpolation + dual offscreen caches (static arena + territory grid)
  const prevStateRef = useRef<PaperIoArenaState>(state);
  const currStateRef = useRef<PaperIoArenaState>(state);
  const snapAtRef = useRef<number>(performance.now());
  const bgCacheRef = useRef<HTMLCanvasElement | null>(null);
  const bgKeyRef = useRef<string>('');
  const terrCacheRef = useRef<HTMLCanvasElement | null>(null);
  const prevGridRef = useRef<string>('');
  const camRef = useRef<{x: number; y: number; zoom: number}>({
    x: ARENA_PX / 2,
    y: ARENA_PX / 2,
    zoom: 1,
  });

  const me = state.players[mySlot];
  const isSpectating = status === 'playing' && Boolean(me && !me.alive);
  const mapTheme = PAPER_MAP_THEMES[state.mapId ?? 'classic'] ?? PAPER_MAP_THEMES.classic;
  const myBuffs = me?.buffs;

  const ranked = useMemo(
    () =>
      [...state.activeSlots]
        .map((s) => state.players[s])
        .filter(Boolean)
        .sort((a, b) => Number(b.alive) - Number(a.alive) || b.pct - a.pct),
    [state.activeSlots, state.players],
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

  // Sync state snapshot + rebuild cached offscreen layers ONLY when changed
  useEffect(() => {
    prevStateRef.current = currStateRef.current;
    currStateRef.current = state;
    snapAtRef.current = performance.now();

    const G = state.gridSize;
    const cell = ARENA_PX / G;
    const theme = PAPER_MAP_THEMES[state.mapId ?? 'classic'] ?? PAPER_MAP_THEMES.classic;

    // 1. Static background + grid cache
    const bgKey = `${G}:${state.mapId ?? 'classic'}`;
    if (bgKeyRef.current !== bgKey) {
      let bg = bgCacheRef.current;
      if (!bg) {
        bg = document.createElement('canvas');
        bgCacheRef.current = bg;
      }
      bg.width = ARENA_PX;
      bg.height = ARENA_PX;
      const bctx = bg.getContext('2d', {alpha: false});
      if (bctx) {
        bctx.fillStyle = theme.bg;
        bctx.fillRect(0, 0, ARENA_PX, ARENA_PX);

        bctx.strokeStyle = theme.grid;
        bctx.lineWidth = 1;
        bctx.beginPath();
        for (let i = 0; i <= G; i += 2) {
          const p = i * cell;
          bctx.moveTo(p, 0);
          bctx.lineTo(p, ARENA_PX);
          bctx.moveTo(0, p);
          bctx.lineTo(ARENA_PX, p);
        }
        bctx.stroke();

        if (state.mapId === 'ice') {
          bctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
          bctx.lineWidth = 2;
          for (let i = -ARENA_PX; i < ARENA_PX * 2; i += 72) {
            bctx.beginPath();
            bctx.moveTo(i, 0);
            bctx.lineTo(i - 90, ARENA_PX);
            bctx.stroke();
          }
        }
      }
      bgKeyRef.current = bgKey;
    }

    // 2. Territory grid offscreen cache (blitted in 1 drawImage per 60 FPS frame)
    if (prevGridRef.current !== state.grid) {
      let tc = terrCacheRef.current;
      if (!tc) {
        tc = document.createElement('canvas');
        terrCacheRef.current = tc;
      }
      if (tc.width !== ARENA_PX || tc.height !== ARENA_PX) {
        tc.width = ARENA_PX;
        tc.height = ARENA_PX;
      }
      const tctx = tc.getContext('2d');
      if (tctx) {
        tctx.clearRect(0, 0, ARENA_PX, ARENA_PX);
        const gridArr = decodeRleGrid(state.grid, G);
        for (let y = 0; y < G; y++) {
          for (let x = 0; x < G; x++) {
            const ch = gridArr[y * G + x];
            if (ch <= 0) continue;
            const p = state.players[(ch - 1) as RoomSlot];
            if (!p) continue;
            const px = x * cell;
            const py = y * cell;
            const below = y < G - 1 ? gridArr[(y + 1) * G + x] : -1;
            if (below !== ch) {
              tctx.fillStyle = p.dark;
              tctx.fillRect(px, py + cell * 0.72, cell + 0.5, cell * 0.42);
            }
            tctx.fillStyle = p.light;
            tctx.fillRect(px, py, cell + 0.5, cell + 0.5);
          }
        }
      }
      prevGridRef.current = state.grid;
    }
  }, [state]);

  const cyclePov = (dir: 1 | -1) => {
    if (aliveOpponents.length === 0) return;
    setSpectateOverview(false);
    const idx = aliveOpponents.findIndex((p) => p.slot === spectateSlot);
    const nextIdx = idx === -1 ? 0 : (idx + dir + aliveOpponents.length) % aliveOpponents.length;
    setSpectateSlot(aliveOpponents[nextIdx].slot);
  };

  const sendAngle = (force = false) => {
    if (status !== 'playing') return;
    const now = performance.now();
    if (!force && now - lastSendRef.current < 34) return;
    lastSendRef.current = now;
    onSteer(angleRef.current);
  };

  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) =>
      el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      (el instanceof HTMLElement && el.isContentEditable);

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        if (status === 'playing' && k.startsWith('arrow')) e.preventDefault();
        keysRef.current[k] = true;
      }
      if ((k === ' ' || k === 'f' || k === 'e') && status === 'playing' && me?.alive) {
        if (k === ' ') e.preventDefault();
        if (onShoot && (me.buffs?.arrows ?? 0) > 0) {
          onShoot();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
      pointerDownRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown, {passive: false});
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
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
        sendAngle(false);
      }
    }, 36);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const steerFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const curMe = currStateRef.current.players[mySlot];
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
    const gx = nx * currStateRef.current.gridSize;
    const gy = ny * currStateRef.current.gridSize;
    const dx = gx - curMe.x;
    const dy = gy - curMe.y;
    if (dx * dx + dy * dy > 0.35) {
      angleRef.current = Math.atan2(dy, dx);
      sendAngle(false);
    }
  };

  // Continuous 60 FPS requestAnimationFrame loop with interpolated entities & offscreen blit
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

      const cur = currStateRef.current;
      const prev = prevStateRef.current;
      const {mySlot: slotId, activePovSlot, showNames: namesVisible, mapTheme: theme} = configRef.current;
      const G = cur.gridSize;
      const cell = ARENA_PX / G;
      const isDarkMap = cur.mapId === 'volcano' || cur.mapId === 'neon' || cur.mapId === 'swamp';
      const alpha = Math.max(0, Math.min(1.15, (nowMs - snapAtRef.current) / 34));

      const povCur = activePovSlot !== null ? cur.players[activePovSlot] : null;
      const povPrev = activePovSlot !== null ? prev.players[activePovSlot] : null;
      let targetX = ARENA_PX / 2;
      let targetY = ARENA_PX / 2;
      let targetZoom = 1;
      if (povCur && povCur.alive) {
        const ix = povPrev ? povPrev.x + (povCur.x - povPrev.x) * alpha : povCur.x;
        const iy = povPrev ? povPrev.y + (povCur.y - povPrev.y) * alpha : povCur.y;
        targetX = ix * cell;
        targetY = iy * cell;
        targetZoom = 1.9;
      }

      const camK = 1 - Math.exp(-12 * dt);
      camRef.current.x += (targetX - camRef.current.x) * camK;
      camRef.current.y += (targetY - camRef.current.y) * camK;
      camRef.current.zoom += (targetZoom - camRef.current.zoom) * camK;

      const zoom = camRef.current.zoom;
      const halfView = ARENA_PX / (2 * zoom);
      const camX = Math.max(halfView, Math.min(ARENA_PX - halfView, camRef.current.x));
      const camY = Math.max(halfView, Math.min(ARENA_PX - halfView, camRef.current.y));

      ctx.fillStyle = theme.outer;
      ctx.fillRect(0, 0, ARENA_PX, ARENA_PX);

      ctx.save();
      ctx.translate(ARENA_PX / 2, ARENA_PX / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-camX, -camY);

      if (bgCacheRef.current) {
        ctx.drawImage(bgCacheRef.current, 0, 0);
      }
      if (terrCacheRef.current) {
        ctx.drawImage(terrCacheRef.current, 0, 0);
      }

      // Environmental hazard zones
      for (const hz of cur.hazardZones ?? []) {
        const hx = hz.x * cell;
        const hy = hz.y * cell;
        const hr = hz.r * cell;
        const pulse = 1 + Math.sin(nowT * 3.1 + hz.x) * 0.04;
        ctx.save();
        const g = ctx.createRadialGradient(hx, hy, hr * 0.14, hx, hy, hr * pulse);
        if (hz.kind === 'lava') {
          g.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
          g.addColorStop(0.45, 'rgba(249, 115, 22, 0.62)');
          g.addColorStop(0.85, 'rgba(185, 28, 28, 0.42)');
          g.addColorStop(1, 'rgba(127, 29, 29, 0)');
        } else {
          g.addColorStop(0, 'rgba(163, 230, 53, 0.5)');
          g.addColorStop(0.55, 'rgba(77, 124, 15, 0.52)');
          g.addColorStop(1, 'rgba(54, 83, 20, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hx, hy, hr * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Obstacles
      for (const ob of cur.obstacles ?? []) {
        const ox = ob.x * cell;
        const oy = ob.y * cell;
        const or = ob.r * cell;
        ctx.fillStyle = 'rgba(0,0,0,0.24)';
        ctx.beginPath();
        ctx.arc(ox + 3, oy + 4, or, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.obFill;
        ctx.strokeStyle = theme.obStroke;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ox, oy, or, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Interpolated active trails + shop effects
      for (const s of cur.activeSlots) {
        const p = cur.players[s];
        if (!p || !p.alive || p.trail.length === 0) continue;
        const pp = prev.players[s];
        const ix = pp && pp.alive ? pp.x + (p.x - pp.x) * alpha : p.x;
        const iy = pp && pp.alive ? pp.y + (p.y - pp.y) * alpha : p.y;

        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = 0.86;
        ctx.lineWidth = cell * 0.92;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        p.trail.forEach(([tx, ty], idx) => {
          const px = (tx + 0.5) * cell;
          const py = (ty + 0.5) * cell;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.lineTo(ix * cell, iy * cell);
        ctx.stroke();

        const eff = getShopEffectById(p.effectId);
        if (eff) {
          ctx.globalAlpha = 0.95;
          for (let i = 0; i < p.trail.length; i += 2) {
            const [tx, ty] = p.trail[i];
            const px = (tx + 0.5) * cell + Math.sin(nowT * 4 + i) * 3;
            const py = (ty + 0.5) * cell + Math.cos(nowT * 4 + i) * 3;
            ctx.fillStyle = i % 4 === 0 ? eff.primary : eff.secondary;
            ctx.beginPath();
            ctx.arc(px, py, 2.7, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Power-ups on map
      for (const pw of cur.powerUps ?? []) {
        const px = pw.x * cell;
        const py = pw.y * cell;
        const pulse = 1 + Math.sin(nowT * 5 + pw.id) * 0.12;
        const glow =
          pw.kind === 'shield' ? '#38BDF8' : pw.kind === 'golden-apple' ? '#FACC15' : '#FB7185';
        const glyph = pw.kind === 'shield' ? '🛡' : pw.kind === 'golden-apple' ? '🍎' : '🏹';

        ctx.save();
        ctx.translate(px, py);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = pw.kind === 'golden-apple' ? '#FEF08A' : '#FFFFFF';
        ctx.strokeStyle = glow;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glyph, 0, 1);
        ctx.restore();
      }

      // Projectiles (interpolated)
      for (const pr of cur.projectiles ?? []) {
        const pPr = prev.projectiles?.find((x) => x.id === pr.id);
        const px = (pPr ? pPr.x + (pr.x - pPr.x) * alpha : pr.x) * cell;
        const py = (pPr ? pPr.y + (pr.y - pPr.y) * alpha : pr.y) * cell;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pr.angle);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(5, -4.5);
        ctx.lineTo(5, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Leader crown calculation
      let leaderSlot = -1;
      let maxPct = -1;
      for (const s of cur.activeSlots) {
        const p = cur.players[s];
        if (p && p.alive && p.pct > maxPct) {
          maxPct = p.pct;
          leaderSlot = s;
        }
      }

      const curMe = cur.players[slotId];
      const viewerCur = povCur && povCur.alive ? povCur : curMe?.alive ? curMe : null;
      const viewerPrev = viewerCur ? prev.players[viewerCur.slot] : null;
      const viewerPxX = viewerCur
        ? (viewerPrev ? viewerPrev.x + (viewerCur.x - viewerPrev.x) * alpha : viewerCur.x) * cell
        : ARENA_PX / 2;
      const viewerPxY = viewerCur
        ? (viewerPrev ? viewerPrev.y + (viewerCur.y - viewerPrev.y) * alpha : viewerCur.y) * cell
        : ARENA_PX / 2;

      // Paper cubes (interpolated) + buffs + effect aura
      for (const s of cur.activeSlots) {
        const p = cur.players[s];
        if (!p || !p.alive) continue;
        const pp = prev.players[s];
        const ix = pp && pp.alive ? pp.x + (p.x - pp.x) * alpha : p.x;
        const iy = pp && pp.alive ? pp.y + (p.y - pp.y) * alpha : p.y;
        const iang = pp && pp.alive ? lerpAngle(pp.angle, p.angle, alpha) : p.angle;
        const px = ix * cell;
        const py = iy * cell;
        const eff = getShopEffectById(p.effectId);

        if ((p.buffs?.goldenSec ?? 0) > 0) {
          ctx.save();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 3;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(px, py, 19 + Math.sin(nowT * 9) * 2, nowT * 2, nowT * 2 + Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if ((p.buffs?.shieldSec ?? 0) > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, py, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        if (eff && p.effectId === 'enchant-glint') {
          ctx.save();
          ctx.strokeStyle = Math.sin(nowT * 6) > 0 ? eff.primary : eff.secondary;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 15.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(iang);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
        ctx.beginPath();
        ctx.roundRect(-8, -6, 19, 19, 6);
        ctx.fill();

        ctx.fillStyle = p.dark;
        ctx.beginPath();
        ctx.roundRect(-9, -8, 18, 19, 5);
        ctx.fill();

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(-9, -11, 18, 18, 5);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.beginPath();
        ctx.roundRect(-7, -9, 14, 6, 3);
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(4, -5, 2.3, 0, Math.PI * 2);
        ctx.arc(4, 1.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(4.8, -5, 1.1, 0, Math.PI * 2);
        ctx.arc(4.8, 1.5, 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (s === leaderSlot && p.pct >= 4) {
          ctx.save();
          ctx.translate(px, py - 21);
          ctx.fillStyle = '#FACC15';
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-6, 4);
          ctx.lineTo(-7, -3);
          ctx.lineTo(-2.5, 0.5);
          ctx.lineTo(0, -5);
          ctx.lineTo(2.5, 0.5);
          ctx.lineTo(7, -3);
          ctx.lineTo(6, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        if ((p.buffs?.burnSec ?? 0) > 0) {
          ctx.save();
          for (let fl = 0; fl < 4; fl++) {
            const fx = px + Math.cos(nowT * 10 + fl * 1.6) * 14;
            const fy = py + Math.sin(nowT * 12 + fl * 1.6) * 14 - 3;
            ctx.fillStyle = fl % 2 === 0 ? '#F97316' : '#FDE047';
            ctx.beginPath();
            ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if ((p.buffs?.slowSec ?? 0) > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(163, 230, 53, 0.9)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(px, py, 16, nowT * 1.2, nowT * 1.2 + Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (namesVisible) {
          const vrPx = cur.visionRadius
            ? cur.visionRadius * cell * ((viewerCur?.buffs?.goldenSec ?? 0) > 0 ? 1.4 : 1)
            : Infinity;
          const canSee =
            s === slotId ||
            !viewerCur ||
            Math.hypot(px - viewerPxX, py - viewerPxY) <= vrPx + 14;

          if (canSee) {
            const isFocused = s === slotId || activePovSlot === s;
            const prefix =
              (p.buffs?.burnSec ?? 0) > 0
                ? '🔥 '
                : (p.buffs?.slowSec ?? 0) > 0
                  ? '☠ '
                  : '';
            const label = `${prefix}${p.nickname}`;
            ctx.save();
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const tw = ctx.measureText(label).width;
            const bx = px - tw / 2 - 5;
            const by = py + 15;
            ctx.fillStyle = isDarkMap
              ? isFocused
                ? 'rgba(15, 23, 42, 0.9)'
                : 'rgba(2, 6, 23, 0.72)'
              : isFocused
                ? 'rgba(15, 23, 42, 0.82)'
                : 'rgba(255, 255, 255, 0.84)';
            ctx.beginPath();
            ctx.roundRect(bx, by, tw + 10, 16, 8);
            ctx.fill();
            ctx.fillStyle = isDarkMap
              ? isFocused
                ? '#FEF08A'
                : '#F1F5F9'
              : isFocused
                ? '#FEF08A'
                : '#0F172A';
            ctx.fillText(label, px, by + 8.5);
            ctx.restore();
          }
        }
      }

      // Falling sakura petals
      if (cur.mapId === 'sakura') {
        ctx.save();
        for (let i = 0; i < 18; i++) {
          const sx = ((i * 117 + nowT * (16 + (i % 4) * 6)) % (ARENA_PX + 32)) - 16;
          const sy = ((i * 89 + nowT * (22 + (i % 5) * 4)) % (ARENA_PX + 32)) - 16;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(nowT * 1.3 + i);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 114, 182, 0.45)' : 'rgba(251, 207, 232, 0.72)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // Neon Night Vision circle
      if (cur.mapId === 'neon' && cur.visionRadius && viewerCur) {
        const r = cur.visionRadius * cell * ((viewerCur.buffs?.goldenSec ?? 0) > 0 ? 1.4 : 1);
        ctx.save();
        const fog = ctx.createRadialGradient(viewerPxX, viewerPxY, r * 0.4, viewerPxX, viewerPxY, r * 1.08);
        fog.addColorStop(0, 'rgba(3, 2, 12, 0)');
        fog.addColorStop(0.75, 'rgba(3, 2, 12, 0.76)');
        fog.addColorStop(1, 'rgba(3, 2, 12, 0.97)');
        ctx.fillStyle = fog;
        ctx.fillRect(0, 0, ARENA_PX, ARENA_PX);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.48)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(viewerPxX, viewerPxY, r * 0.95, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = isDarkMap ? 'rgba(255,255,255,0.28)' : 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, ARENA_PX - 4, ARENA_PX - 4);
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
          ? 'w-full h-full flex flex-col items-center justify-center min-h-0'
          : 'w-full max-w-2xl mx-auto space-y-3'
      }
    >
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-amber-300 px-3 py-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{state.remainingSec}s</span>
            </span>
            <span className="inline-flex items-center rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-2.5 py-1 text-[11px] text-[var(--text-primary)]">
              Map: {mapTheme.label}
            </span>
          </div>
          <span className="text-[11px] text-[var(--text-secondary)] truncate max-w-md">
            {state.lastEvent}
          </span>
        </div>
      )}

      <div
        className={
          isFullscreen
            ? 'relative flex-1 min-h-0 w-full flex items-center justify-center rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-[#101827] touch-none select-none'
            : 'relative w-full max-w-[540px] mx-auto aspect-square rounded-3xl overflow-hidden border-2 border-[var(--border-cartoon)] shadow-xl bg-[#F6F4EF] touch-none select-none'
        }
      >
        <canvas
          ref={canvasRef}
          width={ARENA_PX}
          height={ARENA_PX}
          className={
            isFullscreen
              ? 'max-w-full max-h-full aspect-square h-full w-auto block cursor-crosshair'
              : 'w-full h-full block cursor-crosshair'
          }
          onPointerDown={(e) => {
            pointerDownRef.current = true;
            steerFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerDownRef.current || e.buttons === 1 || e.pointerType === 'mouse') {
              steerFromPointer(e.clientX, e.clientY);
            }
          }}
          onPointerUp={() => {
            pointerDownRef.current = false;
          }}
          onPointerLeave={() => {
            pointerDownRef.current = false;
          }}
          onPointerCancel={() => {
            pointerDownRef.current = false;
          }}
        />

        {/* Active Buff HUD (top-left) */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {isFullscreen && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/78 backdrop-blur-sm border border-white/10 text-amber-300 px-3 py-1 text-xs font-extrabold tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{state.remainingSec}s · {mapTheme.label}</span>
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
          {state.mapId === 'ice' && (
            <div className="inline-flex items-center gap-1 rounded-full bg-sky-900/85 text-sky-100 px-2.5 py-0.5 text-[10px] font-bold shadow">
              <span>❄️ Mặt băng trượt</span>
            </div>
          )}
          {state.mapId === 'neon' && (
            <div className="inline-flex items-center gap-1 rounded-full bg-purple-950/90 text-purple-200 px-2.5 py-0.5 text-[10px] font-bold shadow">
              <span>🌑 Tầm nhìn hẹp</span>
            </div>
          )}
          {state.mapId === 'sakura' && (
            <div className="inline-flex items-center gap-1 rounded-full bg-pink-900/85 text-pink-100 px-2.5 py-0.5 text-[10px] font-bold shadow">
              <span>🌸 Ít EXP (×{state.xpMult ?? 0.65})</span>
            </div>
          )}
        </div>

        {/* Shoot Arrow button when holding Bow arrows */}
        {!isSpectating && status === 'playing' && onShoot && (myBuffs?.arrows ?? 0) > 0 && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onShoot();
            }}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white px-4 py-2.5 text-xs font-extrabold shadow-lg cursor-pointer hover:scale-105 transition"
          >
            <Crosshair className="w-4 h-4" />
            <span>Bắn ({myBuffs!.arrows})</span>
          </button>
        )}

        <div
          className={`absolute top-2.5 right-2.5 rounded-2xl bg-slate-900/78 backdrop-blur-sm text-white px-3 py-2 text-[11px] space-y-0.5 min-w-[142px] ${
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
                } ${isPicked ? 'bg-sky-500/35 ring-1 ring-sky-300/70' : ''} ${
                  !p.alive ? 'opacity-45 line-through' : p.slot === mySlot ? 'font-extrabold text-rose-200' : ''
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {idx === 0 && <Crown className="w-3 h-3 text-amber-300 shrink-0" />}
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{backgroundColor: p.color}} />
                  <span className="truncate">{p.nickname}</span>
                </span>
                <span className="tabular-nums">{p.pct.toFixed(1)}%</span>
              </div>
            );
          })}
          {ranked.length > 6 && !ranked.slice(0, 6).some((p) => p.slot === mySlot) && me && (
            <div className="border-t border-white/15 mt-1 pt-1 flex items-center justify-between gap-2 font-extrabold text-rose-200">
              <span className="truncate">#{ranked.findIndex((p) => p.slot === mySlot) + 1} {me.nickname}</span>
              <span className="tabular-nums">{me.pct.toFixed(1)}%</span>
            </div>
          )}
        </div>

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
                    ? `${activePovPlayer.nickname} (${activePovPlayer.pct.toFixed(1)}%)`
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
        <p className="text-[11px] text-[var(--text-muted)] text-center">
          Vật phẩm xuất hiện mỗi 8–10s: 🛡 Khiên · 🍎 Táo Vàng Enchant · 🏹 Cung thần (nhấn Space/F để bắn)!
        </p>
      )}
    </div>
  );
};
