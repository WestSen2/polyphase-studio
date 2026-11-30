export function greatestCommonDivisor(a: number, b: number): number {
  let left = Math.abs(a);
  let right = Math.abs(b);
  while (right) [left, right] = [right, left % right];
  return left;
}

export function leastCommonMultiple(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a * b) / greatestCommonDivisor(a, b);
}

export function fullCycleLength(steps: readonly number[]): number {
  return steps.reduce((cycle, step) => leastCommonMultiple(cycle, step), 1);
}
