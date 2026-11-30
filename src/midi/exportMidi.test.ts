import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../state/defaults';
import type { StudioState } from '../state/types';
import { exportMidi, PPQ } from './exportMidi';
import { encodeVariableLength } from './vlq';

const text = (bytes: Uint8Array, start: number, length: number) => String.fromCharCode(...bytes.slice(start, start + length));
const uint32 = (bytes: Uint8Array, start: number) => new DataView(bytes.buffer, bytes.byteOffset + start, 4).getUint32(0);

function chunks(bytes: Uint8Array) {
  const result: { type: string; data: Uint8Array }[] = [];
  let offset = 0;
  while (offset < bytes.length) {
    const type = text(bytes, offset, 4);
    const length = uint32(bytes, offset + 4);
    result.push({ type, data: bytes.slice(offset + 8, offset + 8 + length) });
    offset += 8 + length;
  }
  return result;
}

function readVlq(data: Uint8Array, offset: number): { value: number; offset: number } {
  let value = 0;
  let byte = 0;
  do {
    byte = data[offset++];
    value = (value << 7) | (byte & 0x7f);
  } while (byte & 0x80);
  return { value, offset };
}

function noteOnTicks(data: Uint8Array): number[] {
  const ticks: number[] = [];
  let tick = 0;
  let offset = 0;
  while (offset < data.length) {
    const delta = readVlq(data, offset);
    offset = delta.offset;
    tick += delta.value;
    const status = data[offset++];
    if (status === 0xff) {
      offset += 1;
      const length = readVlq(data, offset);
      offset = length.offset + length.value;
      if (data[length.offset - 1] === 0x2f) break;
    } else {
      if (status === 0x99) ticks.push(tick);
      offset += 2;
    }
  }
  return ticks;
}

describe('MIDI variable-length quantities', () => {
  it.each([
    [0, [0x00]], [127, [0x7f]], [128, [0x81, 0x00]], [8192, [0xc0, 0x00]],
    [16383, [0xff, 0x7f]], [16384, [0x81, 0x80, 0x00]], [0x0fffffff, [0xff, 0xff, 0xff, 0x7f]],
  ])('encodes %i', (value, expected) => expect(encodeVariableLength(value)).toEqual(expected));

  it('rejects invalid values', () => {
    expect(() => encodeVariableLength(-1)).toThrow(RangeError);
    expect(() => encodeVariableLength(1.5)).toThrow(RangeError);
    expect(() => encodeVariableLength(0x10000000)).toThrow(RangeError);
  });
});

describe('Standard MIDI File export', () => {
  it('writes a format-1 header with 480 PPQ and one chunk per audible track', () => {
    const bytes = exportMidi(createDefaultState());
    expect(text(bytes, 0, 4)).toBe('MThd');
    expect(uint32(bytes, 4)).toBe(6);
    expect(Array.from(bytes.slice(8, 14))).toEqual([0, 1, 0, 5, 1, 224]);
    expect(PPQ).toBe(480);
    expect(chunks(bytes).map((chunk) => chunk.type)).toEqual(['MThd', 'MTrk', 'MTrk', 'MTrk', 'MTrk', 'MTrk']);
  });

  it('writes tempo and time-signature meta events', () => {
    const track = chunks(exportMidi({ ...createDefaultState(), bpm: 120 }))[1].data;
    expect(Array.from(track)).toContain(0x51);
    expect(Array.from(track)).toContain(0x58);
    expect(Array.from(track)).toEqual(expect.arrayContaining([0x07, 0xa1, 0x20]));
    expect(Array.from(track.slice(-4))).toEqual([0, 0xff, 0x2f, 0]);
  });

  it('emits GM note-on/off events at exact unswung ticks', () => {
    const state = createDefaultState();
    state.tracks = [{ ...state.tracks[0], steps: 16, pulses: 1, rotation: 0, volume: 1 }];
    const midiChunks = chunks(exportMidi(state));
    const drumTrack = midiChunks[2].data;
    expect(noteOnTicks(drumTrack)).toEqual([0, 1920, 3840, 5760]);
    expect(Array.from(drumTrack)).toContain(0x99);
    expect(Array.from(drumTrack)).toContain(0x89);
    expect(Array.from(drumTrack)).toContain(36);
    expect(Array.from(drumTrack)).toContain(127);
  });

  it('applies swing to exported offbeat ticks', () => {
    const state: StudioState = { ...createDefaultState(), swing: 0.5, tracks: [{ ...createDefaultState().tracks[0], steps: 2, pulses: 2 }] };
    const drumTrack = chunks(exportMidi(state))[2].data;
    const ticks = noteOnTicks(drumTrack);
    expect(ticks[0]).toBe(0);
    expect(ticks[1]).toBe(150);
    expect(ticks[2]).toBe(240);
  });

  it('exports only solved solo tracks and supports a tempo-only file when all are muted', () => {
    const state = createDefaultState();
    state.tracks.forEach((track, index) => { track.solo = index === 1; });
    expect(chunks(exportMidi(state))).toHaveLength(3);
    state.tracks.forEach((track) => { track.solo = false; track.muted = true; });
    expect(chunks(exportMidi(state))).toHaveLength(2);
  });

  it('keeps chunk lengths aligned with their actual bytes', () => {
    const bytes = exportMidi(createDefaultState());
    let offset = 0;
    while (offset < bytes.length) {
      const length = uint32(bytes, offset + 4);
      expect(offset + 8 + length).toBeLessThanOrEqual(bytes.length);
      offset += 8 + length;
    }
    expect(offset).toBe(bytes.length);
  });
});
