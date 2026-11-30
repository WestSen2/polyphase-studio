import { describe, expect, it } from 'vitest';
import { createDefaultState, generateRandomState } from './defaults';
import { decodeShareState, encodeShareState, initialState, loadStoredState, readSharedLocation, saveStoredState, STORAGE_KEY } from './serialization';
import { studioReducer } from './reducer';
import { validateState } from './validation';

describe('state validation and migration', () => {
  it('migrates v1 tempo, percentage swing, and instrument names', () => {
    const result = validateState({ tempo: 98, swingPercent: 28, master: 0.6, seed: 'legacy', tracks: [{ id: 'a', instrument: 'membrane', steps: 12, pulses: 5 }] });
    expect(result.migrated).toBe(true);
    expect(result.state.version).toBe(2);
    expect(result.state.bpm).toBe(98);
    expect(result.state.swing).toBe(0.28);
    expect(result.state.masterVolume).toBe(0.6);
    expect(result.state.tracks[0].sound).toBe('kick');
  });

  it('clamps corrupt numeric values and constrains pulses to steps', () => {
    const { state } = validateState({ version: 2, bpm: 900, swing: -4, masterVolume: NaN, tracks: [{ id: 'x', steps: 1000, pulses: 2000, volume: 4, tune: -3, pan: 8 }] });
    expect(state.bpm).toBe(220);
    expect(state.swing).toBe(0);
    expect(state.masterVolume).toBe(0.78);
    expect(state.tracks[0].steps).toBe(32);
    expect(state.tracks[0].pulses).toBe(32);
    expect(state.tracks[0].volume).toBe(1);
    expect(state.tracks[0].tune).toBe(0.5);
    expect(state.tracks[0].pan).toBe(1);
  });

  it('restores defaults when tracks are missing and repairs duplicate ids', () => {
    expect(validateState({ version: 2, tracks: [] }).state.tracks).toHaveLength(4);
    const { state } = validateState({ version: 2, tracks: [{ id: 'same' }, { id: 'same' }] });
    expect(new Set(state.tracks.map((track) => track.id)).size).toBe(2);
  });

  it('limits imported tracks and rejects future versions', () => {
    const result = validateState({ version: 2, tracks: Array.from({ length: 12 }, () => ({})) });
    expect(result.state.tracks).toHaveLength(6);
    expect(result.warnings[0]).toContain('six');
    expect(() => validateState({ version: 99 })).toThrow('Unsupported');
    expect(() => validateState(null)).toThrow('object');
  });
});

describe('share serialization', () => {
  it('round-trips a complete state including Unicode track names', () => {
    const state = createDefaultState();
    state.tracks[0].name = '低い鼓';
    expect(decodeShareState(encodeShareState(state)).state).toEqual(state);
  });

  it('creates URL-safe payloads without padding', () => {
    const encoded = encodeShareState(createDefaultState());
    expect(encoded).toMatch(/^[a-zA-Z0-9_-]+$/);
    expect(encoded).not.toContain('=');
    expect(readSharedLocation(`#p=${encoded}`)?.state.bpm).toBe(112);
  });

  it('rejects malformed and oversized shares', () => {
    expect(() => decodeShareState('not+valid')).toThrow('malformed');
    expect(() => decodeShareState('')).toThrow('malformed');
    expect(() => decodeShareState('a'.repeat(20_001))).toThrow('malformed');
    expect(() => decodeShareState('bm90IGpzb24')).toThrow();
  });
});

describe('storage defense', () => {
  it('falls back cleanly for missing, malformed, or unavailable storage', () => {
    expect(loadStoredState(undefined)).toBeNull();
    expect(loadStoredState({ getItem: () => '{broken' })).toBeNull();
    expect(loadStoredState({ getItem: () => { throw new Error('denied'); } })).toBeNull();
    expect(initialState(undefined, '#p=bad+data').tracks).toHaveLength(4);
  });

  it('persists validated state and reports write failures', () => {
    let written = '';
    const storage = { setItem: (key: string, value: string) => { expect(key).toBe(STORAGE_KEY); written = value; } };
    expect(saveStoredState(storage, createDefaultState())).toBe(true);
    expect(JSON.parse(written).version).toBe(2);
    expect(saveStoredState({ setItem: () => { throw new Error('quota'); } }, createDefaultState())).toBe(false);
  });
});

describe('deterministic generation and reducer', () => {
  it('reproduces every parameter from the same seed', () => {
    expect(generateRandomState('ORBIT-1234')).toEqual(generateRandomState('ORBIT-1234'));
    expect(generateRandomState('ORBIT-1234')).not.toEqual(generateRandomState('ORBIT-1235'));
  });

  it('clamps pulses after a steps edit and enforces track limits', () => {
    const initial = createDefaultState();
    const shortened = studioReducer(initial, { type: 'update-track', id: initial.tracks[0].id, patch: { steps: 2, pulses: 4 } });
    expect(shortened.tracks[0].steps).toBe(2);
    expect(shortened.tracks[0].pulses).toBe(2);
    const oneTrack = { ...initial, tracks: [initial.tracks[0]] };
    expect(studioReducer(oneTrack, { type: 'remove-track', id: initial.tracks[0].id }).tracks).toHaveLength(1);
  });
});
