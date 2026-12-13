// High-fidelity Arcade Web Audio Engine for Silverwing 1945
class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isBgmPlaying: boolean = false;
  private bgmTimer: number | null = null;
  private chargeOsc: OscillatorNode | null = null;
  private chargeGain: GainNode | null = null;

  public bgmVolume: number = 0.5;
  public sfxVolume: number = 0.8;
  public voiceEnabled: boolean = true;
  public muted: boolean = false;

  constructor() {
    // Lazy initialize on first user gesture
  }

  public init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 1, this.ctx.currentTime);
    }
  }

  public setBgmVolume(val: number) {
    this.bgmVolume = Math.max(0, Math.min(1, val));
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
    }
  }

  public setSfxVolume(val: number) {
    this.sfxVolume = Math.max(0, Math.min(1, val));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
  }

  // --- Sound Effects ---

  public playCoin() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, t); // B5
    osc.frequency.setValueAtTime(1318.51, t + 0.08); // E6
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.linearRampToValueAtTime(0.01, t + 0.35);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  public playShoot(type: 'p38' | 'zero' | 'spitfire' | 'shinden' | 'bf109' | 'pancake' = 'p38') {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (type === 'shinden') {
      // Crisp 30mm heavy cannon
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(750, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.09);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.09);
    } else if (type === 'zero' || type === 'pancake') {
      // Laser / plasma hum
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.07);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.07);
    } else {
      // Standard rapid 12.7mm / 20mm machinegun
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.06);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.06);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playEnemyShoot() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    // High-pitched classic arcade bullet beep
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(350, t + 0.04);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.linearRampToValueAtTime(0.005, t + 0.04);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public startCharging() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.chargeOsc) return;
    const t = this.ctx.currentTime;
    this.chargeOsc = this.ctx.createOscillator();
    this.chargeGain = this.ctx.createGain();

    this.chargeOsc.type = 'triangle';
    this.chargeOsc.frequency.setValueAtTime(180, t);
    this.chargeOsc.frequency.linearRampToValueAtTime(700, t + 0.7);

    this.chargeGain.gain.setValueAtTime(0.02, t);
    this.chargeGain.gain.linearRampToValueAtTime(0.18, t + 0.7);

    this.chargeOsc.connect(this.chargeGain);
    this.chargeGain.connect(this.sfxGain);
    this.chargeOsc.start(t);
  }

  public stopCharging() {
    if (this.chargeOsc && this.ctx && this.chargeGain) {
      try {
        const t = this.ctx.currentTime;
        this.chargeGain.gain.linearRampToValueAtTime(0.001, t + 0.05);
        this.chargeOsc.stop(t + 0.05);
      } catch {
        // Ignore if already stopped
      }
      this.chargeOsc = null;
      this.chargeGain = null;
    }
  }

  public playChargeRelease(planeId: string) {
    this.stopCharging();
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;

    if (planeId === 'shinden') {
      // Samurai blade swoosh & metal slice
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.exponentialRampToValueAtTime(1800, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(200, t + 0.3);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    } else {
      // Heavy rocket booster burst
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.linearRampToValueAtTime(1100, t + 0.22);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.28);
    }
  }

  public playHit() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, t);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.linearRampToValueAtTime(0.005, t + 0.035);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.035);
  }

  public playExplosion(size: 'small' | 'medium' | 'boss' = 'small') {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const duration = size === 'boss' ? 1.4 : size === 'medium' ? 0.6 : 0.25;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const startFreq = size === 'boss' ? 220 : size === 'medium' ? 380 : 500;
    const endFreq = size === 'boss' ? 25 : 40;
    filter.frequency.setValueAtTime(startFreq, t);
    filter.frequency.linearRampToValueAtTime(endFreq, t + duration);

    const gain = this.ctx.createGain();
    const maxGain = size === 'boss' ? 0.65 : size === 'medium' ? 0.4 : 0.22;
    gain.gain.setValueAtTime(maxGain, t);
    gain.gain.linearRampToValueAtTime(0.01, t + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(t);
    noise.stop(t + duration);

    // Add sub-bass boom
    if (size !== 'small') {
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(110, t);
      subOsc.frequency.exponentialRampToValueAtTime(25, t + duration * 0.8);
      subGain.gain.setValueAtTime(0.4, t);
      subGain.gain.linearRampToValueAtTime(0.01, t + duration * 0.8);
      subOsc.connect(subGain);
      subGain.connect(this.sfxGain);
      subOsc.start(t);
      subOsc.stop(t + duration * 0.8);
    }
  }

  public playItem() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C E G C
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.05);
      gain.gain.setValueAtTime(0.2, t + idx * 0.05);
      gain.gain.linearRampToValueAtTime(0.01, t + idx * 0.05 + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + idx * 0.05);
      osc.stop(t + idx * 0.05 + 0.12);
    });
  }

  public playGold(isSparkle: boolean = false) {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    if (isSparkle) {
      // Golden Jackpot Glint Chime! (arcade medal max timing)
      const pitches = [880, 1174.66, 1396.91, 1760, 2093];
      pitches.forEach((f, i) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + i * 0.04);
        gain.gain.setValueAtTime(0.22, t + i * 0.04);
        gain.gain.linearRampToValueAtTime(0.01, t + i * 0.04 + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t + i * 0.04);
        osc.stop(t + i * 0.04 + 0.2);
      });
    } else {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.setValueAtTime(1174, t + 0.06);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.18);
    }
  }

  public playBomb() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    // Air-raid siren intro + deep earthquake rumble
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(450, t + 0.3);
    osc.frequency.exponentialRampToValueAtTime(40, t + 1.6);
    gain.gain.setValueAtTime(0.45, t);
    gain.gain.linearRampToValueAtTime(0.01, t + 1.8);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 1.8);
  }

  public playWarning() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = t + i * 0.35;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620, start);
      osc.frequency.linearRampToValueAtTime(420, start + 0.25);
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.linearRampToValueAtTime(0.01, start + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.28);
    }
  }

  public playGraze() {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2200, t);
    osc.frequency.linearRampToValueAtTime(1200, t + 0.03);
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.linearRampToValueAtTime(0.005, t + 0.03);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.03);
  }

  public speak(phrase: string) {
    if (!this.voiceEnabled) return;
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(phrase);
        utterance.rate = 1.15;
        utterance.pitch = 0.85; // Low military radio commander tone
        utterance.volume = 0.9;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Fallback silence
      }
    }
  }

  // --- Procedural 90s Arcade BGM ---
  public startBgm(stage: number = 1) {
    this.init();
    if (this.isBgmPlaying || !this.ctx || !this.bgmGain) return;
    this.isBgmPlaying = true;

    let step = 0;
    const bpm = stage === 2 ? 148 : 138;
    const stepDuration = 60 / bpm / 2; // 16th notes

    // Stage 1: Driving D-minor energetic arcade bassline & arpeggio
    // Stage 2: Heavy aggressive E-minor military march
    const bassScale1 = [146.83, 146.83, 174.61, 196.00, 146.83, 130.81, 164.81, 146.83];
    const bassScale2 = [164.81, 164.81, 196.00, 220.00, 164.81, 146.83, 185.00, 164.81];
    const leadScale1 = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 440.00, 392.00];

    const playStep = () => {
      if (!this.isBgmPlaying || !this.ctx || !this.bgmGain) return;
      const t = this.ctx.currentTime;
      const activeBass = stage === 2 ? bassScale2 : bassScale1;

      // 1. Kick & Snare Beat
      if (step % 4 === 0) {
        // Kick
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.frequency.setValueAtTime(130, t);
        kickOsc.frequency.exponentialRampToValueAtTime(30, t + 0.08);
        kickGain.gain.setValueAtTime(0.35, t);
        kickGain.gain.linearRampToValueAtTime(0.01, t + 0.08);
        kickOsc.connect(kickGain);
        kickGain.connect(this.bgmGain);
        kickOsc.start(t);
        kickOsc.stop(t + 0.08);
      } else if (step % 4 === 2) {
        // Snare / Hi-hat
        const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.06), this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1000, t);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.linearRampToValueAtTime(0.01, t + 0.06);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.bgmGain);
        noise.start(t);
        noise.stop(t + 0.06);
      }

      // 2. Slap FM Synth Bass
      const bassFreq = activeBass[step % activeBass.length];
      const bassOsc = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassGain = this.ctx.createGain();

      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(bassFreq / 2, t);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(800, t);
      bassFilter.frequency.exponentialRampToValueAtTime(200, t + stepDuration * 0.9);

      bassGain.gain.setValueAtTime(0.25, t);
      bassGain.gain.linearRampToValueAtTime(0.01, t + stepDuration * 0.9);

      bassOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.bgmGain);
      bassOsc.start(t);
      bassOsc.stop(t + stepDuration * 0.9);

      // 3. Lead Chiptune Arp on selected bars
      if (Math.floor(step / 16) % 2 === 1 && step % 2 === 0) {
        const leadFreq = leadScale1[(step * 3) % leadScale1.length];
        const leadOsc = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();
        leadOsc.type = 'square';
        leadOsc.frequency.setValueAtTime(leadFreq, t);
        leadGain.gain.setValueAtTime(0.09, t);
        leadGain.gain.linearRampToValueAtTime(0.01, t + stepDuration * 0.8);
        leadOsc.connect(leadGain);
        leadGain.connect(this.bgmGain);
        leadOsc.start(t);
        leadOsc.stop(t + stepDuration * 0.8);
      }

      step++;
      this.bgmTimer = window.setTimeout(playStep, stepDuration * 1000);
    };

    playStep();
  }

  public stopBgm() {
    this.isBgmPlaying = false;
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new ArcadeSoundEngine();
