export interface ScheduledStep {
  step: number;
  time: number;
}

export const secondsPerStep = (bpm: number): number => 60 / bpm / 4;

export function swungStepTime(baseTime: number, step: number, bpm: number, swing: number): number {
  const duration = secondsPerStep(bpm);
  return baseTime + (step % 2 === 1 ? duration * swing * 0.5 : 0);
}

/**
 * Audio-time transport. JavaScript timers only wake this clock; they never
 * determine when a sound plays. A long stall skips expired grid positions.
 */
export class TransportClock {
  private step = 0;
  private baseTime = 0;

  reset(startTime: number, step = 0): void {
    this.baseTime = startTime;
    this.step = Math.max(0, Math.floor(step));
  }

  schedule(now: number, bpm: number, swing: number, lookahead = 0.12): ScheduledStep[] {
    const duration = secondsPerStep(bpm);
    const lateness = now - this.baseTime;
    if (lateness > 0.025) {
      const skipped = Math.ceil((lateness - 0.025) / duration);
      this.step += skipped;
      this.baseTime += skipped * duration;
    }

    const events: ScheduledStep[] = [];
    while (this.baseTime < now + lookahead && events.length < 64) {
      const time = swungStepTime(this.baseTime, this.step, bpm, swing);
      if (time >= now - 0.005) events.push({ step: this.step, time });
      this.step += 1;
      this.baseTime += duration;
    }
    return events;
  }
}
