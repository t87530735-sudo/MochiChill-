import {AmbientMode} from '../types/hub';

// Bộ tổng hợp âm thanh ASMR thời gian thực bằng Web Audio API
// Tích hợp DynamicsCompressor để âm thanh to rõ, giàu chi tiết mà không bị vỡ tiếng

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private roomConvolver: ConvolverNode | null = null;
  private roomSendGain: GainNode | null = null;
  private muted: boolean = false;
  private volume: number = 0.9;
  private hapticsEnabled: boolean = true;

  private ambientMode: AmbientMode = 'off';
  private ambientNodes: {
    source?: AudioBufferSourceNode;
    sourceR?: AudioBufferSourceNode;
    lfo?: OscillatorNode;
    gain?: GainNode;
    dropletTimer?: ReturnType<typeof setInterval>;
  } = {};

  private violinVoice: {
    osc: OscillatorNode;
    oscSub: OscillatorNode;
    lfo: OscillatorNode;
    gain: GainNode;
    filter: BiquadFilterNode;
  } | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.ensureContext();
        if (this.ctx && this.ctx.state === 'running') {
          window.removeEventListener('pointerdown', unlock, true);
          window.removeEventListener('keydown', unlock, true);
        }
      };
      window.addEventListener('pointerdown', unlock, {capture: true, passive: true});
      window.addEventListener('keydown', unlock, {capture: true, passive: true});
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume * 1.45;

        // Tổng hợp phòng vang gỗ ấm tự nhiên (Stereo Convolution Reverb)
        this.roomConvolver = this.ctx.createConvolver();
        this.roomConvolver.buffer = this.createRoomImpulse(1.05, 3.2);
        const roomTone = this.ctx.createBiquadFilter();
        roomTone.type = 'lowpass';
        roomTone.frequency.value = 4200;

        this.roomSendGain = this.ctx.createGain();
        this.roomSendGain.gain.value = 0.28;

        this.masterGain.connect(this.compressor);
        this.masterGain.connect(this.roomSendGain);
        this.roomSendGain.connect(this.roomConvolver);
        this.roomConvolver.connect(roomTone);
        roomTone.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createRoomImpulse(durationSec: number, decayRate: number): AudioBuffer {
    const sr = this.ctx!.sampleRate;
    const len = Math.floor(sr * durationSec);
    const impulse = this.ctx!.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decayRate);
        // Phản xạ sớm (early reflections) tạo cảm giác phòng ấm thực tế
        const earlyBoost = i < sr * 0.03 ? 1.35 : 1.0;
        data[i] = (Math.random() * 2 - 1) * env * earlyBoost * 0.52;
      }
    }
    return impulse;
  }

  private getDest(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return null;
    return this.masterGain;
  }

  private createPannedDest(pan?: number): AudioNode | null {
    const dest = this.getDest();
    if (!dest || !this.ctx) return null;
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      const targetPan = typeof pan === 'number' ? Math.max(-0.85, Math.min(0.85, pan)) : (Math.random() - 0.5) * 0.36;
      panner.pan.setValueAtTime(targetPan, this.ctx.currentTime);
      panner.connect(dest);
      return panner;
    }
    return dest;
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * durationSec));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  // Tiếng chạm UI gỗ/sứ siêu nhẹ, chân thực
  public playUiTap(pitch = 1) {
    const dest = this.createPannedDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(210 * pitch, now + 0.028);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume * 1.45, this.ctx.currentTime, 0.025);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume * 1.45, this.ctx.currentTime, 0.025);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setHapticsEnabled(enabled: boolean) {
    this.hapticsEnabled = enabled;
  }

  public vibrate(pattern: number | number[] = 12) {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Bỏ qua nếu không hỗ trợ
      }
    }
  }

  // Tiếng ồn nền thư giãn Stereo 3D (Mưa rơi lách tách / Sóng biển vỗ bờ)
  public setAmbientMode(mode: AmbientMode) {
    this.ambientMode = mode;
    this.stopAmbient();
    if (mode === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const makePinkChannel = () => {
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
        b6 = white * 0.115926;
      }
      return buffer;
    };

    const srcL = ctx.createBufferSource();
    srcL.buffer = makePinkChannel();
    srcL.loop = true;

    const srcR = ctx.createBufferSource();
    srcR.buffer = makePinkChannel();
    srcR.loop = true;

    const ambGain = ctx.createGain();
    const filterL = ctx.createBiquadFilter();
    const filterR = ctx.createBiquadFilter();

    if (mode === 'rain') {
      filterL.type = 'bandpass';
      filterL.frequency.value = 1280;
      filterL.Q.value = 0.45;
      filterR.type = 'bandpass';
      filterR.frequency.value = 1520;
      filterR.Q.value = 0.48;
      ambGain.gain.value = 0.38;

      // Giọt mưa rơi nhẹ ngẫu nhiên ngoài cửa sổ tạo độ chân thực sống động
      const dropletTimer = setInterval(() => {
        if (this.muted || !this.ctx || !this.masterGain || this.ambientMode !== 'rain') return;
        if (Math.random() > 0.65) return;
        const now = this.ctx.currentTime;
        const dOsc = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        const f = 900 + Math.random() * 1400;
        dOsc.type = 'sine';
        dOsc.frequency.setValueAtTime(f, now);
        dOsc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.045);
        dGain.gain.setValueAtTime(0.001, now);
        dGain.gain.linearRampToValueAtTime(0.04 + Math.random() * 0.04, now + 0.005);
        dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        const dest = this.createPannedDest((Math.random() - 0.5) * 1.5);
        if (dest) {
          dOsc.connect(dGain);
          dGain.connect(dest);
          dOsc.start(now);
          dOsc.stop(now + 0.07);
        }
      }, 360);
      this.ambientNodes.dropletTimer = dropletTimer;
    } else {
      filterL.type = 'lowpass';
      filterL.frequency.value = 480;
      filterR.type = 'lowpass';
      filterR.frequency.value = 540;
      ambGain.gain.value = 0.32;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.13;
      lfoGain.gain.value = 0.24;
      lfo.connect(lfoGain);
      lfoGain.connect(ambGain.gain);
      lfo.start();
      this.ambientNodes.lfo = lfo;
    }

    if (typeof ctx.createStereoPanner === 'function') {
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      panL.pan.value = -0.68;
      panR.pan.value = 0.68;
      srcL.connect(filterL);
      filterL.connect(panL);
      panL.connect(ambGain);
      srcR.connect(filterR);
      filterR.connect(panR);
      panR.connect(ambGain);
    } else {
      srcL.connect(filterL);
      filterL.connect(ambGain);
      srcR.connect(filterR);
      filterR.connect(ambGain);
    }

    ambGain.connect(this.masterGain);
    srcL.start();
    srcR.start();
    this.ambientNodes.source = srcL;
    this.ambientNodes.sourceR = srcR;
    this.ambientNodes.gain = ambGain;
  }

  public getAmbientMode(): AmbientMode {
    return this.ambientMode;
  }

  private stopAmbient() {
    if (this.ambientNodes.dropletTimer) {
      clearInterval(this.ambientNodes.dropletTimer);
    }
    try {
      this.ambientNodes.source?.stop();
      this.ambientNodes.sourceR?.stop();
      this.ambientNodes.lfo?.stop();
    } catch {
      // ignore
    }
    this.ambientNodes = {};
  }

  // 1. Pop It: tiếng bật màng silicon giòn rõ cộng hưởng khoang khí (stereo + reverb)
  public playPop(pitchOffset = 0, reverse = false) {
    const dest = this.createPannedDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const jitter = (Math.random() - 0.5) * 32;
    const startFreq = (reverse ? 390 : 185) + pitchOffset * 18 + jitter;
    const endFreq = reverse ? startFreq * 2.15 : startFreq * 2.9;

    // Thân tiếng pop tròn giàu lực
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.036);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.66, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.088);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.095);

    // Cộng hưởng khoang dưới silicon
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(startFreq * 0.55, now);
    sub.frequency.exponentialRampToValueAtTime(95, now + 0.04);
    subG.gain.setValueAtTime(0.2, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    sub.connect(subG);
    subG.connect(dest);
    sub.start(now);
    sub.stop(now + 0.05);

    // Tiếng bật màng ngắn (crisp transient click)
    const buf = this.createNoiseBuffer(0.022);
    if (buf) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = reverse ? 1950 : 1480;
      flt.Q.value = 1.9;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.32, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.021);
      noise.connect(flt);
      flt.connect(nGain);
      nGain.connect(dest);
      noise.start(now);
    }
  }

  // 2. Squishy: tiếng bóp mềm rõ rệt + xì hơi bọt khí chân thực
  public playSquish(compress = true, material: 'foam' | 'rubber' | 'slime' = 'foam') {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = material === 'slime' ? 'sine' : 'triangle';

    if (compress) {
      osc.frequency.setValueAtTime(material === 'rubber' ? 360 : 240, now);
      osc.frequency.exponentialRampToValueAtTime(82, now + 0.18);
    } else {
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(material === 'rubber' ? 400 : 290, now + 0.22);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.38, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.25);

    // Tiếng xì hơi nén xốp hoặc tiếng nhầy slime
    const buf = this.createNoiseBuffer(0.2);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(compress ? 1800 : 900, now);
      flt.frequency.exponentialRampToValueAtTime(compress ? 650 : 1600, now + 0.18);
      flt.Q.value = material === 'slime' ? 5.5 : 1.5;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(material === 'foam' ? 0.34 : 0.22, now + 0.02);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      src.connect(flt);
      flt.connect(nGain);
      nGain.connect(dest);
      src.start(now);
    }
  }

  // 3. Spinner: tiếng vòng bi kim loại/nhựa sắc nét theo tốc độ
  public playSpinnerTick(speedFactor = 0.5, metallic = true) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = metallic ? 'triangle' : 'sine';
    const freq = (metallic ? 820 : 520) + Math.min(1, speedFactor) * 760;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.022);

    const vol = 0.08 + Math.min(0.18, speedFactor * 0.18);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  // 4. Dalgona: tiếng cạo đường giòn rụm, rạn nứt sắc và vỡ tung chân thực
  public playSugarScrape() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.055);
    if (!buf) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3200 + Math.random() * 1400;
    filter.Q.value = 2.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
  }

  public playSugarCrack() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Tiếng rắc giòn từ sawtooth + highpass noise
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1450 + Math.random() * 450, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);

    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.1);

    const buf = this.createNoiseBuffer(0.08);
    if (buf) {
      const n = this.ctx.createBufferSource();
      n.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 2200;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.45, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      n.connect(flt);
      flt.connect(nGain);
      nGain.connect(dest);
      n.start(now);
    }
  }

  public playSugarShatter() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    // Chuỗi vỡ giòn tan nhiều mảnh
    [0, 32, 70, 115, 165].forEach((delay) => {
      setTimeout(() => this.playSugarCrack(), delay);
    });
  }

  // 5. Máy ép thủy lực: tiếng mô-tơ trầm + xì thủy lực + tiếng phá hủy đặc trưng
  public playHydraulicHum(pressureRatio = 0.3) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(62 + pressureRatio * 65, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260 + pressureRatio * 340;

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playHydraulicEffect(type: 'metal' | 'jelly' | 'crystal' | 'duck' | 'cookie') {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (type === 'duck') {
      // Vịt kêu "Chít chít!" to rõ
      [0, 0.11].forEach((offset) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1020, now + offset);
        osc.frequency.exponentialRampToValueAtTime(580, now + offset + 0.09);
        gain.gain.setValueAtTime(0.55, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + offset);
        osc.stop(now + offset + 0.11);
      });
    } else if (type === 'crystal') {
      // Tiếng vỡ pha lê leng keng (chuông cao + rắc)
      this.playSugarShatter();
      [1800, 2450, 3100, 3900].forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.03);
        gain.gain.setValueAtTime(0.25, now + i * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.28);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + i * 0.03);
        osc.stop(now + i * 0.03 + 0.3);
      });
    } else if (type === 'jelly') {
      this.playSquish(true, 'slime');
    } else if (type === 'cookie') {
      this.playSugarCrack();
      setTimeout(() => this.playSugarCrack(), 55);
    } else {
      // Lon nhôm bẹp & xì hơi ga
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.18);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.2);

      const buf = this.createNoiseBuffer(0.28);
      if (buf) {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'highpass';
        flt.frequency.value = 3400;
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.32, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
        src.connect(flt);
        flt.connect(nGain);
        nGain.connect(dest);
        src.start(now);
      }
    }
  }

  // 6. Cá sấu bấm răng: tiếng "cạch" nhựa rỗng rõ nét & tiếng sập hàm vui tai
  public playToothClick() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(230, now + 0.042);

    gain.gain.setValueAtTime(0.58, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playCrocSnap() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.22);

    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.25);

    const buf = this.createNoiseBuffer(0.08);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 1200;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.45, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      src.connect(flt);
      flt.connect(nGain);
      nGain.connect(dest);
      src.start(now);
    }
  }

  // 7. Nhạc cụ: Piano Acoustic gỗ ấm (có tiếng búa nỉ + dây unison ngân thật)
  public playPianoNote(freq: number) {
    const pan = Math.max(-0.65, Math.min(0.65, (Math.log2(freq / 440)) * 0.45));
    const dest = this.createPannedDest(pan);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc1b = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    // Dây unison lệch nhẹ vài cent tạo âm piano thật ấm áp
    osc1b.type = 'triangle';
    osc1b.frequency.setValueAtTime(freq * 1.0022, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);

    const g1b = this.ctx.createGain();
    g1b.gain.value = 0.55;
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.32;
    const g3 = this.ctx.createGain();
    g3.gain.value = 0.12;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 8.5, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 1.35);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.46, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);

    osc1.connect(filter);
    osc1b.connect(g1b);
    g1b.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc1b.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(now + 1.7);
    osc1b.stop(now + 1.7);
    osc2.stop(now + 1.7);
    osc3.stop(now + 1.7);

    // Tiếng búa nỉ gõ vào dây đàn rất khẽ (hammer transient)
    const buf = this.createNoiseBuffer(0.018);
    if (buf) {
      const hammer = this.ctx.createBufferSource();
      hammer.buffer = buf;
      const hFlt = this.ctx.createBiquadFilter();
      hFlt.type = 'bandpass';
      hFlt.frequency.value = Math.min(4500, freq * 4.5);
      hFlt.Q.value = 1.4;
      const hGain = this.ctx.createGain();
      hGain.gain.setValueAtTime(0.16, now);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
      hammer.connect(hFlt);
      hFlt.connect(hGain);
      hGain.connect(dest);
      hammer.start(now);
    }
  }

  public playGuitarString(freq: number) {
    const dest = this.createPannedDest((Math.random() - 0.5) * 0.45);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const hGain = this.ctx.createGain();
    hGain.gain.setValueAtTime(0.32, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 8, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.3, now + 1.1);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.44, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

    osc1.connect(filter);
    osc2.connect(hGain);
    hGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.6);
    osc2.stop(now + 1.6);
  }

  public startViolinBow(freq: number) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    this.stopViolinBow();
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscSub = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(freq, now);

    lfo.frequency.setValueAtTime(5.6, now);
    lfoGain.gain.setValueAtTime(5.0, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfoGain.connect(oscSub.frequency);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 2.2, now);
    filter.Q.setValueAtTime(1.1, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.38, now + 0.08);

    osc.connect(filter);
    oscSub.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    oscSub.start(now);
    lfo.start(now);
    this.violinVoice = {osc, oscSub, lfo, gain, filter};
  }

  public glideViolinBow(freq: number) {
    if (!this.violinVoice || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.violinVoice.osc.frequency.setTargetAtTime(freq, now, 0.025);
    this.violinVoice.oscSub.frequency.setTargetAtTime(freq, now, 0.025);
    this.violinVoice.filter.frequency.setTargetAtTime(freq * 2.2, now, 0.025);
  }

  public stopViolinBow() {
    if (!this.violinVoice || !this.ctx) return;
    const voice = this.violinVoice;
    this.violinVoice = null;
    const now = this.ctx.currentTime;
    try {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(0.0001, now, 0.05);
      voice.osc.stop(now + 0.22);
      voice.oscSub.stop(now + 0.22);
      voice.lfo.stop(now + 0.22);
    } catch {
      // ignore
    }
  }

  // 8. Xúc xắc & Bowling: tiếng va chạm gỗ thực tế & đổ pin vang dội
  public playDiceClack(intensity = 0.7) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380 + Math.random() * 200, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.036);
    gain.gain.setValueAtTime(Math.min(0.45, 0.14 + intensity * 0.28), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.048);
  }

  public playBowlingRoll() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.linearRampToValueAtTime(68, now + 0.7);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.74);

    // Tiếng lăn sàn gỗ nhẹ
    const buf = this.createNoiseBuffer(0.65);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 320;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.24, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      src.connect(flt);
      flt.connect(nGain);
      nGain.connect(dest);
      src.start(now);
    }
  }

  public playPinStrike(count = 5) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const hits = Math.min(8, Math.max(2, count));
    for (let i = 0; i < hits; i++) {
      const now = this.ctx.currentTime + i * 0.032;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620 + Math.random() * 380, now);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.09);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
    }
  }

  // 9. Bảng phấn: tiếng ma sát phấn trên bảng đá to rõ hơn
  public playChalkStroke(speedFactor = 0.5) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.042);
    if (!buf) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600 + Math.min(1, speedFactor) * 2400;
    filter.Q.value = 1.3;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11 + Math.min(0.18, speedFactor * 0.18), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
  }

  public playCelebrate() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const now = this.ctx!.currentTime + idx * 0.075;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.36, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.42);
    });
  }

  public playFail() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const notes = [330, 260, 196];
    notes.forEach((freq, idx) => {
      const now = this.ctx!.currentTime + idx * 0.11;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.34, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  // 10. Xốp nổ Bubble Wrap: tiếng nổ khí nén trầm chắc + crackle ngắn (stereo)
  public playBubbleWrapPop(big = false) {
    const dest = this.createPannedDest((Math.random() - 0.5) * 0.7);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = big ? 135 : 225;
    osc.frequency.setValueAtTime(base + Math.random() * 45, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + (big ? 0.095 : 0.055));

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(big ? 0.68 : 0.56, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (big ? 0.1 : 0.065));

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);

    const buf = this.createNoiseBuffer(0.025);
    if (buf) {
      const n = this.ctx.createBufferSource();
      n.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = big ? 1400 : 2100;
      flt.Q.value = 1.6;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.42, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
      n.connect(flt);
      flt.connect(nGain);
      nGain.connect(dest);
      n.start(now);
    }
  }

  // 11. Mõ gỗ & Chuông thiền Zen
  public playWoodenFish() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.085);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.6, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playSingingBowl(baseFreq = 256) {
    const dest = this.createPannedDest(0);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Hòa âm kép lệch nhẹ (acoustic beating) giống chuông xoay đồng thật
    const partials = [
      {ratio: 1, beat: 0.9, gain: 0.36, dur: 3.4},
      {ratio: 2.756, beat: 2.1, gain: 0.16, dur: 2.6},
      {ratio: 5.404, beat: 3.2, gain: 0.08, dur: 1.7},
    ];

    partials.forEach((p) => {
      [0, p.beat].forEach((offset, idx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * p.ratio + offset, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(idx === 0 ? p.gain : p.gain * 0.72, now + 0.045);
        g.gain.exponentialRampToValueAtTime(0.0007, now + p.dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + p.dur + 0.06);
      });
    });
  }

  public playWindChime(noteIndex = 0) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const pentatonic = [587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const freq = pentatonic[noteIndex % pentatonic.length];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 1.5);
  }

  // 12. Cào cát Zen êm ái
  public playSandRake(speedFactor = 0.5) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.05);
    if (!buf) return;

    const n = this.ctx.createBufferSource();
    n.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 1100 + Math.min(1, speedFactor) * 1400;
    flt.Q.value = 1.1;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08 + Math.min(0.14, speedFactor * 0.14), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    n.connect(flt);
    flt.connect(g);
    g.connect(dest);
    n.start(now);
  }

  // 13. Cắt xà phòng ASMR (tiếng dao lướt qua sáp giòn mịn)
  public playSoapSlice(speedFactor = 0.5) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.065);
    if (!buf) return;

    const n = this.ctx.createBufferSource();
    n.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 2400 + Math.min(1, speedFactor) * 1800;
    flt.Q.value = 2.0;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2 + Math.min(0.22, speedFactor * 0.22), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.062);

    n.connect(flt);
    flt.connect(g);
    g.connect(dest);
    n.start(now);
  }

  // 14. Tiếng mèo MochiChill kêu "Meo~" biểu cảm + tiếng rừ rừ êm ái (purr)
  public playCatMeow(happy = true) {
    const dest = this.createPannedDest(0.15);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscSoft = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    oscSoft.type = 'sine';

    const startF = happy ? 590 : 480;
    const peakF = happy ? 870 : 630;
    const endF = happy ? 620 : 420;

    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(peakF, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.32);

    oscSoft.frequency.setValueAtTime(startF * 2, now);
    oscSoft.frequency.exponentialRampToValueAtTime(peakF * 2, now + 0.1);
    oscSoft.frequency.exponentialRampToValueAtTime(endF * 2, now + 0.32);

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.24;

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.11);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.32);
    filter.Q.value = 0.85;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.42, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(filter);
    oscSoft.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    oscSoft.start(now);
    osc.stop(now + 0.36);
    oscSoft.stop(now + 0.36);

    // Tiếng rừ rừ mềm mại (purr) khi mèo vui
    if (happy) {
      const purr = this.ctx.createOscillator();
      const purrLfo = this.ctx.createOscillator();
      const purrLfoG = this.ctx.createGain();
      const purrG = this.ctx.createGain();
      purr.type = 'triangle';
      purr.frequency.setValueAtTime(52, now + 0.25);
      purrLfo.frequency.setValueAtTime(24, now + 0.25);
      purrLfoG.gain.setValueAtTime(0.06, now + 0.25);
      purrG.gain.setValueAtTime(0.001, now + 0.25);
      purrG.gain.linearRampToValueAtTime(0.11, now + 0.38);
      purrG.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      purrLfo.connect(purrLfoG);
      purrLfoG.connect(purrG.gain);
      purr.connect(purrG);
      purrG.connect(dest);
      purr.start(now + 0.25);
      purrLfo.start(now + 0.25);
      purr.stop(now + 0.8);
      purrLfo.stop(now + 0.8);
    }
  }

  // 15. Slime: tiếng nhào nặn dẻo & nổ bong bóng khí slime
  public playSlimeBubble(big = false) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const startF = big ? 170 : 280 + Math.random() * 90;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 2.5, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(big ? 0.48 : 0.34, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.09);

    const buf = this.createNoiseBuffer(0.06);
    if (buf) {
      const n = this.ctx.createBufferSource();
      n.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(950, now);
      flt.frequency.exponentialRampToValueAtTime(1900, now + 0.05);
      flt.Q.value = 5.5;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.24, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      n.connect(flt);
      flt.connect(nGain);
      nGain.connect(dest);
      n.start(now);
    }
  }

  // 16. Xếp hình Puzzles: tiếng khớp mảnh gỗ/nhựa mượt mà
  public playPuzzleSnap(correctSlot = false) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(correctSlot ? 520 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(correctSlot ? 780 : 210, now + 0.06);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.095);

    if (correctSlot) {
      const chime = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(1046.5, now + 0.045);
      cGain.gain.setValueAtTime(0.001, now + 0.045);
      cGain.gain.linearRampToValueAtTime(0.28, now + 0.06);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      chime.connect(cGain);
      cGain.connect(dest);
      chime.start(now + 0.045);
      chime.stop(now + 0.3);
    }
  }

  // 17. Robot biến hình: tiếng khớp cơ khí servo & khóa giáp năng lượng
  public playRobotTransform(partClick = false) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (partClick) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.045);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 1800;
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(flt);
      flt.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.075);
      return;
    }

    const steps = [
      {t: 0, f1: 180, f2: 420, dur: 0.11},
      {t: 0.11, f1: 310, f2: 140, dur: 0.1},
      {t: 0.22, f1: 220, f2: 640, dur: 0.14},
      {t: 0.36, f1: 540, f2: 260, dur: 0.11},
    ];
    steps.forEach((s) => {
      const osc = this.ctx!.createOscillator();
      const flt = this.ctx!.createBiquadFilter();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(s.f1, now + s.t);
      osc.frequency.exponentialRampToValueAtTime(s.f2, now + s.t + s.dur);
      flt.type = 'bandpass';
      flt.frequency.value = 1100;
      flt.Q.value = 1.6;
      gain.gain.setValueAtTime(0.28, now + s.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + s.t + s.dur + 0.02);
      osc.connect(flt);
      flt.connect(gain);
      gain.connect(dest);
      osc.start(now + s.t);
      osc.stop(now + s.t + s.dur + 0.03);
    });
  }

  // 18. Ao cá Koi: tiếng giọt nước "tõm" nhẹ nhàng & vang êm trong phòng stereo
  public playWaterRipple(pitchOffset = 0) {
    const dest = this.createPannedDest((Math.random() - 0.5) * 0.9);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 440 + (pitchOffset % 5) * 65 + (Math.random() - 0.5) * 35;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.95, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // 19. Rót nước màu giữa ống nghiệm (róc rách bọt khí stereo)
  public playWaterPour(pitchStep = 0) {
    const dest = this.createPannedDest((Math.random() - 0.5) * 0.6);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const base = 360 + (pitchStep % 6) * 45;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base + i * 65, t);
      osc.frequency.exponentialRampToValueAtTime(base + i * 95 + 140, t + 0.04);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.065);
    }
  }

  // 20. Xoay ốc vít / bu-lông kim loại & thanh gỗ rơi
  public playScrewTurn(unscrew = true) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = unscrew ? [720, 860, 1020] : [960, 780, 620];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.032;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.035);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.05);
    });
  }

  // 21. Bứt cánh hoa nhẹ nhàng
  public playPetalPluck(step = 0) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const f = 520 + (step % 7) * 38;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.06);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // 22. Phóng dao chém trái cây & văng nước ép
  public playFruitSlice() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.09);
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);

    const buf = this.createNoiseBuffer(0.09);
    if (buf) {
      const n = this.ctx.createBufferSource();
      n.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(2800, now);
      flt.frequency.exponentialRampToValueAtTime(900, now + 0.085);
      flt.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.36, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      n.connect(flt);
      flt.connect(ng);
      ng.connect(dest);
      n.start(now);
    }
  }

  // 23. Tiện gỗ Lathe carving ASMR
  public playWoodCarve() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.055);
    if (!buf) return;

    const n = this.ctx.createBufferSource();
    n.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 1450 + Math.random() * 550;
    flt.Q.value = 2.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
    n.connect(flt);
    flt.connect(ng);
    ng.connect(dest);
    n.start(now);
  }

  // 24. Công tắc đèn & chuông quầy Kệ đồ chơi tí hon
  public playSwitchClick(on = true) {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 920 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 1320 : 320, now + 0.025);
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 2400;
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(flt);
    flt.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playServiceBell() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    [1318.5, 2637, 3951].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(idx === 0 ? 0.42 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (idx === 0 ? 1.25 : 0.65));
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  }

  // 25. Bắn pháo hoa Năm Mới 2027
  public playFireworkBurst() {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Tiếng rít phóng nhẹ rồi nổ bùm + lách tách
    const boom = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(160, now);
    boom.frequency.exponentialRampToValueAtTime(42, now + 0.25);
    bg.gain.setValueAtTime(0.55, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    boom.connect(bg);
    bg.connect(dest);
    boom.start(now);
    boom.stop(now + 0.32);

    const buf = this.createNoiseBuffer(0.35);
    if (buf) {
      const n = this.ctx.createBufferSource();
      n.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 1800;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.38, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      n.connect(flt);
      flt.connect(ng);
      ng.connect(dest);
      n.start(now + 0.02);
    }
  }

  // 26. Đá viên va chạm thành ly thủy tinh (boba / đồ uống thực tế)
  public playIceClink(intensity = 0.7) {
    const dest = this.createPannedDest((Math.random() - 0.5) * 0.7);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const base = 2400 + Math.random() * 1400;
    [1, 1.48, 2.32].forEach((ratio, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now);
      const amp = (idx === 0 ? 0.24 : idx === 1 ? 0.12 : 0.06) * Math.min(1, intensity);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (idx === 0 ? 0.18 : 0.09));
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.22);
    });
  }

  // 27. Chổi tre Chasen đánh bọt Matcha mượt mà
  public playMatchaWhisk(speedFactor = 0.6) {
    const dest = this.createPannedDest((Math.random() - 0.5) * 0.45);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.07);
    if (!buf) return;
    const n = this.ctx.createBufferSource();
    n.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 1650 + Math.min(1, speedFactor) * 1450;
    flt.Q.value = 2.0;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.11 + Math.min(0.16, speedFactor * 0.16), now + 0.015);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
    n.connect(flt);
    flt.connect(ng);
    ng.connect(dest);
    n.start(now);
  }

  // 28. Hút trà sữa trân châu qua ống hút lớn (bong bóng vui tai)
  public playDrinkSip() {
    const dest = this.createPannedDest(0);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const f = 320 + i * 110 + Math.random() * 55;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.048);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.07);
    }
  }

  // 29. Nặn đất sét ướt trên bàn xoay gốm
  public playClayWheel(pressure = 0.5) {
    const dest = this.createPannedDest(0);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.065);
    if (!buf) return;
    const n = this.ctx.createBufferSource();
    n.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 520 + pressure * 640;
    flt.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.08 + pressure * 0.12, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.062);
    n.connect(flt);
    flt.connect(ng);
    ng.connect(dest);
    n.start(now);
  }

  // 30. Chuông đồng bắt đầu/kết thúc trận thách đấu
  public playDuelBell(isEnd = false) {
    const dest = this.createPannedDest(0);
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    const hits = isEnd ? [0, 0.18, 0.36] : [0];
    hits.forEach((delay) => {
      const t = now + delay;
      [1046.5, 2093, 3136].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(idx === 0 ? 0.38 : 0.11, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + (idx === 0 ? 0.9 : 0.45));
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.95);
      });
    });
  }
}

export const soundEngine = new AudioEngine();

