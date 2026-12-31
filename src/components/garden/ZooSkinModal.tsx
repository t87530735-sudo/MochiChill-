import React, {useState} from 'react';
import {Check, FolderOpen, User, X} from 'lucide-react';
import {
  ZOO_SKIN_LIBRARY,
  type ZooSkinAgeGroup,
  type ZooSkinGender,
  type ZooSkinSpec,
} from '../../data/zooSkins';
import type {Language} from '../../utils/i18n';

interface ZooSkinModalProps {
  open: boolean;
  onClose: () => void;
  playerName: string;
  selectedSkinId: string;
  language: Language;
  onSaveProfile: (name: string, skinId: string) => void;
}

export const ZooSkinModal: React.FC<ZooSkinModalProps> = ({
  open,
  onClose,
  playerName,
  selectedSkinId,
  language,
  onSaveProfile,
}) => {
  const isEn = language === 'en';
  const [draftName, setDraftName] = useState(playerName);
  const [draftSkin, setDraftSkin] = useState(selectedSkinId);
  const [ageFilter, setAgeFilter] = useState<'all' | ZooSkinAgeGroup>('all');
  const [genderFilter, setGenderFilter] = useState<'all' | ZooSkinGender>('all');

  if (!open) return null;

  const filtered: ZooSkinSpec[] = ZOO_SKIN_LIBRARY.filter((sk) => {
    if (ageFilter !== 'all' && sk.ageGroup !== ageFilter) return false;
    if (genderFilter !== 'all' && sk.gender !== genderFilter) return false;
    return true;
  });

  const handleApply = () => {
    const clean = draftName.trim().slice(0, 24) || (isEn ? 'Explorer' : 'Du khách');
    onSaveProfile(clean, draftSkin);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-slate-900 border border-emerald-400/35 text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-900/90 to-teal-900/90 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center">
              <FolderOpen className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-base font-black leading-tight">
                {isEn ? 'Skin Folder & Character Name' : 'Thư mục Skin & Tên nhân vật'}
              </h3>
              <p className="text-[11px] text-emerald-200/85">
                {isEn
                  ? `${ZOO_SKIN_LIBRARY.length} 3D skins · Student, Teen & Young Adult (Male & Female)`
                  : `${ZOO_SKIN_LIBRARY.length} skin 3D · Học sinh, Thiếu niên & Thanh niên (Nam & Nữ)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label={isEn ? 'Close' : 'Đóng'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Name editor */}
        <div className="px-5 py-3 border-b border-slate-800 bg-slate-950/60 flex flex-col sm:flex-row sm:items-center gap-2">
          <label className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5 shrink-0">
            <User className="w-4 h-4" />
            {isEn ? 'Character Name:' : 'Tên nhân vật:'}
          </label>
          <input
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            maxLength={24}
            placeholder={isEn ? 'Enter your display name...' : 'Nhập tên nhân vật hiển thị...'}
            className="flex-1 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-400 outline-none px-3 py-1.5 text-sm font-bold text-white"
          />
          <span className="text-[10px] text-slate-400 shrink-0">
            {draftName.length}/24 · {isEn ? 'Synced live' : 'Đồng bộ trực tuyến'}
          </span>
        </div>

        {/* Filters */}
        <div className="px-5 py-2.5 border-b border-slate-800 flex flex-wrap items-center gap-1.5 text-[11px]">
          {(['all', 'student', 'teen', 'youth'] as const).map((ag) => {
            const active = ageFilter === ag;
            const label =
              ag === 'all'
                ? isEn
                  ? 'All ages'
                  : 'Mọi độ tuổi'
                : ag === 'student'
                  ? isEn
                    ? 'Students'
                    : 'Học sinh'
                  : ag === 'teen'
                    ? isEn
                      ? 'Teens'
                      : 'Thiếu niên'
                    : isEn
                      ? 'Young Adults'
                      : 'Thanh niên';
            return (
              <button
                key={ag}
                type="button"
                onClick={() => setAgeFilter(ag)}
                className={`px-3 py-1 rounded-full font-bold cursor-pointer transition ${
                  active
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            );
          })}
          <div className="w-px h-4 bg-slate-700 mx-1" />
          {(['all', 'male', 'female'] as const).map((gd) => {
            const active = genderFilter === gd;
            const label =
              gd === 'all'
                ? isEn
                  ? 'All'
                  : 'Nam & Nữ'
                : gd === 'male'
                  ? isEn
                    ? '♂ Male'
                    : '♂ Nam'
                  : isEn
                    ? '♀ Female'
                    : '♀ Nữ';
            return (
              <button
                key={gd}
                type="button"
                onClick={() => setGenderFilter(gd)}
                className={`px-3 py-1 rounded-full font-bold cursor-pointer transition ${
                  active
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Skin grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {filtered.map((sk) => {
            const selected = draftSkin === sk.id;
            return (
              <button
                key={sk.id}
                type="button"
                onClick={() => setDraftSkin(sk.id)}
                className={`relative text-left p-2.5 rounded-2xl border transition cursor-pointer flex flex-col gap-1.5 ${
                  selected
                    ? 'bg-emerald-500/20 border-emerald-400 ring-2 ring-emerald-400/50'
                    : 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                }`}
              >
                {selected && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
                <div
                  className="w-full aspect-square rounded-xl flex flex-col items-center justify-center text-4xl shadow-inner border border-white/10"
                  style={{
                    background: `radial-gradient(circle at 30% 25%, ${sk.accentColor}66, #0f172a 85%)`,
                  }}
                >
                  <span>{sk.emoji}</span>
                  <span className="mt-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-black/50 text-white">
                    {isEn ? sk.ageLabelEn : sk.ageLabel} · {sk.gender === 'male' ? (isEn ? 'Male' : 'Nam') : isEn ? 'Female' : 'Nữ'}
                  </span>
                </div>
                <p className="text-xs font-black text-white leading-tight truncate">
                  {isEn ? sk.nameEn : sk.name}
                </p>
                <p className="text-[10px] text-slate-400 line-clamp-2 leading-snug">
                  {isEn ? sk.descriptionEn : sk.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            {isEn
              ? 'Other players in the park immediately see your name & 3D skin.'
              : 'Mọi người trong server sẽ thấy ngay tên & skin 3D mới của bạn.'}
          </span>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer shrink-0 shadow-lg"
          >
            {isEn ? 'Save & Equip 3D Skin' : 'Lưu & Áp dụng Skin 3D'}
          </button>
        </div>
      </div>
    </div>
  );
};
