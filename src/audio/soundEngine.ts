/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Procedural Web Audio API sound engine (zero external audio file dependencies)
class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private sfxVolume: number = 0.8;
  private bgmVolume: number = 0.5;
  private bgmPlaying: boolean = false;
  private bgmTimer: number | null = null;
  private bgmNoteStep: number = 0;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private lastStepTime: number = 0;
  private currentTrackId: string = 'blox_2012';

  constructor() {
    // Automatically resume / unlock AudioContext on the very first user interaction
    if (typeof window !== 'undefined') {
      const unlockAudio = () => {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      };
      window.addEventListener('pointerdown', unlockAudio, { once: false, passive: true });
      window.addEventListener('keydown', unlockAudio, { once: false, passive: true });
    }
  }

  private initCtx(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : this.sfxVolume;
        this.masterGain.connect(this.ctx.destination);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.isMuted ? 0 : this.bgmVolume;
        this.bgmGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain) {
      this.masterGain.gain.value = muted ? 0 : this.sfxVolume;
    }
    if (this.bgmGain) {
      this.bgmGain.gain.value = muted ? 0 : this.bgmVolume;
    }
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && !this.isMuted) {
      this.masterGain.gain.value = this.sfxVolume;
    }
  }

  public setBgmVolume(vol: number) {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    if (this.bgmGain && !this.isMuted) {
      this.bgmGain.gain.value = this.bgmVolume;
    }
  }

  public getMuted() {
    return this.isMuted;
  }

  public getSfxVolume() {
    return this.sfxVolume;
  }

  public getBgmVolume() {
    return this.bgmVolume;
  }

  // Footstep sound
  public playFootstep() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const nowMs = Date.now();
    if (nowMs - this.lastStepTime < 240) return;
    this.lastStepTime = nowMs;

    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120 + Math.random() * 30, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.05);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);

    gain.gain.setValueAtTime(Math.max(0.002, 0.12 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  // Landing on ground thud
  public playLanding() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);

    gain.gain.setValueAtTime(Math.max(0.002, 0.3 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Classic iconic comedic "Oof!" sound
  public playOof() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.18);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.2);

    gain.gain.setValueAtTime(Math.max(0.006, 0.85 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.24);
  }

  // Crisp jump boing
  public playJump() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.13);

    gain.gain.setValueAtTime(Math.max(0.002, 0.38 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Double coin chime
  public playCoin() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [987.77, 1318.51];
    notes.forEach((freq, idx) => {
      const startTime = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(Math.max(0.002, 0.32 * this.sfxVolume), startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.18);

      osc.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.2);
    });
  }

  // Checkpoint triumphant chime
  public playCheckpoint() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const startTime = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(Math.max(0.006, 0.45 * this.sfxVolume), startTime);
      gain.gain.exponentialRampToValueAtTime(0.005, startTime + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.4);
    });
  }

  public playDamage() {
    this.playOof();
  }

  public playLevelUp() {
    this.playCheckpoint();
  }

  // Laser shot zap
  public playLaser() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1500, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);

    gain.gain.setValueAtTime(Math.max(0.012, 0.35 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  // Laser hit impact
  public playLaserHit() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.09);

    gain.gain.setValueAtTime(Math.max(0.002, 0.28 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.11);
  }

  // Bouncy launch pad
  public playBouncePad() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(560, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.28);

    gain.gain.setValueAtTime(Math.max(0.002, 0.55 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.32);
  }

  // Sizzle sound for lava damage
  public playLavaSizzle() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.linearRampToValueAtTime(260, now + 0.1);

    gain.gain.setValueAtTime(Math.max(0.012, 0.25 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.13);

    osc.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.14);
  }

  // Explosion boom
  public playExplosion() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.4);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.4);

    gain.gain.setValueAtTime(Math.max(0.002, 0.7 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.46);
  }

  // Block placement
  public playBlockPlace() {
    if (this.isMuted || this.sfxVolume <= 0.005) return;
    const ctx = this.initCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.05);

    gain.gain.setValueAtTime(Math.max(0.002, 0.22 * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.masterGain || ctx.destination);

    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playClick() {
    this.playBlockPlace();
  }

  private emitMusicState() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('novablox-music-change', {
          detail: { playing: this.bgmPlaying, trackId: this.currentTrackId },
        })
      );
    }
  }

  // Set & Switch Track
  public setTrack(trackId: string) {
    const isNewTrack = this.currentTrackId !== trackId;
    this.currentTrackId = trackId;
    if (isNewTrack) {
      this.bgmNoteStep = 0;
    }
    if (this.bgmPlaying) {
      this.stopBGM();
      this.startBGM();
    } else {
      this.emitMusicState();
    }
  }

  public playTrack(trackId: string) {
    this.currentTrackId = trackId;
    this.bgmNoteStep = 0;
    this.stopBGM();
    this.startBGM();
  }

  public pauseMusic() {
    this.stopBGM();
  }

  public resumeMusic() {
    if (!this.bgmPlaying) {
      this.startBGM();
    }
  }

  // Background music toggle (pause / resume)
  public toggleMusic(enable?: boolean) {
    const shouldPlay = enable !== undefined ? enable : !this.bgmPlaying;
    if (shouldPlay) {
      this.startBGM();
    } else {
      this.stopBGM();
    }
    return this.bgmPlaying;
  }

  public isMusicPlaying() {
    return this.bgmPlaying;
  }

  // Full Procedural Music Synthesizer
  private startBGM() {
    if (this.bgmPlaying && this.bgmTimer) return;
    const ctx = this.initCtx();
    if (!ctx) {
      this.bgmPlaying = false;
      this.emitMusicState();
      return;
    }
    this.bgmPlaying = true;
    this.emitMusicState();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Melodic and bass definitions for the 5 tracks
    const tracksData: Record<string, {
      bpm: number;
      stepMs: number;
      melody: number[];
      bass: number[];
      waveType: OscillatorType;
      filterFreq: number;
    }> = {
      blox_2012: {
        bpm: 130,
        stepMs: 140,
        melody: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 880.0, 659.25, 587.33, 698.46, 880.0, 1174.66, 880.0, 783.99, 659.25, 523.25],
        bass: [130.81, 130.81, 110.0, 110.0, 87.31, 87.31, 98.0, 98.0],
        waveType: 'square',
        filterFreq: 2200,
      },
      synth_city: {
        bpm: 115,
        stepMs: 160,
        melody: [587.33, 698.46, 880.0, 698.46, 659.25, 783.99, 1046.5, 783.99, 523.25, 659.25, 783.99, 659.25, 493.88, 587.33, 783.99, 587.33],
        bass: [73.42, 73.42, 87.31, 87.31, 65.41, 65.41, 98.0, 98.0],
        waveType: 'sawtooth',
        filterFreq: 1600,
      },
      chill_lofi: {
        bpm: 85,
        stepMs: 200,
        melody: [392.0, 493.88, 587.33, 739.99, 587.33, 493.88, 440.0, 523.25, 659.25, 783.99, 659.25, 523.25],
        bass: [98.0, 98.0, 110.0, 110.0, 87.31, 87.31],
        waveType: 'triangle',
        filterFreq: 900,
      },
      arcade_rush: {
        bpm: 145,
        stepMs: 115,
        melody: [659.25, 783.99, 987.77, 1318.51, 987.77, 783.99, 880.0, 1046.5, 1318.51, 1046.5, 783.99, 659.25],
        bass: [82.41, 82.41, 110.0, 110.0, 98.0, 98.0],
        waveType: 'square',
        filterFreq: 2600,
      },
      brookhaven_lounge: {
        bpm: 100,
        stepMs: 175,
        melody: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46, 659.25, 783.99, 987.77, 783.99, 783.99, 659.25, 523.25, 392.0],
        bass: [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 130.81, 130.81],
        waveType: 'sine',
        filterFreq: 1800,
      },
    };

    const step = () => {
      if (!this.bgmPlaying) return;
      const track = tracksData[this.currentTrackId] || tracksData['blox_2012'];
      const now = ctx.currentTime;

      if (!this.isMuted && this.bgmGain && this.bgmVolume > 0.005) {
        // Voice 1: Melody
        const melFreq = track.melody[this.bgmNoteStep % track.melody.length];
        const melOsc = ctx.createOscillator();
        const melGain = ctx.createGain();
        const melFilter = ctx.createBiquadFilter();

        melOsc.type = track.waveType;
        melOsc.frequency.setValueAtTime(melFreq, now);

        melFilter.type = 'lowpass';
        melFilter.frequency.setValueAtTime(track.filterFreq, now);

        const melVolume = Math.max(0.002, (track.waveType === 'square' ? 0.16 : 0.26) * this.bgmVolume);
        melGain.gain.setValueAtTime(melVolume, now);
        melGain.gain.exponentialRampToValueAtTime(0.001, now + (track.stepMs / 1000) * 0.95);

        melOsc.connect(melFilter);
        melFilter.connect(melGain);
        melGain.connect(this.bgmGain);

        melOsc.start(now);
        melOsc.stop(now + (track.stepMs / 1000) * 0.98);

        // Voice 2: Bass note on every 2nd step
        if (this.bgmNoteStep % 2 === 0) {
          const bassIdx = Math.floor(this.bgmNoteStep / 2) % track.bass.length;
          const bassFreq = track.bass[bassIdx];
          const bassOsc = ctx.createOscillator();
          const bassGain = ctx.createGain();

          bassOsc.type = 'triangle';
          bassOsc.frequency.setValueAtTime(bassFreq, now);

          const bassVol = Math.max(0.002, 0.3 * this.bgmVolume);
          bassGain.gain.setValueAtTime(bassVol, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + (track.stepMs / 1000) * 1.8);

          bassOsc.connect(bassGain);
          bassGain.connect(this.bgmGain);

          bassOsc.start(now);
          bassOsc.stop(now + (track.stepMs / 1000) * 1.9);
        }
      }

      this.bgmNoteStep++;
      this.bgmTimer = window.setTimeout(step, track.stepMs);
    };

    step();
  }

  public stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.emitMusicState();
  }
}

export const soundEngine = new SoundEngine();
