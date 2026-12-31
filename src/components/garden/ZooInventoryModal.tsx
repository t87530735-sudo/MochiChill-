import React from 'react';
import {
  Camera,
  CloudRain,
  Film,
  Smartphone,
  Sun,
  Sunrise,
  Sunset,
  Wallet,
  X,
} from 'lucide-react';
import {
  ZOO_FOOD_ITEMS,
  type SaigonZooSave,
  type TimeOfDay,
  type WeatherMode,
} from '../../data/saigonZooData';
import {Backpack3DViewer} from './ZooDevice3D';

interface ZooInventoryModalProps {
  open: boolean;
  onClose: () => void;
  save: SaigonZooSave;
  availablePoints: number;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  filmGrade: boolean;
  onTimeChange: (t: TimeOfDay) => void;
  onToggleWeather: () => void;
  onToggleFilm: () => void;
  onOpenPhone: () => void;
  onOpenCamera: () => void;
  onUseItem: (id: string) => void;
}

export const ZooInventoryModal: React.FC<ZooInventoryModalProps> = ({
  open,
  onClose,
  save,
  availablePoints,
  timeOfDay,
  weather,
  filmGrade,
  onTimeChange,
  onToggleWeather,
  onToggleFilm,
  onOpenPhone,
  onOpenCamera,
  onUseItem,
}) => {
  if (!open) return null;

  const ownedItems = ZOO_FOOD_ITEMS.filter((it) => (save.inventory[it.id] ?? 0) > 0);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-sm">
      <div
        className="w-full max-w-lg max-h-[92%] overflow-y-auto rounded-[2rem] bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border-2 border-emerald-400/45 p-4 sm:p-5 text-white shadow-[0_28px_70px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.2)] space-y-3.5"
        style={{transform: 'perspective(1200px) rotateX(1.5deg)'}}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-emerald-300">🎒 Balo Du Khách 3D</h3>
            <p className="text-[11px] text-slate-400">Kéo xoay mô hình ba lô 360° · Chạm đồ để dùng</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng kho đồ"
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 border border-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live interactive 3D Explorer Backpack Viewport */}
        <div className="rounded-2xl bg-gradient-to-b from-emerald-950/60 via-slate-950/90 to-slate-950 border border-emerald-500/30 shadow-inner overflow-hidden relative">
          <Backpack3DViewer className="w-full h-36 sm:h-40" />
          <span className="pointer-events-none absolute bottom-2 right-2.5 text-[9px] font-bold text-emerald-200/80 bg-slate-950/65 rounded-md px-2 py-0.5 border border-emerald-500/25">
            ↻ Kéo xoay 3D
          </span>
        </div>

        {/* Core Gear: Điện thoại, Ví tiền, Camera AR */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPhone();
            }}
            className="rounded-2xl bg-gradient-to-br from-emerald-900/80 to-slate-900 border border-emerald-400/40 p-3 flex flex-col items-center gap-1.5 hover:scale-[1.02] transition cursor-pointer"
          >
            <Smartphone className="w-6 h-6 text-emerald-300" />
            <span className="text-[11px] font-black">Điện thoại</span>
            <span className="text-[9px] text-emerald-200">Map · ZooDex · Co-op</span>
          </button>

          <div className="rounded-2xl bg-gradient-to-br from-amber-900/65 to-slate-900 border border-amber-400/40 p-3 flex flex-col items-center gap-1.5 text-center">
            <Wallet className="w-6 h-6 text-amber-300" />
            <span className="text-[11px] font-black">Ví tiền</span>
            <span className="text-xs font-black text-amber-200 tabular-nums">{availablePoints}đ</span>
            <span className="text-[9px] text-slate-300 tabular-nums">🚶 {Math.round(save.onFootMeters)}m</span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCamera();
            }}
            className="rounded-2xl bg-gradient-to-br from-rose-900/75 to-slate-900 border border-rose-400/40 p-3 flex flex-col items-center gap-1.5 hover:scale-[1.02] transition cursor-pointer"
          >
            <Camera className="w-6 h-6 text-rose-300" />
            <span className="text-[11px] font-black">Máy ảnh RAW</span>
            <span className="text-[9px] text-rose-200">Chụp & Zoom Tele</span>
          </button>
        </div>

        {/* Owned consumables, drinks, feed, souvenirs */}
        <div className="space-y-2">
          <p className="text-[11px] font-black text-slate-300">
            Vật phẩm đang mang ({ownedItems.length} loại)
          </p>
          {ownedItems.length === 0 ? (
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 text-center text-xs text-slate-400">
              Balo chưa có đồ ăn/thức uống — Hãy lại gần 🥤 Quầy nước mía trong công viên để mua!
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {ownedItems.map((it) => {
                const cnt = save.inventory[it.id] ?? 0;
                const usable = it.kind === 'drink' || it.kind === 'snack' || it.kind === 'fan';
                return (
                  <div
                    key={it.id}
                    className="rounded-2xl bg-slate-950/85 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black truncate">
                        {it.emoji} {it.name}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        SL: <strong className="text-white">{cnt}</strong> · {it.effectLabel}
                      </p>
                    </div>
                    {usable && (
                      <button
                        type="button"
                        onClick={() => onUseItem(it.id)}
                        className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-2.5 py-1 text-[10px] font-black cursor-pointer shrink-0"
                      >
                        Dùng
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Time / Weather / RAW Film Settings tucked neatly inside Backpack */}
        <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-2.5 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex gap-1">
            {(
              [
                {id: 'morning', label: 'Sáng', icon: <Sunrise className="w-3 h-3 text-amber-400" />},
                {id: 'noon', label: 'Trưa', icon: <Sun className="w-3 h-3 text-yellow-400" />},
                {id: 'sunset', label: 'Chiều', icon: <Sunset className="w-3 h-3 text-orange-400" />},
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onTimeChange(t.id)}
                className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-bold cursor-pointer border ${
                  timeOfDay === t.id ? 'bg-white text-slate-950 border-white' : 'bg-slate-900 border-slate-700 text-slate-200'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={onToggleWeather}
              className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-bold cursor-pointer border ${
                weather === 'rain' ? 'bg-sky-400 text-slate-950 border-sky-200' : 'bg-slate-900 border-slate-700 text-slate-200'
              }`}
            >
              <CloudRain className="w-3 h-3" />
              {weather === 'rain' ? 'Mưa' : 'Nắng'}
            </button>
            <button
              type="button"
              onClick={onToggleFilm}
              className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-bold cursor-pointer border ${
                filmGrade ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-slate-900 border-slate-700 text-slate-200'
              }`}
            >
              <Film className="w-3 h-3" />
              RAW
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
