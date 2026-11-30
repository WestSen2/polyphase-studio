import { createDefaultState, makeTrack, TRACK_COLORS } from './defaults';
import { LIMITS, STATE_VERSION, SOUND_IDS } from './types';
import type { RhythmTrack, SoundId, ValidationResult } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cleanText(value: unknown, fallback: string, maxLength: number): string {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, maxLength) : fallback;
}

function cleanSound(value: unknown, fallback: SoundId): SoundId {
  if (typeof value === 'string' && (SOUND_IDS as readonly string[]).includes(value)) return value as SoundId;
  const legacy: Record<string, SoundId> = { membrane: 'kick', noise: 'hat', metal: 'rim', perc: 'clap' };
  return typeof value === 'string' && legacy[value] ? legacy[value] : fallback;
}

function cleanTrack(value: unknown, index: number): RhythmTrack {
  const fallback = makeTrack(index);
  if (!isRecord(value)) return fallback;
  const steps = Math.round(clamp(finite(value.steps, fallback.steps), LIMITS.steps.min, LIMITS.steps.max));
  const color = typeof value.color === 'string' && /^#[0-9a-f]{6}$/i.test(value.color)
    ? value.color
    : TRACK_COLORS[index % TRACK_COLORS.length];
  return {
    id: cleanText(value.id, fallback.id, 48).replace(/[^a-zA-Z0-9_-]/g, '-'),
    name: cleanText(value.name, fallback.name, 20),
    color,
    sound: cleanSound(value.sound ?? value.instrument, fallback.sound),
    steps,
    pulses: Math.round(clamp(finite(value.pulses, Math.min(fallback.pulses, steps)), 0, steps)),
    rotation: Math.round(clamp(finite(value.rotation, 0), -32, 32)),
    muted: value.muted === true,
    solo: value.solo === true,
    volume: clamp(finite(value.volume, fallback.volume), 0, 1),
    tune: clamp(finite(value.tune, fallback.tune), 0.5, 2),
    decay: clamp(finite(value.decay, fallback.decay), 0.05, 1.5),
    pan: clamp(finite(value.pan, fallback.pan), -1, 1),
  };
}

/** Validate persisted/shared JSON and migrate the unversioned or v1 shape. */
export function validateState(input: unknown): ValidationResult {
  if (!isRecord(input)) throw new Error('Pattern data must be an object.');
  const version = input.version === undefined ? 1 : input.version;
  if (version !== 1 && version !== STATE_VERSION) throw new Error('Unsupported pattern version.');
  const warnings: string[] = [];
  const fallback = createDefaultState();
  const rawTracks = Array.isArray(input.tracks) ? input.tracks : [];
  if (rawTracks.length === 0) warnings.push('No valid tracks were found; default tracks were restored.');
  if (rawTracks.length > LIMITS.tracks.max) warnings.push('Only the first six tracks were imported.');

  const seen = new Set<string>();
  const tracks = (rawTracks.length ? rawTracks : fallback.tracks)
    .slice(0, LIMITS.tracks.max)
    .map((track, index) => {
      const cleaned = cleanTrack(track, index);
      if (seen.has(cleaned.id)) cleaned.id = `${cleaned.id}-${index + 1}`;
      seen.add(cleaned.id);
      return cleaned;
    });
  const rawSwing = finite(input.swing, finite(input.swingPercent, fallback.swing * 100) / 100);
  const swing = rawSwing > 1 ? rawSwing / 100 : rawSwing;

  return {
    state: {
      version: STATE_VERSION,
      bpm: Math.round(clamp(finite(input.bpm ?? input.tempo, fallback.bpm), LIMITS.bpm.min, LIMITS.bpm.max)),
      swing: clamp(finite(swing, fallback.swing), LIMITS.swing.min, LIMITS.swing.max),
      masterVolume: clamp(finite(input.masterVolume ?? input.master, fallback.masterVolume), 0, 1),
      seed: cleanText(input.seed, fallback.seed, 32),
      tracks,
    },
    migrated: version === 1,
    warnings,
  };
}
