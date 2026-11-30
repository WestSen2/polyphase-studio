export function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Mulberry32: small, deterministic PRNG for reproducible patterns. */
export function createRandom(seed: string): () => number {
  let value = hashSeed(seed);
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let result = Math.imul(value ^ (value >>> 15), 1 | value);
    result ^= result + Math.imul(result ^ (result >>> 7), 61 | result);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed(): string {
  const words = ['ORBIT', 'TIDAL', 'EMBER', 'MOSS', 'NEON', 'DRIFT', 'PULSE', 'ION'];
  const values = new Uint32Array(2);
  crypto.getRandomValues(values);
  return `${words[values[0] % words.length]}-${(values[1] % 9000 + 1000).toString()}`;
}
