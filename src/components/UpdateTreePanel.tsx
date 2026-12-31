import React, {useMemo} from 'react';
import {
  ArrowDown,
  Calendar,
  Gamepad2,
  GitBranch,
  GitCommitHorizontal,
  Globe,
  Palette,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {STATIC_CHANGELOG_TREE} from '../data/changelog';
import type {AiAppUpdate, ChangelogTreeNode, DailyDevUpdate} from '../types/hub';

interface UpdateTreePanelProps {
  aiAppUpdates: AiAppUpdate[];
  dailyUpdates: DailyDevUpdate[];
}

const KIND_META: Record<
  ChangelogTreeNode['kind'],
  {label: string; dotClass: string; textClass: string; icon: React.ComponentType<{className?: string}>}
> = {
  design: {
    label: 'Giao diện & UX',
    dotClass: 'bg-violet-500 ring-violet-200 dark:ring-violet-900',
    textClass: 'text-violet-700 dark:text-violet-300',
    icon: Palette,
  },
  online: {
    label: 'Trực tuyến',
    dotClass: 'bg-sky-500 ring-sky-200 dark:ring-sky-900',
    textClass: 'text-sky-700 dark:text-sky-300',
    icon: Globe,
  },
  games: {
    label: 'Trò chơi',
    dotClass: 'bg-emerald-500 ring-emerald-200 dark:ring-emerald-900',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    icon: Gamepad2,
  },
  event: {
    label: 'Sự kiện',
    dotClass: 'bg-amber-500 ring-amber-200 dark:ring-amber-900',
    textClass: 'text-amber-700 dark:text-amber-300',
    icon: Trophy,
  },
  feature: {
    label: 'Tính năng',
    dotClass: 'bg-rose-500 ring-rose-200 dark:ring-rose-900',
    textClass: 'text-rose-700 dark:text-rose-300',
    icon: Sparkles,
  },
  'ai-drop': {
    label: 'Bản AI mới',
    dotClass: 'bg-fuchsia-500 ring-fuchsia-200 dark:ring-fuchsia-900',
    textClass: 'text-fuchsia-700 dark:text-fuchsia-300',
    icon: Sparkles,
  },
};

export const UpdateTreePanel: React.FC<UpdateTreePanelProps> = ({
  aiAppUpdates,
  dailyUpdates,
}) => {
  const [activeKind, setActiveKind] = React.useState<'all' | ChangelogTreeNode['kind']>('all');

  const allNodes = useMemo<ChangelogTreeNode[]>(() => {
    const serverNodes: ChangelogTreeNode[] = [];

    for (const upd of aiAppUpdates) {
      serverNodes.push({
        id: `ai-app-${upd.id}`,
        version: upd.version,
        date: (upd.updatedAt || '').slice(0, 10) || 'Mới',
        title: upd.headline,
        summary: upd.subheadline,
        highlights: upd.releaseNotes.slice(0, 4),
        kind: 'feature',
      });
    }

    for (const d of dailyUpdates) {
      serverNodes.push({
        id: `daily-${d.date}-${d.generatedAt}`,
        version: d.versionTag,
        date: d.date,
        title: d.title,
        summary: d.summary,
        highlights: d.changelog.slice(0, 4),
        kind: 'design',
      });
    }

    const merged = [...serverNodes, ...STATIC_CHANGELOG_TREE];
    // Sort newest first by date while preserving relative order for same date
    return merged.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [aiAppUpdates, dailyUpdates]);

  const filteredNodes = useMemo(
    () => (activeKind === 'all' ? allNodes : allNodes.filter((n) => n.kind === activeKind)),
    [allNodes, activeKind],
  );

  const newestFive = filteredNodes.slice(0, 5);
  const olderHistory = filteredNodes.slice(5);

  const renderTreeNode = (node: ChangelogTreeNode, index: number, isTopFive: boolean) => {
    const meta = KIND_META[node.kind] ?? KIND_META.feature;
    const Icon = meta.icon;
    const isRightOnDesktop = index % 2 === 1;

    return (
      <div key={node.id} className="relative grid grid-cols-1 md:grid-cols-2 md:gap-8">
        {/* Điểm nút tròn nằm trên thân cây chính */}
        <div
          aria-hidden="true"
          className={`absolute left-4 md:left-1/2 top-6 -translate-x-1/2 z-10 w-4 h-4 rounded-full ring-4 ${meta.dotClass} shadow-sm`}
        />

        {/* Nhánh nối ngang từ thân cây sang thẻ */}
        <div
          aria-hidden="true"
          className={`hidden md:block absolute top-[1.95rem] h-[2px] w-8 bg-gradient-to-r from-[var(--accent-primary)]/50 to-[var(--border-cartoon)] ${
            isRightOnDesktop ? 'left-1/2' : 'right-1/2 bg-gradient-to-l'
          }`}
        />
        <div
          aria-hidden="true"
          className="md:hidden absolute left-4 top-[1.95rem] h-[2px] w-6 bg-[var(--border-cartoon)]"
        />

        <div
          className={`pl-11 md:pl-0 ${
            isRightOnDesktop ? 'md:col-start-2 md:pl-4' : 'md:col-start-1 md:pr-4'
          }`}
        >
          <article
            className={`cartoon-card rounded-3xl p-5 space-y-2.5 transition-transform duration-200 hover:-translate-y-0.5 ${
              isTopFive && index === 0 ? 'ring-2 ring-[var(--accent-primary)]/60' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono font-extrabold text-[var(--accent-primary)]">
                  {node.version}
                </span>
                <span className="text-[var(--text-muted)]">·</span>
                <span className={`inline-flex items-center gap-1 ${meta.textClass}`}>
                  <Icon className="w-3.5 h-3.5" />
                  <span>{meta.label}</span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)] tabular-nums">
                <Calendar className="w-3 h-3" />
                <span>{node.date}</span>
              </span>
            </div>

            <h3 className="text-base font-extrabold font-display text-[var(--text-primary)] leading-snug">
              {node.title}
            </h3>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{node.summary}</p>

            {node.highlights.length > 0 && (
              <ul className="space-y-1 pt-1 text-xs text-[var(--text-secondary)]">
                {node.highlights.map((h, hi) => (
                  <li key={hi} className="flex items-start gap-2">
                    <GitCommitHorizontal className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Tiêu đề & số liệu tóm tắt */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
            <GitBranch className="w-4 h-4" />
            <span>Sơ đồ nhánh phát triển · {filteredNodes.length} bản cập nhật</span>
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold font-display text-[var(--text-primary)]">
            {activeKind === 'all' ? '5 cập nhật mới nhất' : 'Các bản cập nhật mới nhất'}
          </h3>
        </div>
        {olderHistory.length > 0 && (
          <a
            href="#full-changelog-history"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span>Cuộn xuống xem toàn bộ lịch sử</span>
          </a>
        )}
      </div>

      {/* Bộ lọc nhánh cập nhật */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveKind('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
            activeKind === 'all'
              ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-cartoon)] hover:border-[var(--accent-primary)]/50'
          }`}
        >
          Tất cả ({allNodes.length})
        </button>
        {(['feature', 'online', 'games', 'design', 'event'] as const).map((k) => {
          const count = allNodes.filter((n) => n.kind === k).length;
          if (count === 0) return null;
          const m = KIND_META[k];
          const FilterIcon = m.icon;
          const selected = activeKind === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setActiveKind(k)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                selected
                  ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-cartoon)] hover:border-[var(--accent-primary)]/50'
              }`}
            >
              <FilterIcon className="w-3.5 h-3.5" />
              <span>{m.label} ({count})</span>
            </button>
          );
        })}
      </div>

      {/* Cây 5 bản cập nhật mới nhất */}
      <div className="relative space-y-6 py-2">
        <div
          aria-hidden="true"
          className="absolute left-4 md:left-1/2 top-0 bottom-0 w-[3px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[var(--accent-primary)] via-sky-400/70 to-[var(--border-cartoon)]"
        />
        {newestFive.map((node, i) => renderTreeNode(node, i, true))}
      </div>

      {/* Toàn bộ lịch sử từ trước tới giờ */}
      {olderHistory.length > 0 && (
        <div id="full-changelog-history" className="pt-4 space-y-6 scroll-mt-20">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[var(--border-cartoon)]" />
            <span className="text-xs font-extrabold font-display text-[var(--text-muted)] whitespace-nowrap">
              Toàn bộ cập nhật từ trước tới giờ ({olderHistory.length} bản cũ hơn)
            </span>
            <div className="flex-1 h-px bg-[var(--border-cartoon)]" />
          </div>

          <div className="relative space-y-6 py-2">
            <div
              aria-hidden="true"
              className="absolute left-4 md:left-1/2 top-0 bottom-0 w-[2px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[var(--border-cartoon)] via-[var(--border-cartoon)] to-transparent"
            />
            {olderHistory.map((node, i) => renderTreeNode(node, i + newestFive.length, false))}
          </div>

          <div className="text-center pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Khởi nguồn MochiChill · v1.0</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
