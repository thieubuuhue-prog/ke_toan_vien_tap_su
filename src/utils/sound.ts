class OfficeSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private bgmEnabled = false;
  private bgmInterval: number | null = null;
  private chordIndex = 0;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (!val) {
      this.stopBgm();
    } else if (this.bgmEnabled) {
      this.startBgm();
    }
  }

  public isEnabled() {
    return this.enabled;
  }

  public setBgmEnabled(val: boolean) {
    this.bgmEnabled = val;
    if (val && this.enabled) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
  }

  public isBgmEnabled() {
    return this.bgmEnabled;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDocumentOpen() {
    this.playTone(520, 0.08, 'triangle', 0.05, 0);
    this.playTone(680, 0.09, 'sine', 0.04, 0.04);
  }

  public playCorrect() {
    this.playTone(523.25, 0.14, 'sine', 0.08, 0);
    this.playTone(659.25, 0.16, 'sine', 0.08, 0.08);
    this.playTone(783.99, 0.22, 'triangle', 0.07, 0.16);
  }

  public playWrong() {
    this.playTone(260, 0.16, 'sawtooth', 0.045, 0);
    this.playTone(215, 0.22, 'sawtooth', 0.045, 0.1);
  }

  public playLedgerPost() {
    this.playTone(440, 0.07, 'triangle', 0.06, 0);
    this.playTone(587.33, 0.12, 'sine', 0.07, 0.05);
    this.playTone(880, 0.18, 'sine', 0.06, 0.11);
  }

  public playStageComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.075, idx * 0.09);
    });
  }

  public playGrandVictory() {
    const notes = [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.08, idx * 0.11);
    });
  }

  public startBgm() {
    if (!this.enabled || !this.bgmEnabled) return;
    if (this.bgmInterval !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Gentle, unobtrusive Rhodes-like office ambient progression
    const chords = [
      [261.63, 329.63, 392.0], // Cmaj
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // Fmaj
      [196.0, 246.94, 293.66], // Gmaj
    ];

    const playChord = () => {
      if (!this.enabled || !this.bgmEnabled) return;
      const chord = chords[this.chordIndex % chords.length];
      this.chordIndex += 1;
      chord.forEach((freq, i) => {
        this.playTone(freq, 2.2, 'sine', 0.015, i * 0.08);
      });
    };

    playChord();
    this.bgmInterval = window.setInterval(playChord, 2800);
  }

  public stopBgm() {
    if (this.bgmInterval !== null) {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

export const soundEngine = new OfficeSoundEngine();
