import React from 'react';
import type {ChallengeGameMode, OnlineGameType} from '../types/hub';
import {REAL_TEXTURES, type TextureKey} from '../data/textures';

export type ArenaGameKey = ChallengeGameMode | OnlineGameType;

const ARENA_TEXTURE_MAP: Record<ArenaGameKey, {tex: TextureKey; dark?: boolean}> = {
  'boat-race': {tex: 'waterCaustics'},
  'tree-climb': {tex: 'meadowGrass'},
  'camping-cozy': {tex: 'nightSky', dark: true},
  'farm-fish': {tex: 'meadowGrass'},
  'bubble-blitz': {tex: 'honedMarble'},
  'reaction-bell': {tex: 'walnutWood', dark: true},
  'matcha-foam': {tex: 'lightOak'},
  'fruit-slice': {tex: 'walnutWood', dark: true},
  chess: {tex: 'walnutWood', dark: true},
  xiangqi: {tex: 'lightOak'},
  caro: {tex: 'lightOak'},
  'word-chain': {tex: 'linenMat'},
  ludo: {tex: 'lightOak'},
  uno: {tex: 'darkSlate', dark: true},
  'truth-or-dare': {tex: 'linenMat'},
  'snake-vs-worm': {tex: 'darkSlate', dark: true},
  'paper-io': {tex: 'linenMat'},
  'blocky-race': {tex: 'darkSlate', dark: true},
  werewolf: {tex: 'nightSky', dark: true},
  'exploding-kittens': {tex: 'walnutWood', dark: true},
  'voxel-craft': {tex: 'meadowGrass'},
  'cozy-farm': {tex: 'meadowGrass'},
};

interface Props {
  id: ArenaGameKey;
  className?: string;
}

/**
 * Bộ biểu tượng đấu trường trên nền chất liệu chụp macro thực tế cho 8 trò Thách đấu 30s
 * và 4 trò Cờ & Nối từ Online (tổng 12 biểu tượng).
 */
export const ChallengeThumbnail: React.FC<Props> = ({id, className = 'w-12 h-12'}) => {
  const cfg = ARENA_TEXTURE_MAP[id] ?? {tex: 'linenMat' as TextureKey};
  return (
    <div
      className={`relative ${className} photo-thumb-backdrop rounded-2xl overflow-hidden flex items-center justify-center shrink-0 border border-slate-900/14 dark:border-white/15 [&_svg]:relative [&_svg]:z-10 [&_svg]:w-[88%] [&_svg]:h-[88%] [&_svg]:drop-shadow-[0_5px_9px_rgba(15,23,42,0.34)]`}
      style={{backgroundImage: `url(${REAL_TEXTURES[cfg.tex]})`}}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: cfg.dark
            ? 'radial-gradient(circle at 26% 18%, rgba(255,255,255,0.22) 0%, rgba(15,23,42,0.25) 60%, rgba(0,0,0,0.45) 100%)'
            : 'radial-gradient(circle at 26% 18%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 55%, rgba(15,23,42,0.16) 100%)',
        }}
      />
      {renderGraphic(id)}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/40 dark:ring-white/15"
      />
    </div>
  );
};

function renderGraphic(id: ArenaGameKey) {
  switch (id) {
    case 'boat-race':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="br-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id="br-hull" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="55%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#br-water)" />
          <path d="M12 52 Q26 44 40 52 T68 52" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M10 61 Q26 54 42 61 T70 61" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" strokeLinecap="round" />
          <line x1="20" y1="26" x2="60" y2="54" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="18" cy="25" rx="6" ry="3.5" transform="rotate(-35 18 25)" fill="#FDE047" />
          <path d="M40 16 Q54 32 48 54 Q40 60 32 54 Q26 32 40 16 Z" fill="url(#br-hull)" stroke="#FEF3C7" strokeWidth="1.5" />
          <ellipse cx="40" cy="40" rx="6" ry="9" fill="#451A03" />
          <circle cx="40" cy="39" r="5" fill="#FFFFFF" />
          <path d="M36 35 L34 30 L39 34 M44 35 L46 30 L41 34" fill="#FFFFFF" />
          <circle cx="62" cy="20" r="5" fill="#FDE047" />
        </svg>
      );
    case 'tree-climb':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="tc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#DCFCE7" />
            </linearGradient>
            <linearGradient id="tc-bark" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#5C3A21" />
              <stop offset="50%" stopColor="#A97142" />
              <stop offset="100%" stopColor="#4E2F18" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#tc-sky)" />
          <rect x="30" y="6" width="20" height="68" fill="url(#tc-bark)" />
          <rect x="46" y="28" width="22" height="7" rx="3.5" fill="#6E4223" />
          <circle cx="63" cy="26" r="10" fill="#16A34A" />
          <circle cx="58" cy="21" r="6" fill="#4ADE80" />
          <circle cx="22" cy="26" r="6.5" fill="#F59E0B" />
          <circle cx="20" cy="24" r="2.2" fill="#FEF08A" />
          <ellipse cx="22" cy="50" rx="8" ry="9" fill="#FFFFFF" stroke="#475569" strokeWidth="1.4" />
          <rect x="15" y="49" width="14" height="3.5" rx="1.5" fill="#F43F5E" />
          <circle cx="19" cy="46" r="1.4" fill="#0F172A" />
          <circle cx="24" cy="46" r="1.4" fill="#0F172A" />
        </svg>
      );
    case 'camping-cozy':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="cp-night" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#312E59" />
            </linearGradient>
            <radialGradient id="cp-glow" cx="0.5" cy="0.7" r="0.5">
              <stop offset="0%" stopColor="rgba(251,146,60,0.8)" />
              <stop offset="100%" stopColor="rgba(251,146,60,0)" />
            </radialGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#cp-night)" />
          <circle cx="54" cy="20" r="8" fill="#FEF08A" />
          <circle cx="58" cy="18" r="7" fill="#17223B" />
          <circle cx="48" cy="54" r="24" fill="url(#cp-glow)" />
          <polygon points="27,28 10,60 44,60" fill="#D97706" />
          <polygon points="27,36 18,60 36,60" fill="#FEF3C7" />
          <path d="M52 34 Q63 48 59 59 Q52 64 45 59 Q41 48 52 34 Z" fill="#EA580C" />
          <path d="M52 43 Q58 51 55 58 Q52 61 49 58 Q46 51 52 43 Z" fill="#FDE047" />
          <circle cx="24" cy="20" r="2" fill="#FEF08A" />
          <circle cx="38" cy="24" r="1.5" fill="#FEF08A" />
        </svg>
      );
    case 'farm-fish':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="ff-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#86EFAC" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
            <radialGradient id="ff-pond" cx="0.35" cy="0.35" r="0.7">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0369A1" />
            </radialGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#ff-bg)" />
          <rect x="13" y="20" width="24" height="40" rx="7" fill="#78350F" stroke="#FDE68A" strokeWidth="1.8" />
          <circle cx="25" cy="34" r="6" fill="#EF4444" />
          <ellipse cx="25" cy="27" rx="5" ry="2.2" fill="#22C55E" />
          <path d="M25 56 Q25 46 19 45 M25 56 Q25 46 31 45" stroke="#4ADE80" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <ellipse cx="55" cy="42" rx="15" ry="20" fill="url(#ff-pond)" stroke="#E7E5E4" strokeWidth="2.5" />
          <ellipse cx="55" cy="39" rx="4.5" ry="7.5" transform="rotate(20 55 39)" fill="#F97316" />
          <circle cx="52" cy="52" r="2.2" fill="#FACC15" />
        </svg>
      );
    case 'bubble-blitz':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="bb-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
            <radialGradient id="bb-orb" cx="0.3" cy="0.28" r="0.7">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#0284C7" />
            </radialGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#bb-bg)" />
          <circle cx="28" cy="28" r="12" fill="url(#bb-orb)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" />
          <circle cx="52" cy="28" r="12" fill="url(#bb-orb)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" />
          <circle cx="28" cy="52" r="12" fill="url(#bb-orb)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" />
          <circle cx="52" cy="52" r="11" fill="rgba(14,165,233,0.32)" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
        </svg>
      );
    case 'reaction-bell':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="rb-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <radialGradient id="rb-dome" cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </radialGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#rb-bg)" />
          <ellipse cx="40" cy="56" rx="22" ry="6" fill="#451A03" />
          <path d="M19 54 A21 21 0 0 1 61 54 Z" fill="url(#rb-dome)" />
          <rect x="35" y="25" width="10" height="7" rx="3" fill="#78350F" />
          <circle cx="40" cy="24" r="4" fill="#FDE047" />
          <path d="M22 22 L16 17 M58 22 L64 17 M40 14 V10" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'matcha-foam':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="mf-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5EFE4" />
              <stop offset="100%" stopColor="#D6C2A5" />
            </linearGradient>
            <radialGradient id="mf-tea" cx="0.4" cy="0.35" r="0.7">
              <stop offset="0%" stopColor="#BBF7D0" />
              <stop offset="60%" stopColor="#4D8B3A" />
              <stop offset="100%" stopColor="#264E1C" />
            </radialGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#mf-bg)" />
          <circle cx="40" cy="43" r="24" fill="#ECE2D0" stroke="#8C7A63" strokeWidth="2.5" />
          <circle cx="40" cy="43" r="18" fill="url(#mf-tea)" />
          <path d="M28 42 Q34 36 40 42 T52 42" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="50" y="13" width="7" height="16" rx="2.5" transform="rotate(24 53 21)" fill="#D9B472" stroke="#785A28" strokeWidth="1.2" />
        </svg>
      );
    case 'fruit-slice':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="fs-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A97142" />
              <stop offset="100%" stopColor="#6D4424" />
            </linearGradient>
            <radialGradient id="fs-orange" cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#C2410C" />
            </radialGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#fs-bg)" />
          <circle cx="40" cy="42" r="21" fill="url(#fs-orange)" stroke="#FEF3C7" strokeWidth="2" />
          <circle cx="40" cy="42" r="15" fill="#FDE047" />
          <line x1="25" y1="57" x2="56" y2="26" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="48" cy="19" rx="6" ry="3" transform="rotate(-25 48 19)" fill="#22C55E" />
        </svg>
      );
    case 'caro':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#FBF6EC" stroke="#C7B28E" strokeWidth="2.5" />
          <line x1="29" y1="14" x2="29" y2="66" stroke="#D4C3A3" strokeWidth="1.8" />
          <line x1="51" y1="14" x2="51" y2="66" stroke="#D4C3A3" strokeWidth="1.8" />
          <line x1="14" y1="29" x2="66" y2="29" stroke="#D4C3A3" strokeWidth="1.8" />
          <line x1="14" y1="51" x2="66" y2="51" stroke="#D4C3A3" strokeWidth="1.8" />
          <path d="M18 18 L24 24 M24 18 L18 24 M36 36 L44 44 M44 36 L36 44 M56 56 L62 62 M62 56 L56 62" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="21" r="6" fill="none" stroke="#E11D48" strokeWidth="3.6" />
          <circle cx="21" cy="59" r="6" fill="none" stroke="#E11D48" strokeWidth="3.6" />
        </svg>
      );
    case 'chess':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#5C3A21" />
          <rect x="14" y="14" width="26" height="26" rx="4" fill="#F0D9B5" />
          <rect x="40" y="14" width="26" height="26" rx="4" fill="#B58863" />
          <rect x="14" y="40" width="26" height="26" rx="4" fill="#B58863" />
          <rect x="40" y="40" width="26" height="26" rx="4" fill="#F0D9B5" />
          <text x="40" y="54" textAnchor="middle" fontSize="40" fill="#FFFFFF" stroke="#3E2615" strokeWidth="1.6">
            ♔
          </text>
        </svg>
      );
    case 'xiangqi':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <radialGradient id="xq-disc" cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="70%" stopColor="#F1DFBD" />
              <stop offset="100%" stopColor="#D5B884" />
            </radialGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#EED6A8" stroke="#8A5A2F" strokeWidth="3" />
          <circle cx="40" cy="40" r="24" fill="url(#xq-disc)" stroke="#B91C1C" strokeWidth="3" />
          <circle cx="40" cy="40" r="19" fill="none" stroke="#B91C1C" strokeWidth="1" />
          <text x="40" y="49" textAnchor="middle" fontSize="26" fontWeight="bold" fill="#B91C1C">
            帥
          </text>
        </svg>
      );
    case 'word-chain':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="wc-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EDE9FE" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#wc-bg)" />
          <rect x="13" y="18" width="38" height="20" rx="8" fill="#FFFFFF" />
          <text x="32" y="32" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#4C1D95">
            mèo
          </text>
          <rect x="29" y="43" width="38" height="20" rx="8" fill="#4C1D95" />
          <text x="48" y="57" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#FFFFFF">
            mèo con
          </text>
        </svg>
      );
    case 'ludo':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#FDE68A" stroke="#92400E" strokeWidth="2.5" />
          <rect x="14" y="14" width="22" height="22" rx="6" fill="#EF4444" />
          <rect x="44" y="14" width="22" height="22" rx="6" fill="#3B82F6" />
          <rect x="14" y="44" width="22" height="22" rx="6" fill="#22C55E" />
          <rect x="44" y="44" width="22" height="22" rx="6" fill="#F59E0B" />
          <circle cx="40" cy="40" r="10" fill="#FFFDF5" stroke="#78350F" strokeWidth="2" />
          <text x="40" y="45" textAnchor="middle" fontSize="12">🎲</text>
        </svg>
      );
    case 'uno':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#1E293B" />
          <rect x="16" y="16" width="30" height="44" rx="7" transform="rotate(-10 31 38)" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2.5" />
          <rect x="34" y="18" width="30" height="44" rx="7" transform="rotate(10 49 40)" fill="#EAB308" stroke="#FFFFFF" strokeWidth="2.5" />
          <text x="48" y="46" textAnchor="middle" fontSize="13" fontWeight="900" fill="#0F172A">UNO</text>
        </svg>
      );
    case 'truth-or-dare':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#F5EFE6" stroke="#8C6239" strokeWidth="2.5" />
          <rect x="12" y="18" width="28" height="44" rx="8" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="40" y="18" width="28" height="44" rx="8" fill="#EA580C" stroke="#FFFFFF" strokeWidth="2" />
          <text x="26" y="46" textAnchor="middle" fontSize="17">💙</text>
          <text x="54" y="46" textAnchor="middle" fontSize="17">🔥</text>
        </svg>
      );
    case 'snake-vs-worm':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#0F172A" stroke="#334155" strokeWidth="2.5" />
          <path d="M18 52 Q28 24 44 40 T60 28" fill="none" stroke="#E11D48" strokeWidth="10" strokeLinecap="round" />
          <circle cx="60" cy="28" r="7" fill="#FB7185" />
          <circle cx="62" cy="26" r="1.8" fill="#FFFFFF" />
          <circle cx="62" cy="30" r="1.8" fill="#FFFFFF" />
          <circle cx="24" cy="24" r="3.5" fill="#FDE047" />
          <circle cx="48" cy="58" r="4" fill="#34D399" />
        </svg>
      );
    case 'werewolf':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#1E1B4B" stroke="#818CF8" strokeWidth="2.5" />
          <circle cx="40" cy="30" r="15" fill="#FEF3C7" />
          <circle cx="46" cy="26" r="12" fill="#1E1B4B" />
          <text x="40" y="59" textAnchor="middle" fontSize="22">🐺</text>
        </svg>
      );
    case 'exploding-kittens':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#7C2D12" stroke="#FB923C" strokeWidth="2.5" />
          <text x="40" y="42" textAnchor="middle" fontSize="28">💣</text>
          <text x="40" y="64" textAnchor="middle" fontSize="14" fontWeight="900" fill="#FED7AA">MEOW!</text>
        </svg>
      );
    case 'paper-io':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <rect x="6" y="6" width="68" height="68" rx="18" fill="#F6F4EF" stroke="#CBD5E1" strokeWidth="2.5" />
          <rect x="14" y="14" width="28" height="28" rx="6" fill="#FDA4AF" />
          <rect x="40" y="38" width="26" height="28" rx="6" fill="#BAE6FD" />
          <path d="M40 28 H54 V40" fill="none" stroke="#E11D48" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="47" y="33" width="14" height="14" rx="4" fill="#E11D48" stroke="#9F1239" strokeWidth="1.8" />
        </svg>
      );
    case 'blocky-race':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="bk-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#bk-sky)" />
          <polygon points="10,68 28,36 52,36 70,68" fill="#334155" />
          <line x1="40" y1="38" x2="40" y2="66" stroke="#FFFFFF" strokeWidth="2.4" strokeDasharray="5 4" />
          <rect x="26" y="42" width="28" height="14" rx="4" fill="#EF4444" stroke="#991B1B" strokeWidth="1.8" />
          <rect x="33" y="32" width="14" height="11" rx="3" fill="#FDE68A" />
          <rect x="32" y="29" width="16" height="6" rx="2" fill="#DC2626" />
          <circle cx="25" cy="54" r="5" fill="#0F172A" />
          <circle cx="55" cy="54" r="5" fill="#0F172A" />
          <rect x="52" y="15" width="14" height="14" rx="3" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="59" y="26" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">?</text>
        </svg>
      );
    case 'voxel-craft':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="vc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#vc-sky)" />
          <polygon points="40,18 62,30 40,42 18,30" fill="#4ADE80" stroke="#14532D" strokeWidth="1.5" />
          <polygon points="18,30 40,42 40,64 18,52" fill="#B45309" stroke="#451A03" strokeWidth="1.5" />
          <polygon points="62,30 40,42 40,64 62,52" fill="#92400E" stroke="#451A03" strokeWidth="1.5" />
          <circle cx="56" cy="20" r="6" fill="#FDE047" stroke="#EA580C" strokeWidth="1.5" />
        </svg>
      );
    case 'cozy-farm':
      return (
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="cf-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#86EFAC" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="68" height="68" rx="18" fill="url(#cf-sky)" />
          <path d="M8 52 Q40 44 72 52 L72 72 Q40 74 8 72 Z" fill="#4ADE80" />
          <rect x="16" y="34" width="24" height="22" rx="4" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.6" />
          <polygon points="12,35 28,20 44,35" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.6" />
          <rect x="24" y="43" width="8" height="13" rx="2" fill="#78350F" />
          <ellipse cx="56" cy="56" rx="13" ry="8" fill="#38BDF8" stroke="#D97706" strokeWidth="2" />
          <circle cx="59" cy="18" r="5.5" fill="#FDE047" />
        </svg>
      );
  }
}
