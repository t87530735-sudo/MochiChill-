// Synthesized Web Audio chimes + tuned Web Speech API voice callouts for Block Blast

export type BlockBlastCallout =
  | 'Good!'
  | 'Great!'
  | 'Excellent!'
  | 'Amazing!'
  | 'Unbelievable!'
  | 'Perfect!'
  | 'Awesome!'
  | 'ALL CLEAR!';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

// Rising pentatonic/major-ish frequencies for Combo 1 -> Combo 12+
const COMBO_SEMITONES = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21];

export function playComboChime(combo: number, linesCleared: number): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const idx = Math.min(COMBO_SEMITONES.length - 1, Math.max(0, combo - 1));
  const baseFreq = 392 * Math.pow(2, COMBO_SEMITONES[idx] / 12); // starts around G4 and climbs

  // Bright bell shimmer rising with combo
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(baseFreq, now);
  osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.14);
  gain1.gain.setValueAtTime(0.001, now);
  gain1.gain.linearRampToValueAtTime(0.18, now + 0.015);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  osc1.connect(gain1);
  gain1.connect(ctx.destination);
  osc1.start(now);
  osc1.stop(now + 0.45);

  // Extra harmonic sparkle chords for multi-line clears
  const extraCount = Math.min(3, Math.max(1, linesCleared - 1));
  for (let i = 0; i < extraCount; i++) {
    const t = now + 0.045 * (i + 1);
    const freq = baseFreq * (i === 0 ? 1.5 : i === 1 ? 2 : 2.5);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  }
}

export function playAllClearFanfare(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6
  chord.forEach((freq, i) => {
    const t = now + i * 0.065;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = i % 2 === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.9);
  });
}

// Gentle ~3-second descending melancholic Game Over chime (NO voice, per spec)
export function playBlockBlastGameOverJingle(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes: Array<{f: number; t: number; d: number}> = [
    {f: 440.0, t: 0.0, d: 0.55},  // A4
    {f: 392.0, t: 0.48, d: 0.55}, // G4
    {f: 349.23, t: 0.98, d: 0.65}, // F4
    {f: 329.63, t: 1.52, d: 0.72}, // E4
    {f: 261.63, t: 2.08, d: 0.95}, // C4 gentle fade
  ];

  notes.forEach(({f, t, d}) => {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(f, now + t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.985, now + t + d);
    sub.frequency.setValueAtTime(f * 0.5, now + t);
    g.gain.setValueAtTime(0.001, now + t);
    g.gain.linearRampToValueAtTime(0.14, now + t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + t + d);
    osc.connect(g);
    sub.connect(g);
    g.connect(ctx.destination);
    osc.start(now + t);
    sub.start(now + t);
    osc.stop(now + t + d + 0.05);
    sub.stop(now + t + d + 0.05);
  });
}

function pickEnglishVoice(): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    return (
      voices.find((v) => v.lang === 'en-US' && /google|samantha|daniel|alex|natural/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith('en-US')) ||
      voices.find((v) => v.lang.startsWith('en')) ||
      null
    );
  } catch {
    return null;
  }
}

export function speakBlockBlastLine(callout: BlockBlastCallout, enabled = true): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  const config: Record<BlockBlastCallout, {text: string; pitch: number; rate: number; volume: number}> = {
    'Good!': {text: 'Good.', pitch: 0.92, rate: 0.96, volume: 0.9},
    'Great!': {text: 'Great!', pitch: 1.08, rate: 1.05, volume: 0.95},
    'Excellent!': {text: 'EX-cellent!', pitch: 1.18, rate: 0.96, volume: 1.0},
    'Amazing!': {text: 'Amaaazing!', pitch: 1.28, rate: 0.88, volume: 1.0},
    'Unbelievable!': {text: 'Unbelievable!', pitch: 0.78, rate: 0.84, volume: 1.0},
    'Perfect!': {text: 'Perfect!', pitch: 1.22, rate: 1.02, volume: 1.0},
    'Awesome!': {text: 'Awesome!', pitch: 1.2, rate: 1.04, volume: 1.0},
    'ALL CLEAR!': {text: 'Unbelievable! All clear!', pitch: 0.82, rate: 0.88, volume: 1.0},
  };

  const c = config[callout];
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(c.text);
    const voice = pickEnglishVoice();
    if (voice) utter.voice = voice;
    utter.lang = 'en-US';
    utter.pitch = c.pitch;
    utter.rate = c.rate;
    utter.volume = c.volume;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors on restricted devices
  }
}
