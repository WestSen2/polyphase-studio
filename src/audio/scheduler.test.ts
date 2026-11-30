import { describe, expect, it } from 'vitest';
import { secondsPerStep, swungStepTime, TransportClock } from './scheduler';

describe('step timing', () => {
  it('uses sixteenth notes on the audio timeline', () => {
    expect(secondsPerStep(120)).toBe(0.125);
    expect(secondsPerStep(60)).toBe(0.25);
  });

  it('delays only odd steps for swing', () => {
    expect(swungStepTime(1, 0, 120, 0.5)).toBe(1);
    expect(swungStepTime(1, 1, 120, 0.5)).toBeCloseTo(1.03125);
    expect(swungStepTime(1, 2, 120, 0.5)).toBe(1);
    expect(swungStepTime(1, 1, 120, 0)).toBe(1);
  });
});

describe('TransportClock', () => {
  it('schedules only inside the lookahead window', () => {
    const clock = new TransportClock();
    clock.reset(0.065);
    expect(clock.schedule(0, 120, 0)).toEqual([{ step: 0, time: 0.065 }]);
    expect(clock.schedule(0, 120, 0)).toEqual([]);
  });

  it('never duplicates steps across scheduler wake-ups', () => {
    const clock = new TransportClock();
    clock.reset(0.01);
    const first = clock.schedule(0, 120, 0, 0.3);
    const second = clock.schedule(0.1, 120, 0, 0.3);
    expect(first.map((event) => event.step)).toEqual([0, 1, 2]);
    expect(second.map((event) => event.step)).toEqual([3]);
  });

  it('skips expired steps after a long main-thread stall', () => {
    const clock = new TransportClock();
    clock.reset(0);
    const events = clock.schedule(10, 120, 0, 0.12);
    expect(events.length).toBeLessThanOrEqual(2);
    expect(events[0].step).toBeGreaterThanOrEqual(79);
    expect(events.every((event) => event.time >= 10)).toBe(true);
  });

  it('bounds work after an extreme tab suspension', () => {
    const clock = new TransportClock();
    clock.reset(0);
    const events = clock.schedule(100_000, 220, 0.65);
    expect(events.length).toBeLessThan(64);
    expect(events.every((event) => event.time >= 100_000)).toBe(true);
  });

  it('retains grid phase while skipping', () => {
    const clock = new TransportClock();
    clock.reset(0, 3);
    const [event] = clock.schedule(1, 120, 0);
    expect(event.step % 2).toBe(1);
    expect(event.time).toBeCloseTo(1);
  });

  it('can restart cleanly at a new audio time', () => {
    const clock = new TransportClock();
    clock.reset(0);
    clock.schedule(0, 120, 0);
    clock.reset(5, 0);
    expect(clock.schedule(5, 120, 0)[0]).toEqual({ step: 0, time: 5 });
  });
});
