import { euclidean } from '../rhythm/euclidean';
import { isTrackAudible } from '../audio/audibility';
import type { RhythmTrack, SoundId, StudioState } from '../state/types';
import { encodeVariableLength } from './vlq';

export const PPQ = 480;
const TICKS_PER_STEP = PPQ / 4;
const GM_NOTES: Record<SoundId, number> = { kick: 36, snare: 38, hat: 42, rim: 37, clap: 39, tom: 45 };

const ascii = (value: string): number[] => Array.from(value.replace(/[^\x20-\x7e]/g, '?'), (char) => char.charCodeAt(0));
const uint16 = (value: number): number[] => [(value >> 8) & 0xff, value & 0xff];
const uint32 = (value: number): number[] => [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
const chunk = (type: string, data: number[]): number[] => [...ascii(type), ...uint32(data.length), ...data];
const meta = (type: number, data: number[]): number[] => [0xff, type, ...encodeVariableLength(data.length), ...data];

interface MidiEvent { tick: number; order: number; bytes: number[] }

function eventTrack(events: MidiEvent[], name: string): number[] {
  events.push({ tick: 0, order: -2, bytes: meta(0x03, ascii(name)) });
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  const bytes: number[] = [];
  let previous = 0;
  events.forEach((event) => {
    bytes.push(...encodeVariableLength(event.tick - previous), ...event.bytes);
    previous = event.tick;
  });
  bytes.push(0, 0xff, 0x2f, 0);
  return chunk('MTrk', bytes);
}

function swungTick(globalStep: number, swing: number): number {
  const base = globalStep * TICKS_PER_STEP;
  return Math.round(base + (globalStep % 2 ? TICKS_PER_STEP * swing * 0.5 : 0));
}

export function exportMidi(state: StudioState, bars = 4): Uint8Array {
  const safeBars = Math.max(1, Math.min(16, Math.round(bars)));
  const totalSteps = safeBars * 16;
  const tempo = Math.round(60_000_000 / state.bpm);
  const conductor = eventTrack([
    { tick: 0, order: 0, bytes: meta(0x51, [(tempo >> 16) & 0xff, (tempo >> 8) & 0xff, tempo & 0xff]) },
    { tick: 0, order: 1, bytes: meta(0x58, [4, 2, 24, 8]) },
  ], 'Polyphase tempo');
  const tracks = state.tracks.filter((track) => isTrackAudible(track, state.tracks));
  const chunks = tracks.map((track) => eventTrack(trackEvents(track, state.tracks, totalSteps, state.swing), track.name));
  const header = chunk('MThd', [...uint16(1), ...uint16(chunks.length + 1), ...uint16(PPQ)]);
  return new Uint8Array([...header, ...conductor, ...chunks.flat()]);
}

function trackEvents(track: RhythmTrack, allTracks: readonly RhythmTrack[], totalSteps: number, swing: number): MidiEvent[] {
  const pattern = euclidean(track.steps, track.pulses, track.rotation);
  const note = GM_NOTES[track.sound];
  const velocity = Math.max(1, Math.min(127, Math.round(track.volume * 127)));
  const events: MidiEvent[] = [];
  for (let step = 0; step < totalSteps; step += 1) {
    if (!pattern[step % track.steps]) continue;
    const tick = swungTick(step, swing);
    const nextTick = swungTick(step + 1, swing);
    const duration = Math.max(12, Math.round((nextTick - tick) * 0.72));
    events.push(
      { tick, order: 1, bytes: [0x99, note, velocity] },
      { tick: tick + duration, order: 0, bytes: [0x89, note, 0] },
    );
  }
  if (!isTrackAudible(track, allTracks)) return [];
  return events;
}
