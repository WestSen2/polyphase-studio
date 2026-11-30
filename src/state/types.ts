export const STATE_VERSION = 2 as const;

export const SOUND_IDS = ['kick', 'snare', 'hat', 'rim', 'clap', 'tom'] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export interface RhythmTrack {
  id: string;
  name: string;
  color: string;
  sound: SoundId;
  steps: number;
  pulses: number;
  rotation: number;
  muted: boolean;
  solo: boolean;
  volume: number;
  tune: number;
  decay: number;
  pan: number;
}

export interface StudioState {
  version: typeof STATE_VERSION;
  bpm: number;
  swing: number;
  masterVolume: number;
  seed: string;
  tracks: RhythmTrack[];
}

export interface ValidationResult {
  state: StudioState;
  migrated: boolean;
  warnings: string[];
}

export const LIMITS = {
  bpm: { min: 40, max: 220 },
  swing: { min: 0, max: 0.65 },
  steps: { min: 2, max: 32 },
  tracks: { min: 1, max: 6 },
} as const;
