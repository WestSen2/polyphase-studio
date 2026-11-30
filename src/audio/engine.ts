import { euclidean } from '../rhythm/euclidean';
import type { RhythmTrack, StudioState } from '../state/types';
import { isTrackAudible } from './audibility';
import { TransportClock } from './scheduler';
import { PercussionSynth } from './synth';

interface EngineOptions {
  onStep: (step: number) => void;
}

export class AudioEngine {
  private context?: AudioContext;
  private master?: GainNode;
  private synth?: PercussionSynth;
  private clock = new TransportClock();
  private timer?: number;
  private frame?: number;
  private visualQueue: { step: number; time: number }[] = [];
  private lastVisualStep = -1;
  private resumeStep = 0;
  private playing = false;

  constructor(private state: StudioState, private options: EngineOptions) {}

  updateState(state: StudioState): void {
    this.state = state;
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(state.masterVolume, this.context.currentTime, 0.015);
    }
  }

  async start(): Promise<void> {
    if (this.playing) return;
    const context = await this.ensureContext();
    this.clock.reset(context.currentTime + 0.065, this.resumeStep);
    this.visualQueue = [];
    this.lastVisualStep = -1;
    this.playing = true;
    this.schedule();
    this.timer = window.setTimeout(() => this.tick(), 25);
    this.frame = requestAnimationFrame(() => this.draw());
  }

  pause(): void {
    if (this.playing && this.lastVisualStep >= 0) this.resumeStep = this.lastVisualStep + 1;
    this.halt();
  }

  stop(): void {
    this.resumeStep = 0;
    this.halt();
  }

  private halt(): void {
    this.playing = false;
    if (this.timer !== undefined) window.clearTimeout(this.timer);
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.timer = undefined;
    this.frame = undefined;
    this.visualQueue = [];
    this.lastVisualStep = -1;
    this.synth?.stopAll();
    this.options.onStep(-1);
  }

  async audition(track: RhythmTrack): Promise<void> {
    const context = await this.ensureContext();
    this.synth?.trigger(track, context.currentTime + 0.012);
  }

  dispose(): void {
    this.stop();
    void this.context?.close();
    this.context = undefined;
  }

  private async ensureContext(): Promise<AudioContext> {
    if (!this.context) {
      this.context = new AudioContext({ latencyHint: 'interactive' });
      const compressor = this.context.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 18;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.18;
      this.master = this.context.createGain();
      this.master.gain.value = this.state.masterVolume;
      this.master.connect(compressor).connect(this.context.destination);
      this.synth = new PercussionSynth(this.context, this.master);
    }
    if (this.context.state === 'suspended') await this.context.resume();
    if (this.context.state !== 'running') throw new Error('Your browser blocked audio. Press play again to allow sound.');
    return this.context;
  }

  private tick(): void {
    if (!this.playing) return;
    this.schedule();
    this.timer = window.setTimeout(() => this.tick(), 25);
  }

  private schedule(): void {
    if (!this.context || !this.synth) return;
    const events = this.clock.schedule(this.context.currentTime, this.state.bpm, this.state.swing);
    events.forEach(({ step, time }) => {
      this.visualQueue.push({ step, time });
      this.state.tracks.forEach((track) => {
        const pattern = euclidean(track.steps, track.pulses, track.rotation);
        if (pattern[step % track.steps] && isTrackAudible(track, this.state.tracks)) {
          this.synth?.trigger(track, time);
        }
      });
    });
  }

  private draw(): void {
    if (!this.playing || !this.context) return;
    let current = this.lastVisualStep;
    while (this.visualQueue.length && this.visualQueue[0].time <= this.context.currentTime) {
      current = this.visualQueue.shift()!.step;
    }
    if (current !== this.lastVisualStep) {
      this.lastVisualStep = current;
      this.options.onStep(current);
    }
    this.frame = requestAnimationFrame(() => this.draw());
  }
}
