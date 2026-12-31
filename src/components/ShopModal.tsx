import React, {useEffect, useRef, useState} from 'react';
import {Check, Coins, ShoppingBag, Sparkles, X} from 'lucide-react';
import {SHOP_EFFECTS, SHOP_SKINS, getShopEffectById, getShopSkinById} from '../data/shopItems';
import {
  buyShopItem,
  equipShopItem,
  getShopWallet,
  subscribeShopWallet,
  type ShopWallet,
} from '../utils/shopStore';
import {soundEngine} from '../utils/soundEngine';

interface ShopModalProps {
  open: boolean;
  onClose: () => void;
}

const ShopLivePreview: React.FC<{skinId: string; effectId: string}> = ({skinId, effectId}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const skin = getShopSkinById(skinId) ?? SHOP_SKINS[0];
    const eff = getShopEffectById(effectId);

    let raf = 0;
    const draw = (ms: number) => {
      const t = ms / 1000;
      const W = canvas.width;
      const H = canvas.height;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, W, H);

      // Subtle grid
      ctx.strokeStyle = 'rgba(148,163,184,0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y <= H; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Draw animated snake + trail effect in the middle
      const segCount = 14;
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < segCount; i++) {
        const x = W * 0.62 - i * 11;
        const y = H * 0.5 + Math.sin(t * 3.5 - i * 0.45) * 16;
        pts.push([x, y]);
      }

      if (eff) {
        for (let i = 1; i < segCount; i++) {
          const [px, py] = pts[i];
          ctx.fillStyle = i % 2 === 0 ? eff.primary : eff.secondary;
          ctx.globalAlpha = 0.85 * (1 - i / segCount);
          const ox = Math.sin(t * 6 + i * 1.4) * 9;
          const oy = Math.cos(t * 5 + i * 1.4) * 9;
          ctx.beginPath();
          ctx.arc(px + ox, py + oy, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      for (let i = pts.length - 1; i >= 0; i--) {
        const [sx, sy] = pts[i];
        const r = 7 + (1 - i / pts.length) * 6;
        ctx.fillStyle = i % 2 === 0 ? skin.color : skin.accent;
        if (i === 0) {
          ctx.shadowColor = skin.color;
          ctx.shadowBlur = 16;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Head eyes
      const [hx, hy] = pts[0];
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(hx + 4, hy - 4, 3, 0, Math.PI * 2);
      ctx.arc(hx + 4, hy + 4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(hx + 5.2, hy - 4, 1.4, 0, Math.PI * 2);
      ctx.arc(hx + 5.2, hy + 4, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Enchant ring preview on right side for Paper.io cube
      const cx = W * 0.82;
      const cy = H * 0.5 + Math.cos(t * 2.5) * 6;
      if (eff && eff.id === 'enchant-glint') {
        ctx.strokeStyle = Math.sin(t * 6) > 0 ? eff.primary : eff.secondary;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = skin.dark;
      ctx.beginPath();
      ctx.roundRect(cx - 14, cy - 11, 28, 28, 7);
      ctx.fill();
      ctx.fillStyle = skin.color;
      ctx.beginPath();
      ctx.roundRect(cx - 14, cy - 15, 28, 28, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.roundRect(cx - 10, cy - 12, 20, 8, 4);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Rắn Arena', W * 0.35, H - 10);
      ctx.fillText('Paper.io', cx, H - 10);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [skinId, effectId]);

  return (
    <canvas
      ref={canvasRef}
      width={420}
      height={118}
      className="w-full h-[118px] rounded-2xl border border-[var(--border-cartoon)] bg-slate-950 block"
    />
  );
};

export const ShopModal: React.FC<ShopModalProps> = ({open, onClose}) => {
  const [wallet, setWallet] = useState<ShopWallet>(getShopWallet);
  const [tab, setTab] = useState<'skins' | 'effects'>('skins');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => subscribeShopWallet(setWallet), []);

  if (!open) return null;

  const handleAction = (kind: 'skin' | 'effect', id: string, owned: boolean) => {
    if (owned) {
      soundEngine.playUiTap(1.1);
      equipShopItem(kind, id);
      setNotice('Đã trang bị thành công! Vào Snake Arena hoặc Paper.io để khoe ngay.');
    } else {
      const res = buyShopItem(kind, id);
      if (res.ok) {
        soundEngine.playCelebrate();
        setNotice('Mua & trang bị thành công!');
      } else {
        soundEngine.playUiTap(0.6);
        setNotice(res.error || 'Chưa đủ xu để mua.');
      }
    }
    window.setTimeout(() => setNotice(null), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shop Skin và Effect"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[var(--bg-surface)] border-2 border-[var(--border-cartoon)] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-cartoon)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-rose-500 text-white flex items-center justify-center shadow">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold font-display text-[var(--text-primary)]">
                Shop Skin &amp; Effect
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Áp dụng trực tiếp cho Snake Arena &amp; Paper.io 2 (mọi người đều nhìn thấy!)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 px-3 py-1 text-xs font-extrabold text-amber-800 dark:text-amber-300 tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              <span>{wallet.coins} Xu</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng shop"
              className="w-9 h-9 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          <ShopLivePreview skinId={wallet.equippedSkin} effectId={wallet.equippedEffect} />

          {notice && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 px-4 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {notice}
            </div>
          )}

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)]">
            <button
              type="button"
              onClick={() => setTab('skins')}
              className={`rounded-xl py-2 text-xs font-extrabold cursor-pointer transition ${
                tab === 'skins'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Skin nhân vật ({SHOP_SKINS.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('effects')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold cursor-pointer transition ${
                tab === 'effects'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Hiệu ứng ({SHOP_EFFECTS.length})</span>
            </button>
          </div>

          {/* Items grid */}
          {tab === 'skins' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SHOP_SKINS.map((skin) => {
                const owned = wallet.ownedSkins.includes(skin.id);
                const equipped = wallet.equippedSkin === skin.id;
                return (
                  <div
                    key={skin.id}
                    className={`rounded-2xl p-3.5 border-2 flex items-center justify-between gap-3 transition ${
                      equipped
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-11 h-11 rounded-2xl shrink-0 border-2 border-white/60 shadow-md"
                        style={{
                          background: `linear-gradient(135deg, ${skin.light} 0%, ${skin.color} 55%, ${skin.dark} 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                          {skin.name}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)] line-clamp-2">
                          {skin.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => handleAction('skin', skin.id, owned)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap ${
                        equipped
                          ? 'bg-emerald-500 text-white cursor-default'
                          : owned
                            ? 'bg-[var(--bg-surface)] border border-[var(--border-cartoon)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                            : 'cartoon-btn-primary'
                      }`}
                    >
                      {equipped ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Đang dùng
                        </span>
                      ) : owned ? (
                        'Trang bị'
                      ) : (
                        `${skin.price} Xu`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SHOP_EFFECTS.map((eff) => {
                const owned = wallet.ownedEffects.includes(eff.id);
                const equipped = wallet.equippedEffect === eff.id;
                return (
                  <div
                    key={eff.id}
                    className={`rounded-2xl p-3.5 border-2 flex items-center justify-between gap-3 transition ${
                      equipped
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-cartoon)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-11 h-11 rounded-2xl shrink-0 border-2 border-white/60 shadow-md flex items-center justify-center text-white"
                        style={{
                          background: `radial-gradient(circle, ${eff.secondary} 0%, ${eff.primary} 65%, #0F172A 100%)`,
                        }}
                      >
                        <Sparkles className="w-4 h-4 drop-shadow" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                          {eff.name}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)] line-clamp-2">
                          {eff.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => handleAction('effect', eff.id, owned)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap ${
                        equipped
                          ? 'bg-emerald-500 text-white cursor-default'
                          : owned
                            ? 'bg-[var(--bg-surface)] border border-[var(--border-cartoon)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                            : 'cartoon-btn-primary'
                      }`}
                    >
                      {equipped ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Đang dùng
                        </span>
                      ) : owned ? (
                        'Trang bị'
                      ) : (
                        `${eff.price} Xu`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-[11px] text-center text-[var(--text-muted)] pt-1">
            Mẹo kiếm Xu: Thắng mỗi trận Multiplayer nhận <strong>+80 Xu</strong>, hoàn thành ván nhận <strong>+25 Xu</strong>!
          </p>
        </div>
      </div>
    </div>
  );
};
