class OpeningSoundPlayer {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private bgmTimer: number | null = null;
  private isBgmPlaying: boolean = false;
  private stepIndex: number = 0;

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopBgm();
    } else if (this.isBgmPlaying) {
      this.resumeBgmLoop();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public playWind() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const duration = 1.6;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.8);
    filter.frequency.exponentialRampToValueAtTime(
      500,
      ctx.currentTime + duration,
    );
    filter.Q.value = 2.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
    noise.stop(ctx.currentTime + duration);
  }

  public playPanelPop(pitchMultiplier = 1) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    const baseFreq = 660 * pitchMultiplier;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playLogoSparkle() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [1046.5, 1318.5, 1567.98, 1975.53];
    notes.forEach((freq, index) => {
      const startTime = ctx.currentTime + index * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.08, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 1.1);
    });
  }

  public startBgm() {
    this.isBgmPlaying = true;
    if (this.isMuted) return;
    this.resumeBgmLoop();
  }

  private resumeBgmLoop() {
    if (this.bgmTimer !== null) return;

    const melodySteps = [
      349.23, 440.0, 523.25, 659.25, 392.0, 493.88, 587.33, 659.25, 329.63,
      392.0, 493.88, 587.33, 440.0, 523.25, 659.25, 783.99,
    ];

    const padChords: Record<number, number[]> = {
      0: [174.61, 261.63, 329.63],
      4: [196.0, 293.66, 329.63],
      8: [164.81, 246.94, 293.66],
      12: [220.0, 261.63, 329.63],
    };

    const playStep = () => {
      if (this.isMuted || !this.isBgmPlaying) return;
      const ctx = this.getContext();
      if (!ctx) return;

      const idx = this.stepIndex % melodySteps.length;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(melodySteps[idx], now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1200, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 1.65);

      if (padChords[idx]) {
        padChords[idx].forEach((chordFreq) => {
          const padOsc = ctx.createOscillator();
          const padGain = ctx.createGain();

          padOsc.type = "triangle";
          padOsc.frequency.setValueAtTime(chordFreq, now);

          padGain.gain.setValueAtTime(0.001, now);
          padGain.gain.linearRampToValueAtTime(0.018, now + 0.5);
          padGain.gain.exponentialRampToValueAtTime(0.001, now + 2.8);

          padOsc.connect(padGain);
          padGain.connect(ctx.destination);

          padOsc.start(now);
          padOsc.stop(now + 2.85);
        });
      }

      this.stepIndex++;
    };

    playStep();
    this.bgmTimer = window.setInterval(playStep, 650);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const openingSound = new OpeningSoundPlayer();
