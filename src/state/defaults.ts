import { createRandom, hashSeed } from '../rhythm/random';
import { LIMITS, STATE_VERSION, SOUND_IDS } from './types';
import type { RhythmTrack, SoundId, StudioState } from './types';

export const TRACK_COLORS = ['#d8ff63', '#ff8466', '#69d8d0', '#f5c45e', '#b7a2f7', '#80bfff'];
const NAMES = ['Low end', 'Clave', 'Static', 'Orbit', 'Ghost', 'Echo'];

export function makeTrack(index: number, overrides: Partial<RhythmTrack> = {}): RhythmTrack {
  return {
    id: `track-${index + 1}`,
    name: NAMES[index % NAMES.length],
    color: TRACK_COLORS[index % TRACK_COLORS.length],
    sound: SOUND_IDS[index % SOUND_IDS.length],
    steps: 16,
    pulses: 4,
    rotation: 0,
    muted: false,
    solo: false,
    volume: 0.78,
    tune: 1,
    decay: 0.55,
    pan: 0,
    ...overrides,
  };
}

export function createDefaultTracks(): RhythmTrack[] {
  return [
    makeTrack(0, { steps: 16, pulses: 4, volume: 0.9, decay: 0.68, pan: -0.08 }),
    makeTrack(1, { steps: 12, pulses: 5, rotation: 1, volume: 0.65, decay: 0.42, pan: 0.12 }),
    makeTrack(2, { steps: 8, pulses: 5, volume: 0.42, decay: 0.18, tune: 1.12, pan: 0.28 }),
    makeTrack(3, { steps: 5, pulses: 3, rotation: 1, volume: 0.52, decay: 0.24, tune: 0.86, pan: -0.28 }),
  ];
}

export function createDefaultState(): StudioState {
  return {
    version: STATE_VERSION,
    bpm: 112,
    swing: 0.12,
    masterVolume: 0.78,
    seed: 'ORBIT-2049',
    tracks: createDefaultTracks(),
  };
}

export interface Preset {
  id: string;
  name: string;
  subtitle: string;
  create: () => StudioState;
}

function presetState(bpm: number, seed: string, tracks: RhythmTrack[], swing = 0): StudioState {
  return { ...createDefaultState(), bpm, seed, tracks, swing };
}

export const PRESETS: Preset[] = [
  {
    id: 'polyverse', name: 'Polyverse', subtitle: '16 : 12 : 8 : 5',
    create: createDefaultState,
  },
  {
    id: 'tresillo', name: 'Tresillo', subtitle: '3 against 4',
    create: () => presetState(106, 'TIDAL-0308', [
      makeTrack(0, { steps: 16, pulses: 4, volume: 0.88 }),
      makeTrack(1, { steps: 8, pulses: 3, sound: 'rim', volume: 0.7 }),
      makeTrack(2, { steps: 16, pulses: 6, rotation: 1, sound: 'hat', volume: 0.38 }),
      makeTrack(3, { steps: 8, pulses: 5, rotation: 2, sound: 'clap', volume: 0.42 }),
    ], 0.18),
  },
  {
    id: 'bell', name: 'Bell garden', subtitle: '12 / 8 resonance',
    create: () => presetState(124, 'MOSS-1205', [
      makeTrack(0, { steps: 12, pulses: 3, volume: 0.82 }),
      makeTrack(1, { steps: 12, pulses: 5, sound: 'rim', tune: 1.3, volume: 0.62 }),
      makeTrack(2, { steps: 8, pulses: 5, sound: 'hat', volume: 0.4 }),
      makeTrack(3, { steps: 12, pulses: 7, rotation: 2, sound: 'tom', tune: 1.45, volume: 0.4 }),
    ], 0.08),
  },
  {
    id: 'fracture', name: 'Soft fracture', subtitle: '7 : 11 : 13 : 16',
    create: () => presetState(92, 'EMBER-7113', [
      makeTrack(0, { steps: 16, pulses: 3, volume: 0.86, decay: 0.9 }),
      makeTrack(1, { steps: 7, pulses: 3, sound: 'snare', volume: 0.45, decay: 0.3 }),
      makeTrack(2, { steps: 11, pulses: 4, sound: 'hat', volume: 0.33, tune: 0.8 }),
      makeTrack(3, { steps: 13, pulses: 5, sound: 'rim', volume: 0.5, tune: 1.6 }),
    ], 0.32),
  },
];

export function generateRandomState(seed: string): StudioState {
  const random = createRandom(seed);
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const lengths = [5, 7, 8, 11, 12, 13, 16];
  const sounds: SoundId[] = ['kick', 'snare', 'hat', 'rim', 'clap', 'tom'];
  const tracks = Array.from({ length: 4 }, (_, index) => {
    const steps = index === 0 ? pick([8, 12, 16]) : pick(lengths);
    const pulses = Math.max(1, Math.round(steps * (0.2 + random() * 0.45)));
    return makeTrack(index, {
      id: `track-${hashSeed(seed).toString(16)}-${index}`,
      name: NAMES[index],
      sound: index === 0 ? 'kick' : pick(sounds.slice(1)),
      steps,
      pulses,
      rotation: Math.floor(random() * steps),
      volume: index === 0 ? 0.88 : 0.38 + random() * 0.35,
      tune: 0.75 + random() * 0.65,
      decay: 0.18 + random() * 0.65,
      pan: (random() - 0.5) * 0.65,
    });
  });
  return {
    version: STATE_VERSION,
    bpm: Math.round(84 + random() * 64),
    swing: Math.round(random() * 35) / 100,
    masterVolume: 0.78,
    seed: seed.trim().slice(0, 32) || 'ORBIT-2049',
    tracks,
  };
}

export function createAdditionalTrack(index: number, id: string): RhythmTrack {
  return makeTrack(index % LIMITS.tracks.max, {
    id,
    steps: [7, 9, 11, 13, 16, 5][index % 6],
    pulses: 3,
    sound: SOUND_IDS[index % SOUND_IDS.length],
  });
}
