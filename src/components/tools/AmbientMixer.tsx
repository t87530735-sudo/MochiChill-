import React, {useCallback, useEffect, useRef, useState} from 'react';
import {CloudRain, Flame, Moon, Volume2, VolumeX, Waves, Wind} from 'lucide-react';

type LayerId = 'rain' | 'waves' | 'fire' | 'wind' | 'brown';

interface LayerMeta {
  id: LayerId;
  label: string;
  desc: string;
  color: string;
  icon: React.ReactNode;
}

const LAYERS: LayerMeta[] = [
  {id: 'rain', label: 'Mưa rơi', desc: 'Tiếng mưa đều êm trên mái kính', color: '#0EA5E9', icon: <CloudRain className="w-4 h-4" />},
  {id: 'waves', label: 'Sóng biển', desc: 'Sóng vỗ bờ nhịp chậm dịu mắt', color: '#06B6D4', icon: <Waves className="w-4 h-4" />},
  {id: 'fire', label: 'Lửa trại', desc: 'Hơi ấm và tiếng củi cháy nhẹ', color: '#F97316', icon: <Flame className="w-4 h-4" />},
  {id: 'wind', label: 'Gió rừng', desc: 'Gió thổi rì rào qua tán lá', color: '#10B981', icon: <Wind className="w-4 h-4" />},
  {id: 'brown', label: 'Tiếng ồn nâu', desc: 'Âm trầm giúp tập trung sâu', color: '#8B5CF6', icon: <Moon className="w-4 h-4" />},
];

const PRESETS: Array<{label: string; values: Record<LayerId, number>}> = [
  {label: 'Học bài tập trung', values: {rain: 45, waves: 0, fire: 0, wind: 20, brown: 40}},
  {label: 'Đêm ngủ ngon', values: {rain: 55, waves: 40, fire: 15, wind: 0, brown: 30}},
  {label: 'Cắm trại rừng thông', values: {rain: 0, waves: 0, fire: 65, wind: 45, brown: 10}},
];

function createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  if (type === 'white') {
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  } else if (type === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
  } else {
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }
  }
  return buffer;
}

export const AmbientMixer: React.FC = () => {
  const [levels, setLevels] = useState<Record<LayerId, number>>({
    rain: 0,
    waves: 0,
    fire: 0,
    wind: 0,
    brown: 0,
  });

  const ctxRef = useRef<AudioContext | null>(null);
  const gainsRef = useRef<Partial<Record<LayerId, GainNode>>>({});
  const sourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const lfosRef = useRef<OscillatorNode[]>([]);

  const ensureAudioEngine = useCallback(() => {
    if (ctxRef.current) {
      if (ctxRef.current.state === 'suspended') {
        void ctxRef.current.resume();
      }
      return ctxRef.current;
    }

    const AudioCtx = window.AudioContext || (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    const whiteBuf = createNoiseBuffer(ctx, 'white');
    const pinkBuf = createNoiseBuffer(ctx, 'pink');
    const brownBuf = createNoiseBuffer(ctx, 'brown');

    const attachLayer = (
      id: LayerId,
      buf: AudioBuffer,
      filterType: BiquadFilterType,
      freq: number,
      q: number,
      lfo?: {rate: number; depth: number},
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      if (lfo) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = lfo.rate;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = lfo.depth;
        osc.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        osc.start();
        lfosRef.current.push(osc);
      }

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      sourcesRef.current.push(src);
      gainsRef.current[id] = gain;
    };

    attachLayer('rain', whiteBuf, 'bandpass', 1800, 0.55);
    attachLayer('waves', pinkBuf, 'lowpass', 360, 0.8, {rate: 0.14, depth: 200});
    attachLayer('fire', brownBuf, 'bandpass', 620, 0.9, {rate: 2.3, depth: 180});
    attachLayer('wind', pinkBuf, 'bandpass', 520, 1.3, {rate: 0.19, depth: 260});
    attachLayer('brown', brownBuf, 'lowpass', 240, 0.7);

    return ctx;
  }, []);

  const applyLevel = useCallback(
    (id: LayerId, val: number) => {
      const ctx = val > 0 ? ensureAudioEngine() : ctxRef.current;
      const gain = gainsRef.current[id];
      if (ctx && gain) {
        const target = (val / 100) * (id === 'rain' ? 0.25 : id === 'brown' ? 0.42 : 0.45);
        gain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      }
    },
    [ensureAudioEngine],
  );

  const handleChange = (id: LayerId, val: number) => {
    setLevels((prev) => ({...prev, [id]: val}));
    applyLevel(id, val);
  };

  const applyPreset = (values: Record<LayerId, number>) => {
    setLevels(values);
    (Object.keys(values) as LayerId[]).forEach((k) => applyLevel(k, values[k]));
  };

  const stopAll = () => {
    const zero: Record<LayerId, number> = {rain: 0, waves: 0, fire: 0, wind: 0, brown: 0};
    applyPreset(zero);
  };

  useEffect(() => {
    return () => {
      sourcesRef.current.forEach((s) => {
        try {
          s.stop();
        } catch {
          // ignore
        }
      });
      lfosRef.current.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      if (ctxRef.current) {
        void ctxRef.current.close();
      }
    };
  }, []);

  const anyActive = Object.values(levels).some((v) => v > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold font-display text-[var(--text-primary)]">
            Bàn trộn âm thanh nền thư giãn
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Phối nhiều lớp âm thanh tự nhiên tổng hợp trực tiếp — không tốn mạng, hoạt động ngoại tuyến.
          </p>
        </div>

        <button
          type="button"
          onClick={stopAll}
          disabled={!anyActive}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer disabled:opacity-40"
        >
          {anyActive ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>Tắt tất cả</span>
        </button>
      </div>

      {/* Quick presets */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p.values)}
            className="rounded-full bg-[var(--accent-soft)] hover:opacity-85 text-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-bold cursor-pointer transition"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {LAYERS.map((layer) => {
          const val = levels[layer.id];
          return (
            <div
              key={layer.id}
              className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-cartoon)] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    style={{backgroundColor: `${layer.color}22`, color: layer.color}}
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  >
                    {layer.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                      {layer.label}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{layer.desc}</p>
                  </div>
                </div>
                <span className="text-xs font-extrabold tabular-nums text-[var(--text-secondary)]">
                  {val}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={val}
                onChange={(e) => handleChange(layer.id, Number(e.target.value))}
                aria-label={`Âm lượng ${layer.label}`}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
