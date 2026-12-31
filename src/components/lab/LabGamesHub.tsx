import React, {lazy, Suspense, useState} from 'react';
import {
  ArrowLeft,
  Binary,
  Box,
  Cpu,
  FlaskConical,
  Globe2,
  HeartPulse,
  Music,
  Orbit,
  Palette,
} from 'lucide-react';
import {BIO_LEVELS, CHEM_LEVELS, CIRCUIT_LEVELS, type LabSubjectId} from '../../data/labLevels';
import {
  ASTRO_LEVELS,
  CS_LEVELS,
  MATH_LEVELS,
  MUSIC_LEVELS,
  PHYSICS_LEVELS,
} from '../../data/extraLabLevels';
import {ART_LEVELS} from '../../data/artLabLevels';
import {soundEngine} from '../../utils/soundEngine';
import {CinematicFilmOverlay} from '../CinematicFilmOverlay';

const ChemistryLab3D = lazy(() => import('./ChemistryLab3D').then((m) => ({default: m.ChemistryLab3D})));
const BiologyLab3D = lazy(() => import('./BiologyLab3D').then((m) => ({default: m.BiologyLab3D})));
const CircuitLab3D = lazy(() => import('./CircuitLab3D').then((m) => ({default: m.CircuitLab3D})));
const MathLab3D = lazy(() => import('./MathLab3D').then((m) => ({default: m.MathLab3D})));
const PhysicsLab3D = lazy(() => import('./PhysicsLab3D').then((m) => ({default: m.PhysicsLab3D})));
const AstronomyLab3D = lazy(() => import('./AstronomyLab3D').then((m) => ({default: m.AstronomyLab3D})));
const MusicArtLab3D = lazy(() => import('./MusicArtLab3D').then((m) => ({default: m.MusicArtLab3D})));
const ArtLab3D = lazy(() => import('./ArtLab3D').then((m) => ({default: m.ArtLab3D})));
const CsLab3D = lazy(() => import('./CsLab3D').then((m) => ({default: m.CsLab3D})));

const LAB_CARDS: Array<{
  id: LabSubjectId;
  title: string;
  badge: string;
  accent: string;
  gradient: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'chemistry',
    title: 'Lab Hóa học 3D',
    badge: `12 · ${CHEM_LEVELS.length} LV`,
    accent: '#06B6D4',
    gradient: 'from-slate-950 via-cyan-950 to-slate-900',
    icon: <FlaskConical className="w-7 h-7 text-cyan-300" />,
  },
  {
    id: 'biology',
    title: 'Lab Sinh học 3D',
    badge: `12 · ${BIO_LEVELS.length} LV`,
    accent: '#F43F5E',
    gradient: 'from-slate-950 via-rose-950 to-slate-900',
    icon: <HeartPulse className="w-7 h-7 text-rose-300" />,
  },
  {
    id: 'circuit',
    title: 'Lab Mạch điện 3D',
    badge: `12 · ${CIRCUIT_LEVELS.length} LV`,
    accent: '#F59E0B',
    gradient: 'from-slate-950 via-amber-950 to-slate-900',
    icon: <Cpu className="w-7 h-7 text-amber-300" />,
  },
  {
    id: 'math',
    title: 'Lab Toán học 3D',
    badge: `12 · ${MATH_LEVELS.length} LV`,
    accent: '#818CF8',
    gradient: 'from-slate-950 via-indigo-950 to-slate-900',
    icon: <Box className="w-7 h-7 text-indigo-300" />,
  },
  {
    id: 'physics',
    title: 'Lab Vật lý 3D',
    badge: `12 · ${PHYSICS_LEVELS.length} LV`,
    accent: '#38BDF8',
    gradient: 'from-slate-950 via-sky-950 to-slate-900',
    icon: <Orbit className="w-7 h-7 text-sky-300" />,
  },
  {
    id: 'astronomy',
    title: 'Môi trường · Trái đất · Thiên văn',
    badge: `12 · ${ASTRO_LEVELS.length} LV`,
    accent: '#34D399',
    gradient: 'from-slate-950 via-emerald-950 to-slate-900',
    icon: <Globe2 className="w-7 h-7 text-emerald-300" />,
  },
  {
    id: 'music',
    title: 'Âm nhạc · Nghệ thuật 3D',
    badge: `12 · ${MUSIC_LEVELS.length} LV`,
    accent: '#EC4899',
    gradient: 'from-slate-950 via-fuchsia-950 to-slate-900',
    icon: <Music className="w-7 h-7 text-pink-300" />,
  },
  {
    id: 'art',
    title: 'Lab Mỹ thuật 3D',
    badge: `12 · ${ART_LEVELS.length} LV`,
    accent: '#F472B6',
    gradient: 'from-slate-950 via-pink-950 to-amber-950',
    icon: <Palette className="w-7 h-7 text-pink-200" />,
  },
  {
    id: 'cs',
    title: 'Lab Tin học 3D',
    badge: `12 · ${CS_LEVELS.length} LV`,
    accent: '#2DD4BF',
    gradient: 'from-slate-950 via-teal-950 to-slate-900',
    icon: <Binary className="w-7 h-7 text-teal-300" />,
  },
];

export const LabGamesHub: React.FC = () => {
  const [activeLab, setActiveLab] = useState<LabSubjectId | null>(null);

  if (activeLab) {
    const meta = LAB_CARDS.find((c) => c.id === activeLab);
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-cartoon)] px-3.5 py-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap(0.95);
              setActiveLab(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3 py-1.5 text-xs font-extrabold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Lab 3D</span>
          </button>

          <span className="text-sm sm:text-base font-black font-display text-[var(--text-primary)] truncate">
            {meta?.title}
          </span>

          <span
            className="rounded-lg px-2.5 py-1 text-[11px] font-black tabular-nums text-slate-950 shrink-0"
            style={{backgroundColor: meta?.accent ?? '#06B6D4'}}
          >
            {meta?.badge}
          </span>
        </div>

        <div className="relative rounded-3xl overflow-hidden">
          <Suspense
            fallback={
              <div className="w-full h-[64vh] min-h-[400px] rounded-3xl bg-slate-950 border border-slate-700 flex items-center justify-center text-slate-300 text-sm font-bold">
                Đang tải phòng Lab 3D...
              </div>
            }
          >
            {activeLab === 'chemistry' && <ChemistryLab3D />}
            {activeLab === 'biology' && <BiologyLab3D />}
            {activeLab === 'circuit' && <CircuitLab3D />}
            {activeLab === 'math' && <MathLab3D />}
            {activeLab === 'physics' && <PhysicsLab3D />}
            {activeLab === 'astronomy' && <AstronomyLab3D />}
            {activeLab === 'music' && <MusicArtLab3D />}
            {activeLab === 'art' && <ArtLab3D />}
            {activeLab === 'cs' && <CsLab3D />}
          </Suspense>
          <CinematicFilmOverlay mood="lab" grainStrength={0.07} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
      {LAB_CARDS.map((card) => (
        <button
          key={card.id}
          type="button"
          onClick={() => {
            soundEngine.playUiTap(1.1);
            setActiveLab(card.id);
          }}
          className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${card.gradient} border border-white/15 p-4 text-left text-white shadow-lg transition-transform duration-150 hover:-translate-y-1 active:scale-[0.985] cursor-pointer flex flex-col justify-between min-h-[185px]`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center transition-transform duration-150 group-hover:scale-105 shrink-0">
              {card.icon}
            </div>
            <span className="rounded-lg bg-white/12 border border-white/15 px-2 py-0.5 text-[10px] font-black tabular-nums text-slate-100 shrink-0">
              {card.badge}
            </span>
          </div>

          <h3 className="mt-5 text-base font-black font-display tracking-tight leading-snug">
            {card.title}
          </h3>

          <div
            className="mt-3.5 inline-flex items-center justify-center rounded-xl py-2 px-3 text-xs font-black text-slate-950 transition group-hover:brightness-110"
            style={{backgroundColor: card.accent}}
          >
            Play →
          </div>
        </button>
      ))}
    </div>
  );
};
