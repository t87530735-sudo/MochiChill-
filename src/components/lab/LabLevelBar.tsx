import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Infinity as InfinityIcon,
  Lock,
  ShieldCheck,
  Star,
  Target,
  Wrench,
  X,
} from 'lucide-react';
import type {LabSubjectId} from '../../data/labLevels';
import {getEquipmentForLevel, LAB_FACILITIES} from '../../data/labEquipment';
import {CATEGORY_META, PERIODIC_ELEMENTS, type ChemicalElement} from '../../data/periodicTableData';
import {soundEngine} from '../../utils/soundEngine';
import {pickRoomTheme} from './LabRoomBackdrop';

interface BaseLevelItem {
  id: string;
  grade: number;
  level: number;
  title: string;
  goalChips: string[];
}

interface LabLevelBarProps {
  subject: LabSubjectId;
  levels: BaseLevelItem[];
  activeId: string;
  doneIds: string[];
  accent: string;
  onSelect: (id: string) => void;
  onRandomRoom?: (seed: number) => void;
}

const GUIDE_ITEMS: Record<LabSubjectId, Array<{badge: string; desc: string}>> = {
  chemistry: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12), mỗi lớp gồm 2–3 nhiệm vụ 3D.'},
    {badge: 'L1 / L2 / L3', desc: 'Chuyển nhanh giữa các level thực hành — thiết bị 3D tự động hiện đúng theo từng level.'},
    {badge: 'H₂O · Na · HCl', desc: 'Chạm từng nút hóa chất ở thanh dưới để rót vào cốc thủy tinh 3D.'},
    {badge: '🔥 ON / OFF', desc: 'Bật hoặc tắt đèn cồn Bunsen để đun nóng dung dịch (theo dõi °C ở góc trái).'},
    {badge: '✨ ON / OFF', desc: 'Bật đũa thủy tinh khuấy đều để hòa tan nhanh và kích hoạt phản ứng.'},
    {badge: 'Bảng tuần hoàn', desc: 'Khi đến level Bảng tuần hoàn, chạm nút thiết bị để tra cứu 118 nguyên tố IUPAC.'},
    {badge: 'Kéo & Chụm', desc: 'Kéo để xoay phòng Lab 3D 360°, cuộn chuột / chụm 2 ngón để phóng to.'},
  ],
  biology: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12), mỗi lớp gồm 2–3 nhiệm vụ giải phẫu 3D.'},
    {badge: 'L1 / L2 / L3', desc: 'Mỗi level mở đúng trang thiết bị 3D tương ứng trong phòng Sinh học.'},
    {badge: '🩻 ON / OFF', desc: 'Hiện hoặc ẩn khung lồng ngực xương sườn để soi sâu Tim, Phổi, Gan, Thận.'},
    {badge: 'Chạm mô hình 3D', desc: 'Chạm trực tiếp vào cơ quan phát sáng trên cơ thể 3D (hoặc nút biểu tượng ở thanh dưới).'},
    {badge: 'Góc phải trên', desc: 'Thứ tự các cơ quan cần chạm; 🩻✕ nghĩa là phải ẩn lồng ngực trước, 🩻✓ là giữ hiện.'},
    {badge: 'Kéo & Chụm', desc: 'Kéo để xoay mô hình cơ thể 360°, cuộn chuột / chụm 2 ngón để phóng to soi chi tiết.'},
  ],
  circuit: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12), mỗi lớp gồm 2–3 nhiệm vụ mạch điện 3D.'},
    {badge: 'L1 / L2 / L3', desc: 'Trang thiết bị 3D tự động hiện đúng theo từng level thực hành.'},
    {badge: '⏻ ON / OFF', desc: 'Đóng hoặc mở công tắc để cấp dòng điện (đèn LED & hạt electron chạy quanh mạch).'},
    {badge: '🌀 ON / OFF', desc: 'Gắn hoặc tháo tải quạt động cơ DC (quạt tăng điện trở thêm 120Ω).'},
    {badge: '5V / 9V / 12V', desc: 'Thay đổi hiệu điện thế nguồn pin (U).'},
    {badge: '100–1000Ω', desc: 'Chọn điện trở (R) bảo vệ đèn LED — dòng >28 mA sẽ cảnh báo quá tải (⚡).'},
  ],
  math: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12) với các nhiệm vụ hình học không gian 3D.'},
    {badge: 'Cube – Torus', desc: 'Chuyển đổi nhanh giữa 6 khối hình học 3D (Lập phương, Cầu, Trụ, Nón, Chóp, Xuyến).'},
    {badge: '1.5 – 3', desc: 'Thay đổi kích thước cạnh/bán kính để quan sát thể tích (V) thay đổi tức thì.'},
    {badge: 'Solid / Wire', desc: 'Bật/tắt chế độ khung dây để soi rõ đỉnh, cạnh và mặt phẳng bên trong.'},
    {badge: 'Kéo & Chụm', desc: 'Xoay hệ trục tọa độ 3D 360° hoặc phóng to để quan sát trực quan.'},
  ],
  physics: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12) với các bài thực hành ném xiên & trọng lực.'},
    {badge: '🌍 / 🔴 / 🌙 / 0G', desc: 'Đổi gia tốc trọng trường (Trái Đất 9.8, Sao Hỏa 3.7, Mặt Trăng 1.6, Không trọng lực).'},
    {badge: '30° – 75°', desc: 'Chỉnh góc phóng của nòng pháo 3D và xem quỹ đạo parabol chấm xanh dự báo.'},
    {badge: 'v = 8..16', desc: 'Tăng/giảm vận tốc ban đầu để đạt tầm xa (R) hoặc độ cao cực đại (H) mục tiêu.'},
    {badge: '▶ Launch', desc: 'Bắn quả cầu 3D bay theo đúng phương trình động học để hoàn thành level.'},
  ],
  astronomy: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12) về Hệ Mặt Trời & khí hậu Trái Đất.'},
    {badge: 'Sun – Saturn', desc: 'Chạm trực tiếp vào hành tinh đang quay 3D (hoặc chọn nút ở thanh dưới).'},
    {badge: 'Thanh CO₂', desc: 'Điều chỉnh nồng độ CO₂ (ppm) để xem bầu khí quyển Trái Đất nóng lên/xanh lại.'},
    {badge: '0x – 3x', desc: 'Dừng hoặc tăng tốc chuyển động quỹ đạo quanh Mặt Trời.'},
  ],
  music: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12) với giai điệu, hợp âm và hòa sắc 3D.'},
    {badge: 'C4 – C5', desc: 'Chạm các phím màu để phát âm thanh tổng hợp thật và làm nảy thanh sóng 3D.'},
    {badge: '▮ Bars / ◆ Prism', desc: 'Chuyển chế độ thanh sóng hoặc hiện lăng kính màu xoay theo cao độ nốt.'},
    {badge: 'Góc phải trên', desc: 'Chuỗi nốt nhạc cần bấm đúng thứ tự để hoàn thành level.'},
  ],
  art: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12) với 3–4 xưởng thực hành Mỹ thuật 3D khác nhau.'},
    {badge: 'Xưởng Giá Vẽ', desc: 'Chạm trực tiếp từng ô trên giá vẽ 3D hoặc bấm "+ Tô ô tiếp" để sáng tác.'},
    {badge: 'Xưởng Gốm', desc: 'Điều chỉnh độ cao (H1–H3), độ rộng (W1–W3) và màu men bình gốm xoay 3D.'},
    {badge: 'Quang Sắc RGB', desc: 'Phối cường độ 3 đèn R / G / B (0, 128, 255) để tạo đúng màu mục tiêu.'},
    {badge: 'Triển Lãm', desc: 'Đổi chất liệu bệ tượng (Gỗ, Đá trắng, Đá đen) và góc đèn rọi (30°–90°).'},
  ],
  cs: [
    {badge: '1 – 12', desc: 'Chọn lớp học (Lớp 1 đến Lớp 12) với bài toán lập trình đường đi robot 3D.'},
    {badge: '↑ / ↺ / ↻', desc: 'Thêm lệnh Tiến 1 ô, Rẽ trái 90°, Rẽ phải 90° vào hàng đợi chương trình.'},
    {badge: '🗑 Xóa', desc: 'Xóa hàng đợi lệnh và đưa robot về điểm xuất phát.'},
    {badge: '▶ Run', desc: 'Chạy chương trình để robot tự di chuyển tránh chướng ngại vật tới tinh thể xanh.'},
  ],
};

export const LabLevelBar: React.FC<LabLevelBarProps> = ({
  subject,
  levels,
  activeId,
  doneIds,
  accent,
  onSelect,
  onRandomRoom,
}) => {
  const [guideOpen, setGuideOpen] = useState(false);
  const [equipOpen, setEquipOpen] = useState(false);
  const [periodicOpen, setPeriodicOpen] = useState(false);
  const [selectedEl, setSelectedEl] = useState<ChemicalElement>(PERIODIC_ELEMENTS[0]);
  const [roomSeed, setRoomSeed] = useState(0);

  const activeIdx = Math.max(0, levels.findIndex((l) => l.id === activeId));
  const current = levels[activeIdx] ?? levels[0];
  const doneSet = new Set(doneIds);
  const gradeLevels = levels.filter((l) => l.grade === current.grade);
  const roomTheme = pickRoomTheme(current.id, activeIdx, roomSeed);
  const facility = LAB_FACILITIES[subject];
  const activeEquip = getEquipmentForLevel(subject, current.grade, current.level);
  const isPeriodicLevel = subject === 'chemistry' && activeEquip.id === 'periodic-table';

  // Strictly lock 3D equipment display to the current Grade/Level equipment station
  useEffect(() => {
    const dispatchFocus = () => {
      window.dispatchEvent(
        new CustomEvent('mochichill:lab-equip-focus', {
          detail: {subject, equipmentId: activeEquip.id},
        }),
      );
    };
    dispatchFocus();
    const timer = window.setTimeout(dispatchFocus, 180);
    return () => window.clearTimeout(timer);
  }, [subject, current.id, activeEquip.id]);

  // Also re-emit after room seed regenerates the backdrop rig
  const handleNewRoom = () => {
    soundEngine.playUiTap(1.14);
    const next = roomSeed + 1;
    setRoomSeed(next);
    onRandomRoom?.(next);
    window.dispatchEvent(
      new CustomEvent('mochichill:lab-room-seed', {
        detail: {subject, levelId: current.id, seed: next},
      }),
    );
    window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('mochichill:lab-equip-focus', {
          detail: {subject, equipmentId: activeEquip.id},
        }),
      );
    }, 60);
  };

  const pickGrade = (grade: number) => {
    soundEngine.playUiTap(1.06);
    const first = levels.find((l) => l.grade === grade);
    if (first) onSelect(first.id);
  };

  const canPortal = typeof document !== 'undefined';

  return (
    <>
      <div className="rounded-2xl bg-slate-950 border border-white/12 p-2.5 space-y-2 shadow-xl">
        {/* Row 1: Grade 1–12 numeric strip + Active equipment info + Guide + total stars */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 overflow-x-auto flex-1 pb-0.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => {
              const gItems = levels.filter((l) => l.grade === g);
              const gDoneCount = gItems.filter((l) => doneSet.has(l.id)).length;
              const allDone = gItems.length > 0 && gDoneCount === gItems.length;
              const isActive = current.grade === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => pickGrade(g)}
                  className={`relative shrink-0 min-w-[34px] h-8 rounded-lg text-xs font-black tabular-nums border cursor-pointer transition ${
                    isActive
                      ? 'text-slate-950 border-white/40 shadow'
                      : allDone
                        ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                        : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                  style={isActive ? {backgroundColor: accent} : undefined}
                >
                  {g}
                  {allDone && !isActive && (
                    <Check className="w-2.5 h-2.5 absolute top-0.5 right-0.5 text-emerald-400" />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.06);
              setEquipOpen(true);
            }}
            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/20 px-2.5 h-8 text-xs font-extrabold text-white cursor-pointer transition"
            title="Xem thông tin thiết bị 3D của level hiện tại"
          >
            <Wrench className="w-3.5 h-3.5" style={{color: accent}} />
            <span className="hidden sm:inline">Thiết bị</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(1.08);
              setGuideOpen(true);
            }}
            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/20 px-2.5 h-8 text-xs font-extrabold text-white cursor-pointer transition"
          >
            <HelpCircle className="w-3.5 h-3.5" style={{color: accent}} />
            <span className="hidden sm:inline">Hướng dẫn</span>
          </button>

          <div className="shrink-0 flex items-center gap-1 rounded-lg bg-slate-900 border border-white/12 px-2 h-8 text-xs font-black tabular-nums text-amber-300">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>
              {doneIds.length}/{levels.length}
            </span>
          </div>
        </div>

        {/* Row 2: Active Grade L1/L2/L3 + Mission Name + Locked Active 3D Equipment Badge + Prev/Next */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span
              className="rounded-lg px-2 py-1 text-[11px] font-black tabular-nums text-slate-950 shrink-0"
              style={{backgroundColor: accent}}
            >
              Lớp {current.grade}
            </span>
            {gradeLevels.map((lv) => {
              const isSel = lv.id === current.id;
              const isDone = doneSet.has(lv.id);
              return (
                <button
                  key={lv.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap(1.1);
                    onSelect(lv.id);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black tabular-nums border cursor-pointer transition shrink-0 ${
                    isSel
                      ? 'bg-white text-slate-950 border-white'
                      : isDone
                        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/50'
                        : 'bg-slate-900 text-slate-300 border-white/12 hover:border-white/30'
                  }`}
                >
                  <span>L{lv.level}</span>
                  {isDone && <Check className="w-3 h-3" />}
                </button>
              );
            })}

            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/90 border border-white/12 px-2.5 py-1 text-xs font-extrabold text-white min-w-0">
              <Target className="w-3.5 h-3.5 shrink-0" style={{color: accent}} />
              <span className="truncate">{current.title}</span>
            </div>

            {isPeriodicLevel ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.12);
                  setPeriodicOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/65 px-2 py-1 text-[11px] font-black text-amber-200 cursor-pointer shrink-0 transition"
                title="Mở bảng tuần hoàn hóa học 118 nguyên tố của level này"
              >
                <span>{activeEquip.icon}</span>
                <span>{activeEquip.short}</span>
                <span className="hidden sm:inline text-amber-300">· Tra cứu</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap(1.06);
                  setEquipOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-950/45 border border-amber-400/45 px-2 py-1 text-[11px] font-black text-amber-200 shrink-0 cursor-pointer"
                title={`Thiết bị 3D hiện tại: ${activeEquip.name}`}
              >
                <span>{activeEquip.icon}</span>
                <span>{activeEquip.short}</span>
              </button>
            )}

            <span
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-black border shrink-0"
              style={{
                backgroundColor: `${roomTheme.accent}22`,
                borderColor: `${roomTheme.accent}66`,
                color: roomTheme.keyColor,
              }}
              title={roomTheme.label}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{backgroundColor: roomTheme.accent}} />
              <span className="tabular-nums">#{roomTheme.bayCode}</span>
              <span className="hidden md:inline opacity-85">· {roomTheme.label}</span>
            </span>

            <button
              type="button"
              onClick={handleNewRoom}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 px-2 py-1 text-[10px] font-black text-slate-100 cursor-pointer shrink-0"
              title="Tạo phòng thực hành mới không trùng lặp"
            >
              <InfinityIcon className="w-3 h-3" style={{color: roomTheme.accent}} />
              <span className="hidden sm:inline">Phòng mới</span>
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Level trước"
              disabled={activeIdx <= 0}
              onClick={() => {
                soundEngine.playUiTap(0.96);
                onSelect(levels[activeIdx - 1].id);
              }}
              className="w-7 h-7 rounded-lg bg-slate-900 border border-white/12 flex items-center justify-center text-slate-200 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Level tiếp"
              disabled={activeIdx >= levels.length - 1}
              onClick={() => {
                soundEngine.playUiTap(1.08);
                onSelect(levels[activeIdx + 1].id);
              }}
              className="w-7 h-7 rounded-lg border flex items-center justify-center text-slate-950 disabled:opacity-35 cursor-pointer"
              style={{backgroundColor: accent, borderColor: 'transparent'}}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Portaled Modals — always mounted on document.body at z-[999] so App header/footer never clip them */}
      {canPortal &&
        guideOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Hướng dẫn giao diện phòng Lab"
            onClick={() => setGuideOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl bg-slate-900 border border-white/15 shadow-2xl p-5 space-y-4 text-white max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5" style={{color: accent}} />
                  <h3 className="text-base sm:text-lg font-black font-display">
                    Hướng dẫn giao diện
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Đóng hướng dẫn"
                  onClick={() => setGuideOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-800 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 overflow-y-auto pr-1 flex-1">
                {GUIDE_ITEMS[subject].map((item) => (
                  <div
                    key={item.badge}
                    className="flex items-start gap-3 rounded-2xl bg-slate-950/80 border border-white/10 p-3"
                  >
                    <span
                      className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-black text-slate-950 min-w-[92px] text-center"
                      style={{backgroundColor: accent}}
                    >
                      {item.badge}
                    </span>
                    <p className="text-xs text-slate-200 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="w-full shrink-0 rounded-2xl py-2.5 text-sm font-black text-slate-950 cursor-pointer transition hover:brightness-110"
                style={{backgroundColor: accent}}
              >
                Đã hiểu — Bắt đầu thực hành!
              </button>
            </div>
          </div>,
          document.body,
        )}

      {canPortal &&
        equipOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={facility.roomTitle}
            onClick={() => setEquipOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-3xl bg-slate-900 border border-white/15 shadow-2xl p-5 space-y-3.5 text-white max-h-[90vh] flex flex-col"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Wrench className="w-5 h-5" style={{color: accent}} />
                    <h3 className="text-base sm:text-lg font-black font-display">
                      {facility.roomTitle}
                    </h3>
                  </div>
                  <p className="text-[11px] font-bold text-slate-300">
                    {facility.environmentTag} · Thiết bị 3D chỉ hiển thị đúng theo từng level
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Đóng danh sách thiết bị"
                  onClick={() => setEquipOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-800 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-emerald-950/50 border border-emerald-500/35 px-3 py-2 text-[11px] font-semibold text-emerald-200 shrink-0">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                <span>{facility.safetyNote}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto pr-1 flex-1">
                {facility.items.map((item) => {
                  const isCurrent = item.id === activeEquip.id;
                  return (
                    <div
                      key={item.id}
                      className={`text-left rounded-2xl border p-3 space-y-2 ${
                        isCurrent
                          ? 'bg-amber-950/45 border-amber-400/80 shadow-lg'
                          : 'bg-slate-950/65 border-white/10 opacity-65'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-lg leading-none shrink-0">{item.icon}</span>
                          <span className="text-xs font-black text-white leading-snug">{item.name}</span>
                        </div>
                        {isCurrent ? (
                          <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-black text-slate-950 bg-amber-300">
                            Đang dùng 3D
                          </span>
                        ) : (
                          <span className="shrink-0 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-black text-slate-300 bg-slate-800 border border-white/10">
                            <Lock className="w-2.5 h-2.5" />
                            <span>Level khác</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        <strong className="text-slate-100">Trang bị:</strong> {item.specs}
                      </p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        <strong className="text-slate-200">Công dụng:</strong> {item.purpose}
                      </p>
                      {isCurrent && subject === 'chemistry' && item.id === 'periodic-table' && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiTap(1.1);
                            setEquipOpen(false);
                            setPeriodicOpen(true);
                          }}
                          className="w-full rounded-xl py-1.5 text-[11px] font-black text-slate-950 bg-amber-300 hover:bg-amber-200 cursor-pointer transition"
                        >
                          Mở bảng tuần hoàn 118 nguyên tố
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 shrink-0">
                <span className="text-[10px] text-slate-400">
                  Mỗi level tự động mở đúng 1 thiết bị 3D trong phòng. Chuyển Lớp/Level để khám phá thiết bị tiếp theo.
                </span>
                <button
                  type="button"
                  onClick={() => setEquipOpen(false)}
                  className="shrink-0 rounded-xl px-4 py-2 text-xs font-black text-slate-950 cursor-pointer hover:brightness-110"
                  style={{backgroundColor: accent}}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {canPortal &&
        periodicOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/85 p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label="Bảng tuần hoàn hóa học 118 nguyên tố"
            onClick={() => setPeriodicOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl rounded-3xl bg-slate-900 border border-white/15 shadow-2xl p-4 sm:p-5 space-y-3 text-white max-h-[92vh] flex flex-col"
            >
              <div className="flex items-center justify-between gap-3 pb-2 border-b border-white/10 shrink-0">
                <div>
                  <h3 className="text-base sm:text-lg font-black font-display">
                    Bảng Tuần Hoàn Hóa Học IUPAC (118 Nguyên Tố)
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Chạm vào từng ô nguyên tố để xem số hiệu nguyên tử, nguyên tử khối và nhóm chất.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Đóng bảng tuần hoàn"
                  onClick={() => setPeriodicOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-800 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Selected element card */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 shrink-0"
                style={{
                  backgroundColor: CATEGORY_META[selectedEl.category].bg,
                  borderColor: CATEGORY_META[selectedEl.category].border,
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-950/60 border border-white/25 flex flex-col items-center justify-center">
                    <span className="text-[9px] font-bold opacity-80 leading-none">{selectedEl.z}</span>
                    <span className="text-lg font-black leading-tight">{selectedEl.symbol}</span>
                  </div>
                  <div>
                    <div className="text-sm font-black">{selectedEl.name}</div>
                    <div className="text-[11px] font-semibold" style={{color: CATEGORY_META[selectedEl.category].text}}>
                      {CATEGORY_META[selectedEl.category].label}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-black tabular-nums">
                  <span className="rounded-lg bg-slate-950/50 px-2.5 py-1">Z = {selectedEl.z}</span>
                  <span className="rounded-lg bg-slate-950/50 px-2.5 py-1">M = {selectedEl.mass} u</span>
                  <span className="rounded-lg bg-slate-950/50 px-2.5 py-1">Chu kỳ {selectedEl.period}</span>
                  <span className="rounded-lg bg-slate-950/50 px-2.5 py-1">Nhóm {selectedEl.group}</span>
                </div>
              </div>

              {/* Scrollable 18-column grid */}
              <div className="overflow-auto flex-1 pb-1">
                <div
                  className="grid gap-1 min-w-[780px]"
                  style={{gridTemplateColumns: 'repeat(18, minmax(38px, 1fr))'}}
                >
                  {PERIODIC_ELEMENTS.map((el) => {
                    const meta = CATEGORY_META[el.category];
                    const active = el.z === selectedEl.z;
                    return (
                      <button
                        key={el.z}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap(1.1);
                          setSelectedEl(el);
                        }}
                        style={{
                          gridColumn: el.col,
                          gridRow: el.row,
                          backgroundColor: meta.bg,
                          borderColor: active ? '#fde047' : meta.border,
                        }}
                        className={`rounded-md border p-1 flex flex-col items-center justify-center leading-tight cursor-pointer transition hover:brightness-125 ${
                          active ? 'ring-2 ring-amber-300 scale-105 z-10' : ''
                        }`}
                        title={`${el.z} - ${el.name} (${el.symbol})`}
                      >
                        <span className="text-[8px] font-bold opacity-80 leading-none">{el.z}</span>
                        <span className="text-[11px] font-black text-white">{el.symbol}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
