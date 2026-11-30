/** Distribute pulses with Bjorklund's group-pairing algorithm. */
export function bjorklund(steps: number, pulses: number): boolean[] {
  if (!Number.isInteger(steps) || steps < 1) throw new RangeError('Steps must be a positive integer.');
  if (!Number.isInteger(pulses) || pulses < 0 || pulses > steps) {
    throw new RangeError('Pulses must be an integer between zero and steps.');
  }
  if (pulses === 0) return Array<boolean>(steps).fill(false);
  if (pulses === steps) return Array<boolean>(steps).fill(true);

  const groups: boolean[][] = [
    ...Array.from({ length: pulses }, () => [true]),
    ...Array.from({ length: steps - pulses }, () => [false]),
  ];
  let split = pulses;

  while (groups.length - split > 1) {
    const pairs = Math.min(split, groups.length - split);
    for (let index = 0; index < pairs; index += 1) {
      groups[index] = [...groups[index], ...groups[split + index]];
    }
    groups.splice(split, pairs);
    split = pairs;
  }

  return groups.flat();
}

/** Positive rotation moves pulses clockwise, or later in time. */
export function rotatePattern(pattern: readonly boolean[], rotation: number): boolean[] {
  if (pattern.length === 0) return [];
  const offset = ((Math.trunc(rotation) % pattern.length) + pattern.length) % pattern.length;
  return pattern.map((_, index) => pattern[(index - offset + pattern.length) % pattern.length]);
}

export function euclidean(steps: number, pulses: number, rotation = 0): boolean[] {
  return rotatePattern(bjorklund(steps, pulses), rotation);
}

export function patternToString(pattern: readonly boolean[]): string {
  return pattern.map((pulse) => (pulse ? '×' : '·')).join('');
}

export function pulseDistances(pattern: readonly boolean[]): number[] {
  const positions = pattern.flatMap((active, index) => (active ? [index] : []));
  return positions.map((position, index) => {
    const next = positions[(index + 1) % positions.length];
    return (next - position + pattern.length) % pattern.length || pattern.length;
  });
}
