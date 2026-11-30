import { describe, expect, it } from 'vitest';
import { bjorklund, euclidean, pulseDistances, rotatePattern } from './euclidean';
import { fullCycleLength, greatestCommonDivisor, leastCommonMultiple } from './cycle';

const bits = (value: string) => Array.from(value, (char) => char === '1');

describe('Bjorklund distribution', () => {
  it.each([
    [8, 3, '10010010'],
    [8, 5, '10110110'],
    [12, 5, '100101001010'],
    [16, 7, '1001010100101010'],
    [16, 4, '1000100010001000'],
  ])('builds E(%i,%i) as %s', (steps, pulses, expected) => {
    expect(bjorklund(steps, pulses)).toEqual(bits(expected));
  });

  it('handles empty, single, and full patterns', () => {
    expect(bjorklund(8, 0)).toEqual(Array(8).fill(false));
    expect(bjorklund(8, 1)).toEqual(bits('10000000'));
    expect(bjorklund(8, 8)).toEqual(Array(8).fill(true));
    expect(bjorklund(1, 1)).toEqual([true]);
  });

  it('preserves length and pulse count across the entire supported range', () => {
    for (let steps = 1; steps <= 32; steps += 1) {
      for (let pulses = 0; pulses <= steps; pulses += 1) {
        const pattern = bjorklund(steps, pulses);
        expect(pattern).toHaveLength(steps);
        expect(pattern.filter(Boolean)).toHaveLength(pulses);
      }
    }
  });

  it('distributes neighboring pulse distances as evenly as possible', () => {
    for (let steps = 2; steps <= 32; steps += 1) {
      for (let pulses = 2; pulses <= steps; pulses += 1) {
        const distances = pulseDistances(bjorklund(steps, pulses));
        expect(Math.max(...distances) - Math.min(...distances)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('rejects fractional and out-of-range values', () => {
    expect(() => bjorklund(0, 0)).toThrow(RangeError);
    expect(() => bjorklund(8, 9)).toThrow(RangeError);
    expect(() => bjorklund(8, -1)).toThrow(RangeError);
    expect(() => bjorklund(8.5, 3)).toThrow(RangeError);
  });
});

describe('rotation', () => {
  it('rotates positive values clockwise', () => {
    expect(euclidean(8, 3, 1)).toEqual(bits('01001001'));
    expect(euclidean(8, 3, -1)).toEqual(bits('00100101'));
  });

  it('wraps large rotations and preserves the source', () => {
    const source = bits('10010010');
    expect(rotatePattern(source, 9)).toEqual(rotatePattern(source, 1));
    expect(rotatePattern(source, -9)).toEqual(rotatePattern(source, -1));
    expect(source).toEqual(bits('10010010'));
    expect(rotatePattern([], 4)).toEqual([]);
  });
});

describe('cycle math', () => {
  it('computes gcd, lcm, and a full polymetric cycle', () => {
    expect(greatestCommonDivisor(12, 18)).toBe(6);
    expect(leastCommonMultiple(12, 18)).toBe(36);
    expect(fullCycleLength([16, 12, 8, 5])).toBe(240);
    expect(fullCycleLength([7, 11, 13])).toBe(1001);
  });
});
