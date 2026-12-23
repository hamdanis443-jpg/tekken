import type { FighterId } from './types';

// Zero-dependency procedural Web Audio + Character Voices + Announcer + Layered Combat Foley

const VOICE_PROFILES: Record<FighterId, { pitch: number; f1: number; f2: number; rate: number }> = {
  zayan: { pitch: 0.96, f1: 520, f2: 1450, rate: 1.08 },
  rook: { pitch: 0.52, f1: 310, f2: 880, rate: 0.9 },
  meher: { pitch: 1.48, f1: 760, f2: 2150, rate: 1.15 },
  vex: { pitch: 0.72, f1: 410, f2: 1120, rate: 0.95 },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;
  private lastVoiceAt = 0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.7;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  // Dramatic fighting-game announcer voice (zero external MP3s, non-blocking fallback)
  public speakAnnouncer(text: string, fighterId?: FighterId): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const now = performance.now();
      if (now - this.lastVoiceAt < 260 && text !== 'K.O.!') return;
      this.lastVoiceAt = now;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const vp = fighterId ? VOICE_PROFILES[fighterId] : null;
      u.pitch = vp ? vp.pitch : 0.78;
      u.rate = vp ? vp.rate : 1.05;
      u.volume = 0.72;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech synthesis restrictions
    }
  }

  // Distinct procedural vocal kiai / grunt synthesized per fighter via dual formant filters!
  public playCharacterGrunt(fighterId: FighterId, heavy = false): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const prof = VOICE_PROFILES[fighterId] ?? VOICE_PROFILES.zayan;
    const now = ctx.currentTime;
    const dur = heavy ? 0.28 : 0.14;
    const baseFreq = (fighterId === 'meher' ? 280 : fighterId === 'rook' ? 92 : fighterId === 'vex' ? 118 : 158) * (0.92 + Math.random() * 0.16);

    const src = ctx.createOscillator();
    src.type = fighterId === 'rook' ? 'sawtooth' : 'sawtooth';
    src.frequency.setValueAtTime(baseFreq * (heavy ? 1.28 : 1.1), now);
    src.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, now + dur);

    // Dual vowel formant filters for realistic martial arts shout color
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(prof.f1 * (heavy ? 1.22 : 1.0), now);
    f1.Q.value = 3.8;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(prof.f2 * (heavy ? 1.15 : 1.0), now);
    f2.Q.value = 4.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.16 : 0.085, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(f1);
    src.connect(f2);
    f1.connect(gain);
    f2.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + dur + 0.02);
  }

  public playHit(heavy = false, attackerId?: FighterId): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    // Layer 1: Meaty sub punch thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime((heavy ? 175 : 230) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 30 : 48, now + (heavy ? 0.25 : 0.12));
    gain.gain.setValueAtTime(heavy ? 0.38 : 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.28 : 0.14));

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(heavy ? 680 : 900, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.3 : 0.16));

    // Layer 2: Bone/leather snap crack
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(heavy ? 1650 : 2400, now);
      nFilter.Q.value = 1.6;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(heavy ? 0.3 : 0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.13 : 0.06));
      src.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.14);
    }

    // Layer 3: Rook metallic hydraulic clang
    if (attackerId === 'rook') {
      const metal = ctx.createOscillator();
      const mg = ctx.createGain();
      metal.type = 'square';
      metal.frequency.setValueAtTime(heavy ? 480 : 720, now);
      metal.frequency.exponentialRampToValueAtTime(190, now + 0.14);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 5.0;
      mg.gain.setValueAtTime(heavy ? 0.14 : 0.08, now);
      mg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      metal.connect(bp);
      bp.connect(mg);
      mg.connect(ctx.destination);
      metal.start(now);
      metal.stop(now + 0.18);
    }
  }

  public playWallSplat(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy steel-barrier slam boom + electric arc
    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(135, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.36);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    bg.gain.setValueAtTime(0.4, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    boom.connect(lp);
    lp.connect(bg);
    bg.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.42);

    this.speakAnnouncer('Wall Splat!');
  }

  public playCounterHit(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.28);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
    this.speakAnnouncer('Counter!');
  }

  public playHeatBurst(fighterId?: FighterId): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(85, now);
    bass.frequency.exponentialRampToValueAtTime(280, now + 0.14);
    bass.frequency.exponentialRampToValueAtTime(38, now + 0.55);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, now);
    bGain.gain.setValueAtTime(0.34, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    bass.connect(lp);
    lp.connect(bGain);
    bGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.6);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(750, now);
      bp.frequency.exponentialRampToValueAtTime(3600, now + 0.36);
      bp.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.26, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.44);
    }
    this.speakAnnouncer('Heat Burst!', fighterId);
  }

  public playRageArt(fighterId?: FighterId): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [55, 82.4, 110].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f * 1.45, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.62, now + 0.85);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.24 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.92);
    });
    this.speakAnnouncer('Rage Art!', fighterId);
  }

  public playBlock(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc2.frequency.setValueAtTime(1020, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.09);
    osc2.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 3;

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.12);
    osc2.stop(now + 0.12);
  }

  public playWhiff(fighterId?: FighterId): void {
    const ctx = this.getCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(550, now);
    filter.frequency.exponentialRampToValueAtTime(1750, now + 0.07);
    filter.frequency.exponentialRampToValueAtTime(400, now + 0.13);
    filter.Q.value = 1.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.15);
    if (fighterId && Math.random() < 0.48) this.playCharacterGrunt(fighterId, false);
  }

  public playJump(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playLand(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playSidestep(): void {
    const ctx = this.getCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1250, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.14);
  }

  public playTelegraph(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.34);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.Q.value = 4;
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playBell(announceText?: string): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [660, 990, 1480].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.12 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.88);
    });
    if (announceText) this.speakAnnouncer(announceText);
  }

  public playKO(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 1.1);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(85, now + 1.1);
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.18);
    this.playHit(true);
    this.speakAnnouncer('K.O.!');
  }
}

export const soundEngine = new SoundEngine();
