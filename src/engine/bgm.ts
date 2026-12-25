/**
 * 100% original procedural Web Audio API BGM synthesizer (zero copyright risk!).
 * Supports 3 London adventure soundscapes + smooth auto-ducking whenever
 * English speech/listening audio plays so it NEVER interferes with IELTS listening.
 */

export type BgmTheme = 'london_map' | 'battle_spire' | 'hearing_mystery' | 'silent';

class LondonBgmEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private currentTheme: BgmTheme = 'silent';
  private enabled = false;
  private ducked = false;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private updateGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = !this.enabled || this.currentTheme === 'silent' ? 0.0001 : this.ducked ? 0.025 : 0.12;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
      this.restartLoop();
    } else {
      this.stopLoop();
    }
    this.updateGain();
  }

  public setTheme(theme: BgmTheme): void {
    if (this.currentTheme === theme && this.loopTimer !== null) return;
    this.currentTheme = theme;
    this.step = 0;
    if (this.enabled && theme !== 'silent') {
      this.ensureContext();
      this.restartLoop();
    } else {
      this.stopLoop();
    }
    this.updateGain();
  }

  public setDucked(isDucked: boolean): void {
    this.ducked = isDucked;
    this.updateGain();
  }

  private stopLoop(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private playNote(
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
    delay = 0
  ): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'sawtooth' ? 1100 : 1800, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private restartLoop(): void {
    this.stopLoop();
    if (!this.enabled || this.currentTheme === 'silent') return;

    if (this.currentTheme === 'london_map') {
      // Warm rainy London lo-fi jazz piano chords (Dm9 -> G13 -> Cmaj9 -> A7alt)
      const chords = [
        [293.66, 349.23, 440.0, 523.25, 659.25], // Dm9
        [196.0, 329.63, 392.0, 493.88, 587.33],  // G13
        [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
        [220.0, 277.18, 329.63, 392.0, 523.25],  // A7b13
      ];
      const melody = [659.25, 587.33, 523.25, 440.0, 493.88, 587.33, 659.25, 783.99];

      const tick = () => {
        const bar = Math.floor(this.step / 4) % chords.length;
        const beat = this.step % 4;
        if (beat === 0) {
          chords[bar].forEach((f, idx) => {
            this.playNote(f * 0.5, 2.2, 0.16, 'sine', idx * 0.045);
          });
        }
        if (beat === 1 || beat === 3) {
          const note = melody[this.step % melody.length];
          this.playNote(note, 0.85, 0.09, 'triangle');
        }
        this.step += 1;
      };
      tick();
      this.loopTimer = window.setInterval(tick, 620);
      return;
    }

    if (this.currentTheme === 'battle_spire') {
      // Dramatic Victorian arcane strings & pulse (D minor gothic)
      const bassLine = [146.83, 146.83, 130.81, 130.81, 116.54, 116.54, 130.81, 164.81];
      const arp = [293.66, 349.23, 440.0, 587.33, 523.25, 440.0, 349.23, 329.63];

      const tick = () => {
        const b = bassLine[this.step % bassLine.length];
        const a = arp[this.step % arp.length];
        this.playNote(b, 0.34, 0.2, 'sawtooth');
        this.playNote(a, 0.28, 0.11, 'triangle', 0.08);
        if (this.step % 4 === 0) {
          this.playNote(a * 2, 0.4, 0.06, 'sine');
        }
        this.step += 1;
      };
      tick();
      this.loopTimer = window.setInterval(tick, 310);
      return;
    }

    if (this.currentTheme === 'hearing_mystery') {
      // Noir detective walking bass + subtle pocket-watch tick
      const bass = [110.0, 130.81, 146.83, 155.56, 146.83, 130.81, 123.47, 98.0];
      const tick = () => {
        const note = bass[this.step % bass.length];
        this.playNote(note, 0.42, 0.22, 'triangle');
        // Subtle brass pocket-watch tick
        this.playNote(this.step % 2 === 0 ? 1600 : 1200, 0.04, 0.03, 'sine');
        if (this.step % 4 === 2) {
          this.playNote(note * 3, 0.7, 0.07, 'sine');
        }
        this.step += 1;
      };
      tick();
      this.loopTimer = window.setInterval(tick, 460);
    }
  }
}

export const bgmEngine = new LondonBgmEngine();
