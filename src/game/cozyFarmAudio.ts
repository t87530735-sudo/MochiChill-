// Procedural Cozy Lo-Fi Chill Radio & Nature ASMR Synthesizer (Zero external audio 404s)

class CozyFarmAudioEngine {
  private ctx: AudioContext | null = null;
  private radioGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private natureTimer: number | null = null;
  private playingRadio = false;
  private trackIdx = 0;
  private step = 0;
  private isNightRef = false;
  private isRainRef = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.radioGain = this.ctx.createGain();
      this.radioGain.gain.value = 0.16;
      this.radioGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setEnvironment(isNight: boolean, isRain: boolean): void {
    this.isNightRef = isNight;
    this.isRainRef = isRain;
  }

  public startRadio(trackIdx: number): void {
    this.trackIdx = ((trackIdx % 3) + 3) % 3;
    if (this.playingRadio) {
      this.step = 0;
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playingRadio = true;
    this.step = 0;

    // 3 Warm Lo-Fi Chord Progressions (Fmaj7 - Em7 - Dm7 - Cmaj7, etc.)
    const progressions = [
      [
        [349.23, 440, 523.25, 659.25],
        [329.63, 392, 493.88, 587.33],
        [293.66, 349.23, 440, 523.25],
        [261.63, 329.63, 392, 493.88],
      ],
      [
        [261.63, 329.63, 392, 493.88],
        [220, 261.63, 329.63, 392],
        [174.61, 220, 261.63, 329.63],
        [196, 246.94, 293.66, 349.23],
      ],
      [
        [293.66, 349.23, 440, 523.25],
        [392, 493.88, 587.33, 659.25],
        [329.63, 392, 493.88, 587.33],
        [220, 261.63, 329.63, 392],
      ],
    ];

    const melodies = [
      [659.25, 0, 587.33, 523.25, 440, 0, 523.25, 392],
      [523.25, 493.88, 0, 392, 440, 0, 329.63, 293.66],
      [587.33, 0, 523.25, 440, 392, 440, 0, 523.25],
    ];

    const tickMusic = () => {
      if (!this.playingRadio) return;
      const c = this.ensureContext();
      if (!c || !this.radioGain) return;
      const prog = progressions[this.trackIdx];
      const mel = melodies[this.trackIdx];
      const t = c.currentTime;

      // Play soft Rhodes chord every 2 steps
      if (this.step % 2 === 0) {
        const chord = prog[Math.floor(this.step / 2) % prog.length];
        for (const freq of chord) {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * 0.5, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.exponentialRampToValueAtTime(0.11, t + 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
          osc.connect(g);
          g.connect(this.radioGain);
          osc.start(t);
          osc.stop(t + 1.4);
        }
      }

      // Soft bell/kalimba lo-fi melody note
      const note = mel[this.step % mel.length];
      if (note > 0) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.09, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(g);
        g.connect(this.radioGain);
        osc.start(t);
        osc.stop(t + 0.6);
      }

      this.step += 1;
    };

    tickMusic();
    this.musicTimer = window.setInterval(tickMusic, 680);

    // Subtle nature ambient chirps (day birds / night crickets / soft rain)
    this.natureTimer = window.setInterval(() => {
      if (!this.playingRadio) return;
      const c = this.ensureContext();
      if (!c) return;
      const t = c.currentTime;
      if (this.isNightRef) {
        // Gentle cricket trill
        for (let i = 0; i < 3; i++) {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(4150 + i * 60, t + i * 0.08);
          g.gain.setValueAtTime(0.0005, t + i * 0.08);
          g.gain.exponentialRampToValueAtTime(0.012, t + i * 0.08 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.08 + 0.06);
          osc.connect(g);
          g.connect(c.destination);
          osc.start(t + i * 0.08);
          osc.stop(t + i * 0.08 + 0.065);
        }
      } else if (!this.isRainRef) {
        // Cheerful daytime songbird chirp
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1950, t);
        osc.frequency.exponentialRampToValueAtTime(2650, t + 0.09);
        osc.frequency.exponentialRampToValueAtTime(2200, t + 0.16);
        g.gain.setValueAtTime(0.0005, t);
        g.gain.exponentialRampToValueAtTime(0.018, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      }
    }, 3400);
  }

  public stopRadio(): void {
    this.playingRadio = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.natureTimer !== null) {
      window.clearInterval(this.natureTimer);
      this.natureTimer = null;
    }
  }

  public playSplash(): void {
    const c = this.ensureContext();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.14);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playHarvest(): void {
    const c = this.ensureContext();
    if (!c) return;
    const t = c.currentTime;
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.055);
      g.gain.setValueAtTime(0.07, t + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.18);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t + idx * 0.055);
      osc.stop(t + idx * 0.055 + 0.2);
    });
  }

  public playPetHappy(): void {
    const c = this.ensureContext();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(920, t + 0.12);
    g.gain.setValueAtTime(0.065, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  }
}

export const cozyAudio = new CozyFarmAudioEngine();
