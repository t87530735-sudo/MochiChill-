import React, {useEffect, useState} from 'react';
import {ExternalLink, RefreshCw, Zap} from 'lucide-react';
import {GameFullscreenStage, useGameStageView} from '../rooms/GameFullscreenStage';

export interface ScratchProjectInfo {
  id: string;
  label: string;
  description: string;
  author?: string;
}

interface ScratchEmbedPlayerProps {
  projectId: string;
  title: string;
  author?: string;
  onTitleLoaded?: (projectId: string, meta: {title: string; author?: string}) => void;
}

const ALLOWED_SCRATCH_IDS = new Set([
  '1388122724',
  '1443707639',
  '1364976837',
  '1363507370',
]);

type EngineMode = 'turbowarp' | 'scratch';

const ScratchIframeStage: React.FC<{
  projectId: string;
  engine: EngineMode;
  reloadKey: number;
  title: string;
}> = ({projectId, engine, reloadKey, title}) => {
  const {isFullscreen} = useGameStageView();

  const embedUrl =
    engine === 'turbowarp'
      ? `https://turbowarp.org/${projectId}/embed?autoplay=0&hqpen=1`
      : `https://scratch.mit.edu/projects/${projectId}/embed`;

  return (
    <div
      className={
        isFullscreen
          ? 'w-full h-full flex items-center justify-center min-h-0'
          : 'w-full max-w-3xl mx-auto'
      }
    >
      <div
        className={
          isFullscreen
            ? 'relative h-full max-h-full max-w-full aspect-[4/3] rounded-xl overflow-hidden border border-white/15 bg-black shadow-2xl'
            : 'relative w-full aspect-[4/3] rounded-2xl overflow-hidden border-2 border-[var(--border-cartoon)] bg-slate-950 shadow-xl'
        }
      >
        <iframe
          key={`${engine}-${projectId}-${reloadKey}`}
          src={embedUrl}
          title={title}
          allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope"
          sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
          referrerPolicy="no-referrer"
          className="w-full h-full border-0 block"
        />
      </div>
    </div>
  );
};

export const ScratchEmbedPlayer: React.FC<ScratchEmbedPlayerProps> = ({
  projectId,
  title,
  author,
  onTitleLoaded,
}) => {
  const [engine, setEngine] = useState<EngineMode>('scratch');
  const [reloadKey, setReloadKey] = useState(0);

  const safeId = ALLOWED_SCRATCH_IDS.has(projectId) ? projectId : '';

  useEffect(() => {
    if (!safeId || !onTitleLoaded) return;
    let cancelled = false;
    const cacheKey = `mochichill_scratch_meta_${safeId}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as {title?: string; author?: string};
        if (parsed.title) {
          onTitleLoaded(safeId, {title: parsed.title, author: parsed.author});
          return;
        }
      }
    } catch {
      // ignore
    }

    fetch(`https://trampoline.turbowarp.org/proxy/projects/${safeId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {title?: string; author?: {username?: string}} | null) => {
        if (cancelled || !data?.title) return;
        const meta = {title: data.title, author: data.author?.username};
        try {
          localStorage.setItem(cacheKey, JSON.stringify(meta));
        } catch {
          // ignore
        }
        onTitleLoaded(safeId, meta);
      })
      .catch(() => {
        // Offline or rate-limited; keep clean fallback title
      });

    return () => {
      cancelled = true;
    };
  }, [safeId, onTitleLoaded]);

  if (!safeId) {
    return (
      <div className="py-10 text-center text-sm font-bold text-rose-500">
        Dự án Scratch không hợp lệ.
      </div>
    );
  }

  const scratchUrl = `https://scratch.mit.edu/projects/${safeId}/`;

  return (
    <div className="w-full space-y-3">
      {/* Toolbar: Scratch gốc / TurboWarp 60fps / Reload / Open */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-0.5">
          <button
            type="button"
            onClick={() => setEngine('scratch')}
            className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition whitespace-nowrap ${
              engine === 'scratch'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Scratch gốc
          </button>
          <button
            type="button"
            onClick={() => setEngine('turbowarp')}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition whitespace-nowrap ${
              engine === 'turbowarp'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Zap className="w-3 h-3 fill-current" />
            <span>TurboWarp mượt</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer transition whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tải lại</span>
          </button>
          <a
            href={scratchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-[11px] font-bold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
          >
            <span>Mở trên Scratch</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <GameFullscreenStage
        title={title}
        subtitle={author ? `Tác giả: ${author} · #${safeId}` : `Scratch #${safeId}`}
        preferLandscape
        onRestart={() => setReloadKey((k) => k + 1)}
      >
        <ScratchIframeStage
          projectId={safeId}
          engine={engine}
          reloadKey={reloadKey}
          title={title}
        />
      </GameFullscreenStage>

      <p className="text-[11px] text-[var(--text-muted)] text-center">
        Nếu Scratch gốc tải chậm hoặc bị chặn trên thiết bị, hãy chuyển sang chế độ{' '}
        <strong className="text-[var(--text-primary)]">TurboWarp mượt</strong> ở phía trên.
      </p>
    </div>
  );
};
