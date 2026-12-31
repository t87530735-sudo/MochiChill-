import React from 'react';
import {GameId} from '../types/hub';
import {GAME_STAGE_SURFACE, REAL_TEXTURES} from '../data/textures';

interface Props {
  id: GameId;
  className?: string;
}

export const CartoonThumbnail: React.FC<Props> = ({id, className = 'w-16 h-16'}) => {
  const surface = GAME_STAGE_SURFACE[id];
  const bgUrl = REAL_TEXTURES[surface.texture];

  return (
    <div
      className={`relative ${className} photo-thumb-backdrop flex items-center justify-center rounded-2xl overflow-hidden border border-slate-900/12 dark:border-white/15 [&_svg]:relative [&_svg]:z-10 [&_svg]:w-[86%] [&_svg]:h-[86%] [&_svg]:drop-shadow-[0_6px_10px_rgba(15,23,42,0.34)] [&_*[stroke='#334155']]:stroke-slate-900/40 [&_*[stroke='#334155']]:stroke-[1.6] [&_*[stroke='#78350F']]:stroke-amber-950/50 [&_*[stroke='#78350F']]:stroke-[1.7] transition-transform duration-200`}
      style={{
        backgroundImage: `url(${bgUrl})`,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: surface.isDark
            ? 'radial-gradient(circle at 28% 18%, rgba(255,255,255,0.22) 0%, rgba(15,23,42,0.28) 65%, rgba(0,0,0,0.48) 100%)'
            : 'radial-gradient(circle at 28% 18%, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.12) 55%, rgba(15,23,42,0.16) 100%)',
        }}
      />
      {renderInnerThumbnail(id, className)}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/40 dark:ring-white/15"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0.5 inset-x-2 h-[3px] rounded-full bg-slate-950/24 blur-[2px]"
      />
    </div>
  );
};

const renderInnerThumbnail = (id: GameId, className: string) => {
  switch (id) {
    case 'pop-it':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="10" y="10" width="60" height="60" rx="20" fill="#FDE68A" stroke="#334155" strokeWidth="3" />
          <circle cx="27" cy="27" r="9" fill="#F472B6" stroke="#334155" strokeWidth="2.5" />
          <circle cx="53" cy="27" r="9" fill="#60A5FA" stroke="#334155" strokeWidth="2.5" />
          <circle cx="27" cy="53" r="9" fill="#34D399" stroke="#334155" strokeWidth="2.5" />
          <circle cx="53" cy="53" r="9" fill="#C084FC" stroke="#334155" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="2.5" fill="#FFF" opacity="0.8" />
          <circle cx="50" cy="24" r="2.5" fill="#FFF" opacity="0.8" />
          <circle cx="24" cy="50" r="2.5" fill="#FFF" opacity="0.8" />
          <circle cx="50" cy="50" r="2.5" fill="#FFF" opacity="0.8" />
        </svg>
      );
    case 'squishy':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path
            d="M22 28 L18 14 L32 22 Q40 20 48 22 L62 14 L58 28 Q68 38 66 52 Q64 66 40 66 Q16 66 14 52 Q12 38 22 28 Z"
            fill="#FFFDF5"
            stroke="#334155"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="31" cy="43" r="3" fill="#334155" />
          <circle cx="49" cy="43" r="3" fill="#334155" />
          <ellipse cx="25" cy="48" rx="4.5" ry="2.5" fill="#FDA4AF" />
          <ellipse cx="55" cy="48" rx="4.5" ry="2.5" fill="#FDA4AF" />
          <path d="M36 47 Q40 51 44 47" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'spinner':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <g stroke="#334155" strokeWidth="3" strokeLinejoin="round">
            <path
              d="M40 12 A11 11 0 1 1 29 23 L32 34 L19 44 A11 11 0 1 0 30 62 L40 50 L50 62 A11 11 0 1 0 61 44 L48 34 L51 23 A11 11 0 0 1 40 12 Z"
              fill="#7DD3FC"
            />
          </g>
          <circle cx="40" cy="21" r="4.5" fill="#FFF" stroke="#334155" strokeWidth="2.5" />
          <circle cx="24" cy="52" r="4.5" fill="#FFF" stroke="#334155" strokeWidth="2.5" />
          <circle cx="56" cy="52" r="4.5" fill="#FFF" stroke="#334155" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="8" fill="#FDE047" stroke="#334155" strokeWidth="2.5" />
        </svg>
      );
    case 'dalgona':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="42" r="26" fill="#F59E0B" stroke="#334155" strokeWidth="3" />
          <circle cx="40" cy="42" r="21" fill="#FCD34D" />
          <path
            d="M40 25 L44.5 34.5 L55 36 L47.5 43.2 L49.3 53.5 L40 48.5 L30.7 53.5 L32.5 43.2 L25 36 L35.5 34.5 Z"
            fill="#FBBF24"
            stroke="#92400E"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="56" y1="14" x2="45" y2="28" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="58" cy="12" r="4" fill="#94A3B8" stroke="#334155" strokeWidth="2" />
        </svg>
      );
    case 'hydraulic':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="14" y="60" width="52" height="10" rx="4" fill="#94A3B8" stroke="#334155" strokeWidth="3" />
          <rect x="33" y="10" width="14" height="20" fill="#CBD5E1" stroke="#334155" strokeWidth="3" />
          <rect x="20" y="28" width="40" height="10" rx="3" fill="#6366F1" stroke="#334155" strokeWidth="3" />
          <ellipse cx="40" cy="52" rx="18" ry="8" fill="#FB7185" stroke="#334155" strokeWidth="3" />
          <circle cx="34" cy="51" r="2" fill="#334155" />
          <circle cx="46" cy="51" r="2" fill="#334155" />
        </svg>
      );
    case 'crocodile':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M12 44 Q14 22 40 22 Q66 22 68 44 Z" fill="#34D399" stroke="#334155" strokeWidth="3" />
          <circle cx="29" cy="24" r="7" fill="#FFF" stroke="#334155" strokeWidth="2.5" />
          <circle cx="51" cy="24" r="7" fill="#FFF" stroke="#334155" strokeWidth="2.5" />
          <circle cx="30" cy="24" r="3" fill="#334155" />
          <circle cx="50" cy="24" r="3" fill="#334155" />
          <rect x="14" y="44" width="52" height="16" rx="8" fill="#F43F5E" stroke="#334155" strokeWidth="3" />
          <path d="M22 44 L26 52 L30 44 M36 44 L40 52 L44 44 M50 44 L54 52 L58 44" fill="#FFF" stroke="#334155" strokeWidth="2" />
        </svg>
      );
    case 'dice-bowling':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="12" y="24" width="32" height="32" rx="8" fill="#FFF" stroke="#334155" strokeWidth="3" />
          <circle cx="21" cy="33" r="3" fill="#F43F5E" />
          <circle cx="28" cy="40" r="3" fill="#F43F5E" />
          <circle cx="35" cy="47" r="3" fill="#F43F5E" />
          <path
            d="M54 14 Q60 14 60 22 Q60 28 57 32 Q64 40 62 56 L46 56 Q44 40 51 32 Q48 28 48 22 Q48 14 54 14 Z"
            fill="#F8FAFC"
            stroke="#334155"
            strokeWidth="3"
          />
          <rect x="49" y="27" width="10" height="4" fill="#F43F5E" />
          <circle cx="58" cy="56" r="12" fill="#38BDF8" stroke="#334155" strokeWidth="3" />
        </svg>
      );
    case 'chalkboard':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="10" y="16" width="60" height="46" rx="8" fill="#1E523F" stroke="#B45309" strokeWidth="5" />
          <path
            d="M22 44 Q30 28 38 42 T56 32"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="1 1"
          />
          <circle cx="56" cy="32" r="4" fill="#F9A8D4" />
          <rect x="46" y="54" width="14" height="5" rx="2" fill="#FFF" />
        </svg>
      );
    case 'bubble-wrap':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="10" y="12" width="60" height="56" rx="14" fill="#CFFAFE" stroke="#334155" strokeWidth="3" />
          {[24, 40, 56].map((cx) =>
            [26, 42, 56].map((cy) => (
              <g key={`${cx}-${cy}`}>
                <circle cx={cx} cy={cy} r="6.5" fill="#FFFFFF" fillOpacity="0.82" stroke="#0891B2" strokeWidth="2" />
                <circle cx={cx - 2} cy={cy - 2} r="1.8" fill="#FFFFFF" />
              </g>
            )),
          )}
        </svg>
      );
    case 'soap-carving':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="14" y="26" width="52" height="36" rx="12" fill="#F9A8D4" stroke="#334155" strokeWidth="3" />
          <path d="M22 34 H58" stroke="#FCE7F3" strokeWidth="4" strokeLinecap="round" />
          <path d="M22 44 H58" stroke="#FCE7F3" strokeWidth="4" strokeLinecap="round" />
          <path d="M52 14 Q62 20 56 30 Q50 38 62 42" fill="none" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
          <line x1="20" y1="16" x2="48" y2="28" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'zen-chime':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M16 42 Q16 64 40 64 Q64 64 64 42 Z" fill="#F59E0B" stroke="#334155" strokeWidth="3" strokeLinejoin="round" />
          <ellipse cx="40" cy="42" rx="24" ry="7" fill="#FDE68A" stroke="#334155" strokeWidth="3" />
          <line x1="54" y1="16" x2="44" y2="38" stroke="#78350F" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M20 28 Q40 14 60 28" fill="none" stroke="#0D9488" strokeWidth="2.5" strokeDasharray="3 4" />
        </svg>
      );
    case 'zen-sand':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="10" y="16" width="60" height="48" rx="10" fill="#FEF3C7" stroke="#92400E" strokeWidth="4" />
          <path d="M16 32 Q32 24 46 32 T64 32" fill="none" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 44 Q32 36 46 44 T64 44" fill="none" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 56 Q32 48 46 56 T64 56" fill="none" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="52" cy="36" rx="10" ry="7" fill="#64748B" stroke="#334155" strokeWidth="2.5" />
          <ellipse cx="32" cy="48" rx="7" ry="5" fill="#94A3B8" stroke="#334155" strokeWidth="2.5" />
        </svg>
      );
    case 'slime':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path
            d="M14 50 Q12 28 32 22 Q48 16 60 28 Q70 38 66 52 Q62 66 40 66 Q18 66 14 50 Z"
            fill="#F472B6"
            stroke="#334155"
            strokeWidth="3"
          />
          <ellipse cx="30" cy="34" rx="7" ry="3.5" transform="rotate(-20 30 34)" fill="#FBCFE8" />
          <circle cx="48" cy="44" r="4" fill="#FDE047" stroke="#334155" strokeWidth="2" />
          <circle cx="28" cy="50" r="3.5" fill="#7DD3FC" stroke="#334155" strokeWidth="2" />
          <circle cx="42" cy="54" r="2.5" fill="#FFF" />
        </svg>
      );
    case 'puzzles':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path
            d="M16 18 H38 V26 A4 4 0 1 1 38 34 V42 H16 Z"
            fill="#60A5FA"
            stroke="#334155"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M42 18 H64 V42 H54 A4 4 0 1 0 46 42 H42 V34 A4 4 0 1 0 42 26 Z"
            fill="#FBBF24"
            stroke="#334155"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M16 42 H38 V64 H16 Z"
            fill="#34D399"
            stroke="#334155"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M42 44 H46 A4 4 0 1 1 54 44 H64 V64 H42 Z"
            fill="#F472B6"
            stroke="#334155"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'transform-robot':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <line x1="40" y1="8" x2="40" y2="16" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="8" r="3" fill="#FBBF24" stroke="#334155" strokeWidth="2" />
          <rect x="26" y="16" width="28" height="18" rx="6" fill="#60A5FA" stroke="#334155" strokeWidth="3" />
          <rect x="31" y="21" width="18" height="7" rx="3" fill="#0F172A" />
          <circle cx="36" cy="24.5" r="2" fill="#38BDF8" />
          <circle cx="44" cy="24.5" r="2" fill="#38BDF8" />
          <rect x="22" y="36" width="36" height="24" rx="7" fill="#3B82F6" stroke="#334155" strokeWidth="3" />
          <polygon points="40,41 46,48 40,55 34,48" fill="#FDE047" stroke="#334155" strokeWidth="2" />
          <rect x="11" y="38" width="10" height="18" rx="4" fill="#F43F5E" stroke="#334155" strokeWidth="2.5" />
          <rect x="59" y="38" width="10" height="18" rx="4" fill="#F43F5E" stroke="#334155" strokeWidth="2.5" />
          <rect x="27" y="61" width="10" height="11" rx="3" fill="#94A3B8" stroke="#334155" strokeWidth="2.5" />
          <rect x="43" y="61" width="10" height="11" rx="3" fill="#94A3B8" stroke="#334155" strokeWidth="2.5" />
        </svg>
      );
    case 'domino':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <g transform="rotate(-18 22 48)">
            <rect x="14" y="26" width="16" height="36" rx="4" fill="#FFF" stroke="#334155" strokeWidth="3" />
            <circle cx="22" cy="36" r="2.5" fill="#F97316" />
            <circle cx="22" cy="52" r="2.5" fill="#334155" />
          </g>
          <g transform="rotate(-6 40 46)">
            <rect x="33" y="24" width="16" height="36" rx="4" fill="#FEF3C7" stroke="#334155" strokeWidth="3" />
            <circle cx="41" cy="34" r="2.5" fill="#334155" />
            <circle cx="41" cy="50" r="2.5" fill="#F97316" />
          </g>
          <rect x="52" y="24" width="16" height="36" rx="4" fill="#E0F2FE" stroke="#334155" strokeWidth="3" />
          <circle cx="60" cy="34" r="2.5" fill="#0EA5E9" />
          <circle cx="60" cy="50" r="2.5" fill="#334155" />
        </svg>
      );
    case 'koi-pond':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="#BAE6FD" stroke="#0284C7" strokeWidth="3" />
          <circle cx="40" cy="40" r="21" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 4" />
          <path
            d="M28 45 Q38 30 50 38 Q44 50 28 45 Z"
            fill="#FB923C"
            stroke="#334155"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M28 45 L20 40 L22 50 Z" fill="#FDBA74" stroke="#334155" strokeWidth="2" />
          <circle cx="56" cy="52" r="8" fill="#4ADE80" stroke="#166534" strokeWidth="2.2" />
          <circle cx="24" cy="26" r="4" fill="#F472B6" stroke="#334155" strokeWidth="2" />
        </svg>
      );
    case 'water-sort':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="16" y="20" width="14" height="44" rx="7" fill="#FFF" stroke="#334155" strokeWidth="2.8" />
          <path d="M18 46 H28 V57 A5 5 0 0 1 18 57 Z" fill="#A855F7" />
          <rect x="18" y="34" width="10" height="12" fill="#F43F5E" />
          <rect x="36" y="24" width="14" height="40" rx="7" fill="#FFF" stroke="#334155" strokeWidth="2.8" />
          <path d="M38 40 H48 V57 A5 5 0 0 1 38 57 Z" fill="#EC4899" />
          <rect x="55" y="26" width="14" height="38" rx="7" fill="#FFF" stroke="#334155" strokeWidth="2.8" />
          <path d="M57 44 H67 V57 A5 5 0 0 1 57 57 Z" fill="#FBBF24" />
          <path d="M22 10 L41 26" stroke="#EC4899" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'nut-sort':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="23" y="14" width="8" height="48" rx="3" fill="#CBD5E1" stroke="#334155" strokeWidth="2.5" />
          <rect x="49" y="14" width="8" height="48" rx="3" fill="#CBD5E1" stroke="#334155" strokeWidth="2.5" />
          <rect x="15" y="32" width="24" height="11" rx="4" fill="#F43F5E" stroke="#334155" strokeWidth="2.5" />
          <rect x="15" y="45" width="24" height="11" rx="4" fill="#38BDF8" stroke="#334155" strokeWidth="2.5" />
          <rect x="41" y="32" width="24" height="11" rx="4" fill="#38BDF8" stroke="#334155" strokeWidth="2.5" />
          <rect x="41" y="45" width="24" height="11" rx="4" fill="#F43F5E" stroke="#334155" strokeWidth="2.5" />
          <rect x="12" y="58" width="56" height="8" rx="4" fill="#94A3B8" stroke="#334155" strokeWidth="2.5" />
        </svg>
      );
    case 'wood-screw':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="14" y="16" width="52" height="18" rx="6" transform="rotate(24 40 25)" fill="#FBBF24" stroke="#78350F" strokeWidth="2.8" />
          <rect x="14" y="34" width="52" height="18" rx="6" transform="rotate(-24 40 43)" fill="#F59E0B" stroke="#78350F" strokeWidth="2.8" />
          <circle cx="30" cy="28" r="7" fill="#93C5FD" stroke="#334155" strokeWidth="2.5" />
          <path d="M27 28 H33 M30 25 V31" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="52" cy="40" r="6" fill="#E2E8F0" stroke="#334155" strokeWidth="2.5" />
          <circle cx="28" cy="56" r="5" fill="#78350F" opacity="0.55" />
        </svg>
      );
    case 'flow-connect':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="12" y="12" width="56" height="56" rx="12" fill="#FFF" stroke="#334155" strokeWidth="3" />
          <path d="M24 24 H48 V40" fill="none" stroke="#F43F5E" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 40 V56 H56 V24" fill="none" stroke="#10B981" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="6" fill="#F43F5E" stroke="#334155" strokeWidth="2" />
          <circle cx="48" cy="40" r="6" fill="#F43F5E" stroke="#334155" strokeWidth="2" />
          <circle cx="24" cy="40" r="6" fill="#10B981" stroke="#334155" strokeWidth="2" />
          <circle cx="56" cy="24" r="6" fill="#10B981" stroke="#334155" strokeWidth="2" />
        </svg>
      );
    case 'flower-petals':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <line x1="40" y1="36" x2="40" y2="62" stroke="#16A34A" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M26 58 H54 L50 70 H30 Z" fill="#F8FAFC" stroke="#334155" strokeWidth="2.8" strokeLinejoin="round" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse
              key={deg}
              cx="40"
              cy="19"
              rx="5.5"
              ry="12"
              fill="#FFFFFF"
              stroke="#334155"
              strokeWidth="2.2"
              transform={`rotate(${deg} 40 34)`}
            />
          ))}
          <circle cx="40" cy="34" r="9" fill="#FACC15" stroke="#334155" strokeWidth="2.5" />
        </svg>
      );
    case 'fruit-knife':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="44" r="21" fill="#FB923C" stroke="#334155" strokeWidth="3" />
          <circle cx="40" cy="44" r="15" fill="#FDE047" />
          <line x1="40" y1="44" x2="52" y2="32" stroke="#FB923C" strokeWidth="2" />
          <line x1="40" y1="44" x2="28" y2="32" stroke="#FB923C" strokeWidth="2" />
          <line x1="40" y1="44" x2="52" y2="56" stroke="#FB923C" strokeWidth="2" />
          <polygon points="40,12 45,38 35,38" fill="#BAE6FD" stroke="#334155" strokeWidth="2.5" />
          <rect x="37" y="38" width="6" height="14" rx="2" fill="#D97706" stroke="#334155" strokeWidth="2" />
        </svg>
      );
    case 'woodworking':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="10" y="24" width="60" height="24" rx="8" fill="#D97706" stroke="#334155" strokeWidth="2.8" />
          <path d="M24 24 Q34 36 24 48 H46 Q38 36 46 24 Z" fill="#FCD34D" stroke="#78350F" strokeWidth="2.2" />
          <rect x="46" y="42" width="8" height="26" rx="3" fill="#B45309" stroke="#334155" strokeWidth="2.5" />
          <polygon points="46,42 54,42 52,32 48,32" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
          <path d="M32 54 Q26 60 34 62" fill="none" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'fidget-shelf':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="10" y="14" width="60" height="52" rx="10" fill="#92400E" stroke="#334155" strokeWidth="3" />
          <line x1="12" y1="40" x2="68" y2="40" stroke="#78350F" strokeWidth="4" />
          <rect x="18" y="20" width="14" height="16" rx="3" fill="#EF4444" stroke="#334155" strokeWidth="2" />
          <circle cx="44" cy="28" r="8" fill="#38BDF8" stroke="#334155" strokeWidth="2" />
          <rect x="57" y="20" width="8" height="16" rx="2" fill="#FBBF24" stroke="#334155" strokeWidth="2" />
          <path d="M20 60 A10 10 0 0 1 40 60 Z" fill="#FACC15" stroke="#334155" strokeWidth="2" />
          <rect x="47" y="48" width="18" height="12" rx="3" fill="#4ADE80" stroke="#334155" strokeWidth="2" />
        </svg>
      );
    case 'matcha-whisk':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="44" r="26" fill="#E6DAC6" stroke="#7C6B56" strokeWidth="2.5" />
          <circle cx="40" cy="44" r="20" fill="#6BA652" stroke="#4F803A" strokeWidth="1.5" />
          <path d="M27 42 Q34 36 40 42 T53 42" fill="none" stroke="#DCFCE7" strokeWidth="3" strokeLinecap="round" />
          <circle cx="33" cy="36" r="2.2" fill="#ECFDF5" />
          <circle cx="47" cy="50" r="2.6" fill="#ECFDF5" />
          <rect x="48" y="14" width="8" height="16" rx="3" transform="rotate(24 52 22)" fill="#D9B472" stroke="#785A28" strokeWidth="1.5" />
          <path d="M44 28 L37 39 M48 30 L42 41 M51 32 L46 42" stroke="#E8C98F" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'boba-shake':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="41" y="8" width="6" height="44" rx="2" transform="rotate(10 44 26)" fill="#334155" />
          <polygon points="22,22 58,22 52,68 28,68" fill="#FEF3C7" stroke="#92400E" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="24,36 56,36 52,67 28,67" fill="#FDE68A" />
          <path d="M28 42 Q34 52 30 62 M40 38 Q46 50 42 62 M51 44 Q46 54 50 62" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <circle cx="34" cy="61" r="4" fill="#1C1917" />
          <circle cx="42" cy="62" r="4" fill="#1C1917" />
          <circle cx="48" cy="59" r="3.6" fill="#1C1917" />
          <circle cx="38" cy="55" r="3.8" fill="#1C1917" />
          <rect x="29" y="29" width="10" height="9" rx="2" fill="rgba(224,242,254,0.85)" stroke="#7DD3FC" strokeWidth="1" />
          <rect x="43" y="31" width="9" height="8" rx="2" fill="rgba(224,242,254,0.85)" stroke="#7DD3FC" strokeWidth="1" />
        </svg>
      );
    case 'pottery-wheel':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <ellipse cx="40" cy="62" rx="28" ry="7" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          <path d="M31 18 C31 28 21 34 22 47 C23 55 29 61 40 61 C51 61 57 55 58 47 C59 34 49 28 49 18 Z" fill="#C98A6B" stroke="#7C4A33" strokeWidth="2.2" />
          <ellipse cx="40" cy="18" rx="9" ry="3.5" fill="#7C4A33" />
          <path d="M27 42 Q40 46 53 42" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
          <path d="M29 33 Q40 36 51 33" fill="none" stroke="rgba(90,45,25,0.22)" strokeWidth="1.8" />
        </svg>
      );
    case 'fireworks-2027':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="10" y="10" width="60" height="60" rx="16" fill="#1E1B4B" stroke="#334155" strokeWidth="3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="40"
              y1="36"
              x2="40"
              y2="18"
              stroke={deg % 90 === 0 ? '#FBBF24' : '#FB7185'}
              strokeWidth="3"
              strokeLinecap="round"
              transform={`rotate(${deg} 40 36)`}
            />
          ))}
          <circle cx="40" cy="36" r="5" fill="#FEF08A" />
          <text x="40" y="62" textAnchor="middle" fill="#FDE047" fontSize="13" fontWeight="bold">
            2027
          </text>
        </svg>
      );
    case 'make-banh-mi':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <ellipse cx="40" cy="48" rx="30" ry="15" fill="#F59E0B" stroke="#78350F" strokeWidth="2.8" />
          <ellipse cx="40" cy="43" rx="28" ry="12" fill="#FCD34D" stroke="#92400E" strokeWidth="1.5" />
          <path d="M18 42 Q40 30 62 42" fill="#4ADE80" stroke="#15803D" strokeWidth="1.8" />
          <path d="M22 43 Q40 34 58 43" fill="#EF4444" stroke="#991B1B" strokeWidth="1.4" />
          <path d="M24 38 L30 34 M36 37 L42 33 M48 38 L54 34" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'fry-subjects':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="42" r="27" fill="#1E293B" stroke="#475569" strokeWidth="3" />
          <circle cx="40" cy="42" r="21" fill="#F59E0B" stroke="#D97706" strokeWidth="2" />
          <rect x="28" y="30" width="24" height="24" rx="7" fill="#FEF08A" stroke="#92400E" strokeWidth="2.2" transform="rotate(-8 40 42)" />
          <text x="40" y="47" textAnchor="middle" fill="#92400E" fontSize="14" fontWeight="bold">
            π
          </text>
          <circle cx="24" cy="30" r="3" fill="#FEF9C3" />
          <circle cx="56" cy="52" r="2.5" fill="#FEF9C3" />
          <circle cx="54" cy="28" r="2" fill="#FEF9C3" />
        </svg>
      );
  }
};
