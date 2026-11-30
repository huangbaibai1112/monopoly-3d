const MUTE_STORAGE_KEY = 'monopoly3d_muted_v1';

/**
 * Pure Web Audio API tabletop sound synthesizer (zero external audio files).
 * Crafts warm wooden taps, ivory dice clatter, marimba hops, and Chinese pentatonic chimes.
 */
class SoundEffects {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  public toggleMuted(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine',
    freqEnd?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(540, 0, 0.055, 0.06, 'triangle', 420);
  }

  public playDiceRoll(): void {
    // Crisp ivory dice taps against wooden tabletop
    const taps = [
      { t: 0.04, f: 420, v: 0.07 },
      { t: 0.14, f: 560, v: 0.08 },
      { t: 0.28, f: 490, v: 0.075 },
      { t: 0.44, f: 620, v: 0.065 },
      { t: 0.62, f: 520, v: 0.055 },
      { t: 0.76, f: 590, v: 0.04 }
    ];
    for (const tap of taps) {
      this.playTone(tap.f, tap.t, 0.05, tap.v, 'triangle', tap.f * 0.72);
    }
  }

  public playHop(stepIndex = 0): void {
    // Soft marimba hop ascending gently across pentatonic scale
    const pentatonic = [392, 440, 523.25, 587.33, 659.25, 783.99];
    const base = pentatonic[stepIndex % pentatonic.length];
    this.playTone(base, 0, 0.11, 0.075, 'sine', base * 1.18);
  }

  public playBuy(): void {
    // Warm pentatonic purchase triad
    this.playTone(523.25, 0, 0.18, 0.085, 'triangle');
    this.playTone(659.25, 0.07, 0.2, 0.085, 'triangle');
    this.playTone(783.99, 0.14, 0.28, 0.095, 'sine');
  }

  public playUpgrade(): void {
    // Celebratory Chinese pentatonic chime arpeggio
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, idx * 0.06, 0.24, 0.08, 'sine');
    });
  }

  public playRent(): void {
    // Crisp dual coin clink
    this.playTone(698.46, 0, 0.14, 0.07, 'triangle', 620);
    this.playTone(523.25, 0.09, 0.22, 0.075, 'triangle', 466);
  }

  public playSalary(): void {
    this.playTone(587.33, 0, 0.14, 0.08, 'sine');
    this.playTone(880, 0.08, 0.26, 0.09, 'sine');
  }

  public playEventCard(): void {
    // Soft guzheng-like plucked shimmer
    this.playTone(440, 0, 0.22, 0.07, 'triangle');
    this.playTone(659.25, 0.05, 0.26, 0.075, 'sine');
    this.playTone(880, 0.11, 0.32, 0.07, 'sine');
  }

  public playVictory(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.11, 0.22, 0.34, 0.48, 0.6];
    fanfare.forEach((f, i) => {
      this.playTone(f, times[i], i === fanfare.length - 1 ? 0.55 : 0.2, 0.09, 'triangle');
    });
  }
}

export const soundEffects = new SoundEffects();
