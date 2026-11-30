import type { RhythmTrack } from '../state/types';

export class PercussionSynth {
  private noiseBuffer?: AudioBuffer;
  private active = new Set<AudioScheduledSourceNode>();

  constructor(private context: AudioContext, private destination: AudioNode) {}

  trigger(track: RhythmTrack, time: number): void {
    const output = this.context.createGain();
    const pan = this.context.createStereoPanner();
    pan.pan.setValueAtTime(track.pan, time);
    output.connect(pan).connect(this.destination);
    const level = Math.max(0.0001, track.volume);
    const decay = track.decay;

    switch (track.sound) {
      case 'kick': this.kick(track, output, time, level, decay); break;
      case 'snare': this.snare(track, output, time, level, decay); break;
      case 'hat': this.noiseHit(output, time, level * 0.55, Math.min(0.24, decay * 0.34), 'highpass', 6500 * track.tune, 0.7); break;
      case 'rim': this.rim(track, output, time, level, decay); break;
      case 'clap': this.clap(track, output, time, level, decay); break;
      case 'tom': this.tom(track, output, time, level, decay); break;
    }
  }

  stopAll(): void {
    this.active.forEach((source) => {
      try { source.stop(); } catch { /* Already stopped. */ }
    });
    this.active.clear();
  }

  private register<T extends AudioScheduledSourceNode>(source: T): T {
    this.active.add(source);
    source.onended = () => this.active.delete(source);
    return source;
  }

  private envelope(parameter: AudioParam, time: number, peak: number, duration: number): void {
    parameter.setValueAtTime(0.0001, time);
    parameter.exponentialRampToValueAtTime(Math.max(0.0001, peak), time + 0.003);
    parameter.exponentialRampToValueAtTime(0.0001, time + Math.max(0.012, duration));
  }

  private kick(track: RhythmTrack, output: GainNode, time: number, level: number, decay: number): void {
    const oscillator = this.register(this.context.createOscillator());
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(155 * track.tune, time);
    oscillator.frequency.exponentialRampToValueAtTime(43 * track.tune, time + 0.105);
    this.envelope(output.gain, time, level, Math.min(1.1, decay * 0.85));
    oscillator.connect(output);
    oscillator.start(time);
    oscillator.stop(time + Math.min(1.15, decay * 0.85 + 0.03));
  }

  private tom(track: RhythmTrack, output: GainNode, time: number, level: number, decay: number): void {
    const oscillator = this.register(this.context.createOscillator());
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(210 * track.tune, time);
    oscillator.frequency.exponentialRampToValueAtTime(92 * track.tune, time + 0.12);
    this.envelope(output.gain, time, level * 0.8, decay * 0.65);
    oscillator.connect(output);
    oscillator.start(time);
    oscillator.stop(time + decay * 0.65 + 0.03);
  }

  private snare(track: RhythmTrack, output: GainNode, time: number, level: number, decay: number): void {
    this.noiseHit(output, time, level * 0.8, decay * 0.48, 'bandpass', 1900 * track.tune, 0.8);
    const body = this.register(this.context.createOscillator());
    const bodyGain = this.context.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185 * track.tune, time);
    this.envelope(bodyGain.gain, time, level * 0.42, decay * 0.32);
    body.connect(bodyGain).connect(output);
    body.start(time);
    body.stop(time + decay * 0.32 + 0.03);
    output.gain.setValueAtTime(1, time);
  }

  private rim(track: RhythmTrack, output: GainNode, time: number, level: number, decay: number): void {
    const duration = Math.min(0.13, decay * 0.22);
    this.envelope(output.gain, time, level * 0.55, duration);
    [740, 1180].forEach((frequency, index) => {
      const oscillator = this.register(this.context.createOscillator());
      oscillator.type = index ? 'sine' : 'square';
      oscillator.frequency.setValueAtTime(frequency * track.tune, time);
      oscillator.connect(output);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.02);
    });
  }

  private clap(track: RhythmTrack, output: GainNode, time: number, level: number, decay: number): void {
    const noise = this.register(this.context.createBufferSource());
    noise.buffer = this.getNoise();
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450 * track.tune;
    filter.Q.value = 0.65;
    noise.connect(filter).connect(output);
    output.gain.setValueAtTime(0.0001, time);
    [0, 0.018, 0.036].forEach((offset, index) => {
      output.gain.setValueAtTime(0.0001, time + offset);
      output.gain.exponentialRampToValueAtTime(level * (0.75 - index * 0.12), time + offset + 0.002);
      output.gain.exponentialRampToValueAtTime(0.06, time + offset + 0.014);
    });
    output.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.09, decay * 0.35));
    noise.start(time);
    noise.stop(time + Math.max(0.12, decay * 0.35 + 0.03));
  }

  private noiseHit(output: GainNode, time: number, level: number, decay: number, filterType: BiquadFilterType, frequency: number, q: number): void {
    const source = this.register(this.context.createBufferSource());
    source.buffer = this.getNoise();
    const filter = this.context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = Math.min(18_000, frequency);
    filter.Q.value = q;
    const gain = this.context.createGain();
    this.envelope(gain.gain, time, level, Math.max(0.025, decay));
    source.connect(filter).connect(gain).connect(output);
    output.gain.setValueAtTime(1, time);
    source.start(time, Math.random() * 0.8);
    source.stop(time + Math.max(0.04, decay + 0.03));
  }

  private getNoise(): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    return buffer;
  }
}
