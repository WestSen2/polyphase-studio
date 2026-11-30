import { LIMITS } from './types';
import type { RhythmTrack, StudioState } from './types';

export type StudioAction =
  | { type: 'replace'; state: StudioState }
  | { type: 'set-bpm'; bpm: number }
  | { type: 'set-swing'; swing: number }
  | { type: 'set-master'; volume: number }
  | { type: 'set-seed'; seed: string }
  | { type: 'update-track'; id: string; patch: Partial<RhythmTrack> }
  | { type: 'add-track'; track: RhythmTrack }
  | { type: 'remove-track'; id: string };

function updateTrack(track: RhythmTrack, patch: Partial<RhythmTrack>): RhythmTrack {
  const next = { ...track, ...patch, id: track.id, color: track.color };
  next.steps = Math.round(Math.min(LIMITS.steps.max, Math.max(LIMITS.steps.min, next.steps)));
  next.pulses = Math.round(Math.min(next.steps, Math.max(0, next.pulses)));
  next.rotation = Math.round(next.rotation);
  return next;
}

export function studioReducer(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case 'replace': return action.state;
    case 'set-bpm':
      return { ...state, bpm: Math.round(Math.min(LIMITS.bpm.max, Math.max(LIMITS.bpm.min, action.bpm))) };
    case 'set-swing':
      return { ...state, swing: Math.min(LIMITS.swing.max, Math.max(0, action.swing)) };
    case 'set-master': return { ...state, masterVolume: Math.min(1, Math.max(0, action.volume)) };
    case 'set-seed': return { ...state, seed: action.seed.slice(0, 32) };
    case 'update-track':
      return { ...state, tracks: state.tracks.map((track) => track.id === action.id ? updateTrack(track, action.patch) : track) };
    case 'add-track':
      return state.tracks.length >= LIMITS.tracks.max ? state : { ...state, tracks: [...state.tracks, action.track] };
    case 'remove-track':
      return state.tracks.length <= LIMITS.tracks.min ? state : { ...state, tracks: state.tracks.filter((track) => track.id !== action.id) };
  }
}
