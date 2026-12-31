import React, {useState} from 'react';
import {Download, Share, PlusSquare, X, CheckCircle2} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Ẩn nút nếu người dùng đã cài đặt và đang mở ở chế độ standalone
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="cartoon-btn-primary inline-flex items-center gap-1 sm:gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
        title="Tải MochiChill ra màn hình chính"
        aria-label="Tải MochiChill ra màn hình chính"
      >
        <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="hidden min-[430px]:inline sm:hidden">Cài app</span>
        <span className="hidden sm:inline">Tải ra màn hình chính</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-modal-title"
        >
          <div className="cartoon-card w-full max-w-md rounded-3xl p-6 relative">
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="absolute right-4 top-4 rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              aria-label="Đóng hướng dẫn"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4">
              <img
                src="/app-icon-clean.png"
                alt="Biểu tượng ứng dụng MochiChill"
                className="w-16 h-16 rounded-2xl shadow-md shrink-0"
              />
              <div>
                <h3 id="pwa-modal-title" className="text-xl font-bold font-display text-[var(--text-primary)]">
                  Cài đặt MochiChill
                </h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  Chơi mượt toàn màn hình, không cần mạng
                </p>
              </div>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-primary)]">
                    1
                  </span>
                  <span>
                    Nhấn biểu tượng <strong className="inline-flex items-center gap-1 text-[var(--text-primary)]"><Share className="w-4 h-4" /> Chia sẻ</strong> ở thanh công cụ Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-primary)]">
                    2
                  </span>
                  <span>
                    Cuộn xuống và chọn <strong className="inline-flex items-center gap-1 text-[var(--text-primary)]"><PlusSquare className="w-4 h-4" /> Thêm vào MH chính</strong> (Add to Home Screen).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-primary)]">
                    3
                  </span>
                  <span>Nhấn <strong>Thêm</strong> ở góc trên để lưu biểu tượng MochiChill.</span>
                </li>
              </ol>
            ) : (
              <div className="mt-5 space-y-3 text-sm text-[var(--text-secondary)]">
                <p>
                  Trình duyệt Chrome / Edge cho phép lưu trực tiếp thành ứng dụng độc lập:
                </p>
                <div className="rounded-2xl bg-[var(--bg-elevated)] p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Trên máy tính: Nhấn biểu tượng cài đặt ở thanh địa chỉ</span>
                  </div>
                  <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Trên Android: Mở menu ⋮ &rarr; &ldquo;Thêm vào màn hình chính&rdquo;</span>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="cartoon-btn-primary mt-6 w-full rounded-xl py-2.5 text-sm font-bold cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};
