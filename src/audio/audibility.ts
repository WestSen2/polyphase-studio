import type { RhythmTrack } from '../state/types';

export function isTrackAudible(track: RhythmTrack, tracks: readonly RhythmTrack[]): boolean {
  const hasSolo = tracks.some((candidate) => candidate.solo);
  return !track.muted && (!hasSolo || track.solo);
}
