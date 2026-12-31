import React, {useState} from 'react';
import {Hand, Heart, Send, Sparkles, Utensils, X} from 'lucide-react';
import type {ZooSpeciesSpec} from '../../data/saigonZooData';
import type {AnimalAINeedSnapshot} from '../../data/zooEthologyAI';
import type {Language} from '../../utils/i18n';

export type AnimalReactionAnim = 'happy' | 'curious' | 'roar' | 'play' | 'sleepy' | 'eat';

export interface AnimalChatEntry {
  role: 'player' | 'animal';
  text: string;
  mood?: string;
}

interface ZooAnimalAIPanelProps {
  species: ZooSpeciesSpec;
  playerName: string;
  language: Language;
  timeOfDay: 'morning' | 'noon' | 'sunset';
  weather: 'clear' | 'rain';
  hasFavoriteFood: boolean;
  favoriteFoodLabel: string;
  favoriteFoodEmoji: string;
  liveStatus?: AnimalAINeedSnapshot | null;
  dietLabel?: string;
  onClose: () => void;
  onFeed: () => void;
  onTriggerAnim: (anim: AnimalReactionAnim, label: string) => void;
}

export const ZooAnimalAIPanel: React.FC<ZooAnimalAIPanelProps> = ({
  species,
  playerName,
  language,
  timeOfDay,
  weather,
  hasFavoriteFood,
  favoriteFoodLabel,
  favoriteFoodEmoji,
  liveStatus,
  dietLabel,
  onClose,
  onFeed,
  onTriggerAnim,
}) => {
  const isEn = language === 'en';
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mood, setMood] = useState<string>(isEn ? 'Curious' : 'Tò mò');
  const [history, setHistory] = useState<AnimalChatEntry[]>([
    {
      role: 'animal',
      text: isEn
        ? `Hello ${playerName}! I'm ${species.name} (${species.scientific}). Ask me anything, wave, pet, or feed me ${favoriteFoodEmoji}!`
        : `Chào ${playerName}! Mình là ${species.name} (${species.scientific}). Hãy hỏi chuyện, vẫy tay, vuốt ve hoặc cho mình ăn ${favoriteFoodEmoji} nhé!`,
      mood: isEn ? 'Friendly' : 'Thân thiện',
    },
  ]);

  const askAnimalAI = async (message: string, action?: 'wave' | 'pet' | 'feed') => {
    const trimmed = message.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setHistory((prev) => [...prev.slice(-10), {role: 'player', text: trimmed}]);

    try {
      const resp = await fetch('/api/zoo/animal-ai', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          speciesId: species.id,
          speciesName: species.name,
          scientific: species.scientific,
          fact: species.fact,
          biome: species.biome,
          rarity: species.rarity,
          temperament: species.temperament,
          foodName: favoriteFoodLabel,
          playerName,
          message: trimmed,
          action: action ?? 'chat',
          lang: language,
          timeOfDay,
          weather,
          recentHistory: history.slice(-6).map((h) => ({role: h.role, text: h.text})),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || (isEn ? 'AI service unavailable' : 'Không thể kết nối AI lúc này'));
      }
      const reply = String(data.reply || '...');
      const nextMood = String(data.mood || (isEn ? 'Happy' : 'Vui vẻ'));
      const anim = (['happy', 'curious', 'roar', 'play', 'sleepy', 'eat'].includes(data.animation)
        ? data.animation
        : 'happy') as AnimalReactionAnim;

      setMood(nextMood);
      setHistory((prev) => [...prev.slice(-11), {role: 'animal', text: reply, mood: nextMood}]);
      onTriggerAnim(anim, nextMood);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setHistory((prev) => [
        ...prev.slice(-11),
        {
          role: 'animal',
          text: isEn ? `⚠️ ${msg}` : `⚠️ ${msg}`,
          mood: isEn ? 'Offline' : 'Lỗi kết nối',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pointer-events-auto absolute bottom-4 right-4 z-[85] w-[min(360px,calc(100vw-24px))] rounded-3xl bg-slate-950/92 backdrop-blur-xl border border-emerald-400/40 text-white shadow-2xl overflow-hidden flex flex-col max-h-[68vh]">
      {/* Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-emerald-900/90 to-teal-900/90 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-2xl">{species.emoji}</span>
          <div className="min-w-0">
            <p className="text-sm font-black truncate leading-tight flex items-center gap-1.5">
              {species.name}
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[9px] font-black text-amber-200">
                AI 3D
              </span>
            </p>
            <p className="text-[10px] text-emerald-200 truncate">
              {species.scientific} · {mood}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          aria-label={isEn ? 'Close' : 'Đóng'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Autonomous Ethology AI Live Status */}
      {liveStatus && (
        <div className="px-3 py-2 border-b border-slate-800/90 bg-slate-900/80 space-y-1.5 text-[10px]">
          <div className="flex items-center justify-between gap-2 text-emerald-200 font-bold">
            <span className="truncate">🌿 {isEn ? liveStatus.labelEn : liveStatus.labelVi}</span>
            {dietLabel && <span className="text-[9px] text-amber-300 shrink-0">{dietLabel}</span>}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <div className="flex justify-between text-[9px] text-slate-300">
                <span>🍖 {isEn ? 'Fullness' : 'Độ no'}</span>
                <span className="tabular-nums">{Math.round(liveStatus.hunger)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-0.5">
                <div className="h-full bg-amber-400" style={{width: `${Math.round(liveStatus.hunger)}%`}} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[9px] text-slate-300">
                <span>💧 {isEn ? 'Hydration' : 'Nước'}</span>
                <span className="tabular-nums">{Math.round(liveStatus.thirst)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-0.5">
                <div className="h-full bg-sky-400" style={{width: `${Math.round(liveStatus.thirst)}%`}} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[9px] text-slate-300">
                <span>⚡ {isEn ? 'Energy' : 'Năng lượng'}</span>
                <span className="tabular-nums">{Math.round(liveStatus.energy)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mt-0.5">
                <div className="h-full bg-emerald-400" style={{width: `${Math.round(liveStatus.energy)}%`}} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3D Physical Action Bar */}
      <div className="px-3 py-2 border-b border-slate-800 grid grid-cols-3 gap-1.5 text-[11px]">
        <button
          type="button"
          onClick={() => {
            onTriggerAnim('curious', isEn ? 'Waving back!' : 'Vẫy chào lại!');
            void askAnimalAI(isEn ? '*Waves hello cheerfully*' : '*Vẫy tay chào bạn thật tươi*', 'wave');
          }}
          disabled={loading}
          className="rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 py-1.5 font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Hand className="w-3.5 h-3.5 text-sky-300" />
          {isEn ? 'Wave' : 'Vẫy tay'}
        </button>
        <button
          type="button"
          onClick={() => {
            onTriggerAnim('play', isEn ? 'Loves petting!' : 'Thích được vuốt ve!');
            void askAnimalAI(isEn ? '*Gently pets and praises you*' : '*Vuốt ve nhẹ nhàng và khen bạn đáng yêu*', 'pet');
          }}
          disabled={loading}
          className="rounded-xl bg-pink-500/20 hover:bg-pink-500/35 border border-pink-400/40 py-1.5 font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Heart className="w-3.5 h-3.5 text-pink-300" />
          {isEn ? 'Pet' : 'Vuốt ve'}
        </button>
        <button
          type="button"
          onClick={() => {
            if (hasFavoriteFood) {
              onFeed();
              onTriggerAnim('eat', isEn ? 'Yummy!' : 'Ngon tuyệt!');
              void askAnimalAI(
                isEn ? `*Feeds you delicious ${favoriteFoodLabel}*` : `*Cho bạn ăn ${favoriteFoodLabel} thơm ngon*`,
                'feed',
              );
            } else {
              onTriggerAnim('curious', isEn ? 'Hungry!' : 'Đang thèm ăn!');
              void askAnimalAI(
                isEn
                  ? `I don't have ${favoriteFoodLabel} in my backpack yet!`
                  : `Trong ba lô mình chưa có ${favoriteFoodLabel} mất rồi!`,
                'feed',
              );
            }
          }}
          disabled={loading}
          className="rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 py-1.5 font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Utensils className="w-3.5 h-3.5 text-amber-300" />
          {hasFavoriteFood ? (isEn ? 'Feed' : 'Cho ăn') : `${favoriteFoodEmoji}`}
        </button>
      </div>

      {/* Chat Log */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2 text-xs min-h-[120px] max-h-[240px]">
        {history.map((h, i) => (
          <div
            key={i}
            className={`flex ${h.role === 'player' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] px-3 py-2 rounded-2xl leading-relaxed ${
                h.role === 'player'
                  ? 'bg-emerald-600 text-white rounded-br-sm'
                  : 'bg-slate-800 border border-slate-700 text-slate-100 rounded-bl-sm'
              }`}
            >
              {h.role === 'animal' && (
                <span className="text-[10px] font-black text-emerald-300 flex items-center gap-1 mb-0.5">
                  <Sparkles className="w-3 h-3" /> {species.name}
                </span>
              )}
              {h.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="text-[11px] text-emerald-300 animate-pulse flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {isEn ? `${species.name} is thinking...` : `${species.name} đang suy nghĩ...`}
          </div>
        )}
      </div>

      {/* Free-text AI Chat input */}
      <form
        className="p-2.5 border-t border-slate-800 bg-slate-900 flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          const msg = input.trim();
          if (!msg || loading) return;
          setInput('');
          void askAnimalAI(msg);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={220}
          placeholder={isEn ? `Talk to ${species.name}...` : `Trò chuyện với ${species.name}...`}
          className="flex-1 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 outline-none px-3 py-1.5 text-xs text-white"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 px-3 flex items-center justify-center cursor-pointer"
          aria-label={isEn ? 'Send' : 'Gửi'}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
