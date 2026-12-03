import { GameState } from '../state/GameState';

export type MusicTheme =
  | 'none'
  | 'title'
  | 'intro'
  | 'reveal'
  | 'level1'
  | 'level2'
  | 'level3'
  | 'level4'
  | 'level5';

export type StepSurface = 'stone' | 'dirt' | 'wood';

interface CompositionBar {
  pad: number[];       // Sustained warm chord
  bass: number[];      // Bass notes per beat
  guitarArp: number[]; // Nylon guitar / harp notes across steps
  marimba?: number[];  // Rosewood marimba pattern (0 = rest)
  ocarina?: Array<{ beat: number; midi: number; durBeats: number }>; // Expressive flute melody!
}

interface ActiveChannel {
  theme: MusicTheme;
  bus: GainNode;
  timerId: number | null;
  stopped: boolean;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Studio-Mastered Procedural Mexican-Indie Web Audio Engine:
 * - Mastering chain: Theme Sub-Bus (1.2s smooth crossfade!) -> DynamicsCompressorNode ->
 *   3200Hz Warm Low-Pass BiquadFilterNode -> Master GainNode + Parallel 0.28s / 0.22 Filtered Reverb Bus.
 * - Authentic Instruments (zero harsh square waves!):
 *   1. Nylon-String Guitar / Harp (8ms pluck, 450ms decay, closing dynamic low-pass envelope)
 *   2. Warm Rosewood Marimba (sine + 4x wood overtone)
 *   3. Nostalgic Ocarina / Clay Flute (triangle + 4.8 Hz vibrato LFO, 60ms breathy attack)
 *   4. Warm Detuned Pad & Soft Acoustic Bass
 * - Full 16-Bar Compositions per Level (including 3/4 Melancholic Waltz in Level 4!).
 */
class StudioSoundManager {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeChannel: ActiveChannel | null = null;
  private tension = 0;

  constructor() {
    GameState.on('mute-changed', (muted: boolean) => {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
      }
    });
  }

  public setTension(value: number): void {
    this.tension = Math.max(0, Math.min(1, value));
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Studio Mastering Chain: Compressor -> 3200 Hz Warm Lowpass -> Master Gain
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -18;
      this.compressor.knee.value = 24;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.01;
      this.compressor.release.value = 0.25;

      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = 'lowpass';
      this.masterFilter.frequency.value = 3200;
      this.masterFilter.Q.value = 0.55;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = GameState.muted ? 0 : 0.72;

      this.compressor.connect(this.masterFilter);
      this.masterFilter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Parallel Filtered Reverb / Echo Send Bus (0.28s delay, 0.22 feedback)
      const delay = this.ctx.createDelay(1.0);
      delay.delayTime.value = 0.28;
      const fbFilter = this.ctx.createBiquadFilter();
      fbFilter.type = 'lowpass';
      fbFilter.frequency.value = 1550;
      const fbGain = this.ctx.createGain();
      fbGain.gain.value = 0.22;
      const wetReturn = this.ctx.createGain();
      wetReturn.gain.value = 0.26;

      this.compressor.connect(delay);
      delay.connect(fbFilter);
      fbFilter.connect(fbGain);
      fbGain.connect(delay);
      delay.connect(wetReturn);
      wetReturn.connect(this.masterFilter);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.9;
      this.sfxBus.connect(this.compressor);

      // Soft pink-filtered noise buffer
      const sr = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sr, sr);
      const data = this.noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < sr; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.065 * w) / 1.065;
        data[i] = last * 2.3;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  // ==================== SYNTHESIZED MEXICAN-INDIE INSTRUMENTS ====================

  /**
   * 1. Nylon-String Guitar / Harp: 8ms attack, 450ms decay, dynamic closing low-pass filter!
   */
  private playGuitarPluck(
    dest: AudioNode,
    freq: number,
    decaySec = 0.48,
    vol = 0.1,
    offsetSec = 0
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + offsetSec;

    const osc = this.ctx.createOscillator();
    const bodyOsc = this.ctx.createOscillator();
    const dynFilter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(freq * 2, now);

    dynFilter.type = 'lowpass';
    dynFilter.frequency.setValueAtTime(Math.min(3400, freq * 5.2), now);
    dynFilter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.3), now + decaySec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.28;

    osc.connect(dynFilter);
    bodyOsc.connect(harmGain);
    harmGain.connect(dynFilter);
    dynFilter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    bodyOsc.start(now);
    osc.stop(now + decaySec + 0.04);
    bodyOsc.stop(now + decaySec + 0.04);
  }

  /**
   * 2. Warm Rosewood Marimba: fundamental sine + 4x woody harmonic with rapid decay.
   */
  private playMarimba(
    dest: AudioNode,
    freq: number,
    durSec = 0.28,
    vol = 0.095,
    offsetSec = 0
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + offsetSec;

    const fund = this.ctx.createOscillator();
    const woodHarm = this.ctx.createOscillator();
    const fundGain = this.ctx.createGain();
    const woodGain = this.ctx.createGain();

    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, now);

    woodHarm.type = 'sine';
    woodHarm.frequency.setValueAtTime(freq * 4, now);

    fundGain.gain.setValueAtTime(0.0001, now);
    fundGain.gain.linearRampToValueAtTime(vol, now + 0.004);
    fundGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    woodGain.gain.setValueAtTime(0.0001, now);
    woodGain.gain.linearRampToValueAtTime(vol * 0.22, now + 0.003);
    woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    fund.connect(fundGain);
    woodHarm.connect(woodGain);
    fundGain.connect(dest);
    woodGain.connect(dest);

    fund.start(now);
    woodHarm.start(now);
    fund.stop(now + durSec + 0.03);
    woodHarm.stop(now + 0.07);
  }

  /**
   * 3. Nostalgic Ocarina / Clay Flute: triangle wave + 4.8 Hz LFO vibrato + 60ms breathy attack!
   */
  private playOcarina(
    dest: AudioNode,
    freq: number,
    durSec: number,
    vol = 0.075,
    offsetSec = 0
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + offsetSec;

    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const toneFilter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.8, now);
    lfoGain.gain.setValueAtTime(freq * 0.007, now); // Subtle natural vibrato

    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = Math.min(2400, freq * 2.6);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.06);
    gain.gain.setValueAtTime(vol * 0.88, now + Math.max(0.07, durSec * 0.72));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(toneFilter);
    toneFilter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + durSec + 0.04);
    lfo.stop(now + durSec + 0.04);
  }

  /**
   * 4. Warm Atmospheric Pad & Soft Bass
   */
  private playWarmPad(dest: AudioNode, midis: number[], durSec: number, vol = 0.034): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const m of midis) {
      const f = midiToFreq(m);
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      o1.type = 'sine';
      o1.frequency.value = f;
      o1.detune.value = -4;

      o2.type = 'triangle';
      o2.frequency.value = f;
      o2.detune.value = 4;

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      o1.connect(g);
      o2.connect(g);
      g.connect(dest);
      o1.start(now);
      o2.start(now);
      o1.stop(now + durSec + 0.05);
      o2.stop(now + durSec + 0.05);
    }
  }

  private playWarmBass(dest: AudioNode, freq: number, durSec: number, vol = 0.1): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + durSec + 0.03);
  }

  private playSoftPerc(dest: AudioNode, isKick: boolean, scale = 1): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (isKick) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(104, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
      g.gain.setValueAtTime(0.065 * scale, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1650;
      f.Q.value = 2.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.022 * scale, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      src.connect(f);
      f.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + 0.05);
    }
  }

  // ==================== 1.2s CROSSFADE MUSIC ENGINE ====================

  public playMusic(theme: MusicTheme): void {
    if (this.activeChannel && this.activeChannel.theme === theme && !this.activeChannel.stopped) {
      return;
    }

    this.unlock();
    if (!this.ctx || !this.compressor) return;

    const now = this.ctx.currentTime;

    // Crossfade out previous channel smoothly over 1.2s!
    if (this.activeChannel) {
      const prev = this.activeChannel;
      prev.stopped = true;
      if (prev.timerId !== null) window.clearTimeout(prev.timerId);
      prev.bus.gain.cancelScheduledValues(now);
      prev.bus.gain.setValueAtTime(Math.max(0.0001, prev.bus.gain.value), now);
      prev.bus.gain.linearRampToValueAtTime(0.0001, now + 1.2);
      window.setTimeout(() => {
        try {
          prev.bus.disconnect();
        } catch {
          // ignore already disconnected
        }
      }, 1350);
      this.activeChannel = null;
    }

    if (theme === 'none') return;

    const channelBus = this.ctx.createGain();
    channelBus.gain.setValueAtTime(0.0001, now);
    channelBus.gain.linearRampToValueAtTime(1.0, now + 1.2); // 1.2s fade in!
    channelBus.connect(this.compressor);

    const channel: ActiveChannel = {
      theme,
      bus: channelBus,
      timerId: null,
      stopped: false
    };
    this.activeChannel = channel;

    const comp = this.buildSixteenBarComposition(theme);
    let stepCounter = 0;

    const tick = () => {
      if (channel.stopped) return;
      if (!GameState.paused && !GameState.muted && this.ctx && this.ctx.state === 'running') {
        const stepsPerBar = comp.stepsPerBar; // 8 in 4/4, 6 in 3/4 Waltz (Level 4)!
        const totalSteps = comp.bars.length * stepsPerBar;
        const s = stepCounter % totalSteps;
        const barIdx = Math.floor(s / stepsPerBar);
        const beat = s % stepsPerBar;
        const bar = comp.bars[barIdx];
        const stepSec = comp.stepMs / 1000;

        // Pad at start of every bar
        if (beat === 0) {
          this.playWarmPad(channel.bus, bar.pad, stepSec * stepsPerBar * 1.12, comp.padVol);
        }

        // Bass pulse
        const bassMidi = bar.bass[beat];
        if (bassMidi && bassMidi > 0) {
          this.playWarmBass(channel.bus, midiToFreq(bassMidi), stepSec * 2.8, comp.bassVol);
        }

        // Nylon Guitar / Harp Arpeggio
        const gMidi = bar.guitarArp[beat];
        if (gMidi && gMidi > 0) {
          this.playGuitarPluck(channel.bus, midiToFreq(gMidi), comp.guitarDecay, comp.guitarVol);
        }

        // Rosewood Marimba
        if (bar.marimba) {
          const mMidi = bar.marimba[beat];
          if (mMidi && mMidi > 0) {
            this.playMarimba(channel.bus, midiToFreq(mMidi), 0.3, comp.marimbaVol);
          }
        }

        // Expressive Ocarina / Flute Melody
        if (bar.ocarina) {
          for (const note of bar.ocarina) {
            if (note.beat === beat) {
              this.playOcarina(
                channel.bus,
                midiToFreq(note.midi),
                note.durBeats * stepSec * 0.95,
                comp.ocarinaVol
              );
            }
          }
        }

        // Percussion when energetic or tense
        const percAmt = Math.max(comp.basePerc, this.tension * 0.75);
        if (percAmt > 0.18) {
          if (beat === 0 || (stepsPerBar === 8 && beat === 4 && percAmt > 0.45)) {
            this.playSoftPerc(channel.bus, true, percAmt);
          } else if (beat % 2 === 1) {
            this.playSoftPerc(channel.bus, false, percAmt);
          }
        }

        stepCounter++;
      }
      channel.timerId = window.setTimeout(tick, comp.stepMs);
    };

    channel.timerId = window.setTimeout(tick, 80);
  }

  public stopMusic(): void {
    this.playMusic('none');
  }

  // ==================== 16-BAR COMPOSITIONS PER LEVEL ====================

  private buildSixteenBarComposition(theme: MusicTheme): {
    bars: CompositionBar[];
    stepsPerBar: number;
    stepMs: number;
    padVol: number;
    bassVol: number;
    guitarVol: number;
    guitarDecay: number;
    marimbaVol: number;
    ocarinaVol: number;
    basePerc: number;
  } {
    // 1. Title / Intro / Level 1: Minimalist D Minor Ballad (16 bars, slow nylon guitar + mist pad + lonely ocarina)
    if (theme === 'title' || theme === 'intro' || theme === 'level1') {
      const eightA: CompositionBar[] = [
        { pad: [50, 53, 57], bass: [38, 0, 0, 0, 0, 0, 0, 0], guitarArp: [62, 0, 65, 69, 74, 0, 69, 0], ocarina: [{ beat: 4, midi: 74, durBeats: 4 }] },
        { pad: [55, 58, 62], bass: [43, 0, 0, 0, 0, 0, 0, 0], guitarArp: [62, 0, 67, 70, 74, 0, 70, 0] },
        { pad: [53, 58, 62], bass: [46, 0, 0, 0, 53, 0, 0, 0], guitarArp: [65, 0, 70, 74, 77, 0, 74, 0], ocarina: [{ beat: 2, midi: 77, durBeats: 3 }, { beat: 5, midi: 76, durBeats: 3 }] },
        { pad: [52, 57, 61], bass: [45, 0, 0, 0, 0, 0, 0, 0], guitarArp: [61, 0, 64, 69, 73, 0, 69, 0] },
        { pad: [53, 57, 62], bass: [41, 0, 0, 0, 0, 0, 0, 0], guitarArp: [62, 0, 69, 72, 76, 0, 72, 0], ocarina: [{ beat: 0, midi: 74, durBeats: 4 }, { beat: 4, midi: 72, durBeats: 4 }] },
        { pad: [52, 55, 58], bass: [43, 0, 0, 0, 50, 0, 0, 0], guitarArp: [64, 0, 67, 70, 74, 0, 67, 0] },
        { pad: [50, 55, 58], bass: [34, 0, 0, 0, 0, 0, 0, 0], guitarArp: [62, 0, 65, 70, 74, 0, 65, 0], ocarina: [{ beat: 2, midi: 70, durBeats: 4 }, { beat: 6, midi: 69, durBeats: 2 }] },
        { pad: [52, 57, 61], bass: [33, 0, 0, 0, 45, 0, 0, 0], guitarArp: [61, 0, 64, 69, 73, 69, 64, 0] }
      ];
      // Second 8 bars lift an octave in gentle hope
      const eightB: CompositionBar[] = eightA.map((b, idx) => ({
        ...b,
        guitarArp: b.guitarArp.map((n, j) => (j === 5 && n === 0 ? 74 : n)),
        ocarina:
          idx % 2 === 1
            ? [{ beat: 0, midi: 76 + (idx % 3), durBeats: 4 }, { beat: 4, midi: 74, durBeats: 4 }]
            : b.ocarina
      }));
      return {
        bars: [...eightA, ...eightB],
        stepsPerBar: 8,
        stepMs: theme === 'level1' ? 310 : 285,
        padVol: 0.036,
        bassVol: 0.09,
        guitarVol: 0.088,
        guitarDecay: 0.56,
        marimbaVol: 0,
        ocarinaVol: 0.062,
        basePerc: 0
      };
    }

    // 2. Level 2: Energetic & Tense A Harmonic Minor (16 bars: pulsed bass + rapid nylon arpeggio + soft percussion)
    if (theme === 'level2') {
      const amBars: CompositionBar[] = [
        { pad: [57, 60, 64], bass: [45, 0, 45, 0, 52, 0, 45, 0], guitarArp: [69, 72, 76, 81, 76, 72, 69, 72], ocarina: [{ beat: 0, midi: 81, durBeats: 3 }, { beat: 4, midi: 79, durBeats: 4 }] },
        { pad: [50, 53, 57], bass: [38, 0, 38, 0, 45, 0, 38, 0], guitarArp: [69, 74, 77, 81, 77, 74, 69, 74] },
        { pad: [53, 57, 60], bass: [41, 0, 41, 0, 48, 0, 41, 0], guitarArp: [69, 72, 77, 81, 84, 81, 77, 72], ocarina: [{ beat: 2, midi: 80, durBeats: 3 }, { beat: 5, midi: 76, durBeats: 3 }] },
        { pad: [52, 56, 59], bass: [40, 0, 40, 0, 47, 0, 52, 0], guitarArp: [68, 71, 76, 80, 76, 71, 68, 71] },
        { pad: [57, 60, 64], bass: [48, 0, 48, 0, 45, 0, 48, 0], guitarArp: [72, 76, 81, 84, 81, 76, 72, 76], ocarina: [{ beat: 0, midi: 84, durBeats: 4 }, { beat: 4, midi: 83, durBeats: 4 }] },
        { pad: [50, 53, 59], bass: [47, 0, 47, 0, 41, 0, 47, 0], guitarArp: [71, 74, 77, 83, 77, 74, 71, 74] },
        { pad: [53, 57, 64], bass: [41, 0, 41, 0, 45, 0, 41, 0], guitarArp: [69, 72, 76, 81, 76, 72, 69, 72], ocarina: [{ beat: 0, midi: 81, durBeats: 3 }, { beat: 3, midi: 80, durBeats: 5 }] },
        { pad: [52, 56, 62], bass: [40, 0, 44, 0, 47, 0, 52, 0], guitarArp: [68, 71, 74, 80, 83, 80, 76, 71] }
      ];
      const amVar: CompositionBar[] = amBars.map((b, i) => ({
        ...b,
        marimba: i % 2 === 0 ? [0, 0, 81, 0, 0, 0, 76, 0] : [0, 0, 77, 0, 0, 80, 0, 0]
      }));
      return {
        bars: [...amBars, ...amVar],
        stepsPerBar: 8,
        stepMs: 195,
        padVol: 0.032,
        bassVol: 0.11,
        guitarVol: 0.085,
        guitarDecay: 0.36,
        marimbaVol: 0.065,
        ocarinaVol: 0.068,
        basePerc: 0.45
      };
    }

    // 3. Level 3: Mysterious & Hopeful Milpa (16 bars: spaced wooden marimba + echoing soft ocarina)
    if (theme === 'level3') {
      const milpa8: CompositionBar[] = [
        { pad: [52, 55, 59], bass: [40, 0, 0, 0, 47, 0, 0, 0], guitarArp: [64, 0, 0, 71, 0, 0, 67, 0], marimba: [76, 0, 79, 0, 83, 0, 0, 0], ocarina: [{ beat: 4, midi: 79, durBeats: 4 }] },
        { pad: [55, 59, 62], bass: [43, 0, 0, 0, 50, 0, 0, 0], guitarArp: [67, 0, 0, 74, 0, 0, 71, 0], marimba: [74, 0, 79, 0, 81, 0, 0, 0] },
        { pad: [57, 61, 64], bass: [45, 0, 0, 0, 52, 0, 0, 0], guitarArp: [69, 0, 0, 76, 0, 0, 73, 0], marimba: [76, 0, 81, 0, 85, 0, 0, 0], ocarina: [{ beat: 2, midi: 81, durBeats: 3 }, { beat: 5, midi: 79, durBeats: 3 }] },
        { pad: [54, 57, 62], bass: [47, 0, 0, 0, 42, 0, 0, 0], guitarArp: [66, 0, 0, 74, 0, 0, 69, 0], marimba: [74, 0, 78, 0, 81, 0, 78, 0] },
        { pad: [48, 55, 59], bass: [36, 0, 0, 0, 43, 0, 0, 0], guitarArp: [64, 0, 0, 72, 0, 0, 67, 0], marimba: [76, 0, 79, 0, 84, 0, 0, 0], ocarina: [{ beat: 0, midi: 83, durBeats: 4 }, { beat: 4, midi: 79, durBeats: 4 }] },
        { pad: [55, 59, 62], bass: [43, 0, 0, 0, 0, 0, 0, 0], guitarArp: [67, 0, 0, 74, 0, 0, 71, 0], marimba: [79, 0, 74, 0, 71, 0, 0, 0] },
        { pad: [50, 57, 62], bass: [38, 0, 0, 0, 45, 0, 0, 0], guitarArp: [66, 0, 0, 74, 0, 0, 69, 0], marimba: [74, 0, 78, 0, 81, 0, 0, 0], ocarina: [{ beat: 2, midi: 78, durBeats: 6 }] },
        { pad: [52, 57, 61], bass: [45, 0, 0, 0, 0, 0, 0, 0], guitarArp: [64, 0, 0, 69, 0, 0, 73, 0], marimba: [73, 0, 76, 0, 81, 0, 76, 0] }
      ];
      return {
        bars: [...milpa8, ...milpa8],
        stepsPerBar: 8,
        stepMs: 265,
        padVol: 0.035,
        bassVol: 0.085,
        guitarVol: 0.07,
        guitarDecay: 0.5,
        marimbaVol: 0.095,
        ocarinaVol: 0.072,
        basePerc: 0.15
      };
    }

    // 4. Level 4: Melancholic 3/4 Waltz (6 eighth-note steps per bar x 16 bars! Flowing harp/guitar + nostalgic waltz melody)
    if (theme === 'level4') {
      const waltz8: CompositionBar[] = [
        { pad: [50, 53, 57], bass: [38, 0, 57, 0, 57, 0], guitarArp: [62, 69, 74, 77, 74, 69], ocarina: [{ beat: 0, midi: 81, durBeats: 4 }, { beat: 4, midi: 77, durBeats: 2 }] },
        { pad: [48, 55, 60], bass: [40, 0, 55, 0, 55, 0], guitarArp: [64, 67, 72, 76, 72, 67], ocarina: [{ beat: 0, midi: 79, durBeats: 6 }] },
        { pad: [53, 57, 60], bass: [41, 0, 57, 0, 57, 0], guitarArp: [65, 69, 72, 77, 72, 69], ocarina: [{ beat: 0, midi: 77, durBeats: 4 }, { beat: 4, midi: 74, durBeats: 2 }] },
        { pad: [55, 58, 62], bass: [43, 0, 58, 0, 58, 0], guitarArp: [67, 70, 74, 79, 74, 70], ocarina: [{ beat: 0, midi: 74, durBeats: 6 }] },
        { pad: [50, 57, 62], bass: [45, 0, 57, 0, 57, 0], guitarArp: [62, 69, 74, 77, 74, 69], ocarina: [{ beat: 0, midi: 77, durBeats: 3 }, { beat: 3, midi: 79, durBeats: 3 }] },
        { pad: [46, 53, 58], bass: [46, 0, 58, 0, 58, 0], guitarArp: [62, 70, 74, 81, 74, 70], ocarina: [{ beat: 0, midi: 81, durBeats: 4 }, { beat: 4, midi: 77, durBeats: 2 }] },
        { pad: [52, 57, 62], bass: [45, 0, 57, 0, 57, 0], guitarArp: [64, 69, 74, 76, 74, 69], ocarina: [{ beat: 0, midi: 76, durBeats: 6 }] },
        { pad: [49, 55, 57], bass: [45, 0, 55, 0, 52, 0], guitarArp: [61, 67, 69, 73, 69, 67] }
      ];
      const waltz8B: CompositionBar[] = waltz8.map((b, idx) => ({
        ...b,
        marimba: idx % 2 === 0 ? [0, 0, 86, 0, 81, 0] : [0, 0, 84, 0, 79, 0]
      }));
      return {
        bars: [...waltz8, ...waltz8B],
        stepsPerBar: 6, // Authentic 3/4 Waltz!
        stepMs: 235,
        padVol: 0.036,
        bassVol: 0.095,
        guitarVol: 0.092,
        guitarDecay: 0.52,
        marimbaVol: 0.06,
        ocarinaVol: 0.075,
        basePerc: 0.2
      };
    }

    // 5. Level 5 & MemoryReveal: Radiant Warm D Major Fiesta (16 bars: joyful marimba + festive guitar + soaring ocarina!)
    const fiesta8: CompositionBar[] = [
      { pad: [50, 54, 57], bass: [38, 0, 45, 0, 50, 0, 45, 0], guitarArp: [62, 66, 69, 74, 78, 74, 69, 66], marimba: [74, 0, 78, 81, 0, 78, 74, 0], ocarina: [{ beat: 0, midi: 86, durBeats: 4 }, { beat: 4, midi: 85, durBeats: 4 }] },
      { pad: [55, 59, 62], bass: [43, 0, 50, 0, 55, 0, 50, 0], guitarArp: [67, 71, 74, 79, 83, 79, 74, 71], marimba: [79, 0, 83, 86, 0, 83, 79, 0], ocarina: [{ beat: 0, midi: 83, durBeats: 6 }] },
      { pad: [54, 57, 62], bass: [47, 0, 54, 0, 47, 0, 54, 0], guitarArp: [66, 69, 74, 78, 81, 78, 74, 69], marimba: [78, 0, 81, 86, 0, 81, 78, 0], ocarina: [{ beat: 0, midi: 81, durBeats: 4 }, { beat: 4, midi: 78, durBeats: 4 }] },
      { pad: [52, 57, 61], bass: [45, 0, 52, 0, 45, 0, 52, 0], guitarArp: [64, 69, 73, 76, 81, 76, 73, 69], marimba: [76, 0, 81, 85, 0, 81, 76, 0] },
      { pad: [54, 57, 62], bass: [42, 0, 50, 0, 45, 0, 50, 0], guitarArp: [62, 66, 69, 74, 81, 78, 74, 69], marimba: [74, 78, 81, 0, 86, 0, 81, 0], ocarina: [{ beat: 0, midi: 86, durBeats: 3 }, { beat: 3, midi: 88, durBeats: 3 }, { beat: 6, midi: 86, durBeats: 2 }] },
      { pad: [55, 59, 62], bass: [43, 0, 50, 0, 55, 0, 50, 0], guitarArp: [67, 71, 74, 79, 83, 79, 74, 71], marimba: [79, 83, 86, 0, 83, 0, 79, 0] },
      { pad: [52, 55, 59], bass: [40, 0, 47, 0, 52, 0, 47, 0], guitarArp: [64, 67, 71, 76, 79, 76, 71, 67], marimba: [76, 0, 79, 83, 0, 79, 76, 0], ocarina: [{ beat: 0, midi: 83, durBeats: 4 }, { beat: 4, midi: 81, durBeats: 4 }] },
      { pad: [52, 57, 61], bass: [45, 0, 52, 0, 57, 0, 52, 0], guitarArp: [64, 69, 73, 76, 81, 85, 81, 76], marimba: [76, 81, 85, 0, 88, 0, 85, 0] }
    ];
    return {
      bars: [...fiesta8, ...fiesta8],
      stepsPerBar: 8,
      stepMs: theme === 'reveal' ? 275 : 200,
      padVol: 0.04,
      bassVol: 0.1,
      guitarVol: 0.09,
      guitarDecay: 0.44,
      marimbaVol: 0.09,
      ocarinaVol: 0.075,
      basePerc: theme === 'reveal' ? 0.15 : 0.42
    };
  }

  // ==================== SFX ====================

  public playStep(surface: StepSurface = 'stone'): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    if (surface === 'stone') {
      this.playWarmBass(this.sfxBus, 155 + Math.random() * 25, 0.04, 0.038);
      this.playSoftPerc(this.sfxBus, false, 0.45);
    } else if (surface === 'wood') {
      this.playMarimba(this.sfxBus, 130 + Math.random() * 18, 0.055, 0.05);
    } else {
      this.playSoftPerc(this.sfxBus, false, 0.7);
    }
  }

  public playJump(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 245 + Math.random() * 20;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.85, now + 0.14);
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playLand(surface: StepSurface = 'stone'): void {
    this.playStep(surface);
    if (this.sfxBus) this.playSoftPerc(this.sfxBus, true, 0.65);
  }

  public playDash(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1550, now);
    f.frequency.exponentialRampToValueAtTime(380, now + 0.17);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.095, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 0.19);
    this.playGuitarPluck(this.sfxBus, midiToFreq(62), 0.18, 0.065);
  }

  public playLightPulse(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    const notes = [62, 69, 74, 78, 86];
    notes.forEach((m, idx) => {
      this.playGuitarPluck(this.sfxBus!, midiToFreq(m), 0.65, 0.085, idx * 0.04);
    });
  }

  public playCandleLight(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    [62, 66, 69, 74].forEach((m, idx) => {
      this.playMarimba(this.sfxBus!, midiToFreq(m), 0.45, 0.08, idx * 0.055);
    });
  }

  public playShadowAlert(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    this.playGuitarPluck(this.sfxBus, midiToFreq(57), 0.24, 0.1, 0);
    this.playGuitarPluck(this.sfxBus, midiToFreq(61), 0.28, 0.105, 0.085);
  }

  public playShadowHit(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    this.playSoftPerc(this.sfxBus, true, 1.8);
    this.playWarmBass(this.sfxBus, 88, 0.28, 0.16);
  }

  public playLogBubble(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    this.playMarimba(this.sfxBus, 310 + Math.random() * 80, 0.09, 0.055);
  }

  public playWindGust(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(500, now);
    f.frequency.exponentialRampToValueAtTime(980, now + 1.5);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.1, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 1.55);
  }

  public playSplash(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(920, now);
    f.frequency.exponentialRampToValueAtTime(240, now + 0.3);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 0.33);
    this.playMarimba(this.sfxBus, midiToFreq(62), 0.22, 0.075, 0.04);
  }

  public playPhotoCollect(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    [62, 66, 69, 74, 78, 86].forEach((m, idx) => {
      this.playGuitarPluck(this.sfxBus!, midiToFreq(m), 0.85, 0.1, idx * 0.075);
    });
  }

  /**
   * Ascending emotional anthem on Ocarina + Harp + Marimba when Chispa becomes a Shooting Star!
   */
  public playShootingStar(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    const scale = [62, 66, 69, 74, 78, 81, 86, 90, 93, 98];
    scale.forEach((m, i) => {
      this.playGuitarPluck(this.sfxBus!, midiToFreq(m), 0.9, 0.095, i * 0.085);
      if (i % 2 === 0) {
        this.playMarimba(this.sfxBus!, midiToFreq(m), 0.45, 0.08, i * 0.085);
      }
    });
    // Soaring ascending Ocarina climax phrase!
    this.playOcarina(this.sfxBus, midiToFreq(74), 0.55, 0.09, 0.3);
    this.playOcarina(this.sfxBus, midiToFreq(78), 0.55, 0.09, 0.85);
    this.playOcarina(this.sfxBus, midiToFreq(81), 0.65, 0.095, 1.4);
    this.playOcarina(this.sfxBus, midiToFreq(86), 1.4, 0.105, 2.05);
  }

  public playVoiceBlip(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    this.playMarimba(this.sfxBus, 390 + Math.random() * 45, 0.06, 0.03);
  }

  public playUiMove(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    this.playMarimba(this.sfxBus, midiToFreq(69), 0.09, 0.065);
  }

  public playUiConfirm(): void {
    if (GameState.muted) return;
    this.unlock();
    if (!this.sfxBus) return;
    this.playGuitarPluck(this.sfxBus, midiToFreq(62), 0.25, 0.085, 0);
    this.playGuitarPluck(this.sfxBus, midiToFreq(69), 0.38, 0.09, 0.065);
  }
}

export const SoundManager = new StudioSoundManager();
