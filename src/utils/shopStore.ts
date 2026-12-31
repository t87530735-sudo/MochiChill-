import {SHOP_EFFECTS, SHOP_SKINS} from '../data/shopItems';

const WALLET_KEY = 'mochichill_shop_wallet_v1';
const STARTER_COINS = 600;

export interface ShopWallet {
  coins: number;
  ownedSkins: string[];
  equippedSkin: string;
  ownedEffects: string[];
  equippedEffect: string;
}

const DEFAULT_WALLET: ShopWallet = {
  coins: STARTER_COINS,
  ownedSkins: ['default'],
  equippedSkin: 'default',
  ownedEffects: ['none'],
  equippedEffect: 'none',
};

type Listener = (w: ShopWallet) => void;
const listeners = new Set<Listener>();

function normalizeWallet(raw: Partial<ShopWallet> | null): ShopWallet {
  const ownedSkins = Array.isArray(raw?.ownedSkins)
    ? Array.from(new Set(['default', ...raw.ownedSkins.filter((s) => typeof s === 'string')]))
    : ['default'];
  const ownedEffects = Array.isArray(raw?.ownedEffects)
    ? Array.from(new Set(['none', ...raw.ownedEffects.filter((s) => typeof s === 'string')]))
    : ['none'];
  const equippedSkin =
    typeof raw?.equippedSkin === 'string' && ownedSkins.includes(raw.equippedSkin)
      ? raw.equippedSkin
      : 'default';
  const equippedEffect =
    typeof raw?.equippedEffect === 'string' && ownedEffects.includes(raw.equippedEffect)
      ? raw.equippedEffect
      : 'none';
  const coins =
    typeof raw?.coins === 'number' && Number.isFinite(raw.coins) && raw.coins >= 0
      ? Math.floor(raw.coins)
      : STARTER_COINS;

  return {coins, ownedSkins, equippedSkin, ownedEffects, equippedEffect};
}

export function getShopWallet(): ShopWallet {
  try {
    const raw = localStorage.getItem(WALLET_KEY);
    if (!raw) return {...DEFAULT_WALLET, ownedSkins: ['default'], ownedEffects: ['none']};
    return normalizeWallet(JSON.parse(raw) as Partial<ShopWallet>);
  } catch {
    return {...DEFAULT_WALLET, ownedSkins: ['default'], ownedEffects: ['none']};
  }
}

function saveWallet(w: ShopWallet): void {
  try {
    localStorage.setItem(WALLET_KEY, JSON.stringify(w));
  } catch {
    // ignore storage errors
  }
  listeners.forEach((cb) => cb(w));
}

export function subscribeShopWallet(cb: Listener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function addShopCoins(amount: number): ShopWallet {
  const w = getShopWallet();
  const next = {...w, coins: Math.max(0, w.coins + Math.round(amount))};
  saveWallet(next);
  return next;
}

export function buyShopItem(
  kind: 'skin' | 'effect',
  id: string,
): {ok: boolean; error?: string; wallet: ShopWallet} {
  const w = getShopWallet();
  if (kind === 'skin') {
    const item = SHOP_SKINS.find((s) => s.id === id);
    if (!item) return {ok: false, error: 'Skin không tồn tại.', wallet: w};
    if (w.ownedSkins.includes(id)) {
      const next = {...w, equippedSkin: id};
      saveWallet(next);
      return {ok: true, wallet: next};
    }
    if (w.coins < item.price) {
      return {ok: false, error: `Chưa đủ xu (cần ${item.price} xu).`, wallet: w};
    }
    const next: ShopWallet = {
      ...w,
      coins: w.coins - item.price,
      ownedSkins: [...w.ownedSkins, id],
      equippedSkin: id,
    };
    saveWallet(next);
    return {ok: true, wallet: next};
  } else {
    const item = SHOP_EFFECTS.find((e) => e.id === id);
    if (!item) return {ok: false, error: 'Hiệu ứng không tồn tại.', wallet: w};
    if (w.ownedEffects.includes(id)) {
      const next = {...w, equippedEffect: id};
      saveWallet(next);
      return {ok: true, wallet: next};
    }
    if (w.coins < item.price) {
      return {ok: false, error: `Chưa đủ xu (cần ${item.price} xu).`, wallet: w};
    }
    const next: ShopWallet = {
      ...w,
      coins: w.coins - item.price,
      ownedEffects: [...w.ownedEffects, id],
      equippedEffect: id,
    };
    saveWallet(next);
    return {ok: true, wallet: next};
  }
}

export function equipShopItem(kind: 'skin' | 'effect', id: string): ShopWallet {
  const w = getShopWallet();
  if (kind === 'skin' && w.ownedSkins.includes(id)) {
    const next = {...w, equippedSkin: id};
    saveWallet(next);
    return next;
  }
  if (kind === 'effect' && w.ownedEffects.includes(id)) {
    const next = {...w, equippedEffect: id};
    saveWallet(next);
    return next;
  }
  return w;
}
